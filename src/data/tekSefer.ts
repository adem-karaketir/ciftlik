/**
 * Bir para kaydının iki kez yazılmasını önler (Sürüm 4.92; 4.93'te yeniden yazıldı). İnternet, sunucu kaydı yazdıktan sonra ama cevap
 * gelmeden koparsa kullanıcı "olmadı" sanıp yeniden kaydeder. Bu yüzden:
 *  - Her kayıt yeni bir işlem numarasıyla gider; numara istekten ÖNCE telefona yazılır, ancak kesin cevap gelince silinir.
 *  - Sonucu bilinmeyen numara varken yeni kayıt gönderilmez: önce sunucuya o numara sorulur ve numara kapatılır (76. dosya).
 *    Yazılmamışsa yeni kayıt gider, geç kalan eski istek de artık yazamaz. Yazılmışsa karar kullanıcınındır (OncekiKayit).
 *  - İçeriğe bakılmaz: tarih, üye sırası ya da açıklama değişse de, aradan günler geçse de önceki deneme sorulur.
 *  - Numaralar kullanıcıya ve kooperatife özeldir. Telefonda üye adı ve tutar tutulmaz.
 */
const K = 'agrovia_islem_';
/** numarasiz: işlem numarası tanımayan eski işlevle gönderildi, sonucu sunucudan öğrenilemez */
export interface Islem { id: string; zaman: number; tanim: string; numarasiz?: boolean }

/** crypto.randomUUID yalnız https'te vardır; getRandomValues her yerde */
function uuid(): string {
  const x = crypto.getRandomValues(new Uint8Array(16));
  x[6] = (x[6] & 15) | 64; x[8] = (x[8] & 63) | 128;
  const h = [...x].map((n) => n.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

// Telefonun belleği kapalıysa sayfa açık kaldığı sürece buradaki kopya kullanılır
const bellek = new Map<string, Islem[]>();
const biten = new Set<string>();
const NUMARA = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
/** Bozulmuş iz sunucuya sorulamaz: sessizce atılmaz, "sonucu bilinmiyor" diye kullanıcıya sorulur; yeni ödemeyi de kilitlemez */
function duzelt(x: unknown): Islem {
  const i = (x && typeof x === 'object' ? x : {}) as Partial<Islem>;
  const tanim = typeof i.tanim === 'string' && i.tanim ? i.tanim : 'Ayrıntısı okunamayan kayıt', zaman = Number.isFinite(i.zaman) ? i.zaman! : 0;
  if (typeof i.id === 'string' && i.id.startsWith('bozuk:')) return { id: i.id, zaman, tanim, numarasiz: true };
  return typeof i.id === 'string' && NUMARA.test(i.id) ? { id: i.id, zaman, tanim, ...(i.numarasiz ? { numarasiz: true } : {}) } : { id: `bozuk:${JSON.stringify(x)}`, zaman, tanim, numarasiz: true };
}
function oku(k: string): Islem[] {
  let ham: string | null = null, L: Islem[] = [];
  try { ham = localStorage.getItem(k); } catch { /* bellekteki kopya */ }
  if (ham !== null) try { const j: unknown = JSON.parse(ham); L = Array.isArray(j) ? j.map(duzelt) : [duzelt(j)]; } catch { L = [duzelt(ham)]; }
  const m = bellek.get(k) ?? [];
  return [...L.filter((x) => !m.some((y) => y.id === x.id)), ...m].filter((x) => !biten.has(x.id));
}
function yaz(k: string, L: Islem[]): boolean {
  try {
    const s = JSON.stringify(L);
    if (L.length) localStorage.setItem(k, s); else localStorage.removeItem(k);
    if (!L.length || localStorage.getItem(k) === s) { bellek.delete(k); return true; }
  } catch { /* bellekte tutulur */ }
  bellek.set(k, L);
  return false;
}
const ekle = (k: string, i: Islem) => yaz(k, [...oku(k).filter((x) => x.id !== i.id), i]);
const sil = (k: string, id: string) => { biten.add(id); yaz(k, oku(k)); };

/**
 * Sunucudan kesin cevap geldi mi? Yalnız veritabanının kendi hata kodu (işlem geri alınmıştır) ya da isteğin hiç çalıştırılmadığını
 * söyleyen 4xx kesindir. Diğer her şey (5xx, zaman aşımı, yarım cevap, kopan bağlantı) belirsizdir: kayıt yazılmış olabilir.
 */
export function sonucKesinMi(e: unknown): boolean {
  const x = (e ?? {}) as { code?: unknown; status?: unknown }, kod = String(x.code ?? ''), durum = Number(x.status) || 0;
  if (/^(08|57P)/.test(kod) || kod === '40003' || /^PGRST0/.test(kod)) return false; // veritabanı bağlantısı koptu
  if (/^(\d[0-9A-Z]{4}|P\d{4}|PT\d{3}|XX\d{3}|PGRST\d{3})$/.test(kod)) return true;
  return durum >= 400 && durum < 500 && durum !== 408 && durum !== 499;
}
export const sonucBelirsizMi = (e: unknown): boolean => (e as { belirsiz?: boolean } | null)?.belirsiz === true;
export const BELIRSIZ_MESAJ = 'Bağlantı koptu; kayıt yazılmış olabilir. Önce üyenin hesabına bakın. Orada yoksa yeniden kaydedin; önceki deneme önce sunucuya sorulur.';
const HATIRLANMAZ = ' Bu tarayıcı kaydı hatırlayamıyor; sayfayı kapatmadan önce hesabı kontrol edin.';

/** Önceki denemenin durumu: yazılmış ya da öğrenilemiyor. Yeni kayıt GÖNDERİLMEDİ. Kullanıcı soruyu yanıtlayınca gordu() çağrılır; yanıtlamadan
 *  uygulama kapanırsa numara telefonda durur ve bir sonraki kayıtta yeniden sorulur. */
export class OncekiKayit extends Error {
  constructor(public yazilmis: Islem[], public bilinmeyen: Islem[], public gordu: () => void) { super('Önceki kayıt'); }
}
/** Önceki numarayı sorar ve kapatır: 'yazilmis' | 'yok' | 'bilinmiyor' (sunucuda bu işlev yoksa). Bağlantı hatasında fırlatır */
export type IslemSor = (id: string) => Promise<'yazilmis' | 'yok' | 'bilinmiyor'>;

export async function tekSefer<T>(sahip: { kim: string; koop: string }, tanim: string, sor: IslemSor, gonder: (islem: string, numarasizGonderiliyor: () => void) => Promise<T>): Promise<T> {
  const k = `${K}${sahip.kim}_${sahip.koop}`;
  const yazilmis: Islem[] = [], bilinmeyen: Islem[] = [];
  for (const i of oku(k)) {
    let s: Awaited<ReturnType<IslemSor>>;
    try { s = i.numarasiz ? 'bilinmiyor' : await sor(i.id); } catch (e) {
      if (sonucKesinMi(e)) throw e;
      throw Object.assign(new Error('Önceki kaydınızın sonucu sunucudan öğrenilemedi. Çift kayıt olmasın diye bu kayıt gönderilmedi; bağlantı düzelince yeniden deneyin.'), { code: 'P0001' });
    }
    if (s === 'yazilmis') yazilmis.push(i); else if (s === 'bilinmiyor') bilinmeyen.push(i); else sil(k, i.id);
  }
  if (yazilmis.length || bilinmeyen.length) throw new OncekiKayit(yazilmis, bilinmeyen, () => [...yazilmis, ...bilinmeyen].forEach((i) => sil(k, i.id)));
  const i: Islem = { id: uuid(), zaman: Date.now(), tanim };
  let kalici = ekle(k, i); // istekten önce: sayfa bu sırada kapansa da numara kalır
  try {
    const r = await gonder(i.id, () => { i.numarasiz = true; kalici = ekle(k, i); });
    sil(k, i.id);
    return r;
  } catch (e) {
    if (!sonucKesinMi(e)) throw Object.assign(new Error(BELIRSIZ_MESAJ + (kalici ? '' : HATIRLANMAZ)), { code: 'P0001', belirsiz: true });
    sil(k, i.id);
    throw e;
  }
}
