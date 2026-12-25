/** Kooperatif panelinin sayfalarla paylaştığı durum ve işlemler (Kooperatif.tsx kabuğu doldurur) */
import { useOutletContext } from 'react-router-dom';
import type { Kooperatif, KoopCalisan, KoopGecmis, KoopItiraz, KoopRol, KoopSut, KoopUye, KoopYem, KoopYemTur, UyeSatiri } from '../domain/kooperatif';
import type { DepoKalem, UyeTank } from '../domain/koopPara';
import type { ParaKaynak } from '../data/koopPara';
import type { KoopSagim, SutToplama, Vardiya } from '../data/koopSagim';
import type { KoopKuyruk } from './koopInternetsiz';
import type { KoopDevir } from '../data/koopAcilis';
import type { AcilisCevap, AcilisVeri } from '../domain/koopAcilis';

/** toplayiciId: undefined → dokunma, null → atamayı kaldır (Sürüm 3.91) */
export type UyeGirdi = { id?: string; no: string; ad: string; telefon?: string; koy?: string; aktif: boolean; toplayiciId?: string | null };
export type YemGirdi = { id?: string; ad: string; urun?: KoopYemTur; birim: KoopYem['birim']; torbaKg?: number; fiyat: number; aktif: boolean };
export type CalisanGirdi = { ad: string; kadi: string; telefon?: string; rol: KoopRol; sifre: string };

export interface Baglam {
  koop: Kooperatif;
  /** Ekranda görünen üyeler ve süt: toplayıcıda (ve yöneticinin önizlemesinde) yalnız atanan üyeler */
  uyeler: KoopUye[]; sut: KoopSut[]; demo: boolean;
  /** gerekce: Agrovia'ya bağlı üyenin kaydı değişiyorsa zorunlu (Sürüm 3.79) */
  sutKaydet: (tarih: string, kg: Map<string, number>, gerekce?: string) => Promise<string | null>;
  /** Kayıt geçmişi ve itirazlar; null: SQL eki (20261231000003) çalıştırılmamış */
  gecmis: KoopGecmis[] | null; itirazlar: KoopItiraz[] | null;
  itirazCevapla: (id: string, cevap: string) => Promise<string | null>;
  uyeKaydet: (u: UyeGirdi) => Promise<string | null>;
  /** Sürüm 4.33: bağlanmamış üyenin davet kodunu yeniler (hata metni veya null) */
  davetYenile: (uyeId: string) => Promise<string | null>;
  topluEkle: (s: UyeSatiri[]) => Promise<{ eklenen: number; hata?: string }>;
  /** ay ('YYYY-MM') → kg fiyatı; fiyatYerel: SQL eki yok, fiyat bu cihazda */
  fiyat: Record<string, number>; fiyatYerel: boolean;
  fiyatKaydet: (ay: string, f: number | null) => Promise<string | null>;
  /** bu tarihten (YYYY-MM-DD) önceki süt de yüklü olsun */
  sutYukle: (bas: string) => Promise<void>;
  /** Sürüm 3.88: üyelerin "ayrı tutulan süt var" bildirimleri (uyeId|tarih) */
  ayriSut: Set<string>;
  /** Sürüm 3.90: yem fiyat listesi; null: SQL eki (36. dosya) çalıştırılmamış */
  yem: KoopYem[] | null;
  yemKaydet: (y: YemGirdi) => Promise<string | null>;
  yemSil: (id: string) => Promise<string | null>;
  // ---- Sürüm 3.91: çalışanlar ve üye ataması ----
  /** Yönetici gibi mi davranılır (süt toplayıcıda ve yöneticinin önizlemesinde false) */
  yonetici: boolean;
  /** 37. dosya çalıştırılmış (veya deneme modu): çalışan ve atama özellikleri açık */
  calisanEki: boolean;
  /** Yöneticinin çalışan listesi; null: yükleniyor veya SQL eki yok */
  calisanlar: KoopCalisan[] | null;
  /** Bütün üyeler (önizlemede de; atama ekranı için) */
  tumUyeler: KoopUye[];
  /** Yöneticinin "toplayıcının ekranını önizle" seçimi */
  onizleme: KoopCalisan | null;
  onizle: (c: KoopCalisan | null) => void;
  calisanAc: (c: CalisanGirdi) => Promise<string | null>;
  calisanGuncelle: (id: string, c: { ad?: string; telefon?: string; rol: KoopRol; aktif: boolean }) => Promise<string | null>;
  calisanSifre: (id: string, sifre: string) => Promise<string | null>;
  calisanSil: (id: string) => Promise<string | null>;
  /** Çalışan listesini yeniden getirir (davet koduyla hesap açan sütçü listeye girsin) */
  calisanYenile: () => void;
  /** Toplayıcının üye listesini ayarlar; dönüş: hata metni veya null */
  uyeAta: (toplayici: string | null, uyeler: string[]) => Promise<string | null>;
  // ---- Sürüm 3.94: depo, yem satışı, üye carisi ve tank doluluğu ----
  /** Para işlemleri (gerçek sitede Supabase, deneme modunda bu tarayıcı); hatada fırlatır, paraHata ile yazılır */
  para: ParaKaynak;
  /** 38. dosya çalıştırılmış mı (null: henüz bilinmiyor) */
  paraEki: boolean | null;
  /** Depo özeti (yalnız yönetici); null: yükleniyor veya SQL eki yok */
  depo: DepoKalem[] | null;
  /** Tank doluluğunu kooperatifle paylaşan üyeler (uyeId → tank); toplayıcıda yalnız atanan üyeler */
  tanklar: Map<string, UyeTank>;
  /** Para kayıtları her değiştiğinde artar: sayfalar kendi listelerini bununla yeniler */
  paraSurum: number;
  /** Bir para işleminden sonra depo özetini ve açık listeleri yeniler */
  paraYenile: () => void;
  // ---- Sürüm 4.02: süt toplama düzeni ve sabah/akşam kaydı ----
  /** Toplama düzeni (seçilmemişse "günde bir") */
  toplama: SutToplama;
  /** 45. dosya çalıştırılmış mı (deneme modunda hep açık) */
  toplamaEki: boolean;
  toplamaAyarla: (t: SutToplama) => Promise<string | null>;
  /** Sabah/akşam kayıtları (son ~70 gün; toplayıcıda yalnız atanan üyeler) */
  sagim: KoopSagim[];
  /** Bir sağımın kayıtlarını yazar; günün toplamı da güncellenir. gerekce: bağlı üyenin kayıtlı sağımı değişiyorsa */
  sagimKaydet: (tarih: string, vardiya: Vardiya, kg: Map<string, number>, gerekce?: string) => Promise<string | null>;
  /** Sürüm 4.02 (simülasyon): "süt yok" işaretleri (anahtar uyeId|tarih|vardiya; 45. dosya) */
  sutYok: Set<string>;
  sutYokIsaretle: (uyeId: string, tarih: string, v: Vardiya | null, varMi: boolean) => Promise<string | null>;
  /** Sürüm 5.21: süt toplayıcının internetsiz sırası; yönetici, önizleme ve örnek modunda null */
  kuyruk: KoopKuyruk | null;
  // ---- Sürüm 4.11: Excel ile açılış ----
  /** Ayın 1'inden açılış gününe kadarki süt (üye başı toplam kg; 47. dosya) */
  devir: KoopDevir[];
  /** 47. dosya çalıştırılmış mı (deneme modunda hep açık) */
  devirEki: boolean;
  /** Excel açılışını tek işlemde yazar */
  acilisYukle: (v: AcilisVeri) => Promise<{ cevap?: AcilisCevap; hata?: string }>;
  /** Devir sütünü düzeltir (kg 0: siler); dönüş: hata metni veya null */
  devirDegistir: (uyeId: string, ay: string, kg: number) => Promise<string | null>;
}
export const useKoop = () => useOutletContext<Baglam>();
