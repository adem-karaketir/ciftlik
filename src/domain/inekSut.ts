/**
 * Hayvan bazlı süt takibi (Bölüm 25.2, Sürüm 3.22).
 * Kurallar:
 *  - Ölçülmeyen inek "ölçülmedi"dir (litre = null); sıfır veya tahmin yazılmaz.
 *  - İlaç bekleme süresindeki ineğin ölçülen sütü tanka katılmaz, günün "ilaçlı" miktarına yazılır.
 *  - Günün sabah/akşam toplamı, o sağımda hayvan ölçümü varsa ölçümlerin toplamıdır; yoksa daha önce toplu girilen değer korunur.
 */
import { addDays, diffDays, isoD, r1, today } from '../lib/format';
import { beklemeAktif, yemGrubu } from './hayvan';
import type { Hayvan, SutGun } from './types';

export type Sagim = 'sabah' | 'aksam' | 'tek';
export interface InekSut { hayvanId: string; tarih: string; sagim: Sagim | 'tek'; litre: number | null; ilacli: boolean }

/** Sağım sırası (Sürüm 3.26): listede olanlar o sırayla, olmayanlar (yeni inekler) sonda küpe sırasıyla */
export function siraUygula<T extends Pick<Hayvan, 'id' | 'kupe'>>(L: T[], sira: string[] = []): T[] {
  const yer = new Map(sira.map((id, i) => [id, i]));
  return [...L].sort((a, b) => (yer.get(a.id) ?? 1e9) - (yer.get(b.id) ?? 1e9) || a.kupe.localeCompare(b.kupe, 'tr', { numeric: true }));
}

/** O tarihte sağılan inekler (aktif, sağmal); işletmenin sağım sırasıyla (yoksa küpe sırasıyla) */
export const sagmallar = (L: Hayvan[], tarih: Date, sira: string[] = []) =>
  siraUygula(L.filter((a) => a.yasam === 'Aktif' && yemGrubu(a, tarih) === 'Sağmal İnek'), sira);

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

const AD = { sabah: 'Sabah', aksam: 'Akşam' } as const;
/** Bir sağıma elle (toplu) girilmiş miktarın yerine ineklerin ölçüm toplamının geçmesi (yeni null: miktar silinir) */
export interface TopluDegisim { ad: string; kayitli: number; yeni: number | null }

/**
 * Hayvan ölçümü değişince günün süt toplamı (veritabanındaki inek_sut_kaydet ile aynı kural; Sürüm 4.93):
 *  - Bir sağımın toplamı ölçümlerin toplamına eşitse ölçümlerden gelmiştir; ölçüm değişince ya da silinince o da değişir.
 *  - Eşit değilse ELLE girilmiştir. Yalnız o sağımın ölçümü değişirse yerini ölçümler alır (`toplu` döner, kayıttan önce kullanıcıya sorulur);
 *    başka sağımın ölçümü elle girilen miktara dokunmaz.
 *  - İlaçlı sütün ölçümlerden gelmeyen (elle yazılan) bölümü de korunur. Toplu miktarın yerini ölçümler alınca ilaçlı süt azalacaksa
 *    (toplam aynı kalsa bile) azalan miktar satışa geçer: `ilacliDusen` döner ve ayrıca sorulur; ilacliAzalt=true onaylanmış demektir (Sürüm 4.97).
 *  - Bir sağımın son ölçümü silinince o sağımın miktarı da silinir. Ölçüm toplamı elle girilen miktara rastlantıyla eşit olabilir ve kaynağı
 *    sayıdan anlaşılamaz: `silinen` döner, kullanıcıya sorulur (Sürüm 4.97).
 * once / sonra: günün ölçümleri, kayıttan önce ve sonra. sagim: değiştirilen sağım.
 */
export function gunHesapla(once: InekSut[], sonra: InekSut[], tarih: Date, sagim: Sagim, mevcut: SutGun | null | undefined, ilacliAzalt = false) {
  const t = isoD(tarih);
  const say = (K: InekSut[]) => {
    const g = K.filter((k) => k.tarih === t && k.litre != null);
    const top = (f: (k: InekSut) => boolean) => r1(g.filter(f).reduce((a, k) => a + r1(k.litre ?? 0), 0));
    return { n: g.length, var_: (s: Sagim) => g.some((k) => k.sagim === s), top: (s: Sagim) => top((k) => k.sagim === s), ilacli: top((k) => k.ilacli) };
  };
  const o = say(once), s = say(sonra), fark = (a: number, b: number) => Math.abs(a - b) > 0.05;
  const anahtar = (K: InekSut[]) => K.filter((k) => k.tarih === t && k.sagim === sagim && k.litre != null).map((k) => `${k.hayvanId}:${k.litre}`).sort().join();
  const degisti = anahtar(once) !== anahtar(sonra);
  // Yalnız günün toplamı elle girilmiş: "günlük toplam" kaydı ya da ölçümlerle açıklanamayan, sabah/akşam ayrımı olmayan toplam
  const eskiTek = !!mevcut && (!!mevcut.tek || (mevcut.sabah == null && mevcut.aksam == null && mevcut.total > 0 && fark(mevcut.total, o.top('tek'))));
  const kayit = { sabah: mevcut && !eskiTek ? mevcut.sabah ?? null : null, aksam: mevcut && !eskiTek ? mevcut.aksam ?? null : null };
  let toplu: TopluDegisim | null = null, silinen: TopluDegisim | null = null, elleKaldi = false;
  const hesap = (x: 'sabah' | 'aksam'): number | null => {
    const e = kayit[x], elle = e != null && (!o.var_(x) || fark(e, o.top(x)));
    if (elle && !(x === sagim && degisti && s.var_(x))) { elleKaldi = elleKaldi || e > 0; return e; }
    const yeni = s.var_(x) ? s.top(x) : null;
    if (!elle && e != null && e > 0 && x === sagim && degisti && yeni == null) silinen = { ad: AD[x], kayitli: e, yeni: null };
    if (elle && e > 0 && yeni != null) toplu = { ad: `${AD[x]} (toplu girilen)`, kayitli: e, yeni };
    return yeni;
  };
  const sabah = hesap('sabah'), aksam = hesap('aksam');
  // "Günlük toplam" kaydında sabah/akşam ayrımı bilinmez: ölçüm değişmedikçe (ya da hiç ölçüm kalmayınca) toplam kalır,
  // değişince günün toplamı ölçümlerden kurulur
  const tekKaldi = eskiTek && (!degisti || s.n === 0);
  const toplam = tekKaldi ? mevcut!.total : r1((sabah ?? 0) + (aksam ?? 0) + s.top('tek'));
  if (eskiTek && !tekKaldi && mevcut!.total > 0) toplu = { ad: 'Günün toplamı (toplu girilen)', kayitli: mevcut!.total, yeni: toplam };
  if (sagim === 'tek' && !eskiTek && mevcut && mevcut.total > 0 && o.var_('tek') && !s.var_('tek')) silinen = { ad: 'Günün toplamı', kayitli: mevcut.total, yeni: toplam || null };
  const eskiIlacli = mevcut?.ilacli ?? 0;
  // Ölçümlerin söylediği ilaçlı süt; kayıtlı olandan azsa nedeni ne olursa olsun kullanıcıya sorulur (Sürüm 4.98; veritabanındaki karşılığı 79. dosya)
  const aday = !toplu ? r1(s.ilacli + Math.max(0, eskiIlacli - o.ilacli)) : elleKaldi ? Math.max(s.ilacli, eskiIlacli) : s.ilacli;
  const ilacliDusen: TopluDegisim | null = eskiIlacli - aday > 0.05 ? { ad: 'İlaçlı süt', kayitli: eskiIlacli, yeni: aday } : null;
  const ilacli = ilacliDusen && !ilacliAzalt ? eskiIlacli : aday;
  const td = toplu as TopluDegisim | null;
  return { sabah, aksam, toplam, ilacli, tek: tekKaldi, toplu: td && fark(td.kayitli, td.yeni ?? 0) ? td : null, silinen: silinen as TopluDegisim | null, ilacliDusen };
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

/** Ölçüm/tank farkı (Bölüm 25.2): sayılan (veya teslim edilen) − hesaplanan. Fark hiçbir ineğe dağıtılmaz. */
export function olcumTankFarki(hesaplanan: number, olculen: number) {
  const fark = r1(olculen - hesaplanan);
  const oran = hesaplanan > 0 ? Math.round((fark / hesaplanan) * 1000) / 10 : null;
  return { fark, oran, onemli: Math.abs(fark) >= 5 && (oran == null || Math.abs(oran) >= 2) };
}

/**
 * Laktasyon özeti ve eğrisi (Bölüm 25.2): son doğumdan bu yana ölçülen süt.
 * Eğri haftalık ortalamadır (yalnız tam ölçülen günler); ölçülmeyen hafta boş kalır, tahmin yapılmaz.
 */
export function laktasyonOzeti(K: InekSut[], hayvanId: string, sonDogum: Date | undefined, T = today()) {
  const g = hayvanSutGecmisi(K, hayvanId);
  const bas = sonDogum ? isoD(sonDogum) : '0000';
  const lak = g.satirlar.filter((s) => s.tarih >= bas);
  const gun = sonDogum ? diffDays(sonDogum, T) : null;
  const toplam = r1(lak.reduce((a, s) => a + s.toplam, 0));
  const son7 = r1(lak.filter((s) => s.tarih > isoD(addDays(T, -7))).reduce((a, s) => a + s.toplam, 0));
  const ayBas = isoD(new Date(T.getFullYear(), T.getMonth(), 1));
  const buAy = r1(lak.filter((s) => s.tarih >= ayBas).reduce((a, s) => a + s.toplam, 0));
  const haftaSay = sonDogum ? Math.min(52, Math.floor(diffDays(sonDogum, T) / 7) + 1) : 0;
  const haftalar: (number | null)[] = Array.from({ length: haftaSay }, () => null);
  if (sonDogum) {
    const top = new Array(haftaSay).fill(0), say = new Array(haftaSay).fill(0);
    lak.filter((s) => !s.eksik).forEach((s) => { const h = Math.floor(diffDays(sonDogum, new Date(s.tarih + 'T00:00')) / 7); if (h >= 0 && h < haftaSay) { top[h] += s.toplam; say[h]++; } });
    for (let h = 0; h < haftaSay; h++) if (say[h]) haftalar[h] = r1(top[h] / say[h]);
  }
  let tepe: { hafta: number; ort: number } | null = null;
  haftalar.forEach((v, h) => { if (v != null && (!tepe || v > tepe.ort)) tepe = { hafta: h + 1, ort: v }; });
  return { gun, toplam, olculenGun: lak.length, son7, buAy, haftalar, tepe: tepe as { hafta: number; ort: number } | null };
}

/* ---------- Sağım sayısı ve haftalık ölçüm günü (Sürüm 4.35) ---------- */
export const HAFTA_GUNLERI = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'] as const;

/** Veritabanındaki ölçüm günü değerini güvenle okur (0-6 dışı → her gün) */
export function olcumGunuOku(v: unknown): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return Number.isInteger(n) && n >= 0 && n <= 6 ? n : null;
}

/** Bu tarih inek inek ölçüm günü mü? (ölçüm günü seçilmemişse her gün ölçüm günüdür) */
export const olcumGunuMu = (olcumGunu: number | null, tarih: Date) => olcumGunu == null || tarih.getDay() === olcumGunu;

/** Seçili günden sonraki ilk ölçüm günü (bugün ölçüm günüyse bugün) */
export function sonrakiOlcumGunu(olcumGunu: number | null, tarih: Date): Date {
  if (olcumGunu == null) return tarih;
  return addDays(tarih, (olcumGunu - tarih.getDay() + 7) % 7);
}

/** Formda kullanılacak sağım: tek sağımlı işletmede 'tek', değilse saate göre sabah/akşam */
export const varsayilanSagim = (sagimSayisi: 1 | 2, saat = new Date().getHours()): Sagim => (sagimSayisi === 1 ? 'tek' : saat < 13 ? 'sabah' : 'aksam');
export const sagimAdi = (s: Sagim) => (s === 'sabah' ? 'sabah' : s === 'aksam' ? 'akşam' : 'günlük');

/**
 * Rasyon önerisi için ineğin günlük sütü (Sürüm 4.53): son 14 günde iki sağımı da (veya tek sağımı) ölçülmüş günlerin
 * en yeni 7'sinin ortalaması (litre); ölçüm yoksa null.
 */
export function hayvanGunlukSut(K: InekSut[], hayvanId: string, T = today()): number | null {
  const sinir = isoD(addDays(T, -14)), bugun = isoD(T);
  const tam = hayvanSutGecmisi(K, hayvanId).satirlar.filter((s) => !s.eksik && s.tarih >= sinir && s.tarih <= bugun).slice(0, 7);
  return tam.length ? Math.round((tam.reduce((t, s) => t + s.toplam, 0) / tam.length) * 10) / 10 : null;
}

/** Sürünün inek başı günlük sütü (litre): son 7 günün (bugün hariç) kayıtlı günlük toplamlarının ortalaması ÷ sağmal inek sayısı */
export function suruInekBasiSut(sut: Record<string, SutGun | null>, sagmal: number, T = today()): number | undefined {
  let top = 0, n = 0;
  for (let i = 1; i <= 7; i++) { const v = sut[isoD(addDays(T, -i))]?.total ?? 0; if (v > 0) { top += v; n++; } }
  return n && sagmal > 0 ? top / n / sagmal : undefined;
}
