import { isoD } from '../lib/format';
import type { Hayvan, Yem, YemHareket } from './types';
import { yemGrubu, type YemGrubu } from './hayvan';

export const GRUPLAR: YemGrubu[] = ['Sağmal İnek', 'Kuru İnek', 'Düve', 'Tosun', 'Dana', 'Buzağı'];

/** Hayvana özel rasyonlar: hayvan id → { yem id → kg/baş/gün } (yalnız şu an geçerli olanlar; Sürüm 4.49, Bölüm 25.4) */
export type HayvanRasyon = Record<string, Record<string, number>>;

/**
 * Hayvanın yediği rasyon (Sürüm 4.49): hayvan bazlı yem açıkken (hr verilince) özel rasyonu olan hayvan kendi rasyonunu,
 * diğerleri bağlı olduğu grubun rasyonunu ("grup varsayılanı") yer.
 */
export function hayvaninRasyonu(a: Hayvan, rasyon: Record<string, Record<string, number>>, hr?: HayvanRasyon): { kalem: Record<string, number>; ozel: boolean; grup: YemGrubu } {
  const grup = yemGrubu(a);
  const o = hr?.[a.id];
  if (o && Object.values(o).some((kg) => kg > 0)) return { kalem: o, ozel: true, grup };
  return { kalem: rasyon[grup] ?? {}, ozel: false, grup };
}

/**
 * Gruplardaki aktif hayvan sayısı ve her yemin günlük tüketimi (rasyon × hayvan sayısı).
 * hr verilirse (hayvan bazlı yem açık) özel rasyonu olan hayvan kendi rasyonuyla sayılır; ozel: gruptaki özel rasyonlu hayvan sayısı.
 */
export function grupTuketimi(hayvanlar: Hayvan[], rasyon: Record<string, Record<string, number>>, hr?: HayvanRasyon) {
  const sayi = Object.fromEntries(GRUPLAR.map((g) => [g, 0])) as Record<YemGrubu, number>;
  const ozel = Object.fromEntries(GRUPLAR.map((g) => [g, 0])) as Record<YemGrubu, number>;
  const gunluk: Record<string, number> = {};
  hayvanlar.filter((a) => a.yasam === 'Aktif').forEach((a) => {
    const r = hayvaninRasyonu(a, rasyon, hr);
    sayi[r.grup]++;
    if (r.ozel) ozel[r.grup]++;
    Object.entries(r.kalem).forEach(([id, kg]) => { if (kg > 0) gunluk[id] = (gunluk[id] ?? 0) + kg; });
  });
  return { sayi, gunluk, ozel };
}

export interface OzelRasyonSatiri { a: Hayvan; grup: YemGrubu; kgBas: number; tlBas: number; kalemler: [string, number][]; fiyatsiz: string[] }
/** Özel rasyonu olan aktif hayvanlar, kg ve maliyetleri (Sürüm 4.49) */
export function ozelRasyonOzeti(hayvanlar: Hayvan[], hr: HayvanRasyon | undefined, yemler: Yem[]) {
  const Y = new Map(yemler.map((y) => [y.id, y]));
  const satirlar: OzelRasyonSatiri[] = [];
  for (const a of hayvanlar) {
    if (a.yasam !== 'Aktif') continue;
    const k = hr?.[a.id];
    if (!k) continue;
    const kalemler = Object.entries(k).filter(([, kg]) => kg > 0);
    if (!kalemler.length) continue;
    let kgBas = 0, tlBas = 0; const fiyatsiz: string[] = [];
    for (const [id, kg] of kalemler) { const f = Y.get(id)?.ortKgFiyat ?? 0; kgBas += kg; tlBas += kg * f; if (!(f > 0)) fiyatsiz.push(id); }
    satirlar.push({ a, grup: yemGrubu(a), kgBas, tlBas, kalemler, fiyatsiz });
  }
  return { satirlar, bas: satirlar.length, kgGun: satirlar.reduce((t, s) => t + s.kgBas, 0), tlGun: satirlar.reduce((t, s) => t + s.tlBas, 0) };
}

/**
 * Yem sayfası özetleri (Sürüm 3.40): en az stok sınırı, rasyonda grup toplamları ve maliyet,
 * kaba / kesif dengesi, hareket filtresi ve günlük tüketimin tek satırda toplanması.
 */

/** Kesif (yoğun) yem türleri ve kaba yem türleri; mineral/katkı ve "Diğer" orana katılmaz */
export const KESIF_TURLER = ['Süt yemi', 'Besi yemi', 'Buzağı yemi'];
export const KABA_TURLER = ['Saman', 'Silaj', 'Kuru ot / yonca', 'Kaba yem'];
export const yemSinifi = (grup: string): 'kesif' | 'kaba' | 'diger' => (KESIF_TURLER.includes(grup) ? 'kesif' : KABA_TURLER.includes(grup) ? 'kaba' : 'diger');

/** En az stok durumu: altında mı, ne kadar eksik, değilse kaç gün sonra sınıra iner */
export type MinDurum = { tanimli: false } | { tanimli: true; min: number; altinda: boolean; eksik: number; gunSonra?: number };
export function minStokDurumu(y: Pick<Yem, 'kg' | 'minStokKg'>, gunlukKg: number): MinDurum {
  const min = y.minStokKg;
  if (!(min != null && min > 0)) return { tanimli: false };
  const kg = Math.max(0, y.kg);
  if (kg < min) return { tanimli: true, min, altinda: true, eksik: min - kg };
  return { tanimli: true, min, altinda: false, eksik: 0, gunSonra: gunlukKg > 0 ? Math.floor((kg - min) / gunlukKg) : undefined };
}

export interface GrupRasyon { grup: string; bas: number; kgBas: number; kgGun: number; tlBas: number; tlGun: number; kesif: number; kaba: number; kalemler: [string, number][]; /** rasyonda olup fiyatı bilinmeyen yemler (maliyete 0 ₺ katılır; Sürüm 3.50) */ fiyatsiz: string[] }
/** Her grubun rasyon toplamı, maliyeti ve kaba/kesif oranı (yaş ağırlık, verilen kg) */
export function rasyonOzeti(gruplar: string[], rasyon: Record<string, Record<string, number>>, sayi: Record<string, number>, yemler: Yem[]) {
  const Y = new Map(yemler.map((y) => [y.id, y]));
  const satirlar: GrupRasyon[] = gruplar.map((g) => {
    const kalemler = Object.entries(rasyon[g] ?? {}).filter(([, kg]) => kg > 0);
    const bas = sayi[g] ?? 0;
    let kgBas = 0, tlBas = 0, kesif = 0, kaba = 0;
    const fiyatsiz: string[] = [];
    for (const [id, kg] of kalemler) {
      const y = Y.get(id);
      kgBas += kg; tlBas += kg * (y?.ortKgFiyat ?? 0);
      if (!(y?.ortKgFiyat && y.ortKgFiyat > 0)) fiyatsiz.push(id);
      const s = y ? yemSinifi(y.grup) : 'diger';
      if (s === 'kesif') kesif += kg; else if (s === 'kaba') kaba += kg;
    }
    const oranT = kesif + kaba;
    return { grup: g, bas, kgBas, kgGun: kgBas * bas, tlBas, tlGun: tlBas * bas, kesif: oranT ? kesif / oranT : 0, kaba: oranT ? kaba / oranT : 0, kalemler, fiyatsiz };
  });
  const kgGun = satirlar.reduce((t, s) => t + s.kgGun, 0), tlGun = satirlar.reduce((t, s) => t + s.tlGun, 0);
  // yalnız o rasyonu yiyen hayvan olan gruplardaki fiyatsız yemler uyarılır
  const fiyatsiz = [...new Set(satirlar.filter((s) => s.bas > 0).flatMap((s) => s.fiyatsiz))];
  return { satirlar, kgGun, tlGun, tl30: tlGun * 30, bas: satirlar.reduce((t, s) => t + s.bas, 0), fiyatsiz };
}

/** Hareket listesi: filtre ve günlük tüketimlerin tek satırda toplanması */
export type HareketFiltre = 'hepsi' | 'alim' | 'tuketim' | 'sayim' | 'fire';
export type HareketSatiri =
  | { tip: 'tek'; h: YemHareket }
  | { tip: 'tuketim'; d: Date; kalemler: YemHareket[]; kg: number };
export function hareketListesi(L: YemHareket[], f: HareketFiltre, feedId?: string, bas?: Date): HareketSatiri[] {
  const uy = (h: YemHareket) => (!feedId || h.feedId === feedId) && (!bas || h.d >= bas)
    && (f === 'hepsi' || (f === 'alim' && h.tur === 'alim') || (f === 'tuketim' && h.tur === 'tuketim') || (f === 'sayim' && h.tur === 'duzeltme') || (f === 'fire' && (h.tur === 'fire' || h.tur === 'iade')));
  const R: HareketSatiri[] = [];
  const gun = new Map<string, Extract<HareketSatiri, { tip: 'tuketim' }>>();
  for (const h of L) {
    if (!uy(h)) continue;
    if (h.tur !== 'tuketim') { R.push({ tip: 'tek', h }); continue; }
    const k = isoD(h.d);
    let s = gun.get(k);
    if (!s) { s = { tip: 'tuketim', d: h.d, kalemler: [], kg: 0 }; gun.set(k, s); R.push(s); }
    s.kalemler.push(h); s.kg += Math.abs(h.kg);
  }
  const t = (s: HareketSatiri) => (s.tip === 'tek' ? s.h.d : s.d).getTime();
  const z = (s: HareketSatiri) => (s.tip === 'tek' ? s.h.zaman?.getTime() ?? 0 : 0);
  return R.sort((a, b) => t(b) - t(a) || z(b) - z(a));
}

/** Sayım farkının nedenleri (Sürüm 3.40); not alanına "Neden: açıklama" olarak yazılır */
export const SAYIM_NEDEN = [
  { v: 'Fire / bozulma', a: 'küf, ıslanma, kemirgen' },
  { v: 'Nem / kuruma', a: 'silaj ve otta normaldir' },
  { v: 'Tartım farkı', a: 'kantar / göz kararı' },
  { v: 'Sayım hatası', a: 'önceki sayım yanlıştı' },
  { v: 'Kayıt dışı kullanım', a: 'başka yere verildi, satıldı' },
  { v: 'Diğer', a: '' },
] as const;

/** Daha önce yazılmış bayi / tedarikçi adları (en sık kullanılan önce) */
export function tedarikciOnerileri(L: YemHareket[]): string[] {
  const n = new Map<string, number>();
  for (const h of L) if (h.tur === 'alim' && h.tedarikci && h.tedarikci !== 'Kooperatif' && h.tedarikci !== 'Diğer') n.set(h.tedarikci, (n.get(h.tedarikci) ?? 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k).slice(0, 8);
}
