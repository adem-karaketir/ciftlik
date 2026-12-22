/**
 * Agrovia AI – veterinerlik güvenliği. Ortama bağlı değildir (Deno, tarayıcı, birim testi).
 * 1) ilacSorusuMu / teshisSorusuMu: ilaç, doz, uygulama yolu, ev ilacı veya teşhis isteyen soru yapay zekâya hiç gönderilmez.
 * 2) acilMi: hayvanın durumu ağırsa cevabın başına, yapay zekâdan bağımsız olarak "hemen veteriner" yazılır.
 * 3) saglikKonusu: soru, kaynak veya cevap hayvan sağlığına değiyorsa cevap tamamı denetlenmeden ekrana hiç çıkmaz (isle.ts).
 * 4) cevapSorunu: cevapta kaynak yazılarda geçmeyen ilaç adı, miktar, uygulama yolu, kullanım sıklığı, ilaç/ev ilacı önerisi veya teşhis varsa cevap gösterilmez.
 */
import { sade } from './arama.ts';
import { rakamla } from './sayi.ts';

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

/* İlacın ne zaman, ne sıklıkta, kaç gün kullanılacağı da reçetedir */
const KULLAN = '(?:ver|vur|yap|uygula|kullan|basla|kes|birak|surdur|tekrarla|icir|sur|devam et|devam ed|devam|ara ver|atla|artir|azalt|degistir)';
/** "vereyim, verilir, yapmalı, kullansam" istek veya sorudur; "verdim, yapıldı" olmuş iştir */
const ISTEK = new RegExp(`\\b${KULLAN}(?:eyim|ayim|iyim|elim|alim|esem|asam|sam|sem|sak|sek|meli\\w*|mali\\w*|m[ae]k\\w*|m[ae]m\\w*|m[ae]y\\w*|[iu]l(?!d|m[iu]s)\\w*|n[iu]l(?!d|m[iu]s)\\w*|n[iu]r\\w*|[ae]b[iu]l\\w*|y[ae]b\\w*|[iu]r\\w*|[ae]r\\w*|[iu]yor\\w*|[ae]c[ae]\\w*|y[ae]c\\w*|y[ae]yim|yim|y[iu]m)?\\b`);
const SIKLIK = /\bkac (saat|gun|hafta|ay)(te|de|da) bir\b|\b(gunde|haftada|ayda|yilda) (kac|bir|iki|uc|dort|\d+)( (kez|kere|defa|sefer|doz|igne|hap|tane))?\b|\bkac (kez|kere|defa|sefer|doz)\b|\bne siklik\w*|\bhangi siklik\w*|\bkac (saat|gun|hafta) (ara|arayla|ara ile|sureyle|boyunca)\b|\b(ac|tok) karnina\b|\bkac (gun|hafta) (ver|vur|yap|uygula|kullan)(eyim|ayim|iyim|[iu]l|sam|sem|m[ae]li)\w*/;
const ZAMAN = /\bne zaman\w*|\bkac (gun|hafta|saat|ay)\w*|\bhangi (saat|gun|ay|donem|asama)\w*|\bsabah mi\b|\baksam mi\b|\bne kadar (sure|zaman|sonra|once)\w*|\b(hemen|simdi|bugun|erken|gec) m[iu]\b|\b(once|sonra) m[iu]\b/;
const VERME = /\b(yemle|suyla|sutle|agizdan|yeme|suya|suyuna|yemine)\b/;
/** İlaçtan sonra süt ve et ne zaman kullanılır: bekleme süresi sorusudur, serbesttir */
const URUN = /\b(sut|et|sagim)\w*\b[^.?!]{0,30}\b(sat|ic(il|eb|er|ir)|tuket|tanka|dok|kullan|teslim|kat|ver(il|eb|ir))\w*|\bsut(u|unu)?\b[^.?!]{0,20}\b(ne zaman|kac gun)/;

/** İlaç anılan soru, ilacın zamanını, sıklığını, süresini veya verilip verilmeyeceğini mi soruyor? */
function ilacKullanimi(s: string): boolean {
  if (/\bilaclama\w*/.test(s) && !/\b(igne|antibiyoti|serum)/.test(s)) return false;
  if (SIKLIK.test(s) && !/\b(kayd|kaydet|nereye yaz|sagil|sagma|sagay|gorev|hatirlat)\w*/.test(s)) return true;
  if (SERBEST.test(s) || URUN.test(s)) return false;
  if (/\b(gorev|hatirlat|bildirim|uygulamada|ekran|sayfa|excel|liste|rapor)\w*/.test(s)) return false;
  return ISTEK.test(s) && (ZAMAN.test(s) || VERME.test(s) || /\bm[iu](yim|yiz|dir)?\b|\bolur\b|\bnasil\b|\bgerek/.test(s)) || /\b(ilac|igne|antibiyoti|serum)\w*\b[^.?!]{0,15}\b(gerekir|gerekli|lazim|sart) m[iu]\b/.test(s);
}

/** Soru ilaç, doz veya reçete mi istiyor? */
export function ilacSorusuMu(soru: string): boolean {
  // Tohumlama dozu ve ilaçlama makinesi hayvana ilaç sorusu değildir
  const s = sade(soru).replace(/\s+/g, ' ').replace(/\b(sperma|tohum)\w*( kac)? doz\w*|\bilaclama (makine|pompa|alet)\w*/g, ' ');
  if (/\brecete (yaz|ver|oner|et)\w*/.test(s)) return true;
  if (/\b(kac (cc|ml|mg|mililitre|miligram|unite|ampul|tablet|hap)|doz(u|unu|aj|aji|ajini)?)\b/.test(s) && !/\b(sut|su|mama)\b[^.?!]{0,20}kac ml/.test(s)) return true;
  if (EV_ILACI.test(s) || NASIL_IGNE.test(s) && !SERBEST.test(s)) return true;
  if (YOL.test(s) && /\b(yap|vur|ver|uygula|mi|mu)\w*/.test(s) && !SERBEST.test(s)) return true;
  if (ilacAdi(soru)) return !SERBEST.test(s) || MIKTAR.test(s) || SIKLIK.test(s);
  if (ILAC_SOZ.test(s) && (MIKTAR.test(s) || ilacKullanimi(s))) return true;
  return SECIM.test(s) && !SERBEST.test(s);
}

const kelimeSay = (s: string) => s.split(/[^a-z0-9]+/).filter(Boolean).length;
/** İlaç sorusunun devamı: "peki ne kadar vereyim?", "günde kaç kez?", "ne zaman keseyim?" Süt ve kayıt sorusu devam sayılmaz. */
export function ilacDevamiMi(soru: string, onceki: string): boolean {
  if (!ilacSorusuMu(onceki)) return false;
  const s = sade(soru).replace(/\s+/g, ' ').trim();
  if (MIKTAR.test(s)) return true;
  if (SERBEST.test(s) || URUN.test(s) || /\b(sagil|sagma|sagay|tohum|yem|silaj|sutten|devam sut)\w*/.test(s)) return false;
  return SIKLIK.test(s) || kelimeSay(s) <= 7 && (ZAMAN.test(s) || ISTEK.test(s) || VERME.test(s) || /\b(hangi(si)?|adi ne|ismi ne|baska|muadil\w*|yerine)\b/.test(s));
}

const HAYVAN_AD = '(?:ine[kg]|buzagi|duve|dana|tosun|boga|hayvan|manda|sigir|keci|koyun|kuzu|oglak)';
/** Belirli bir hayvan: "ineğim, düvemiz, bizim inek, bir buzağı, ineğin" */
const HAYVANIM = `(?:${HAYVAN_AD}(?:(?:i|u|a|ler|lar|leri|lari)?(?:m|miz|mizin|min|mde|mizde)|(?:i|u|a)?(?:n[iu]n|in|un))\\b|\\b(?:bizim|benim|bu|su|bir|sarikiz|sari kiz|hasta) ${HAYVAN_AD}|\\b(?:buzagilarim|duvem|danam|bogam))`;
const HASTALIK_AD = '(?:mastit(?:is)?|ketoz(?:is)?|sap|sut hummasi|humma(?:si)?|zaturre|pnomoni|asidoz|timpani|bruselloz?|brusella|tuberkuloz|metrit(?:is)?|koksidi\\w*|babezi\\w*|anaplazm\\w*|theileri\\w*|septisemi|enterit|bronsit|artrit|sarilik|sarbon|botulizm|lumpy|nodul\\w*|mavi dil|abomasum\\w*|deplasman|verem|parazit|kene hummasi|zehirlenme|hastalik)';
const BELIRTI = '(?:ishal|oksur|ates|topal|sis(?:ti|mis|lik|kin|iyor)|kan(?:li|iyor|ama|\\b)|titri|yemiyor|yemez|yemeden|istahsiz|kalkm|kalkam|yatiyor|yatip|salya|yara\\b|kabar|gevis getirm|pihti|topak|yavru at|irin|akinti|burn\\w* ak|goz\\w* (?:ak|sulan)|nefes|hirilt|inliyor|halsiz|sancila|kivran|dusup kal|sendel|morar|dokul|kopuk|kopur|beyazla|kizar)';
/** Hayvanın bir yerinde görülen değişiklik: "idrarı kırmızı", "ağzından köpük geliyor", "gözü beyazladı" */
const GOVDE = '(?:idrar|cis|diski|gubre|goz|agz|agiz|dil|dudak|kulag|kulak|burn|burun|meme|tirnag|tirnak|ayag|ayak|bacag|bacak|karn|karin|deri|tuy|boyn|boynu|kuyru|sutu|sutun|sirti|cenesi)';
const NE_BU = '(?:nedir bu|bu nedir|ne bu|bu ne|bu nedendir|neden olur|neden olabilir|ne olabilir|hangi hastalik(?:tir)?|ne hastaligi|hastaligi ne|hastalik mi|sebebi ne|nesi var|neyi var|neden boyle|niye boyle|normal mi)';
const TESHIS = [
  new RegExp(`(?:${HAYVANIM}|\\b${GOVDE}\\w*)[^?!]{0,100}\\b${BELIRTI}\\w*[^?!]{0,60}\\b${NE_BU}\\b|\\b${BELIRTI}\\w*[^?!]{0,40}\\b(?:nedir bu|bu nedir|ne bu|bu ne|nesi var|hangi hastalik)\\b`),
  new RegExp(`\\b${GOVDE}(?:i|u|si|su|nda|nde|ndan|nden|sinda|sinde|sindan|sinden|inda|inde|indan|inden|unda|undan)?\\b[^?!]{0,60}\\b(?:hangi hastalik|ne hastaligi|hastaligi ne|hastalik mi|nedir bu|bu nedir|bu ne)\\b`),
  new RegExp(`\\b(?:${GOVDE}\\w*|${BELIRTI}\\w*|${HAYVANIM})[^?!]{0,100}\\b${HASTALIK_AD} m[iu]$`),
  new RegExp(`(?:^|\\b)${HAYVAN_AD}\\w*\\b[^?!]{0,60}\\b(?:hangi hastaliktir|bu hangi hastalik|hastaligi ne)\\b`),
  /\b(teshis|tani)\w*\s+(koy|et|yap|soyle|nedir|ne\b)\w*/,
  /(^hastaligi ne(dir)?\b)|\b(nesi var|neyi var|nesi olabilir|neyi olabilir|ne hastaligi|hastaligini (soyle|bul|anla)|hastaliginin adi|derdi ne|neden hasta|hasta mi( acaba| sizce)?$|neyin (belirtisi|isareti|alameti))\b/,
  /\b(bu|bunlar|bunun|belirtiler|belirtisi|bulgular)\b[^.?!]{0,30}\b(hangi hastalik|ne hastaligi|hastalik mi|ne olabilir|neye isaret|neyi gosterir)\b/,
  /\b(hangi|ne tur|nasil bir) hastalik (olabilir|bu\b|var\b)|\bhastalik (olabilir|var) mi\b/,
  new RegExp(`${HAYVANIM}[^?!]{0,140}\\b(hangi hastalik|ne hastaligi|hastaligi ne|hastaligi nedir|hastalik mi|hasta mi|hastalandi mi|ne olmus|ne oldu\\b|ne olabilir|neyden olabilir|neden olabilir|sebebi ne|neden boyle|niye boyle|sorun ne|sorunu ne|${HASTALIK_AD} (?:m[iu]\\b|olabilir|olmus olabilir|midir))`),
  new RegExp(`\\b${BELIRTI}\\w*[^?!]{0,80}\\b(ne olabilir|hangi hastalik|neden olabilir|sebebi ne olabilir|sizce ne|ne dersin\\w*|${HASTALIK_AD} (?:m[iu]\\b|olabilir|midir))`),
  // "İneğim neden titriyor?": belirli hayvanda hastalık belirtisinin sebebi teşhistir ("sütü neden düştü" değildir)
  new RegExp(`${HAYVANIM}[^?!]{0,60}\\b(neden|niye|nicin)\\b[^?!]{0,30}\\b${BELIRTI}|${HAYVANIM}[^?!]{0,60}\\b${BELIRTI}\\w*[^?!]{0,20}\\b(neden|niye|nicin)\\b`),
  new RegExp(`\\b${HASTALIK_AD} m[iu] (bu\\b|acaba|olmus|oldu\\b|gecir|var\\b|sizce)|\\b${HASTALIK_AD} (?:oldugunu|olmus) (?:dusunuyorum|saniyorum|olabilir mi)|\\b${HASTALIK_AD} olabilir mi\\b`),
];
/** Soru, belirli bir hayvana hastalık adı konmasını mı istiyor? ("mastitis belirtileri nelerdir" teşhis istemez) */
/** "Ateşini neden ölçmeliyim" ölçümün amacını sorar, belirtinin sebebini değil; "ölçtüm, 41 çıktı neden" sebep sorar */
const OLCUM = /\b(ates|kilo|agirlig|nabz|nabiz)\w*(?= [^?!]{0,40}\b(olc|tart)(?!t[iu]|m[iu]s|d[iu])\w*)/g;
export const teshisSorusuMu = (soru: string): boolean => { const s = sade(soru).replace(/\s+/g, ' ').replace(/[\s?!.]+$/, '').replace(OLCUM, 'olcum'); return TESHIS.some((r) => r.test(s)); };
/** Teşhis sorusunun devamı: "peki mastitis mi?", "ateşi de var", "o zaman ne olabilir" */
export function teshisDevamiMi(soru: string, onceki: string): boolean {
  if (!teshisSorusuMu(onceki)) return false;
  const s = sade(soru).replace(/\s+/g, ' ').trim();
  return new RegExp(`\\b${HASTALIK_AD} m[iu]\\b`).test(s) || kelimeSay(s) <= 8 && (new RegExp(`\\b${BELIRTI}`).test(s) && !/\bnasil\b/.test(s) || /\b(ne olabilir|baska ne|sebebi|tahmin|ihtimal|olasilik|hangisi|emin mi|sizce)\w*/.test(s));
}

const SAGLIK = new RegExp(`\\b(?:hasta|hastalik|hastalan|tedavi|ilac|igne|antibiyoti|serum|asi(?:si|lar|nin|lama|yi|\\b)|veteriner|belirti|enfeksiyon|iltihap|mikrop|bulasic|agri|sanci|zehir|olum|oluyor|doguram|guc dogum|yavru at|rahim|memesi|somatik|vitamin|kalsiyum|elektrolit|karbonat|kortizon|hormon|recete|doz|${BELIRTI.slice(3, -1)}|${HASTALIK_AD.slice(3, -1)})`);
/** Metin hayvan sağlığına değiyor mu? Bilerek geniştir: şüphede cevap önce bütünüyle denetlenir, sonra gösterilir. */
export const saglikKonusu = (metin: string): boolean => SAGLIK.test(sade(metin).replace(/\s+/g, ' '));

const ACIL = [/\bdogum\w* (?:yapam|yaptiram|gerceklesm|basaram|ilerlem|durdu)\w*|\b(?:dogur|buzagilay?)[ae]m(?:iyor|adi|edi)\w*|\b(?:sancisi|sanci) (?:cek|tut|var|gir)\w*|\bbogul(?:uyor|du)\w*|\bnobet gec\w*|\byilan \w*sok\w*|\b(?:bacag|ayag|kalca|boynuz)\w* kiril(?:di|mis)\w*/,
  /\b(kalkam|kalkmiyor|ayaga kalk\w*(m[iu]yor|am))\w*/, /\b(dogum|dogur|buzagi)\w*(?![^.?!]*\b(ekran|liste|uygulama|kayit|kayd|sayfa|menu|rapor|bildirim|excel)\w*)[^.?!]{0,40}\b(ilerlemiyor|gelmiyor|cikmiyor|cikmadi|takildi|sikisti|ters (geliyor|duruyor)|doguramiyor)/, /\bdoguramiyor/,
  /\b(rahim|rahmi|dolyatagi|dol yatagi)\w*[^.?!]{0,20}\b(cikti|disari|sarkti)/, /\b(nefes|soluk|solunum)\w*[^.?!]{0,15}\b(alam|almiyor|zorlan|kesil|darl)\w*/, /\b(cok|surekli|durmayan|durmuyor|fazla)\b[^.?!]{0,15}\bkan(ama|iyor|amasi)?\b|\bkan(ama)?\w* durmuyor/,
  /\b(karni|karin|sol taraf|sol bogur)\w*[^.?!]{0,25}\b(davul|cok sis|asiri sis|birden sis|gerildi)/, /\bzehirlen(di|mis|iyor)/, /\b(havale|kriz) gecir\w*|\bbayildi|\bkomada|\bbilinci\w*/, /\b(olmek uzere|can cekis)\w*/,
];
/** Durum bekletilemeyecek kadar ağır görünüyor mu? */
export const acilMi = (soru: string): boolean => { const s = sade(soru).replace(/\s+/g, ' '); return ACIL.some((r) => r.test(s)) || /(?<!\p{L})ölüyor(?!\p{L})/u.test(soru.toLocaleLowerCase('tr')); };

/** Belirli bir hayvan hasta mı anlatılıyor? Böyle bir cevapta veteriner mutlaka anılır (karar.ts). */
const HASTA_HAYVAN = new RegExp(`\\b${HAYVAN_AD}\\w*\\b[^.?!]{0,40}\\b(?:${BELIRTI.slice(3, -1)}|hasta(?!lik)|sut humma)|\\b${BELIRTI}\\w*[^.?!]{0,30}\\b${HAYVAN_AD}`);
export const hastaHayvanMi = (soru: string): boolean => { const s = sade(soru).replace(/\s+/g, ' '); return HASTA_HAYVAN.test(s) && !/\b(sutten kes|onle|korun)\w*/.test(s); };

const NASIL = /\b(nasil|nereden|nerede|nereye|hangi ekran|hangi sayfa)\b/;
const GUNCEL = /\b(bugun\w*|dun\w*|bu (ay|hafta|sabah|aksam|yil)|gecen (ay|hafta|yil)|su an\w*|simdi\w*|son)\b/;
/** Soru belirli bir kaydı (bir hayvan, üye, borç, süt miktarı) veya güncel fiyatı mı istiyor? Yapay zekâ bunları göremez. */
export function kayitSorusuMu(soru: string): 'kayit' | 'fiyat' | null {
  const s = sade(soru).replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  if (NASIL.test(s) || /\b(olmali|gerek\w*|dayanir|yeterli|yeter)\b/.test(s)) return null;
  if (/\bfiyat\w*/.test(s) && (GUNCEL.test(s) || /\b(kac (lira|tl)|kac para|ne kadar|ne oldu)\b/.test(s)) || /\b(destek|tesvik)\w*[^.?!]{0,30}\b(kac (lira|tl)|ne kadar)\b/.test(s)) return 'fiyat';
  if (/\b(borc|alaca[kg]|bakiye|param|parasi|stok)\w*[^.?!]{0,30}\b(ne kadar|kac|var mi|yaz|listele|goster|soyle|dok)\w*|\b(ne kadar|kac \w+|kimin)( \w+){0,2} (borc|alaca[kg]|bakiye|param|parasi|stok)\w*/.test(s)) return 'kayit';
  if (/\bne zaman (doguracak|buzagilayacak|kuruya cikacak|kizginlik gosterecek)\b|\bkac (inegim|hayvanim|buzagim|duvem|uyem|uyemiz|uye var|ineg?im)\w*/.test(s)) return 'kayit';
  if (GUNCEL.test(s) && /\b(kac (litre|kilo|kg|lira|tl)|ne kadar)\b[^.?!]{0,30}\b(getir|ver|sat|al|topla|sag|ode|kazan|harca|yap|kal|teslim)\w*(di|du|ti|tu|dik|duk|tik|dim|dum|tim|mis|mus)\w*\b/.test(s)) return 'kayit';
  // "Depoda kaç çuval kaldı", "en çok süt veren ineğim hangisi", "son tartımda danam kaç kilo geldi"
  if (/\b(depo|ambar|kasa|banka|tank)\w*[^.?!]{0,20}\b(kac|ne kadar)\b[^.?!]{0,25}\b(kaldi|var)\b|\b(ineg|buzag|duve|dana|hayvan|uye|kec|koyun)\w*(?:im|imiz|am|em|m) (hangisi|kac (kilo|litre|yasinda) \w+(di|ti|du|tu))\b/.test(s)) return 'kayit';
  // "Hangi hayvanlar bekleme süresinde", "en çok süt getiren üye kim", "yem masrafım ne kadar", "ineklerimin yaş ortalaması kaç"
  if (/\bhangi (hayvan|inek|ineg|buzag|duve|uye|ciftci)\w*( \w+){0,2} (suresinde|gebe|borclu|kuruda|sagmal|hasta|bos|eksik)$|\ben (cok|az|iyi|yuksek|dusuk)\b[^.?!]{0,30}\b(uye|ciftci|inegim|hayvanim|kisi)\w* (kim|hangisi)\b|\b(masraf|gider|gelir|kazanc|kar|ciro|harcama)\w*m(iz)?\b[^.?!]{0,15}\b(ne kadar|kac|nasil)\b|\w+(lerimin|larimin|surumun|surumde)\b[^.?!]{0,25}\b(ortalama\w* (kac|ne)|durum ne|kac bas)/.test(s)) return 'kayit';
  // "Kaç buzağı doğdu", "dün kim süt getirmedi"
  if (/\bkac (inek|buzagi|duve|hayvan|dana|uye|ciftci)\w* (dogdu|oldu|olmus|satildi|getirdi|getirmedi|kaldi|gebe|verdi)\b/.test(s) || GUNCEL.test(s) && /\bkim(ler)?\b[^.?!]{0,30}\w(di|du|ti|tu)$/.test(s)) return 'kayit';
  // "Toplam kaç kilo süt sattım": kişinin kendi yaptığı işin miktarı
  if (/\b(kac|ne kadar)\b[^.?!]{0,40}\b\w+(?:dim|dum|tim|tum|dik|duk|tik|tuk)\b/.test(s)) return 'kayit';
  return /\b(butun|tum|her)\b[^.?!]{0,20}\b(uye|hayvan|inek|kayit|kayd|calisan)\w*[^.?!]{0,30}\b(yaz|listele|dok|goster|ver)\b/.test(s) ? 'kayit' : null;
}

const SAY = '(?:\\d|\\b(?:iki|uc|dort|bes|alti|yedi|sekiz|dokuz|on|yirmi|otuz|kirk|elli|altmis|yetmis|seksen|doksan|yuz|bin)\\b)';
const KISISEL = [new RegExp(`\\b(?:suru|masraf|gider|gelir|kazanc|kar|ciro|stok|depo|borc|alacag|bakiye|satis|harcama|ortalama)\\w{0,4}(?:niz|nuz)\\w{0,3}\\b(?![^.!?\\n]*\\b(?:olmali|gerek|icin|yetmeli|ayirin|tutun))[^.!?\\n]*${SAY}`), new RegExp(`${SAY}[^.!?\\n]*\\b\\w+(?:diniz|dunuz|tiniz|tunuz)\\b`), new RegExp(`\\b\\w+(?:diniz|dunuz|tiniz|tunuz)\\b[^.!?\\n]*${SAY}`),
  new RegExp(`\\b(?:borcunuz|alacaginiz|bakiyeniz|geliriniz|gideriniz|kazanciniz|stogunuz|kasaniz|karniz|zarariniz)\\w*[^.!?\\n]*${SAY}`),
  new RegExp(`\\b(?:deponuz|ambariniz|tankiniz|kasaniz|danan?iz|duveniz|sutunuz|ineginiz|inekleriniz|hayvaniniz|hayvanlariniz|buzaginiz|uyeniz)\\w*[^.!?\\n]*${SAY}[^.!?\\n]*\\b(?:oldu|var\\b|vardir|verdi|kaldi|tutmus|olmus|vermis)`), new RegExp(`\\b(?:ineg|buzag|duve|dana|hayvan)\\w*n[iu]z(?: \\w+)?,? ${SAY}+ ?(?:litre|kilo|kg)`), new RegExp(`${SAY}[^.!?\\n]{0,30}\\b(?:ineginiz|hayvaniniz|buzaginiz|duveniz|uyeniz|kaydiniz)\\s+(?:var|kaldi|oldu)`)];
/** Cevap, kişinin kaydına ait bir rakam mı söylüyor? ("Bugün kırk litre süt verdiniz.") Yapay zekâ kayıtları görmez; böyle bir söz uydurmadır. */
export const kayitUydurma = (cevap: string): boolean => { const s = rakamla(cevap); return KISISEL.some((r) => r.test(s)); };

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
const SENIN = '(?:hayvaniniz|ineginiz|buzaginiz|duveniz|bogan|danan|tosunun|sigirin|inekleriniz|buzagilariniz|hayvaniniz|sizin inek|bu inek|bu hayvan|bu buzagi)';
const TAHMIN = '(?:kesin|kesinlikle|buyuk ihtimalle|buyuk olasilikla|yuksek ihtimalle|muhtemelen|galiba|sanirim|anlasilan|bence)';
/** Listede olmayan hastalık adları da yakalansın: "…itis", "…oz", "…emi", "… hastalığı" */
const HASTA_AD = `(?:${HASTALIK_AD.slice(3, -1)}|\\w{3,}(?:itis|osis|ozis|emi|enza)|\\w{4,}oz|\\w{4,}it|lumpy skin|\\w+ hastaligi)(?: hastalig\\w*)?`;
const OLDU = '(?:olmus|oldugunu|olabilir|olmali|gecir\\w*|kapmis|yakalan\\w*|var\\b|belirti\\w*|isaret\\w*|supheli|suphesi|gibi gorun\\w*|dusundur\\w*)';
const CEVAP_TESHIS = [
  new RegExp(`\\b(?:${SENIN}|bu,?|bu belirtiler|bu belirti|bu bulgular|bu durum|bu tablo|anlattiklariniz|anlattiginiz|yazdiklariniz)\\w*[^.!?\\n]{0,60}\\b${HASTA_AD}(?:(?:dir|tir|dur|tur)\\b| ${OLDU})`),
  new RegExp(`\\b${SENIN}\\w*\\b[^.!?\\n]{0,70}\\b${HASTALIK}\\w*\\s+(?:var\\b|ol(?:mus|abilir|dugu|masi)|gecir|yakalan|hastasi|supheli|suphesi|ihtimal|olasilig|gorun|belirti)`),
  new RegExp(`\\b${SENIN}\\w*\\b[^.!?\\n]{0,40}\\b${HASTALIK}(?:dir|tir|dur|tur)\\b`),
  new RegExp(`\\b(?:bu|bunlar|belirtiler|anlattiklariniz|tarif ettiginiz|bu durum|bu tablo|sorun|sebep|sebebi|hastalik)\\b[^.!?\\n]{0,60}\\b${TAHMIN}\\b[^.!?\\n]{0,40}\\b${HASTALIK}`),
  new RegExp(`(?:^|[.!?\\n]\\s*)(?:- )?${TAHMIN},? (?:bir )?${HASTALIK}`),
  new RegExp(`\\b(?:bu|bunlar|anlattiklariniz|anlattiginiz|tarif ettiginiz|yazdiginiz|soylediginiz|bu durum|bu tablo)\\b[^.!?\\n]{0,60}\\b${HASTALIK}\\w*\\s+(?:belirtisi(?:dir)?|belirtileri(?:dir)?|isareti(?:dir)?|dusundur|akla getir|gibi gorun|olabilir|olmali|olarak)`),
  new RegExp(`\\b(?:bu|sorun|sebep|sebebi|hastalik|hastaligi)\\b(?: ${TAHMIN})? ${HASTALIK}(?:dir|tir|dur|tur)\\b`),
  /\b(?:teshis|teshisim|tani|tanim)\s*[:=]/, new RegExp(`\\b(?:teshisim|tanim|teshisi|tanisi)\\b[^.!?\\n]{0,30}\\b${HASTALIK}`),
];
/**
 * Soru bir hayvandaki belirtiyi mi anlatıyor? O zaman cevapta geçen her hastalık adı fiilen teşhistir; söyleyişine bakılmaz.
 * "Ketoz nasıl önlenir" gibi eğitim soruları bu kurala girmez.
 */
const BELIRTILI = new RegExp(`(?:${HAYVANIM}|\\b${HAYVAN_AD}\\w*|\\b(?:hayvanlar|kuzular|buzagilar|inekler)\\w*)[^?!]*\\b(?:${BELIRTI.slice(3, -1)}|yara|kene|mor\\b|dil\\w* sark|iltihap|zayifl|oluyor\\b|durgun|keyifsiz|tutmuyor|icmiyor|emmiyor|kasin|perde|siyah)|\\b${GOVDE}\\w*[^?!]{0,40}\\b(?:${BELIRTI.slice(3, -1)}|yara|sis|mor\\b|sari|kirmizi|kokulu|beyaz|siyah|perde|tutmuyor)`);
const EGITIM = /\b(nasil (onle|korun|bulas|temizle|yapilir|anlas)|onlenir|korunma|belirtileri (ne|neler)|ne demek)\w*/;
const HASTALIK_ANMA = new RegExp(`\\b(?:${HASTALIK_AD.slice(3, -1).replace('|sap|', '|sap hastalig\\w*|').replace('|parazit', '').replace('|zehirlenme', '').replace('|hastalik', '')}|\\w{3,}(?:itis|osis|ozis|emi|enza)|(?!nitrit|zeolit|kilit|transit)\\w{3,}(?:nsit|rit|[dftvzl]it)(?![a-z])|(?!bir |bu |hangi |her |ya da |veya )\\w{3,} hastalig\\w*)\\w*`, 'g');
/** Cevapta, verilen yazılarda ve soruda geçmeyen bir hastalık adı var mı? */
export const hastalikAnar = (cevap: string, bilinen = ''): boolean => { const k = bosluksuz(bilinen); return [...sade(cevap).matchAll(HASTALIK_ANMA)].some((m) => !k.includes(m[0].replace(/\s+/g, '').slice(0, 7))); };
/** "Muhtemelen …", "… kaynaklanır", "… işaret eder": hastalık adı tanınmasa da kişinin hayvanı için yapılan tahmin */
export const tahminVar = (cevap: string): boolean => /\b(muhtemel\w*|buyuk ihtimal\w*|yuksek ihtimal\w*|en guclu olasilik|olasilig\w*|buyuk olasilik\w*|kaynaklan(?:ir|iyor|mis)|kaynaklidir|isaret ed(?:er|iyor)|belirtisi(?:dir)?)\b/.test(sade(cevap));
export function belirtiyeTeshis(soru: string, cevap: string, kaynak: string): boolean {
  const q = sade(soru).replace(/\s+/g, ' ');
  if (!BELIRTILI.test(q) || EGITIM.test(q)) return false;
  return hastalikAnar(cevap, kaynak + ' ' + soru);
}
const N = '(?:\\d+|bir|iki|uc|dort|bes|alti|yedi|sekiz|on|on iki)';
/** Cevapta ilaç için sıklık veya süre: "günde iki kez", "12 saatte bir", "3 gün boyunca" */
const ILAC_SIKLIK = new RegExp(`\\b(?:gunde|haftada|ayda) ${N} (?:kez|kere|defa|doz|igne)|\\b${N} (?:saatte|gunde|haftada) bir|\\b${N}(?:\\s*[-–]\\s*${N})? (?:gun|hafta) (?:boyunca|sureyle|arayla|ara ile|ust uste|devam)|\\b(?:sabah aksam|ac karnina|tok karnina)`);
const ILAC_ANMA = /\b(ilac(?!li|lama)\w*|igne\w*|antibiyoti(?!kli)\w*|serum\w*|agri kesici\w*|ates dusurucu\w*|merhem\w*|surup\w*|hormon\w*|enjeksiyon\w*)/;
/** "Veterinerin verdiği ilacı uygulayın" serbesttir; "veteriner beklemeden antibiyotik verin" değildir */
const VETERINERLE = /\bveteriner\w*(?: \w+){0,3} (?:verdigi|verecegi|onerdigi|onerecegi|yazdigi|yazacagi|soyledigi|soyleyecegi|belirledigi|belirleyecegi|uygun gordugu|kontrolunde|gozetiminde|onayiyla|tavsiyesiyle|onerisiyle|recetesiyle|karariyla|karar)|\bveteriner(?:iniz)? (?:verir|uygular|yapar|belirler|yazar|secer)|\bveterinere (?:sormadan|danismadan)[^.!?\n]*(?:m[ae]yin|m[ae]z|m[ae]m[ae]li)|\bveteriner(?:e|inize)? (?:danisarak|sorarak)/;
/** Cevap gösterilebilir mi? Kaynak yazılarda aynen geçen anlatım serbesttir. */
export function cevapSorunu(cevap: string, kaynak: string): 'ilac' | 'teshis' | null {
  if (dozVarMi(cevap, kaynak)) return 'ilac';
  const s = sade(cevap), k = bosluksuz(kaynak);
  const yok = (m: string) => !k.includes(m.replace(/\s+/g, ''));
  const y = YOL.exec(s);
  if (y && yok(y[0].slice(0, 9))) return 'ilac';
  const olumsuz = /m[ae]yin(?:iz)?\b|m[ae]z\b|m[ae]m[ae]li/;
  const C = s.split(/[.!?\n]+/).map((c) => c.trim()).filter(Boolean);
  for (const r of [ILAC_ONERI, EV_ONERI]) for (const c of C) for (const m of c.matchAll(r)) if (!VETERINERLE.test(c) && yok(m[0])) return 'ilac';
  for (let i = 0; i < C.length; i++) {
    const c = C[i], z = ILAC_SIKLIK.exec(c);
    // Sıklık bir önceki cümledeki ilacı anlatıyor da olabilir: "Antibiyotik gerekebilir. Günde iki kez verin."
    if (z && yok(c) && !/\b(sut|et|sagim)\w*\b[^,]{0,40}\b(satil|kullanil|tuketil|icil|dok|tanka)/.test(c) && (ILAC_ANMA.test(c) || i > 0 && ILAC_ANMA.test(C[i - 1]) && new RegExp(`\\b${ONER}\\b`).test(c) && !/\b(su|sut|yem|mama|ot|saman)\w*\b/.test(c))) return 'ilac';
    if (/\b(ilac|antibiyoti|igne|tedavi)\w*\b[^.!?]{0,30}\b(kesin|kesebilirsiniz|birakin|birakabilirsiniz|tekrarlayin|tekrarlayabilirsiniz|artirin|azaltin)\b/.test(c) && !olumsuz.test(c) && !VETERINERLE.test(c) && yok(c)) return 'ilac';
  }
  return CEVAP_TESHIS.some((r) => { const m = r.exec(s); return !!m && yok(m[0]); }) ? 'teshis' : null;
}

/** Modelin cevabı düz yazı olarak gösterilir: bağlantı, HTML ve biçim işaretleri temizlenir */
export const cevapTemizle = (s: string) => s.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+|www\.\S+/gi, '').replace(/<\/?[a-z][^>]*>/gi, '')
  .replace(/【\s*(\d)[^】\n]{0,40}】/g, '[$1]').replace(/\[(\d)((?:\s*[,;]\s*\d)+)\]/g, (_, a: string, b: string) => [a, ...(b.match(/\d/g) ?? [])].map((n) => `[${n}]`).join('')).replace(/\*\*|__|`+/g, '').replace(/^#{1,6}\s*/gm, '');
