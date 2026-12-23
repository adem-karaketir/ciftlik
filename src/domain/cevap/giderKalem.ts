/** "Mazota ne kadar harcadım": günlük sözün Gelir-gider ekranındaki hangi kaleme düştüğü. Karşılığı tek olmayan söz ("bakım") bilerek YOKTUR. */
import { isimAnahtar } from '../../lib/ara';
import { fmtD, r2, tl } from '../../lib/format';
import type { GIDER_KATEGORI, GGSatir } from '../gelirGider';

type Kalem = typeof GIDER_KATEGORI[number];
/** kok: sadeleşmiş söz (sorgu.ts ek kurallarıyla genişler) • not: kalem sorulandan genişse cevapta söylenir */
export const GIDER_KALEM: { ad: Kalem; kok: string; not?: string }[] = [
  { ad: 'Yakıt', kok: 'mazot|yakit|benzin|motorin|akaryakit', not: 'Mazot, benzin ve diğer yakıtlar aynı kalemde tutulur; ayrı ayrı hesaplanamaz.' },
  { ad: 'Veteriner/ilaç', kok: 'vet|veteriner|vetriner|veterner|baytar|ilac', not: 'Veteriner ve ilaç aynı kalemde tutulur; ayrı ayrı hesaplanamaz.' },
  { ad: 'Elektrik/su', kok: 'elektrik|elektrig|cereyan', not: 'Elektrik ve su aynı kalemde tutulur; ayrı ayrı hesaplanamaz.' },
  { ad: 'İşçilik', kok: 'isci|iscilik|iscilig|coban|maas|yevmiye', not: 'Maaş, yevmiye ve diğer işçilik ödemeleri aynı kalemde tutulur; ayrı ayrı hesaplanamaz.' },
  { ad: 'Tohumlama', kok: 'tohumlama|tohum' },
  { ad: 'Nakliye', kok: 'nakliye' },
  { ad: 'Bakım-onarım', kok: 'tamir|tamirat|onarim', not: 'Sağım makinesi bakımı ayrı kalemdedir, buna katılmadı.' },
];
export const KALEM_KOK = GIDER_KALEM.map((x) => x.kok).join('|');

/** Bir kalemin dönemdeki kayıtları. Aynı söz başka kaleme yazılmışsa söylenir, toplama katılmaz (hangisinin doğru olduğuna kişi karar verir). */
export function kalemDokum(L: GGSatir[], kalem: string) {
  const g = GIDER_KALEM.find((x) => x.ad === kalem)!, soz = new RegExp(`(?:^|[^a-z])(?:${g.kok})`);
  const gider = L.filter((s) => s.tur === 'gider'), bu = gider.filter((s) => s.kategori === kalem), eksik: string[] = g.not ? [g.not] : [];
  const baska = gider.filter((s) => s.kategori !== kalem && s.kaynak === 'elle' && soz.test(isimAnahtar(s.ac)));
  if (baska.length) eksik.push(`Açıklamasında buna benzer söz geçen ${baska.length} kayıt başka kalemde (${[...new Set(baska.map((s) => s.kategori))].join(', ')}), toplama katılmadı: ${tl(r2(baska.reduce((t, s) => t + s.tutar, 0)), 0)}.`);
  if (bu.length > 5) eksik.push(`Son 5 kayıt listelendi; dönemde ${bu.length} kayıt var.`);
  return { toplam: r2(bu.reduce((t, s) => t + s.tutar, 0)), sayi: bu.length, eksik, satirlar: bu.slice(0, 5).map((s) => ({ ad: s.ac || kalem, deger: tl(s.tutar, 0), not: fmtD(s.d) })) };
}
