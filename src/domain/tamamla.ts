/**
 * Sürüm 5.23: e-Devlet listesinden toplu eklenen dişilerin eksik bilgileri (son doğum, gebelik, sağmal/kuru).
 * Listede küpe, doğum tarihi, cinsiyet ve ırk vardır; bunlar yoktur. Erkek, buzağı ve tohumlama yaşına gelmemiş dişi sorulmaz.
 */
import { addDays, diffDays, today } from '../lib/format';
import { UREME_AYAR } from './hayvan';
import { SAGIM_GUN } from './laktasyon';
import type { Hayvan, UremeOlay } from './types';

export const LISTE_NOTU = 'e-Devlet listesinden eklendi';
/** Doğum yapabileceği en küçük yaş (gün); Hayvan ekle formuyla aynı */
export const ENAZ_DOGUM_YASI = 600;
const DUVE_YASI = 730, ENAZ_TOHUM_YASI = 330, AY = 30.4;

export interface TamamlaGirdi {
  isim?: string; sonDogum?: Date; dogurmadi?: boolean;
  gebelik?: 'gebe' | 'tohum' | 'bos';
  /** karnındaki kaç aylık (yaklaşık) */ ay?: number;
  /** tohumlama tarihi (biliniyorsa aya üstün gelir) */ tohum?: Date;
  lakt?: 'Sağmal' | 'Kuru';
}

/** Üreme çağındaki dişi mi (yaş sınırı Ayarlar › Üreme süreleri'nden) */
export const tamamlaSorulur = (a: Hayvan, T = today()) => a.yasam === 'Aktif' && a.cins === 'D' && diffDays(a.dob, T) >= UREME_AYAR.tohumYasAy * 30.44;

/** Listeden eklenmiş, üreme çağında ve hakkında henüz hiçbir üreme/sağım bilgisi girilmemiş dişiler (yaşlıdan gence) */
export const eksikHayvanlar = (H: Hayvan[], T = today()) => H
  .filter((a) => !a.isDemo && a.notlar?.startsWith(LISTE_NOTU) && !a.olaylar?.length && !a.lakt && tamamlaSorulur(a, T))
  .sort((x, z) => x.dob.getTime() - z.dob.getTime() || x.kupe.localeCompare(z.kupe, 'tr'));

/** Sürüdeki en küçük yavrusunun doğum tarihi: bilinen son doğum */
export function yavruDogumu(a: Hayvan, H: Hayvan[]): Date | undefined {
  const L = H.filter((h) => h.anne === a.id && diffDays(a.dob, h.dob) >= ENAZ_DOGUM_YASI).map((h) => h.dob.getTime());
  return L.length ? new Date(Math.max(...L)) : undefined;
}
/** İki yaşından küçük ve yavrusu olmayan dişiye doğum sorulmaz */
export const duveSayilir = (a: Hayvan, H: Hayvan[], T = today()) => diffDays(a.dob, T) < DUVE_YASI && !H.some((h) => h.anne === a.id);

/** Tohumlama günü: yazıldıysa o tarih, yalnız ay seçildiyse yaklaşık */
export const tohumGunu = (g: TamamlaGirdi, T = today()): Date | undefined =>
  g.gebelik === 'gebe' || g.gebelik === 'tohum' ? g.tohum ?? (g.gebelik === 'gebe' && g.ay ? addDays(T, -Math.round(g.ay * AY)) : undefined) : undefined;

export function dogumHatasi(a: Hayvan, g: TamamlaGirdi, T = today()): string {
  if (!g.sonDogum) return '';
  if (g.sonDogum > T) return 'İleri bir tarih yazılamaz.';
  return diffDays(a.dob, g.sonDogum) < ENAZ_DOGUM_YASI ? 'Bu tarihte hayvan doğum yapacak yaşta değildi. Tarihi kontrol edin.' : '';
}
export function gebelikHatasi(a: Hayvan, g: TamamlaGirdi, T = today()): string {
  const t = tohumGunu(g, T);
  if (!t) return '';
  if (t > T) return 'İleri bir tarih yazılamaz.';
  if (diffDays(t, T) > 300) return 'Tohumlamadan bu yana 300 günden çok geçmiş. Tarihi kontrol edin.';
  if (g.sonDogum && diffDays(g.sonDogum, t) < 20) return 'Bu tohumlama son doğumdan önce görünüyor. Doğum tarihini ya da ayı kontrol edin.';
  return diffDays(a.dob, t) < ENAZ_TOHUM_YASI ? 'Hayvan o sırada tohumlanacak yaşta değildi. Kontrol edin.' : '';
}
/** Seçim yarım kaldıysa (Gebe dendi, ay seçilmedi) */
export const yarimHatasi = (g: TamamlaGirdi, T = today()) =>
  g.gebelik === 'gebe' && !tohumGunu(g, T) ? 'Kaç aylık olduğunu seçin. Tam bilmiyorsanız yaklaşık seçebilirsiniz.'
    : g.gebelik === 'tohum' && !g.tohum ? 'Tohumlama tarihini yazın. Tam bilmiyorsanız yaklaşık yazabilirsiniz.' : '';

/** Sağmal/kuru önerisi: doğumuna az kalan gebe kuruda; yoksa son doğuma bakılır */
export function laktOnerisi(g: TamamlaGirdi, T = today()): { lakt: 'Sağmal' | 'Kuru'; neden: string } | null {
  const t = g.gebelik === 'gebe' ? tohumGunu(g, T) : undefined, kalan = t ? UREME_AYAR.gebelik - diffDays(t, T) : undefined;
  if (kalan !== undefined && kalan <= UREME_AYAR.kuruOnce) return { lakt: 'Kuru', neden: `Doğumuna ${Math.max(0, kalan)} gün kalmış, kuruda olmalı.` };
  if (!g.sonDogum) return null;
  const gun = diffDays(g.sonDogum, T);
  return gun <= SAGIM_GUN ? { lakt: 'Sağmal', neden: `${gun} gün önce doğurmuş, sağılıyor olmalı.` } : { lakt: 'Kuru', neden: `${gun} gün önce doğurmuş, kuruda olmalı.` };
}

/** Kaydedilecek üreme olayları */
export function tamamlaOlaylari(g: TamamlaGirdi, T = today()): Omit<UremeOlay, 'id'>[] {
  const L: Omit<UremeOlay, 'id'>[] = [], not = 'Toplu kayıttan sonra girildi', t = tohumGunu(g, T);
  if (g.sonDogum) L.push({ olay: 'dogum', tarih: g.sonDogum, notlar: not });
  if (t) L.push({ olay: 'tohumlama', tarih: t, notlar: g.tohum ? not : `${not}; tarih yaklaşık (${g.ay} aylık gebe dendi)` });
  if (t && g.gebelik === 'gebe') L.push({ olay: 'gebelik_kontrol', tarih: T, sonuc: 'gebe', notlar: not });
  if (g.gebelik === 'bos') L.push({ olay: 'gebelik_kontrol', tarih: T, sonuc: 'gebe_degil', notlar: `${not}; boş olduğu bildirildi` });
  return L;
}
