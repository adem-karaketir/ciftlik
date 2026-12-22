/**
 * Agrovia AI – yazıyla yazılan sayılar ve yem miktarının ölçeği (Sürüm 4.85). Ortama bağlı değildir.
 * "Kırk litre" ile "40 litre", "her öğün" ile "öğün başına" aynı denetimden geçsin diye önce tek biçime çevrilir.
 */
import { sade } from './arama.ts';

const TEK: Record<string, number> = { bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9 };
const ON: Record<string, number> = { on: 10, yirmi: 20, otuz: 30, kirk: 40, elli: 50, altmis: 60, yetmis: 70, seksen: 80, doksan: 90 };
const AD = [...Object.keys(TEK), ...Object.keys(ON), 'yuz', 'bin', 'bucuk', 'yarim', 'ceyrek'].sort((a, b) => b.length - a.length).join('|');
/** Yalnız bir birimin önündeki yazı çevrilir: "bir hayvan" ve "on gün" değil "bir litre" ve "kırk litre" */
const OLCU = 'kg|kilo|litre|lt\\b|gram|gr\\b|lira|tl\\b|mj|derece|santim|cm\\b|metre|dekar|donum|ton\\b|kova|cuval|torba|olcek|avuc|kase|kurek|balya|yuzde';
const YAZI = new RegExp(`\\b((?:${AD})(?:\\s+(?:${AD}))*)(?=\\s+(?:${OLCU}))`, 'g');
function deger(s: string): number {
  let toplam = 0, n = 0;
  for (const w of s.split(/\s+/)) {
    if (w in TEK) n += TEK[w]; else if (w in ON) n += ON[w]; else if (w === 'yuz') n = (n || 1) * 100;
    else if (w === 'bin') { toplam += (n || 1) * 1000; n = 0; } else n += w === 'ceyrek' ? 0.25 : 0.5;
  }
  return toplam + n;
}
/** Metin sadeleştirilir, ölçü birimi önündeki yazılı sayılar rakama çevrilir */
export const rakamla = (m: string): string => sade(m).replace(/[’‘`]/g, "'").replace(YAZI, (x) => String(deger(x)));

/** Yem, süt veya su miktarı (ağırlık, hacim veya ev ölçüsü) */
const SAYI = '(\\d+(?:[.,]\\d+)?)(?:\\s*(?:[-–]|ile|ila|veya)\\s*(\\d+(?:[.,]\\d+)?))?', MIKTAR = new RegExp(`${SAYI}\\s*(kg|kilo|gram|gr|g(?![a-z])|litre|lt|ton|kova|cuval|torba|olcek|avuc|kase|kurek|balya)(?![a-z]*\\/kg)(?=\\b|[a-z'])`, 'g');
export const miktarVar = (m: string): boolean => new RegExp(MIKTAR.source).test(rakamla(m));

export type Olcek = 'ogun' | 'gun';
const GUN_N = '\\bgunde(?:\\s+(?:en az|en cok|yaklasik|toplam))?\\s+(?:\\d+|bir|iki|uc|dort|bes)(?:\\s*[-–]\\s*\\d+)?\\s*(?:ogun|kez|kere|defa|sefer)';
/** Uzun kalıp önce denenir: "günde iki öğün 3 kg" her öğünün miktarıdır */
const IZ = new RegExp([`(?<ogun>${GUN_N}\\w*|\\b(?:her|bir|tek|birer)\\s+(?:ogun|sagim|yemleme|sefer|seans)\\w*|\\bogun\\s*(?:basi|basina)\\w*|\\bogunluk\\w*|\\bogunde\\b|\\b(?:sabah|aksam)(?:lari|leyin)?\\s*(?:ve|ile|,|-)?\\s*(?:aksam|sabah)\\w*|\\bsabah\\w*|\\baksam\\w*|\\btek seferde|\\/\\s*ogun|\\bsagim (?:basina|basi)\\w*)`,
  '(?<gun>\\bgunde\\b|\\bgunluk\\w*|\\b(?:her|bir) gun\\w*|\\bgun\\s*(?:basi|basina)\\w*|\\/\\s*gun\\b|\\b24 saat\\w*)'].join('|'), 'g');
export interface Miktar { n: string; /** null: günlük mü öğünlük mü yazılmamış */ o: Olcek | null; bas: number }
/** Her miktarın, aynı cümlede kendisine en yakın ölçü sözü. Miktardan önceki söz, eşit uzaklıkta sonrakinden üstündür. */
export function miktarlar(metin: string): Miktar[] {
  return rakamla(metin).split(/(?<=[.!?;])\s+|\n+/).flatMap((c) => {
    const I = [...c.matchAll(IZ)].map((m) => ({ o: (m.groups!.ogun ? 'ogun' : 'gun') as Olcek, a: m.index!, b: m.index! + m[0].length }));
    return [...c.matchAll(MIKTAR)].flatMap((m) => {
      const a = m.index!, b = a + m[0].length, uz = (x: { a: number; b: number }) => (x.b <= a ? a - x.b : x.a >= b ? (x.a - b) * 1.5 + 1 : 0);
      const y = I.map((x) => ({ x, d: uz(x) })).filter(({ x, d }) => d <= (x.b <= a ? 60 : 24)).sort((p, q) => p.d - q.d)[0]?.x.o ?? null;
      return [m[1], m[2]].filter(Boolean).map((n) => ({ n: String(Number(n.replace(',', '.'))), o: y, bas: a }));
    });
  });
}
/** Sorunun kendisi günlük mü öğünlük mü soruyor? */
export const soruOlcegi = (soru: string): Olcek | null => { const m = new RegExp(IZ.source).exec(sade(soru)); return m ? (m.groups!.ogun ? 'ogun' : 'gun') : null; };
