/**
 * Sürüm 5.23: toplu eklenen hayvanların aşıları e-Devlet'in herkese açık küpe sorgusundan arka planda, sırayla ve yavaş getirilir.
 * Hayvanlar önce kaydedilir; bu sıra kimseyi bekletmez. Uygulama açıkken ilerler, kapanırsa bu telefonda kaldığı yerden sürer.
 * Sıra telefonda durur ve yalnız hayvan kimliklerini tutar (küpe veya aşı saklanmaz). Sunucunun sınırı: kişi başına 10 dakikada 20 sorgu.
 */
import { useSyncExternalStore } from 'react';
import { asiAdi, asiTuruBul, type EdevletHayvan } from '../domain/edevlet';
import { isoD, today } from '../lib/format';
import type { Veri } from './kaynak';

export interface AsiSira { ids: string[]; toplam: number; /** eklenen aşı */ asi: number; /** e-Devlet'te bulunamayanlar */ yok: string[]; /** bir sonraki sorgu en erken (ms) */ sonraki: number; hata: number; kayip: number; bekle?: string }
export interface YeniAsi { turId?: string; ad: string; tarih: Date }
type Cevap = { hayvan?: EdevletHayvan; hata?: string; durum?: number };

const DK = 60_000;
/** Küçük sürü sınırı aşmadan daha çabuk biter; büyükte 10 dakikada 20'nin altında kalınır */
export const aralik = (toplam: number) => (toplam <= 18 ? 10_000 : 31_000);
const anahtar = (kim: string, farm: string) => `agrovia_asi_sira_${kim}_${farm}`;
const dinleyen = new Set<() => void>();
const son = new Map<string, { ham: string | null; s: AsiSira | null }>();

export function asiSira(kim: string, farm: string): AsiSira | null {
  const k = anahtar(kim, farm);
  let ham: string | null = null;
  try { ham = localStorage.getItem(k); } catch { /* depolama kapalı */ }
  const o = son.get(k);
  if (o && o.ham === ham) return o.s;
  let s: AsiSira | null = null;
  try { const j = ham ? JSON.parse(ham) as AsiSira : null; if (j && Array.isArray(j.ids) && Array.isArray(j.yok)) s = j; } catch { /* bozuk kayıt: sıra yok sayılır */ }
  son.set(k, { ham, s });
  return s;
}
function yaz(kim: string, farm: string, s: AsiSira | null) {
  try { if (s) localStorage.setItem(anahtar(kim, farm), JSON.stringify(s)); else localStorage.removeItem(anahtar(kim, farm)); } catch { /* yer yok */ }
  dinleyen.forEach((f) => f());
}
export function asiSiraEkle(kim: string, farm: string, ids: string[]) {
  if (!ids.length) return;
  const s = asiSira(kim, farm), surer = s && s.ids.length ? s : null;
  const yeni = ids.filter((x) => !surer?.ids.includes(x));
  yaz(kim, farm, surer ? { ...surer, ids: [...surer.ids, ...yeni], toplam: surer.toplam + yeni.length } : { ids: yeni, toplam: yeni.length, asi: 0, yok: [], sonraki: 0, hata: 0, kayip: 0 });
}
export const asiSiraKapat = (kim: string, farm: string) => yaz(kim, farm, null);
export const asiSiraSimdi = (kim: string, farm: string) => { const s = asiSira(kim, farm); if (s) yaz(kim, farm, { ...s, sonraki: 0, bekle: undefined }); };

export function useAsiSira(kim: string, farm: string) {
  return useSyncExternalStore((f) => {
    dinleyen.add(f); window.addEventListener('storage', f);
    return () => { dinleyen.delete(f); window.removeEventListener('storage', f); };
  }, () => asiSira(kim, farm));
}

/** e-Devlet'teki aşılardan hayvanda henüz olmayanlar (aynı gün aynı aşı tekrar yazılmaz) */
export function yeniAsilar(veri: Pick<Veri, 'asilar' | 'asiTurleri'>, hayvanId: string, L: EdevletHayvan['asilar'], T = today()): YeniAsi[] {
  const var_ = new Set(veri.asilar.filter((v) => v.hayvanId === hayvanId).flatMap((v) => [isoD(v.tarih) + v.ad, isoD(v.tarih) + (v.turId ?? '-')]));
  const sonuc: YeniAsi[] = [];
  for (const x of L) {
    const tur = asiTuruBul(x.grup, veri.asiTurleri), ad = (tur?.ad ?? asiAdi(x.grup)).slice(0, 80), g = isoD(x.tarih);
    if (!ad.trim() || x.tarih > T || var_.has(g + ad) || (tur && var_.has(g + tur.id))) continue;
    var_.add(g + ad);
    sonuc.push({ turId: tur?.id, ad, tarih: x.tarih });
  }
  return sonuc;
}

/** Sıradaki tek hayvanı işler. Zamanı gelmediyse, sıra boşsa veya internet yoksa hiçbir şey yapmaz. */
export async function asiAdim(kim: string, farm: string, d: {
  veri: () => Veri; cevrimici: () => boolean; sorgula: (kupe: string) => Promise<Cevap>; asiYaz: (id: string, L: YeniAsi[]) => Promise<string | null>; simdi?: () => number;
}): Promise<void> {
  const simdi = d.simdi ?? Date.now, s = asiSira(kim, farm);
  if (!s?.ids.length || !d.cevrimici()) return;
  // Telefonun saati geri alındıysa sıra saatlerce beklemesin
  if (simdi() < s.sonraki && s.sonraki - simdi() <= 61 * DK) return;
  const id = s.ids[0], a = d.veri().hayvanlar.find((h) => h.id === id);
  /** Sorgu sürerken sıraya yeni hayvan eklenmiş ya da sıra kapatılmış olabilir: her seferinde güncel sıra değiştirilir */
  const degis = (f: (s: AsiSira) => AsiSira) => { const g = asiSira(kim, farm); if (g) yaz(kim, farm, f(g)); };
  const cikar = (g: AsiSira) => g.ids.filter((x) => x !== id);
  if (!a) {
    // Yeni eklenen hayvan ekrana henüz gelmemiş olabilir; birkaç denemeden sonra (silinmişse) atlanır
    degis((g) => (g.kayip >= 11 ? { ...g, ids: cikar(g), kayip: 0 } : { ...g, kayip: g.kayip + 1, sonraki: simdi() + 10_000 }));
    return;
  }
  degis((g) => ({ ...g, kayip: 0, sonraki: simdi() + aralik(g.toplam) }));
  const r = await d.sorgula(a.kupe);
  const sorun = (neden?: string) => degis((g) => {
    const hata = g.hata + 1;
    // Üst üste hata: e-Devlet'i yormamak için ara açılır; üçüncüden sonra saatte bir denenir
    return { ...g, hata, sonraki: simdi() + (hata >= 3 ? 60 : hata * 2) * DK, bekle: neden };
  });
  if (r.hayvan) {
    const L = yeniAsilar(d.veri(), id, r.hayvan.asilar), e = L.length ? await d.asiYaz(id, L) : null;
    if (e) sorun(e);
    else degis((g) => ({ ...g, ids: cikar(g), asi: g.asi + L.length, hata: 0, bekle: undefined }));
  } else if (r.durum === 404 || r.durum === 400) degis((g) => ({ ...g, ids: cikar(g), yok: [...g.yok, id], hata: 0, bekle: undefined }));
  else if (r.durum === 429) degis((g) => ({ ...g, sonraki: simdi() + (/^Bugünkü/.test(r.hata ?? '') ? 60 : 5) * DK, bekle: r.hata }));
  else sorun(r.hata);
}
