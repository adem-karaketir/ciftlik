/**
 * Rapor tabloları (Sürüm 4.31): Raporlar sayfasındaki her raporun Excel/CSV tablosu ve "Tam rapor" (tek PDF / tek Excel).
 * Aynı tablolar hem tek tek indirmede hem tam raporda kullanılır; finans tabloları ve TL sütunları yalnız finans görebilen (sahip/ortak) içindir.
 */
import type { Veri } from '../data/kaynak';
import type { Hucre } from '../lib/csv';
import type { Hayvan, KoopTur } from './types';
import { ayAd, diffDays, fmtD, isoD, nf, tl, today, yasStr } from '../lib/format';
import { kategori, uremeBilgi } from './hayvan';
import { buzagiKayip, cariRaporu, envanterRaporu, inekSutGeliri, inekSutRaporu, laktasyonGunu, saglikRaporu, sutRaporu, uremeRaporu, yemRaporu, type Aralik } from './rapor';
import { buzagiRaporu } from './buzagiRapor';
import { besiRaporu, type OlcumEksik } from './besiRapor';
import { aralikta, ggListesi, ggOzet } from './gelirGider';
import { karlilikHesapla } from './karlilik';
import { nakitRaporu } from './nakit';
import { fiyatTarihte } from './fiyat';

export interface Tablo {
  /** dosya adı parçası (agrovia_<anahtar>_...) */
  anahtar: string;
  /** Excel sayfa adı (en çok 31 harf) */
  sayfa: string;
  /** PDF'teki bölüm başlığı */
  baslik: string;
  basliklar: string[];
  satirlar: Hucre[][];
  /** PDF'te gösterilecek sütunlar (yoksa hepsi) */
  pdf?: number[];
  /** tablonun altına yazılacak kısa açıklama */
  not?: string;
  /** PDF'te boşsa yazılacak */
  bos?: string;
}

export type RaporVeri = Pick<Veri, 'isletme' | 'hayvanlar' | 'sut' | 'inekSut' | 'teslimatlar' | 'asilar' | 'asiTurleri' | 'koop' | 'yemler' | 'yemHareket' | 'gelirGider' | 'tartimlar' | 'rasyon'> & Partial<Pick<Veri, 'kaynak' | 'tavan' | 'fiyatlar' | 'kgL' | 'hayvanRasyon'>>;

export const KOOP_TUR_AD: Record<KoopTur, string> = { acilis: 'Açılış', sut: 'Süt alacağı', yem: 'Yem borcu', tahsil: 'Tahsilat', odeme: 'Ödeme', kesinti: 'Kesinti', mahsup: 'Mahsup' };
const etiket = (a: Hayvan) => a.kupe + (a.isim ? ` • ${a.isim}` : '');
const cinsAd = (a: Hayvan) => (a.cins === 'D' ? 'Dişi' : 'Erkek');
const icinde = (d: Date, A: Aralik) => d >= A.bas && d <= A.bit;
const r1 = (n: number) => Math.round(n * 10) / 10;

/* ---------------- Hayvanlar: bütün ayrıntılar ---------------- */
export function uremeMetni(a: Hayvan, T = today()): string {
  const u = uremeBilgi(a, T);
  if (!u) return '';
  switch (u.durum) {
    case 'Gebe': return `Gebe, ${u.gun}. gün`;
    case 'Tohumlandı': return `Tohumlandı, ${u.gun} gün`;
    case 'Dinlenmede': return 'Dinlenmede';
    case 'Genç': return 'Genç';
    case 'Boş': return u.sorunlu ? 'Boş, sorunlu' : u.bosBilinmiyor ? 'Boş' : `Boş, ${u.bos} gün`;
  }
}

export function hayvanTablo(v: RaporVeri, A: Aralik, finans: boolean, T = today()): Tablo {
  const H = new Map(v.hayvanlar.map((a) => [a.id, a]));
  const ebeveyn = (id: string | undefined, metin: string | undefined) => { const h = id ? H.get(id) : undefined; return h ? etiket(h) : metin ?? ''; };
  const sutOrt = new Map(inekSutRaporu(v.inekSut, A).satirlar.map((s) => [s.hayvanId, s.ort]));
  const sonTartim = new Map<string, { kg: number; tarih: Date }>();
  for (const t of v.tartimlar ?? []) { const o = sonTartim.get(t.hayvanId); if (!o || t.tarih > o.tarih) sonTartim.set(t.hayvanId, { kg: t.kg, tarih: t.tarih }); }
  const L = [...v.hayvanlar].sort((a, b) => (a.yasam === 'Aktif' ? 0 : 1) - (b.yasam === 'Aktif' ? 0 : 1) || a.kupe.localeCompare(b.kupe, 'tr'));
  const B: [string, boolean, (a: Hayvan) => Hucre][] = [
    ['Küpe', true, (a) => a.kupe],
    ['İsim', true, (a) => a.isim],
    ['Cinsiyet', true, cinsAd],
    ['Doğum tarihi', false, (a) => a.dob],
    ['Yaş', true, (a) => (a.yasam === 'Aktif' ? yasStr(a.dob, T) : '')],
    ['Irk', true, (a) => a.irk],
    ['Kategori', true, (a) => kategori(a, T)],
    ['Amaç', false, (a) => a.amac ?? ''],
    ['Durum', true, (a) => a.yasam],
    ['Süt durumu', true, (a) => a.lakt ?? ''],
    ['Üreme durumu', true, (a) => (a.yasam === 'Aktif' ? uremeMetni(a, T) : '')],
    ['Tohumlama sayısı', false, (a) => (a.ureme && 'n' in a.ureme && a.ureme.n ? a.ureme.n : null)],
    ['Son tohumlama', false, (a) => (a.ureme && (a.ureme.d === 'gebe' || a.ureme.d === 'tohum') ? a.ureme.t : null)],
    ['Boğa / sperma', false, (a) => (a.ureme && (a.ureme.d === 'gebe' || a.ureme.d === 'tohum') ? a.ureme.baba ?? '' : '')],
    ['Beklenen doğum', true, (a) => { const u = a.yasam === 'Aktif' ? uremeBilgi(a, T) : null; return u?.durum === 'Gebe' ? u.dogum : null; }],
    ['Son doğum', false, (a) => a.sonDogum ?? null],
    ['Sağlık', true, (a) => (a.yasam === 'Aktif' ? a.saglik : '')],
    ['Süt bekleme bitişi', false, (a) => (a.bekleme && a.bekleme.sut >= T ? a.bekleme.sut : null)],
    ['Anne', true, (a) => ebeveyn(a.anne, a.anneMetin)],
    ['Baba', true, (a) => ebeveyn(a.baba, a.babaMetin)],
    ['Giriş', false, (a) => a.giris ?? ''],
    ['Alış tarihi', false, (a) => a.alisTarihi ?? null],
    ...(finans ? [['Alış fiyatı (TL)', false, (a: Hayvan) => a.alisFiyati ?? null] as [string, boolean, (a: Hayvan) => Hucre]] : []),
    ['Dönem süt ort. (L/gün)', true, (a) => sutOrt.get(a.id) ?? null],
    ['Son tartım (kg)', false, (a) => sonTartim.get(a.id)?.kg ?? null],
    ['Son tartım tarihi', false, (a) => sonTartim.get(a.id)?.tarih ?? null],
    ['Çıkış tarihi', true, (a) => a.cikis?.tarih ?? null],
    ['Çıkış nedeni', false, (a) => a.cikis?.neden ?? ''],
    ...(finans ? [['Çıkış tutarı (TL)', false, (a: Hayvan) => a.cikis?.tutar ?? null] as [string, boolean, (a: Hayvan) => Hucre]] : []),
    ['Not', false, (a) => a.notlar ?? ''],
  ];
  return {
    anahtar: 'hayvanlar', sayfa: 'Hayvanlar', baslik: 'Hayvan listesi (bütün ayrıntılar)',
    basliklar: B.map((b) => b[0]), satirlar: L.map((a) => B.map((b) => b[2](a))),
    pdf: B.map((b, i) => (b[1] ? i : -1)).filter((i) => i >= 0),
    not: 'Önce sürüdekiler, sonra satılan/kesilen/ölenler. Excel dosyasında doğum, tohumlama, alış, tartım ve not gibi ayrıntılar da vardır.',
    bos: 'Kayıtlı hayvan yok.',
  };
}

export function kategoriTablo(v: RaporVeri, A: Aralik, T = today()): Tablo {
  const r = envanterRaporu(v.hayvanlar, A, T);
  return { anahtar: 'kategori', sayfa: 'Kategoriler', baslik: 'Sürüdeki hayvanlar (kategori)', basliklar: ['Kategori', 'Dişi', 'Erkek', 'Toplam'],
    satirlar: [...r.kategoriler.map((k) => [k.k, k.dis, k.erk, k.dis + k.erk] as Hucre[]), ['Toplam', r.kategoriler.reduce((t, k) => t + k.dis, 0), r.kategoriler.reduce((t, k) => t + k.erk, 0), r.aktif]] };
}

export function cikisTablo(v: RaporVeri, A: Aralik, finans: boolean, T = today()): Tablo {
  const r = envanterRaporu(v.hayvanlar, A, T);
  return { anahtar: 'cikis', sayfa: 'Çıkışlar', baslik: 'Dönemdeki çıkışlar (satış, kesim, ölüm)',
    basliklar: ['Küpe', 'İsim', 'Durum', 'Tarih', 'Neden', ...(finans ? ['Tutar (TL)'] : [])],
    satirlar: r.cikislar.map((a) => [a.kupe, a.isim, a.yasam, a.cikis!.tarih, a.cikis?.neden ?? '', ...(finans ? [a.cikis?.tutar ?? null] : [])]), bos: 'Bu aralıkta çıkış yok.' };
}

/* ---------------- Süt ---------------- */
export function sutTablo(v: RaporVeri, A: Aralik, finans: boolean): Tablo {
  const r = sutRaporu(v.sut, v.teslimatlar, A);
  return { anahtar: 'sut', sayfa: 'Süt', baslik: r.ayBazli ? 'Süt üretimi ve teslimat (aylık)' : 'Süt üretimi ve teslimat (günlük)',
    basliklar: [r.ayBazli ? 'Ay' : 'Tarih', 'Kayıtlı gün', 'Üretim (L)', 'Tanka/satışa (L)', 'Buzağıya (L)', 'Ev/harici (L)', 'Dökülen (L)', 'İlaçlı (L)', 'Teslim (L)', 'Kabul (L)', ...(finans ? ['Tutar (TL)'] : [])],
    satirlar: r.satirlar.map((s) => [r.ayBazli ? ayAd(s.bas) : s.bas, s.gun, s.gun ? s.toplam : null, s.gun ? s.satilan : null, s.gun ? s.buzagi : null, s.gun ? s.harici : null, s.gun ? s.dokulen : null, s.gun ? s.ilacli : null, s.teslimKg || null, s.kabulKg || null, ...(finans ? [s.tutar || null] : [])]),
    not: 'Kaydı olmayan günler boş bırakılır, sıfır sayılmaz.' };
}

/** Yüklenen ölçümlerin dışına çıkıldığında değişim oranı yanıltıcı olur. */
export function inekKapsamUyarisi(v: RaporVeri, A: Aralik, T = today()): string {
  if (v.kaynak !== 'supabase') return '';
  if (v.tavan?.includes('hayvan süt ölçümü')) return 'Ölçüm sınırına ulaşıldı. Toplamlar eksik olabilir. Dönem karşılaştırması gösterilmiyor.';
  const ilk = new Date(T.getFullYear(), T.getMonth(), T.getDate() - 120);
  const gun = Math.round((A.bit.getTime() - A.bas.getTime()) / 86400000) + 1;
  if (A.bas < ilk) return 'Yalnız son 121 günün ölçümleri yüklenir. Seçilen dönemin tamamı yüklü değil. Karşılaştırma gösterilmiyor.';
  if (new Date(A.bas.getFullYear(), A.bas.getMonth(), A.bas.getDate() - gun) < ilk)
    return 'Önceki dönem son 121 günün dışına taşıyor. Karşılaştırma gösterilmiyor.';
  return '';
}

export function inekTablo(v: RaporVeri, A: Aralik, finans = false, T = today()): Tablo {
  const uyari = inekKapsamUyarisi(v, A, T);
  const r = inekSutRaporu(v.inekSut, A);
  const H = new Map(v.hayvanlar.map((a) => [a.id, a]));
  const ref = A.bit < T ? A.bit : T;
  const gelir = finans && v.fiyatlar ? inekSutGeliri(v.inekSut, A, (d) => fiyatTarihte(v.fiyatlar!.sut, d), 1) : null;
  return { anahtar: 'inek', sayfa: 'İnek başı süt', baslik: 'Hayvan başı süt (en çoktan aza)',
    basliklar: ['Küpe / isim', 'Doğumdan geçen gün', 'Ölçülen gün', uyari ? 'Yüklü ölçümler (L)' : 'Toplam (L)', 'Günlük ortalama (L)', 'En yüksek gün (L)', 'İlaçlı (L)', uyari ? 'Karşılaştırma yapılamadı (eksik dönem)' : 'Önceki dönem ort. (L)', 'Değişim (%)',
      ...(gelir ? ['Ölçülen sütün değeri (TL)', 'Günlük süt geliri (TL)'] : [])],
    satirlar: r.satirlar.map((s) => { const a = H.get(s.hayvanId); const g = gelir?.get(s.hayvanId);
      return [a ? etiket(a) : 'Silinmiş hayvan', a ? laktasyonGunu(a, ref) : null, s.gun, s.toplam, s.ort, s.enYuksek, s.ilacli || null, uyari ? null : s.oncekiOrt, uyari ? null : s.degisim,
        ...(gelir ? [g?.olculenDeger ?? null, g?.gunlukGelir ?? null] : [])]; }),
    // PDF dar sayfa: küpe, doğumdan gün, ölçülen gün, toplam, ortalama, değişim (+ günlük gelir)
    pdf: [0, 1, 2, 3, 4, 8, ...(gelir ? [10] : [])],
    not: [uyari, gelir ? 'Süt geliri tahminidir: tanka giden (ilaçsız) süt litresi × o günkü süt fiyatı. Fiyatı girilmemiş günler değere katılmaz. Haftada bir ölçülüyorsa günlük gelire bakın.' : ''].filter(Boolean).join(' ') || undefined,
    bos: uyari || 'Bu aralıkta hayvan bazlı süt ölçümü yok.' };
}

/* ---------------- Üreme ---------------- */
export const OLAY_AD: Record<string, string> = { kizginlik: 'Kızgınlık', tohumlama: 'Tohumlama', gebelik_kontrol: 'Gebelik kontrolü', dogum: 'Doğum', yavru_atma: 'Yavru atma', kuruya_cikarma: 'Kuruya çıkarma', sutten_kesme: 'Sütten kesme', veteriner_muayene: 'Veteriner muayenesi', dogum_erteleme: 'Doğum tarihi düzeltme' };
export const SONUC_AD: Record<string, string> = { gebe: 'Gebe', gebe_degil: 'Gebe değil', tutmadi: 'Tutmadı', anne_oldu: 'Anne doğumda öldü', olu: 'Ölü doğum', olu_dogum: 'Ölü doğum', dogum: 'Canlı doğum' };
export function uremeTablo(v: RaporVeri, A: Aralik): Tablo {
  const S = v.hayvanlar.flatMap((a) => (a.olaylar ?? []).filter((o) => icinde(o.tarih, A)).map((o) => ({ a, o }))).sort((p, q) => p.o.tarih.getTime() - q.o.tarih.getTime());
  return { anahtar: 'ureme', sayfa: 'Üreme', baslik: 'Üreme olayları', basliklar: ['Küpe', 'İsim', 'Olay', 'Tarih', 'Sonuç', 'Boğa', 'Not'],
    satirlar: S.map(({ a, o }) => [a.kupe, a.isim, OLAY_AD[o.olay] ?? o.olay.replace(/_/g, ' '), o.tarih, o.sonuc ? SONUC_AD[o.sonuc] ?? o.sonuc : '', o.boga ?? '', o.notlar ?? '']), bos: 'Bu aralıkta üreme olayı yok.' };
}

export function beklenenDogumTablo(v: RaporVeri, A: Aralik, T = today()): Tablo {
  const r = uremeRaporu(v.hayvanlar, A, T);
  return { anahtar: 'beklenen', sayfa: 'Beklenen doğumlar', baslik: 'Önümüzdeki 30 günde beklenen doğumlar', basliklar: ['Küpe', 'İsim', 'Beklenen doğum', 'Durum'],
    satirlar: r.yaklasan.map(({ a, u }) => [a.kupe, a.isim, u.dogum, u.kalan < 0 ? `${-u.kalan} gün gecikti` : `${u.kalan} gün kaldı`]), bos: 'Beklenen doğum yok.' };
}

/** Dönemde işletmede doğan bütün buzağılar + daha önce doğup dönemde sütten kesilen veya ölenler (Sürüm 4.73) */
export function buzagiTablo(v: RaporVeri, A: Aralik, T = today()): Tablo {
  const r = buzagiRaporu(v.hayvanlar, A, T);
  const H = new Map(v.hayvanlar.map((a) => [a.id, a]));
  const ebeveyn = (id: string | undefined, metin: string | undefined) => { const h = id ? H.get(id) : undefined; return h ? etiket(h) : metin ?? ''; };
  const L = [...new Set([...r.oncekiOlenler.map((x) => x.a), ...r.kesilen.map((x) => x.a), ...r.dogan])].sort((p, q) => p.dob.getTime() - q.dob.getTime());
  return { anahtar: 'buzagi', sayfa: 'Buzağılar', baslik: 'Buzağılar: doğum, sütten kesme ve kayıplar',
    basliklar: ['Küpe', 'İsim', 'Cinsiyet', 'Doğum tarihi', 'Irk', 'Anne', 'Baba', 'Durum', 'Küpe durumu', 'Sütten kesme', 'Sütten kesme yaşı (gün)', 'Çıkış tarihi', 'Çıkış yaşı (gün)', 'Çıkış nedeni', 'Not'],
    satirlar: L.map((a) => [a.kupe, a.isim, cinsAd(a), a.dob, a.irk, ebeveyn(a.anne, a.anneMetin), ebeveyn(a.baba, a.babaMetin), a.yasam, a.kupeGecici ? 'Eksik' : 'Takılı',
      a.sutKesildi ?? null, a.sutKesildi ? diffDays(a.dob, a.sutKesildi) : null, a.cikis?.tarih ?? null, a.cikis ? diffDays(a.dob, a.cikis.tarih) : null, a.cikis?.neden ?? '', a.notlar ?? '']),
    pdf: [0, 1, 2, 3, 5, 7, 8, 10, 11, 12, 13],
    not: 'Dönemde işletmede doğanlar ile daha önce doğup bu dönemde sütten kesilen veya 6 aylık olmadan ölenler.', bos: 'Bu aralıkta doğum yok.' };
}

/* ---------------- Besi (Sürüm 4.90) ---------------- */
export const OLCUM_EKSIK_AD: Record<OlcumEksik, string> = { yok: 'Kantar tartımı yok', tek: 'Tek tartım var, ikincisi gerekir', donem: 'Bu döneme denk gelen iki tartım yok' };
export function besiTablo(v: RaporVeri, A: Aralik, finans: boolean, T = today()): Tablo {
  const r = besiRaporu(v, A, finans, T);
  return { anahtar: 'besi', sayfa: 'Besi', baslik: 'Besi performansı (kilo artışı)',
    basliklar: ['Küpe', 'İsim', 'Kategori', 'Irk', 'Durum', 'Ölçülen gün', 'Kilo artışı (kg)', 'Günlük artış (kg/gün)', 'Son tartım (kg)', 'Son tartım tarihi', ...(finans ? ['Yem maliyeti (TL)', '1 kg artışın yemi (TL)'] : []), 'Açıklama'],
    satirlar: [...r.satirlar.map((x) => [x.a.kupe, x.a.isim, kategori(x.a, T), x.a.irk, x.a.yasam, x.gun, x.kg, x.gcaa, x.sonKg, x.sonTarih, ...(finans ? [x.yem ?? null, x.yemKg ?? null] : []), x.geride ? 'Ortalamanın gerisinde' : ''] as Hucre[]),
      ...r.eksik.map((x) => [x.a.kupe, x.a.isim, kategori(x.a, T), x.a.irk, x.a.yasam, null, null, null, null, x.sonTarih ?? null, ...(finans ? [null, null] : []), OLCUM_EKSIK_AD[x.neden]] as Hucre[])],
    pdf: [0, 1, 2, 5, 6, 7, 8, ...(finans ? [11, 12] : [10])],
    not: 'Yalnız kantar tartımları sayılır. İki tartım arasında her gün eşit kilo aldığı kabul edilir.' + (finans ? ' Yem maliyeti tahminidir (o gün geçerli rasyon × o günkü fiyat).' : ''), bos: 'Besideki hayvan yok.' };
}
export function besiCikisTablo(v: RaporVeri, A: Aralik, finans: boolean, T = today()): Tablo {
  const r = besiRaporu(v, A, finans, T);
  return { anahtar: 'besi_cikis', sayfa: 'Satılan kesilen besi', baslik: 'Satılan ve kesilen besi hayvanları',
    basliklar: ['Küpe', 'İsim', 'Durum', 'Tarih', 'İşletmede kaldığı gün', 'İlk tartım (kg)', 'Çıkış ağırlığı (kg)', 'Günlük artış (kg/gün)', ...(finans ? ['Tutar (TL)', 'Canlı kg fiyatı (TL)', 'Net (TL)'] : [])],
    satirlar: r.cikislar.map((x) => [x.a.kupe, x.a.isim, x.a.yasam, x.tarih, x.besiGun, x.ilkKg ?? null, x.sonKg ?? null, x.gcaa ?? null, ...(finans ? [x.tutar ?? null, x.kgFiyat ?? null, x.net ?? null] : [])]),
    not: 'Çıkış ağırlığı, çıkıştan en çok 30 gün önceki son kantar tartımıdır.' + (finans ? ' Net tahminidir; alış, yem, ilaç ve satış kayıtlarından hesaplanır, genel giderler dağıtılmaz.' : ''), bos: 'Bu aralıkta satılan veya kesilen besi hayvanı yok.' };
}

/* ---------------- Sağlık ---------------- */
export function saglikTablo(v: RaporVeri, A: Aralik, T = today()): Tablo {
  const r = saglikRaporu(v.hayvanlar, v.asiTurleri, v.asilar, A, T);
  const H = new Map(v.hayvanlar.map((a) => [a.id, a]));
  const asilar = v.asilar.filter((x) => icinde(x.tarih, A)).sort((p, q) => p.tarih.getTime() - q.tarih.getTime());
  return { anahtar: 'saglik', sayfa: 'Sağlık', baslik: 'Aşılar ve tedaviler', basliklar: ['Tür', 'Küpe', 'İsim', 'Ad', 'Tarih', 'Doz', 'Lot', 'Uygulayan', 'Sonraki / bekleme', 'Not'],
    satirlar: [
      ...asilar.map((x) => ['Aşı', H.get(x.hayvanId)?.kupe ?? '', H.get(x.hayvanId)?.isim ?? '', x.ad, x.tarih, x.doz ?? '', x.lot ?? '', x.uygulayan ?? '', x.sonraki, x.notlar ?? ''] as Hucre[]),
      ...r.tedaviler.map(({ a, t }) => ['Tedavi', a.kupe, a.isim, t.ilac, t.baslangic, '', '', '', t.sutBitis, t.notlar ?? ''] as Hucre[]),
    ], pdf: [0, 1, 2, 3, 4, 5, 8, 9], bos: 'Bu aralıkta aşı veya tedavi kaydı yok.' };
}

export function asiEksikTablo(v: RaporVeri, A: Aralik, T = today()): Tablo {
  const r = saglikRaporu(v.hayvanlar, v.asiTurleri, v.asilar, A, T);
  return { anahtar: 'asi_eksik', sayfa: 'Aşı durumu', baslik: 'Aşı durumu (bugün)', basliklar: ['Aşı', 'Uygun hayvan', 'Gecikti', 'Hiç yapılmadı', 'Geciken hayvanlar'],
    satirlar: r.eksik.map((x) => [x.t.ad, x.uygun, x.gecikti.length, x.yok.length, x.gecikti.map((a) => a.kupe).join(', ')]), bos: 'Tanımlı aşı türü yok.' };
}

/* ---------------- Yem ---------------- */
export function yemTablo(v: RaporVeri, A: Aralik): Tablo {
  const r = yemRaporu(v.yemHareket, v.yemler, A);
  return { anahtar: 'yem', sayfa: 'Yem', baslik: 'Yem alım, tüketim ve stok', basliklar: ['Yem', 'Grup', 'Alım (kg)', 'Tüketim (kg)', 'Fire (kg)', 'İade (kg)', 'Şu anki stok (kg)'],
    satirlar: r.map((x) => [x.y.ad, x.y.grup, x.alim, x.tuketim, x.fire, x.iade, x.stok]), bos: 'Yem kaydı yok.' };
}

/* ---------------- Finans (yalnız sahip/ortak) ---------------- */
export function ggTablo(v: RaporVeri, A: Aralik): Tablo {
  const L = aralikta(ggListesi(v), A.bas, A.bit);
  const H = new Map(v.hayvanlar.map((a) => [a.id, a]));
  return { anahtar: 'gelir_gider', sayfa: 'Gelir-gider', baslik: 'Gelir ve gider kalemleri', basliklar: ['Tarih', 'Tür', 'Kategori', 'Açıklama', 'Hayvan', 'Alıcı / tedarikçi', 'Kaynak', 'Tutar (TL)'],
    satirlar: L.map((s) => { const h = s.hayvanId ? H.get(s.hayvanId) : undefined; return [s.d, s.tur === 'gelir' ? 'Gelir' : 'Gider', s.kategori, s.ac, h ? etiket(h) : '', s.tedarikci ?? '', s.otomatik ? 'Otomatik' : 'Elle', s.tur === 'gelir' ? s.tutar : -s.tutar]; }),
    not: 'Gider eksi (−) yazılır. Tahakkuk esasına göredir: süt geliri teslimat günü, yem gideri alım günü.', bos: 'Bu aralıkta gelir-gider kaydı yok.' };
}

export function ggAylikTablo(v: RaporVeri, A: Aralik): Tablo {
  const L = aralikta(ggListesi(v), A.bas, A.bit);
  const satirlar: Hucre[][] = [];
  for (let m = new Date(A.bas.getFullYear(), A.bas.getMonth(), 1); m <= A.bit; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
    const o = ggOzet(L.filter((s) => s.d.getFullYear() === m.getFullYear() && s.d.getMonth() === m.getMonth()));
    satirlar.push([ayAd(m), o.gelir, o.gider, o.net]);
  }
  const o = ggOzet(L);
  satirlar.push(['Toplam', o.gelir, o.gider, o.net]);
  return { anahtar: 'gg_aylik', sayfa: 'Aylık gelir-gider', baslik: 'Aylık gelir, gider ve net', basliklar: ['Ay', 'Gelir (TL)', 'Gider (TL)', 'Net (TL)'], satirlar };
}

export function ggKategoriTablo(v: RaporVeri, A: Aralik): Tablo {
  const o = ggOzet(aralikta(ggListesi(v), A.bas, A.bit));
  const pay = (x: number, t: number) => (t ? r1((x / t) * 100) : 0);
  return { anahtar: 'gg_kategori', sayfa: 'Gelir-gider kategorileri', baslik: 'Kategorilere göre gelir ve gider', basliklar: ['Kategori', 'Tür', 'Tutar (TL)', 'Pay (%)'],
    satirlar: [...o.gelirK.map(([k, x]) => [k, 'Gelir', x, pay(x, o.gelir)] as Hucre[]), ...o.giderK.map(([k, x]) => [k, 'Gider', x, pay(x, o.gider)] as Hucre[])], bos: 'Bu aralıkta kayıt yok.' };
}

/** Nakit akışı (Sürüm 4.78): yalnız el değiştiren para */
export function nakitTablo(v: RaporVeri, A: Aralik): Tablo {
  const H = new Map(v.hayvanlar.map((a) => [a.id, a]));
  return { anahtar: 'nakit_akisi', sayfa: 'Nakit akışı', baslik: 'Para giriş ve çıkışları', basliklar: ['Tarih', 'Yön', 'Nereden / nereye', 'Açıklama', 'Hayvan', 'Alıcı / tedarikçi', 'Tutar (TL)'],
    satirlar: nakitRaporu(v, A).liste.map((s) => { const h = s.hayvanId ? H.get(s.hayvanId) : undefined; return [s.d, s.tur === 'gelir' ? 'Giren' : 'Çıkan', s.kategori, s.ac, h ? etiket(h) : '', s.tedarikci ?? '', s.tur === 'gelir' ? s.tutar : -s.tutar]; }),
    not: 'Çıkan para eksi (−) yazılır. Kooperatif hesabına yazılan süt, yem ve kesinti nakit sayılmaz; diğer kayıtların kayıt günü ödendiği kabul edilir.', bos: 'Bu aralıkta para girişi veya çıkışı yok.' };
}
export function nakitAylikTablo(v: RaporVeri, A: Aralik): Tablo {
  const r = nakitRaporu(v, A);
  return { anahtar: 'nakit_aylik', sayfa: 'Aylık nakit akışı', baslik: 'Aylık giren, çıkan ve kalan para', basliklar: ['Ay', 'Giren (TL)', 'Çıkan (TL)', 'Kalan (TL)', 'Biriken (TL)'],
    satirlar: [...r.aylar.map((x) => [ayAd(x.ay), x.giren, x.cikan, x.net, x.biriken]), ['Toplam', r.giren, r.cikan, r.net, r.net]], not: 'Yalnız seçilen dönemdeki para hareketidir; kasadaki veya bankadaki toplam para değildir.' };
}

export function cariTablo(v: RaporVeri, A: Aralik): Tablo {
  const r = cariRaporu(v.koop, A);
  return { anahtar: 'cari', sayfa: 'Kooperatif cari', baslik: 'Kooperatif cari hareketleri', basliklar: ['Tarih', 'Tür', 'Açıklama', 'Tutar (TL)'],
    satirlar: [['', 'Devreden', '', r.devreden], ...r.hareketler.map((h) => [h.d, KOOP_TUR_AD[h.tur], h.ac, h.tutar] as Hucre[]), ['', 'Dönem sonu bakiye', '', r.kapanis]],
    not: 'Artı: bakiyenizi artıran (süt alacağı), eksi: azaltan (yem, tahsilat, kesinti).' };
}

export function karlilikTablo(v: RaporVeri, A: Aralik, T = today()): Tablo {
  const K = karlilikHesapla(v, A.bas, A.bit, T);
  const L = v.hayvanlar.map((a) => ({ a, k: K.get(a.id)! })).filter((x) => x.k && (x.k.gun > 0 || x.k.kalemler.length)).sort((x, y) => y.k.net - x.k.net);
  const kalem = (x: (typeof L)[number], ad: string) => x.k.kalemler.filter((k) => k.ad === ad).reduce((t, k) => t + k.tutar, 0);
  return { anahtar: 'karlilik', sayfa: 'Kârlılık', baslik: 'Hayvan başı kârlılık (tahmini)', basliklar: ['Küpe', 'İsim', 'Kategori', 'Durum', 'Gün', 'Süt geliri (TL)', 'Yem maliyeti (TL)', 'Diğer doğrudan (TL)', 'Gelir (TL)', 'Gider (TL)', 'Net (TL)'],
    satirlar: L.map((x) => { const sut = kalem(x, 'Süt geliri'), yem = kalem(x, 'Yem maliyeti'); return [x.a.kupe, x.a.isim, kategori(x.a, T), x.a.yasam, x.k.gun, sut, yem, x.k.net - sut - yem, x.k.gelir, x.k.gider, x.k.net]; }),
    not: 'Tahminidir: süt geliri o gün sağmal ineklere bölünür, yem maliyeti o gün geçerli olan grup (varsa hayvana özel) rasyonu × o günkü yem fiyatı. Genel giderler dağıtılmaz.', bos: 'Bu aralıkta hesaplanacak kayıt yok.' };
}

/* ---------------- Tam rapor ---------------- */
export interface OzetGrup { baslik: string; satirlar: [string, string][] }
/** Kapaktaki büyük kutu */
export interface Kart { etiket: string; deger: string; alt: string }
/** PDF grafikleri için veri (Sürüm 4.32) */
export interface RaporGrafik {
  sut: { etiket: string[]; deger: (number | null)[]; ayBazli: boolean };
  suru: { k: string; n: number }[];
  finans?: { etiket: string[]; gelir: number[]; gider: number[] };
}
export interface TamRapor { isletme: string; aralik: string; hazirlanma: string; finans: boolean; ozet: OzetGrup[]; kartlar: Kart[]; grafik: RaporGrafik; bolumler: { baslik: string; aciklama: string; tablolar: Tablo[] }[] }

/** Tam raporun bölümleri (Sürüm 4.32: kullanıcı seçer; "Tümü" hepsi) */
export const BOLUMLER = ['Hayvanlar', 'Süt', 'Üreme', 'Besi', 'Sağlık', 'Yem', 'Finans'] as const;
export type BolumAd = (typeof BOLUMLER)[number];

/** secili verilmezse bütün bölümler; Finans yalnız finans=true iken */
export function tamRapor(v: RaporVeri, A: Aralik, finans: boolean, T = today(), simdi = new Date(), secili?: readonly BolumAd[]): TamRapor {
  const L1 = (n: number) => nf(n, Number.isInteger(n) ? 0 : 1);
  const env = envanterRaporu(v.hayvanlar, A, T);
  const sut = sutRaporu(v.sut, v.teslimatlar, A);
  const ur = uremeRaporu(v.hayvanlar, A, T);
  const bk = buzagiKayip(v.hayvanlar, A);
  const sg = saglikRaporu(v.hayvanlar, v.asiTurleri, v.asilar, A, T);
  const ozet: OzetGrup[] = [
    { baslik: 'Hayvanlar', satirlar: [['Sürüdeki hayvan', String(env.aktif)], ['Sağmal / kuru inek', `${env.sagmal} / ${env.kuru}`], ['Dönemde doğan', String(env.dogumlar.length)],
      ['Satılan / kesilen / ölen', `${env.satildi} / ${env.kesildi} / ${env.oldu}`], ['Buzağı kaybı (6 ay)', bk.oran == null ? '—' : `${bk.olen} (%${nf(bk.oran, 1)})`]] },
    { baslik: 'Süt', satirlar: [['Toplam üretim', `${L1(sut.toplam.toplam)} L`], ['Günlük ortalama', sut.toplam.gunlukOrt == null ? '—' : `${L1(sut.toplam.gunlukOrt)} L`], ['Kayıtlı gün', String(sut.toplam.gun)],
      ['Tanka / satışa', `${L1(sut.toplam.satilan)} L`], ['Teslim (kabul)', `${nf(sut.toplam.kabulKg)} L`], ...(finans ? [['Teslimat tutarı', tl(sut.toplam.tutar, 0)] as [string, string]] : [])] },
    { baslik: 'Üreme ve sağlık', satirlar: [['Tohumlama', `${ur.tohumlama} (${ur.tohumlananHayvan} hayvan)`], ['Gebelik oranı', ur.gebelikOrani == null ? '—' : `%${ur.gebelikOrani}`], ['Şu an gebe / boş', `${ur.gebeSayisi} / ${ur.bosSayisi}`],
      ['Doğum / yavru atma', `${ur.dogum} / ${ur.yavruAtma}`], ['Yapılan aşı / tedavi', `${sg.asiToplam} / ${sg.tedaviler.length}`], ['Aşısı geciken (tür×hayvan)', String(sg.eksik.reduce((t, x) => t + x.gecikti.length, 0))]] },
  ];
  if (finans) {
    const o = ggOzet(aralikta(ggListesi(v), A.bas, A.bit));
    const c = cariRaporu(v.koop, A);
    const sutL = Object.entries(v.sut).filter(([k, g]) => g && k >= isoD(A.bas) && k <= isoD(A.bit)).reduce((t, [, g]) => t + (g?.total ?? 0), 0);
    ozet.push({ baslik: 'Finans', satirlar: [['Gelir', tl(o.gelir, 0)], ['Gider', tl(o.gider, 0)], [`Net ${o.net >= 0 ? 'kâr' : 'zarar'}`, tl(o.net, 0)], ['Litre süt başına gider', sutL > 0 ? tl(o.gider / sutL, 2) : '—'],
      ...(v.koop.length ? [['Kooperatif cari bakiye', tl(c.kapanis, 0)] as [string, string]] : [])] });
  }
  const bolumler: TamRapor['bolumler'] = [
    { baslik: 'Hayvanlar', aciklama: 'Sürünün yapısı ve her hayvanın ayrıntılı kaydı', tablolar: [kategoriTablo(v, A, T), hayvanTablo(v, A, finans, T), cikisTablo(v, A, finans, T)] },
    { baslik: 'Süt', aciklama: 'Üretim, kullanım, teslimat ve hayvan başı süt', tablolar: [sutTablo(v, A, finans), inekTablo(v, A, finans)] },
    { baslik: 'Üreme', aciklama: 'Beklenen doğumlar, üreme olayları ve buzağılar', tablolar: [beklenenDogumTablo(v, A, T), uremeTablo(v, A), buzagiTablo(v, A, T)] },
    { baslik: 'Sağlık', aciklama: 'Aşı durumu, yapılan aşılar ve tedaviler', tablolar: [asiEksikTablo(v, A, T), saglikTablo(v, A, T)] },
    { baslik: 'Yem', aciklama: 'Alım, tüketim ve şu anki stok', tablolar: [yemTablo(v, A)] },
  ];
  if (finans) bolumler.push({ baslik: 'Finans', aciklama: 'Gelir, gider, nakit akışı, kooperatif hesabı ve hayvan başı kârlılık', tablolar: [ggAylikTablo(v, A), ggKategoriTablo(v, A), ggTablo(v, A), nakitAylikTablo(v, A), nakitTablo(v, A), ...(v.koop.length ? [cariTablo(v, A)] : []), karlilikTablo(v, A, T)] });
  if (v.isletme.ayar.besi) bolumler.splice(3, 0, { baslik: 'Besi', aciklama: 'Kilo artışı, satılan ve kesilen besi hayvanları', tablolar: [besiTablo(v, A, finans, T), besiCikisTablo(v, A, finans, T)] });
  const secilen = bolumler.filter((b) => !secili || secili.includes(b.baslik as BolumAd));
  const kisaAy = (d: Date) => d.toLocaleDateString('tr-TR', { month: 'short' }) + ' ' + String(d.getFullYear()).slice(2);
  const grafik: RaporGrafik = {
    sut: { etiket: sut.satirlar.map((x) => (sut.ayBazli ? kisaAy(x.bas) : `${String(x.bas.getDate()).padStart(2, '0')}.${String(x.bas.getMonth() + 1).padStart(2, '0')}`)), deger: sut.satirlar.map((x) => (x.gun ? x.toplam : null)), ayBazli: sut.ayBazli },
    suru: env.kategoriler.map((k) => ({ k: k.k, n: k.dis + k.erk })),
  };
  const kartlar: Kart[] = [
    { etiket: 'Sürüdeki hayvan', deger: String(env.aktif), alt: `${env.sagmal} sağmal • ${env.kuru} kuru inek` },
    { etiket: 'Toplam süt', deger: `${nf(Math.round(sut.toplam.toplam))} L`, alt: sut.toplam.gunlukOrt == null ? 'kayıt yok' : `günde ortalama ${L1(sut.toplam.gunlukOrt)} L` },
    { etiket: 'Gebe hayvan', deger: String(ur.gebeSayisi), alt: `${ur.yaklasan.length} doğum 30 gün içinde` },
  ];
  if (finans) {
    const L = aralikta(ggListesi(v), A.bas, A.bit), o = ggOzet(L);
    const et: string[] = [], ge: number[] = [], gi: number[] = [];
    for (let m = new Date(A.bas.getFullYear(), A.bas.getMonth(), 1); m <= A.bit; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
      const x = ggOzet(L.filter((s) => s.d.getFullYear() === m.getFullYear() && s.d.getMonth() === m.getMonth()));
      et.push(kisaAy(m)); ge.push(x.gelir); gi.push(x.gider);
    }
    grafik.finans = { etiket: et, gelir: ge, gider: gi };
    kartlar.push({ etiket: o.net >= 0 ? 'Net kâr' : 'Net zarar', deger: tl(o.net, 0), alt: `gelir ${tl(o.gelir, 0)} • gider ${tl(o.gider, 0)}` });
  } else kartlar.push({ etiket: 'Yapılan aşı', deger: String(sg.asiToplam), alt: `${sg.tedaviler.length} tedavi kaydı` });
  return { isletme: v.isletme.ad, aralik: `${fmtD(A.bas)} – ${fmtD(A.bit)}`, hazirlanma: simdi.toLocaleString('tr-TR', { dateStyle: 'long', timeStyle: 'short' }), finans, ozet, kartlar, grafik, bolumler: secilen };
}

/** Tam raporun Excel sayfaları: önce "Özet", sonra her tablo ayrı sayfa */
export function tamRaporSayfalari(R: TamRapor): { ad: string; basliklar: string[]; satirlar: Hucre[][]; dondur?: boolean }[] {
  const oz: Hucre[][] = [['İşletme', R.isletme], ['Tarih aralığı', R.aralik], ['Hazırlanma', R.hazirlanma], ['', '']];
  for (const g of R.ozet) { oz.push([g.baslik.toLocaleUpperCase('tr-TR'), '']); g.satirlar.forEach((s) => oz.push(s)); oz.push(['', '']); }
  return [{ ad: 'Özet', basliklar: ['Agrovia işletme raporu', ''], satirlar: oz, dondur: false },
    ...R.bolumler.flatMap((b) => b.tablolar.map((t) => ({ ad: t.sayfa, basliklar: t.basliklar, satirlar: t.satirlar.length ? t.satirlar : [[t.bos ?? 'Kayıt yok.']] })))];
}
