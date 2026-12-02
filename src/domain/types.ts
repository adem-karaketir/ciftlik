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
  id: number;
  kupe: string;
  isim: string;
  cins: Cinsiyet;
  dob: Date;
  irk: string;
  yasam: YasamDurumu;
  lakt?: 'Sağmal' | 'Kuru';
  ureme?: UremeKaydi;
  sonDogum?: Date;
  saglik: 'Sağlıklı' | 'Tedavide' | 'Bekleme';
  bekleme?: { sut: Date; et: Date; ilac: string };
  anne?: number;
  amac?: 'Süt' | 'Besi' | 'Damızlık';
  kupeGecici?: boolean;
  sutKesildi?: Date;
  foto: string;
  isDemo: boolean;
}

export type KoopTur = 'acilis' | 'sut' | 'yem' | 'tahsil' | 'odeme' | 'kesinti' | 'mahsup';
export interface KoopHareket {
  id: number;
  d: Date;
  tur: KoopTur;
  ac: string;
  /** işaretli tutar: + alacak artırır (süt, bizim ödememiz), − azaltır (yem, tahsilat, kesinti) */
  tutar: number;
  mik?: number;
  birim?: 'kg' | 'torba';
  bf?: number;
  yemKod?: FiyatKod;
}

export type FiyatKod = 'sut' | 'sutyem' | 'besiyem' | 'buzyem' | 'dana' | 'kuzu';
export interface FiyatKaydi { d: Date; p: number; not?: string }

export interface Yem {
  id: number;
  ad: string;
  grup: string;
  kg: number;
  torbaKg?: number;
  balyaKg?: number;
  fiyatKod?: FiyatKod;
  ortKgFiyat: number;
}
