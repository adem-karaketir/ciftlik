/**
 * Kooperatif paneli (önizleme): kooperatifin üyeleri ve günlük süt alımı.
 * Kooperatif yetkilisi normal giriş ekranından girer; hesabı bir kooperatife tanımlıysa doğrudan bu panel açılır.
 */
import { addDays, isoD, r2, today } from '../lib/format';
import { telefonKontrol } from './telefon';

export type KoopRol = 'yonetici' | 'personel';
/**
 * Giriş yapan çalışanın kooperatifi. Sürüm 3.91: calisanId/calisanAd/ana 37. dosyadan sonra dolar;
 * kapali: çalışan pasifleştirilmiş (panel yerine "hesabınız kapatıldı" görünür).
 */
export interface Kooperatif { id: string; ad: string; il: string; ilce: string; rol: KoopRol; calisanId?: string; calisanAd?: string; ana?: boolean; kapali?: boolean }
export interface KoopUye { id: string; no: string; ad: string; telefon?: string; koy?: string; aktif: boolean; /** çiftçi Agrovia'da kooperatife bağlandı mı */ bagli: boolean; davetKodu: string;
  /** Sürüm 4.33: davet kodunun son geçerlilik zamanı (55. dosya öncesi yok) */ davetBitis?: string;
  /** Sürüm 3.91: üyenin sütünü toplayan çalışan (kooperatif_yetkilileri.id) */ toplayiciId?: string }
/** Sürüm 3.91: kooperatif çalışanı (yönetici veya süt toplayıcı) */
export interface KoopCalisan { id: string; ad?: string; telefon?: string; rol: KoopRol; aktif: boolean; ana: boolean; kullaniciAdi?: string; eposta?: string; sonGiris?: string;
  uyeSayisi: number; bugunUye: number; bugunKg: number; sonKayit?: string; ben: boolean }
export const KOOP_ROL_AD: Record<KoopRol, string> = { yonetici: 'Yönetici', personel: 'Süt toplayıcı' };
export const KOOP_ROL_ACIKLAMA: Record<KoopRol, string> = {
  yonetici: 'Her şeyi görür ve yönetir: üyeler, süt alımı, fiyat, aylık hesap, itirazlar ve çalışanlar.',
  personel: 'Yalnız kendisine atanan üyelerin sütünü girer (bugün ve önceki iki gün). Kaydettiği miktarı değiştiremez; fiyat ve tutarları göremez.',
};
const PERSONEL_EK = '@personel.agrovia.invalid';
/** Kullanıcı adıyla açılmış hesabın arka plandaki adresini kullanıcı adına çevirir (geçmişte "yapan" için) */
export const kisiAdi = (eposta?: string) => (eposta && eposta.endsWith(PERSONEL_EK) ? eposta.slice(0, -PERSONEL_EK.length) : eposta);
export const calisanAdi = (c: Pick<KoopCalisan, 'ad' | 'kullaniciAdi' | 'eposta'>) => c.ad || c.kullaniciAdi || c.eposta || 'Çalışan';
/** Sürüm 3.90: kooperatifin yem fiyat listesindeki bir kalem. urun: çiftliğin fiyat listesine yazılan yem türü */
export type KoopYemTur = 'sut_yemi' | 'besi_yemi' | 'buzagi_yemi';
export interface KoopYem { id: string; ad: string; urun?: KoopYemTur; birim: 'torba' | 'kg' | 'balya'; torbaKg?: number; fiyat: number; onceki?: number; guncelleme: string; guncelleyen?: string; aktif: boolean; sira: number }
export const YEM_TUR_AD: Record<KoopYemTur, string> = { sut_yemi: 'Süt yemi', besi_yemi: 'Besi yemi', buzagi_yemi: 'Buzağı yemi' };
export const YEM_BIRIM_AD: Record<KoopYem['birim'], string> = { torba: 'torba', kg: 'kg', balya: 'balya' };
/** Fiyat değişimi yüzdesi (önceki fiyat yoksa null) */
export const yemDegisim = (y: KoopYem): number | null => (y.onceki && y.onceki > 0 ? ((y.fiyat - y.onceki) / y.onceki) * 100 : null);
/** Sürüm 4.07: çiftliğin fiyat listesine yazılmayan kalem (yonca, saman, silaj, kg/balya satılan yem…); bunlar şeritte ve Fiyat sayfasında ayrıca gösterilir */
export const yemDiger = (y: Pick<KoopYem, 'urun' | 'birim'>) => !(y.urun && y.birim === 'torba');
/** Sürüm 4.07: bir kalemin fiyat geçmişindeki bir nokta (t: değişiklik zamanı, ISO) */
export interface YemFiyatNokta { t: string; p: number }
/**
 * Kalemin fiyat serisi (eskiden yeniye): kayıtlı geçmiş + güncel fiyat (geçmişte yoksa güncelleme zamanıyla eklenir).
 * Aynı fiyatın arka arkaya tekrarı tek noktaya iner.
 */
export function yemFiyatSerisi(y: Pick<KoopYem, 'fiyat' | 'guncelleme'>, kayit: readonly YemFiyatNokta[] = []): YemFiyatNokta[] {
  const L = [...kayit].filter((x) => x.p > 0).sort((a, b) => a.t.localeCompare(b.t));
  if (!L.length || L[L.length - 1].p !== y.fiyat || L[L.length - 1].t < y.guncelleme) L.push({ t: y.guncelleme, p: y.fiyat });
  return L.filter((x, i) => i === 0 || x.p !== L[i - 1].p);
}
/** Grafik için basamaklı örnekleme: geçmiş 100 günden kısaysa haftalık (13 hafta), uzunsa aylık (12 ay sonu); fiyat bir sonraki değişikliğe kadar geçerli */
export function yemGrafikNoktalari(seri: readonly YemFiyatNokta[], T = today()): { haftalik: boolean; noktalar: Date[]; deger: number[] } | null {
  if (seri.length < 2) return null;
  const bas = new Date(seri[0].t);
  const haftalik = (T.getTime() - bas.getTime()) / 864e5 < 100;
  const n = haftalik ? 13 : 12;
  const son = new Date(T); son.setHours(23, 59, 59, 999);
  const tum = Array.from({ length: n }, (_, i) => {
    if (haftalik) { const d = addDays(son, -7 * (n - 1 - i)); return d; }
    const d = new Date(T.getFullYear(), T.getMonth() - (n - 1 - i) + 1, 0, 23, 59, 59, 999);
    return d < son ? d : son;
  });
  const deger = tum.map((d) => { let p: number | null = null; for (const x of seri) if (new Date(x.t) <= d) p = x.p; return p; });
  const ilk = deger.findIndex((v) => v != null);
  if (ilk < 0 || n - ilk < 2) return null;
  const D = deger.slice(ilk) as number[];
  if (D.every((v) => v === D[0])) return null; // görünür bir değişiklik yoksa grafik yok
  return { haftalik, noktalar: tum.slice(ilk), deger: D };
}
/** Örnek kooperatifin fiyat geçmişi: önceki fiyata doğru aylık küçük adımlar, en sonda güncel fiyat (önceki fiyatı olmayan kalemde yalnız güncel fiyat) */
export function demoYemGecmisTohum(yemler: readonly KoopYem[], T = today()): Record<string, YemFiyatNokta[]> {
  const r: Record<string, YemFiyatNokta[]> = {};
  for (const y of yemler) {
    if (!y.onceki) { r[y.id] = [{ t: y.guncelleme, p: y.fiyat }]; continue; }
    const g = new Date(y.guncelleme), once = y.onceki;
    const yuv = (v: number) => (v < 100 ? Math.round(v * 4) / 4 : Math.round(v / 5) * 5);
    const L: YemFiyatNokta[] = [];
    for (let k = 7; k >= 1; k--) { const d = addDays(g, -30 * k - (y.sira % 3) * 4); if (d < addDays(T, -400)) continue; L.push({ t: d.toISOString(), p: yuv(once * (1 - 0.018 * (k - 1)) ) }); }
    L.push({ t: y.guncelleme, p: y.fiyat });
    r[y.id] = L;
  }
  return r;
}
/** Örnek kooperatifin yem listesi */
export function demoYemler(T = today()): KoopYem[] {
  const z = (g: number, s: number) => { const d = addDays(T, -g); d.setHours(s, 15); return d.toISOString(); };
  return [
    { id: 'y1', ad: 'Süt yemi 19 protein', urun: 'sut_yemi', birim: 'torba', torbaKg: 50, fiyat: 785, onceki: 760, guncelleme: z(2, 9), aktif: true, sira: 1 },
    { id: 'y2', ad: 'Besi yemi', urun: 'besi_yemi', birim: 'torba', torbaKg: 50, fiyat: 690, guncelleme: z(9, 10), aktif: true, sira: 2 },
    { id: 'y3', ad: 'Buzağı başlangıç yemi', urun: 'buzagi_yemi', birim: 'torba', torbaKg: 40, fiyat: 820, onceki: 845, guncelleme: z(5, 14), aktif: true, sira: 3 },
    { id: 'y4', ad: 'Arpa ezmesi', birim: 'kg', fiyat: 11.5, onceki: 11, guncelleme: z(1, 8), aktif: true, sira: 4 },
    { id: 'y5', ad: 'Yonca balyası', birim: 'balya', fiyat: 340, onceki: 325, guncelleme: z(12, 11), aktif: true, sira: 5 },
  ];
}

/** Bir üyenin bir gündeki süt teslimi (kg) */
export interface KoopSut { uyeId: string; tarih: string; kg: number }

/** Günlük toplam kg (tarih → kg) */
export function gunlukToplam(sut: KoopSut[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const s of sut) m.set(s.tarih, (m.get(s.tarih) ?? 0) + s.kg);
  return m;
}

/** [bas, bit] aralığında (dahil) üye başına toplam kg */
export function uyeToplam(sut: KoopSut[], bas: string, bit: string): Map<string, number> {
  const m = new Map<string, number>();
  for (const s of sut) if (s.tarih >= bas && s.tarih <= bit) m.set(s.uyeId, (m.get(s.uyeId) ?? 0) + s.kg);
  return m;
}

export interface KoopOzet { buAy: number; gecenAyAyniGun: number; dun: number; onceki: number; uye: number; bagli: number; bugunGiren: number; son30: { tarih: string; kg: number }[]; enCok: { uye: KoopUye; kg: number }[] }

/** devir: Sürüm 4.11, Excel açılışında girilen bu ayın önceki günlerinin toplamı (bu ayın toplamına ve en çok getirenlere katılır) */
export function koopOzet(uyeler: KoopUye[], sut: KoopSut[], T = today(), devir: readonly DevirSut[] = []): KoopOzet {
  const g = gunlukToplam(sut);
  const ayBas = new Date(T.getFullYear(), T.getMonth(), 1);
  const gAyBas = new Date(T.getFullYear(), T.getMonth() - 1, 1);
  const gAyAyniGun = new Date(T.getFullYear(), T.getMonth() - 1, Math.min(T.getDate(), new Date(T.getFullYear(), T.getMonth(), 0).getDate()));
  const topla = (a: Date, b: Date) => { let t = 0; for (let d = a; d <= b; d = addDays(d, 1)) t += g.get(isoD(d)) ?? 0; return t; };
  const aktif = uyeler.filter((u) => u.aktif);
  const buAyUye = uyeToplam(sut, isoD(ayBas), isoD(T));
  const dv = devir.filter((d) => d.ay.startsWith(ayAnahtar(T)) && d.kg > 0);
  for (const d of dv) buAyUye.set(d.uyeId, (buAyUye.get(d.uyeId) ?? 0) + d.kg);
  const bugun = isoD(T);
  return {
    buAy: Math.round((topla(ayBas, T) + dv.reduce((t, d) => t + d.kg, 0)) * 10) / 10, gecenAyAyniGun: topla(gAyBas, gAyAyniGun),
    dun: g.get(isoD(addDays(T, -1))) ?? 0, onceki: g.get(isoD(addDays(T, -2))) ?? 0,
    uye: aktif.length, bagli: aktif.filter((u) => u.bagli).length,
    bugunGiren: new Set(sut.filter((s) => s.tarih === bugun && s.kg > 0).map((s) => s.uyeId)).size,
    son30: Array.from({ length: 30 }, (_, i) => { const d = isoD(addDays(T, i - 29)); return { tarih: d, kg: g.get(d) ?? 0 }; }),
    enCok: aktif.map((u) => ({ uye: u, kg: buAyUye.get(u.id) ?? 0 })).filter((x) => x.kg > 0).sort((a, b) => b.kg - a.kg).slice(0, 5),
  };
}

/** Davet kodu: karışmayan harf/rakamlarla 6 karakter (ör. K7M-4PX) */
export function davetKodu(rnd: () => number = Math.random): string {
  const H = 'ACDEFGHJKMNPRTUVWXY34679';
  const s = Array.from({ length: 6 }, () => H[Math.floor(rnd() * H.length)]).join('');
  return s.slice(0, 3) + '-' + s.slice(3);
}

// ---------------- Örnek (deneme modu) verisi ----------------
export const DEMO_KOOP: Kooperatif = { id: 'demo-koop', ad: 'Yeşilova Tarımsal Kalkınma Kooperatifi', il: 'Konya', ilce: 'Ereğli', rol: 'yonetici', calisanId: 'c0', calisanAd: 'Deneme Yöneticisi', ana: true };
/** Sürüm 3.91: örnek kooperatifin çalışanları ve başlangıç ataması (Yeşilova ve Karapınar köyleri iki toplayıcıda, Akçaşehir atanmamış) */
export const DEMO_CALISANLAR: Omit<KoopCalisan, 'uyeSayisi' | 'bugunUye' | 'bugunKg'>[] = [
  { id: 'c0', ad: 'Deneme Yöneticisi', rol: 'yonetici', aktif: true, ana: true, eposta: 'deneme@kooperatif', ben: true },
  { id: 'c1', ad: 'Serkan Aksoy', telefon: '0533 410 22 18', rol: 'personel', aktif: true, ana: false, kullaniciAdi: 'serkan.aksoy', ben: false },
  { id: 'c2', ad: 'Cemal Uçar', telefon: '0542 781 05 63', rol: 'personel', aktif: true, ana: false, kullaniciAdi: 'cemal.ucar', ben: false },
];
export const demoIlkAtama = (uyeler: KoopUye[]): Record<string, string> =>
  Object.fromEntries(uyeler.filter((u) => u.koy === 'Yeşilova' || u.koy === 'Karapınar').map((u) => [u.id, u.koy === 'Yeşilova' ? 'c1' : 'c2']));
const ADLAR: [string, string, number, boolean][] = [
  ['Ahmet Yılmaz', 'Yeşilova', 310, true], ['Mehmet Kaya', 'Yeşilova', 185, true], ['Ayşe Demir', 'Karapınar', 142, false], ['Mustafa Çelik', 'Yeşilova', 96, true],
  ['Fatma Şahin', 'Akçaşehir', 78, false], ['Hüseyin Arslan', 'Karapınar', 240, false], ['Emine Doğan', 'Akçaşehir', 64, true], ['İbrahim Koç', 'Yeşilova', 120, false],
  ['Hatice Kurt', 'Karapınar', 55, false], ['Ali Öztürk', 'Akçaşehir', 205, true], ['Zeynep Aydın', 'Yeşilova', 48, false], ['Osman Polat', 'Karapınar', 160, false],
  ['Hasan Erdoğan', 'Akçaşehir', 92, false], ['Elif Yıldız', 'Yeşilova', 37, false],
];
export function demoKoopVeri(T = today()): { uyeler: KoopUye[]; sut: KoopSut[] } {
  let tohum = 7;
  const r = () => { tohum = (tohum * 9301 + 49297) % 233280; return tohum / 233280; };
  const uyeler: KoopUye[] = ADLAR.map(([ad, koy, , bagli], i) => ({ id: 'u' + (i + 1), no: String(101 + i), ad, koy, telefon: '0532 ' + String(1000000 + i * 73519).slice(0, 3) + ' ' + String(10 + i) + ' ' + String(40 + i), aktif: true, bagli, davetKodu: davetKodu(r) }));
  const sut: KoopSut[] = [];
  for (let g = 75; g >= 1; g--) {
    const d = isoD(addDays(T, -g));
    ADLAR.forEach(([, , ort], i) => { if (r() < 0.04) return; sut.push({ uyeId: 'u' + (i + 1), tarih: d, kg: Math.round(ort * (0.9 + r() * 0.2) * (1 + 0.04 * Math.sin(g / 9))) }); });
  }
  // bugün: sabah toplamasında 9 üye girildi
  ADLAR.slice(0, 9).forEach(([, , ort], i) => sut.push({ uyeId: 'u' + (i + 1), tarih: isoD(T), kg: Math.round(ort * (0.95 + r() * 0.1)) }));
  return { uyeler, sut };
}

// ---------------- Toplu üye yükleme (Excel'den kopyala-yapıştır veya CSV) ----------------
export interface UyeSatiri { no: string; ad: string; telefon?: string; koy?: string }
const norm = (s: string) => s.toLocaleLowerCase('tr-TR').replace(/[^a-zçğıöşü0-9]/g, '');
/**
 * Excel'den kopyalanan (sekmeyle ayrılmış) veya CSV (; ya da ,) metni üye satırlarına çevirir.
 * İlk satır başlıksa (Üye no / Ad soyad / Telefon / Köy) sütunlar ona göre bulunur; değilse sıra: no, ad, sonra telefon ve köy
 * (hangisinin telefon olduğu değerinden anlaşılır; telefon sütunu hiç olmayabilir).
 * Dönüş: geçerli satırlar ve okunamayan satır numaraları.
 */
export function uyeListesiAyristir(metin: string): { satirlar: UyeSatiri[]; hatali: number[] } {
  const S = metin.replace(/\r/g, '').split('\n').filter((x) => x.trim());
  if (!S.length) return { satirlar: [], hatali: [] };
  const ayrac = S[0].includes('\t') ? '\t' : S[0].includes(';') ? ';' : ',';
  const bol = (x: string) => x.split(ayrac).map((h) => h.trim().replace(/^"(.*)"$/, '$1').trim());
  let sira = { no: 0, ad: 1, telefon: 2, koy: 3 };
  const ilk = bol(S[0]).map(norm);
  const B = { no: /^(üye|uye)?(no|numarası|numarasi|sırano|sirano|sicil|sicilno)$/, ad: /^(ad|adı|adi|adsoyad|adısoyadı|adisoyadi|isim|isimsoyisim|üyeadı|uyeadi|üye|uye)$/,
    telefon: /^(tel|telefon|telno|gsm|cep|ceptelefonu)$/, koy: /^(köy|koy|mahalle|köymahalle|koymahalle|adres)$/ };
  const bul = (r: RegExp) => ilk.findIndex((h) => r.test(h));
  const baslikVar = bul(B.ad) >= 0 && (bul(B.no) >= 0 || bul(B.telefon) >= 0 || bul(B.koy) >= 0);
  if (baslikVar) sira = { no: bul(B.no), ad: bul(B.ad), telefon: bul(B.telefon), koy: bul(B.koy) };
  const satirlar: UyeSatiri[] = [], hatali: number[] = [];
  S.slice(baslikVar ? 1 : 0).forEach((x, i) => {
    const h = bol(x), al = (k: number) => (k >= 0 ? (h[k] ?? '').trim() : '');
    const no = al(sira.no), ad = al(sira.ad);
    if (!no || ad.length < 2 || no.length > 20 || ad.length > 80) { hatali.push(i + (baslikVar ? 2 : 1)); return; }
    let telefon = al(sira.telefon), koy = al(sira.koy);
    // Başlıksız listede telefon sütunu atlanmış olabilir (no, ad, köy): rakam olmayan değer köydür, telefon gibi olan telefondur
    if (!baslikVar) {
      const kalan = h.slice(2).map((y) => y.trim()).filter(Boolean);
      const telMi = (y: string) => (y.match(/\d/g) ?? []).length >= 7 && /^[\d\s()+\-./]+$/.test(y);
      telefon = kalan.find(telMi) ?? ''; koy = kalan.find((y) => !telMi(y)) ?? '';
    }
    // Sürüm 4.33: telefon denetlenir ve tek biçime çevrilir; hatalıysa satır hatalı sayılır
    const t = telefonKontrol(telefon);
    if (!t.ok) { hatali.push(i + (baslikVar ? 2 : 1)); return; }
    satirlar.push({ no, ad, telefon: t.deger || undefined, koy: koy || undefined });
  });
  return { satirlar, hatali };
}

// ---------------- Aylık hesap (Sürüm 3.77) ----------------
export const ayAnahtar = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
export interface HesapSatiri { uye: KoopUye; gun: number; kg: number; ort: number; tutar: number | null; /** Sürüm 4.11: Excel açılışında girilen, uygulamadan önceki günlerin toplamı (kg'a dahil) */ devirKg: number }
export interface AylikHesap { satirlar: HesapSatiri[]; kg: number; tutar: number | null; gun: number; uyeSay: number; devirKg: number }
/** Sürüm 4.11: ayın devir sütü (ay: 'YYYY-MM-01') */
export interface DevirSut { uyeId: string; ay: string; kg: number }
/**
 * Seçilen ayın üye başı süt toplamı ve (fiyat girildiyse) tutarı. O ay sütü olan bütün üyeler (ayrılmış olsa bile)
 * ve sütü olmayan aktif üyeler listelenir; sıra üye no'ya göre. Tutar kuruşa yuvarlanır. Devir sütü (Sürüm 4.11) toplama
 * katılır, gün ve ortalamaya katılmaz.
 */
export function aylikHesap(uyeler: KoopUye[], sut: KoopSut[], ay: Date, fiyat?: number | null, devir: readonly DevirSut[] = []): AylikHesap {
  const a = ayAnahtar(ay);
  const m = new Map<string, { kg: number; gun: number; devir: number }>();
  const gunler = new Set<string>();
  for (const s of sut) {
    if (!s.tarih.startsWith(a) || !(s.kg > 0)) continue;
    const x = m.get(s.uyeId) ?? { kg: 0, gun: 0, devir: 0 };
    x.kg += s.kg; x.gun += 1; m.set(s.uyeId, x); gunler.add(s.tarih);
  }
  for (const d of devir) {
    if (!d.ay.startsWith(a) || !(d.kg > 0)) continue;
    const x = m.get(d.uyeId) ?? { kg: 0, gun: 0, devir: 0 };
    x.devir += d.kg; m.set(d.uyeId, x);
  }
  const f = fiyat && fiyat > 0 ? fiyat : null;
  const satirlar = uyeler.filter((u) => u.aktif || m.has(u.id)).map((u) => {
    const x = m.get(u.id) ?? { kg: 0, gun: 0, devir: 0 };
    const kg = Math.round((x.kg + x.devir) * 10) / 10;
    return { uye: u, gun: x.gun, kg, ort: x.gun ? Math.round((x.kg / x.gun) * 10) / 10 : 0, tutar: f == null ? null : r2(kg * f), devirKg: Math.round(x.devir * 10) / 10 };
  }).sort((p, q) => p.uye.no.localeCompare(q.uye.no, 'tr', { numeric: true }));
  const kg = Math.round(satirlar.reduce((t, s) => t + s.kg, 0) * 10) / 10;
  return { satirlar, kg, tutar: f == null ? null : r2(satirlar.reduce((t, s) => t + (s.tutar ?? 0), 0)), gun: gunler.size, uyeSay: satirlar.filter((s) => s.kg > 0).length,
    devirKg: Math.round(satirlar.reduce((t, s) => t + s.devirKg, 0) * 10) / 10 };
}

/** Sürüm 4.33 (R-03): fiyat değişiminin ayın hesabına etkisi; onay penceresinde gösterilir */
export interface FiyatEtkisiSatir { uye: KoopUye; kg: number; eski: number | null; yeni: number | null; fark: number }
export interface FiyatEtkisi { uyeSay: number; kg: number; eskiToplam: number | null; yeniToplam: number | null; fark: number; enBuyuk: FiyatEtkisiSatir[] }
export function fiyatEtkisi(uyeler: KoopUye[], sut: KoopSut[], ay: Date, eski: number | null | undefined, yeni: number | null | undefined, devir: readonly DevirSut[] = [], adet = 3): FiyatEtkisi {
  const a = aylikHesap(uyeler, sut, ay, eski, devir), b = aylikHesap(uyeler, sut, ay, yeni, devir);
  const satir = a.satirlar.map((x, i) => ({ uye: x.uye, kg: x.kg, eski: x.tutar, yeni: b.satirlar[i].tutar, fark: r2((b.satirlar[i].tutar ?? 0) - (x.tutar ?? 0)) })).filter((x) => x.kg > 0);
  return { uyeSay: satir.length, kg: a.kg, eskiToplam: a.tutar, yeniToplam: b.tutar, fark: r2((b.tutar ?? 0) - (a.tutar ?? 0)),
    enBuyuk: [...satir].sort((p, q) => Math.abs(q.fark) - Math.abs(p.fark)).filter((x) => x.fark !== 0).slice(0, adet) };
}

// ---------------- Çiftçi tarafı (Sürüm 3.77) ----------------
/** Çiftçinin bağlı olduğu kooperatif üyeliği */
/** bagliSut: kooperatifin girdiği süt karneye kendiliğinden yazılır (Sürüm 3.88); undefined: SQL eki (34. dosya) çalıştırılmamış */
export interface KoopUyelik { uyeId: string; kooperatif: string; il: string; ilce: string; uyeNo: string; ad: string; bagliSut?: boolean;
  /** Sürüm 3.94: kooperatif çiftliğin tank doluluğunu görsün mü; undefined: SQL eki (38. dosya) çalıştırılmamış */ tankPaylas?: boolean }
/** Kooperatifin bu çiftlik için girdiği günlük süt; fiyat: o ayın kooperatif fiyatı (girilmediyse yok) */
export interface KoopGelen { tarih: string; kg: number; fiyat?: number; uyeId?: string }
/**
 * Kooperatifin kaydettiği günlerden çiftçinin karnesinde (süt teslimatlarında) henüz olmayanlar.
 * Aynı gün için çiftçi zaten teslimat girdiyse o gün atlanır (çift kayıt olmaz).
 */
export function karneyeEksikler(gelen: KoopGelen[], teslimTarihleri: string[]): KoopGelen[] {
  const var_ = new Set(teslimTarihleri);
  const gun = new Map<string, KoopGelen>();
  for (const g of gelen) {
    if (var_.has(g.tarih) || !(g.kg > 0)) continue;
    const x = gun.get(g.tarih);
    gun.set(g.tarih, x ? { ...x, kg: Math.round((x.kg + g.kg) * 10) / 10 } : { ...g });
  }
  return [...gun.values()].sort((a, b) => a.tarih.localeCompare(b.tarih));
}
/** "k7m 4px" → "K7M-4PX"; geçersizse null */
/** Sürüm 4.33: davet kodu 30 gün geçerlidir */
export const DAVET_GUN = 30;
export function davetDurumu(bitis: string | undefined, simdi = new Date()): { doldu: boolean; kalanGun?: number } {
  if (!bitis) return { doldu: false };
  const ms = new Date(bitis).getTime() - simdi.getTime();
  return { doldu: ms <= 0, kalanGun: ms <= 0 ? 0 : Math.ceil(ms / 86400000) };
}
export function davetKoduDuzelt(s: string): string | null {
  const h = s.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return h.length === 6 ? h.slice(0, 3) + '-' + h.slice(3) : null;
}
/** Süt toplayıcı davet kodunun geçerlilik süresi (80. veritabanı dosyasındaki süreyle aynı) */
export const SUTCU_DAVET_GUN = 3;
export const DAVET_KOD_HATA = 'Kod 6 ya da 8 karakterdir (ör. K7M-4PX). Yöneticinizin gönderdiği kodu eksiksiz yazın.';
/** Yazılan kod kimin için: 6 karakter üreticinin çiftliğini bağlar, 8 karakter süt toplayıcının hesabını açar. Geçerli olduğunu yalnız sunucu söyler. */
export function davetKoduCoz(s: string): { tur: 'uretici' | 'sutcu'; kod: string } | null {
  const uretici = davetKoduDuzelt(s);
  if (uretici) return { tur: 'uretici', kod: uretici };
  const h = s.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return h.length === 8 ? { tur: 'sutcu', kod: h.slice(0, 4) + '-' + h.slice(4) } : null;
}

// ---------------- Kayıt geçmişi, gerekçe ve itiraz (Sürüm 3.79) ----------------
export type KoopIslem = 'ekle' | 'duzelt' | 'sil';
/** Bir süt kaydındaki değişiklik. yapan: kooperatif çalışanının e-postası (çiftçiye gösterilmez) */
export interface KoopGecmis { uyeId: string; tarih: string; islem: KoopIslem; eskiKg?: number; yeniKg?: number; gerekce?: string; zaman: string; yapan?: string }
export type ItirazSebep = 'miktar' | 'bana_ait_degil' | 'diger';
export type ItirazDurum = 'acik' | 'dogru' | 'duzeltildi';
export interface KoopItiraz { id: string; uyeId: string; tarih: string; sebep: ItirazSebep; aciklama?: string; durum: ItirazDurum; cevap?: string; olusturma: string; sonuc?: string }
export const GEREKCELER = ['Tartı hatası', 'Yanlış üyeye yazılmış', 'Yazım hatası'] as const;
export const ITIRAZ_SEBEP: Record<ItirazSebep, string> = { miktar: 'Miktar yanlış', bana_ait_degil: 'Bu kayıt bana ait değil', diger: 'Diğer' };
export const ITIRAZ_DURUM: Record<ItirazDurum, string> = { acik: 'Cevap bekleniyor', dogru: 'Kooperatif: kayıt doğru', duzeltildi: 'Kooperatif kaydı düzeltti' };
export const gunAnahtar = (uyeId: string, tarih: string) => uyeId + '|' + tarih;

/** Düzeltilmiş veya silinmiş günler (anahtar: uyeId|tarih) → o güne ait geçmiş, eskiden yeniye */
export function duzeltilenler(gecmis: KoopGecmis[]): Map<string, KoopGecmis[]> {
  const hepsi = new Map<string, KoopGecmis[]>();
  for (const g of gecmis) { const k = gunAnahtar(g.uyeId, g.tarih); hepsi.set(k, [...(hepsi.get(k) ?? []), g]); }
  const m = new Map<string, KoopGecmis[]>();
  for (const [k, l] of hepsi) if (l.some((g) => g.islem !== 'ekle')) m.set(k, [...l].sort((a, b) => a.zaman.localeCompare(b.zaman)));
  return m;
}

/** Bir ayda ('YYYY-MM') her üyenin kaç kaydı düzeltildi veya silindi */
export function aydaDuzeltme(gecmis: KoopGecmis[], ay: string): Map<string, number> {
  const gun = new Map<string, Set<string>>();
  for (const g of gecmis) if (g.islem !== 'ekle' && g.tarih.startsWith(ay)) gun.set(g.uyeId, (gun.get(g.uyeId) ?? new Set()).add(g.tarih));
  return new Map([...gun].map(([u, s]) => [u, s.size]));
}

/**
 * Kaydetmeden önce: Agrovia'ya bağlı üyelerden, kayıtlı kilosu değişen veya silinen satırlar (gerekçe istenir).
 * yeni: üye → yeni kilo (0 = sil); kayitli: o günün kayıtlı kiloları.
 */
export function gerekceGerekenler(yeni: Map<string, number>, kayitli: Map<string, number>, uyeler: KoopUye[]): { uye: KoopUye; eski: number; yeni: number }[] {
  const out: { uye: KoopUye; eski: number; yeni: number }[] = [];
  for (const [id, v] of yeni) {
    const u = uyeler.find((x) => x.id === id);
    if (!u?.bagli || !kayitli.has(id)) continue;
    const eski = kayitli.get(id)!;
    if (v > 0 ? v !== eski : true) out.push({ uye: u, eski, yeni: v > 0 ? v : 0 });
  }
  return out;
}

/** Çiftçi tarafı: görülmemiş düzeltmeler (görülen anahtarlar: uyeId|tarih|zaman) */
export const gecmisAnahtar = (g: KoopGecmis) => g.uyeId + '|' + g.tarih + '|' + g.zaman;
export function gorulmemisDuzeltmeler(gecmis: KoopGecmis[], gorulen: Set<string>): KoopGecmis[] {
  return gecmis.filter((g) => g.islem !== 'ekle' && !gorulen.has(gecmisAnahtar(g)));
}

/** Deneme modu: örnek kooperatifte 101 numaralı üyenin (u1, çiftçinin örnek üyeliği) 3 gün önceki kaydı düzeltilmiş */
export function demoGecmis(sut: KoopSut[], T = today()): { sut: KoopSut[]; gecmis: KoopGecmis[] } {
  const t = isoD(addDays(T, -3));
  const g: KoopGecmis[] = [];
  const out = sut.map((s) => {
    if (s.uyeId !== 'u1' || s.tarih !== t) return s;
    const z1 = t + 'T08:14:00', z2 = isoD(addDays(T, -2)) + 'T09:02:00';
    g.push({ uyeId: 'u1', tarih: t, islem: 'ekle', yeniKg: s.kg + 12, zaman: z1, yapan: 'toplama@yesilova.coop' },
      { uyeId: 'u1', tarih: t, islem: 'duzelt', eskiKg: s.kg + 12, yeniKg: s.kg, gerekce: 'Tartı hatası', zaman: z2, yapan: 'mudur@yesilova.coop' });
    return s;
  });
  return { sut: out, gecmis: g };
}

/** Kooperatif yöneticisine gönderilecek hazır mesaj (Sürüm 3.80): otomatik e-posta yok; yönetici WhatsApp/SMS ile bilgilendirilir */
export const koopDavetMetni = (k: { ad: string; eposta: string }, adres: string, uygulama: string) =>
  `Merhaba, ${k.ad} için ${uygulama} kooperatif paneliniz hazır.\n\n` +
  `1) ${adres} adresini açın.\n` +
  `2) "Hesap oluşturun"a dokunun ve şu e-postayı yazın: ${k.eposta}\n` +
  `3) Kendinize bir şifre belirleyin; e-postanıza gelen onay bağlantısına tıklayın.\n` +
  `4) Aynı e-posta ve şifreyle giriş yapın; kooperatif paneli açılır.\n\n` +
  `Farklı bir e-postayla hesap açarsanız panel açılmaz. Şifrenizi kimseyle paylaşmayın.`;
