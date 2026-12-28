/**
 * Tanıtım sitesi ayarları (Bölüm 42).
 * UYGULAMA: "Ücretsiz dene" ve "Giriş yap" düğmelerinin gittiği uygulama adresi.
 *   8 Aralık 2026'dan beri uygulama app.agrovia.com.tr'de (Sürüm 3.65); site www.agrovia.com.tr'de.
 *   site/vercel.json'daki yönlendirmeler de aynı adrese gider; test bunu denetler.
 */
export const SITE = 'https://www.agrovia.com.tr';
export const UYGULAMA = 'https://app.agrovia.com.tr';
/** Metinlerde görünen kısa hâli (Sürüm 4.95): adres metne elle yazılmaz */
export const UYGULAMA_AD = UYGULAMA.replace('https://', '');

/** Hesap açma düğmeleri önce uygulamanın karşılama sayfasına gider (işletme sahibinin isteği, 24 Aralık 2026) */
export const kayitBag = (kaynak: string) => `${UYGULAMA}/hosgeldiniz?kaynak=${encodeURIComponent(kaynak)}`;
/** Sürüm 5.31: kooperatif kendi hesabını açar */
export const koopKayitBag = () => `${UYGULAMA}/kayit?tur=kooperatif`;
export const girisBag = () => `${UYGULAMA}/giris`;
/** Sürüm 4.44: hesap açmadan örnek verilerle açılan uygulama (çiftlik veya kooperatif paneli) */
export const ornekBag = (koop = false) => `${UYGULAMA}/ornek${koop ? '/kooperatif' : ''}`;

/** Üst menü */
export const MENU: { yol: string; ad: string }[] = [
  { yol: '/ozellikler', ad: 'Özellikler' },
  { yol: '/kooperatifler', ad: 'Kooperatifler' },
  { yol: '/paketler', ad: 'Paketler' },
  { yol: '/rehber', ad: 'Rehber' },
  { yol: '/sss', ad: 'Sık sorulanlar' },
  { yol: '/iletisim', ad: 'İletişim' },
];

/**
 * Sürüm 4.19: WhatsApp destek hattı. Numara Yönetim › Ayarlar'dan girilir; site.js bunu
 * Supabase'teki herkese açık destek_bilgisi() işlevinden okur. Buradaki anahtar YAYINLANABİLİR
 * anahtardır (uygulamanın tarayıcıda kullandığıyla aynı türden); gizli anahtar asla konmaz.
 */
export const DESTEK_API = 'https://irwjnsymjdtzafzoksfa.supabase.co/rest/v1/rpc/destek_bilgisi';
export const DESTEK_ANAHTAR = 'sb_publishable_QsMewF0gIH8VlBH1YBvCcw_9DmFOol8';
