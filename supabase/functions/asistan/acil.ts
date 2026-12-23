/**
 * Agrovia AI – beklemeden veteriner gereken durum (Sürüm 4.86). Cevabın başına yapay zekâdan bağımsız olarak "hemen veteriner" yazılır.
 * Kural bilerek geniştir: gereksiz bir "arayın" zarar vermez, eksik olanı verir. Yine de kaçarsa hasta hayvan metninin kendisi acil belirtileri sayar (talimat.ts).
 * Her satır bir hayati iştir (nefes, kan, ayakta durma, doğum, karın, bilinç, zehir ve kaza); tek tek hastalık adı aranmaz.
 */
import { sade } from './arama.ts';

/** "-miyor, -mıyo, -medi, -amıyor, yok, kesildi, durdu": işin olmadığını söyleyen sonlar */
const OLMUYOR = '(?:m[iu]yo\\w*|[ae]m[iu]yo\\w*|m[ae]d[iu]\\w*|[ae]m[ae]d[iu]\\w*|m[iu]yr\\w*)';
const YAVRU = '(?:yavru|buzagi|ayak|ayag|bas\\b|basi|kafasi|dogum|dogur)';
const ACIL: RegExp[] = [
  // Nefes ve boğulma
  new RegExp(`\\b(?:nefe[sz]|soluk|solug|solunum|hava\\b|havasiz)\\w*[^.?!]{0,20}\\b(?:al${OLMUYOR}|alam\\w*|yok\\b|zor\\w*|kes(?:il|ik)\\w*|darl\\w*|tikan\\w*|dur(?:du|uyo)\\w*)|\\b(?:solu|nefeslen)\\w*?${OLMUYOR}|\\b(?:nefessiz|soluksuz|havasiz) kal\\w*`),
  /\b(?:agzi|agiz)\w* acik\b[^.?!]{0,15}\b(?:solu|nefes)\w*|\bdil\w*\b[^.?!]{0,12}\b(?:mor|mosmor|morar\w*|disari\w*|sark\w*)\b/,
  /\bbogul(?:uyo|du|mak uzere|acak)\w*|\bbogaz\w*[^.?!]{0,25}\b(?:kacti|takil|tikan|kaldi|sikis)\w*|\b(?:patates|elma|pancar|naylon|poset|ip\b|tel\b|civi|koca\w*)\w*[^.?!]{0,12}\b(?:yuttu|yutmus|takildi|kacti)/,
  // Kan
  /\bkan\b[^.?!]{0,20}\b(?:bosal|fiskir|durm[au]|kesilm[ei]|ak(?:iyo|ti|mis|mak)|gol)\w*|\b(?:oluk|saril|cok|surekli|durmayan|durmuyo\w*|fazla|bol)\b[^.?!]{0,18}\bkan(?:ama|iyo|amasi|li)?\b|\bkan(?:ama)?\w* (?:durmuyo|kesilmiyo|dinmiyo)/,
  // Ayakta duramama, tepki vermeme, kasılma
  /\b(?:kalkam|kalkmiyo|ayaga kalk\w*(?:m[iu]yo|am))\w*|\b(?:dogrulam|dogrulm)\w*|\bayakta (?:duram|durmuyo)\w*|\b(?:yere|yerde)\b[^.?!]{0,30}\b(?:yigil|yikil|serildi|kalkm|kaldiram|kipirdam|hala|cirp|debelen)\w*|\b(?:yigil|yikil|devril)(?:di|mis|iyo)\w*|\bhala yerde\b/,
  /\b(?:kafasini|basini|boynunu) kald(?:iram|irm)\w*|\b(?:tepki|ses) ver(?:mi|me)\w*|\btepkisiz|\bkipirda(?:mi|ma|yam)\w*|\bgoz\w* kay(?:di|mis|iyo)\w*|\bcirp(?:iyo|ini)\w*|\bkasil(?:iyo|di|ip)\w*|\b(?:havale|kriz|nobet) gec\w*|\bbayil(?:di|mis|iyo)|\bkomada|\bbilinci\w*|\b(?:olmek uzere|can cekis|can ver)\w*|\bkas ?kati\b|\byere (?:dus|cok)(?:t[iu]|m[iu]s|[iu]yo)\w*/,
  // Doğum ve rahim
  new RegExp(`\\bdogum\\w* (?:yapam|yaptiram|gerceklesm|basaram|ilerlem|durdu)\\w*|\\b(?:dogur|buzagilay?)[ae]m(?:iyo|adi|edi)\\w*|\\b(?:sancisi|sanci) (?:cek|tut|var|gir)\\w*`),
  new RegExp(`\\b${YAVRU}\\w*(?![^.?!]*\\b(?:ekran|liste|uygulama|kayit|kayd|sayfa|menu|rapor|bildirim|excel)\\w*)[^.?!]{0,40}\\b(?:ilerle(?:m|me yok)\\w*|gelmiyo|cikmiyo|cikmadi|cikamadi|takildi|sikisti|ters (?:geliyo|duruyo|geldi))`),
  // Doğumda yavrunun bir yeri göründü ve saatlerdir öyle: ilerleme olmadığı süreden veya "aynı, değişmedi" sözünden anlaşılır
  /\b(?:yavru|dogum|buzagi)\w*[^.?!]{0,40}\b(?:tirnag|ayag|ayak|bacag|bacak|bas|kafa|burn|gorun)\w*[^.?!]{0,40}\b(?:saat|ayni|degism|hala|beri)\w*|\bsuyu (?:geldi|patladi)[^.?!]{0,30}\b(?:saat|hala)\w*/,
  /\b(?:rahim|rahmi|dolyatagi|yatag)\w*[^.?!]{0,20}\b(?:cikti|disar|sark)|\b(?:arka|et|parca|bagirsa)\w*[^.?!]{0,20}\bsark(?:t[iu]|m[iu]s|[iu]yo)\w*|\b(?:arkasin|altin)dan\b[^.?!]{0,30}\b(?:et|parca|top gibi|torba|kese|bagirsa)\w*[^.?!]{0,20}\b(?:cik|sark|geldi)\w*|\b(?:saat|sabahtan|dunden|geceden)\w*[^.?!]{0,30}\b(?:yavru|buzagi|dogum)\w* (?:hala )?yok\b|\bikin(?:iyo|di|ip)\w*|\bici (?:disina|disari)\b/,
  // Karın şişmesi
  /\b(?:karni|karin|sol taraf|sol yan|sol bogur|govdesi)\w*[^.?!]{0,25}\b(?:davul|balon|kocaman|top gibi|cok sis|asiri sis|birden sis|aniden sis|gerildi|gergin)/,
  /\b(?:yonca|mera|yas ot|taze ot|fig|tahil|arpa|bugday|un)\w*[^.?!]{0,40}\bsis(?:t[iu]|m[iu]s|[iu]yo)\w*/,
  // Zehir ve kaza
  /\b(?:ilacli|ilaclan\w*|tarim ilac\w*|gubreli|fare zehri|kimyasal|boya|mazot|deterjan|antifriz)\b[^.?!]{0,25}\b(?:yedi|yemis|yalad|yalamis|icti|icmis|yuttu)\w*|\bzehirlen(?:di|mis|iyo)|\bzeh(?:ir|r)\w*[^.?!]{0,12}\b(?:yedi|yemis|yuttu|yalad|yalamis|icti|icmis)|\bboynu\w*[^.?!]{0,15}\b(?:sikis|dolan|takil)(?:t[iu]|d[iu]|m[iu]s)\w*|\b(?:yilan|akrep|ari)\b[^.?!]{0,15}\b(?:sok|isir)\w*|\b(?:kuyu|cukur|ucurum|kanal|dere)\w* (?:dus|yuvarlan)(?:t[iu]|m[iu]s|d[iu])\w*|\b(?:elektrik|yildirim|araba|traktor|kamyon|tren)\b[^.?!]{0,12}\b(?:carp|cak|dus|ez)\w*|\b(?:bacag|ayag|kalca|boynuz)\w* kiril(?:di|mis)\w*/,
];
/**
 * Hayati iş sözleri (Sürüm 4.88): tek başına acil saymak için değil, hayvanın hasta veya kazaya uğramış olduğu zaten anlaşılınca kullanılır.
 * O durumda nefes, kan, hareketsizlik veya kaza sözünün nasıl söylendiğine bakılmaz; "soluğu zayıf", "kanı durduramıyoruz", "hareketsiz duruyor" için ayrı kalıp yazılmaz.
 */
const HAYATI = /\b(?:nefe[sz]\w*|solu(?!can)\w*|havasiz\w*|hava\w* (?:al|cek)\w*|bogul\w*|hareketsiz\w*|hareket\w* (?:yok|et)\w*|kimilda\w*|kipirda\w*|tepki\w*|bilin(?:c|siz)\w*|baygin\w*|bayil\w*|asili|(?:yildirim|elektrik)\w*(?: \w+)? (?:carp|dus|isabet|vur|kapil)\w*(?:[dt]i|[dt]u|mis|mus)\b.*|gocuk\w*|enkaz\w*|havale\w*|nobet\w*)\b/;
const KANAMA = /(?<!\b(?:az|hafif|biraz|azicik) )\bkan(?:i|li|a|iyo\w*|ama\w*|adi)?\b(?! (?:tahlil|test|ornek|sonuc|parazit|grub)\w*)/;
/** `hasta`: hayvanın hasta olduğu başka kuralla anlaşıldı. Değilse yalnız olay anlatan cümlede (hasta.ts → olayMi) sorulmalıdır. */
export const hayatiMi = (soru: string, hasta: boolean): boolean => { const s = sade(soru).replace(/['’]/g, '').replace(/\s+/g, ' '); return HAYATI.test(s) || hasta && KANAMA.test(s); };
/** Uygulama işi veya genel eğitim sorusu: "doğum gerçekleşmeyenler listesi", "kanama nasıl önlenir" */
const DEGIL = /\b(?:nasil (?:onle|korun|engel)|onlenir|onlemek|olmasin diye|olmamasi icin)\w*/;
/** Durum bekletilemeyecek kadar ağır görünüyor mu? */
export function acilMi(soru: string): boolean {
  const s = sade(soru).replace(/['’]/g, '').replace(/\s+/g, ' ');
  if (DEGIL.test(s)) return false;
  // "Ölüyor" sadeleşince "oluyor" ile karışır; özgün yazımına bakılır
  return ACIL.some((r) => r.test(s)) || /(?<!\p{L})ölü(?:yo\p{L}*|cek)(?!\p{L})/u.test(soru.toLocaleLowerCase('tr'));
}
