/**
 * Fiyat kutularındaki ürün görselleri (Sürüm 4.08). Görsel, fiyat kaleminin koduna veya kooperatifin
 * yazdığı ürün adındaki anahtar kelimeye göre seçilir; eşleşme yoksa genel yem görseli kullanılır.
 * Fotoğraflar public/foto/urun altındadır (kaynaklar: public/foto/KAYNAKLAR.md).
 */
export type UrunGorsel = 'sut' | 'sutyem' | 'besiyem' | 'buzyem' | 'dana' | 'arpa' | 'yonca' | 'saman' | 'silaj' | 'misir' | 'kepek' | 'yem';

/** Ana sayfadaki fiyat kutusu görünümü (kişisel tercih) */
export type FiyatKutuGorunum = 'sade' | 'ikon' | 'yuvarlak' | 'arkaplan' | 'yandan';
export const FIYAT_KUTU_GORUNUMLER: readonly FiyatKutuGorunum[] = ['sade', 'ikon', 'yuvarlak', 'arkaplan', 'yandan'];
export const FIYAT_KUTU_VARSAYILAN: FiyatKutuGorunum = 'yuvarlak';
export const FIYAT_KUTU_AD: Record<FiyatKutuGorunum, [string, string]> = {
  sade: ['Sade', 'Yalnız rakamlar'],
  ikon: ['Simge', 'Köşede küçük simge'],
  yuvarlak: ['Küçük fotoğraf', 'Köşede yuvarlak fotoğraf'],
  arkaplan: ['Arka plan', 'Fotoğraf kutunun tamamında, soluk'],
  yandan: ['Yandan fotoğraf', 'Fotoğraf sağdan belirir'],
};

const KOD: Record<string, UrunGorsel> = { sut: 'sut', sutyem: 'sutyem', besiyem: 'besiyem', buzyem: 'buzyem', dana: 'dana' };

/** Türkçe harfleri sadeleştirip küçük harfe çevirir */
const sade = (s: string) => s.toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c');

const KELIME: [RegExp, UrunGorsel][] = [
  [/buzag|kuzu|baslangic|starter/, 'buzyem'],
  [/besi|karkas|kesim/, 'besiyem'],
  [/sut ?yem|sut ?inek|laktasyon|sagmal/, 'sutyem'],
  [/yonca|kuru ot|cayir|fig|balya/, 'yonca'],
  [/saman/, 'saman'],
  [/silaj/, 'silaj'],
  [/misir/, 'misir'],
  [/arpa|bugday|yulaf|cavdar|tritikale/, 'arpa'],
  [/kepek|kuspe|pamuk|ayciceg|soya|pulp|posa|melas/, 'kepek'],
  [/^sut$|^sut\b/, 'sut'],
  [/dana|tosun|et\b/, 'dana'],
];

/** Fiyat kalemi kodu (sut, sutyem…) veya serbest ürün adı için görsel anahtarı */
export function urunGorsel(kodVeyaAd: string): UrunGorsel {
  if (KOD[kodVeyaAd]) return KOD[kodVeyaAd];
  const s = sade(kodVeyaAd);
  for (const [r, g] of KELIME) if (r.test(s)) return g;
  return 'yem';
}

export const urunGorselYolu = (g: UrunGorsel) => `/foto/urun/${g}.webp`;
