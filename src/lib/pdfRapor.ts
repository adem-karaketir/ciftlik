import { dosyaIndir } from './dosyaIndir';
/**
 * Tam rapor PDF'i (Sürüm 4.31; tasarım Sürüm 4.32). pdfmake yalnız düğmeye basılınca yüklenir (ayrı parça); Türkçe harfler
 * için Roboto (normal + kalın) yazı tipi aynı anda indirilir. Sayfa A4 yatay. Kapak: logo, işletme adı, büyük özet kutuları,
 * süt grafiği ve sürü dağılımı, özet kartları. Her bölüm numaralı başlıkla yeni sayfada; tablolar koyu yeşil başlıklı,
 * şeritli; durumlar renkli (gebe yeşil, tedavide kırmızı…); eksi tutarlar kırmızı. Uzun tablolar sayfalara bölünür,
 * başlık satırı her sayfada tekrarlanır.
 */
import type { Hucre } from './csv';
import { nf } from './format';
import { UYGULAMA_ALAN } from './adres';
import type { Tablo, TamRapor } from '../domain/raporTablo';

const KOYU = '#1B4426', YESIL = '#2E6B3A', CANLI = '#4C9A2A', ACIK = '#E2EEE3', ZEMIN = '#F4F8F5', ALTIN = '#C8963E';
const MUREKKEP = '#1F2933', GRI = '#6B7280', CIZGI = '#DDE5DF', KIRMIZI = '#B42318', AMBER = '#B7791F';
const SAYFA_G = 842, SAYFA_Y = 595, KENAR = 32;
const GENISLIK = SAYFA_G - 2 * KENAR;

const tarih = (d: Date) => `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
/** Hücreyi PDF'te yazılacak metne çevirir (TL sütunlarında 2, litre/kg'da 1 ondalık; tam sayıda ondalık yok) */
export function pdfHucre(v: Hucre, baslik = ''): string {
  if (v == null || v === '') return '';
  if (v instanceof Date) return tarih(v);
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return '';
    if (/%/.test(baslik)) return nf(v, 1);
    if (/kg\/gün/.test(baslik)) return nf(v, 2);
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
  // pdfmake her sütuna 5+5 iç boşluk ekler; genişlikler bu boşluk hariçtir
  const sigar = GENISLIK - basliklar.length * 10 - 2;
  if (W.reduce((t, w) => t + w, 0) <= sigar) return W;
  let alt = 0, ust = Math.max(...W);
  for (let k = 0; k < 30; k++) { const o = (alt + ust) / 2; if (W.reduce((t, w) => t + Math.min(w, o), 0) > sigar) ust = o; else alt = o; }
  return W.map((w) => Math.floor(Math.min(w, alt)));
}

type Dugum = Record<string, unknown>;

/** Duruma göre yazı rengi (rozet gibi) */
function hucreRengi(baslik: string, metin: string, ham: Hucre): Dugum {
  if (typeof ham === 'number') {
    if (/^Net/.test(baslik)) return { color: ham >= 0 ? YESIL : KIRMIZI, bold: true };
    if (ham < 0) return { color: KIRMIZI };
    return {};
  }
  if (baslik === 'Durum') return metin === 'Aktif' ? { color: YESIL } : metin === 'Öldü' ? { color: KIRMIZI, bold: true } : { color: AMBER, bold: true };
  if (baslik === 'Sağlık') return metin === 'Tedavide' ? { color: KIRMIZI, bold: true } : metin === 'Bekleme' ? { color: AMBER, bold: true } : { color: GRI };
  if (baslik === 'Üreme durumu' || baslik === 'Sonuç') return /^Gebe(,|$)/.test(metin) ? { color: YESIL, bold: true } : /sorunlu|Gebe değil|Tutmadı|öldü|Ölü/.test(metin) ? { color: KIRMIZI } : {};
  if (baslik === 'Süt durumu') return metin === 'Kuru' ? { color: AMBER } : {};
  if (/gecikti/.test(metin)) return { color: KIRMIZI, bold: true };
  return {};
}
const TOPLAM_SATIR = /^(Toplam|Devreden|Dönem sonu bakiye)$/;

function tabloDugumu(t: Tablo): Dugum[] {
  const S = t.pdf ?? t.basliklar.map((_, i) => i);
  const bas = S.map((i) => t.basliklar[i]);
  const metin = t.satirlar.map((r) => S.map((i) => pdfHucre(r[i], t.basliklar[i])));
  const sayisal = S.map((i) => t.satirlar.length > 0 && t.satirlar.every((r) => r[i] == null || r[i] === '' || typeof r[i] === 'number'));
  const ad = { columns: [{ width: 4, canvas: [{ type: 'rect', x: 0, y: 1, w: 3, h: 11, r: 1.5, color: CANLI }] }, { text: t.baslik, style: 'h2', margin: [6, 0, 0, 0] },
    { text: t.satirlar.length ? `${t.satirlar.length} satır` : '', width: 'auto', color: GRI, fontSize: 7, margin: [0, 3, 0, 0] }], margin: [0, 14, 0, 6] };
  if (!t.satirlar.length) return [ad, { table: { widths: ['*'], body: [[{ text: t.bos ?? 'Kayıt yok.', color: GRI, margin: [8, 6, 8, 6] }]] }, layout: 'kutu' }];
  const out: Dugum[] = [ad, {
    table: {
      headerRows: 1, dontBreakRows: true, widths: sutunGenislik(bas, metin),
      body: [bas.map((b, j) => ({ text: b, style: 'th', alignment: sayisal[j] ? 'right' : 'left' })),
        ...metin.map((r, i) => {
          const ham = S.map((k) => t.satirlar[i][k]);
          const toplam = r.some((c) => TOPLAM_SATIR.test(c));
          return r.map((c, j) => ({ text: c, alignment: sayisal[j] ? 'right' : 'left', ...hucreRengi(bas[j], c, ham[j]), ...(toplam ? { bold: true, fillColor: ACIK } : {}) }));
        })],
    },
    layout: 'agrovia',
  }];
  if (t.not) out.push({ text: t.not, style: 'not' });
  return out;
}

/* ---------------- Grafikler (pdfmake çizimi) ---------------- */
const yuvarla = (n: number) => { if (n <= 0) return 1; const k = 10 ** Math.floor(Math.log10(n)); return Math.ceil(n / k / (n / k > 5 ? 2 : 0.5)) * k * (n / k > 5 ? 2 : 0.5); };
function lejant(L: { ad: string; renk: string }[]): Dugum {
  return { columns: L.map((x) => ({ width: 'auto', columns: [{ width: 9, canvas: [{ type: 'rect', x: 0, y: 1.5, w: 7, h: 7, r: 1.5, color: x.renk }] }, { width: 'auto', text: x.ad, color: GRI, fontSize: 7 }], columnGap: 2 })), columnGap: 12, margin: [0, 6, 0, 0] };
}
/** Sütun grafiği: genişlik W, yükseklik H; etiketler altta (çoksa aralıklı) */
export function sutunGrafik(etiket: string[], seriler: { ad: string; renk: string; veri: (number | null)[] }[], W: number, H = 120, birim = ''): Dugum {
  const n = Math.max(1, etiket.length);
  const enBuyuk = yuvarla(Math.max(0, ...seriler.flatMap((s) => s.veri.map((v) => v ?? 0))));
  const slot = W / n, bw = Math.max(1.5, Math.min(22, (slot * 0.72) / seriler.length));
  const cizim: Dugum[] = [0, 0.5, 1].map((o) => ({ type: 'line', x1: 0, y1: H - o * H, x2: W, y2: H - o * H, lineWidth: o === 0 ? 0.8 : 0.4, lineColor: o === 0 ? '#9CA3AF' : CIZGI, ...(o ? { dash: { length: 2, space: 2 } } : {}) }));
  seriler.forEach((s, si) => s.veri.forEach((v, i) => {
    if (!v || v <= 0) return;
    const h = (v / enBuyuk) * H, x = i * slot + (slot - bw * seriler.length) / 2 + si * bw;
    cizim.push({ type: 'rect', x, y: H - h, w: bw - (seriler.length > 1 ? 1 : 0), h, r: Math.min(2, bw / 3), color: s.renk });
  }));
  const adim = Math.ceil(n / 14);
  const fmt = (v: number) => nf(v) + birim;
  return { stack: [
    { columns: [{ text: fmt(enBuyuk), color: GRI, fontSize: 6.5 }, { text: '', width: '*' }], margin: [0, 0, 0, 2] },
    { canvas: cizim },
    { columns: etiket.map((e, i) => ({ width: slot, text: i % adim === 0 ? e : '', alignment: 'center', fontSize: 6, color: GRI })), columnGap: 0, margin: [0, 3, 0, 0] },
    ...(seriler.length > 1 ? [lejant(seriler)] : []),
  ] };
}

const SURU_RENK = [KOYU, CANLI, ALTIN, '#5B8DB8', '#A3B18A'];
function suruCubugu(S: { k: string; n: number }[], W: number): Dugum {
  const top = S.reduce((t, x) => t + x.n, 0) || 1;
  let x = 0;
  const cizim: Dugum[] = [{ type: 'rect', x: 0, y: 0, w: W, h: 16, r: 4, color: '#EEF2EF' }];
  S.forEach((s, i) => { if (!s.n) return; const w = (s.n / top) * W; cizim.push({ type: 'rect', x, y: 0, w: Math.max(1, w - 1), h: 16, r: 3, color: SURU_RENK[i % 5] }); x += w; });
  return { stack: [{ canvas: cizim }, lejant(S.filter((s) => s.n).map((s, i) => ({ ad: `${s.k} ${s.n}`, renk: SURU_RENK[S.indexOf(s) % 5] ?? SURU_RENK[i % 5] })))] };
}

/** Başlıklı, ince çerçeveli kart */
function kart(icerik: Dugum[], baslik?: string): Dugum {
  return { table: { widths: ['*'], body: [[{ stack: [...(baslik ? [{ text: baslik, style: 'kartBas' }] : []), ...icerik], margin: [10, 9, 10, 10] }]] }, layout: 'kutu' };
}

function bolumBasligi(no: number, b: { baslik: string; aciklama: string }): Dugum {
  return { pageBreak: 'before', stack: [
    { columns: [
      { width: 34, stack: [{ canvas: [{ type: 'rect', x: 0, y: 0, w: 30, h: 30, r: 7, color: YESIL }] }, { text: String(no).padStart(2, '0'), color: '#FFFFFF', bold: true, fontSize: 12, alignment: 'center', width: 30, margin: [0, -22, 0, 0] }] },
      { stack: [{ text: b.baslik, fontSize: 19, bold: true, color: KOYU }, { text: b.aciklama, color: GRI, fontSize: 8.5, margin: [0, 1, 0, 0] }], margin: [6, -1, 0, 0] },
    ] },
    { canvas: [{ type: 'line', x1: 0, y1: 0, x2: GENISLIK, y2: 0, lineWidth: 0.6, lineColor: CIZGI }, { type: 'line', x1: 0, y1: 0, x2: 60, y2: 0, lineWidth: 2.4, lineColor: CANLI }], margin: [0, 10, 0, 2] },
  ] };
}

/** pdfmake belge tanımı (saf; birim testli). logo: PNG/JPEG data adresi (yoksa yazıyla) */
export function pdfBelge(R: TamRapor, logo?: string): Record<string, unknown> {
  const kartG = (GENISLIK - 3 * 12) / 4;
  const buyukKutular = { columns: R.kartlar.map((k, i) => ({ width: kartG, table: { widths: ['*'], body: [[{ stack: [
    { text: k.etiket.toLocaleUpperCase('tr-TR'), fontSize: 7, bold: true, color: i === 0 ? '#CFE3D3' : GRI, characterSpacing: 0.6 },
    { text: k.deger, fontSize: 21, bold: true, color: i === 0 ? '#FFFFFF' : /zarar/.test(k.etiket) ? KIRMIZI : KOYU, margin: [0, 4, 0, 2] },
    { text: k.alt, fontSize: 7.5, color: i === 0 ? '#CFE3D3' : GRI },
  ], margin: [12, 10, 12, 11], fillColor: i === 0 ? KOYU : ZEMIN }]] }, layout: i === 0 ? 'bos' : 'kutu' })), columnGap: 12, margin: [0, 18, 0, 0] };

  const solG = GENISLIK * 0.62 - 6, sagG = GENISLIK - solG - 12;
  const sut = R.grafik.sut;
  const ozetKartlari = { columns: R.ozet.map((g) => ({ width: '*', table: { widths: [2.5, '*'], body: [[{ text: '', fillColor: CANLI }, { stack: [{ text: g.baslik, style: 'kartBas' },
    { table: { widths: ['*', 'auto'], body: g.satirlar.map(([a, b]) => [{ text: a, color: GRI, margin: [0, 1.5, 0, 1.5] }, { text: b, bold: true, alignment: 'right', color: MUREKKEP, margin: [0, 1.5, 0, 1.5] }]) }, layout: 'ince' }], margin: [8, 8, 8, 8], fillColor: ZEMIN }]] }, layout: 'bos' })), columnGap: 10, margin: [0, 14, 0, 0] };

  const content: Dugum[] = [
    { columns: [
      logo ? { image: logo, width: 112 } : { text: 'Agrovia', fontSize: 26, bold: true, color: YESIL, width: 150 },
      { stack: [
        { text: 'İŞLETME RAPORU', fontSize: 9, bold: true, color: CANLI, characterSpacing: 2.5 },
        { text: R.isletme, fontSize: 25, bold: true, color: KOYU, margin: [0, 3, 0, 4] },
        { text: [{ text: 'Dönem  ', color: GRI }, { text: R.aralik, bold: true, color: MUREKKEP }, { text: '      Hazırlanma  ', color: GRI }, { text: R.hazirlanma, color: MUREKKEP }], fontSize: 8.5 },
        { text: R.bolumler.map((b, i) => `${String(i + 1).padStart(2, '0')}  ${b.baslik}`).join('       '), fontSize: 7.5, color: GRI, margin: [0, 8, 0, 0] },
      ], margin: [24, 8, 0, 0] },
    ] },
    buyukKutular,
    { columns: [
      { width: solG, stack: [kart([sut.deger.some((v) => v) ? sutunGrafik(sut.etiket, [{ ad: 'Üretim', renk: CANLI, veri: sut.deger }], solG - 20, 92, ' L') : { text: 'Bu dönemde süt kaydı yok.', color: GRI }], `Süt üretimi (${sut.ayBazli ? 'aylık' : 'günlük'}, litre)`)] },
      { width: sagG, stack: [kart([suruCubugu(R.grafik.suru, sagG - 20)], 'Sürü dağılımı')] },
    ], columnGap: 12, margin: [0, 14, 0, 0] },
    ozetKartlari,
    ...(R.finans ? [] : [{ text: 'Bu raporda finans bilgileri (gelir, gider, tutarlar) yer almaz.', color: GRI, fontSize: 7.5, margin: [0, 10, 0, 0] }]),
  ];
  R.bolumler.forEach((b, i) => {
    content.push(bolumBasligi(i + 1, b));
    if (b.baslik === 'Süt' && sut.deger.some((v) => v)) content.push({ margin: [0, 10, 0, 0], ...kart([sutunGrafik(sut.etiket, [{ ad: 'Üretim', renk: CANLI, veri: sut.deger }], GENISLIK - 20, 110, ' L')], `Süt üretimi (${sut.ayBazli ? 'aylık' : 'günlük'}, litre)`) });
    if (b.baslik === 'Finans' && R.grafik.finans) {
      const f = R.grafik.finans;
      content.push({ margin: [0, 10, 0, 0], ...kart([sutunGrafik(f.etiket, [{ ad: 'Gelir', renk: CANLI, veri: f.gelir }, { ad: 'Gider', renk: ALTIN, veri: f.gider }], GENISLIK - 20, 110, ' ₺')], 'Aylık gelir ve gider') });
    }
    for (const t of b.tablolar) content.push(...tabloDugumu(t));
  });
  return {
    pageSize: 'A4', pageOrientation: 'landscape', pageMargins: [KENAR, 46, KENAR, 40],
    info: { title: `Agrovia işletme raporu – ${R.isletme}`, author: 'Agrovia', creator: 'Agrovia', subject: R.aralik },
    defaultStyle: { font: 'Roboto', fontSize: 7.5, lineHeight: 1.15, color: MUREKKEP },
    background: (sayfa: number) => ({ canvas: [
      { type: 'rect', x: 0, y: 0, w: SAYFA_G, h: sayfa === 1 ? 7 : 4, color: YESIL },
      { type: 'rect', x: SAYFA_G - 140, y: 0, w: 140, h: sayfa === 1 ? 7 : 4, color: ALTIN },
      ...(sayfa === 1 ? [{ type: 'rect', x: 0, y: SAYFA_Y - 30, w: SAYFA_G, h: 30, color: ZEMIN }] : []),
    ] }),
    header: (sayfa: number) => (sayfa === 1 ? null : { margin: [KENAR, 16, KENAR, 0], stack: [
      { columns: [{ text: [{ text: 'Agrovia', bold: true, color: YESIL }, { text: '   İşletme raporu', color: GRI }] }, { text: [{ text: R.isletme, bold: true, color: MUREKKEP }, { text: `   ${R.aralik}`, color: GRI }], alignment: 'right' }], fontSize: 7.5 },
      { canvas: [{ type: 'line', x1: 0, y1: 5, x2: GENISLIK, y2: 5, lineWidth: 0.5, lineColor: CIZGI }] },
    ] }),
    footer: (sayfa: number, toplam: number) => ({ margin: [KENAR, 12, KENAR, 0], fontSize: 7, columns: [
      { text: sayfa === 1 ? `Agrovia • akıllı çiftlik yönetimi • ${UYGULAMA_ALAN}` : 'Agrovia ile hazırlandı', color: GRI },
      { text: [{ text: 'Sayfa ', color: GRI }, { text: String(sayfa), bold: true, color: YESIL }, { text: ` / ${toplam}`, color: GRI }], alignment: 'right' },
    ] }),
    content,
    styles: {
      h2: { fontSize: 11, bold: true, color: KOYU },
      th: { bold: true, color: '#FFFFFF', fontSize: 7.5 },
      not: { fontSize: 7, color: GRI, margin: [0, 5, 0, 0] },
      kartBas: { fontSize: 9, bold: true, color: KOYU, margin: [0, 0, 0, 6] },
    },
  };
}

const TABLOLAR = {
  agrovia: {
    hLineWidth: (i: number, node: { table: { body: unknown[] } }) => (i === 0 || i === 1 ? 0 : i === node.table.body.length ? 0.8 : 0.4),
    vLineWidth: () => 0,
    hLineColor: (i: number, node: { table: { body: unknown[] } }) => (i === node.table.body.length ? YESIL : CIZGI),
    fillColor: (i: number) => (i === 0 ? KOYU : i % 2 === 0 ? ZEMIN : null),
    paddingLeft: () => 5, paddingRight: () => 5, paddingTop: (i: number) => (i === 0 ? 5 : 3), paddingBottom: (i: number) => (i === 0 ? 5 : 3),
  },
  kutu: { hLineWidth: () => 0.6, vLineWidth: () => 0.6, hLineColor: () => CIZGI, vLineColor: () => CIZGI, paddingLeft: () => 0, paddingRight: () => 0, paddingTop: () => 0, paddingBottom: () => 0 },
  bos: { hLineWidth: () => 0, vLineWidth: () => 0, paddingLeft: () => 0, paddingRight: () => 0, paddingTop: () => 0, paddingBottom: () => 0 },
  ince: { hLineWidth: (i: number, node: { table: { body: unknown[] } }) => (i === 0 || i === node.table.body.length ? 0 : 0.4), vLineWidth: () => 0, hLineColor: () => CIZGI, paddingLeft: () => 0, paddingRight: () => 0, paddingTop: () => 0, paddingBottom: () => 0 },
};

async function base64(url: string): Promise<string> {
  const b = new Uint8Array(await (await fetch(url)).arrayBuffer());
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
}

/** Logoyu (webp) PDF'in okuyabileceği JPEG'e çevirir; olmazsa yazıyla devam edilir */
async function logoGetir(): Promise<string | undefined> {
  try {
    const bmp = await createImageBitmap(await (await fetch('/brand/agrovia-logo.webp')).blob());
    const c = document.createElement('canvas');
    c.width = 450; c.height = Math.round((bmp.height / bmp.width) * 450);
    const g = c.getContext('2d')!;
    g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.9);
  } catch { return undefined; }
}

/** PDF baytlarını üretir (pdfmake ve yazı tipi ilk kullanımda yüklenir) */
async function pdfMakeYukle() {
  const [{ default: pdfMake }, normal, kalin] = await Promise.all([
    import('pdfmake/build/pdfmake'),
    import('pdfmake/build/fonts/Roboto/Roboto-Regular.ttf?url').then((m) => base64(m.default)),
    import('pdfmake/build/fonts/Roboto/Roboto-Medium.ttf?url').then((m) => base64(m.default)),
  ]);
  pdfMake.addVirtualFileSystem({ 'Roboto-Regular.ttf': normal, 'Roboto-Medium.ttf': kalin });
  pdfMake.setFonts({ Roboto: { normal: 'Roboto-Regular.ttf', bold: 'Roboto-Medium.ttf', italics: 'Roboto-Regular.ttf', bolditalics: 'Roboto-Medium.ttf' } });
  pdfMake.setTableLayouts(TABLOLAR);
  return pdfMake;
}
export async function pdfUret(R: TamRapor): Promise<Blob> {
  const [pdfMake, logo] = await Promise.all([pdfMakeYukle(), logoGetir()]);
  return pdfMake.createPdf(pdfBelge(R, logo)).getBlob();
}
/** Hazır belge tanımından PDF (Sürüm 5.24: veteriner özeti) */
export async function belgeUret(belge: Record<string, unknown>): Promise<Blob> {
  return (await pdfMakeYukle()).createPdf(belge).getBlob();
}

export function blobIndir(dosyaAdi: string, blob: Blob) {
  dosyaIndir(dosyaAdi, blob, 2000);
}
