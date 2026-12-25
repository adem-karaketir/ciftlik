/**
 * KVKK aydınlatma metni ve kullanım koşulları (Bölüm 39.2, Sürüm 3.11).
 * Metin değiştiğinde sürüm ve tarih artırılır; kayıt olan kişinin hangi sürümü onayladığı hesabına yazılır.
 */
export const AYDINLATMA_SURUM = '1.3';
export const KOSUL_SURUM = '1.0';
export const YASAL_TARIH = '25 Aralık 2026';

/**
 * Veri sorumlusu (platformu işleten kişi veya şirket). Bilgiler işletme sahibinden alınıp buraya yazılır.
 * Boş alan varken metinlerin başında "bilgiler eklenecek" uyarısı görünür.
 */
export const VERI_SORUMLUSU = {
  ad: 'Adem KARAKETİR – Agrovia',  // Ad soyad veya şirket unvanı
  adres: 'Nevşehir',               // Tebligat adresi (açık adres eklenecek)
  eposta: 'destek@agrovia.com.tr',    // KVKK başvuruları için e-posta
};
export const sorumluEksik = () => !VERI_SORUMLUSU.ad || !VERI_SORUMLUSU.adres || !VERI_SORUMLUSU.eposta;
