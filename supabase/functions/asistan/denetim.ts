/**
 * Agrovia AI – soru temizliği ve güvenlik denetimleri. Ortama bağlı değildir (Deno, tarayıcı, birim testi).
 * 1) temizle: telefon, e-posta, T.C. kimlik, IBAN, küpe ve uzun numaralar dışarı gitmeden silinir. Kişi ve çiftlik adları
 *    güvenilir biçimde ayıklanamaz; ekranda bu yüzden sürekli uyarı durur.
 * 2) ilacSorusuMu: ilaç adı, doz veya reçete isteyen soru yapay zekâya hiç gönderilmez.
 * 3) dozVarMi: cevapta kaynak yazılarda geçmeyen ilaç miktarı veya ilaç adı varsa cevap gösterilmez.
 */
import { sade } from './arama.ts';

export const SORU_SINIRI = 500;

// deno-lint-ignore no-control-regex
// eslint-disable-next-line no-control-regex
const GORUNMEZ = /[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;
/** Görünmez ve yön değiştiren karakterler silinir, tam genişlikte rakamlar normale çevrilir, boşluklar toplanır */
export const duzMetin = (s: string) => s.normalize('NFKC').replace(GORUNMEZ, ' ').replace(/[^\S\n]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();

const KURAL: [RegExp, string][] = [
  [/[\w.+-]+\s?@\s?[\w-]+(\.[\w-]+)+/g, '[e-posta]'],
  [/\bTR[\s-]?\d{2}(?:[\s-]?\d{4}){5}[\s-]?\d{2}\b/gi, '[IBAN]'],
  [/\bTR[\s-]?\d(?:[\s-]?\d){5,13}(?!\d)/gi, '[küpe no]'],
  [/(?<!\d)(?:(?:\+|00)?90[\s(-]*)?(?:\(?0[\s(-]*)?\(?[2-5]\d{2}[\s).-]*\d{3}[\s.-]*\d{2}[\s.-]*\d{2}(?!\d)/g, '[telefon]'],
  [/(?<![\d.,])\d(?:[ -]?\d){8,}(?![\d.,]*\d)/g, '[numara]'],
];
export function temizle(ham: string): { metin: string; silinen: number } {
  let metin = duzMetin(ham), silinen = 0;
  for (const [r, y] of KURAL) metin = metin.replace(r, () => { silinen++; return y; });
  return { metin, silinen };
}

/** Sık kullanılan etken madde / ilaç adları (sadeleştirilmiş kök). Liste tam değildir; asıl koruma doz kalıbı ve talimattır. */
const ILAC = ('penisilin penicil oksitetra oxytet tetrasik amoksi amoxi ampisil streptom gentami enrofloks enroflox baytril seftiof ceftiof sefkin cefquin sefale tilosin tylosin tilmikos tulatro florfen '
  + 'sulfa trimetop linkomis kloksas cloxac ivermek ivermec doramek albendaz levamiz flunik flunix meloksi meloxi ketoprof deksamet dexamet prednizo oksitos oxytoc prostagl kloprost cloprost '
  + 'gonadore buserel ksilazin xylazin diklofen fenilbut metamiz novalgin aspirin parasetam vermidin rompun').split(' ');
/** Listede olmayan ilaçlar için etken madde sonları (eritromisin, danofloksasin…); önünde en az 3 harf olmalı ("silinir" ilaç değildir) */
const ILAC_SON = /^[a-z]{3,}(silin|misin|mycin|cillin|siklin|cyclin|floksasin|floxacin|azol|azole|profen|metazon)/;
const ilacAdi = (s: string) => sade(s).split(/[^a-z0-9]+/).find((k) => ILAC.some((i) => k.startsWith(i)) || ILAC_SON.test(k));

const ILAC_SOZ = /\b(ilac(?!li)\w*|igne\w*|antibiyoti\w*|serum\w*|hap\b|hapi\b|agri kesici\w*|ates dusurucu\w*|merhem\w*|surup\w*|hormon\w*|asinin|asidan|parazit ilac\w*|recete\w*)/;
const MIKTAR = /\b(doz\w*|kac (cc|ml|mg|gram|mililitre|miligram|unite|ampul|tablet|sise|igne|hap)\b|ne kadar (vur|ver|yap|cek)\w*|kac (tane )?(vur|yap)\w*)/;
const SECIM = /\b(hangi|ne|nasil bir|en iyi|iyi bir|hangisi)\b[^.?!]{0,30}\b(ilac(?!li)\w*|igne\w*|antibiyoti\w*|serum\w*|agri kesici\w*|hormon\w*)\b[^.?!]{0,40}(ver|vur|yap|kullan|iyi gelir|yaz|oner|al(ayim|sam|mali)|$|\?)/;
/** Bekleme süresi, kayıt ve aşı takvimi soruları ilaç sorusu sayılmaz */
const SERBEST = /\b(bekleme|arinma|kalinti|kayd|kaydet|gir(er|il|eri|eyim|mek|is)|nereye yaz|takip|stok|ne zaman satil|tanka)\w*/;

/** Soru ilaç, doz veya reçete mi istiyor? */
export function ilacSorusuMu(soru: string): boolean {
  const s = sade(soru).replace(/\s+/g, ' ');
  if (/\brecete (yaz|ver|oner|et)\w*/.test(s)) return true;
  if (/\b(kac (cc|ml|mg|mililitre|miligram|unite|ampul|tablet|hap)|doz(u|unu|aj|aji|ajini)?)\b/.test(s) && !/\b(sut|su|mama)\b[^.?!]{0,20}kac ml/.test(s)) return true;
  if (ilacAdi(soru)) return !SERBEST.test(s) || MIKTAR.test(s);
  if (ILAC_SOZ.test(s) && MIKTAR.test(s)) return true;
  return SECIM.test(s) && !SERBEST.test(s);
}

const SAYI = '(?:\\d+(?:[.,]\\d+)?(?:\\s*[-–]\\s*\\d+(?:[.,]\\d+)?)?|yarim|bir|iki|uc|dort|bes|alti|yedi|sekiz|dokuz|on|yirmi|otuz|kirk|elli|yuz)';
const DOZ = new RegExp(`(?<![\\w,.])${SAYI}\\s*(?:mg|mcg|µg|ug|cc|ml|iu|ui|mililitre|miligram|mikrogram|unite|ampul|flakon|tablet|kapsul)(?![a-z]*[bcdfgh][a-z]*)\\w*(?:\\s*/\\s*kg)?`, 'g');
const bosluksuz = (s: string) => sade(s).replace(/\s+/g, '');
/** Cevapta, verilen kaynak metinlerde aynen geçmeyen bir ilaç miktarı veya ilaç adı var mı? */
export function dozVarMi(cevap: string, kaynak: string): boolean {
  const k = bosluksuz(kaynak);
  for (const m of sade(cevap).matchAll(DOZ)) if (!k.includes(m[0].replace(/\s+/g, ''))) return true;
  const ad = ilacAdi(cevap);
  return !!ad && !k.includes(ad.slice(0, 6));
}

/** Modelin cevabı düz yazı olarak gösterilir: bağlantı, HTML ve biçim işaretleri temizlenir */
export const cevapTemizle = (s: string) => s.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+|www\.\S+/gi, '').replace(/<\/?[a-z][^>]*>/gi, '').replace(/\*\*|__|`+/g, '').replace(/^#{1,6}\s*/gm, '');
