/**
 * Sürüm 4.09: internet bağlantısının durumu (üst çubukta "Çevrimiçi / Çevrimdışı") ve gönderilmeyi bekleyen kayıt sayısı.
 * Tarayıcının "online/offline" bilgisi tek başına yetmez (Wi-Fi'ye bağlı ama internet yok): sunucuya giden bir istek ağ
 * hatasıyla düşerse çevrimdışı sayılır; o sırada 20 saniyede bir küçük bir yoklama yapılır, cevap gelince çevrimiçi olur.
 */
import { useSyncExternalStore } from 'react';

/** sorunlu: sunucunun kabul etmediği ya da telefonda okunamayan, kullanıcının bakması gereken süt kayıtları (Sürüm 4.92) */
export interface BaglantiDurumu { cevrimici: boolean; bekleyen: number; gonderiliyor: boolean; sorunlu: number; /** ortak kilit deposu açılamadığı için bekleyenler gönderilemedi (Sürüm 5.5) */ sahipsiz: boolean }

let durum: BaglantiDurumu = { cevrimici: typeof navigator === 'undefined' ? true : navigator.onLine !== false, bekleyen: 0, gonderiliyor: false, sorunlu: 0, sahipsiz: false };
const dinleyiciler = new Set<() => void>();
const yay = () => dinleyiciler.forEach((f) => f());
function degistir(p: Partial<BaglantiDurumu>) {
  const y = { ...durum, ...p };
  if (y.cevrimici === durum.cevrimici && y.bekleyen === durum.bekleyen && y.sorunlu === durum.sorunlu && y.gonderiliyor === durum.gonderiliyor && y.sahipsiz === durum.sahipsiz) return;
  const geldi = !durum.cevrimici && y.cevrimici;
  durum = y;
  yay();
  if (geldi) geriGeldiDinleyicileri.forEach((f) => f());
}
export const baglantiDurumu = () => durum;
export const bekleyenAyarla = (n: number) => degistir({ bekleyen: n });
export const sorunluAyarla = (n: number) => degistir({ sorunlu: n });
export const sahipsizAyarla = (s: boolean) => degistir({ sahipsiz: s });
export const gonderiliyorAyarla = (g: boolean) => degistir({ gonderiliyor: g });

/** İnternet geri gelince çağrılır (bekleyen kayıtları göndermek için) */
const geriGeldiDinleyicileri = new Set<() => void>();
export function internetGelince(f: () => void): () => void { geriGeldiDinleyicileri.add(f); return () => { geriGeldiDinleyicileri.delete(f); }; }

/** Yoklama: sunucunun sağlık adresi (yalnız yayınlanabilir anahtarla). Sunucu yoksa (deneme modu) tarayıcının bilgisine güvenilir. */
let yoklamaAdresi: { url: string; anahtar: string } | null = null;
let ham: typeof fetch | null = null;
export function yoklamaAyarla(url: string, anahtar: string, f: typeof fetch) { yoklamaAdresi = { url: url.replace(/\/$/, '') + '/auth/v1/health', anahtar }; ham = f; }

let zamanlayici: number | undefined;
async function yokla(): Promise<boolean> {
  if (!yoklamaAdresi || !ham) return typeof navigator === 'undefined' || navigator.onLine !== false;
  try {
    const c = new AbortController();
    const t = window.setTimeout(() => c.abort(), 8000);
    const r = await ham(yoklamaAdresi.url, { headers: { apikey: yoklamaAdresi.anahtar }, signal: c.signal, cache: 'no-store' });
    window.clearTimeout(t);
    return r.status > 0;
  } catch { return false; }
}
function yoklamayiBaslat() {
  if (zamanlayici !== undefined || typeof window === 'undefined') return;
  const dene = async () => {
    zamanlayici = undefined;
    if (await yokla()) { degistir({ cevrimici: true }); return; }
    zamanlayici = window.setTimeout(dene, 20_000);
  };
  zamanlayici = window.setTimeout(dene, navigator.onLine === false ? 20_000 : 3000);
}

/** Sunucuya giden istek ağ hatasıyla düştü */
export function cevrimdisiIsaretle() { degistir({ cevrimici: false }); yoklamayiBaslat(); }
/** Sunucudan cevap geldi */
export function cevrimiciIsaretle() { if (!durum.cevrimici) degistir({ cevrimici: true }); }

/** Ağ hatası mı (sunucu cevap vermedi)? Supabase istemcisinin ve fetch'in hata biçimleri */
export function agHatasiMi(e: unknown): boolean {
  if (!e) return false;
  const x = e as { name?: string; message?: string; status?: number };
  if (x.name === 'AuthRetryableFetchError' || x.name === 'TypeError' && /fetch|network|load failed/i.test(x.message ?? '')) return true;
  return /Failed to fetch|NetworkError|Load failed|network request failed|internet bağlantısı/i.test(x.message ?? '');
}

if (typeof window !== 'undefined') {
  window.addEventListener('offline', () => cevrimdisiIsaretle());
  window.addEventListener('online', () => { void yokla().then((v) => (v ? degistir({ cevrimici: true }) : yoklamayiBaslat())); });
}

const abone = (f: () => void) => { dinleyiciler.add(f); return () => { dinleyiciler.delete(f); }; };
export function useBaglanti(): BaglantiDurumu { return useSyncExternalStore(abone, baglantiDurumu, baglantiDurumu); }
