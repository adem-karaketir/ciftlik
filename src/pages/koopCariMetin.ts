/** Cari kayıt formunun başlık ve açıklamaları (KoopFinans ve KoopCariFormu birlikte kullanır) */
import type { CariGirisTur } from '../domain/koopPara';

export const CARI_FORM_BASLIK: Record<CariGirisTur, string> = { odeme: 'Üyeye ödeme', tahsilat: 'Üyeden tahsilat', avans: 'Avans', kesinti: 'Kesinti', acilis: 'Devreden bakiye', duzeltme: 'Düzeltme' };
export const CARI_FORM_ACIKLAMA: Record<CariGirisTur, string> = {
  odeme: 'Kooperatif üyeye ödedi (süt parası, banka havalesi). Üyenin alacağı azalır.',
  tahsilat: 'Üye kooperatife ödedi (yem borcu vb.). Üyenin borcu azalır.',
  avans: 'Süt parasından önce verilen ödeme. Ay sonu ödemesinden düşülür.',
  kesinti: 'Aidat, analiz, nakliye gibi kesintiler. Üyenin alacağından düşülür.',
  acilis: "Agrovia'ya geçmeden önceki dönemden kalan bakiye. Her üyenin tek devreden bakiyesi olur.",
  duzeltme: 'Hatalı bir tutarı düzeltmek için. Nedenini mutlaka yazın.',
};
