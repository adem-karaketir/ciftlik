/**
 * Tanıtım sitesi ayarları (Bölüm 42).
 * UYGULAMA: "Ücretsiz dene" ve "Giriş yap" düğmelerinin gittiği uygulama adresi.
 *   Alan adları ayrılana kadar eski adres; ayrıldıktan sonra https://app.agrovia.com.tr yapılır
 *   (site/vercel.json'daki yönlendirmeler de aynı adrese gider; test bunu denetler).
 */
export const SITE = 'https://www.agrovia.com.tr';
export const UYGULAMA = 'https://ciftlik-eta.vercel.app';

export const kayitBag = (kaynak: string) => `${UYGULAMA}/kayit?kaynak=${encodeURIComponent(kaynak)}`;
export const girisBag = () => `${UYGULAMA}/giris`;

/** Üst menü */
export const MENU: { yol: string; ad: string }[] = [
  { yol: '/ozellikler', ad: 'Özellikler' },
  { yol: '/paketler', ad: 'Paketler' },
  { yol: '/rehber', ad: 'Rehber' },
  { yol: '/sss', ad: 'Sık sorulanlar' },
  { yol: '/iletisim', ad: 'İletişim' },
];
