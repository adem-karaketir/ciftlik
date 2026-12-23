/**
 * Agrovia AI – sorunun karardan önceki tek hazırlığı (Sürüm 4.87). Canlı işlev, karşılaştırma aracı ve örnek mod aynı işlevi kullanır:
 * aynı kişisel bilgi temizliği, aynı sayıda eski soru, aynı uzunluk sınırı. Eski soru kesilmez; kesilen kısımda "nefes alamıyor" yazıyor olabilir.
 */
import { temizle } from './gizlilik.ts';
import { GECMIS_ADET, SORU_SINIRI } from './sinir.ts';

export interface Girdi { /** kişisel bilgilerden temizlenmiş soru */ soru: string; silinen: number; /** temizlenmiş eski sorular, eskiden yeniye */ eski: string[] }
/** null: soru veya eski sorulardan biri sınırdan uzun; uygulama böyle bir soruyu hiç göndermediği için kesilip tahmin yürütülmez, istek geri çevrilir */
export function girdiHazirla(soru: string, onceki: string[]): Girdi | null {
  const son = onceki.slice(-GECMIS_ADET);
  if ([soru, ...son].some((x) => x.length > SORU_SINIRI)) return null;
  const { metin, silinen } = temizle(soru);
  return { soru: metin, silinen, eski: son.map((x) => temizle(x).metin) };
}
