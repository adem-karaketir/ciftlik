/**
 * Örnek rasyonlar (Sürüm 3.70): her grup için yaygın yemlerle kurulmuş, uygulamanın besin hesabında
 * önerilen aralıklara giren başlangıç rasyonları. Bilgi bankasında tablo olarak gösterilir ve
 * rasyon formunda "Örnek rasyondan başla" ile işletmenin kendi yemlerine eşlenir.
 */
import type { Yem } from './types';
import type { YemGrubu } from './hayvan';
import { BESIN_TABLO, rasyonBesin, tabloAnahtari, type RasyonBesin } from './besin';

export interface OrnekRasyon {
  id: string; grup: YemGrubu; ad: string; aciklama: string;
  /** sağmal inekte rasyonun yettiği süt (kg/gün) */
  sutKg?: number;
  /** BESIN_TABLO anahtarı → kg / baş / gün (yem hâlinde) */
  kalem: { k: string; kg: number }[];
}

export const ORNEK_RASYON: OrnekRasyon[] = [
  { id: 'sagmal-silaj', grup: 'Sağmal İnek', ad: 'Sağmal inek – mısır silajlı (25 litre süt)', sutKg: 25,
    aciklama: 'Silajı olan işletmeler için en yaygın düzen. Silaj enerjiyi, yonca proteini taşır.',
    kalem: [{ k: 'misirSilaj', kg: 20 }, { k: 'yonca', kg: 4.5 }, { k: 'saman', kg: 1 }, { k: 'sutyem', kg: 7 }, { k: 'arpa', kg: 1.5 }] },
  { id: 'sagmal-silajsiz', grup: 'Sağmal İnek', ad: 'Sağmal inek – silajsız (20 litre süt)', sutKg: 20,
    aciklama: 'Silajı olmayan küçük işletmeler için: kuru ot, saman, süt yemi ve arpa.',
    kalem: [{ k: 'yonca', kg: 6.5 }, { k: 'saman', kg: 2.5 }, { k: 'sutyem', kg: 7.5 }, { k: 'arpa', kg: 2.5 }] },
  { id: 'sagmal-yuksek', grup: 'Sağmal İnek', ad: 'Sağmal inek – yüksek verim (32 litre süt)', sutKg: 32,
    aciklama: 'Laktasyon başındaki yüksek verimli inekler için. Kesif yem en az 3 öğüne bölünmeli.',
    kalem: [{ k: 'misirSilaj', kg: 22 }, { k: 'yonca', kg: 5 }, { k: 'saman', kg: 0.5 }, { k: 'sutyem', kg: 9 }, { k: 'arpa', kg: 2 }, { k: 'soya', kg: 0.8 }] },
  { id: 'kuru', grup: 'Kuru İnek', ad: 'Kuru inek (doğuma 3 haftadan fazla var)',
    aciklama: 'Ağırlıklı kaba yem; yağlanmaması için kesif yem az. Doğuma son 2–3 hafta kala süt yemi yavaş yavaş 2–3 kg\'a çıkarılır.',
    kalem: [{ k: 'kuruOt', kg: 3 }, { k: 'yonca', kg: 3 }, { k: 'saman', kg: 2 }, { k: 'misirSilaj', kg: 8 }, { k: 'sutyem', kg: 1.5 }] },
  { id: 'duve', grup: 'Düve', ad: 'Düve (yaklaşık 12–15 aylık)',
    aciklama: 'Kaliteli kaba yem ağırlıklı; 15 ayda tohumlanacak ağırlığa ulaşması için ölçülü kesif yem.',
    kalem: [{ k: 'yonca', kg: 3 }, { k: 'kuruOt', kg: 1 }, { k: 'misirSilaj', kg: 6 }, { k: 'saman', kg: 1 }, { k: 'besiyem', kg: 2.5 }] },
  { id: 'tosun', grup: 'Tosun', ad: 'Besi tosunu (yaklaşık 350–500 kg)',
    aciklama: 'Kesif yem ağırlıklı besi; işkembe asitlenmesin diye saman ve silaj her gün bulunmalı.',
    kalem: [{ k: 'misirSilaj', kg: 8 }, { k: 'saman', kg: 1.5 }, { k: 'besiyem', kg: 6.5 }, { k: 'arpa', kg: 1.5 }] },
  { id: 'dana', grup: 'Dana', ad: 'Dana (6–12 aylık)',
    aciklama: 'Büyüme dönemi: kaliteli kuru ot ve yonca, yanında besi yemi.',
    kalem: [{ k: 'yonca', kg: 1.5 }, { k: 'misirSilaj', kg: 2 }, { k: 'besiyem', kg: 3.5 }, { k: 'arpa', kg: 0.5 }] },
  { id: 'buzagi', grup: 'Buzağı', ad: 'Buzağı (sütten kesmeye yakın)',
    aciklama: 'Asıl besin süttür (günde vücut ağırlığının %10–15\'i). Başlangıç yemi ilk haftadan önüne konur; az miktar yonca verilebilir.',
    kalem: [{ k: 'buzyem', kg: 1.6 }, { k: 'yonca', kg: 0.25 }] },
];

const GRUP: Record<string, string> = { sutyem: 'Süt yemi', besiyem: 'Besi yemi', buzyem: 'Buzağı yemi', saman: 'Saman', mineral: 'Mineral / katkı',
  misirSilaj: 'Silaj', otSilaj: 'Silaj', yoncaSilaj: 'Silaj', yonca: 'Kuru ot / yonca', cayir: 'Kuru ot / yonca', fig: 'Kuru ot / yonca', kuruOt: 'Kuru ot / yonca' };
/** tablo anahtarından hesap için sanal yem */
const sanalYem = (k: string): Yem => ({ id: k, ad: BESIN_TABLO[k].ad.replace(/\s*\(.*\)$/, ''), grup: GRUP[k] ?? 'Diğer', kg: 0, ortKgFiyat: 0 });

/** Örnek rasyonun tablo değerleriyle besin hesabı */
export function ornekBesin(o: OrnekRasyon): RasyonBesin {
  return rasyonBesin(Object.fromEntries(o.kalem.map((x) => [x.k, x.kg])), o.kalem.map((x) => sanalYem(x.k)), o.grup, o.sutKg);
}

/** Tablo anahtarı yemin hesaptaki kendi anahtarıyla aynı mı (test için) */
export const sanalAnahtar = (k: string) => tabloAnahtari(sanalYem(k));

/** Benzer yem: elde aynı yem yoksa yerine kullanılabilecekler (sırayla) */
const YERINE: Record<string, string[]> = {
  yonca: ['yoncaSilaj', 'fig', 'kuruOt', 'cayir'], kuruOt: ['cayir', 'fig', 'yonca'], cayir: ['kuruOt', 'fig'], fig: ['kuruOt', 'yonca'],
  sutyem: [], besiyem: ['sutyem'], arpa: ['bugday', 'misir'], misir: ['arpa', 'bugday'], bugday: ['arpa'],
  misirSilaj: [], saman: [], soya: ['aycicek', 'pamuk'],
};

export interface Eslesme { kalem: Record<string, number>; yerine: { ornek: string; yem: string }[]; eksik: string[] }
/** Örnek rasyonu işletmenin yemlerine eşler: önce aynı tür, yoksa benzeri; bulunamayanlar eksik listesinde (tablo adıyla) */
export function ornegiEsle(o: OrnekRasyon, yemler: Yem[]): Eslesme {
  const bul = (k: string) => yemler.find((y) => tabloAnahtari(y) === k);
  const kalem: Record<string, number> = {}; const yerine: Eslesme['yerine'] = []; const eksik: string[] = [];
  for (const x of o.kalem) {
    let y = bul(x.k);
    if (!y) for (const a of YERINE[x.k] ?? []) { y = bul(a); if (y) { yerine.push({ ornek: BESIN_TABLO[x.k].ad, yem: y.ad }); break; } }
    if (y) kalem[y.id] = Math.round(((kalem[y.id] ?? 0) + x.kg) * 10) / 10;
    else eksik.push(BESIN_TABLO[x.k].ad);
  }
  return { kalem, yerine, eksik };
}
