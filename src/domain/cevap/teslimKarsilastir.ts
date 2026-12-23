/**
 * Süt teslimi karşılaştırması (deneme): çiftlikte "satışa ayrılan" süt ile teslimatta "kabul edilen" süt yan yana.
 * İKİ kayıt vardır, bağımsız üçüncü ölçüm yoktur: fark gösterilir ama kimin yanlış yazdığı SÖYLENMEZ.
 * Çiftlikte yazılmamış gün veya yalnız bir sağımı yazılmış gün, teslimi olduğundan fazla gösterir: fark o günlerle açıklanabiliyorsa yön SÖYLENMEZ.
 * Süt tankta bekleyip ertesi gün gidebilir; bu yüzden gün gün değil dönem toplamı karşılaştırılır ve bir günlük süt kadar pay bırakılır.
 */
import { addDays, isoD, r1 } from '../../lib/format';
import type { SutGun, Teslimat } from '../types';

export interface TeslimSonuc {
  durum: 'yakin' | 'eksik' | 'fazla' | /** fazlalık, çiftlikte yazılmamış günlerden gelebilir */ 'kayitsiz' | 'yetersiz'; bas: Date; bit: Date;
  /** çiftlikte satışa ayrılan */ ayrilan: number; /** teslimatta kabul edilen */ kabul: number; /** kabul − ayrılan */ fark: number;
  /** tankta kalabilecek süt için bırakılan pay */ pay: number;
  kayitGun: number; /** günde birden çok sağım varken yalnız biri yazılmış gün */ yarimGun: number; gun: number; teslimSayi: number;
  /** teslim edilen ile kabul edilen arasındaki, teslimatta yazılı fark (ret, eksik kabul) */ kabulEdilmeyen: number;
  /** teslimatı olup çiftlikte süt kaydı olmayan gün sayısı */ kayitsizTeslim: number;
}

export function teslimKarsilastir(sut: Record<string, SutGun | null>, teslimatlar: Teslimat[], bas: Date, bit: Date, sagimSayisi = 2): TeslimSonuc {
  const yarim: number[] = [];
  let ayrilan = 0, kayitGun = 0, gun = 0, enCok = 0;
  for (let d = bas; d <= bit; d = addDays(d, 1)) { gun++; const g = sut[isoD(d)]; if (g) { kayitGun++; ayrilan += g.sold; enCok = Math.max(enCok, g.sold); if (sagimSayisi > 1 && !g.tek && !(g.sabah && g.aksam) && (g.sabah || g.aksam)) yarim.push(g.sold); } }
  const T = teslimatlar.filter((t) => isoD(t.d) >= isoD(bas) && isoD(t.d) <= isoD(bit)), kabul = T.reduce((x, t) => x + t.kabulKg, 0), fark = kabul - ayrilan;
  const S = { bas, bit, ayrilan: r1(ayrilan), kabul: r1(kabul), fark: r1(fark), pay: r1(enCok), kayitGun, yarimGun: yarim.length, gun, teslimSayi: T.length, kabulEdilmeyen: r1(T.reduce((x, t) => x + Math.max(0, t.teslimKg - t.kabulKg), 0)),
    kayitsizTeslim: new Set(T.map((t) => isoD(t.d)).filter((d) => !sut[d])).size };
  // Günlerin yarısından çoğunda bütün sağımlar yazılmış olmalıdır; yoksa bir günlük sütün ne olduğu bilinemez.
  // Süt kaydı eksik günler "kooperatif fazla yazmış" gibi görünür; kayıt yetmiyorsa karşılaştırma verilmez
  if (gun < 7 || kayitGun < gun * 0.9 || kayitGun - yarim.length <= gun * 0.5 || !T.length) return { ...S, durum: 'yetersiz' };
  const eksikPay = enCok * (gun - kayitGun) + yarim.reduce((t, x) => t + enCok - x, 0);
  if (fark > enCok && fark <= enCok + eksikPay) return { ...S, durum: 'kayitsiz' };
  return { ...S, durum: Math.abs(fark) <= enCok ? 'yakin' : fark < 0 ? 'eksik' : 'fazla' };
}
