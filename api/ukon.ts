/**
 * UKON haftalık dana bıçak fiyatı (Prompt Bölüm 27; Sürüm 3.19).
 * Vercel sunucu fonksiyonu: https://www.ukon.org.tr/fiyatlar sayfasını sunucuda okur, tabloyu ayrıştırır ve
 * tüm bölgeleri rapor tarihiyle döndürür. Yanıt Vercel önbelleğinde 6 saat tutulur; böylece UKON sitesine
 * kullanıcı başına değil, günde birkaç kez istek gider. Hiçbir gizli anahtar kullanmaz, kullanıcı bilgisi göndermez.
 */
export interface UkonSatir { bolge: string; dana: number | null }
export interface UkonSonuc { kaynak: 'UKON'; url: string; raporTarihi: string; satirlar: UkonSatir[] }

const URL_UKON = 'https://www.ukon.org.tr/fiyatlar';
const norm = (s: string) => s.toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/\s+/g, ' ').trim();
const metin = (h: string) => h.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
/** "1.594,50" → 1594.5; sayı değilse null (sıfır yazılmaz) */
export const trSayi = (s: string): number | null => {
  const t = s.replace(/\s/g, '');
  if (!/^\d{1,3}(\.\d{3})*(,\d+)?$|^\d+(,\d+)?$/.test(t)) return null;
  return Number(t.replace(/\./g, '').replace(',', '.'));
};

/** Sayfa HTML'inden en güncel "Dana ve Kuzu Fiyatları" tablosunu okur. Bulamazsa hata fırlatır (yanlış veri döndürmez). */
export function ukonOku(html: string): Omit<UkonSonuc, 'kaynak' | 'url'> {
  // 1. Tablo başlığı ve rapor tarihi: "... Dana ve Kuzu Fiyatları (TL/KG) - 03.12.2026" (aranan yer özgün metinde bulunur)
  const bas = /Dana\s+ve\s+Kuzu\s+Fiyatlar[ıiIİ]\s*\(TL\s*\/\s*KG\)\s*-\s*(\d{2})\.(\d{2})\.(\d{4})/i.exec(html);
  if (!bas) throw new Error('UKON tablo başlığı veya rapor tarihi bulunamadı');
  const raporTarihi = `${bas[3]}-${bas[2]}-${bas[1]}`;
  // Başlığın içinde bulunduğu tablo: başlıktan önceki son <table> ile sonraki ilk </table> arası
  const ti = Math.max(-1, ...[...html.slice(0, bas.index).matchAll(/<table\b/gi)].map((m) => m.index ?? -1));
  const son = /<\/table>/i.exec(html.slice(bas.index));
  const tj = son ? bas.index + son.index : -1;
  if (ti < 0 || tj < 0) throw new Error('UKON tablosu bulunamadı');
  const tablo = html.slice(ti, tj);
  // 2. "Dana Bıçak" sütununun sırası (sabit varsayılmaz)
  const basliklar = [...tablo.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/gi)].map((m) => norm(metin(m[1])));
  const bolgeSutun = basliklar.findIndex((b) => b.includes('bolge'));
  const danaSutun = basliklar.findIndex((b) => b.includes('dana bicak'));
  if (bolgeSutun < 0 || danaSutun < 0) throw new Error('UKON tablosunda "Bölge" / "Dana Bıçak" sütunu bulunamadı');
  // 3. Satırlar
  const satirlar: UkonSatir[] = [];
  for (const tr of tablo.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const td = [...tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => metin(m[1]));
    if (td.length <= Math.max(bolgeSutun, danaSutun)) continue;
    const dana = trSayi(td[danaSutun]);
    satirlar.push({ bolge: td[bolgeSutun], dana: dana != null && dana >= 50 && dana <= 5000 ? dana : null });
  }
  if (!satirlar.some((s) => s.dana != null)) throw new Error('UKON tablosunda fiyat okunamadı');
  return { raporTarihi, satirlar };
}

/** Seçili bölgenin satırı ("İç Anadolu Bölgesi" veya "İç Anadolu" ile başlayan) */
export const bolgeBul = (L: UkonSatir[], bolge: string) => {
  const b = norm(bolge).replace(/ bolgesi$/, '');
  return L.find((s) => norm(s.bolge) === norm(bolge)) ?? L.find((s) => norm(s.bolge).startsWith(b));
};

export async function GET(): Promise<Response> {
  try {
    const r = await fetch(URL_UKON, { headers: { 'User-Agent': 'AgroviaFiyatOkuyucu/1.0 (haftalik dana bicak fiyati; gunde birkac istek)', Accept: 'text/html' }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error('UKON sayfası yanıt vermedi (' + r.status + ')');
    const sonuc: UkonSonuc = { kaynak: 'UKON', url: URL_UKON, ...ukonOku(await r.text()) };
    return new Response(JSON.stringify(sonuc), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, s-maxage=21600, stale-while-revalidate=86400' } });
  } catch (e) {
    return new Response(JSON.stringify({ hata: (e as Error).message }), { status: 502, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, s-maxage=600' } });
  }
}
