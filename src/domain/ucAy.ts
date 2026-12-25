/**
 * Önümüzdeki 3 ay (Sürüm 5.24): beklenen doğumlar, kuruya çıkacaklar, yaklaşık süt ve bitecek yemler.
 * Süt tahmini: tankın son 7 gün ortalaması ineklere bölünür (ölçüm varsa ölçüme göre), her ineğin sütü laktasyon eğrisiyle ilerletilir;
 * kuruya çıkan düşer, doğuran 5 gün sonra eklenir. Yeni gebelik, hastalık, yem ve hava değişikliği bilinemez; bu yüzden "yaklaşık"tır.
 */
import { addDays, diffDays, isoD, today } from '../lib/format';
import { UREME_AYAR, kategori, uremeBilgi } from './hayvan';
import { inekOrtalama, woodSekli } from './hayvanAnaliz';
import { stokTahmini } from './stok';
import type { InekSut } from './inekSut';
import type { Hayvan, SutGun, Yem } from './types';

export const UFUK_GUN = 91;
/** ağız sütü döneminde tanka katılmaz */
const AGIZ_GUN = 5;
/** ilk doğumunu yapan düve, ineklerden daha az süt verir */
const DUVE_ORAN = 0.8;

export interface AyIsi { a: Hayvan; tarih: Date; tur: 'dogum' | 'kuru'; gecikti: boolean }
export interface AyPlani { ay: Date; dogum: number; kuru: number; isler: AyIsi[] }
export interface UcAy {
  aylar: AyPlani[]; dogum: number; kuru: number;
  /** haftalık yaklaşık günlük süt (ilk nokta bugün); süt kaydı yoksa boş */
  sut: { d: Date; litre: number }[];
  yemler: { ad: string; id: string; bitis: Date; kalanGun: number }[];
  /** tohumlanmış, gebeliği yazılmamış: 3 ay içinde doğurabilir */
  belirsiz: Hayvan[];
}

export function ucAy(v: { hayvanlar: Hayvan[]; sut: Record<string, SutGun | null>; inekSut: InekSut[]; yemler: Yem[] }, gunlukYem: Record<string, number>, T = today()): UcAy {
  const son = addDays(T, UFUK_GUN), H = v.hayvanlar.filter((a) => a.yasam === 'Aktif' && a.cins === 'D');
  const isler: AyIsi[] = [], belirsiz: Hayvan[] = [];
  for (const a of H) {
    const u = uremeBilgi(a, T);
    if (u?.durum === 'Gebe') {
      if (u.dogum <= son) isler.push({ a, tarih: u.dogum, tur: 'dogum', gecikti: u.dogum < T });
      if (a.lakt === 'Sağmal' && u.kuru <= son) isler.push({ a, tarih: u.kuru, tur: 'kuru', gecikti: u.kuru < T });
    } else if (u?.durum === 'Tohumlandı' && u.gun + UFUK_GUN >= UREME_AYAR.gebelik) belirsiz.push(a);
  }
  isler.sort((x, y) => +x.tarih - +y.tarih);
  const aylar: AyPlani[] = [];
  for (let d = new Date(T.getFullYear(), T.getMonth(), 1); d <= son; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
    // Günü geçmiş işler ilk ayda görünür
    const L = isler.filter((x) => { const g = x.tarih < T ? T : x.tarih; return g.getFullYear() === d.getFullYear() && g.getMonth() === d.getMonth(); });
    aylar.push({ ay: d, isler: L, dogum: L.filter((x) => x.tur === 'dogum').length, kuru: L.filter((x) => x.tur === 'kuru').length });
  }
  const yemler = v.yemler.flatMap((y) => { const t = stokTahmini(y.kg, gunlukYem[y.id] ?? 0, undefined, T); return !t.yok && y.kg > 0 && t.kalanGun <= UFUK_GUN ? [{ ad: y.ad, id: y.id, bitis: t.bitis, kalanGun: t.kalanGun }] : []; })
    .sort((x, y) => x.kalanGun - y.kalanGun);
  return { aylar, dogum: isler.filter((x) => x.tur === 'dogum').length, kuru: isler.filter((x) => x.tur === 'kuru').length, sut: sutTahmini(v, H, T), yemler, belirsiz };
}

function sutTahmini(v: { sut: Record<string, SutGun | null>; inekSut: InekSut[] }, H: Hayvan[], T: Date): { d: Date; litre: number }[] {
  const g = Array.from({ length: 7 }, (_, i) => v.sut[isoD(addDays(T, -1 - i))]?.total ?? 0).filter((x) => x > 0);
  const sag = H.filter((a) => a.lakt === 'Sağmal' && kategori(a, T) === 'İnek');
  if (!g.length || !sag.length) return [];
  const tank = g.reduce((x, y) => x + y, 0) / g.length, ort = inekOrtalama(v.inekSut, T);
  const dim = (a: Hayvan) => (a.sonDogum ? Math.max(1, diffDays(a.sonDogum, T)) : 150);
  const olc = sag.filter((a) => ort.has(a.id));
  const birim0 = olc.length ? olc.reduce((t, a) => t + ort.get(a.id)!, 0) / olc.reduce((t, a) => t + woodSekli(dim(a)), 0) : 1;
  const pay = new Map(sag.map((a) => [a.id, ort.get(a.id) ?? birim0 * woodSekli(dim(a))]));
  const k = tank / [...pay.values()].reduce((x, y) => x + y, 0);
  const birim = (birim0 || 1) * k;
  return Array.from({ length: UFUK_GUN / 7 + 1 }, (_, h) => {
    const t = h * 7, d = addDays(T, t);
    let L = 0;
    for (const a of H) {
      const u = uremeBilgi(a, T), gebe = u?.durum === 'Gebe' ? u : null;
      // Günü geçmiş doğum veya kuruya çıkarma bir hafta içinde olacak sayılır
      const dg = gebe ? (gebe.dogum < T ? addDays(T, 6) : gebe.dogum) : null, kr = gebe ? (gebe.kuru < T ? addDays(T, 6) : gebe.kuru) : null;
      if (dg && d >= addDays(dg, AGIZ_GUN)) L += birim * woodSekli(diffDays(dg, d)) * (kategori(a, T) === 'Düve' ? DUVE_ORAN : 1);
      else if (pay.has(a.id) && !(kr && d >= kr)) L += pay.get(a.id)! * k * (woodSekli(dim(a) + t) / woodSekli(dim(a)));
    }
    return { d, litre: L };
  });
}
