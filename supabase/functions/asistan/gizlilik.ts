/**
 * Agrovia AI – kişisel bilgi temizliği (sunucuda, dışarı gitmeden önce). Ortama bağlı değildir.
 * Numaralar, adresler, plaka, konum, bağlantı, kişi ve çiftlik adları silinir. Türkçe harfsiz ve büyük harfli yazımlar da yakalansın diye
 * ad ve adres kuralları metnin sadeleştirilmiş kopyasında aranır, silme asıl metinde yapılır. Bağlamı ve büyük harfi olmayan, listede
 * bulunmayan bir ad ("toprak geldi") ayıklanamaz; ekranda bu yüzden sürekli uyarı durur.
 */
import { sade } from './arama.ts';

// deno-lint-ignore no-control-regex
// eslint-disable-next-line no-control-regex
const GORUNMEZ = /[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;
/** Görünmez ve yön değiştiren karakterler silinir, tam genişlikte rakamlar normale çevrilir, boşluklar toplanır */
export const duzMetin = (s: string) => s.normalize('NFKC').replace(GORUNMEZ, ' ').replace(/[^\S\n]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();

const HARF_YOK = '(?![\\p{L}\\d])', ONCE_YOK = '(?<![\\p{L}\\d])';
const SAYI_SOZ = '(?:sıfır|bir|iki|üç|dört|beş|altı|yedi|sekiz|dokuz|on|yirmi|otuz|kırk|elli|altmış|yetmiş|seksen|doksan|yüz)';

const KURAL: [RegExp, string][] = [
  [/[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}/gi, '[kimlik]'],
  // E-posta: Türkçe harfli, boşluklu, "(at)" veya "et … nokta com" yazılmış olsa da; "@kullanıcı" da silinir
  [/[\p{L}\p{M}\d._%+'-]+\s?(?:@|[([]\s?(?:at|et)\s?[)\]])\s?[\p{L}\p{M}\d-]+(?:\s?(?:\.|[([]\s?(?:dot|nokta)\s?[)\]])\s?[\p{L}\p{M}\d-]+)*/giu, '[e-posta]'],
  [/[\p{L}\d._%+-]+\s+(?:at|et)\s+[\p{L}\d-]+(?:\s*(?:\.|\s(?:nokta|dot)\s)\s*(?:com|net|org|edu|gov|tr))+(?![\p{L}\d])/giu, '[e-posta]'],
  [/[\p{L}\d._%+-]+\s+(?:gmail|hotmail|outlook|yahoo|icloud|yandex|mynet)\s*(?:\.|nokta)\s*com(?![\p{L}\d])/giu, '[e-posta]'],
  [/@[\p{L}\d._-]{2,}/gu, '[e-posta]'],
  [/(?:https?:\/\/|www\.)\S+/gi, '[bağlantı]'],
  [/\bTR[\s.-]?\d{2}(?:[\s.-]?\d{4}){5}[\s.-]?\d{2}\b/gi, '[IBAN]'],
  [/\bTR[\s.-]?\d(?:[\s.-]?\d){5,13}(?!\d)/gi, '[küpe no]'],
  [/(?<![\d.])[-+]?\d{1,3}[.,]\d{4,}\s*[,;/ ]\s*[-+]?\d{1,3}[.,]\d{4,}(?!\d)/g, '[konum]'],
  [/(?<!\d)(?:(?:\+|00)?90[\s(./-]*)?(?:\(?0[\s(./-]*)?\(?[2-5]\d{2}[\s)./-]*\d{3}[\s./-]*\d{2}[\s./-]*\d{2}(?!\d)/g, '[telefon]'],
  // T.C. kimlik numarası, araya ayraç konmuş olsa da; tarihle başlayan yazı değildir
  [/(?<![\d.,])(?!\d{1,2}[./-]\d{1,2}[./-]\d{4})[1-9](?:[ ./-]?\d){10}(?![\d.,]*\d)/g, '[numara]'],
  [/(?<![\d.,])\d(?:[ -]?\d){8,}(?![\d.,]*\d)/g, '[numara]'],
  [new RegExp(`${ONCE_YOK}${SAYI_SOZ}(?:\\s+${SAYI_SOZ}){5,}${HARF_YOK}`, 'giu'), '[numara]'],
  // Küpe / kulak numarası sözle belirtilmişse kısa numara da silinir
  [/(?<=(?:küpe|kulak)\p{L}*\s*(?:(?:no|numara)\p{L}*)?\s*[:#.]?\s*)\d{3,}(?!\d)/giu, '[küpe no]'],
  [/(?<!\d)\d{3,}(?=\s*(?:no(?:lu)?|numaralı)?\s*(?:küpeli|kulak numaralı))/giu, '[küpe no]'],
  // Plaka: büyük harfli yazım veya "plaka" sözüyle
  [/(?<![\p{L}\d.,])(?:0[1-9]|[1-7]\d|8[01])\s?(?!(?:TL|KG|LT|CC|ML|GR|CM|MM|KM|HP|KW|SAAT|GÜN|GUN|AY|YAŞ|YIL|BAŞ|TON)\s)[A-ZÇĞİÖŞÜ]{1,3}\s?\d{2,5}(?![\p{L}\d])/gu, '[plaka]'],
  [/(?<=plaka\p{L}*\s*[:.]?\s*)\d{2}\s?\p{L}{1,3}\s?\d{2,5}(?![\p{L}\d])/giu, '[plaka]'],
];

/* ---------- Ad, çiftlik adı ve adres: sadeleştirilmiş kopyada aranır ---------- */
/** Harf sayısı değişmeden sadeleştirir: "MAHALLESİ" → "mahallesi"; yerler asıl metinle aynı kalır */
const katla = (s: string) => s.replace(/[^\0-@[-`{-~]/gu, (h) => { const k = sade(h); return k.length === h.length ? k : h; });
/** Yaygın adlar. Günlük kelime olanlar (Deniz, Çiçek, Bahar, Toprak, Yaşar, Durmuş, Hakkı…) bilerek yoktur; onlar soyadı veya "Bey" gibi bir sözle birlikteyse silinir */
const AD = ('ahmet mehmet mustafa ali huseyin hasan ibrahim ismail osman yusuf omer halil suleyman abdullah abdurrahman abdulkadir mahmut recep salih kemal orhan hakan serkan volkan erkan gokhan murat emre fatih kadir '
  + 'bekir ebubekir cemal cemil celal celalettin hamza ilyas veli saban sukru nuri riza selim sinan tahir turgut turgay yakup yasin zeki adem cengiz ercan erdal erdem erol ersin ertan ertugrul ferhat ferit hamit harun hikmet ihsan levent necati nevzat '
  + 'ekrem enver fahri faruk fikret gurkan haluk haydar idris irfan ismet kamil kazim kenan kerem koray lutfi mahir mehmetcan melih mert mesut mevlut mikail muhammed muhammet muharrem muzaffer naci nazim necdet necmettin nedim nihat nurettin oguz oguzhan okan oktay '
  + 'ozan ozcan ozkan rasim rasit remzi resul rifat sabri sadettin salim sami sedat selahattin semih serdar seref seyit sezai suat fuat taner tarik tolga tuncay tuncer vahit vedat veysel yunus yigit ziya alper alperen batuhan berkay burak enes furkan bulent cevdet cihan '
  + 'fatma ayse aysenur emine hatice zeynep elif meryem serife zehra hanife havva zeliha hacer fadime rabia esra kubra busra merve ozlem hulya songul gulsum nurcan sevim ayten aysel aysun aynur nuray '
  + 'asiye cemile ebru emel esma ezgi gulay gulcan gulsen gulten hamide hilal irem kezban makbule melike meral muazzez naciye nazife nazli necla nermin nesrin neslihan nevin nurhan nurten perihan remziye sabriye saliha selma sehriban sibel sukran sukriye tugba tugce turkan yeliz zubeyde zuleyha').split(' ').join('|');
const SOYAD = '(?:yilmaz|kaya|demir|demirci|celik|sahin|yildiz|yildirim|ozturk|aydin|aydogan|ozdemir|arslan|aslan|dogan|kilic|cetin|kara|karaca|koc|kurt|ozkan|simsek|polat|korkmaz|erdogan|yavuz|can|acar|aktas|aksoy|tekin|ates|gunes|bulut|keskin|turan|guler|avci|tas|unal|bozkurt|gul|duman|sari|ozer|eren|uysal|uzun|tunc|coskun|kaplan|karakaya|toprak|yalcin|yuksel|isik|ay|sen|er|soylu|akin|akbulut|[a-z]{2,}(?:oglu|gil))';
const KISI_EK = "(?:['’][a-z]{1,6}|e|a|i|u|in|un|ten|tan|den|dan|de|da|te|ta|le|la|ye|ya|yi|yu|nin|nun)?";
const EK = "(?:['’]?[a-z]{0,6})", B_ = '(?<![\\p{L}\\d])', _B = '(?![\\p{L}\\d])', K2 = '[a-z]{2,}(?:-[a-z]{2,})?';
/** Ad olamayacak kelimeler: ırk, hayvan, yem, uygulama ve soru sözleri */
const DEGIL = new RegExp('^(?:holstein|simental|montofon|jersey|angus|sarole|limuzin|hereford|belcika|kirmizi|melez|buzag|ine[kg]|duve|tosun|koyun|hayvan|silaj|yonca|bugday|saman|kepek|kuspe|agrovia|excel|whatsapp|'
  + 'bakanl|devlet|turkiye|avrupa|kooperat|ciftlik|ciftlig|ciftci|finans|rapor|uygulama|panel|ayarlar|yardim|nasil|neden|nerede|nereye|kucuk|benim|bizim|bizde|sizin|kendi|merhaba|selam|tesekkur|lutfen|gunluk|aylik|dogum|gebe|sagmal|mastitis|ketoz|asidoz|brusel|kurban|dunya)|'
  + '^(?:brown|esmer|siyah|alaca|yerli|cins|irk|dana|boga|manda|mandi|keci|kuzu|sut|yem|arpa|misir|stok|ne|niye|kac|hangi|pdf|bu|su|o|bir|her|en|cok|az|iyi|guzel|yeni|eski|buyuk|bey|hanim|evet|hayir|acil|gunde|sabah|aksam|kuru|asi|ilac|kupe|sap)$');
/** Çiftlik, kooperatif ve köy sözünün önünde geldiğinde ad sayılmayan genel kelimeler */
const GENEL = new RegExp('^(?:sut|besi|damizlik|inek|sigir|manda|buzagi|hayvan|hayvancilik|aile|koyun|keci|tavuk|organik|modern|ornek|deneme|buyuk|kucuk|orta|yeni|eski|kendi|bir|bu|su|o|hangi|her|diger|baska|benim|bizim|sizin|onun|tarim|tarimsal|kalkinma|kredi|sulama|uretim|uretici|entegre|iyi|guzel|karli|ayni|butun|tum|ve|veya|ile|icin|gibi|olan|olarak|dag|orman|ova|ilk|son|ciftci|baglama|baskasinin|tek|ortak|komsu|yan|kac|kendine|islak|temiz|bos|dolu|satilik|kiralik|nasil|ne|birlik|merkez|uye|agrovia|surdurulebilir|akilli|dijital|turk|turkiye|avrupa)$|(?:[aeiou]n[iu]n|[^aeiou][iu]n|[iu]m)$');
interface Katli { r: RegExp; y: string; /** eşleşen kısım gerçekten ad mı? asıl yazı ve sade yazı verilir */ uygun?: (asil: string, k: string) => boolean; /** ikinci kelime ad değilse yalnız ilki silinir */ ilk?: boolean; /** eşleşmenin başındaki, ada ait olmayan harf sayısı (silinmez) */ basla?: (asil: string, k: string) => number }
const buyuk = (w: string) => /^\p{Lu}/u.test(w), sozluk = (s: string) => s.split(/\s+/);
const kisiMi = (asil: string, k: string) => { const A = sozluk(asil), L = sozluk(k); return A.every(buyuk) && !DEGIL.test(L[0]); };
const kf = (x: string) => new RegExp(x, 'gu');
/** Sözün hemen önünde özel ad var mı? Genel kelimeler atlanır: "Yeşilova Süt" → Yeşilova; "Artı bakiye kooperatifin" → yok */
const ozelAdVar = (asil: string, k: string) => { const A = sozluk(asil), L = sozluk(k); let i = L.length - 1; while (i >= 0 && GENEL.test(L[i])) i--; return i >= 0 && buyuk(A[i]) && !DEGIL.test(L[i]); };
/** Mahalle, sokak gibi bir yerin adı değil kendisi anlatılıyor: "yeni bir mahalle", "her sokak". Numara veya kısaltma varsa gerçek adrestir. */
const YER_BELIRSIZ = /(?:^|\s)(?:bir|bu|su|o|hangi|her|diger|baska|ayni|butun|tum|kac|herhangi|birkac)\s+(?:mahalle|sokak|sokag|cadde|apartman)[a-z]*$/;
/** İki kelimelik adın ilk kelimesi ad olamaz: "götürürken Yeşil mahalle" → yalnız "Yeşil mahalle" silinir, sorunun fiili kalır */
const FIIL = /^(?:[a-z]+(?:[ae]rken|[iu]rken|[iu]yorum|[iu]yoruz|[ae]c[ae]g[iu]m|[iu]nca|[iu]nce)|icin|bir|bu|su|her|ve|ile|yem|sut)$/;
const IL = 'adana|adiyaman|afyon|afyonkarahisar|agri|aksaray|amasya|ankara|antalya|ardahan|artvin|aydin|balikesir|bartin|batman|bayburt|bilecik|bingol|bitlis|bolu|burdur|bursa|canakkale|cankiri|corum|denizli|diyarbakir|duzce|edirne|elazig|erzincan|erzurum|eskisehir|gaziantep|giresun|gumushane|hakkari|hatay|igdir|isparta|istanbul|izmir|kahramanmaras|karabuk|karaman|kars|kastamonu|kayseri|kilis|kirikkale|kirklareli|kirsehir|kocaeli|konya|kutahya|malatya|manisa|mardin|mersin|mugla|mus|nevsehir|nigde|ordu|osmaniye|rize|sakarya|samsun|sanliurfa|siirt|sinop|sivas|sirnak|tekirdag|tokat|trabzon|tunceli|usak|van|yalova|yozgat|zonguldak';
const KATLI: Katli[] = [
  // Adres: "Selçuklu Mah. Lale Sk. No:5 D:3", "Çumra ilçesi", "Karatay/Konya"
  { r: kf(`${B_}(?:[a-z\\d.]+\\s+){1,2}(?:mahalle(?:si)?|mah\\b\\.?|mh\\.|sokag[i]|sokak|sok\\.|sk\\.|cadde(?:si)?|cad\\b\\.?|cd\\.|bulvari|blv\\b\\.?|apartmani|apt\\b\\.?|sitesi(?=[\\s,]+(?:[a-z]\\s*blok|no|kat|daire)))[a-z]{0,5}(?:[\\s,]*(?:(?:kapi\\s*)?no|daire|kat|blok|d|k)?\\s*[:.]?\\s*\\d+[a-z]?(?:\\s*/\\s*[a-z\\d]+)*)*${_B}`), y: '[adres]', uygun: (_a, k) => !YER_BELIRSIZ.test(k),
    basla: (a, k) => { const L = sozluk(k); return L.length > 2 && FIIL.test(L[0]) && !/^(?:mah|mh|sok|sk|cad|cd|blv|bulvar|apart|apt|site)/.test(L[1]) ? a.search(/\s\S+\s/) + 1 : 0; } },
  { r: kf(`${B_}(?:kapi\\s*no|daire|adresim|posta kodu)\\s*[:.]?\\s*\\d+(?:/[a-z\\d]+)*${_B}`), y: '[adres]' },
  { r: kf(`(?<=${B_}adres(?:im|imiz|i)?\\s*:\\s*)[^\\s][^\\n]{3,}`), y: '[adres]' },
  { r: kf(`${B_}${K2}\\s+(?:koyu(?:n[a-z]{1,4})?|ilcesi[a-z]{0,4}|beldesi[a-z]{0,4}|kasabasi[a-z]{0,4}|mevkii?[a-z]{0,4}|yaylasi[a-z]{0,4})${_B}`), y: '[adres]',
    // "koyu renkli" ile karışmasın: Türkçe harfsiz yazımda yalnız büyük harfle başlayan ad silinir
    // "Koyunum, koyunumuzun" yer adı değil, kişinin koyunudur
    uygun: (a, k) => !/\skoyunum/.test(k) && !GENEL.test(sozluk(k)[0]) && !DEGIL.test(sozluk(k)[0]) && (buyuk(a) || !/\skoyu/.test(k) || /\s[Kk]öy/.test(a)) && !(/\skoyu$/.test(k) && !/[ÖöKk]öy|KÖY/.test(a) && !/\sKo?/.test(a)) },
  { r: kf(`${B_}${K2}\\s*/\\s*(?:${IL})${_B}`), y: '[adres]', uygun: (a) => buyuk(a) }, { r: kf(`${B_}(?:${IL})\\s*/\\s*${K2}${_B}`), y: '[adres]', uygun: (a) => buyuk(a) },
  // Çiftlik, firma ve kooperatif adı
  { r: kf(`(?<=${B_}(?:ciftligim|isletmem|firmam|sirketim|kooperatifim|mandiram)(?:iz)?in\\s+(?:adi|ismi)\\s*:?\\s+)(?!ne${_B}|nasil|nere|degis|yanlis|yok|var)${K2}(?:\\s+${K2})?`), y: '[çiftlik adı]' },
  { r: kf(`(?<=${B_}(?:ciftlik|isletme|firma|sirket|kooperatif)\\s+(?:adi|ismi)\\s*:?\\s+)${K2}(?:\\s+${K2}){0,2}`), y: '[çiftlik adı]', uygun: kisiMi },
  { r: kf(`${B_}(?:s\\.?\\s?s\\.?\\s+)?(?:${K2}\\s+){1,5}(?:kooperatif(?:i|imiz)|koop\\.|ltd\\b\\.?|limited|a\\.s\\.|anonim)${EK}(?:\\s*sti\\.?)?${_B}`), y: '[çiftlik adı]', uygun: (a, k) => ozelAdVar(a.replace(/\s+\S+$/, ''), k.replace(/\s+\S+$/, '')) },
  { r: kf(`${B_}(?:${K2}\\s+){1,3}(?:ciftli(?:k|gi)|tarim|hayvancilik|besicilik|mandira(?:si)?|sut urunleri|gida)${EK}${_B}`), y: '[çiftlik adı]',
    uygun: (a, k) => { const A = sozluk(a), son = /ciftli/.test(k) ? 1 : 0; return (son || buyuk(A[A.length - 1])) && ozelAdVar(A.slice(0, -1).join(' '), sozluk(k).slice(0, -1).join(' ')); } },
  { r: kf(`${B_}${K2}\\s+ciftligi(?:['’]?n[a-z]{1,4}|miz[a-z]{0,4})?${_B}`), y: '[çiftlik adı]', uygun: (_a, k) => !GENEL.test(sozluk(k)[0]) && !DEGIL.test(sozluk(k)[0]) },
  // Kişi adı: "benim adım …", "Ben Toprak Kaya,", "komşum Toprak", "Ahmet Bey", yaygın ad ve soyadı
  { r: kf(`(?<=${B_}benim (?:adim|ismim)\\s*:?\\s+)${K2}(?:\\s+${K2})?`), y: '[ad]', uygun: (a, k) => !DEGIL.test(k) && (!/\s/.test(a) || buyuk(sozluk(a)[1]) || !buyuk(a)) },
  { r: kf(`(?<=${B_}(?:adim|ismim|soyadim|adi soyadi|adi|ismi|sahibi|yetkilisi|saygilar(?:imla)?[,.]?)\\s*:?\\s+)${K2}(?:\\s+${K2}){0,2}`), y: '[ad]', uygun: kisiMi },
  { r: kf(`(?<=${B_}(?:ben|babam|annem|esim|oglum|kizim|kardesim|abim|agabeyim|ablam|amcam|dayim|komsum|komsumuz|ortagim|ortagimiz|cobanim|cobanimiz|bakicim|bakicimiz|iscim|iscimiz|veterinerim|veterinerimiz|uyemiz|baskanimiz|muhtar|dr\\.?|doktor|veteriner hekim)\\s+)${K2}(?:\\s+${K2})?`), y: '[ad]', uygun: kisiMi, ilk: true },
  { r: kf(`${B_}${K2}(?:\\s+${K2})?\\s+(?:bey|hanim|amca|dayi|abi|agabey|teyze|usta|hoca|aga|abla)(?:['’]?[a-z]{0,4})${_B}`), y: '[ad]', uygun: (a, k) => { const L = sozluk(k), A = sozluk(a); return buyuk(A[A.length - 2]) && !DEGIL.test(L[L.length - 2]) && !/^(?:bey|hanim)[a-z]{3}/.test(L[L.length - 1]); } },
  { r: kf(`${B_}[a-z]{3,}\\s+(?:bey|hanim)(?:['’]?(?:in|e|i|a|den|dan|le|la|nin))?${_B}`), y: '[ad]', uygun: (_a, k) => !DEGIL.test(k) && !/^(?:veteriner|mudur|baskan|muhtar|evdeki|doktor|yan|komsu|ama|ve|ile)/.test(k) },
  { r: kf(`${B_}(?:${K2}\\s+){1,2}${SOYAD}${KISI_EK}${_B}`), y: '[ad]', uygun: kisiMi },
  { r: kf(`${B_}(?:${AD})${KISI_EK}(?:\\s+${K2}(?:['’][a-z]+)?)?${_B}`), y: '[ad]' },
];
const katliSil = (metin: string): { metin: string; silinen: number } => {
  let silinen = 0;
  for (const { r, y, uygun, ilk: tekAd, basla } of KATLI) {
    const K = katla(metin);
    let o = '', son = 0;
    for (const m of K.matchAll(r)) {
      let k = m[0]; const asil = metin.slice(m.index, m.index + k.length);
      if (r === ADLI) {
        // "yaşın", "yaşına" bir ad değildir; arkadaki kelime ancak büyük harfliyse soyadıdır
        if (/^ya[şŞ]/i.test(asil)) continue;
        const [ilk, ikinci] = sozluk(asil);
        if (ikinci && !(buyuk(ikinci) && buyuk(ilk) && !DEGIL.test(sozluk(k)[1]))) k = k.slice(0, ilk.length);
      } else if (uygun && !uygun(asil, k)) {
        const [i, j] = [sozluk(asil)[0], sozluk(k)[0]];
        if (!tekAd || !uygun(i, j)) continue;
        k = k.slice(0, i.length);
      }
      const bas = m.index + (basla?.(asil, k) ?? 0);
      o += metin.slice(son, bas) + y; son = m.index + k.length; silinen++;
    }
    metin = o + metin.slice(son);
  }
  return { metin, silinen };
};
const ADLI = KATLI[KATLI.length - 1].r;
const bir = (ham: string) => {
  let metin = ham, silinen = 0;
  for (const [r, y] of KURAL) metin = metin.replace(r, () => { silinen++; return y; });
  const k = katliSil(metin);
  return { metin: k.metin, silinen: silinen + k.silinen };
};
/** Kişisel bilgileri siler; silme sonunda yan yana gelip yeni bir numara veya ad oluşturan parçalar kalmayana dek yeniden bakar */
export function temizle(ham: string): { metin: string; silinen: number } {
  let metin = duzMetin(ham), silinen = 0;
  for (let i = 0; i < 12; i++) { const a = bir(metin); metin = a.metin; silinen += a.silinen; if (!a.silinen) break; }
  return { metin, silinen };
}
/** Göndermeden önceki son kapı: kullanıcıdan gelen metinde hâlâ kişisel bilgi veya verilen gizli değerlerden biri var mı? */
export const sizintiVar = (metinler: string[], gizli: string[]): boolean => metinler.some((m) => bir(m).silinen > 0 || gizli.some((g) => g.length > 5 && m.includes(g)));
/** Aramada kullanılmaz: "[telefon]" gibi yer tutucular */
export const yerTutucusuz = (s: string) => s.replace(/\[[^\]]{1,14}\]/g, ' ');
