/**
 * Merkezi hesap özeti (platform dönüşümü, 1. aşama): kişinin bütün üyelikleri, ürünleri ve açılışta nereye gideceği.
 * Kaynağı 83. dosyadaki hesabim() işlevidir. HENÜZ EKRANLARA BAĞLI DEĞİLDİR (docs/ortak/platform_1_asama.md).
 * Buradaki hiçbir karar yetki vermez; yalnız yönlendirir. Yetkiyi her zaman veritabanı denetler.
 */
export type HesapUrun = 'farm' | 'coop' | 'milk';
export type IsletmeTuru = 'ciftlik' | 'kooperatif';
export interface AcikUyelik { tur: IsletmeTuru; id: string; ad: string; rol: string; ana: boolean; calisanId?: string; urunler: HesapUrun[] }
export interface HesapOzeti { yonetilen: boolean; sifreTamam: boolean; acik: AcikUyelik[]; /** yalnız adı bilinen, kapatılmış kooperatif üyeliği */ kapaliKoop?: string }

const ROLLER: Record<IsletmeTuru, readonly string[]> = { ciftlik: ['sahip', 'yonetici', 'personel'], kooperatif: ['yonetici', 'personel'] };
const URUNLER: readonly string[] = ['farm', 'coop', 'milk'] satisfies HesapUrun[];
/** Çiftlik ve kooperatif aynı numarayı taşıyabilir: işletme her yerde tür + numara ile anılır */
export const isletmeAnahtari = (u: Pick<AcikUyelik, 'tur' | 'id'>): string => `${u.tur}:${u.id}`;

const nesne = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const yazi = (x: unknown): x is string => typeof x === 'string' && x !== '';

/**
 * Sunucu cevabını sıkı biçimde okur. null: cevap tanınmıyor (eski veya bozuk) → çağıran bugünkü yola döner, "üyelik yok" SAYMAZ.
 * Tanınmayan işletme türü veya rol (ör. ileride klinik) yalnız o satır atlanarak geçilir; ürün uydurulmaz.
 */
export function hesapCevir(ham: unknown): HesapOzeti | null {
  if (!nesne(ham) || ham.surum !== 1 || !Array.isArray(ham.uyelikler) || typeof ham.yonetilen !== 'boolean' || typeof ham.sifre_tamam !== 'boolean') return null;
  const acik = new Map<string, AcikUyelik>();
  let kapaliKoop: string | undefined;
  for (const u of ham.uyelikler as unknown[]) {
    if (!nesne(u) || !yazi(u.tur)) return null;
    if (u.tur !== 'ciftlik' && u.tur !== 'kooperatif') continue;
    if (u.durum === 'kapali') { if (u.tur === 'kooperatif' && yazi(u.ad)) kapaliKoop ??= u.ad; continue; }
    if (u.durum !== 'acik') continue;
    if (!yazi(u.id) || !yazi(u.ad) || !yazi(u.rol) || !Array.isArray(u.urunler)) return null;
    if (!ROLLER[u.tur].includes(u.rol)) continue;
    const y: AcikUyelik = { tur: u.tur, id: u.id, ad: u.ad, rol: u.rol, ana: u.ana === true, urunler: (u.urunler as unknown[]).filter((x): x is HesapUrun => typeof x === 'string' && URUNLER.includes(x)) };
    if (yazi(u.calisan_id)) y.calisanId = u.calisan_id;
    acik.set(isletmeAnahtari(y), y);
  }
  const L = [...acik.values()];
  return { yonetilen: ham.yonetilen, sifreTamam: ham.sifre_tamam, acik: L, ...(kapaliKoop && !L.length ? { kapaliKoop } : {}) };
}

/** Ürünün açılabileceği işletmeler. Boş: o ürün için hesabı yok. */
export const urunIsletmeleri = (h: HesapOzeti, urun: HesapUrun): AcikUyelik[] => h.acik.filter((u) => u.urunler.includes(urun));

export type Acilis = { ne: 'ac'; isletme: AcikUyelik } | { ne: 'sec'; isletmeler: AcikUyelik[] } | { ne: 'yok' };
/**
 * Bir ürüne basınca: tek işletme varsa o açılır, birden çoksa SORULUR. Hiçbir zaman "ilkini seç" yapılmaz (plan, G6).
 * `son`: kişinin bu ürün için son seçtiği işletmenin anahtarı; üyeliği hâlâ açıksa kullanılır.
 */
export function urunAcilisi(h: HesapOzeti, urun: HesapUrun, son?: string | null): Acilis {
  const L = urunIsletmeleri(h, urun);
  if (!L.length) return { ne: 'yok' };
  const s = L.length === 1 ? L[0] : L.find((u) => isletmeAnahtari(u) === son);
  return s ? { ne: 'ac', isletme: s } : { ne: 'sec', isletmeler: L };
}

export type Fark = 'coklu_ciftlik' | 'coklu_kooperatif' | 'ciftlik_gizli' | 'kooperatif_uyusmuyor' | 'ciftlik_uyusmuyor';
/** Bugünkü uygulamanın gördüğü: açık çiftlik ve kooperatif_bilgisi cevabı */
export interface Bugunku { ciftlikId: string | null; koop: { id: string; rol: string; ana: boolean } | null }
/**
 * Gölge karşılaştırma: yeni özet ile bugünkü ekranın kararı nerede ayrılıyor? İlk üçü BEKLENEN farktır (yeni özet daha çok şey bilir),
 * son ikisi hatadır ve geçişi durdurur. Kişi veya işletme adı döndürmez; yalnız fark türü.
 */
export function bugunkuIleFark(h: HesapOzeti, b: Bugunku): { beklenen: Fark[]; hata: Fark[] } {
  const c = h.acik.filter((u) => u.tur === 'ciftlik'), k = h.acik.filter((u) => u.tur === 'kooperatif'), beklenen: Fark[] = [], hata: Fark[] = [];
  if (c.length > 1) beklenen.push('coklu_ciftlik');
  if (k.length > 1) beklenen.push('coklu_kooperatif');
  // Bugün kooperatif çalışanına çiftliği hiç gösterilmez (urunEngeli); yeni özet gösterir
  if (c.length && b.koop && !(b.koop.rol === 'yonetici' && b.koop.ana)) beklenen.push('ciftlik_gizli');
  if (b.ciftlikId ? !c.some((u) => u.id === b.ciftlikId) : c.length > 0 && !beklenen.includes('ciftlik_gizli')) hata.push('ciftlik_uyusmuyor');
  if (b.koop ? !k.some((u) => u.id === b.koop!.id && u.rol === b.koop!.rol && u.ana === b.koop!.ana) : k.length > 0) hata.push('kooperatif_uyusmuyor');
  return { beklenen, hata };
}
