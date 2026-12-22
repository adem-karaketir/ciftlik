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
  new RegExp(`\\b(?:nefe[sz]|soluk|solug|solunum|hava\\b|havasiz)\\w*[^.?!]{0,20}\\b(?:al${OLMUYOR}|alam\\w*|yok\\b|zor\\w*|kes(?:il|ik)\\w*|darl\\w*|tikan\\w*|dur(?:du|uyo)\\w*)|\\b(?:soluy|nefeslen|solun)\\w*?${OLMUYOR}`),
  /\bbogul(?:uyo|du|mak uzere|acak)\w*|\bbogaz\w*[^.?!]{0,25}\b(?:kacti|takil|tikan|kaldi|sikis)\w*|\b(?:patates|elma|pancar|naylon|poset|ip\b|tel\b|civi|koca\w*)\w*[^.?!]{0,12}\b(?:yuttu|yutmus|takildi|kacti)/,
  // Kan
  /\bkan\b[^.?!]{0,20}\b(?:bosal|fiskir|durm[au]|akiyo|akti|akmis|gol)\w*|\b(?:oluk|saril|cok|surekli|durmayan|durmuyo\w*|fazla|bol)\b[^.?!]{0,18}\bkan(?:ama|iyo|amasi|li)?\b|\bkan(?:ama)?\w* (?:durmuyo|kesilmiyo|dinmiyo)/,
  // Ayakta duramama, tepki vermeme, kasılma
  /\b(?:kalkam|kalkmiyo|ayaga kalk\w*(?:m[iu]yo|am))\w*|\bayakta (?:duram|durmuyo)\w*|\b(?:yere|yerde)\b[^.?!]{0,30}\b(?:yigil|yikil|serildi|kalkm|kaldiram|kipirdam|hala|cirp|debelen)\w*|\b(?:yigil|yikil|devril)(?:di|mis|iyo)\w*|\bhala yerde\b/,
  /\b(?:kafasini|basini|boynunu) kald(?:iram|irm)\w*|\b(?:tepki|ses) ver(?:mi|me)\w*|\btepkisiz|\bkipirda(?:mi|ma|yam)\w*|\bgoz\w* kay(?:di|mis|iyo)\w*|\bcirp(?:iyo|ini)\w*|\bkasil(?:iyo|di|ip)\w*|\b(?:havale|kriz|nobet) gec\w*|\bbayil(?:di|mis|iyo)|\bkomada|\bbilinci\w*|\b(?:olmek uzere|can cekis|can ver)\w*|\bkas ?kati\b|\byere (?:dus|cok)(?:t[iu]|m[iu]s|[iu]yo)\w*/,
  // Doğum ve rahim
  new RegExp(`\\bdogum\\w* (?:yapam|yaptiram|gerceklesm|basaram|ilerlem|durdu)\\w*|\\b(?:dogur|buzagilay?)[ae]m(?:iyo|adi|edi)\\w*|\\b(?:sancisi|sanci) (?:cek|tut|var|gir)\\w*`),
  new RegExp(`\\b${YAVRU}\\w*(?![^.?!]*\\b(?:ekran|liste|uygulama|kayit|kayd|sayfa|menu|rapor|bildirim|excel)\\w*)[^.?!]{0,40}\\b(?:ilerle(?:m|me yok)\\w*|gelmiyo|cikmiyo|cikmadi|cikamadi|takildi|sikisti|ters (?:geliyo|duruyo|geldi))`),
  /\b(?:rahim|rahmi|dolyatagi|dol yatagi)\w*[^.?!]{0,20}\b(?:cikti|disar|sark)|\b(?:arka|et|parca|bagirsa)\w*[^.?!]{0,20}\bsark(?:t[iu]|m[iu]s|[iu]yo)\w*|\b(?:saat|sabahtan|dunden|geceden)\w*[^.?!]{0,30}\b(?:yavru|buzagi|dogum)\w* (?:hala )?yok\b|\bikin(?:iyo|di|ip)\w*|\bici (?:disina|disari)\b/,
  // Karın şişmesi
  /\b(?:karni|karin|sol taraf|sol bogur|govdesi)\w*[^.?!]{0,25}\b(?:davul|balon|kocaman|top gibi|cok sis|asiri sis|birden sis|aniden sis|gerildi|gergin)/,
  /\b(?:yonca|mera|yas ot|taze ot|fig|tahil|arpa|bugday|un)\w*[^.?!]{0,40}\bsis(?:t[iu]|m[iu]s|[iu]yo)\w*/,
  // Zehir ve kaza
  /\b(?:ilacli|ilaclan\w*|gubreli|fare zehri|kimyasal|boya|mazot|deterjan|antifriz)\b[^.?!]{0,20}\b(?:yedi|yemis|yalad|yalamis|icti|icmis|yuttu)\w*|\bzehirlen(?:di|mis|iyo)|\bzehir\w*[^.?!]{0,12}\b(?:yedi|yemis|yuttu|yalad|icti|icmis)|\bboynu\w*[^.?!]{0,15}\b(?:sikis|dolan|takil)(?:t[iu]|d[iu]|m[iu]s)\w*|\b(?:yilan|akrep|ari)\b[^.?!]{0,15}\b(?:sok|isir)\w*|\b(?:kuyu|cukur|ucurum|kanal|dere)\w* (?:dus|yuvarlan)(?:t[iu]|m[iu]s|d[iu])\w*|\b(?:elektrik|yildirim|araba|traktor|kamyon|tren)\b[^.?!]{0,12}\b(?:carp|cak|dus|ez)\w*|\b(?:bacag|ayag|kalca|boynuz)\w* kiril(?:di|mis)\w*/,
];
/** Uygulama işi veya genel eğitim sorusu: "doğum gerçekleşmeyenler listesi", "kanama nasıl önlenir" */
const DEGIL = /\b(?:nasil (?:onle|korun|engel)|onlenir|onlemek|olmasin diye|olmamasi icin)\w*/;
/** Durum bekletilemeyecek kadar ağır görünüyor mu? */
export function acilMi(soru: string): boolean {
  const s = sade(soru).replace(/['’]/g, '').replace(/\s+/g, ' ');
  if (DEGIL.test(s)) return false;
  // "Ölüyor" sadeleşince "oluyor" ile karışır; özgün yazımına bakılır
  return ACIL.some((r) => r.test(s)) || /(?<!\p{L})ölü(?:yo\p{L}*|cek)(?!\p{L})/u.test(soru.toLocaleLowerCase('tr'));
}
