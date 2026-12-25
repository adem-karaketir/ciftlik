/** Veteriner özeti PDF'i (Sürüm 5.24): A4 dikey, tek sütun. pdfmake ve yazı tipi pdfRapor.ts ile ortaktır, yalnız istenince iner. */
import { belgeUret } from './pdfRapor';
import { UYGULAMA_ALAN } from './adres';
import type { VetOzeti } from '../domain/vetOzet';

const KOYU = '#1B4426', GRI = '#6B7280', CIZGI = '#DDE5DF', MUREKKEP = '#1F2933';
const ikili = (L: [string, string][]) => ({ table: { widths: [120, '*'], body: L.map(([a, b]) => [{ text: a, color: GRI, margin: [0, 3, 0, 3] }, { text: b, bold: true, margin: [0, 3, 0, 3] }]) }, layout: 'ince' });
const bas = (t: string) => ({ text: t, fontSize: 13, bold: true, color: KOYU, margin: [0, 18, 0, 6] });

/** pdfmake belge tanımı (saf; birim testli) */
export function vetBelge(o: VetOzeti): Record<string, unknown> {
  return {
    pageSize: 'A4', pageMargins: [44, 44, 44, 48],
    info: { title: `Hayvan özeti ${o.kupe}`, author: 'Agrovia', creator: 'Agrovia' },
    defaultStyle: { font: 'Roboto', fontSize: 10.5, lineHeight: 1.2, color: MUREKKEP },
    footer: (s: number, n: number) => ({ margin: [44, 14, 44, 0], fontSize: 8, color: GRI, columns: [{ text: `Çiftçinin kayıtlarından hazırlandı • ${UYGULAMA_ALAN}` }, { text: `Sayfa ${s} / ${n}`, alignment: 'right' }] }),
    content: [
      { text: o.kupe + (o.isim ? '  ' + o.isim : ''), fontSize: 21, bold: true, color: KOYU },
      { text: `${o.isletme} • ${o.hazirlanma}`, color: GRI, margin: [0, 2, 0, 0] },
      ...(o.sikayet ? [bas('Şikâyet'), { text: o.sikayet, fontSize: 12 }] : []),
      bas('Hayvan'), ikili(o.bilgi),
      ...(o.durum.length ? [bas('Şu anki durum'), ikili(o.durum)] : []),
      bas('Aşı, tedavi ve üreme kayıtları (son 2 yıl)'),
      o.gecmis.length ? { table: { headerRows: 1, dontBreakRows: true, widths: [92, 130, '*'], body: [['Tarih', 'Kayıt', 'Ayrıntı'].map((t) => ({ text: t, color: '#FFFFFF', bold: true })), ...o.gecmis.map((g) => [g.tarih, g.is, g.ayrinti])] }, layout: 'agrovia' }
        : { text: 'Bu dönemde yazılmış kayıt yok.', color: GRI },
      ...(o.kalan ? [{ text: `${o.kalan} eski kayıt uygulamada duruyor.`, color: GRI, fontSize: 9, margin: [0, 6, 0, 0] }] : []),
      { canvas: [{ type: 'line', x1: 0, y1: 14, x2: 507, y2: 14, lineWidth: 0.5, lineColor: CIZGI }] },
    ],
  };
}
export const vetPdf = (o: VetOzeti): Promise<Blob> => belgeUret(vetBelge(o));
