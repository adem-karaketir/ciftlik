/** Cari kaydını gönderir; cevabı gelmemiş önceki bir kayıt varsa kullanıcıya sorar (Sürüm 4.93). null: kullanıcı yeni kayıt istemedi */
import type { ParaKaynak } from '../data/koopPara';
import { OncekiKayit } from '../data/tekSefer';
import { fmtDs } from '../lib/format';
import { onayla } from './Onay';

const saat = (z: number) => !z ? 'zamanı bilinmiyor' : `${fmtDs(new Date(z))} ${new Date(z).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`;
export async function cariGonder(para: ParaKaynak, ...g: Parameters<ParaKaynak['cariEkle']>): Promise<number | null> {
  try { return await para.cariEkle(...g); } catch (e) {
    if (!(e instanceof OncekiKayit)) throw e;
    const y = e.yazilmis.map((i) => `${i.tanim} (${saat(i.zaman)})`).join(', '), b = e.bilinmeyen.map((i) => `${i.tanim} (${saat(i.zaman)})`).join(', ');
    const metin = [y && `Cevabı gelmeyen ya da başka sekmeden girilen önceki kaydınız sunucuya YAZILMIŞ: ${y}.`,
      b && `Önceki kaydınızın yazılıp yazılmadığı bilinmiyor: ${b}. Karar vermeden önce üyenin hesabına bakın.`,
      'Şimdiki kayıt bundan ayrı, yeni bir kayıt mı?'].filter(Boolean).join(' ');
    // Vazgeçmek (pencereyi kapatmak dahil) izin değildir; onay yalnız hemen ardından gelen tek gönderim içindir (Sürüm 5.3)
    if (!await onayla(metin, 'Evet, yeni kayıt', true)) { e.vazgec(); return null; }
    e.onayla();
    return cariGonder(para, ...g);
  }
}
/** Kullanıcı vazgeçince gösterilir */
export const YAZILMADI = 'Yeni kayıt yazılmadı. Üyenin hesabı yenilendi, oradan bakabilirsiniz.';
