/**
 * Abonelik ve paketler (Bölüm 2.3; Sürüm 3.59).
 *  - Her yeni işletme 60 gün ücretsiz deneme ile başlar (tüm özellikler açık).
 *  - Paketler hayvan sayısına göredir; sınır sunucuda (veritabanında) denetlenir, burada yalnız gösterilir.
 *  - Ödenmiş dönem bitince 7 gün ek süre (gecikmede) verilir; sonra 20 hayvana kadar olan işletme Ücretsiz pakette sürer (Sürüm 5.31),
 *    daha büyüğü salt okunur olur. Veriler asla silinmez.
 *  - Kurucu işletme süresiz ücretsizdir.
 */
import { diffDays } from '../lib/format';

/** Etkin durum (sunucunun hesapladığı) */
/** beta: Sürüm 4.42 – beta dönemi açıkken deneme paketindeki işletmeler (ücretsiz, süre ve sınır yok) */
export type AbonelikDurum = 'beta' | 'deneme' | 'aktif' | 'ucretsiz' | 'gecikmede' | 'sona_erdi';
export type Donem = 'aylik' | 'yillik';

export interface Abonelik {
  planKod: string; planAd: string; durum: AbonelikDurum; yazma: boolean;
  /** kayıttaki durum: deneme | aktif | iptal */
  kayitDurum?: string;
  baslangic?: Date; bitis?: Date; donem?: Donem;
  hayvanLimit?: number; kullaniciLimit?: number;
  /** aktif, örnek olmayan hayvan sayısı ve aktif kullanıcı sayısı */
  hayvan: number; kullanici: number;
  platformYonetici: boolean;
  /** beta dönemi açık mı (60. dosya; yoksa undefined) */
  beta?: boolean;
}
export interface Paket { kod: string; ad: string; hayvanLimit?: number; kullaniciLimit?: number; aylik?: number; yillik?: number; aciklama?: string; satista: boolean; sira: number }

/** Satıştaki paketler (veritabanındaki ilk kayıtlarla aynı; fiyatlar KDV dahil, 28 Aralık 2026 kararı; site/src/fiyat.ts ile aynı). Deneme modu ve tanıtım sitesi kullanır. */
export const PAKETLER_BASLANGIC: Paket[] = [
  { kod: 'ucretsiz', ad: 'Ücretsiz', hayvanLimit: 20, kullaniciLimit: 2, aylik: 0, yillik: 0, aciklama: '20 hayvana kadar, 2 kullanıcı, tüm özellikler; süresiz', satista: true, sira: 1 },
  { kod: 'kucuk', ad: 'Küçük', hayvanLimit: 50, kullaniciLimit: 3, aylik: 149, yillik: 1490, aciklama: '50 hayvana kadar, 3 kullanıcı, tüm özellikler', satista: true, sira: 2 },
  { kod: 'orta', ad: 'Orta', hayvanLimit: 150, kullaniciLimit: 5, aylik: 399, yillik: 3990, aciklama: '150 hayvana kadar, 5 kullanıcı, tüm özellikler', satista: true, sira: 3 },
  { kod: 'buyuk', ad: 'Büyük', hayvanLimit: 300, kullaniciLimit: 10, aylik: 699, yillik: 6990, aciklama: '300 hayvana kadar, 10 kullanıcı, tüm özellikler, öncelikli destek', satista: true, sira: 4 },
  { kod: 'kurumsal', ad: 'Kurumsal', aciklama: '300\'den fazla hayvan; teklif ile', satista: true, sira: 5 },
];

/** Bu sayıya kadar aktif hayvanı olan işletme süresiz ücretsizdir (işletme sahibinin kararı, 28 Aralık 2026; veritabanında plans.ucretsiz) */
export const UCRETSIZ_HAYVAN = 20;
const ucretsizeUygun = (hayvan: number) => hayvan <= UCRETSIZ_HAYVAN;
export const DENEME_GUN = 60;
export const EK_SURE_GUN = 7;
export const DURUM_AD: Record<AbonelikDurum, string> = { beta: 'Beta – ücretsiz', deneme: 'Deneme', aktif: 'Aktif', ucretsiz: 'Süresiz ücretsiz', gecikmede: 'Ödeme bekleniyor', sona_erdi: 'Süresi doldu (salt okunur)' };
export const DONEM_AD: Record<Donem, string> = { aylik: 'Aylık', yillik: 'Yıllık' };
export const KAYIT_DURUM_AD: Record<string, string> = { deneme: 'Deneme', aktif: 'Aktif', iptal: 'İptal edildi' };

/** Sunucudan gelen abonelik_bilgisi çıktısını çevirir */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function abonelikCevir(j: any): Abonelik | undefined {
  if (!j || typeof j !== 'object' || !j.durum) return undefined;
  const sayi = (x: unknown) => (x == null ? undefined : Number(x));
  const tarih = (x: unknown) => (x ? new Date(String(x)) : undefined);
  const durum: AbonelikDurum = ['beta', 'deneme', 'aktif', 'ucretsiz', 'gecikmede', 'sona_erdi'].includes(j.durum) ? j.durum : 'aktif';
  return {
    planKod: String(j.plan_kod ?? 'deneme'), planAd: String(j.plan_ad ?? 'Deneme'), durum, yazma: j.yazma !== false, kayitDurum: j.kayit_durum ?? undefined,
    baslangic: tarih(j.baslangic), bitis: tarih(j.bitis), donem: j.donem === 'aylik' || j.donem === 'yillik' ? j.donem : undefined,
    hayvanLimit: sayi(j.hayvan_limit), kullaniciLimit: sayi(j.kullanici_limit), hayvan: Number(j.hayvan ?? 0), kullanici: Number(j.kullanici ?? 0),
    platformYonetici: j.platform_yonetici === true, beta: typeof j.beta === 'boolean' ? j.beta : undefined,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const paketCevir = (p: any): Paket => ({ kod: p.kod, ad: p.ad, hayvanLimit: p.hayvan_limit ?? undefined, kullaniciLimit: p.kullanici_limit ?? undefined,
  aylik: p.aylik_fiyat == null ? undefined : Number(p.aylik_fiyat), yillik: p.yillik_fiyat == null ? undefined : Number(p.yillik_fiyat),
  aciklama: p.aciklama ?? undefined, satista: !!p.satista, sira: Number(p.sira ?? 0) });

/** Bitişe kalan gün (bitiş yoksa undefined; geçtiyse negatif). Gün içinde bitiyorsa 0. */
export function kalanGun(a: Abonelik, simdi = new Date()): number | undefined {
  if (!a.bitis) return undefined;
  return diffDays(gunBasi(simdi), gunBasi(a.bitis));
}
const gunBasi = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** Salt okunur olmaya kalan gün (gecikmede iken) */
export function saltOkunurKalan(a: Abonelik, simdi = new Date()): number | undefined {
  if (a.durum !== 'gecikmede' || !a.bitis) return undefined;
  return Math.max(0, EK_SURE_GUN + diffDays(gunBasi(simdi), gunBasi(a.bitis)));
}

export interface Uyari { ton: 'info' | 'warn' | 'danger'; baslik: string; metin: string }

/**
 * Üst şeritte gösterilecek uyarı. Salt okunur durum herkese gösterilir (neden kayıt yapamadığını bilsin);
 * deneme sonu, ödeme ve sınır hatırlatmaları yalnız sahibe.
 */
export function abonelikUyarisi(a: Abonelik | undefined, sahip: boolean, simdi = new Date()): Uyari | null {
  if (!a || a.planKod === 'kurucu' || a.durum === 'beta') return null;
  if (a.durum === 'sona_erdi') return { ton: 'danger', baslik: a.kayitDurum === 'deneme' ? 'Deneme süreniz doldu' : 'Abonelik süreniz doldu',
    metin: sahip ? 'Hesabınız salt okunur: kayıtlarınızı görebilir ve Excel\'e aktarabilirsiniz, yeni kayıt yapılamaz. Devam etmek için bir paket seçin.' : 'Hesap salt okunur; yeni kayıt yapılamaz. İşletme sahibine haber verin.' };
  if (!sahip) return null;
  if (a.durum === 'gecikmede') {
    const k = saltOkunurKalan(a, simdi) ?? 0;
    return { ton: 'warn', baslik: 'Abonelik süreniz doldu', metin: ucretsizeUygun(a.hayvan) ? `Ödeme yapılmazsa ${UCRETSIZ_HAYVAN} hayvana kadar Ücretsiz pakete geçersiniz. Verileriniz silinmez.` : `Ödeme yapılmazsa ${k === 0 ? 'bugün' : k + ' gün sonra'} hesap salt okunur olur. Verileriniz silinmez.` };
  }
  const k = kalanGun(a, simdi);
  if (a.durum === 'deneme' && k != null && k <= 14) return { ton: k <= 3 ? 'warn' : 'info', baslik: k === 0 ? 'Deneme süreniz bugün bitiyor' : `Deneme sürenizin bitmesine ${k} gün kaldı`, metin: ucretsizeUygun(a.hayvan) ? `Kayıtlarınız silinmez. ${UCRETSIZ_HAYVAN} hayvana kadar ücretsiz devam edersiniz.` : 'Kayıtlarınız silinmez. Devam etmek için bir paket seçin.' };
  if (a.durum === 'aktif' && a.kayitDurum === 'iptal' && k != null && k <= 14) return { ton: 'info', baslik: `Aboneliğiniz ${k === 0 ? 'bugün' : k + ' gün sonra'} sona erecek`, metin: ucretsizeUygun(a.hayvan) ? `Yenilemezseniz ${UCRETSIZ_HAYVAN} hayvana kadar Ücretsiz pakete geçersiniz.` : 'Yenilemezseniz hesap salt okunur olur; verileriniz silinmez.' };
  if (a.hayvanLimit != null && a.hayvan >= a.hayvanLimit) return { ton: 'warn', baslik: 'Paketinizin hayvan sınırı doldu', metin: `${a.hayvan} / ${a.hayvanLimit} hayvan. Yeni hayvan eklemek için bir üst pakete geçin.` };
  if (a.hayvanLimit != null && a.hayvan >= Math.ceil(a.hayvanLimit * 0.9)) return { ton: 'info', baslik: 'Hayvan sınırına yaklaştınız', metin: `${a.hayvan} / ${a.hayvanLimit} hayvan.` };
  return null;
}

/** Hayvan sayısına uygun en küçük satıştaki paket */
export function onerilenPaket(paketler: Paket[], hayvan: number): Paket | undefined {
  const S = paketler.filter((p) => p.satista).sort((x, y) => x.sira - y.sira);
  return S.find((p) => p.hayvanLimit == null || p.hayvanLimit >= hayvan) ?? S[S.length - 1];
}

/** Platform yöneticisi için: verilen başlangıçtan dönem kadar sonrası (ay sonu taşmasını düzeltir) */
export function donemSonu(bas: Date, donem: Donem, adet = 1): Date {
  const d = new Date(bas);
  const gun = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + (donem === 'yillik' ? 12 : 1) * adet);
  const ayGun = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(gun, ayGun));
  return d;
}

/** Uzatma başlangıcı: süre bitmediyse bitişten, bittiyse bugünden */
export const uzatmaBaslangic = (bitis: Date | undefined, simdi = new Date()) => (bitis && bitis > simdi ? bitis : simdi);

/** Platform listesi: 14 gün içinde bitecek (deneme veya ücretli) ya da ek süredeki işletme */
export const bitiyorMu = (x: { durum: AbonelikDurum; planKod?: string; bitis?: Date }, simdi = new Date()) =>
  x.durum === 'gecikmede' || (x.durum !== 'sona_erdi' && x.durum !== 'beta' && x.planKod !== 'kurucu' && !!x.bitis && x.bitis.getTime() - simdi.getTime() < 14 * 86400000);
