export type Cinsiyet = 'D' | 'E';
export type Kategori = 'Buzağı' | 'Dana' | 'Düve' | 'Tosun' | 'İnek';
export type YasamDurumu = 'Aktif' | 'Satıldı' | 'Kesildi' | 'Öldü';
export type UremeKaydi =
  | { d: 'gebe'; t: Date; n: number; baba?: string }
  | { d: 'tohum'; t: Date; n: number; baba?: string }
  | { d: 'bos'; kizginlik?: Date; n: number; sorunlu?: boolean }
  | { d: 'dinlen' }
  | { d: 'genc' };

export interface Hayvan {
  id: string;
  kupe: string;
  isim: string;
  cins: Cinsiyet;
  dob: Date;
  irk: string;
  yasam: YasamDurumu;
  lakt?: 'Sağmal' | 'Kuru';
  ureme?: UremeKaydi;
  sonDogum?: Date;
  /** Sürüm 4.20: sürüde annesi olarak kayıtlı bir yavrusu var (doğum kaydı olmasa da inektir); VeriContext doldurur */
  yavruVar?: boolean;
  saglik: 'Sağlıklı' | 'Tedavide' | 'Bekleme';
  /** Sürüm 4.13: süt veya et beklemesinden biri sürüyorsa dolu; et tarihi girilmemişse et yok */
  bekleme?: { sut: Date; et?: Date; ilac: string };
  anne?: string;
  /** İşletmedeki baba (erkek hayvan) */
  baba?: string;
  /** İşletme dışı anne/baba (serbest metin, ör. sperma adı) */
  anneMetin?: string;
  babaMetin?: string;
  amac?: 'Süt' | 'Besi' | 'Damızlık';
  kupeGecici?: boolean;
  sutKesildi?: Date;
  foto: string;
  /** Yüklenen fotoğrafın depodaki yolu (yoksa çizim gösterilir) */
  fotoYolu?: string;
  isDemo: boolean;
  dogumTahmini?: boolean;
  giris?: 'İşletmede doğdu' | 'Satın alındı';
  notlar?: string;
  cikis?: { tarih: Date; neden?: string; not?: string; /** satış/kesim tutarı (Sürüm 3.32) */ tutar?: number };
  /** satın alınan hayvanın alış fiyatı (Sürüm 3.32) */
  alisFiyati?: number;
  alisTarihi?: Date;
  /** Veritabanından gelen geçmiş (örnek modda boş olabilir) */
  olaylar?: UremeOlay[];
  tedaviler?: Tedavi[];
}

export interface Tedavi { id: string; ilac: string; baslangic: Date; bitis?: Date; sutBitis?: Date; etBitis?: Date; notlar?: string; maliyet?: number }

/** Elle girilen gelir/gider (finance_entries; Bölüm 11; Sürüm 3.32) */
export interface GelirGider { id: string; d: Date; tur: 'gelir' | 'gider'; kategori: string; tutar: number; ac?: string; hayvanId?: string; tedarikci?: string; isDemo?: boolean }

/** Süt teslimatı (kooperatife) */
/** koop: bağlı süt modunda kooperatifin girdiği kayıttan kendiliğinden yazıldı (Sürüm 3.88) */
export interface Teslimat { id: string; d: Date; teslimKg: number; kabulKg: number; bf: number; tutar: number; kgL: number; isDemo?: boolean; koop?: boolean }

export type KoopTur = 'acilis' | 'sut' | 'yem' | 'tahsil' | 'odeme' | 'kesinti' | 'mahsup';
export interface KoopHareket {
  id: number;
  d: Date;
  tur: KoopTur;
  ac: string;
  /** işaretli tutar: + alacak artırır (süt, bizim ödememiz), − azaltır (yem, tahsilat, kesinti) */
  tutar: number;
  mik?: number;
  birim?: 'kg' | 'torba' | 'L';
  bf?: number;
  yemKod?: FiyatKod;
  /** veritabanı kimliği (iptal için) */
  uid?: string;
  /** teslimat veya yem alımından otomatik oluştu (Finans'tan iptal edilmez) */
  otomatik?: boolean;
  /** bu satır başka bir hareketin iptali ise asıl hareketin kimliği */
  tersId?: string;
  /** bu hareket sonradan iptal edildi */
  iptal?: boolean;
  isDemo?: boolean;
}

/** Kapatılmış (veya yeniden açılmış) kooperatif ayı */
export interface KoopKapanis { ay: Date; durum: 'kapali' | 'yeniden_acik'; kapanis: number; gerekce?: string; zaman?: Date }

export type FiyatKod = 'sut' | 'sutyem' | 'besiyem' | 'buzyem' | 'dana';
/** koop: fiyatı çiftliğin bağlı olduğu kooperatif belirledi (kaynak: kooperatif duyurusu; Sürüm 3.95) */
/** kg: kooperatifin torba ağırlığı – yalnız kooperatifin yem fiyatında bulunur (Sürüm 3.96) */
export interface FiyatKaydi { d: Date; p: number; not?: string; koop?: boolean; kg?: number }

export interface Yem {
  id: string;
  ad: string;
  grup: string;
  kg: number;
  torbaKg?: number;
  balyaKg?: number;
  fiyatKod?: FiyatKod;
  ortKgFiyat: number;
  minStokKg?: number;
  /** etiketteki besin değerleri (yem hâlinde: KM %, HP %, ME kcal/kg); boşsa tablo değeri kullanılır (Sürüm 3.68) */
  besin?: { km?: number; hp?: number; me?: number; /** Sürüm 4.57: Ca %, P % (yem hâlinde), NDF % (kuru maddede) */ ca?: number; p?: number; ndf?: number };
}

/** Elle girilen yem stok hareketi (alım, sayım düzeltmesi, fire, iade). Rasyon tüketimi listede yer almaz. */
export type YemHareketTuru = 'alim' | 'duzeltme' | 'fire' | 'iade' | 'tuketim';
export interface YemHareket {
  id: string;
  feedId: string;
  d: Date;
  tur: YemHareketTuru;
  /** işaretli kg: alım +, fire/tüketim − */
  kg: number;
  torba?: number;
  torbaFiyat?: number;
  kgFiyat?: number;
  tedarikci?: string;
  not?: string;
  /** bu satır başka bir hareketin iptali ise asıl hareketin kimliği */
  tersId?: string;
  /** bu hareket sonradan iptal edildi */
  iptal?: boolean;
  isDemo?: boolean;
  /** kaydın girildiği an (aynı gün içindeki sıralama için) */
  zaman?: Date;
}

/** Bir günün süt kaydı (litre) */
export interface SutGun { total: number; sold: number; calf: number; ext: number; ilacli: number; dokulen: number; sabah?: number | null; aksam?: number | null; tek?: boolean; ilacliOnay?: boolean; not?: string; /** inek ölçümlerindeki ilaçlı süt günde yazandan bu kadar fazla; sold'dan düşülmüştür (Sürüm 5.2) */ fark?: number }

/** Üreme olayı (veritabanındaki breeding_events) */
export type UremeOlayTuru = 'kizginlik' | 'tohumlama' | 'gebelik_kontrol' | 'dogum' | 'yavru_atma' | 'kuruya_cikarma' | 'sutten_kesme' | 'veteriner_muayene' | 'dogum_erteleme';
export interface UremeOlay { id?: string; olay: UremeOlayTuru; tarih: Date; sonuc?: string | null; boga?: string | null; yontem?: string | null; notlar?: string | null; maliyet?: number | null }

/** İş ataması (Bölüm 14, Sürüm 3.15) */
export type GorevTekrar = 'yok' | 'gunluk' | 'haftalik' | 'aylik';
export type GorevDurum = 'bekliyor' | 'yapildi' | 'iptal';
export interface Gorev {
  id: string;
  baslik: string;
  aciklama?: string;
  /** boşsa görev herkese verilmiştir */
  atanan?: string;
  hayvanId?: string;
  baslangic: Date;
  sonTarih?: Date;
  oncelik: 'normal' | 'acil';
  tekrar: GorevTekrar;
  durum: GorevDurum;
  yapan?: string;
  yapildiZaman?: Date;
  yapildiNot?: string;
  /** tamamlarken eklenen fotoğrafın depodaki yolu (deneme modunda yerel adres) */
  yapildiFoto?: string;
  iptalGerekce?: string;
  olusturan?: string;
  olusturma?: Date;
}
/** İşletmenin etkin kullanıcısı (görev verirken seçilir) */
export interface Uye { id: string; ad: string; rol: 'sahip' | 'yonetici' | 'personel'; /** profil fotoğrafı (imzalı adres) ve depodaki yolu (Sürüm 3.60) */ foto?: string; fotoYolu?: string }
