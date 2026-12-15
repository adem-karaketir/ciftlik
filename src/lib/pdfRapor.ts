/**
 * Tam rapor PDF'i (Sürüm 4.31). pdfmake yalnız düğmeye basılınca yüklenir (ayrı parça); Türkçe harfler için Roboto
 * (normal + kalın) yazı tipi aynı anda indirilir. Sayfa A4 yatay; her bölüm yeni sayfada, uzun tablolar sayfalara bölünür
 * ve başlık satırı her sayfada tekrarlanır.
 */
import type { Hucre } from './csv';
import { nf } from './format';
import type { Tablo, TamRapor } from '../domain/raporTablo';

const YESIL = '#1f6f43', GRI = '#6b7280', CIZGI = '#d9dee3', ZEBRA = '#f5f7f6';
const GENISLIK = 842 - 2 * 28;

const tarih = (d: Date) => `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
/** Hücreyi PDF'te yazılacak metne çevirir (TL sütunlarında 2, litre/kg'da 1 ondalık; tam sayıda ondalık yok) */
export function pdfHucre(v: Hucre, baslik = ''): string {
  if (v == null || v === '') return '';
  if (v instanceof Date) return tarih(v);
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return '';
    if (/%/.test(baslik)) return nf(v, 1);
    return nf(v, Number.isInteger(v) ? 0 : /TL/.test(baslik) ? 2 : 1);
  }
  return String(v);
}

/** Sütun genişlikleri: içeriğe göre; sayfaya sığmazsa yalnız en geniş sütunlar daraltılır (dar sütunlar bölünmez) */
export function sutunGenislik(basliklar: string[], satirlar: string[][]): number[] {
  const W = basliklar.map((b, i) => {
    const bas = Math.max(...b.split(/\s+/).map((w) => w.length), Math.min(b.length, 12));
    const ic = satirlar.reduce((m, r) => Math.max(m, (r[i] ?? '').length), 0);
    return Math.ceil(Math.max(4, Math.min(45, Math.max(bas, ic))) * 3.9 + 4);
  });
  // pdfmake her sütuna 4+4 iç boşluk ekler; genişlikler bu boşluk hariçtir
  const sigar = GENISLIK - basliklar.length * 8 - 2;
  if (W.reduce((t, w) => t + w, 0) <= sigar) return W;
  let alt = 0, ust = Math.max(...W);
  for (let k = 0; k < 30; k++) { const o = (alt + ust) / 2; if (W.reduce((t, w) => t + Math.min(w, o), 0) > sigar) ust = o; else alt = o; }
  return W.map((w) => Math.floor(Math.min(w, alt)));
}

type Dugum = Record<string, unknown> | string;

function tabloDugumu(t: Tablo): Dugum[] {
  const S = t.pdf ?? t.basliklar.map((_, i) => i);
  const bas = S.map((i) => t.basliklar[i]);
  const metin = t.satirlar.map((r) => S.map((i) => pdfHucre(r[i], t.basliklar[i])));
  const sayisal = S.map((i) => t.satirlar.length > 0 && t.satirlar.every((r) => r[i] == null || r[i] === '' || typeof r[i] === 'number'));
  const out: Dugum[] = [{ text: t.baslik, style: 'h2' }];
  if (!t.satirlar.length) { out.push({ text: t.bos ?? 'Kayıt yok.', style: 'bos' }); return out; }
  out.push({
    table: {
      headerRows: 1, dontBreakRows: true, widths: sutunGenislik(bas, metin),
      body: [bas.map((b, j) => ({ text: b, style: 'th', alignment: sayisal[j] ? 'right' : 'left' })),
        ...metin.map((r) => r.map((c, j) => ({ text: c, alignment: sayisal[j] ? 'right' : 'left' })))],
    },
    layout: 'agrovia',
  });
  if (t.not) out.push({ text: t.not, style: 'not' });
  return out;
}

/** pdfmake belge tanımı (saf; birim testli) */
export function pdfBelge(R: TamRapor): Record<string, unknown> {
  const ozet = R.ozet.map((g) => ({
    stack: [{ text: g.baslik, style: 'ozetBas' },
      { table: { widths: ['*', 'auto'], body: g.satirlar.map(([a, b]) => [{ text: a, color: GRI }, { text: b, bold: true, alignment: 'right' }]) }, layout: 'noBorders' }],
  }));
  const content: Dugum[] = [
    { text: 'Agrovia', color: YESIL, bold: true, fontSize: 11 },
    { text: 'İşletme raporu', fontSize: 22, bold: true, margin: [0, 6, 0, 0] },
    { text: R.isletme, fontSize: 14, margin: [0, 2, 0, 0] },
    { text: `Tarih aralığı: ${R.aralik}   •   Hazırlanma: ${R.hazirlanma}`, color: GRI, margin: [0, 6, 0, 18] },
    { columns: ozet, columnGap: 18 },
    { text: 'İçindekiler: ' + R.bolumler.map((b) => b.baslik).join(' • ') + (R.finans ? '' : ' (finans bilgileri dahil edilmedi)'), color: GRI, margin: [0, 18, 0, 0] },
  ];
  for (const b of R.bolumler) {
    content.push({ text: b.baslik, style: 'h1', pageBreak: 'before' });
    for (const t of b.tablolar) content.push(...tabloDugumu(t));
  }
  return {
    pageSize: 'A4', pageOrientation: 'landscape', pageMargins: [28, 40, 28, 36],
    info: { title: `Agrovia işletme raporu – ${R.isletme}`, author: 'Agrovia', creator: 'Agrovia' },
    defaultStyle: { font: 'Roboto', fontSize: 7.5, lineHeight: 1.15 },
    header: (sayfa: number) => (sayfa === 1 ? null : { text: `${R.isletme}  •  ${R.aralik}`, margin: [28, 18, 28, 0], fontSize: 7, color: GRI }),
    footer: (sayfa: number, toplam: number) => ({ columns: [{ text: 'Agrovia işletme raporu', color: GRI }, { text: `Sayfa ${sayfa} / ${toplam}`, alignment: 'right', color: GRI }], margin: [28, 10, 28, 0], fontSize: 7 }),
    content,
    styles: {
      h1: { fontSize: 16, bold: true, color: YESIL, margin: [0, 0, 0, 6] },
      h2: { fontSize: 10.5, bold: true, margin: [0, 12, 0, 5] },
      th: { bold: true, color: '#111827' },
      not: { fontSize: 7, color: GRI, margin: [0, 4, 0, 0] },
      bos: { color: GRI, italics: true },
      ozetBas: { fontSize: 10, bold: true, color: YESIL, margin: [0, 0, 0, 4] },
    },
  };
}

const TABLO_CIZIM = {
  hLineWidth: (i: number, node: { table: { body: unknown[] } }) => (i === 0 || i === 1 || i === node.table.body.length ? 0.8 : 0.4),
  vLineWidth: () => 0,
  hLineColor: (i: number) => (i <= 1 ? '#9ca3af' : CIZGI),
  fillColor: (i: number) => (i === 0 ? '#eef3f0' : i % 2 === 0 ? ZEBRA : null),
  paddingLeft: () => 4, paddingRight: () => 4, paddingTop: () => 2.5, paddingBottom: () => 2.5,
};

async function base64(url: string): Promise<string> {
  const b = new Uint8Array(await (await fetch(url)).arrayBuffer());
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}

/** PDF baytlarını üretir (pdfmake ve yazı tipi ilk kullanımda yüklenir) */
export async function pdfUret(R: TamRapor): Promise<Blob> {
  const [{ default: pdfMake }, normal, kalin] = await Promise.all([
    import('pdfmake/build/pdfmake'),
    import('pdfmake/build/fonts/Roboto/Roboto-Regular.ttf?url').then((m) => base64(m.default)),
    import('pdfmake/build/fonts/Roboto/Roboto-Medium.ttf?url').then((m) => base64(m.default)),
  ]);
  pdfMake.addVirtualFileSystem({ 'Roboto-Regular.ttf': normal, 'Roboto-Medium.ttf': kalin });
  pdfMake.setFonts({ Roboto: { normal: 'Roboto-Regular.ttf', bold: 'Roboto-Medium.ttf', italics: 'Roboto-Regular.ttf', bolditalics: 'Roboto-Medium.ttf' } });
  pdfMake.setTableLayouts({ agrovia: TABLO_CIZIM });
  return pdfMake.createPdf(pdfBelge(R)).getBlob();
}

export function blobIndir(dosyaAdi: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = dosyaAdi;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
