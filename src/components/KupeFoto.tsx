/**
 * Küpeyi fotoğrafla oku (Sürüm 3.55; Bölüm 7.1).
 * Fotoğraf telefonda okunur (Tesseract, kendi sitemizden indirilen dosyalarla); fotoğraf hiçbir yere gönderilmez.
 */
import { useEffect, useRef, useState } from 'react';
import { Camera, CircleAlert, ScanLine } from 'lucide-react';
import { kupeBul } from '../domain/kupeOku';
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

/** Fotoğraftaki küpe numarasını okur; ilerleme 0–1. adaylar: en olasıdan başlayarak farklı okumalar */
export async function kupeOkuFoto(dosya: File, ilerleme?: (p: number) => void): Promise<{ kupe?: string; adaylar: string[] }> {
  const { createWorker } = await import('tesseract.js');
  let adim = 0;
  const toplamAdim = BOYLAR.length * 2;
  const w = await createWorker('eng', 1, {
    workerPath: '/ocr/worker.min.js', corePath: '/ocr', langPath: '/ocr', gzip: true, workerBlobURL: false,
    logger: (m: { status: string; progress: number }) => { if (m.status === 'recognizing text') ilerleme?.(Math.min(1, (adim + m.progress) / toplamAdim)); },
  });
  try {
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
  } finally {
    await w.terminate();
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
        {durum === 'tamam' && <Note icon={Camera}>Fotoğraftan okunan: <b>{sonuc}</b>. Küpe no alanına yazıldı; lütfen küpedeki numarayla karşılaştırın.</Note>}
        {durum === 'tamam' && adaylar.length > 1 && <div className="kupe-aday"><span className="muted">Başka okuma:</span>
          {adaylar.filter((k) => k !== sonuc).map((k) => <button key={k} type="button" className="btn sm" onClick={() => { setSonuc(k); okundu(k); }}>{k}</button>)}</div>}
        {durum === 'hata' && <Note ton="warn" icon={CircleAlert}>Numara okunamadı. Küpeye yakından, gölgesiz ve düz çekip yeniden deneyin ya da numarayı elle yazın.</Note>}
      </div>}
    </>
  );
}
