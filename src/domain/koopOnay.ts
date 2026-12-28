/** Kooperatif hesabının onayı ve kullanım süresi (Sürüm 5.31; 90. ve 91. veritabanı dosyaları). Kuralı veritabanı uygular, burası yalnız gösterir. */
import { diffDays } from '../lib/format';

export type KoopOnay = 'yok' | 'bekliyor' | 'reddedildi' | 'onayli';
export type KoopSureDurum = 'beta' | 'baslamadi' | 'deneme' | 'aktif' | 'gecikmede' | 'sona_erdi';
export interface KoopSure { durum: KoopSureDurum; bitis?: Date }
export interface KoopOnayBilgi { onay: KoopOnay; ana: boolean; vergiNo?: string; yetkiliAd?: string; telefon?: string; cevap?: string }

export const KOOP_DENEME_GUN = 60;
export const KOOP_SURE_AD: Record<KoopSureDurum, string> = { beta: 'Beta: ücretsiz', baslamadi: 'Deneme ilk süt alımında başlar', deneme: 'Ücretsiz deneme', aktif: 'Aktif', gecikmede: 'Ödeme bekleniyor', sona_erdi: 'Süresi doldu (salt okunur)' };

/** Vergi kimlik numarası: 10 hane, son hanesi denetim. Veritabanındaki _vergi_no_gecerli ile aynı kural. */
export function vergiNoGecerli(s: string): boolean {
  if (!/^\d{10}$/.test(s) || /^0+$/.test(s)) return false;
  let t = 0;
  for (let i = 1; i <= 9; i++) {
    const a = (Number(s[i - 1]) + 10 - i) % 10, b = (a * 2 ** (10 - i)) % 9;
    t += a !== 0 && b === 0 ? 9 : b;
  }
  return (10 - (t % 10)) % 10 === Number(s[9]);
}
/** Yazarken gösterilecek hata; doğruysa undefined */
export function vergiNoHatasi(girdi: string): string | undefined {
  const s = girdi.replace(/\s/g, '');
  if (/^\d{11}$/.test(s)) return 'Bu 11 haneli, T.C. kimlik numarasına benziyor. Kooperatifin 10 haneli vergi numarasını yazın.';
  if (!/^\d{10}$/.test(s)) return 'Vergi numarası 10 rakamdır. Vergi levhasında yazar.';
  return vergiNoGecerli(s) ? undefined : 'Numara hatalı görünüyor. Vergi levhasından bakıp yeniden yazın.';
}

/** Yöneticiye gösterilecek süre uyarısı (beta, başlamamış ve süresi uzak olanlarda yok) */
export function koopSureUyarisi(s: KoopSure | undefined, simdi = new Date()): { ton: 'info' | 'warn' | 'danger'; baslik: string; metin: string } | null {
  if (!s) return null;
  if (s.durum === 'sona_erdi') return { ton: 'danger', baslik: 'Kooperatifinizin süresi doldu', metin: 'Panel salt okunur. Kayıtlarınız silinmez; görebilir ve Excel\'e aktarabilirsiniz. Devam etmek için bize yazın.' };
  if (s.durum === 'gecikmede') return { ton: 'warn', baslik: 'Kullanım süreniz doldu', metin: 'Ödeme yapılmazsa panel birkaç gün içinde salt okunur olur. Kayıtlarınız silinmez.' };
  if (s.durum !== 'deneme' || !s.bitis) return null;
  const g = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()), k = diffDays(g(simdi), g(s.bitis));
  if (k > 14) return null;
  return { ton: k <= 3 ? 'warn' : 'info', baslik: k <= 0 ? 'Ücretsiz denemeniz bugün bitiyor' : `Ücretsiz denemenizin bitmesine ${k} gün kaldı`, metin: 'Kayıtlarınız silinmez. Devam etmek için bize yazın.' };
}
