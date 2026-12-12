/**
 * Küpeyi fotoğrafla oku (Sürüm 3.55; Bölüm 7.1).
 * Fotoğraf telefonda okunur (Tesseract, kendi sitemizden indirilen dosyalarla); fotoğraf hiçbir yere gönderilmez.
 */
import { useEffect, useRef, useState } from 'react';
import { Camera, CircleAlert, ScanLine } from 'lucide-react';
import { kupeBul, kupeGoster, kupeTam } from '../domain/kupeOku';
import { egimBul, okumaBirlestir, okumaOyu, sariBolgeler, seritBul, type Serit } from '../domain/kupeGoruntu';
import { Note } from './ui';

/** Fotoğrafı en uzun kenarı `boy` olacak şekilde küçültür ve griye çevirir; `ikiRenk` ise siyah-beyaz yapar (Otsu eşiği), değilse karşıtlığı artırır */
function hazirla(bmp: ImageBitmap, boy: number, ikiRenk: boolean): HTMLCanvasElement {
  const olcek = Math.min(1, boy / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * olcek); c.height = Math.round(bmp.height * olcek);
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(bmp, 0, 0, c.width, c.height);
  const im = g.getImageData(0, 0, c.width, c.height); const d = im.data;
  const h = new Array<number>(256).fill(0);
  let mn = 255, mx = 0;
  for (let i = 0; i < d.length; i += 4) { const y = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]); d[i] = y; h[y]++; if (y < mn) mn = y; if (y > mx) mx = y; }
  let esik = 128;
  if (ikiRenk) {
    const n = d.length / 4; let top = 0; for (let i = 0; i < 256; i++) top += i * h[i];
    let tB = 0, nB = 0, enIyi = 0;
    for (let i = 0; i < 256; i++) {
      nB += h[i]; if (!nB) continue; const nF = n - nB; if (!nF) break;
      tB += i * h[i]; const v = nB * nF * (tB / nB - (top - tB) / nF) ** 2;
      if (v > enIyi) { enIyi = v; esik = i; }
    }
  }
  const k = mx > mn ? 255 / (mx - mn) : 1;
  for (let i = 0; i < d.length; i += 4) { const y = ikiRenk ? (d[i] > esik ? 255 : 0) : (d[i] - mn) * k; d[i] = d[i + 1] = d[i + 2] = y; }
  g.putImageData(im, 0, 0);
  return c;
}

/**
 * Küpe yazısı büyük olduğundan fotoğraf küçültülerek okunur (deneylerde küçük boyut daha isabetli).
 * Her boyutta iki okuma (karşıtlık, siyah-beyaz); ikisi aynıysa durulur, değilse bir büyük boyuta geçilir.
 * Sonunda ağırlıklı oy: küçük boyut daha ağır basar.
 */
const BOYLAR: [number, number][] = [[450, 3], [700, 2], [1000, 1]];

const tuval = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })!] as const; };

/** Sürüm 3.82: fotoğrafta sarı küpeyi bulup kırpar (en çok 2 aday bölge; yükseklik 600 piksel) */
function kupeKirp(bmp: ImageBitmap): ImageData[] {
  const o = Math.min(1, 200 / Math.max(bmp.width, bmp.height));
  const [, g] = tuval(Math.max(1, Math.round(bmp.width * o)), Math.max(1, Math.round(bmp.height * o)));
  g.drawImage(bmp, 0, 0, g.canvas.width, g.canvas.height);
  const kucuk = g.getImageData(0, 0, g.canvas.width, g.canvas.height);
  return sariBolgeler(kucuk.data, kucuk.width, kucuk.height).map((k) => {
    const x0 = Math.max(0, (k.x0 - 2) / o), y0 = Math.max(0, (k.y0 - 2) / o);
    const x1 = Math.min(bmp.width, (k.x1 + 3) / o), y1 = Math.min(bmp.height, (k.y1 + 3) / o);
    const olc = 600 / (y1 - y0);
    const [, c] = tuval(Math.max(1, Math.round((x1 - x0) * olc)), 600);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(bmp, x0, y0, x1 - x0, y1 - y0, 0, 0, c.canvas.width, 600);
    return c.getImageData(0, 0, c.canvas.width, 600);
  });
}

/** Görüntüyü merkezinden `derece` kadar döndürür (aynı boyut) */
function dondur(im: ImageData, derece: number): ImageData {
  const [kc, kg] = tuval(im.width, im.height); kg.putImageData(im, 0, 0);
  const [, g] = tuval(im.width, im.height);
  g.translate(im.width / 2, im.height / 2); g.rotate((derece * Math.PI) / 180); g.drawImage(kc, -im.width / 2, -im.height / 2);
  return g.getImageData(0, 0, im.width, im.height);
}

/** Bir yazı satırını okunacak resme çevirir: karşıtlık, yükseklik `H`, yatayda `k` kat genişletme, beyaz kenar */
function seritResmi(gri: Float32Array, w: number, s: Serit, H: number, k: number): HTMLCanvasElement {
  const sw = s.x1 - s.x0 + 1, sh = s.y1 - s.y0 + 1;
  const deg: number[] = [];
  for (let y = s.y0; y <= s.y1; y++) for (let x = s.x0; x <= s.x1; x++) deg.push(gri[y * w + x]);
  const sirali = [...deg].sort((a, b) => a - b), lo = sirali[Math.floor(sirali.length * 0.03)], hi = sirali[Math.floor(sirali.length * 0.97)] || 255;
  const [kc, kg] = tuval(sw, sh); const im = kg.createImageData(sw, sh);
  deg.forEach((v, i) => { const t = Math.max(0, Math.min(255, ((v - lo) / Math.max(1, hi - lo)) * 255)); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = t; im.data[i * 4 + 3] = 255; });
  kg.putImageData(im, 0, 0);
  const ow = Math.max(1, Math.round((sw * H / sh) * k));
  const [c, g] = tuval(ow + H, H * 2);
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(kc, H / 2, H / 2, ow, H);
  return c;
}

/** Fotoğraftaki küpe numarasını okur; ilerleme 0–1. adaylar: en olasıdan başlayarak farklı okumalar */
export async function kupeOkuFoto(dosya: File, ilerleme?: (p: number) => void): Promise<{ kupe?: string; adaylar: string[] }> {
  const { createWorker } = await import('tesseract.js');
  let adim = 0;
  let toplamAdim = BOYLAR.length * 2;
  const w = await createWorker('eng', 1, {
    workerPath: '/ocr/worker.min.js', corePath: '/ocr', langPath: '/ocr', gzip: true, workerBlobURL: false,
    logger: (m: { status: string; progress: number }) => { if (m.status === 'recognizing text') ilerleme?.(Math.min(1, (adim + m.progress) / toplamAdim)); },
  });
  try {
    const bmp = await createImageBitmap(dosya);
    // 1) Sarı küpe bulunursa satır satır, yatayda genişletilerek okunur (gerçek küpelerde isabetli yol)
    await w.setParameters({ tessedit_char_whitelist: 'TR0123456789 ', tessedit_pageseg_mode: '7' as never });
    // Satır yüksekliği (piksel) ve yatay genişletme; ilk ikisi aynı ve tam okursa durulur, değilse sıradakiler denenir ve oylanır
    const DENE: [number, number][] = [[40, 2], [48, 2], [32, 1.5], [56, 2.5], [44, 1.6]];
    for (const ilk of kupeKirp(bmp)) {
      // eğik çekilmişse düzeltilmiş hâli de okunur (çok eğikse önce o); hafif eğiklikte ikisi oylanır
      const b0 = seritBul(ilk.data, ilk.width, ilk.height);
      const aci = egimBul(b0.koyu, b0.ic, ilk.width, ilk.height);
      const goruntuler: [ImageData, ReturnType<typeof seritBul>][] = [[ilk, b0]];
      if (Math.abs(aci) >= 2) { const d = dondur(ilk, -aci); const bd = seritBul(d.data, d.width, d.height); if (Math.abs(aci) >= 5) goruntuler.unshift([d, bd]); else goruntuler.push([d, bd]); }
      const okumalar: { il?: string; no?: string }[] = [];
      const uzlasma = () => { const o = okumaOyu(okumalar); return o.kupe && kupeTam(o.kupe) && okumalar.filter((x) => x.il === o.il && x.no === o.no).length >= 2 ? o : undefined; };
      const isler = goruntuler.map(([g, bl]) => ({ g, yazi: bl.seritler.filter((s) => !s.barkod).slice(0, 5), gri: bl.gri }));
      toplamAdim = isler.reduce((t, x) => t + x.yazi.length * DENE.length, 0) + BOYLAR.length * 2; adim = 0;
      for (const { g, yazi, gri } of isler) {
        if (!yazi.length) continue;
        for (const [H, k] of DENE) {
          const metinler: string[] = [];
          for (const s of yazi) { metinler.push((await w.recognize(seritResmi(gri, g.width, s, H, k))).data.text); adim++; }
          okumalar.push(okumaBirlestir(metinler));
          if (uzlasma()) break;
        }
        if (uzlasma()) break;
      }
      const o = okumaOyu(okumalar);
      if (o.kupe && kupeTam(o.kupe)) {
        const digerleri = [...new Set(okumalar.filter((x) => x.il && x.no && (x.il !== o.il || x.no !== o.no)).map((x) => okumaOyu([x]).kupe!))];
        return { kupe: o.kupe, adaylar: [o.kupe, ...digerleri] };
      }
      if (o.kupe) { // yalnız numara okundu (il kodu okunamadı): tüm fotoğraf yolu da denenir, o da olmazsa numara verilir
        const eski = await tumFoto(); const tam = eski.adaylar.find((x) => kupeTam(x) && x.endsWith(o.no!.padStart(10, '0')));
        return tam ? { kupe: tam, adaylar: [tam] } : { kupe: o.kupe, adaylar: [o.kupe] };
      }
    }
    // 2) Eski yol: tüm fotoğraf farklı boyutlarda okunur
    return await tumFoto();
  } finally {
    await w.terminate();
  }

  async function tumFoto(): Promise<{ kupe?: string; adaylar: string[] }> {
    const bmp = await createImageBitmap(dosya);
    await w.setParameters({ tessedit_char_whitelist: 'TR0123456789 ', tessedit_pageseg_mode: '11' as never });
    const oy = new Map<string, number>();
    const oku = async (boy: number, ikiRenk: boolean) => {
      const r = await w.recognize(hazirla(bmp, boy, ikiRenk));
      adim++;
      return kupeBul(r.data.text);
    };
    const enBuyuk = Math.max(bmp.width, bmp.height);
    for (const [i, [boy, agirlik]] of BOYLAR.entries()) {
      if (i > 0 && BOYLAR[i - 1][0] >= enBuyuk) break; // fotoğraf zaten küçükse aynı boyut tekrar okunmaz
      const a = await oku(boy, false), b = await oku(boy, true);
      for (const k of [a, b]) if (k) oy.set(k, (oy.get(k) ?? 0) + agirlik);
      if (a && a === b) break;
    }
    const adaylar = [...oy.entries()].sort((x, y) => y[1] - x[1]).map(([k]) => k);
    return { kupe: adaylar[0], adaylar };
  }
}

export function KupeFotoDugmesi({ okundu }: { okundu: (kupe: string) => void }) {
  const girdi = useRef<HTMLInputElement>(null);
  const [durum, setDurum] = useState<'bos' | 'okuyor' | 'tamam' | 'hata'>('bos');
  const [ilerleme, setIlerleme] = useState(0);
  const [onizleme, setOnizleme] = useState('');
  const [sonuc, setSonuc] = useState('');
  const [adaylar, setAdaylar] = useState<string[]>([]);
  useEffect(() => () => { if (onizleme) URL.revokeObjectURL(onizleme); }, [onizleme]);

  const sec = async (f: File | undefined) => {
    if (!f) return;
    setOnizleme(URL.createObjectURL(f)); setDurum('okuyor'); setIlerleme(0); setSonuc(''); setAdaylar([]);
    try {
      const r = await kupeOkuFoto(f, setIlerleme);
      if (r.kupe) { setSonuc(r.kupe); setAdaylar(r.adaylar); setDurum('tamam'); okundu(r.kupe); }
      else setDurum('hata');
    } catch {
      setDurum('hata');
    }
    if (girdi.current) girdi.current.value = '';
  };

  return (
    <>
      <input ref={girdi} type="file" accept="image/*" capture="environment" hidden aria-label="Küpe fotoğrafı" onChange={(e) => sec(e.target.files?.[0])} />
      <button type="button" className="btn block" disabled={durum === 'okuyor'} onClick={() => girdi.current?.click()}>
        <ScanLine aria-hidden />{durum === 'okuyor' ? `Numara okunuyor… %${Math.round(ilerleme * 100)}` : durum === 'bos' ? 'Küpeyi fotoğrafla oku' : 'Yeniden çek'}</button>
      {durum !== 'bos' && <div className="kupe-foto">
        {onizleme && <img src={onizleme} alt="Çekilen küpe fotoğrafı" />}
        {durum === 'okuyor' && <span className="muted">İlk okumada okuma dosyaları indirilir (yaklaşık 7 MB), biraz sürebilir.</span>}
        {durum === 'tamam' && (sonuc.startsWith('TR??')
          ? <Note ton="warn" icon={Camera}>Fotoğraftan numara okundu: <b>{sonuc.slice(4)}</b>, il kodu okunamadı. Küpede TR'nin yanındaki 2 rakamı il kodu kutusuna yazın.</Note>
          : <Note icon={Camera}>Fotoğraftan okunan: <b>{kupeGoster(sonuc)}</b>. Küpe no alanına yazıldı; lütfen küpedeki numarayla karşılaştırın.</Note>)}
        {durum === 'tamam' && adaylar.length > 1 && <div className="kupe-aday"><span className="muted">Başka okuma:</span>
          {adaylar.filter((k) => k !== sonuc).map((k) => <button key={k} type="button" className="btn sm" onClick={() => { setSonuc(k); okundu(k); }}>{kupeGoster(k)}</button>)}</div>}
        {durum === 'hata' && <Note ton="warn" icon={CircleAlert}>Numara okunamadı. Küpeye yakından, gölgesiz ve düz çekip yeniden deneyin ya da numarayı elle yazın.</Note>}
      </div>}
    </>
  );
}
