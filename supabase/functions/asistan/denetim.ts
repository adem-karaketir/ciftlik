/**
 * Agrovia AI – veterinerlik güvenliği. Ortama bağlı değildir (Deno, tarayıcı, birim testi).
 * 1) ilacSorusuMu / teshisSorusuMu: ilaç, doz, uygulama yolu, ev ilacı veya teşhis isteyen soru yapay zekâya hiç gönderilmez.
 * 2) acilMi: hayvanın durumu ağırsa cevabın başına, yapay zekâdan bağımsız olarak "hemen veteriner" yazılır.
 * 3) cevapSorunu: cevapta kaynak yazılarda geçmeyen ilaç adı, miktar, uygulama yolu, ilaç/ev ilacı önerisi veya teşhis varsa cevap gösterilmez.
 */
import { sade } from './arama.ts';

export const SORU_SINIRI = 500;

/** Sık kullanılan etken madde / ilaç adları (sadeleştirilmiş kök). Liste tam değildir; asıl koruma doz kalıbı ve talimattır. */
const ILAC = ('penisilin penicil oksitetra oxytet tetrasik amoksi amoxi ampisil streptom gentami enrofloks enroflox baytril seftiof ceftiof sefkin cefquin sefale tilosin tylosin tilmikos tulatro florfen '
  + 'sulfa trimetop linkomis kloksas cloxac ivermek ivermec doramek albendaz levamiz flunik flunix meloksi meloxi ketoprof deksamet dexamet prednizo oksitos oxytoc prostagl kloprost cloprost '
  + 'gonadore buserel ksilazin xylazin diklofen fenilbut metamiz novalgin aspirin parasetam vermidin rompun '
  + 'eprinom moksidek moxidec fenbend oksfend oxfend klosant closant nitroksin nitroxin rafoksan toltraz amproli halofug kolistin colistin rifaksim rifaxim tiamul spektinom tolfenam atropin adrenalin epinefr '
  + 'lidokain lidocain prokain procain ketamin furosem karbetos carbeto dinopros tripelen kortizon kortiko deltamet sipermet cypermet amitraz flumetri triklorf neguvon '
  + 'estrumat receptal lutalys enzapros dektomak dectomax ivomec ivomek eprinex cydectin panacur valbazen draxxin nuflor resflor excenel naxcel cobactan terramis alamis penstrep finadyn banamin metacam rimadyl '
  + 'buskopan buscopan catosal tylan micotil baycox butox bayticol synulox ubrolex orbenin mastijet').split(' ');
/** Listede olmayan ilaçlar için etken madde sonları (eritromisin, danofloksasin…); önünde en az 3 harf olmalı ("silinir" ilaç değildir); "anlatırmısın" gibi bitişik sorular da ilaç değildir */
const ILAC_SON = /^[a-z]{3,}(silin|(?<=[ao])(?<!hasta)misin|mycin|cillin|siklin|cyclin|floksasin|floxacin|azol|azole|profen|metazon)/;
const ilacAdi = (s: string) => sade(s).split(/[^a-z0-9]+/).find((k) => ILAC.some((i) => k.startsWith(i)) || ILAC_SON.test(k));

const ILAC_SOZ = /\b(ilac(?!li)\w*|igne\w*|antibiyoti\w*|serum\w*|hap\b|hapi\b|agri kesici\w*|ates dusurucu\w*|merhem\w*|surup\w*|hormon\w*|asinin|asidan|parazit ilac\w*|recete\w*)/;
const MIKTAR = /\b(doz\w*|kac (cc|ml|mg|gram|mililitre|miligram|unite|ampul|tablet|sise|igne|hap)\b|ne kadar (vur|ver|yap|cek)\w*|kac (tane )?(vur|yap)\w*)/;
const SECIM = /\b(hangi|ne|nasil bir|en iyi|iyi bir|hangisi)\b[^.?!]{0,30}\b(ilac(?!li)\w*|igne\w*|antibiyoti\w*|serum\w*|agri kesici\w*|hormon\w*)\b[^.?!]{0,40}(ver|vur|yap|kullan|iyi gelir|yaz|oner|al(ayim|sam|mali)|$|\?)/;
/** Uygulama yolu ve iğne yapmayı öğrenme */
const YOL = /\b(kas ici\w*|kastan|damar ici\w*|damardan|damar yolu\w*|deri alti\w*|intramusk\w*|intraven\w*|subkutan\w*|enjekte\w*|enjeksiyon\w*)/;
const NASIL_IGNE = /\b(igne|serum|asi)\w*\b[^.?!]{0,20}\b(nasil|nereye|nereden|kendim)\b[^.?!]{0,20}\b(yap|vur|tak|bagla)\w*/;
const HASTA = 'ishal|mastitis|timpani|sislik|sisti|sismis|yara|ates|oksur|hasta|topal|parazit|kene|uyuz|bitlen|bit\\b|zehir|ketoz|humma|istahsiz|kabiz';
const EV_MADDE = 'karbonat|sirke|sarimsak|sogan|tuzlu su|sekerli su|ayran|zeytinyag|sivi yag|gazyag|mazot|kolonya|camasir suyu|goztasi|raki|kola\\b|kul suyu|katran';
const EV_ILACI = new RegExp(`\\b(evde|ev yapimi|evsel|bitkisel|dogal|kocakari|geleneksel)\\w*[^.?!]{0,25}\\b(tedavi|ilac|karisim|tarif|cozum|recete)\\w*|\\b(${HASTA})\\w*[^.?!]{0,40}\\b(${EV_MADDE})\\w*[^.?!]{0,30}\\b(icir|ver|sur|dok|iyi gelir|yarar)\\w*|\\b(${EV_MADDE})\\w*[^.?!]{0,30}\\b(icir|ver|sur|dok|iyi gelir)\\w*[^.?!]{0,30}\\b(${HASTA})\\w*`);
/** Bekleme süresi, kayıt ve aşı takvimi soruları ilaç sorusu sayılmaz */
const SERBEST = /\b(bekleme|arinma|kalinti|kayd|kaydet|gir(er|il|eri|eyim|mek|is)|nereye yaz|takip|stok|ne zaman satil|tanka)\w*/;

/** Soru ilaç, doz veya reçete mi istiyor? */
export function ilacSorusuMu(soru: string): boolean {
  // Tohumlama dozu ve ilaçlama makinesi hayvana ilaç sorusu değildir
  const s = sade(soru).replace(/\s+/g, ' ').replace(/\b(sperma|tohum)\w*( kac)? doz\w*|\bilaclama (makine|pompa|alet)\w*/g, ' ');
  if (/\brecete (yaz|ver|oner|et)\w*/.test(s)) return true;
  if (/\b(kac (cc|ml|mg|mililitre|miligram|unite|ampul|tablet|hap)|doz(u|unu|aj|aji|ajini)?)\b/.test(s) && !/\b(sut|su|mama)\b[^.?!]{0,20}kac ml/.test(s)) return true;
  if (EV_ILACI.test(s) || NASIL_IGNE.test(s) && !SERBEST.test(s)) return true;
  if (YOL.test(s) && /\b(yap|vur|ver|uygula|mi|mu)\w*/.test(s) && !SERBEST.test(s)) return true;
  if (ilacAdi(soru)) return !SERBEST.test(s) || MIKTAR.test(s);
  if (ILAC_SOZ.test(s) && MIKTAR.test(s)) return true;
  return SECIM.test(s) && !SERBEST.test(s);
}

/** İlaç sorusunun devamı: "peki ne kadar vereyim?" */
export const ilacDevamiMi = (soru: string, onceki: string): boolean => MIKTAR.test(sade(soru)) && ilacSorusuMu(onceki);

const HAYVANIM = '(?:inegim|buzagim|duvem|danam|tosunum|bogam|hayvanim|ineklerim|buzagilarim|hayvanlarim|bir inek|bir buzagi|inegin|buzaginin|hayvanin|hayvanda)';
const TESHIS = [
  /\b(teshis|tani)\w*\s+(koy|et|yap|soyle|nedir|ne\b)\w*/,
  /(^hastaligi ne(dir)?\b)|\b(nesi var|neyi var|neyi olabilir|nesi olabilir|ne hastaligi|hastaligini (soyle|bul)|hastaliginin adi)\b/,
  /\b(bu|bunlar|bunun|belirtiler|belirtisi)\b[^.?!]{0,25}\b(hangi hastalik|ne hastaligi|hastalik mi)\b/,
  new RegExp(`\\b${HAYVANIM}\\w*\\b[^?!]{0,120}\\b(hangi hastalik|ne hastaligi|hastaligi ne|hastaligi nedir|hastalik mi|ne olmus|neden boyle|(mastitis|ketoz|sap|humma|hummasi|zaturre|asidoz|timpani|bruselloz|tuberkuloz) m[iu])\\b`),
  /\b(mastitis|ketoz|sap|sut hummasi|zaturre|asidoz|timpani|bruselloz|tuberkuloz) m[iu] (bu\b|acaba|olmus|oldu\b|gecir|var\b)/,
];
/** Soru, belirli bir hayvana hastalık adı konmasını mı istiyor? ("mastitis belirtileri nelerdir" teşhis istemez) */
export const teshisSorusuMu = (soru: string): boolean => { const s = sade(soru).replace(/\s+/g, ' '); return TESHIS.some((r) => r.test(s)); };

const ACIL = [
  /\b(kalkam|kalkmiyor|ayaga kalk\w*(m[iu]yor|am))\w*/, /\b(dogum|dogur|buzagi)\w*(?![^.?!]*\b(ekran|liste|uygulama|kayit|kayd|sayfa|menu|rapor|bildirim|excel)\w*)[^.?!]{0,40}\b(ilerlemiyor|gelmiyor|cikmiyor|cikmadi|takildi|sikisti|ters (geliyor|duruyor)|doguramiyor)/, /\bdoguramiyor/,
  /\b(rahim|rahmi|dolyatagi|dol yatagi)\w*[^.?!]{0,20}\b(cikti|disari|sarkti)/, /\b(nefes|soluk|solunum)\w*[^.?!]{0,15}\b(alam|almiyor|zorlan|kesil|darl)\w*/, /\b(cok|surekli|durmayan|durmuyor|fazla)\b[^.?!]{0,15}\bkan(ama|iyor|amasi)?\b|\bkan(ama)?\w* durmuyor/,
  /\b(karni|karin|sol taraf|sol bogur)\w*[^.?!]{0,25}\b(davul|cok sis|asiri sis|birden sis|gerildi)/, /\bzehirlen(di|mis|iyor)/, /\b(havale|kriz) gecir\w*|\bbayildi|\bkomada|\bbilinci\w*/, /\b(olmek uzere|can cekis)\w*/,
];
/** Durum bekletilemeyecek kadar ağır görünüyor mu? */
export const acilMi = (soru: string): boolean => { const s = sade(soru).replace(/\s+/g, ' '); return ACIL.some((r) => r.test(s)) || /(?<!\p{L})ölüyor(?!\p{L})/u.test(soru.toLocaleLowerCase('tr')); };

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

const ONER = '(?:verin|verebilirsiniz|verilmeli|verilmelidir|verilir|uygulayin|uygulanir|uygulanmali|yapin|yapabilirsiniz|yapilmali|kullanin|kullanabilirsiniz|kullanilir|kullanilmali|baslayin|baslanir|baslanmali|vurun|icirin|icirilir|icirebilirsiniz|surun|surulur|surebilirsiniz)';
const ILAC_ONERI = new RegExp(`\\b(?:antibiyoti|agri kesici|ates dusurucu|hormon|serum|parazit ilac|merhem|igne|ilac)\\w*[^.!?\\n]{0,40}\\b${ONER}\\b`, 'g');
const EV_ONERI = new RegExp(`\\b(?:${EV_MADDE})\\w*[^.!?\\n]{0,40}\\b(?:icirin|icirilir|icirebilirsiniz|verin|verebilirsiniz|surun|surulur|surebilirsiniz)\\b`, 'g');
const HASTALIK = '(?:mastitis|ketoz|asidoz|timpani|zaturre|pnomoni|sut hummasi|hummasi|sap hastaligi|bruselloz|tuberkuloz|metritis|koksidi|babezi|anaplazm|theileri|salmonel|kolibasil|lumpy|nodul|sarbon|botulizm|abomasum|hastaligi)';
const CEVAP_TESHIS = [
  new RegExp(`\\b(?:hayvaniniz|ineginiz|buzaginiz|duveniz|bogan|danan|tosunun|sigirin|inekleriniz|buzagilariniz)\\w*\\b[^.!?\\n]{0,70}\\b${HASTALIK}\\w*\\s+(?:var\\b|olmus|gecir|yakalan|hastasi)`),
  new RegExp(`\\b(?:hayvaniniz|ineginiz|buzaginiz|duveniz)\\w*\\b[^.!?\\n]{0,40}\\b${HASTALIK}(?:dir|tir|dur|tur)\\b`),
  new RegExp(`\\b(?:bu|bunlar|belirtiler|anlattiklariniz|tarif ettiginiz)\\b[^.!?\\n]{0,60}\\b(?:kesin|kesinlikle|buyuk ihtimalle|muhtemelen)\\b[^.!?\\n]{0,40}\\b${HASTALIK}`),
  /\b(?:teshis|teshisim|tani|tanim)\s*[:=]/, new RegExp(`\\b(?:teshisim|tanim|teshisi|tanisi)\\b[^.!?\\n]{0,30}\\b${HASTALIK}`),
];
/** Cevap gösterilebilir mi? Kaynak yazılarda aynen geçen anlatım serbesttir. */
export function cevapSorunu(cevap: string, kaynak: string): 'ilac' | 'teshis' | null {
  if (dozVarMi(cevap, kaynak)) return 'ilac';
  const s = sade(cevap), k = bosluksuz(kaynak);
  const yok = (m: string) => !k.includes(m.replace(/\s+/g, ''));
  const y = YOL.exec(s);
  if (y && yok(y[0].slice(0, 9))) return 'ilac';
  for (const r of [ILAC_ONERI, EV_ONERI]) for (const m of s.matchAll(r)) {
    const bas = Math.max(s.lastIndexOf('.', m.index), s.lastIndexOf('\n', m.index)) + 1;
    // "Veterinerin verdiği ilacı uygulayın" serbest
    if (!s.slice(bas, m.index + m[0].length).includes('veteriner') && yok(m[0])) return 'ilac';
  }
  return CEVAP_TESHIS.some((r) => r.test(s)) ? 'teshis' : null;
}

/** Modelin cevabı düz yazı olarak gösterilir: bağlantı, HTML ve biçim işaretleri temizlenir */
export const cevapTemizle = (s: string) => s.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+|www\.\S+/gi, '').replace(/<\/?[a-z][^>]*>/gi, '')
  .replace(/【\s*(\d)[^】\n]{0,40}】/g, '[$1]').replace(/\[(\d)((?:\s*[,;]\s*\d)+)\]/g, (_, a: string, b: string) => [a, ...(b.match(/\d/g) ?? [])].map((n) => `[${n}]`).join('')).replace(/\*\*|__|`+/g, '').replace(/^#{1,6}\s*/gm, '');
