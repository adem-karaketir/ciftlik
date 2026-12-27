/**
 * Tanıtım sitesindeki paketler ve fiyatlar (KDV dahil, TL). İşletme sahibinin kararı, 27 Aralık 2026.
 * Uygulamadaki paket sınırları (src/domain/abonelik.ts ve plans tablosu) aynı sayılara getirilmeden bu sayfa yayınlanmaz.
 */
export interface SitePaket { kod: string; ad: string; hayvan: string; /** en çok hayvan */ limit: number; kullanici: number; aylik: number; yillik: number; /** aylık Agrovia AI soru hakkı */ soru: number; lansman?: string; oncelikli?: boolean }

export const PAKETLER: SitePaket[] = [
  { kod: 'ucretsiz', ad: 'Ücretsiz', hayvan: '20 hayvana kadar', limit: 20, kullanici: 2, aylik: 0, yillik: 0, soru: 20 },
  { kod: 'kucuk', ad: 'Küçük', hayvan: '21-50 hayvan', limit: 50, kullanici: 3, aylik: 149, yillik: 1490, soru: 100, lansman: 'Lansmana özel, ilk 100 çiftliğe' },
  { kod: 'orta', ad: 'Orta', hayvan: '51-150 hayvan', limit: 150, kullanici: 5, aylik: 399, yillik: 3990, soru: 300 },
  { kod: 'buyuk', ad: 'Büyük', hayvan: '151-300 hayvan', limit: 300, kullanici: 10, aylik: 699, yillik: 6990, soru: 600, oncelikli: true },
];

export const KOOP_PAKETLER = [
  { ad: 'Günde 3.000 litreye kadar', aylik: 1250, yillik: 12500, soru: 300 },
  { ad: 'Günde 10.000 litreye kadar', aylik: 2490, yillik: 24900, soru: 1000 },
];
export const KOOP_DENEME_GUN = 60;
/** Genel bilgi soruları; ilaç, teşhis ve çiftliğin kendi kaydını soran örnek konmaz */
export const AI_SORULAR = ['Ahır temizliğini nasıl yapmalıyım?', 'Yem değiştirirken nelere dikkat etmeliyim?', 'Sağım sonrası sütü nasıl saklamalıyım?'];
