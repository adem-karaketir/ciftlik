/**
 * Excel (.xlsx) ve CSV okuma (Sürüm 4.11) – dış kütüphane olmadan.
 * ZIP içinden sayfalar okunur (sıkıştırmasız veya "deflate"; tarayıcının DecompressionStream'i ile). Hücre değerleri
 * metin veya sayı olarak döner (formüllerin son hesaplanan değeri). Tarih biçimleri çevrilmez (açılış şablonunda tarih yok).
 * Excel, LibreOffice, Google E-Tablolar ve WPS'in kaydettiği dosyalar okunur. Eski .xls ve şifreli dosyalar açık mesajla reddedilir.
 */
export type OkunanHucre = string | number | null;
export interface OkunanSayfa { ad: string; satirlar: OkunanHucre[][] }

/** Kullanıcıya gösterilecek okuma hatası */
export class DosyaHatasi extends Error {}

const metin = new TextDecoder('utf-8');

interface ZipGirdi { ad: string; yontem: number; boy: number; ofset: number; sifreli: boolean }

function zipListesi(b: Uint8Array): ZipGirdi[] {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let son = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { son = i; break; }
  if (son < 0) throw new DosyaHatasi('Dosya açılamadı: Excel dosyası bozuk veya eksik inmiş görünüyor.');
  const adet = v.getUint16(son + 10, true);
  let p = v.getUint32(son + 16, true);
  const L: ZipGirdi[] = [];
  for (let k = 0; k < adet; k++) {
    if (p + 46 > b.length || v.getUint32(p, true) !== 0x02014b50) throw new DosyaHatasi('Dosya açılamadı: Excel dosyası bozuk görünüyor.');
    const bayrak = v.getUint16(p + 8, true), yontem = v.getUint16(p + 10, true), boy = v.getUint32(p + 20, true);
    const adBoy = v.getUint16(p + 28, true), ekBoy = v.getUint16(p + 30, true), notBoy = v.getUint16(p + 32, true), ofset = v.getUint32(p + 42, true);
    L.push({ ad: metin.decode(b.subarray(p + 46, p + 46 + adBoy)), yontem, boy, ofset, sifreli: (bayrak & 1) === 1 });
    p += 46 + adBoy + ekBoy + notBoy;
  }
  return L;
}

async function ac(b: Uint8Array, g: ZipGirdi): Promise<Uint8Array> {
  if (g.sifreli) throw new DosyaHatasi('Dosya şifreli. Excel\'de şifreyi kaldırıp yeniden kaydedin.');
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (v.getUint32(g.ofset, true) !== 0x04034b50) throw new DosyaHatasi('Dosya açılamadı: Excel dosyası bozuk görünüyor.');
  const bas = g.ofset + 30 + v.getUint16(g.ofset + 26, true) + v.getUint16(g.ofset + 28, true);
  const veri = b.subarray(bas, bas + g.boy);
  if (g.yontem === 0) return veri;
  if (g.yontem !== 8) throw new DosyaHatasi('Dosya bu biçimde sıkıştırılmış; Excel\'de "Farklı kaydet › Excel Çalışma Kitabı (.xlsx)" ile yeniden kaydedin.');
  if (typeof DecompressionStream === 'undefined') throw new DosyaHatasi('Bu tarayıcı Excel dosyasını açamıyor. Telefonun tarayıcısını güncelleyin veya bilgisayardan deneyin.');
  const akis = new Blob([veri as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(akis).arrayBuffer());
}

const VARLIK: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
export const xmlCoz = (s: string) => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, e: string) =>
  e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : VARLIK[e.toLowerCase()]);
/** <t> etiketlerinin metni (zengin metin parçaları birleşir; fonetik <rPh> atılır) */
const tMetni = (x: string) => {
  const temiz = x.replace(/<(?:\w+:)?rPh\b[\s\S]*?<\/(?:\w+:)?rPh>/g, '');
  let s = '';
  for (const m of temiz.matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>/g)) s += m[1];
  return xmlCoz(s);
};
const ozellik = (bas: string, ad: string) => { const m = new RegExp(`\\s${ad}="([^"]*)"`).exec(bas); return m ? xmlCoz(m[1]) : undefined; };
const sutunNo = (ref: string) => { const m = /^([A-Z]+)/.exec(ref); if (!m) return -1; let n = 0; for (const c of m[1]) n = n * 26 + c.charCodeAt(0) - 64; return n - 1; };

/** Sayfa XML'inden satırlar (sharedStrings: paylaşılan metinler) */
export function sayfaOku(xml: string, paylasilan: string[]): OkunanHucre[][] {
  const satirlar: OkunanHucre[][] = [];
  let sonSatir = 0;
  for (const rm of xml.matchAll(/<(?:\w+:)?row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?row>)/g)) {
    const rAd = ozellik(rm[1], 'r');
    const rNo = rAd ? Number(rAd) : sonSatir + 1;
    sonSatir = rNo;
    const L: OkunanHucre[] = [];
    let sonSutun = -1;
    for (const cm of (rm[2] ?? '').matchAll(/<(?:\w+:)?c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g)) {
      const ref = ozellik(cm[1], 'r');
      const c = ref ? sutunNo(ref) : sonSutun + 1;
      sonSutun = c;
      const t = ozellik(cm[1], 't') ?? 'n';
      const ic = cm[2] ?? '';
      const vm = /<(?:\w+:)?v(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?v>/.exec(ic);
      const v = vm ? xmlCoz(vm[1]) : undefined;
      let d: OkunanHucre = null;
      if (t === 's') d = v != null ? paylasilan[Number(v)] ?? null : null;
      else if (t === 'inlineStr') d = tMetni(ic);
      else if (t === 'str') d = v ?? null;
      else if (t === 'b') d = v === '1' ? 'DOĞRU' : 'YANLIŞ';
      else if (t === 'e') d = null;
      else if (v != null && v.trim() !== '') { const n = Number(v); d = Number.isFinite(n) ? n : v; }
      if (c >= 0 && c < 200) L[c] = d;
    }
    for (let i = 0; i < L.length; i++) if (L[i] === undefined) L[i] = null;
    if (rNo >= 1 && rNo <= 100000) satirlar[rNo - 1] = L;
  }
  for (let i = 0; i < satirlar.length; i++) if (!satirlar[i]) satirlar[i] = [];
  return satirlar;
}

/** CSV / sekmeli metin (Excel'in "CSV" kaydı, ; veya , veya sekme ayraçlı, tırnaklı alanlar) */
export function csvOku(s: string): OkunanHucre[][] {
  s = s.replace(/^\uFEFF/, '');
  const ilk = s.split(/\r?\n/, 1)[0] ?? '';
  const say = (c: string) => ilk.split(c).length - 1;
  const ayrac = say('\t') > 0 ? '\t' : say(';') >= say(',') ? ';' : ',';
  const out: OkunanHucre[][] = [];
  let satir: OkunanHucre[] = [], alan = '', tirnak = false;
  const bitir = () => { const t = alan.trim(); satir.push(t === '' ? null : t); alan = ''; };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (tirnak) {
      if (c === '"') { if (s[i + 1] === '"') { alan += '"'; i++; } else tirnak = false; } else alan += c;
    } else if (c === '"' && alan.trim() === '') { alan = ''; tirnak = true; }
    else if (c === ayrac) bitir();
    else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; bitir(); out.push(satir); satir = []; }
    else alan += c;
  }
  if (alan !== '' || satir.length) { bitir(); out.push(satir); }
  return out;
}

/** Dosyanın baytlarından sayfalar. dosyaAdi yalnız CSV'yi tanımak için kullanılır. */
export async function tabloOku(veri: ArrayBuffer | Uint8Array, dosyaAdi = ''): Promise<OkunanSayfa[]> {
  const b = veri instanceof Uint8Array ? veri : new Uint8Array(veri);
  if (!b.length) throw new DosyaHatasi('Dosya boş.');
  if (b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0) {
    throw new DosyaHatasi('Bu dosya eski Excel biçiminde (.xls) ya da şifreli. Excel\'de "Farklı kaydet › Excel Çalışma Kitabı (.xlsx)" ile kaydedip yeniden yükleyin.');
  }
  if (!(b[0] === 0x50 && b[1] === 0x4b)) {
    if (/\.(csv|txt|tsv)$/i.test(dosyaAdi) || !b.subarray(0, 512).some((x) => x === 0)) {
      return [{ ad: dosyaAdi.replace(/\.[^.]+$/, '') || 'Sayfa', satirlar: csvOku(metin.decode(b)) }];
    }
    throw new DosyaHatasi('Dosya Excel (.xlsx) dosyası değil. İndirdiğiniz şablonu doldurup yükleyin.');
  }
  const L = zipListesi(b);
  const bul = (ad: string) => L.find((g) => g.ad.replace(/^\//, '').toLowerCase() === ad.toLowerCase());
  const oku = async (ad: string) => { const g = bul(ad); return g ? metin.decode(await ac(b, g)) : null; };
  const kitap = await oku('xl/workbook.xml');
  if (kitap == null) throw new DosyaHatasi(bul('word/document.xml') ? 'Bu bir Word dosyası; Excel şablonunu yükleyin.' : 'Dosya Excel (.xlsx) dosyası değil. İndirdiğiniz şablonu doldurup yükleyin.');
  const iliski = (await oku('xl/_rels/workbook.xml.rels')) ?? '';
  const hedef = new Map<string, string>();
  for (const m of iliski.matchAll(/<(?:\w+:)?Relationship\b([^>]*)\/?>/g)) {
    const id = ozellik(m[1], 'Id'), t = ozellik(m[1], 'Target');
    if (id && t) hedef.set(id, t.startsWith('/') ? t.slice(1) : 'xl/' + t.replace(/^\.\//, ''));
  }
  const paylasilanXml = await oku('xl/sharedStrings.xml');
  const paylasilan = paylasilanXml ? [...paylasilanXml.matchAll(/<(?:\w+:)?si\b[^>]*>([\s\S]*?)<\/(?:\w+:)?si>/g)].map((m) => tMetni(m[1])) : [];
  const sayfalar: OkunanSayfa[] = [];
  for (const m of kitap.matchAll(/<(?:\w+:)?sheet\b([^>]*)\/?>/g)) {
    const ad = ozellik(m[1], 'name') ?? 'Sayfa';
    const id = ozellik(m[1], 'r:id') ?? [...m[1].matchAll(/\s[\w]+:id="([^"]*)"/g)][0]?.[1];
    const yol = id ? hedef.get(id) : undefined;
    const xml = yol ? await oku(yol.replace(/\/[^/]+\/\.\.\//g, '/')) : null;
    if (xml != null) sayfalar.push({ ad, satirlar: sayfaOku(xml, paylasilan) });
  }
  if (!sayfalar.length) throw new DosyaHatasi('Dosyada okunabilir sayfa bulunamadı.');
  return sayfalar;
}
