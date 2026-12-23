/**
 * Sürüm 4.92: bir kaydın iki kez yazılmasını önler. İnternet, sunucu kaydı yazdıktan sonra ama cevap gelmeden koparsa kullanıcı
 * "olmadı" sanıp yeniden kaydeder. Bu yüzden sonucu bilinmeyen denemenin işlem numarası telefonda tutulur; AYNI içerik yeniden
 * kaydedilince aynı numara gider ve veritabanı ikinci kaydı yazmaz, ilkinin sonucunu döndürür. Kesin bir cevap gelince (başarı ya da
 * ret) numara silinir; sonraki kayıt, içeriği aynı olsa bile yeni bir kayıttır.
 */
import { agHatasiMi } from '../lib/baglanti';

const SURE = 3 * 86_400_000;
const K = 'agrovia_islem_';

/** Kısa özet: telefonda üye ve tutar bilgisi tutulmaz (içerik ayrıca veritabanında karşılaştırılır) */
function ozet(s: string): string {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
/** crypto.randomUUID yalnız https'te vardır; getRandomValues her yerde */
function uuid(): string {
  const x = crypto.getRandomValues(new Uint8Array(16));
  x[6] = (x[6] & 15) | 64; x[8] = (x[8] & 63) | 128;
  const h = [...x].map((n) => n.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
const bellek = new Map<string, { id: string; z: number }>();
function oku(k: string): { id: string; z: number } | undefined {
  let v = bellek.get(k);
  try { v = v ?? (JSON.parse(localStorage.getItem(k) ?? 'null') as { id: string; z: number } | null) ?? undefined; } catch { /* yok say */ }
  return v?.id && Date.now() - v.z < SURE ? v : undefined;
}
function yaz(k: string, v?: { id: string; z: number }) {
  if (v) bellek.set(k, v); else bellek.delete(k);
  try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch { /* bellekteki kopya yeter */ }
}

/** Sunucudan kesin cevap gelmedi: kayıt yazılmış da olabilir, yazılmamış da */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const sonucBelirsizMi = (e: any): boolean => !!e && (e.belirsiz === true || agHatasiMi(e) || (!e.code && /timeout|gateway|aborted|^\s*</i.test(String(e.message ?? ''))));
export const BELIRSIZ_MESAJ = 'Bağlantı koptu; kayıt yazılmış olabilir. Önce üyenin hesabına bakın. Orada yoksa bilgileri değiştirmeden yeniden kaydedin.';

export async function tekSefer<T>(tur: string, icerik: string, calistir: (islem: string) => Promise<T>): Promise<T> {
  const k = K + tur + '_' + ozet(icerik);
  const v = oku(k) ?? { id: uuid(), z: Date.now() };
  yaz(k, v); // istekten önce: sayfa bu sırada kapansa da numara kalır
  try {
    const r = await calistir(v.id);
    yaz(k);
    return r;
  } catch (e) {
    if (sonucBelirsizMi(e)) throw Object.assign(new Error(BELIRSIZ_MESAJ), { code: 'P0001', belirsiz: true });
    yaz(k);
    throw e;
  }
}
