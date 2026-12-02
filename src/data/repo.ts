/**
 * Veri erişim katmanı. Aşama 1'de örnek verileri döndürür; Aşama 2'de aynı fonksiyonlar Supabase sorgularına bağlanır.
 * Ekranlar veriye yalnızca bu dosya üzerinden erişir.
 */
import { DEMO_FIYAT, DEMO_HAYVANLAR, DEMO_KOOP, DEMO_RASYON, DEMO_SUT, DEMO_TANK, DEMO_YEMLER, KG_L } from './demo';

export const repo = {
  hayvanlar: () => DEMO_HAYVANLAR,
  hayvan: (id: number) => DEMO_HAYVANLAR.find((a) => a.id === id),
  sutGunleri: () => DEMO_SUT,
  fiyatlar: () => DEMO_FIYAT,
  koopHareketleri: () => DEMO_KOOP,
  yemler: () => DEMO_YEMLER,
  rasyonlar: () => DEMO_RASYON,
  tank: () => DEMO_TANK,
  kgL: KG_L,
};
