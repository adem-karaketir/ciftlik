/**
 * Yazma işlemlerinin ortak tanımları (Sürüm 4.59'da yaz.ts'ten ayrıldı): girdi türleri, SQL eki mesajları, hata mesajı,
 * yardımcılar ve YaziciBaglam.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { isoD, today, addDays } from '../lib/format';
import { type IsletmeTipi, type Konum, type SutAlici, type Veri, type YemTedarik } from './kaynak';
import type { InekSut, Sagim } from '../domain/inekSut';
import type { Olcum, SutOnceki } from '../domain/sutBirlestir';
import { type TartimYontem } from '../domain/besi';
import type { Cinsiyet, FiyatKod, GelirGider, GorevTekrar, Hayvan, KoopTur, UremeOlayTuru, YasamDurumu } from '../domain/types';
import { URUN_KOD } from '../domain/fiyat';
/**
 * Hayvan bazlı bir sağımın girişi (Bölüm 25.2). olcumler: litre = null → ölçülmedi.
 * Sürüm 4.92: `onceki` formun açılırken gösterdiği değerlerdir (null/yok: boştu); yalnız değişenler yazılır.
 */
/** onay: kullanıcının görüp "Benimkini yaz" dediği değişikliklerin kimlikleri. sorulan: kayıt çakışmayla dönerse, mesajda gösterilen
 *  değişikliklerin kimlikleri (onaylanırsa `onay` olarak geri verilir). kaydedilen: birleşen, yazılmış son hâl (ekran mesajı için) */
export interface SutOrtak { onay?: string[]; sorulan?: (onaylar: string[]) => void; kaydedilen?: (gun: SutOnceki, olcumler?: InekSut[]) => void }
export type InekSutGirdi = { tarih: Date; sagim: Sagim; olcumler: Olcum[]; buzagi: number; harici: number; dokulen: number; ilacliOnay: boolean; not?: string; onceki?: SutOnceki | null } & SutOrtak
/** Toplu aşı: seçilen her hayvana ayrı kayıt (Bölüm 12.1) */
export interface AsiGirdi { turId?: string; ad: string; tarih: Date; hayvanIds: string[]; doz?: string; lot?: string; uygulayan?: string; sonraki?: Date; notlar?: string }
export const DOGUM_EK = 'Doğumu ertelemek için Supabase\'de 20261218000001_dogum.sql dosyasının çalıştırılması gerekiyor.';
export const SOY_EK = 'Babayı işletmedeki bir hayvana bağlamak için Supabase\'de 20261217000001_soy.sql dosyasının çalıştırılması gerekiyor.';
export const SAGIM_EK = 'Sağım sırasını kaydetmek için Supabase\'de 20261216000001_sagim_sirasi.sql dosyasının çalıştırılması gerekiyor.';
export const GG_EK = 'Gelir-gider kaydı ve tutar alanları için Supabase\'de 20261219000001_gelir_gider.sql dosyasının çalıştırılması gerekiyor.';
export const PROFIL_EK = 'Profil fotoğrafı için Supabase\'de 20261227000001_profil_foto.sql dosyasının çalıştırılması gerekiyor.';
export const OLCUM_AYAR_EK = 'Bu ayarın kaydedilmesi için Supabase\'de 20270124000001_sut_olcum_ayar.sql dosyasının çalıştırılması gerekiyor.';
export const BESI_HEDEF_EK = 'Hedef ağırlığın kaydedilmesi için Supabase\'de 20270125000001_besi_hedef.sql dosyasının çalıştırılması gerekiyor.';
/** Sürüm 4.50 (H18): personelin sürüden çıkarma ayarı için gereken veritabanı dosyası */
export const PERSONEL_CIKIS_EK = 'Bu ayarın kaydedilmesi için Supabase\'te 20270201000001_personel_cikis.sql dosyası çalıştırılmalı.';
export const BESI_AYAR_EK = 'Besi takibini açmak için Supabase\'de 20261225000001_besi_ayar.sql dosyasının çalıştırılması gerekiyor.';
export const TARTIM_EK = 'Tartım kaydı için Supabase\'de 20261224000001_tartim.sql dosyasının çalıştırılması gerekiyor.';
/** Bir günde bir veya birçok hayvanın tartımı (Sürüm 3.57) */
export interface TartimGirdi { tarih: Date; yontem: TartimYontem; olcumler: { hayvanId: string; kg: number }[]; notlar?: string }
export const ASI_EK = 'Aşı kaydı için Supabase\'de 20261215000001_asi.sql dosyasının çalıştırılması gerekiyor.';
export type SutGirdi = { tarih: Date; sabah: number | null; aksam: number | null; toplam: number; buzagi: number; harici: number; dokulen: number; ilacli: number; tek: boolean; ilacliOnay: boolean; not?: string; onceki?: SutOnceki | null; /** kutuya dünkünden öneri olarak gelen buzağı sütü */ buzagiOneri?: number } & SutOrtak
/** koop: yalnız deneme modunda, bağlı süt modunun kendiliğinden yazdığı teslimatı taklit eder (Sürüm 3.88) */
export interface TeslimGirdi { tarih: Date; teslimKg: number; kabulKg: number; bf: number; koop?: boolean }
export interface HayvanGirdi {
  kupe: string; kupeGecici: boolean; isim: string; cins: Cinsiyet; dob: Date; dogumTahmini: boolean; irk: string;
  giris: 'İşletmede doğdu' | 'Satın alındı'; alisFiyati?: number; alisTarihi?: Date; anne?: string; baba?: string; anneMetin?: string; babaMetin?: string; amac?: 'Süt' | 'Besi' | 'Damızlık'; lakt?: 'Sağmal' | 'Kuru'; notlar?: string; kupeGerekce?: string;
}
export interface CikisGirdi { yasam: Exclude<YasamDurumu, 'Aktif'>; tarih: Date; neden?: string; not?: string; tutar?: number }
export interface UremeGirdi { olay: UremeOlayTuru; tarih: Date; sonuc?: string; boga?: string; yontem?: string; notlar?: string; /** hayvan başına masraf (₺) */ maliyet?: number }
export interface YemAlimGirdi { feedId: string; tarih: Date; kg: number; torba?: number; torbaFiyat?: number; kgFiyat?: number; tedarikci: string; not?: string; fiyatListesine?: boolean }
export interface YemKartGirdi { ad: string; grup: string; torbaKg?: number; balyaKg?: number; fiyatKod?: FiyatKod; minStokKg?: number; besin?: { km?: number; hp?: number; me?: number; ca?: number; p?: number; ndf?: number } }
export interface KoopGirdi { tur: Exclude<KoopTur, 'sut' | 'yem'>; tarih: Date; tutar: number; aciklama: string }
/** Kurulum sihirbazının topladığı bilgiler; boş olanlar değiştirilmez */
export interface KurulumGirdi { ad: string; konum: Konum; tipi?: IsletmeTipi; tankKapasite?: number; sutTakip?: 'tank' | 'hayvan'; yemTakip?: 'grup' | 'hayvan'; sutAlici?: SutAlici; yemTedarik?: YemTedarik; sutFiyati?: number; acilisBakiye?: number }
/** Görev verme / düzenleme (Bölüm 14) */
export interface GorevGirdi { baslik: string; aciklama?: string; atanan?: string; hayvanId?: string; baslangic: Date; sonTarih?: Date; oncelik: 'normal' | 'acil'; tekrar: GorevTekrar }
export interface FiyatGirdi { kod: FiyatKod; fiyat: number; tarih: Date; not?: string; kaynak?: 'elle' | 'ukon' }
/** FiyatKod → veritabanındaki ürün adı */
export const URUN_DB = Object.fromEntries(Object.entries(URUN_KOD).map(([db, k]) => [k, db])) as Record<FiyatKod, string>;
export interface TedaviGirdi { ilac: string; baslangic: Date; bitis?: Date; sutBitis?: Date; etBitis?: Date; notlar?: string; maliyet?: number }
/** Elle gelir/gider (Bölüm 11.2) */
export type GGGirdi = Omit<GelirGider, 'id' | 'isDemo'>;

export type PgHata = { code?: string; message: string; details?: string | null };
/** Sunucuya ulaşılamadığında dönen mesaj (Sürüm 4.09: süt kayıtları bu durumda telefonda bekletilir) */
export const AG_MESAJI = 'İnternet bağlantısı yok gibi görünüyor. Bağlantıyı kontrol edip tekrar deneyin.';
/** Sürüm 4.49: hayvana özel rasyon için gereken veritabanı dosyası */
export const HAYVAN_RASYON_EK = 'Hayvana özel rasyonun kaydedilmesi için Supabase\'te 20270131000001_hayvan_rasyon.sql dosyası çalıştırılmalı.';
/**
 * Sürüm 4.71: yetki kuralı bir güncelleme/silmeyi engellerse veritabanı hata vermez, yalnız 0 satır etkilenir; kayıt başka
 * telefondan silinmişse de böyle olur. İşlem .select(...) ile yapılır ve sonucu buradan geçirilir: ekran "kaydedildi" demez.
 */
export const KAYIT_DEGISMEDI = 'Kaydedilmedi. Bu işlem için yetkiniz olmayabilir ya da kayıt başka bir telefondan silinmiş olabilir. Sayfayı yenileyip bakın; sürerse işletme sahibiyle görüşün.';
export function satirDenetle<T extends { error: PgHata | null; data: unknown[] | null }>(r: T, beklenen = 1): { error: PgHata | null } {
  return !r.error && (r.data?.length ?? 0) < beklenen ? { error: { code: 'X', message: KAYIT_DEGISMEDI } } : r;
}
/** Aynı anda gelen iki kayıt birbirini bekledi, veritabanı birini bütünüyle geri aldı: hiçbir şey yazılmadı, aynı kayıt yeniden denenebilir (Sürüm 5.3) */
export const kilitlendiMi = (e: PgHata | null) => e?.code === '40P01' || e?.code === '40001';
/** Veritabanı hatasını çiftçinin anlayacağı dile çevirir */
export function hataMesaji(e: PgHata): string {
  const m = e.message ?? '';
  if (e.code === '23505') return /kupe/.test(m + e.details) ? 'Bu küpe numarası zaten kayıtlı. Başka bir numara girin.'
    : /feeds_farm_id_ad/.test(m) ? 'Bu adla bir yem zaten var.' : /vaccine_types_(farm_id_ad|ad_tekil)/.test(m) ? 'Bu adla bir aşı zaten var.' : /stock_ters_tekil/.test(m) ? 'Bu kayıt zaten iptal edilmiş.' : 'Bu kayıt zaten var.';
  if (/koop_ay_kapat|koop_ay_ac/.test(m) || (e.code === 'PGRST202' && /koop/.test(m))) return 'Finans eki (SQL) henüz çalıştırılmamış. Supabase\'te finans SQL dosyasını çalıştırın.';
  if ((e.code === 'PGRST202' || e.code === 'PGRST205') && /gorev|tasks/.test(m)) return GOREV_EK;
  if (e.code === 'PGRST205' && /vaccin/.test(m)) return ASI_EK;
  if (/rasyon_hayvan_kaydet/.test(m)) return HAYVAN_RASYON_EK;
  if (e.code === 'PGRST202' || e.code === 'PGRST204' || /torba_adet|rasyon_kaydet|yem_tuketim_isle/.test(m)) return 'Yem eki (SQL) henüz çalıştırılmamış. Supabase\'te yem SQL dosyasını çalıştırın.';
  if (e.code === 'X') return m;
  if (e.code === '42501' || /permission|row-level/i.test(m)) return 'Bu işlem için yetkiniz yok. İşletme sahibiyle görüşün.';
  if (e.code === 'P0001') return m;
  if (e.code === '23514') {
    if (/^(Anne|Baba) /.test(m)) return m;
    if (/sonraki/.test(m)) return 'Sonraki aşı tarihi, uygulama tarihinden sonra olmalı.';
    if (/tarih/.test(m)) return 'Tarih ileri bir gün olamaz.';
    if (/milk_days_check|toplam/.test(m)) return 'Ayrılan süt toplamı, günün toplam sütünden fazla olamaz.';
    if (/kabul/.test(m)) return 'Kabul edilen miktar teslim edilenden fazla olamaz.';
    return 'Girilen değerlerden biri geçersiz. Kontrol edip tekrar deneyin.';
  }
  if (/fetch|network|Failed/i.test(m) || kilitlendiMi(e)) return AG_MESAJI; // kilitlenmede de süt kaydı telefonda bekletilir, kaybolmaz
  return 'Kaydedilemedi: ' + m;
}

/** Sürüm 4.30: çağrılan veritabanı fonksiyonu yok mu (ilgili SQL dosyası henüz çalıştırılmamış) */
export const fonksiyonYok = (e: PgHata | null) => !!e && (e.code === 'PGRST202' || e.code === '42883');
export const d = (x?: Date) => (x ? isoD(x) : null);
export const bos = (s?: string) => (s && s.trim() ? s.trim() : null);

/** sbVer: null verilirse işlem yalnız bellekteki veriye uygulanır (deneme modu; Sürüm 4.09'da bekleyen kayıtların ekrana yansıtılması) */

export const GOREV_EK = 'Görev eki (SQL) henüz çalıştırılmamış. Supabase\'te görev SQL dosyasını çalıştırın.';
export const AYAR_EK = 'Gelişmiş ayar eki (SQL) henüz çalıştırılmamış. Supabase\'te 20261213000001_gelismis_ayar.sql dosyasını çalıştırın.';
export const ayBasi = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
/** Tarihin ayı kapatılmışsa kullanıcıya gösterilecek mesaj */
export function ayKapaliMi(v: Veri, d: Date): string | null {
  const k = v.kapanislar.find((x) => isoD(x.ay) === isoD(ayBasi(d)));
  return k?.durum === 'kapali' ? `${d.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })} kapatılmış. Önce ayı yeniden açın.` : null;
}

/** Deneme modunda fiyat listesine kayıt ekler (aynı tarihte varsa değiştirir) */
export function fiyatEkleDemo(v: Veri, f: { kod: FiyatKod; fiyat: number; tarih: Date; not?: string }): Veri {
  const L = v.fiyatlar[f.kod].filter((x) => isoD(x.d) !== isoD(f.tarih));
  L.push({ d: f.tarih, p: f.fiyat, not: f.not });
  L.sort((a, b) => a.d.getTime() - b.d.getTime());
  return { ...v, fiyatlar: { ...v.fiyatlar, [f.kod]: L } };
}

/** Son n günün ortalama toplam sütü (bugün hariç, kayıtlı günler) */
export function sutOrtalama(sut: Veri['sut'], ref = today(), n = 7) {
  let t = 0, k = 0;
  for (let i = 1; i <= n; i++) { const g = sut[isoD(addDays(ref, -i))]; if (g) { t += g.total; k++; } }
  return k ? t / k : 0;
}

/** Depolama (fotoğraf) hatalarını anlaşılır mesaja çevirir; asıl metni de sonuna ekler (destek için) */
export function fotoHatasi(m: string) {
  const neden = /bucket not found/i.test(m) ? 'Fotoğraf alanı henüz kurulmamış (hayvan_foto SQL eki çalıştırılmalı).'
    : /row-level|unauthorized|403|permission/i.test(m) ? 'Fotoğraf yükleme izni yok (erişim kuralı).'
    : /mime|type/i.test(m) ? 'Bu dosya türü kabul edilmiyor.'
    : /size|exceed|large/i.test(m) ? 'Fotoğraf çok büyük.'
    : /fetch|network|failed/i.test(m) ? 'İnternet bağlantısı kesildi.'
    : 'Fotoğraf yüklenemedi.';
  return `${neden} [${m}]`;
}

/** Sürüm 4.59: yazma işlemlerinin ortak bağlamı (yaz.ts'teki yazici bunu kurar, konu dosyaları kullanır) */
export interface YaziciBaglam {
  veri: Veri;
  setVeri: (v: Veri | ((eski: Veri) => Veri)) => void;
  /** sessiz: kayıt yazılmadan (çakışmada) yenileniyor; başarısız olursa "kayıt yazıldı" denmez */
  tazele: (sessiz?: boolean) => Promise<void>;
  sb: SupabaseClient | null;
  farm: string;
  /** Supabase işlemini çalıştırır, sonra verileri yeniler */
  calistir: (fn: () => PromiseLike<{ error: PgHata | null }>) => Promise<string | null>;
  hayvanDegistir: (id: string, f: (a: Hayvan) => Hayvan) => void;
  yenidenTuret: (a: Hayvan) => Hayvan;
}
