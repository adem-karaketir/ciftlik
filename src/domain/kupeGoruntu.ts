/**
 * Küpe fotoğrafında sarı küpeyi bulma ve yazı satırlarını ayırma (Sürüm 3.82; Bölüm 7.1).
 * Gerçek küpelerde (ör. "TR 50" / barkod / "773273") tüm fotoğrafı okumak başarısızdı: küpe fotoğrafın küçük bir parçası,
 * yanında tüy, barkod ve gölge var. Burada: (1) sarı küpe bölgesi renkten bulunur, (2) küpe içinde gölgeye dayanıklı (yerel) eşikle
 * koyu yazı ayrılır, (3) yazı satırları ve barkod satırı bulunur. Satırlar sonra ayrı ayrı, yatayda genişletilerek okunur
 * (küpe rakamları çok dar basıldığı için okuma motoru genişletilmiş hâlini doğru okuyor).
 * Buradaki işlevler yalnız piksel dizisiyle çalışır (tarayıcıdan bağımsız, birim testli).
 */
import { kupeBirlestir } from './kupeOku';

export interface Kutu { x0: number; y0: number; x1: number; y1: number }
export interface Serit extends Kutu { barkod: boolean }

/** Renk tonu (0–360), doygunluk (0–1), parlaklık (0–255) */
function ton(r: number, g: number, b: number): [number, number, number] {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn || 1;
  const h = mx === r ? 60 * ((g - b) / d) : mx === g ? 120 + 60 * ((b - r) / d) : 240 + 60 * ((r - g) / d);
  return [h < 0 ? h + 360 : h, mx ? (mx - mn) / mx : 0, mx];
}
/** Küpe sarısı mı (gölgede kalan koyu sarı dahil; kahverengi tüy ve ten hariç) */
export const sariMi = (r: number, g: number, b: number, gevsek = false) => {
  const [h, s, v] = ton(r, g, b);
  return h >= 36 && h <= 72 && s > (gevsek ? 0.25 : 0.45) && v > (gevsek ? 55 : 90);
};

/** Küçültülmüş fotoğrafta (RGBA) sarı bölgeleri bulur; büyükten küçüğe en çok `enCok` kutu (görüntü koordinatında) */
export function sariBolgeler(px: Uint8ClampedArray, w: number, h: number, enCok = 2): Kutu[] {
  const m = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) m[i] = sariMi(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]) ? 1 : 0;
  const gor = new Uint8Array(w * h), kutular: (Kutu & { n: number })[] = [];
  const yigin: number[] = [];
  for (let s = 0; s < w * h; s++) {
    if (!m[s] || gor[s]) continue;
    let n = 0, x0 = w, y0 = h, x1 = 0, y1 = 0;
    gor[s] = 1; yigin.push(s);
    while (yigin.length) {
      const i = yigin.pop()!, x = i % w, y = (i - x) / w; n++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1])
        if (j >= 0 && m[j] && !gor[j]) { gor[j] = 1; yigin.push(j); }
    }
    kutular.push({ n, x0, y0, x1, y1 });
  }
  const enAz = Math.max(12, w * h * 0.004);
  return kutular.filter((k) => k.n >= enAz && k.x1 - k.x0 >= 3 && k.y1 - k.y0 >= 3).sort((a, b) => b.n - a.n).slice(0, enCok).map(({ x0, y0, x1, y1 }) => ({ x0, y0, x1, y1 }));
}

/**
 * Kırpılmış küpe görüntüsünde (RGBA) yazı satırlarını bulur. Dönen gri görüntü (R+G)/2: sarı açık, siyah yazı koyu
 * (okuma için kırpılan satır gölgeli kısmı da içerir). Satırlar yukarıdan aşağı; barkod satırı işaretlidir.
 */
export function seritBul(px: Uint8ClampedArray, w: number, h: number): { gri: Float32Array; seritler: Serit[]; ic: Uint8Array; koyu: Uint8Array } {
  const gri = new Float32Array(w * h), ic = new Uint8Array(w * h);
  // Satırın küpe kısmı: parlak sarı (tüy ve gölge hariç) piksellerin en solu–en sağı, kenarlardan biraz içeri
  for (let y = 0; y < h; y++) {
    let sol = -1, sag = -1, n = 0;
    for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; gri[y * w + x] = (px[i] + px[i + 1]) / 2; if (sariMi(px[i], px[i + 1], px[i + 2])) { n++; if (sol < 0) sol = x; sag = x; } }
    if (n < w * 0.1) continue;
    const ek = Math.round((sag - sol) * 0.04);
    for (let x = sol + ek; x <= sag - ek; x++) ic[y * w + x] = 1;
  }
  // Yerel ortalama (integral görüntü): sol taraf gölgede olsa da yazı ayrılır
  const r = Math.max(8, Math.round(w / 10)), W1 = w + 1;
  const ii = new Float64Array(W1 * (h + 1));
  for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += gri[y * w + x]; ii[(y + 1) * W1 + x + 1] = ii[y * W1 + x + 1] + s; } }
  const koyu = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const ya = Math.max(0, y - r), yb = Math.min(h, y + r + 1);
    for (let x = 0; x < w; x++) {
      const k = y * w + x; if (!ic[k]) continue;
      const xa = Math.max(0, x - r), xb = Math.min(w, x + r + 1);
      const ort = (ii[yb * W1 + xb] - ii[ya * W1 + xb] - ii[yb * W1 + xa] + ii[ya * W1 + xa]) / ((yb - ya) * (xb - xa));
      if (gri[k] < ort * 0.82) koyu[k] = 1;
    }
  }
  // Satır profili → yazı şeritleri (satırda koyu oranı %8'i geçen ardışık satırlar)
  const bantlar: [number, number][] = []; let bas = -1;
  for (let y = 0; y <= h; y++) {
    let n = 0, d = 0;
    if (y < h) for (let x = 0; x < w; x++) { const k = y * w + x; n += ic[k]; d += koyu[k]; }
    const dolu = y < h && n > 0 && d / n > 0.08;
    if (dolu && bas < 0) bas = y;
    if (!dolu && bas >= 0) { if (y - bas >= Math.max(10, h * 0.02)) bantlar.push([bas, y - 1]); bas = -1; }
  }
  const seritler: Serit[] = [];
  bantlar.forEach(([y0, y1], bi) => {
    const yuk = y1 - y0 + 1; let x0 = w, x1 = -1, dolu = 0, tam = 0, parca = 0;
    for (let x = 0; x < w; x++) {
      let d = 0; for (let y = y0; y <= y1; y++) d += koyu[y * w + x];
      if (d) { dolu++; if (x < x0) x0 = x; x1 = x; if (d / yuk > 0.85) tam++; }
    }
    if (x1 < 0) return;
    // net barkod: sütunların çoğu baştan sona koyu veya ortadaki satırda 16+ ince çizgi
    const orta = Math.round((y0 + y1) / 2); let onceki = 0;
    for (let x = 0; x < w; x++) { const k = koyu[orta * w + x]; if (k && !onceki) parca++; onceki = k; }
    // kenar payı: yüksekliğin %45'i (en az görüntünün %8'i), komşu şeride girmeden; yazının ince kenarları koyu sayılmayabilir
    const ust = bi > 0 ? y0 - bantlar[bi - 1][1] : y0, alt = bi < bantlar.length - 1 ? bantlar[bi + 1][0] - y1 : h - 1 - y1;
    const pay = Math.max(yuk * 0.45, h * 0.08), ex = Math.round(w * 0.12);
    seritler.push({ x0: Math.max(0, x0 - ex), x1: Math.min(w - 1, x1 + ex), y0: Math.max(0, Math.round(y0 - Math.min(pay, Math.max(2, ust - 1)))),
      y1: Math.min(h - 1, Math.round(y1 + Math.min(pay, Math.max(2, alt - 1)))), barkod: tam / dolu > 0.5 || parca >= 16 });
  });
  return { gri, seritler, ic, koyu };
}

/**
 * Satır satır okunan metinlerden il kodu ve numara: harf (T/R) içeren ve 2 rakamlı satır il kodudur (01–81);
 * altındaki rakam satırları birleştirilip numara olur (baştaki sıfırlar atılır, 4–10 rakam).
 */
export function okumaBirlestir(metinler: string[]): { il?: string; no?: string } {
  const S = metinler.map((t) => ({ harf: /[TR]/.test(t.toUpperCase()), rakam: t.replace(/\D/g, '') })).filter((s) => s.rakam || s.harf);
  const ilGecerli = (r: string) => r.length === 2 && +r >= 1 && +r <= 81;
  let ilIdx = S.findIndex((s) => s.harf && ilGecerli(s.rakam));
  if (ilIdx < 0 && S.length > 1 && ilGecerli(S[0].rakam)) ilIdx = 0;
  const alt = (ilIdx >= 0 ? S.slice(ilIdx + 1) : S.filter((s) => !s.harf)).map((s) => s.rakam).join('').replace(/^0+/, '');
  return { il: ilIdx >= 0 ? S[ilIdx].rakam : undefined, no: alt.length >= 4 && alt.length <= 10 ? alt : undefined };
}

/** Birden çok okumanın oyu: il ve numara ayrı ayrı en çok tekrarlanan; ikisi de varsa resmî numara, yalnız numara varsa "TR??…" */
export function okumaOyu(okumalar: { il?: string; no?: string }[]): { il?: string; no?: string; kupe?: string } {
  const sec = (L: (string | undefined)[]) => {
    const m = new Map<string, number>(); for (const x of L) if (x) m.set(x, (m.get(x) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  };
  const il = sec(okumalar.map((o) => o.il)), no = sec(okumalar.map((o) => o.no));
  return { il, no, kupe: no ? kupeBirlestir(il ?? '', no) : undefined };
}

/**
 * Yazının eğikliği (derece, −12…+12): koyu piksellerin satır izdüşümü en keskin olduğu açı (eğik çekilmiş küpe düzeltilir).
 * Pozitif açı: yazı saat yönünde dönmüş; görüntü bu açının tersine döndürülünce düzelir.
 */
export function egimBul(koyu: Uint8Array, ic: Uint8Array, w: number, h: number): number {
  const xs: number[] = [], ys: number[] = [];
  const adim = Math.max(1, Math.floor(Math.sqrt((w * h) / 40000)));
  for (let y = 0; y < h; y += adim) for (let x = 0; x < w; x += adim) { const k = y * w + x; if (koyu[k] && ic[k]) { xs.push(x); ys.push(y); } }
  if (xs.length < 50) return 0;
  const puan = (a: number) => {
    const r = (a * Math.PI) / 180, s = Math.sin(r), c = Math.cos(r), H = new Map<number, number>();
    for (let i = 0; i < xs.length; i++) { const b = Math.round((ys[i] * c - xs[i] * s) / 2); H.set(b, (H.get(b) ?? 0) + 1); }
    let t = 0; for (const v of H.values()) t += v * v; return t;
  };
  let enIyi = 0, enP = puan(0);
  for (let a = -12; a <= 12; a += 1) { if (!a) continue; const p = puan(a); if (p > enP * 1.02) { enP = p; enIyi = a; } }
  return enIyi;
}
