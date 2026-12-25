/**
 * Bir litre sütün maliyeti (Sürüm 5.24). Takvim ayı üzerinden hesaplanır: maaş, elektrik gibi aylık giderler ayda bir yazıldığı için
 * "son 30 gün" bunları bazen iki kez, bazen hiç saymazdı.
 *  - Yem: yalnız ineklerin (sağmal ve kuru) yediği yem; o gün geçerli rasyon × o günkü fiyat (karlilikHesapla ile aynı hesap). Yem alımı sayılmaz,
 *    çünkü bir ayda alınan yem birkaç ay yenir. Düve, dana, tosun ve buzağının yemi süte yazılmaz.
 *  - Doğrudan sütün gideri: kooperatif kesintileri, sağım makinesi bakımı, ineğe bağlı tedavi ve tohumlama.
 *  - Ortak gider (işçilik, elektrik, yakıt…): ineklerin yemdeki payı kadarı süte yazılır.
 *  - Hayvan alımı ve ailenin kendi emeği katılmaz.
 * Sütü yazılmamış günler, yazılan günlerin ortalaması kadar sayılır (yoksa yem tam, süt eksik sayılır ve maliyet şişerdi).
 */
import { addDays, diffDays, isoD, r2, today } from '../lib/format';
import { fiyatTarihte } from './fiyat';
import { ggListesi } from './gelirGider';
import { gununGrubu, karlilikHesapla, kayitBasi, type KarKaynak } from './karlilik';
import type { Hayvan, SutGun } from './types';

export type MaliyetEksik = 'yem' | 'yemKismi' | 'sutGun' | 'isci' | 'elektrik' | 'fiyat';
export interface MaliyetKalemi { ad: string; tutar: number; /** ₺/L */ litre: number }
export interface AyMaliyet {
  ay: Date; bas: Date; bit: Date; bitmis: boolean;
  /** sutYok: ayda yeterli süt kaydı yok; yemYok: ineklerin rasyonu veya yem fiyatı yok; gecmisYok: ineklerin çoğunun o aydan önceki doğumu
   *  yazılmamış (yalnız son doğumu bilinen inek eski aylarda düve sanılır, maliyet olduğundan düşük çıkardı). Bunlarda rakam gösterilmez. */
  durum: 'tamam' | 'sutYok' | 'yemYok' | 'gecmisYok';
  gun: number; sutGun: number; /** yazılmayan günler ortalamayla tamamlanmış litre */ litre: number;
  maliyet?: number; fiyat?: number; kalan?: number; kalemler: MaliyetKalemi[];
  /** ortak giderlerin süte yazılan payı (0–1) */
  pay: number; eksik: MaliyetEksik[];
}
export type MaliyetKaynak = KarKaynak & { sut: Record<string, SutGun | null> };

/** Süt sayılması için gereken en az gün */
const EN_AZ_GUN = 7;
const TAM_SUTE = new Set(['Kooperatif kesintileri', 'Sağım makinesi bakımı', 'Tohumlama']);
const HARIC = new Set(['Yem', 'Hayvan alımı']);

const inekMi = (a: Hayvan, d: Date) => a.cins === 'D' && /İnek$/.test(gununGrubu(a, d));
/** O gün için doğum kaydı yok ama yaşına göre inekti (3 yaşını geçmiş ve sonradan doğum kaydı var) */
const gecmisiEksik = (a: Hayvan, d: Date) => a.cins === 'D' && gununGrubu(a, d) === 'Düve' && !!a.sonDogum && a.sonDogum > d && diffDays(a.dob, d) > 1095;
const ilkSut = (S: MaliyetKaynak['sut']) => Object.entries(S).filter(([, g]) => g && g.total > 0).map(([k]) => k).sort()[0];

export function ayMaliyeti(v: MaliyetKaynak, ay: Date, T = today()): AyMaliyet {
  const bas0 = new Date(ay.getFullYear(), ay.getMonth(), 1), son = new Date(ay.getFullYear(), ay.getMonth() + 1, 0);
  const bitmis = son < T;
  const bit = bitmis ? son : addDays(T, -1); // bugünün sütü henüz tamam olmayabilir
  // Kayda ay ortasında başlandıysa önceki günlerin yemi de sütü de sayılmaz
  const kb = kayitBasi(v), is = ilkSut(v.sut), isD = is ? new Date(is + 'T00:00') : undefined;
  const bas = [bas0, kb, isD].reduce<Date>((x, d) => (d && d > x ? new Date(d.getFullYear(), d.getMonth(), d.getDate()) : x), bas0);
  const gun = Math.max(0, diffDays(bas, bit) + 1);
  const bG = isoD(bas), sG = isoD(bit);
  const gunler = Object.entries(v.sut).filter(([k, g]) => g && g.total > 0 && k >= bG && k <= sG).map(([, g]) => g!.total);
  const taban: AyMaliyet = { ay: bas0, bas, bit, bitmis, durum: 'sutYok', gun, sutGun: gunler.length, litre: 0, kalemler: [], pay: 1, eksik: [] };
  if (gun < EN_AZ_GUN || gunler.length < EN_AZ_GUN) return taban;
  const litre = (gunler.reduce((x, y) => x + y, 0) / gunler.length) * gun;

  const orta = addDays(bas, Math.floor(gun / 2));
  const inekler = new Set(v.hayvanlar.filter((a) => inekMi(a, orta)).map((a) => a.id));
  let inekYem = 0, tumYem = 0, inekGun = 0, inekYemGun = 0;
  for (const [id, k] of karlilikHesapla(v, bas, bit, T)) {
    const y = -(k.kalemler.find((x) => x.ad === 'Yem maliyeti')?.tutar ?? 0);
    tumYem += y;
    if (inekler.has(id)) { inekYem += y; inekGun += k.gun; inekYemGun += k.yemGun ?? 0; }
  }
  if (!(inekYem > 0)) return { ...taban, durum: 'yemYok', litre, eksik: ['yem'] };
  if (v.hayvanlar.filter((a) => gecmisiEksik(a, orta)).length > inekler.size * 0.15) return { ...taban, durum: 'gecmisYok', litre };
  const pay = inekYem / tumYem;

  const m = new Map<string, number>([['Yem', inekYem]]);
  let isci = false, elektrik = false;
  for (const s of ggListesi(v)) {
    const g = isoD(s.d);
    if (s.tur !== 'gider' || g < isoD(bas0) || g > sG || HARIC.has(s.kategori)) continue;
    if (s.kategori === 'İşçilik') isci = true;
    if (s.kategori === 'Elektrik/su') elektrik = true;
    const o = s.hayvanId ? (inekler.has(s.hayvanId) ? 1 : 0) : TAM_SUTE.has(s.kategori) ? 1 : pay;
    if (o > 0) m.set(s.kategori, (m.get(s.kategori) ?? 0) + s.tutar * o);
  }
  const kalemler = [...m].map(([ad, t]) => ({ ad, tutar: r2(t), litre: r2(t / litre) })).sort((x, y) => y.tutar - x.tutar);
  const maliyet = r2([...m.values()].reduce((x, y) => x + y, 0) / litre);
  const tes = v.teslimatlar.filter((t) => { const g = isoD(t.d); return g >= bG && g <= sG && t.tutar > 0 && t.kabulKg > 0; });
  const tL = tes.reduce((x, t) => x + t.kabulKg, 0);
  const fiyat = tL > 0 ? r2(tes.reduce((x, t) => x + t.tutar, 0) / tL) : fiyatTarihte(v.fiyatlar?.sut ?? [], bit) ?? undefined;
  const eksik: MaliyetEksik[] = [];
  if (inekYemGun < inekGun * 0.9) eksik.push('yemKismi');
  if (gunler.length < gun) eksik.push('sutGun');
  if (!isci) eksik.push('isci');
  if (!elektrik) eksik.push('elektrik');
  if (!fiyat) eksik.push('fiyat');
  return { ...taban, durum: 'tamam', litre, maliyet, fiyat, kalan: fiyat ? r2(fiyat - maliyet) : undefined, kalemler, pay, eksik };
}

/** Son `n` ay, yeniden eskiye (içinde bulunulan ay dahil); süt kaydı başlamadan önceki aylar alınmaz */
export function maliyetAylari(v: MaliyetKaynak, T = today(), n = 6): AyMaliyet[] {
  const ilk = ilkSut(v.sut);
  if (!ilk) return [];
  return Array.from({ length: n }, (_, i) => new Date(T.getFullYear(), T.getMonth() - i, 1))
    .filter((d) => isoD(new Date(d.getFullYear(), d.getMonth() + 1, 0)) >= ilk).map((d) => ayMaliyeti(v, d, T)).filter((x) => x.durum !== 'gecmisYok');
}

/** Kartta gösterilecek ay: hesaplanabilen son bitmiş ay; yoksa içinde bulunulan ay */
export function gosterilecekAy(L: AyMaliyet[]): AyMaliyet | undefined {
  return L.find((x) => x.bitmis && x.durum === 'tamam') ?? L.find((x) => x.durum === 'tamam') ?? L.find((x) => x.durum === 'yemYok') ?? L[0];
}
export const oncekiAy = (L: AyMaliyet[], x: AyMaliyet) => L.find((y) => y.durum === 'tamam' && +y.ay === +new Date(x.ay.getFullYear(), x.ay.getMonth() - 1, 1));

/** İki ay arasında litre maliyetini en çok değiştiren kalem (en az 10 kuruş) */
export function enCokDegisen(x: AyMaliyet, once: AyMaliyet): { ad: string; fark: number } | undefined {
  const adlar = new Set([...x.kalemler, ...once.kalemler].map((k) => k.ad));
  const f = [...adlar].map((ad) => ({ ad, fark: r2((x.kalemler.find((k) => k.ad === ad)?.litre ?? 0) - (once.kalemler.find((k) => k.ad === ad)?.litre ?? 0)) }));
  const e = f.sort((p, q) => Math.abs(q.fark) - Math.abs(p.fark))[0];
  return e && Math.abs(e.fark) >= 0.1 ? e : undefined;
}
