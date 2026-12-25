/**
 * Veri kaynakları: örnek veri (deneme modu) veya Supabase. Ekranlar yalnız `Veri` biçimini bilir.
 */
import { ilacliFarklari } from '../domain/sutFark';
import { agHatasiMi } from '../lib/baglanti';
import { grupTuketimi, type HayvanRasyon } from '../domain/yemOzet';
import type { RasyonDonem } from '../domain/karlilik';
import { DEMO_FIYAT, DEMO_HAYVANLAR, DEMO_KOOP, DEMO_RASYON, DEMO_SUT, DEMO_TANK, DEMO_YEMLER, KG_L } from './demo';
import { cowArt, IRK_DESEN } from './cowArt';
import { supabase } from '../lib/supabase';
import { addDays, diffDays, isoD, today } from '../lib/format';
import { uremeTuret } from '../domain/ureme';
import { uremeAyarUygula, type UremeAyar } from '../domain/hayvan';
import type { DenetimSatiri } from '../domain/islem';
import { sagmallar, ilacliMi, olcumGunuOku, type InekSut } from '../domain/inekSut';
import { ONERILEN_ASILAR, type Asi, type AsiTuru } from '../domain/asi';
import { besideMi, RANDIMAN_VARSAYILAN, type Tartim } from '../domain/besi';
import { abonelikCevir, DENEME_GUN, PAKETLER_BASLANGIC, paketCevir, type Abonelik, type Paket } from '../domain/abonelik';
import type { FiyatKaydi, FiyatKod, GelirGider, Gorev, Hayvan, KoopHareket, KoopKapanis, SutGun, Tedavi, Teslimat, UremeOlay, Uye, Yem, YemHareket } from '../domain/types';
import { hepsiniAl, SAGIM_TAVANI } from './sayfala';

export type Rol = 'sahip' | 'yonetici' | 'personel';
export interface Veri {
  kaynak: 'demo' | 'supabase';
  isletme: { id: string; ad: string; rol: Rol; konum?: Konum; kurulumTamam: boolean; ayar: IsletmeAyar; tipi?: IsletmeTipi; sutAlici?: SutAlici; yemTedarik?: YemTedarik };
  hayvanlar: Hayvan[];
  sut: Record<string, SutGun | null>;
  /** Sürüm 4.51: okuma üst sınırına ulaşan kayıt türleri (eski kayıtların bir kısmı yüklenmemiş olabilir) */
  tavan?: string[];
  /** hayvan bazlı süt ölçümleri (son 120 gün; Bölüm 25.2) */
  inekSut: InekSut[];
  /** aşı türleri ve kayıtları (Bölüm 12; Sürüm 3.24) */
  asiTurleri: AsiTuru[];
  asilar: Asi[];
  /** aşı eki (SQL) çalıştırılmış mı */
  asiEki: boolean;
  teslimatlar: Teslimat[];
  fiyatlar: Record<FiyatKod, FiyatKaydi[]>;
  koop: KoopHareket[];
  /** kapatılmış kooperatif ayları */
  kapanislar: KoopKapanis[];
  yemler: Yem[];
  rasyon: Record<string, Record<string, number>>;
  /** Sürüm 4.49 (Bölüm 25.4): hayvana özel rasyonlar (hayvan id → yem id → kg/baş/gün); yalnız hayvan bazlı yem açıkken kullanılır */
  hayvanRasyon?: HayvanRasyon;
  /** Sürüm 4.60: tarihli rasyonlar (kapanmışlar dahil) – kârlılıkta o gün geçerli rasyon için; deneme verisinde de tutulur */
  rasyonGecmis?: RasyonDonem[];
  /** son elle girilen yem hareketleri (yeniden eskiye) */
  yemHareket: YemHareket[];
  /** son 35 günün otomatik (rasyon) tüketim satırları; yem sayfasında günlere toplanır (Sürüm 3.40). Örnek veride rasyondan üretilir */
  yemTuketim?: YemHareket[];
  /** Sürüm 4.48: eksik = teslimatın girilen sütü aştığı litre (62. dosyadan sonra; öncesinde tanımsız, litre eksiye düşebilir) */
  tank: { litre: number; kapasite: number; sayim?: Date; eksik?: number };
  kgL: number;
  /** iş atamaları (bekleyenler ve son 60 günün tamamlananları) */
  gorevler: Gorev[];
  /** işletmenin etkin kullanıcıları */
  uyeler: Uye[];
  /** giriş yapan kullanıcının kimliği */
  benId?: string;
  /** görev eki (SQL) çalıştırılmış mı */
  gorevEki: boolean;
  /** elle girilen gelir ve giderler (Sürüm 3.32; personel için boş) */
  gelirGider: GelirGider[];
  /** gelir-gider eki (SQL) çalıştırılmış mı */
  ggEki: boolean;
  /** canlı ağırlık ölçümleri (Bölüm 16; Sürüm 3.57) */
  tartimlar: Tartim[];
  /** tartım eki (SQL) çalıştırılmış mı */
  tartimEki: boolean;
  /** yem besin değerleri eki (feeds.besin; Sürüm 3.68) çalıştırılmış mı. Değilse yem kartında etiket değerleri girilemez; tablo değerleri kullanılır */
  besinEki?: boolean;
  /** abonelik durumu (Bölüm 2.3; Sürüm 3.59). Abonelik eki (SQL) çalıştırılmadıysa yok: sınır ve uyarı gösterilmez */
  abonelik?: Abonelik;
  /** satıştaki ve özel paketler */
  paketler: Paket[];
  /** profil fotoğrafı eki (SQL) çalıştırılmış mı (Sürüm 3.60) */
  profilEki: boolean;
}

/** Deneme modunun paketleri (domain/abonelik.ts – tanıtım sitesi de aynı listeyi gösterir) */
export const DEMO_PAKETLER: Paket[] = PAKETLER_BASLANGIC;

export type IsletmeTipi = 'sut' | 'besi' | 'karma';
export type GorevFotoAyar = 'kapali' | 'istege' | 'zorunlu';
/** İşletme geneli gelişmiş ayarlar (farm_settings; Bölüm 25) */
export interface IsletmeAyar {
  sutTakip: 'tank' | 'hayvan';
  yemTakip: 'grup' | 'hayvan';
  /** görev atama açık mı */
  gorev: boolean;
  /** görev bitince fotoğraf */
  gorevFoto: GorevFotoAyar;
  /** dana bıçak fiyatı için UKON bölgesi */
  ukonBolge: string;
  /** gelişmiş ayar eki (SQL) çalıştırılmış mı */
  ek: boolean;
  /** hayvan bazlı süt girişinde ineklerin sırası (hayvan id'leri; Sürüm 3.26) */
  sagimSirasi: string[];
  /** sağım sırası eki (SQL) çalıştırılmış mı */
  sagimEki: boolean;
  /** üreme süreleri (farm_settings.ureme; Sürüm 3.31) */
  ureme: UremeAyar;
  /** tahmini besi değeri için karkas randımanı (%; Sürüm 3.57) */
  karkasRandiman: number;
  /** besi takibi açık mı (Gelişmiş ayarlar; varsayılan kapalı; Sürüm 3.58) */
  besi: boolean;
  /** besi ayarı eki (SQL) çalıştırılmış mı */
  besiEki: boolean;
  /** Sürüm 4.50 (rapor 6, H18): sınırlı personel hayvanı sürüden çıkarabilir mi (satış, kesim, ölüm…); varsayılan kapalı */
  personelCikis: boolean;
  /** 64. SQL çalıştırılmış mı (çalışmadıysa eski davranış: personel çıkarabilir) */
  personelCikisEki: boolean;
  /** hayvan bazlı süt: günde kaç sağım (1 = tek sağım; Sürüm 4.35) */
  sagimSayisi: 1 | 2;
  /** hayvan bazlı süt: inek inek ölçüm günü (null = her gün; 0 Pazar … 6 Cumartesi; Sürüm 4.35) */
  olcumGunu: number | null;
  /** sağım/ölçüm ayarı eki (56. SQL) çalıştırılmış mı */
  olcumEki: boolean;
  /** besi hedef (kesim) ağırlığı, kg; null = hedef yok (Sürüm 4.36) */
  besiHedef: number | null;
  /** besi hedef eki (57. SQL) çalıştırılmış mı */
  besiHedefEki: boolean;
}
export type SutAlici = 'kooperatif' | 'diger';
export type YemTedarik = 'kooperatif' | 'bayi' | 'diger';
/** İşletmenin konumu (hava durumu için) */
export interface Konum { ulke: string; il?: string; ilce?: string; mahalle?: string; enlem?: number; boylam?: number }

export function demoVeri(isletmeAdi: string): Veri {
  const teslimatlar: Teslimat[] = DEMO_KOOP.filter((h) => h.tur === 'sut').reverse()
    .map((h) => ({ id: 'd' + h.id, d: h.d, teslimKg: h.mik ?? 0, kabulKg: h.mik ?? 0, bf: h.bf ?? 0, tutar: h.tutar, kgL: KG_L, isDemo: true }));
  return { kaynak: 'demo', isletme: { id: 'demo', ad: isletmeAdi, rol: 'sahip', kurulumTamam: true, tipi: 'karma', sutAlici: 'kooperatif', yemTedarik: 'kooperatif',
    konum: { ulke: 'Türkiye', il: 'Ankara', ilce: 'Polatlı', enlem: 39.5842, boylam: 32.1472 }, ayar: { sutTakip: 'tank', yemTakip: 'grup', gorev: true, gorevFoto: 'istege', ukonBolge: 'İç Anadolu Bölgesi', ek: true, sagimSirasi: [], sagimEki: true, ureme: uremeAyarUygula({}), karkasRandiman: RANDIMAN_VARSAYILAN, besi: false, besiEki: true, personelCikis: false, personelCikisEki: true, sagimSayisi: 2, olcumGunu: null, olcumEki: true, besiHedef: 600, besiHedefEki: true } }, hayvanlar: DEMO_HAYVANLAR, sut: DEMO_SUT, inekSut: demoInekSut(), ...demoAsilar(), teslimatlar, fiyatlar: DEMO_FIYAT,
    koop: DEMO_KOOP.map((h) => ({ ...h, isDemo: true })), kapanislar: [], yemler: DEMO_YEMLER.map((y) => ({ ...y })), rasyon: JSON.parse(JSON.stringify(DEMO_RASYON)), hayvanRasyon: {},
    // Sürüm 4.60: örnek rasyonlar baştan beri geçerli sayılır; denemede rasyon değişince eskisi o gün kapanır
    rasyonGecmis: Object.entries(DEMO_RASYON as Record<string, Record<string, number>>).map(([anahtar, k]) => ({ hedef: 'grup' as const, anahtar, bas: '2000-01-01', kalemler: { ...k } })), yemHareket: [], tank: { ...DEMO_TANK }, kgL: KG_L,
    gorevler: demoGorevler(), uyeler: DEMO_UYELER, benId: 'd-ben', gorevEki: true, gelirGider: demoGelirGider(), ggEki: true, tartimlar: demoTartimlar(), tartimEki: true, besinEki: true,
    profilEki: true, paketler: DEMO_PAKETLER, abonelik: { planKod: 'deneme', planAd: 'Deneme', durum: 'deneme', yazma: true, kayitDurum: 'deneme', baslangic: addDays(today(), -12), bitis: addDays(today(), DENEME_GUN - 12),
      hayvan: DEMO_HAYVANLAR.filter((a) => a.yasam === 'Aktif').length, kullanici: DEMO_UYELER.length, platformYonetici: false } };
}

/** Örnek veride gün ilerleyince: her yemden rasyon × grup sayısı × gün kadar düşülür (stok 0'ın altına inmez) */
export function demoGunIlerle(v: Veri, gun: number): Veri {
  if (gun <= 0) return { ...v };
  const { gunluk } = grupTuketimi(v.hayvanlar, v.rasyon, v.isletme.ayar.yemTakip === 'hayvan' ? v.hayvanRasyon : undefined);
  return { ...v, yemler: v.yemler.map((y) => (gunluk[y.id] ? { ...y, kg: Math.max(0, Math.round((y.kg - gunluk[y.id] * gun) * 10) / 10) } : y)) };
}

/** Örnek aşı listesi ve kayıtları: şap 6 ay önce (yaklaşan/geciken görünsün), LSD 2 ay önce */
function demoAsilar(): { asiTurleri: AsiTuru[]; asilar: Asi[]; asiEki: boolean } {
  const T = today();
  const asiTurleri: AsiTuru[] = ONERILEN_ASILAR.map((t, i) => ({ ...t, id: 'dt' + i, aktif: true }));
  const asilar: Asi[] = [];
  DEMO_HAYVANLAR.filter((a) => a.yasam === 'Aktif').forEach((a, i) => {
    asilar.push({ id: 'da' + i, hayvanId: a.id, turId: 'dt0', ad: 'Şap', tarih: addDays(T, -(172 + (i % 4) * 4)), doz: '2 ml', uygulayan: 'Vet. Hekim Ali Bey (örnek)' });
    if (i % 3) asilar.push({ id: 'dl' + i, hayvanId: a.id, turId: 'dt1', ad: 'Nodüler ekzantem (LSD)', tarih: addDays(T, -60), doz: '2 ml', uygulayan: 'Vet. Hekim Ali Bey (örnek)' });
  });
  // Doğumundan önce aşı görünmesin (Sürüm 5.20: hayvanın hayatı listesinde fark edildi)
  const dogum = new Map(DEMO_HAYVANLAR.map((a) => [a.id, a.dob]));
  return { asiTurleri, asilar: asilar.filter((x) => x.tarih >= dogum.get(x.hayvanId)!), asiEki: true };
}

/** Örnek hayvan bazlı ölçümler: sağmal ineklerin son 7 günü (hayvan bazlı mod denenirken dünkü değerler öneri olarak görünsün) */
function demoInekSut(): InekSut[] {
  // Son 120 gün; laktasyon eğrisi görünsün diye doğumdan sonraki güne göre (Wood eğrisi), tepe ~7. hafta. Ara sıra bir sağım "ölçülmedi".
  const T = today(), L: InekSut[] = [];
  for (let i = 120; i >= 1; i--) {
    const d = addDays(T, -i);
    sagmallar(DEMO_HAYVANLAR, d).forEach((a, j) => {
      const dim = a.sonDogum ? diffDays(a.sonDogum, d) : 100;
      if (dim < 1) return;
      // Sürüm 4.91: süt düşüşü uyarısı örnekte de görülsün diye bir ineğin dünkü sütü düşük
      const gun = ((12 + (j % 5)) * Math.pow(dim, 0.2) * Math.exp(-0.004 * dim) + ((i * 7 + j * 3) % 5) * 0.3 - 0.6) * (i === 1 && a.isim === 'Ceylan' ? 0.7 : 1);
      (['sabah', 'aksam'] as const).forEach((sg, k) => {
        if (i > 7 && (i * 3 + j * 5 + k) % 41 === 0) return;
        L.push({ hayvanId: a.id, tarih: isoD(d), sagim: sg, litre: Math.round(gun * (k ? 0.47 : 0.53) * 10) / 10, ilacli: ilacliMi(a, d) });
      });
    });
  }
  return L;
}

const DEMO_UYELER: Uye[] = [{ id: 'd-ben', ad: 'Siz (örnek)', rol: 'sahip' }, { id: 'd-mehmet', ad: 'Mehmet Usta (örnek)', rol: 'personel' }, { id: 'd-hasan', ad: 'Hasan Çoban (örnek)', rol: 'personel' }];
function demoGorevler(): Gorev[] {
  const T = today();
  const g = (n: number) => new Date(T.getFullYear(), T.getMonth(), T.getDate() + n);
  const inek = DEMO_HAYVANLAR.find((a) => a.cins === 'D' && a.yasam === 'Aktif');
  return [
    { id: 'dg1', baslik: 'Buzağıları besle', atanan: 'd-mehmet', baslangic: T, oncelik: 'normal', tekrar: 'gunluk', durum: 'bekliyor', olusturan: 'd-ben' },
    { id: 'dg2', baslik: 'Ahırı temizle', aciklama: 'Gübreyi çıkar, altlığı yenile.', atanan: 'd-hasan', baslangic: g(-2), sonTarih: g(-1), oncelik: 'normal', tekrar: 'yok', durum: 'bekliyor', olusturan: 'd-ben' },
    { id: 'dg3', baslik: 'Veterineri ara', aciklama: 'Topallık için muayene randevusu al.', hayvanId: inek?.id, baslangic: T, sonTarih: T, oncelik: 'acil', tekrar: 'yok', durum: 'bekliyor', olusturan: 'd-ben' },
    { id: 'dg4', baslik: 'Su teknelerini kontrol et', baslangic: g(2), oncelik: 'normal', tekrar: 'haftalik', durum: 'bekliyor', olusturan: 'd-ben' },
    { id: 'dg5', baslik: 'Yem karıştır', atanan: 'd-mehmet', baslangic: g(-1), oncelik: 'normal', tekrar: 'yok', durum: 'yapildi', yapan: 'd-mehmet', yapildiZaman: new Date(Date.now() - 20 * 3600000), yapildiNot: '2 torba süt yemi kullanıldı', olusturan: 'd-ben' },
  ].map((x) => ({ ...x, olusturma: new Date() })) as Gorev[];
}

/** Örnek tartımlar: besideki her hayvana aylık kantar tartımı (günde 1,1–1,5 kg artış); en genç hayvanın son ölçümü şerit metreyle */
function demoTartimlar(): Tartim[] {
  const T = today(), L: Tartim[] = [];
  const B = DEMO_HAYVANLAR.filter((a) => besideMi(a, T));
  B.forEach((a, j) => {
    const gcaa = 1.1 + (j % 4) * 0.12;
    const yas = diffDays(a.dob, T);
    const kgGun = (g: number) => Math.round((40 + yas * 0.75 - g * gcaa + ((j * 7 + g) % 5) - 2) * 2) / 2;
    const gunler = [150, 120, 90, 60, 30, 3].filter((g) => yas - g > 150);
    gunler.forEach((g, i) => L.push({ id: `dw${a.id}-${g}`, hayvanId: a.id, tarih: addDays(T, -g), kg: kgGun(g),
      yontem: j === B.length - 1 && i === gunler.length - 1 ? 'serit' : 'tarti' }));
  });
  return L;
}

/** Örnek gelir-gider kayıtları: son 3 ayın işçilik, elektrik, gübre satışı vb. */
function demoGelirGider(): GelirGider[] {
  const T = today();
  const L: GelirGider[] = [];
  for (let m = 0; m < 3; m++) {
    const g = (gun: number) => new Date(T.getFullYear(), T.getMonth() - m, Math.min(gun, m === 0 ? T.getDate() : 28));
    L.push({ id: `dgg${m}a`, d: g(1), tur: 'gider', kategori: 'İşçilik', tutar: 22000, ac: 'Çoban maaşı', isDemo: true });
    L.push({ id: `dgg${m}b`, d: g(10), tur: 'gider', kategori: 'Elektrik/su', tutar: 3150 + m * 120, ac: 'Elektrik faturası', isDemo: true });
    L.push({ id: `dgg${m}c`, d: g(15), tur: 'gider', kategori: 'Yakıt', tutar: 2400, ac: 'Traktör mazotu', isDemo: true });
  }
  L.push({ id: 'dggd', d: new Date(T.getFullYear(), T.getMonth() - 1, 20), tur: 'gelir', kategori: 'Gübre', tutar: 4500, ac: '3 römork gübre satışı', tedarikci: 'Komşu bahçe', isDemo: true });
  L.push({ id: 'dgge', d: new Date(T.getFullYear(), T.getMonth() - 2, 5), tur: 'gelir', kategori: 'Destek/prim', tutar: 9600, ac: 'Süt teşvik primi', isDemo: true });
  L.push({ id: 'dggf', d: new Date(T.getFullYear(), T.getMonth() - 1, 8), tur: 'gider', kategori: 'Veteriner/ilaç', tutar: 1250, ac: 'Topallık muayenesi', hayvanId: '7', isDemo: true });
  return L.filter((x) => x.d <= T).sort((a, b) => b.d.getTime() - a.d.getTime());
}

/** 'YYYY-AA-GG' → yerel tarih (saat dilimi kayması olmadan) */
export const tarih = (s: string) => { const [y, m, d] = s.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
const tarihV = (s: string | null | undefined) => (s ? tarih(s) : undefined);
const num = (v: unknown) => (v == null ? 0 : Number(v));
const numN = (v: unknown) => (v == null ? null : Number(v));
export const URUN_KOD: Record<string, FiyatKod> = { sut: 'sut', sut_yemi: 'sutyem', besi_yemi: 'besiyem', buzagi_yemi: 'buzyem', dana_bicak: 'dana' };
const hash = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % 1000; };
export const hayvanFoto = (id: string, irk: string, dob: Date) => cowArt(IRK_DESEN[irk] ?? 'melez', hash(id), (today().getTime() - dob.getTime()) / 86400000 < 200);

export class YetkiHatasi extends Error {}
/** Hesap hiçbir işletmeye bağlı değil: kendi işletmesini kurabilir (Bölüm 5, 39.2) */
export class UyelikYok extends Error {}
/** Sunucuya ulaşılamadı (Sürüm 4.09) */
export class BaglantiYok extends Error {}

/** Hayvanın üreme durumu, son doğumu ve sağlık işareti kayıtlardan türetilir (Bölüm 15.2, 12.3) */
export function hayvanTuret(h: Omit<Hayvan, 'ureme' | 'sonDogum' | 'sutKesildi' | 'bekleme' | 'foto' | 'saglik'> & { saglikKolon: Hayvan['saglik'] }, T = today()): Hayvan {
  const { saglikKolon, ...a } = h;
  const olaylar = a.olaylar ?? [];
  const u = a.cins === 'D' ? uremeTuret(olaylar, a.dob, T)
    : { kayit: undefined, sonDogum: undefined, sutKesildi: olaylar.find((o) => o.olay === 'sutten_kesme')?.tarih };
  const ted = a.tedaviler ?? [];
  const b = ted.filter((t) => t.sutBitis && t.sutBitis >= T).sort((x, y) => y.sutBitis!.getTime() - x.sutBitis!.getTime())[0];
  const e = ted.filter((t) => t.etBitis && t.etBitis >= T).sort((x, y) => y.etBitis!.getTime() - x.etBitis!.getTime())[0];
  const tedavide = ted.some((t) => t.baslangic <= T && (t.bitis ?? t.baslangic) >= T);
  return {
    ...a, ureme: u.kayit, sonDogum: u.sonDogum, sutKesildi: u.sutKesildi,
    saglik: b || e ? 'Bekleme' : tedavide ? 'Tedavide' : saglikKolon === 'Tedavide' && ted.length ? 'Sağlıklı' : saglikKolon,
    bekleme: b || e ? { sut: b?.sutBitis ?? addDays(T, -1), et: e?.etBitis, ilac: (b ?? e)!.ilac } : undefined,
    foto: hayvanFoto(a.id, a.irk, a.dob),
  };
}

/** Oturum gerçekten geçersiz mi (kapatılmış hesap, silinmiş oturum); sunucu arızası ve yoğunluk buna girmez */
const RED = new Set(['session_not_found', 'session_expired', 'user_not_found', 'user_banned', 'bad_jwt', 'no_authorization', 'refresh_token_not_found', 'refresh_token_already_used']);
/** Sürüm 4.98: HTTP durumu tek başına yetmez. Yanlış adres ya da ağ geçidinin genel 404/403 cevabı "hesap kapandı" sayılıp telefondaki kopya silinmez */
export function oturumReddi(e: { status?: number; name?: string; code?: string; message?: string }): boolean {
  if (e.name === 'AuthSessionMissingError') return true;
  return e.code ? RED.has(e.code) : (e.status === 401 || e.status === 403)
    // Kodsuz cevapta yalnız kimlik hizmetinin bilinen ret cümleleri; "user service unavailable" gibi arıza metni ret değildir (Sürüm 5.1)
    && /\b(invalid|expired|malformed|missing)\b.*\b(jwt|token|session)\b|\b(jwt|token|session)\b.*\b(invalid|expired|malformed|missing|not found)\b|\buser\b.*\bnot (found|exist)/i.test(e.message ?? '');
}

/**
 * Sürüm 4.94: hesabı bakiye tutan kayıtların üst sınırı, çiftliğin ömrü boyunca dolmayacak kadar geniştir (günde 10 hareketle 13 yıl).
 * Yeniden eskiye okunur: sınır yine de dolarsa en yeniler değil en eskiler dışarıda kalır ve şerit uyarır.
 */
export const CARI_TAVANI = 50_000;
export const SUT_GUN_TAVANI = 8_000;
export const TESLIMAT_TAVANI = 20_000;

export async function supabaseVeri(): Promise<Veri> {
  const sb = supabase!;
  const hata = (e: { message: string } | null, ne: string) => { if (e) throw new Error(`${ne} yüklenemedi: ${e.message}`); };
  const { data: kul, error: ke } = await sb.auth.getUser();
  // Sürüm 4.09: internet yokken oturum "bulunamadı" sayılmaz (yoksa çıkış yaptırılırdı); telefondaki kopya açılır
  if (ke && agHatasiMi(ke)) throw new BaglantiYok('İnternet bağlantısı yok.');
  // Sürüm 4.94: sunucu arızası da oturumun kapandığı anlamına gelmez (kopya silinmesin, çıkış istenmesin)
  if (ke && !oturumReddi(ke)) throw new Error('Sunucudan cevap alınamadı. Biraz sonra tekrar deneyin.');
  if (!kul.user) throw new YetkiHatasi('Oturum bulunamadı. Lütfen yeniden giriş yapın.');
  const { data: uye, error: e0 } = await sb.from('farm_members').select('farm_id, rol, farms(*)').eq('user_id', kul.user.id).eq('aktif', true).limit(1).maybeSingle();
  hata(e0, 'İşletme üyeliği');
  if (!uye) throw new UyelikYok('Bu hesap henüz bir işletmeye bağlı değil.');
  const farm = uye.farm_id as string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const fr = (uye.farms as any) ?? {};
  const farmAd: string = fr.ad ?? 'İşletme';
  const konum: Konum = { ulke: fr.ulke ?? 'Türkiye', il: fr.il ?? undefined, ilce: fr.ilce ?? undefined, mahalle: fr.mahalle ?? undefined,
    enlem: fr.enlem == null ? undefined : Number(fr.enlem), boylam: fr.boylam == null ? undefined : Number(fr.boylam) };
  // Kurulum eki çalıştırılmadıysa (sütun yok) sihirbaz gösterilmez
  const kurulumTamam = fr.kurulum_tamam === undefined ? true : !!fr.kurulum_tamam;
  const rol = uye.rol as Rol;
  const T = today();

  // Dünden geriye işlenmemiş günlerin rasyon tüketimini stoktan düş (yem eki çalıştırılmadıysa sessizce geçilir)
  await sb.rpc('yem_tuketim_isle', { p_farm: farm }).then(() => undefined, () => undefined);

  const [hay, olay, ted, sut, tes, fiy, koop, kap, yem, ras, ayar, tank, hrk, ins, asiT, asiK, tuk, frk] = await Promise.all([
    // '*': soy eki (baba_id) çalıştırılmadıysa da sorgu bozulmaz
    // Sürüm 4.30 (rapor 4, K-01): 1000 satır sınırına takılmasın diye sayfalı
    hepsiniAl((a, b) => sb.from('animals').select('*').eq('farm_id', farm).order('id').range(a, b), 20000),
    hepsiniAl((a, b) => sb.from('breeding_events').select('id, animal_id, olay, tarih, sonuc, boga, yontem, notlar, maliyet').eq('farm_id', farm).order('tarih').order('created_at').order('id').range(a, b)),
    hepsiniAl((a, b) => sb.from('treatments').select('id, animal_id, ilac, baslangic, bitis, sut_bekleme_bitis, et_bekleme_bitis, notlar, maliyet').eq('farm_id', farm).order('baslangic', { ascending: false }).order('id').range(a, b)),
    hepsiniAl((a, b) => sb.from('milk_days').select('tarih, sabah_l, aksam_l, toplam_l, satisa_ayrilan_l, buzagi_l, harici_l, ilacli_l, dokulen_l, tek_giris, ilacli_ayri_onay, notlar', { count: 'exact' }).eq('farm_id', farm).order('tarih', { ascending: false }).range(a, b), SUT_GUN_TAVANI),
    // '*': kooperatif eki (koop_uye_id, 34. dosya) çalıştırılmadıysa da sorgu bozulmaz
    hepsiniAl((a, b) => sb.from('milk_deliveries').select('*', { count: 'exact' }).eq('farm_id', farm).order('tarih', { ascending: false }).order('created_at', { ascending: false }).order('id').range(a, b), TESLIMAT_TAVANI),
    hepsiniAl((a, b) => sb.from('price_entries').select('urun, fiyat, gecerlilik, aciklama, kaynak, torba_kg', { count: 'exact' }).eq('farm_id', farm).order('gecerlilik').order('created_at').order('id').range(a, b)),
    // Sınırlı personel cariyi göremez (RLS boş döner); sorgu yine de güvenli
    rol === 'personel' ? Promise.resolve({ data: [], error: null }) : hepsiniAl((a, b) => sb.from('coop_ledger').select('*', { count: 'exact' }).eq('farm_id', farm).order('tarih', { ascending: false }).order('created_at', { ascending: false }).order('id', { ascending: false }).range(a, b), CARI_TAVANI),
    rol === 'personel' ? Promise.resolve({ data: [], error: null }) : sb.from('coop_month_close').select('ay, durum, kapanis, gerekce, kapatma_zamani').eq('farm_id', farm),
    sb.from('v_feed_stock').select('feed_id, ad, grup, torba_kg, balya_kg, fiyat_urunu, min_stok_kg, stok_kg').eq('farm_id', farm),
    // Sürüm 4.49: hayvana özel rasyonlar da (hedef = 'hayvan') aynı sorguyla gelir
    // Sürüm 4.60: kapanmış rasyonlar da gelir (kârlılıkta o gün geçerli rasyon); güncel rasyon bitis'i boş olanlardır
    hepsiniAl((a, b) => sb.from('rations').select('grup_adi, hedef, animal_id, baslangic, bitis, ration_items(feed_id, kg_bas_gun)').eq('farm_id', farm).order('baslangic').order('id').range(a, b), 20000),
    sb.from('farm_settings').select('*').eq('farm_id', farm).maybeSingle(),
    sb.from('v_tank').select('*').eq('farm_id', farm).maybeSingle(),
    hepsiniAl((a, b) => sb.from('stock_movements').select('*', { count: 'exact' }).eq('farm_id', farm).neq('tur', 'tuketim').order('tarih', { ascending: false }).order('created_at', { ascending: false }).order('id').range(a, b), 3000),
    hepsiniAl((a, b) => sb.from('cow_milk_records').select('animal_id, tarih, sagim, litre, ilacli').eq('farm_id', farm).gte('tarih', isoD(addDays(T, -120))).order('tarih', { ascending: false }).order('id').range(a, b), SAGIM_TAVANI),
    // Aşı eki çalıştırılmadıysa bu iki sorgu hata verir; uygulama aşı bölümünü "SQL eki gerekli" diye gösterir
    hepsiniAl((a, b) => sb.from('vaccine_types').select('id, ad, tekrar_gun, hatirlatma_gun, kimlere, notlar, aktif').eq('farm_id', farm).order('ad').order('id').range(a, b)),
    hepsiniAl((a, b) => sb.from('vaccinations').select('id, animal_id, vaccine_type_id, asi_adi, tarih, doz, lot, uygulayan, sonraki_tarih, notlar').eq('farm_id', farm).order('tarih', { ascending: false }).order('id').range(a, b), 10000),
    hepsiniAl((a, b) => sb.from('stock_movements').select('id, feed_id, tarih, tur, kg, created_at', { count: 'exact' }).eq('farm_id', farm).eq('tur', 'tuketim').gte('tarih', isoD(addDays(T, -35))).order('tarih', { ascending: false }).order('id').range(a, b), 2000),
    // 82. dosya yoksa boş döner; son 120 günün ölçümlerinden bulunur (Sürüm 5.2)
    sb.rpc('sut_ilacli_farklari', { p_farm: farm }).then((r) => (r.error ? null : r.data as unknown), () => null),
  ]);
  [[hay, 'Hayvanlar'], [olay, 'Üreme olayları'], [ted, 'Tedaviler'], [sut, 'Süt kayıtları'], [tes, 'Teslimatlar'], [fiy, 'Fiyatlar'], [koop, 'Kooperatif hareketleri'], [kap, 'Ay kapanışları'],
    [yem, 'Yem stokları'], [ras, 'Rasyonlar'], [ayar, 'Ayarlar'], [tank, 'Tank'], [hrk, 'Yem hareketleri'], [ins, 'Hayvan süt ölçümleri']].forEach(([r, ad]) => hata((r as { error: { message: string } | null }).error, ad as string));

  // İşletmenin üreme süreleri, hayvanların üreme durumu türetilmeden önce uygulanır
  const uremeAyar = uremeAyarUygula(ayar.data?.ureme);
  const olaylar = new Map<string, UremeOlay[]>();
  (olay.data ?? []).forEach((o) => { const L = olaylar.get(o.animal_id) ?? []; L.push({ id: o.id, olay: o.olay, tarih: tarih(o.tarih), sonuc: o.sonuc, boga: o.boga, yontem: o.yontem, notlar: o.notlar, maliyet: o.maliyet == null ? undefined : num(o.maliyet) }); olaylar.set(o.animal_id, L); });
  const tedaviler = new Map<string, Tedavi[]>();
  (ted.data ?? []).forEach((t) => { const L = tedaviler.get(t.animal_id) ?? []; L.push({ id: t.id, ilac: t.ilac, baslangic: tarih(t.baslangic), bitis: tarihV(t.bitis), sutBitis: tarihV(t.sut_bekleme_bitis), etBitis: tarihV(t.et_bekleme_bitis), notlar: t.notlar ?? undefined, maliyet: t.maliyet == null ? undefined : num(t.maliyet) }); tedaviler.set(t.animal_id, L); });
  const hayvanlar: Hayvan[] = (hay.data ?? []).map((r) => hayvanTuret({
    id: r.id, kupe: r.kupe, isim: r.isim ?? '', cins: r.cinsiyet, dob: tarih(r.dogum_tarihi), dogumTahmini: r.dogum_tahmini, irk: r.irk, yasam: r.yasam,
    lakt: r.laktasyon ?? undefined, saglikKolon: r.saglik, anne: r.anne_id ?? undefined, baba: r.baba_id ?? undefined, anneMetin: r.anne_metin ?? undefined, babaMetin: r.baba_metin ?? undefined, amac: r.amac ?? undefined, kupeGecici: r.kupe_gecici, isDemo: r.is_demo,
    giris: r.giris, notlar: r.notlar ?? undefined, cikis: r.cikis_tarihi ? { tarih: tarih(r.cikis_tarihi), neden: r.cikis_nedeni ?? undefined, not: r.cikis_notu ?? undefined, tutar: r.cikis_tutari == null ? undefined : num(r.cikis_tutari) } : undefined,
    alisFiyati: r.alis_fiyati == null ? undefined : num(r.alis_fiyati), alisTarihi: tarihV(r.alis_tarihi),
    olaylar: olaylar.get(r.id) ?? [], tedaviler: tedaviler.get(r.id) ?? [], fotoYolu: r.foto_yolu ?? undefined,
  }, T));
  // Yüklenmiş fotoğraflar: herkese kapalı depodan süreli (12 saat) bağlantı alınır
  const yollar = hayvanlar.filter((a) => a.fotoYolu).map((a) => a.fotoYolu!);
  if (yollar.length) {
    const { data: imzali } = await sb.storage.from('hayvan-foto').createSignedUrls(yollar, 60 * 60 * 12);
    const bag = new Map((imzali ?? []).filter((x) => x.signedUrl).map((x) => [x.path, x.signedUrl]));
    hayvanlar.forEach((a) => { const u = a.fotoYolu && bag.get(a.fotoYolu); if (u) a.foto = u; });
  }
  const sutGun: Record<string, SutGun | null> = {};
  const inekSut = (ins.data ?? []).map((k) => ({ hayvanId: k.animal_id, tarih: k.tarih, sagim: k.sagim, litre: k.litre == null ? null : num(k.litre), ilacli: !!k.ilacli }));
  const farklar = ilacliFarklari((sut.data ?? []).map((m) => ({ tarih: m.tarih, ilacli: num(m.ilacli_l) })), inekSut, frk);
  (sut.data ?? []).forEach((m) => {
    const fark = farklar.get(m.tarih);
    sutGun[isoD(tarih(m.tarih))] = { ...(fark ? { fark } : {}), total: num(m.toplam_l), sold: Math.max(0, num(m.satisa_ayrilan_l) - (fark ?? 0)), calf: num(m.buzagi_l), ext: num(m.harici_l), ilacli: num(m.ilacli_l), dokulen: num(m.dokulen_l),
      sabah: numN(m.sabah_l), aksam: numN(m.aksam_l), tek: m.tek_giris, ilacliOnay: m.ilacli_ayri_onay, not: m.notlar ?? undefined };
  });
  const teslimatlar: Teslimat[] = (tes.data ?? []).map((t) => ({ id: t.id, d: tarih(t.tarih), teslimKg: num(t.teslim_kg), kabulKg: num(t.kabul_kg), bf: num(t.birim_fiyat), tutar: num(t.tutar), kgL: 1, isDemo: t.is_demo, koop: !!t.koop_uye_id || undefined }));
  const fiyatlar = { sut: [], sutyem: [], besiyem: [], buzyem: [], dana: [] } as Record<FiyatKod, FiyatKaydi[]>;
  (fiy.data ?? []).forEach((p) => { const k = URUN_KOD[p.urun]; if (k) fiyatlar[k].push({ d: tarih(p.gecerlilik), p: num(p.fiyat), not: p.aciklama ?? undefined, ...(p.kaynak === 'kooperatif_duyurusu' ? { koop: true, ...(k !== 'sut' && k !== 'dana' && p.torba_kg ? { kg: num(p.torba_kg) } : {}) } : {}) }); });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const hamK = [...(koop.data ?? [])].reverse() as any[]; // eskiden yeniye
  const iptalK = new Set(hamK.filter((h) => h.ters_kayit_id).map((h) => h.ters_kayit_id as string));
  const koopL: KoopHareket[] = hamK.map((h, i) => ({ id: i + 1, uid: h.id, otomatik: !!h.kaynak_tablo, tersId: h.ters_kayit_id ?? undefined, iptal: iptalK.has(h.id), isDemo: h.is_demo,
    d: tarih(h.tarih), tur: h.tur, ac: h.aciklama, tutar: num(h.tutar),
    mik: h.miktar == null ? undefined : num(h.miktar), birim: h.tur === 'sut' && h.birim === 'kg' ? 'L' : h.birim ?? undefined, bf: h.birim_fiyat == null ? undefined : num(h.birim_fiyat), yemKod: h.yem_urunu ? URUN_KOD[h.yem_urunu] : undefined }));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const hamH = (hrk.data ?? []) as any[];
  const iptalEdilen = new Set(hamH.filter((m) => m.ters_kayit_id).map((m) => m.ters_kayit_id as string));
  const yemHareket: YemHareket[] = hamH.map((m) => ({ id: m.id, feedId: m.feed_id, d: tarih(m.tarih), tur: m.tur, kg: num(m.kg),
    torba: m.torba_adet == null ? undefined : num(m.torba_adet), torbaFiyat: m.torba_fiyat == null ? undefined : num(m.torba_fiyat),
    kgFiyat: m.birim_fiyat_kg == null ? undefined : num(m.birim_fiyat_kg), tedarikci: m.tedarikci ?? undefined, not: m.aciklama ?? undefined,
    tersId: m.ters_kayit_id ?? undefined, iptal: iptalEdilen.has(m.id), isDemo: m.is_demo, zaman: m.created_at ? new Date(m.created_at) : undefined }));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const yemTuketim: YemHareket[] = ((tuk.data ?? []) as any[]).map((m) => ({ id: m.id, feedId: m.feed_id, d: tarih(m.tarih), tur: 'tuketim', kg: num(m.kg), zaman: m.created_at ? new Date(m.created_at) : undefined }));
  const yemler: Yem[] = (yem.data ?? []).map((y) => {
    const fiyatKod = y.fiyat_urunu ? URUN_KOD[y.fiyat_urunu] : undefined;
    // kg maliyeti: son alım fiyatı, yoksa fiyat listesindeki torba fiyatı
    const sonAlim = yemHareket.find((m) => m.feedId === y.feed_id && m.tur === 'alim' && !m.tersId && !m.iptal && m.kgFiyat);
    const liste = fiyatKod && y.torba_kg ? fiyatlar[fiyatKod][fiyatlar[fiyatKod].length - 1] : undefined;
    return { id: y.feed_id, ad: y.ad, grup: y.grup, kg: num(y.stok_kg), torbaKg: y.torba_kg ?? undefined, balyaKg: y.balya_kg ?? undefined, fiyatKod,
      minStokKg: y.min_stok_kg == null ? undefined : num(y.min_stok_kg),
      ortKgFiyat: sonAlim?.kgFiyat ?? (liste ? liste.p / (liste.kg ?? num(y.torba_kg)) : 0) };
  }).sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
  const tavanA = ([[hay, 'hayvan'], [olay, 'üreme olayı'], [ted, 'tedavi'], [sut, 'süt günü'], [tes, 'süt teslimatı'], [ras, 'rasyon'], [koop, 'kooperatif hareketi'], [hrk, 'yem hareketi'], [ins, 'hayvan süt ölçümü'], [asiK, 'aşı kaydı'], [tuk, 'yem tüketimi']] as [{ tavan?: boolean }, string][])
    .filter(([r]) => r.tavan).map(([, ad]) => ad);
  const rasyon: Record<string, Record<string, number>> = {};
  const hayvanRasyon: HayvanRasyon = {};
  const rasyonGecmis: RasyonDonem[] = [];
  (ras.data ?? []).forEach((r) => {
    const k = Object.fromEntries(((r.ration_items as unknown as { feed_id: string; kg_bas_gun: number }[]) ?? []).map((i) => [i.feed_id, num(i.kg_bas_gun)]));
    const anahtar = r.hedef === 'hayvan' ? r.animal_id : r.grup_adi;
    if (anahtar) rasyonGecmis.push({ hedef: r.hedef === 'hayvan' ? 'hayvan' : 'grup', anahtar, bas: String(r.baslangic), bit: r.bitis ? String(r.bitis) : undefined, kalemler: k });
    if (r.bitis) return;
    if (r.hedef === 'hayvan') { if (r.animal_id) hayvanRasyon[r.animal_id] = k; } else if (r.grup_adi) rasyon[r.grup_adi] = k;
  });
  // Görevler ve kullanıcı adları (görev eki çalıştırılmadıysa boş gelir; uygulama bozulmaz)
  const [gr, uy, gg, tw, ab, pk, bs] = await Promise.all([
    hepsiniAl((a, b) => sb.from('tasks').select('*').eq('farm_id', farm).or(`durum.eq.bekliyor,created_at.gte.${isoD(new Date(Date.now() - 60 * 86400000))}`).order('baslangic').order('id').range(a, b), 1000),
    sb.rpc('uye_listesi', { p_farm: farm }),
    // Gelir-gider (Sürüm 3.32): sınırlı personel göremez; ek çalıştırılmadıysa hata döner ve boş sayılır
    rol === 'personel' ? Promise.resolve({ data: [], error: null }) : hepsiniAl((a, b) => sb.from('finance_entries').select('*', { count: 'exact' }).eq('farm_id', farm).order('tarih', { ascending: false }).order('id').range(a, b), 20000),
    // Tartımlar (Sürüm 3.57): ek çalıştırılmadıysa hata döner, Besi sayfası "SQL eki gerekli" der
    hepsiniAl((a, b) => sb.from('weighings').select('id, animal_id, tarih, kg, yontem, notlar').eq('farm_id', farm).order('tarih').order('id').range(a, b), 20000),
    // Abonelik (Sürüm 3.59): ek çalıştırılmadıysa hata döner; sınır ve uyarı gösterilmez
    sb.rpc('abonelik_bilgisi', { p_farm: farm }),
    sb.from('plans').select('*').order('sira'),
    // Yem besin değerleri (Sürüm 3.68): ek çalıştırılmadıysa sütun yok, hata döner; tablo değerleri kullanılır
    sb.from('feeds').select('id, besin').eq('farm_id', farm),
  ]);
  if (!bs.error) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const bm = new Map(((bs.data ?? []) as any[]).filter((x) => x.besin && typeof x.besin === 'object').map((x) => [x.id as string, x.besin]));
    yemler.forEach((y) => { const b = bm.get(y.id); if (b) { const n = (v: unknown) => (v == null || v === '' || !Number.isFinite(Number(v)) ? undefined : Number(v)); const o = { km: n(b.km), hp: n(b.hp), me: n(b.me), ca: n(b.ca), p: n(b.p), ndf: n(b.ndf) }; if (Object.values(o).some((v) => v != null)) y.besin = o; } });
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tartimlar: Tartim[] = tw.error ? [] : ((tw.data ?? []) as any[]).map((t) => ({ id: t.id, hayvanId: t.animal_id, tarih: tarih(t.tarih), kg: num(t.kg), yontem: t.yontem === 'serit' ? 'serit' : 'tarti', notlar: t.notlar ?? undefined }));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const gelirGider: GelirGider[] = gg.error ? [] : ((gg.data ?? []) as any[]).map((g) => ({ id: g.id, d: tarih(g.tarih), tur: g.tur, kategori: g.kategori, tutar: num(g.tutar),
    ac: g.aciklama ?? undefined, hayvanId: g.animal_id ?? undefined, tedarikci: g.tedarikci ?? undefined, isDemo: g.is_demo }));
  const ggEki = !gg.error && !!hay.data && (!hay.data.length || 'alis_fiyati' in hay.data[0]);
  const gorevEki = !gr.error;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const gorevler: Gorev[] = ((gr.data ?? []) as any[]).map((t) => ({ id: t.id, baslik: t.baslik, aciklama: t.aciklama ?? undefined, atanan: t.atanan ?? undefined,
    hayvanId: t.animal_id ?? undefined, baslangic: tarih(t.baslangic), sonTarih: tarihV(t.son_tarih), oncelik: t.oncelik, tekrar: t.tekrar, durum: t.durum,
    yapan: t.yapan ?? undefined, yapildiZaman: t.yapildi_zaman ? new Date(t.yapildi_zaman) : undefined, yapildiNot: t.yapildi_not ?? undefined, yapildiFoto: t.yapildi_foto ?? undefined,
    iptalGerekce: t.iptal_gerekce ?? undefined, olusturan: t.created_by ?? undefined, olusturma: t.created_at ? new Date(t.created_at) : undefined }));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const uyeler: Uye[] = ((uy.data ?? []) as any[]).map((u) => ({ id: u.user_id, ad: u.ad, rol: u.rol, fotoYolu: u.foto ?? undefined }));
  // Profil fotoğrafları (Sürüm 3.60): eki çalıştırılmadıysa uye_listesi "foto" döndürmez
  const profilEki = !!uy.data?.length && 'foto' in (uy.data as object[])[0];
  const pyol = uyeler.filter((u) => u.fotoYolu).map((u) => u.fotoYolu!);
  if (pyol.length) {
    const { data: pi } = await sb.storage.from('profil-foto').createSignedUrls(pyol, 60 * 60 * 12);
    const pb = new Map((pi ?? []).filter((x) => x.signedUrl).map((x) => [x.path, x.signedUrl]));
    uyeler.forEach((u) => { const s = u.fotoYolu && pb.get(u.fotoYolu); if (s) u.foto = s; });
  }
  return {
    tavan: [...tavanA, ...([[gr, 'görev'], [gg, 'gelir-gider kaydı'], [tw, 'tartım']] as [{ tavan?: boolean }, string][]).filter(([r]) => r.tavan).map(([, ad]) => ad)],
    gorevler, uyeler, benId: kul.user.id, gorevEki, gelirGider, ggEki, tartimlar, tartimEki: !tw.error,
    profilEki, besinEki: !bs.error,
    abonelik: ab.error ? undefined : abonelikCevir(ab.data), paketler: pk.error ? [] : (pk.data ?? []).map(paketCevir),
    kaynak: 'supabase', isletme: { id: farm, ad: farmAd, rol, konum, kurulumTamam, ayar: { sutTakip: ayar.data?.sut_takip === 'hayvan' ? 'hayvan' : 'tank', yemTakip: ayar.data?.yem_takip === 'hayvan' ? 'hayvan' : 'grup',
      gorev: ayar.data?.gorev_acik ?? true, gorevFoto: (ayar.data?.gorev_foto as GorevFotoAyar | undefined) ?? 'kapali', ukonBolge: ayar.data?.ukon_bolge || 'İç Anadolu Bölgesi', ek: !!ayar.data && 'gorev_foto' in ayar.data,
      sagimSirasi: Array.isArray(ayar.data?.sagim_sirasi) ? (ayar.data.sagim_sirasi as unknown[]).filter((x): x is string => typeof x === 'string') : [], sagimEki: !!ayar.data && 'sagim_sirasi' in ayar.data, ureme: uremeAyar,
      karkasRandiman: ayar.data?.karkas_randiman == null ? RANDIMAN_VARSAYILAN : num(ayar.data.karkas_randiman),
      besi: !!ayar.data?.besi_acik, besiEki: !!ayar.data && 'besi_acik' in ayar.data,
      // Sürüm 4.50: sütun yoksa (64. dosya çalışmadı) eski davranış sürer: personel çıkarabilir
      personelCikis: ayar.data && 'personel_cikis' in ayar.data ? !!ayar.data.personel_cikis : true, personelCikisEki: !!ayar.data && 'personel_cikis' in ayar.data,
      sagimSayisi: ayar.data?.sagim_sayisi === 1 ? 1 : 2, olcumGunu: olcumGunuOku(ayar.data?.olcum_gunu), olcumEki: !!ayar.data && 'sagim_sayisi' in ayar.data,
      besiHedef: ayar.data?.besi_hedef_kg == null ? null : num(ayar.data.besi_hedef_kg), besiHedefEki: !!ayar.data && 'besi_hedef_kg' in ayar.data }, tipi: fr.isletme_tipi ?? undefined, sutAlici: ayar.data?.sut_alici ?? undefined, yemTedarik: ayar.data?.yem_tedarik ?? undefined }, hayvanlar, sut: sutGun, teslimatlar, fiyatlar, koop: koopL,
    asiEki: !asiT.error && !asiK.error,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    asiTurleri: ((asiT.data ?? []) as any[]).map((t) => ({ id: t.id, ad: t.ad, tekrarGun: t.tekrar_gun ?? undefined, hatirlatmaGun: t.hatirlatma_gun ?? 7, kimlere: t.kimlere, notlar: t.notlar ?? undefined, aktif: t.aktif })),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    asilar: ((asiK.data ?? []) as any[]).map((v) => ({ id: v.id, hayvanId: v.animal_id, turId: v.vaccine_type_id ?? undefined, ad: v.asi_adi, tarih: tarih(v.tarih), doz: v.doz ?? undefined,
      lot: v.lot ?? undefined, uygulayan: v.uygulayan ?? undefined, sonraki: tarihV(v.sonraki_tarih), notlar: v.notlar ?? undefined })),
    inekSut, yemler, rasyon, hayvanRasyon, rasyonGecmis, yemHareket, yemTuketim,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    kapanislar: ((kap.data ?? []) as any[]).map((k) => ({ ay: tarih(k.ay), durum: k.durum, kapanis: num(k.kapanis), gerekce: k.gerekce ?? undefined, zaman: k.kapatma_zamani ? new Date(k.kapatma_zamani) : undefined })),
    tank: { litre: Math.round(num(tank.data?.tank_l) * 10) / 10, kapasite: num(ayar.data?.tank_kapasite_l) || 1500, sayim: tank.data?.tank_sayim_zamani ? new Date(tank.data.tank_sayim_zamani) : undefined, eksik: tank.data?.eksik_l == null ? undefined : Math.round(num(tank.data.eksik_l) * 10) / 10 },
    kgL: 1, // Sürüm 4.46: süt yalnız litre
  };
}

/** İşlem geçmişi (yalnız işletme sahibi görür; Sürüm 3.17). `once`: bu zamandan eski kayıtlar (sayfalama) */
export async function islemleriGetir(veri: Veri, p: { once?: Date; kisi?: string; adet?: number } = {}): Promise<DenetimSatiri[]> {
  const adet = p.adet ?? 100;
  if (veri.kaynak === 'demo' || !supabase) return demoIslemler(veri).filter((r) => (!p.once || r.zaman < p.once) && (!p.kisi || r.kullanici === p.kisi)).slice(0, adet);
  let q = supabase.from('audit_log').select('id, tablo, islem, eski, yeni, kullanici, zaman').eq('farm_id', veri.isletme.id)
    .order('zaman', { ascending: false }).order('id', { ascending: false }).limit(adet);
  if (p.once) q = q.lt('zaman', p.once.toISOString());
  if (p.kisi) q = q.eq('kullanici', p.kisi);
  const { data, error } = await q;
  if (error) throw new Error('İşlem geçmişi yüklenemedi: ' + error.message);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data ?? []).map((r: any) => ({ ...r, zaman: new Date(r.zaman) }));
}

function demoIslemler(veri: Veri): DenetimSatiri[] {
  const h = veri.hayvanlar, y = veri.yemler[0];
  const simdi = Date.now(), dk = 60000;
  const g = (n: number) => isoD(new Date(simdi - n * 1440 * dk));
  type R = [dakikaOnce: number, kullanici: string, tablo: string, islem: DenetimSatiri['islem'], yeni: Record<string, unknown>, eski?: Record<string, unknown>];
  const L: R[] = [
    [25, 'd-mehmet', 'milk_days', 'INSERT', { tarih: g(0), toplam_l: 412.5 }],
    [70, 'd-hasan', 'tasks', 'UPDATE', { baslik: 'Yem karıştır', durum: 'yapildi', yapildi_not: 'Rasyon tamam' }, { baslik: 'Yem karıştır', durum: 'bekliyor' }],
    [180, 'd-ben', 'breeding_events', 'INSERT', { animal_id: h[3]?.id, olay: 'tohumlama', tarih: g(0), boga: 'Holstein – 1234' }],
    [600, 'd-mehmet', 'treatments', 'INSERT', { animal_id: h[1]?.id, ilac: 'Antibiyotik', sut_bekleme_bitis: g(-3) }],
    [1470, 'd-mehmet', 'milk_days', 'UPDATE', { tarih: g(1), toplam_l: 405 }, { tarih: g(1), toplam_l: 398 }],
    [1640, 'd-ben', 'stock_movements', 'INSERT', { feed_id: y?.id, tur: 'alim', kg: 1000, torba_adet: 20, tedarikci: 'Kooperatif', tarih: g(1) }],
    [1641, 'd-ben', 'coop_ledger', 'INSERT', { tur: 'yem', tutar: -14500, tarih: g(1), aciklama: 'Yem alımı', kaynak_tablo: 'stock_movements' }],
    [1840, 'd-hasan', 'animals', 'INSERT', { kupe: 'TR34 0099', isim: 'Pamuk', dogum_tarihi: g(1) }],
    [2980, 'd-ben', 'tasks', 'INSERT', { baslik: 'Ahırı temizle', son_tarih: g(1) }],
    [3180, 'd-ben', 'stock_movements', 'INSERT', { feed_id: y?.id, tur: 'tuketim', kg: -180, tarih: g(3) }],
  ];
  return L.map(([z, kullanici, tablo, islem, yeni, eski], i) => ({ id: 1000 - i, zaman: new Date(simdi - z * dk), kullanici, tablo, islem, yeni, eski: eski ?? null }));
}
