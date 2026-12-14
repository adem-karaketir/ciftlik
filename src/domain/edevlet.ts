/**
 * e-Devlet "Küpe ile Büyükbaş Hayvan Sorgulama" sonucundan bilgi okuma (Sürüm 3.54; Bölüm 7.2).
 * Uygulama e-Devlet'e kendisi bağlanmaz: kullanıcı sorgu sonucunu kendi telefonunda kopyalar, buraya yapıştırır.
 * Kopyalanan metin tarayıcıya göre "etiket<TAB>değer" veya "etiket<satır>değer" biçiminde gelir; ikisi de okunur.
 */
import { IRKLAR_LISTE } from './irk.js';

export const EDEVLET_SORGU_URL = 'https://www.turkiye.gov.tr/gtvh-kupe-ile-buyukbas-hayvan-sorgulama';

export interface EdevletAsi { tarih: Date; grup: string }
export interface EdevletHayvan {
  kupe?: string;
  dob?: Date;
  /** Uygulamadaki ırk listesine eşlenmiş ad (yoksa e-Devlet'teki yazılış) */
  irk?: string;
  tur?: string;
  cins?: 'D' | 'E';
  durum?: string;
  asilar: EdevletAsi[];
}

const TARIH = /(\d{1,2})[./-](\d{1,2})[./-](\d{4})/;

export function tarihOku(s: string): Date | undefined {
  const m = TARIH.exec(s);
  if (!m) return undefined;
  const g = +m[1], a = +m[2], y = +m[3];
  if (a < 1 || a > 12 || g < 1 || g > 31 || y < 1950 || y > 2100) return undefined;
  const d = new Date(y, a - 1, g);
  return d.getMonth() === a - 1 ? d : undefined;
}

/** Etiketten sonraki değer: aynı satırda (sekme, iki nokta, boşluk) ya da bir sonraki dolu satırda */
function deger(metin: string, etiketler: string[]): string | undefined {
  for (const e of etiketler) {
    const r = new RegExp('(?:^|\\n)[ \\t]*' + e + '[ \\t]*:?[ \\t]*(?:\\n[ \\t]*)*([^\\n]*\\S)', 'iu');
    const m = r.exec(metin);
    if (m) return m[1].trim();
  }
  return undefined;
}

const kucuk = (s: string) => s.trim().toLocaleLowerCase('tr-TR');

/** e-Devlet'teki ırk yazılışını uygulamadaki listeye eşler (ör. "SİMENTAL" → "Simental", "Holştayn" → "Holstein") */
const IRK_ES: [RegExp, string][] = [
  [/hol[sş]t?ayn|holstein|siyah alaca/, 'Holstein'],
  [/simental|simmental/, 'Simental'],
  [/montofon|esmer|brown swiss/, 'Montofon (Esmer)'],
  [/jersey|jersi/, 'Jersey'],
  [/yerli kara/, 'Yerli Kara'],
  [/angus/, 'Angus'],
  [/[sş]arole|charolais/, 'Şarole'],
  [/limuzin|limousin/, 'Limuzin'],
  [/boz [ıi]rk/, 'Boz Irk'],
  [/do[gğ]u anadolu k[ıi]rm[ıi]z[ıi]s[ıi]/, 'Doğu Anadolu Kırmızısı'],
  [/g[uü]ney anadolu k[ıi]rm[ıi]z[ıi]s[ıi]/, 'Güney Anadolu Kırmızısı'],
  [/melez|k[ıi]rma/, 'Melez'],
];

export function irkEsle(s: string): string {
  const k = kucuk(s).replace(/\s+/g, ' ');
  for (const [r, ad] of IRK_ES) if (r.test(k)) return ad;
  const tam = IRKLAR_LISTE.find((x) => kucuk(x) === k);
  if (tam) return tam;
  // Listede yoksa baş harfleri büyük olarak aynen alınır
  return k.replace(/(^|\s)(\p{L})/gu, (_, b: string, h: string) => b + h.toLocaleUpperCase('tr-TR'));
}

/** Sürüm 4.16: bir satırın içinde bilinen bir ırk adı geçiyorsa listedeki adı; yoksa undefined */
export function irkBul(satir: string): string | undefined {
  const k = kucuk(satir).replace(/\s+/g, ' ');
  for (const [r, ad] of IRK_ES) if (r.test(k)) return ad;
  return IRKLAR_LISTE.find((x) => k.includes(kucuk(x)));
}

/** Yapıştırılan metni okur. Küpe veya doğum tarihi bulunamazsa null döner. */
export function edevletOku(metin: string): EdevletHayvan | null {
  const t = metin.replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ');
  const sonuc: EdevletHayvan = { asilar: [] };

  const kupe = deger(t, ['Küpe No', 'Küpe Numarası', 'KÜPE NO']);
  const kupeM = kupe && /TR[\s-]*\d[\d\s]{5,}/i.exec(kupe);
  if (kupeM) sonuc.kupe = kupeM[0].replace(/[\s-]/g, '').toUpperCase();

  const dob = deger(t, ['Doğum Tarihi', 'DOĞUM TARİHİ']);
  if (dob) sonuc.dob = tarihOku(dob);

  const irk = deger(t, ['Irkı', 'IRKI', 'Irki', 'Irk']);
  if (irk && !TARIH.test(irk)) sonuc.irk = irkEsle(irk);

  const tur = deger(t, ['Türü', 'TÜRÜ']);
  if (tur) sonuc.tur = tur;

  const cins = deger(t, ['Cinsiyeti', 'CİNSİYETİ', 'Cinsiyet']);
  if (cins) {
    const c = kucuk(cins);
    if (/^di[sş]i/.test(c)) sonuc.cins = 'D';
    else if (/^erkek/.test(c)) sonuc.cins = 'E';
  }

  const durum = deger(t, ['Durumu', 'DURUMU']);
  if (durum) sonuc.durum = durum;

  // Aşı tablosu: "Aşı Grubu" başlığından sonra her satırda tarih + aşı adı
  const bas = t.search(/Aşı\s+Grubu|AŞI\s+GRUBU|Son\s+Aşı\s+Bilgileri/i);
  if (bas >= 0) {
    const gorulen = new Set<string>();
    const r = /(\d{1,2}[./-]\d{1,2}[./-]\d{4})[ \t]*\n?[ \t]*([\p{L}][\p{L}\d ()/.,-]{0,40}?)[ \t]*(?=\n|$)/gu;
    for (const m of t.slice(bas).matchAll(r)) {
      const tarih = tarihOku(m[1]);
      const grup = m[2].trim();
      if (!tarih || !grup) continue;
      const anahtar = tarih.getTime() + '|' + kucuk(grup);
      if (gorulen.has(anahtar)) continue;
      gorulen.add(anahtar);
      sonuc.asilar.push({ tarih, grup });
    }
    sonuc.asilar.sort((a, b) => b.tarih.getTime() - a.tarih.getTime());
  }

  if (!sonuc.kupe && !sonuc.dob) return null;
  return sonuc;
}

/** e-Devlet aşı grubunu işletmenin aşı listesindeki türe eşler (ŞAP → Şap, LSD → Nodüler ekzantem (LSD), BRUCELLA → Brusella) */
export function asiTuruBul<T extends { id: string; ad: string }>(grup: string, turler: T[]): T | undefined {
  const g = kucuk(grup);
  const anahtarlar: [RegExp, RegExp][] = [
    [/^[sş]ap/, /[sş]ap/],
    [/lsd|nod[uü]ler|ekzantem/, /lsd|nod[uü]ler|ekzantem/],
    [/bru[cks]el/, /bru[cks]el/],
    [/ibr|bvd|pi3|solunum/, /ibr|bvd|pi3|solunum/],
    [/kuduz/, /kuduz/],
    [/[sş]arbon|antraks/, /[sş]arbon|antraks/],
    [/theileri|teileri/, /theileri|teileri/],
    [/pastör|pastor/, /pastör|pastor/],
  ];
  for (const [ga, ta] of anahtarlar) if (ga.test(g)) return turler.find((t) => ta.test(kucuk(t.ad)));
  return turler.find((t) => kucuk(t.ad) === g);
}

/** Aşı grubu için kayıtta görünecek ad (türü bulunamazsa) */
export function asiAdi(grup: string): string {
  const g = kucuk(grup);
  if (/^[sş]ap/.test(g)) return 'Şap';
  if (/lsd/.test(g)) return 'Nodüler ekzantem (LSD)';
  if (/bru[cks]el/.test(g)) return 'Brusella';
  return grup.trim().length <= 4 ? grup.trim().toLocaleUpperCase('tr-TR') : grup.trim().charAt(0).toLocaleUpperCase('tr-TR') + grup.trim().slice(1).toLocaleLowerCase('tr-TR');
}
