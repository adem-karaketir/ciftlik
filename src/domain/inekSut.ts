/**
 * Hayvan bazlı süt takibi (Bölüm 25.2, Sürüm 3.22).
 * Kurallar:
 *  - Ölçülmeyen inek "ölçülmedi"dir (litre = null); sıfır veya tahmin yazılmaz.
 *  - İlaç bekleme süresindeki ineğin ölçülen sütü tanka katılmaz, günün "ilaçlı" miktarına yazılır.
 *  - Günün sabah/akşam toplamı, o sağımda hayvan ölçümü varsa ölçümlerin toplamıdır; yoksa daha önce toplu girilen değer korunur.
 */
import { isoD } from '../lib/format';
import { beklemeAktif, yemGrubu } from './hayvan';
import type { Hayvan, SutGun } from './types';

export type Sagim = 'sabah' | 'aksam';
export interface InekSut { hayvanId: string; tarih: string; sagim: Sagim | 'tek'; litre: number | null; ilacli: boolean }

/** O tarihte sağılan inekler (aktif, sağmal); küpe sırasıyla */
export const sagmallar = (L: Hayvan[], tarih: Date) =>
  L.filter((a) => a.yasam === 'Aktif' && yemGrubu(a, tarih) === 'Sağmal İnek').sort((a, b) => a.kupe.localeCompare(b.kupe, 'tr', { numeric: true }));

export const ilacliMi = (a: Hayvan, tarih: Date) => beklemeAktif(a, tarih);

/** Belirli gün + sağım için hayvan → litre haritası (yalnız ölçülenler) */
export function sagimOlcumleri(K: InekSut[], tarih: Date, sagim: Sagim): Map<string, number> {
  const t = isoD(tarih), m = new Map<string, number>();
  K.forEach((k) => { if (k.tarih === t && k.sagim === sagim && k.litre != null) m.set(k.hayvanId, k.litre); });
  return m;
}

/** Bir sağım girişinden sonra günün yeni kayıt listesi (o gün + sağım için eskiler yerine yenileri) */
export function kayitlariBirlestir(K: InekSut[], tarih: Date, sagim: Sagim, yeni: { hayvanId: string; litre: number | null; ilacli: boolean }[]): InekSut[] {
  const t = isoD(tarih);
  const kalan = K.filter((k) => !(k.tarih === t && k.sagim === sagim));
  return [...kalan, ...yeni.filter((y) => y.litre != null).map((y) => ({ ...y, tarih: t, sagim }))];
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Günün süt toplamı: hayvan ölçümleri + (ölçülmeyen sağım için) önceki toplu değer */
export function gunToplami(K: InekSut[], tarih: Date, mevcut: SutGun | null | undefined) {
  const t = isoD(tarih);
  const gun = K.filter((k) => k.tarih === t && k.litre != null);
  const top = (s: InekSut['sagim'], ilac?: boolean) => r1(gun.filter((k) => k.sagim === s && (ilac === undefined || k.ilacli === ilac)).reduce((a, k) => a + (k.litre ?? 0), 0));
  const var_ = (s: InekSut['sagim']) => gun.some((k) => k.sagim === s);
  // Önceki kayıt "günlük toplam" ise sabah/akşam ayrımı bilinmez; hayvan ölçümü girilince günün toplamı ölçümlerden kurulur
  const eskiSabah = mevcut && !mevcut.tek ? mevcut.sabah ?? null : null;
  const eskiAksam = mevcut && !mevcut.tek ? mevcut.aksam ?? null : null;
  const sabah = var_('sabah') ? top('sabah') : eskiSabah;
  const aksam = var_('aksam') ? top('aksam') : eskiAksam;
  const tek = var_('tek') ? top('tek') : 0;
  const toplam = r1((sabah ?? 0) + (aksam ?? 0) + tek);
  const ilacli = gun.length ? r1(top('sabah', true) + top('aksam', true) + top('tek', true)) : mevcut?.ilacli ?? 0;
  return { sabah, aksam, toplam, ilacli, olculenSagim: (['sabah', 'aksam'] as const).filter(var_), topluSiliniyor: !!mevcut?.tek && mevcut.total > 0 };
}

/** Sağım ekranının canlı özeti */
export function sagimOzeti(inekler: Hayvan[], degerler: Record<string, number | null>, tarih: Date) {
  let olculen = 0, toplam = 0, ilacli = 0;
  inekler.forEach((a) => {
    const v = degerler[a.id];
    if (v == null) return;
    olculen++; toplam += v;
    if (ilacliMi(a, tarih)) ilacli += v;
  });
  return { olculen, sayi: inekler.length, toplam: r1(toplam), ilacli: r1(ilacli), tanka: r1(toplam - ilacli) };
}

/** Hayvan kartı için son günlerin ölçümleri ve özet */
export function hayvanSutGecmisi(K: InekSut[], hayvanId: string) {
  const gunler = new Map<string, { sabah: number | null; aksam: number | null; tek: number | null }>();
  K.filter((k) => k.hayvanId === hayvanId && k.litre != null).forEach((k) => {
    const g = gunler.get(k.tarih) ?? { sabah: null, aksam: null, tek: null };
    g[k.sagim] = k.litre; gunler.set(k.tarih, g);
  });
  const satirlar = [...gunler.entries()].sort((a, b) => b[0].localeCompare(a[0]))
    .map(([tarih, g]) => ({ tarih, ...g, toplam: r1((g.sabah ?? 0) + (g.aksam ?? 0) + (g.tek ?? 0)), eksik: g.tek == null && (g.sabah == null || g.aksam == null) }));
  // Ortalama yalnız iki sağımı da ölçülmüş (veya tek sağım) günlerden: eksik gün düşük ortalama yaratmasın
  const tam = satirlar.filter((s) => !s.eksik);
  const ort = tam.length ? r1(tam.reduce((a, s) => a + s.toplam, 0) / tam.length) : null;
  const enY = tam.length ? tam.reduce((m, s) => (s.toplam > m.toplam ? s : m)) : null;
  const enD = tam.length ? tam.reduce((m, s) => (s.toplam < m.toplam ? s : m)) : null;
  return { satirlar, ort, enY, enD, tamGun: tam.length };
}
