/**
 * Agrovia AI – kaynak doğrulama. Modelin "bunu şu yazıdan aldım" demesi yetmez: cevaptaki cümleler verilen yazıyla karşılaştırılır.
 * Yalnız gerçekten desteklenen yazılar, dayandıkları cümleyle birlikte kaynak diye gösterilir; yazıda olmayan sayı varsa cevap "genel bilgi" sayılır.
 */
import { anlamliKokler, type Bulgu, sade } from './arama.ts';

export interface Kaynak { baslik: string; adres: string; /** cevabın dayandığı, yazıdan aynen alınmış cümle */ alinti?: string }
const ALINTI = 180;
const cumleler = (s: string) => s.split(/(?<=[.!?:])\s+(?=[^a-zçğıöşü])|\n+/).map((x) => x.replace(/^\s*(?:[-•*]|\d{1,2}[.)])\s+/, '').trim()).filter(Boolean);
const sayilar = (s: string) => (sade(s).match(/\d+(?:[.,]\d+)*/g) ?? []).map((x) => x.replace(',', '.'));
const oran = (K: string[], S: Set<string>) => { let n = 0; for (const k of K) if (S.has(k)) n++; return n / K.length; };

/** null: cevap kaynaklarla doğrulanamadı (genel bilgi sayılır) */
export function kaynakDogrula(ham: string, bulgular: Bulgu[], soru: string): Kaynak[] | null {
  const Y = bulgular.map((b) => {
    const metin = b.belge.baslik + '\n' + b.metin;
    return { b, kok: new Set(anlamliKokler(metin)), sayi: new Set(sayilar(metin)), cumle: cumleler(b.metin).map((c) => ({ c, kok: new Set(anlamliKokler(c)) })), alinti: '', puan: 0 };
  });
  const soruSayi = new Set(sayilar(soru));
  let bakilan = 0, desteklenen = 0;
  for (const c of cumleler(ham.replace(/^\s*(?:\*\*)?\[[KGYD]\](?:\*\*)?/i, '').replace(/([.!?])((?:\s*\[\d\])+)/g, '$2$1'))) {
    const atif = [...c.matchAll(/\[(\d)\]/g)].map((m) => Number(m[1])), metin = c.replace(/\s*\[\d\]/g, '');
    const say = sayilar(metin).filter((n) => !soruSayi.has(n)), K = [...new Set(anlamliKokler(metin))];
    // Yazıda olmayan sayı: cevap kaynağa dayandırılamaz
    if (say.length && !Y.some((y) => say.every((n) => y.sayi.has(n)))) return null;
    if (K.length < 2) continue;
    bakilan++;
    const aday = Y.filter((_, i) => !atif.length || atif.includes(i + 1)).filter((y) => say.every((n) => y.sayi.has(n)) && oran(K, y.kok) >= 0.5);
    if (!aday.length) continue;
    desteklenen++;
    const y = aday.sort((p, q) => oran(K, q.kok) - oran(K, p.kok))[0];
    for (const x of y.cumle) { const p = oran(K, x.kok) * Math.min(1, x.kok.size / 3); if (p > y.puan) { y.puan = p; y.alinti = x.c; } }
    y.puan ||= 0.01;
  }
  if (!desteklenen || desteklenen * 2 < bakilan) return null;
  return Y.filter((y) => y.puan > 0).map((y) => ({ baslik: y.b.belge.baslik, adres: y.b.belge.adres, ...(y.puan >= 0.4 && { alinti: y.alinti.length > ALINTI ? y.alinti.slice(0, ALINTI).replace(/\s+\S*$/, '') + ' …' : y.alinti }) }));
}
