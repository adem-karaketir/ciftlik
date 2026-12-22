/** Agrovia AI – hangi yazılar kimin için: çiftlikte kooperatif yazıları, kooperatif panelinde çiftlik uygulamasının yardımı aranmaz. */
import type { Belge } from './arama.ts';

/** Soran: çiftlik uygulaması veya kooperatif panelinin yöneticisi / süt toplayıcısı ("personel") */
export type Soran = 'ciftlik' | 'yonetici' | 'personel';
/** Yalnız kooperatif yöneticisinin ekranında olan işin yazısı bu konu adını taşır; talimat (talimat.ts) buna göre yönlendirir */
export const KOOP_KONU = 'Kooperatif paneli', KOOP_KONU_YONETICI = 'Kooperatif paneli – yalnız yönetici';

const secilen = new WeakMap<Belge[], { ciftlik: Belge[]; koop: Belge[] }>();
/** Aynı dizi için hep aynı alt diziyi döndürür (arama dizini bir kez kurulsun). Bilgi bankası yazıları panelde kendi adresinde açılır. */
export function belgeSec(B: Belge[], soran: Soran): Belge[] {
  let s = secilen.get(B);
  if (!s) {
    s = {
      ciftlik: B.filter((b) => b.tur !== 'koop'),
      koop: [...B.filter((b) => b.tur === 'koop'), ...B.filter((b) => b.tur === 'bilgi').map((b) => ({ ...b, adres: '/kooperatif' + b.adres }))],
    };
    secilen.set(B, s);
  }
  return soran === 'ciftlik' ? s.ciftlik : s.koop;
}
