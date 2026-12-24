/** Uygulamanın alan adı (Sürüm 4.95). Site, Android kabuğu ve yönlendirmelerle aynı kaldığını site/adres.test.ts denetler. */
export const UYGULAMA_ALAN = 'app.agrovia.com.tr';
/** Yönetim sitesi: yalnız platform yöneticisi (Sürüm 5.12'den beri uygulamada panel yoktur) */
export const YONETIM_ADRES = 'https://yonetim.agrovia.com.tr';

/** Agrovia Yönetim ayrı bir sitedir (Sürüm 5.11); aynı kaynaktan ayrı derlenir (vite.yonetim.config.ts). Uygulamada her zaman false. */
declare const __YONETIM_SITESI__: boolean;
export const yonetimSitesi = (): boolean => typeof __YONETIM_SITESI__ !== 'undefined' && __YONETIM_SITESI__;

/** Kullanıcılara verilecek uygulama adresi: yönetim sitesindeyken de çiftlik uygulamasını gösterir */
export const uygulamaAdresi = (): string => (yonetimSitesi() ? 'https://' + UYGULAMA_ALAN : window.location.origin);
