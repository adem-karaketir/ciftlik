/**
 * Agrovia AI – adres tanıma (Sürüm 4.88). Metnin sadeleştirilmiş kopyasında (küçük harf, Türkçe harfsiz) aranır; gizlilik.ts kullanır.
 * Adres, yer sözü listesiyle değil parçalarıyla tanınır: YER ("Kurgu köyü", "Lale sokak", "küme evler") + KAPI ("no 5", "17/3", "14 numarada").
 * Köyde sokak yoktur; kapı numarası, ada-parsel ve "yolu 12. km" kişiyi tek başına bulduracağı için onlar da silinir.
 * Miktar, tarih ve oran adres değildir: "Yeşilova köyünden 40 litre" cümlesinde yalnız yer adı silinir.
 */
const B_ = '(?<![\\p{L}\\d])', _B = '(?![\\p{L}\\d])', K2 = '[a-z]{2,}(?:-[a-z]{2,})?';
/** Sayının arkasında gelince onun adres olmadığını gösteren sözler */
const OLCU = '(?:(?:l|lt|m|mt|cm|km|kg|gr|tl|ay|gun|bin|bas|tur)' + _B + '|(?:litre|kilo|gram|ton|metre|derece|lira|tane|adet|ine[kg]|buzag|duve|dana|tosun|sigir|koyun|keci|hayvan|uye|ciftci|kisi|torba|cuval|balya|gunluk|gunde|saat|dakika|hafta|aylik|yil|yas|kez|kere|defa|rota|dura[kg]|donum|dekar|tanker|tank|arac|kamyon|sefer|yem|sut|tarih|oran|ada|parsel|pafta)[a-z]*)';
/** Kat, daire, kapı sözünden sonra yalnız ölçü ve sayım sözü sayıyı miktar yapar: "kapı 3 metre" ölçü, "kat 2 yem" adrestir */
const OLCU_KAPI = OLCU.replace('|tank|arac|kamyon|sefer|yem|sut|', '|');
const SON = `(?![\\p{L}\\d]|[.,/]\\d|\\s*%|\\s*${OLCU})`, NO = '\\d{1,5}(?:\\s*/\\s*[a-z\\d]{1,4}|[a-z])?';
const TARIH_DEGIL = '(?!\\d{1,2}\\s*/\\s*\\d{1,2}\\s*/\\s*\\d{2,4})';
const KAPI_SOZU = '(?:(?:(?:dis|ic)\\s+)?(?:kapi|bina|hane|ev|daire|konut|kat|blok)|d|k)';
/** "No" veya "numara" yazılmışsa arkadaki söz ne olursa olsun kapı numarasıdır: "no 5 yem deposu" */
const NOLU = `(?:${KAPI_SOZU}\\s*)?(?:no|numara(?:si|m|miz)?)${_B}\\s*[:.]?\\s*${NO}(?![\\p{L}\\d])`;
/** Yer sözünden sonra gelen kapı numarası: "no 5", "dış kapı 7", "14 numarada", "3 nolu ev", "17/3" */
const SAYILI = `\\d{1,5}\\s*(?:no['’]?lu|numara(?:li)?|no)(?:d[ae][a-z]{0,4})?${_B}(?!\\s+${OLCU})(?:\\s+(?:ev|hane|bina|kapi)[a-z]{0,5}${_B})?`;
const KAPI = `(?:${NOLU}|${KAPI_SOZU}\\s*[:.]?\\s*${NO}${SON.replace(OLCU, OLCU_KAPI)}|${SAYILI}|${TARIH_DEGIL}\\d{1,5}\\s*/\\s*[a-z\\d]{1,4}(?![\\p{L}\\d/]|\\s*(?:tarih|oran|gun)))`;
const DEVAM = `(?:[\\s,-]*${KAPI})`, YALIN = `(?:[\\s,]*\\d{1,5}[a-z]?${SON})`;
const SOKAK = '(?:mahalle(?:si)?|mah\\b\\.?|mh\\.|sokag[i]|sokak|sok\\.|sk\\.|cadde(?:si)?|cad\\b\\.?|cd\\.|bulvari|blv\\b\\.?|apartmani|apt\\b\\.?|sitesi(?=[\\s,]+(?:[a-z]\\s*blok|no|kat|daire)))[a-z]{0,5}';
const KOY = '(?:koyu(?:n[a-z]{1,4})?|(?:ilcesi|beldesi|kasabasi|mevkii?|yaylasi|mezrasi|obasi)[a-z]{0,7})';
const PARSEL = '(?:(?:pafta|ada|parsel)[a-z]{0,4}\\s*(?:no|numarasi)?\\s*[:.]?\\s*\\d{1,6}|\\d{1,6}\\s*(?:no[\'’]?lu|numarali)?\\s*(?:pafta|ada|parsel)[a-z]{0,4})' + _B;

/** Adın başına yapışan ama ada ait olmayan söz: fiil, çiftlik işinin nesnesi, belirtme veya ayrılma eki almış kelime */
const AD_DEGIL = new RegExp('^(?:[a-z]+(?:[ae]rken|[iu]rken|[iu]yorum|[iu]yoruz|[ae]c[ae]g[iu]m|[iu]nca|[iu]nce|[iu]n[iu]|l[ae]r[iu]|[dt][ae]n)|icin|bir|bu|su|her|ve|ile|dun|bugun|yarin|simdi|sonra|once|sabah|aksam|bizim|benim|adresim|adres|'
  + '(?:sut|yem|saman|silaj|yonca|arpa|misir|kepek|kuspe|gubre|tank|gugum|kova|inek|ineg|buzagi|duve|dana|tosun|boga|hayvan|koyun|keci|suru|balya|torba|cuval|yuk|arac|kamyon|traktor|tanker|makine|ilac|asi|teslim|rota)(?:l[ae]r)?(?:[iu]m[iu]z|[iu]m)?(?:y?[iuae]|[iu]n|[dt][ae]|l[ae])?)$');
const YER_SOZU = /^(?:mah|mh|sok|sk|cad|cd|blv|bulvar|apart|apt|site|koyu|ilce|belde|kasaba|mevki|yayla|mezra|oba)/;
/** Mahalle, sokak gibi bir yerin adı değil kendisi anlatılıyor: "yeni bir mahalle", "her sokak". Numara veya kısaltma varsa gerçek adrestir. */
const YER_BELIRSIZ = /(?:^|\s)(?:bir|bu|su|o|hangi|her|diger|baska|ayni|butun|tum|kac|herhangi|birkac)\s+(?:mahalle|sokak|sokag|cadde|apartman)[a-z]*$/;
const bol = (s: string) => s.split(/\s+/), buyuk = (w: string) => /^\p{Lu}/u.test(w);
/** İki kelimelik adın ilk kelimesi ad değilse silinmez: "yükünü Deneme Caddesi" → "yükünü [adres]" */
const basla = (a: string, k: string): number => { const L = bol(k); return L.length > 2 && AD_DEGIL.test(L[0]) && !YER_SOZU.test(L[1]) ? a.search(/\s\S+\s/) + 1 : 0; };
const kf = (x: string) => new RegExp(x, 'gu');

export interface AdresKurali { r: RegExp; y: string; uygun?: (asil: string, k: string) => boolean; basla?: (asil: string, k: string) => number }
/** `yerAdi`: köy sözünün önündeki kelime gerçek bir yer adı olabilir mi (genel kelime, hayvan, yem değil)? */
export const adresKurallari = (yerAdi: (k: string) => boolean): AdresKurali[] => [
  // Ada, pafta, parsel: iki parçası birden veya "no" ile
  { r: kf(`${B_}(?:${PARSEL}(?:[\\s,/-]*${PARSEL})+|(?:ada|parsel|pafta)\\s*(?:no|numarasi)\\s*[:.]?\\s*\\d+${_B}|\\d+\\s*/\\s*\\d+\\s*(?:nolu\\s*)?parsel[a-z]{0,4}${_B})`), y: '[adres]' },
  { r: kf(`${B_}(?:${K2}\\s*[-–]\\s*)?${K2}\\s+(?:koyu\\s+)?(?:kara)?yolu(?:nun)?\\s+(?:uzeri\\s+)?\\d+\\s*(?:\\.\\s*(?:km|kilometre)|(?:kilometresi))[a-z]*${_B}`), y: '[adres]' },
  { r: kf(`${B_}(?:${K2}\\s+)?kume\\s+ev(?:ler)?[a-z]{0,6}${_B}${DEVAM}*${YALIN.replace(OLCU, OLCU_KAPI)}?`), y: '[adres]', basla: (a, k) => (/^kume/.test(k) || buyuk(a) && !AD_DEGIL.test(bol(k)[0]) && !YER_SOZU.test(bol(k)[0]) ? 0 : a.search(/\s/) + 1) },
  { r: kf(`${B_}${K2}\\s+${KOY}(?=[\\s,]*\\[adres\\])`), y: '[adres]', uygun: (_a, k) => yerAdi(bol(k)[0]) },
  { r: kf(`${B_}(?:mevkii?|koy|mahalle|mah|sokak|cadde|ilce|belde)\\s*:\\s*${K2}${_B}`), y: '[adres]' },
  { r: kf(`${B_}parsel\\s*(?:no|numarasi)?\\s*[:.]?\\s*\\d{1,6}${_B}`), y: '[adres]' },
  // Kapı numarasıyla birlikte yazılan köy her zaman adrestir
  { r: kf(`${B_}(?:${K2}\\s+)?${K2}\\s+${KOY}${DEVAM}+${_B}`), y: '[adres]', basla: (a, k) => basla(a, k) || (buyuk(a) && buyuk(bol(a)[1]) || YER_SOZU.test(bol(k)[1]) || /^(?:asagi|yukari)/.test(k) ? 0 : a.search(/\s/) + 1) },
  { r: kf(`${B_}(?:(?:asagi|yukari)\\s+)?${K2}\\s+${KOY}${_B}`), y: '[adres]',
    // "Koyu renkli" ile karışmasın: Türkçe harfsiz yazımda yalnız büyük harfle başlayan ad silinir. "Koyunum" kişinin koyunudur, yer adı değildir.
    uygun: (a, k) => !/\skoyunum/.test(k) && yerAdi(bol(k)[0]) && (buyuk(a) || !/\skoyu/.test(k) || /\s[Kk]öy/.test(a)) && !(/\skoyu$/.test(k) && !/[ÖöKk]öy|KÖY/.test(a) && !/\sKo?/.test(a)) },
  // Mahalle ve sokak köyden sonra aranır: "X Köyü Y Mahallesi" yazımında X açıkta kalmasın
  { r: kf(`${B_}(?:[a-z\\d.]+\\s+){1,2}${SOKAK}(?:${DEVAM}|${YALIN})*${_B}`), y: '[adres]', uygun: (_a, k) => !YER_BELIRSIZ.test(k), basla },
  { r: kf(`(?<=${B_}(?:koyumuz|koyum|mahallemiz|mahallem|beldemiz|ilcemiz)(?:un adi)?\\s*:?\\s+)${K2}${_B}`), y: '[adres]', uygun: (a, k) => buyuk(a) && a !== a.toLocaleUpperCase('tr') && yerAdi(k) },
  // Yer sözü olmasa da kapı numarası
  { r: kf(`${B_}(?:(?:kapi|bina|hane|ev|konut)\\s*(?:no|numara(?:si|m|miz)?)\\s*[:.]?\\s*${NO}${_B}|(?:(?:dis|ic)\\s+kapi\\s*[:.]?\\s*|daire\\s*[:.]?\\s*)${NO}${SON})`), y: '[adres]' },
  { r: kf(`${B_}\\d{1,5}\\s*(?:no['’]?lu|numarali)\\s+(?:ev|hane|bina|kapi|daire|parsel|konut)[a-z]{0,6}${_B}`), y: '[adres]' },
  { r: kf(`${B_}(?:adresim\\s*[:.]?\\s*\\d+|posta kodu[a-z]{0,3}\\s*[:.]?\\s*\\d{5})${_B}`), y: '[adres]' },
  { r: kf(`(?<=${B_}adres(?:im|imiz|i)?\\s*:\\s*)[^\\s][^\\n]{3,}`), y: '[adres]' },
  // Silinen adresin arkasında kalan parça: "[adres] merkez no 5"
  { r: kf(`\\[adres\\](?:[\\s,-]*(?:merkez|koy\\s*ici|koyici|mevkii?|sok\\b\\.?|sk\\.|cad\\b\\.?|cd\\.|\\[adres\\]))*(?:${DEVAM}+|(?<=mevkii?)${YALIN}|[\\s,]*\\d{1,5}[a-z]?(?=\\s*(?:$|[,;.!?\\n])(?!\\d)))`), y: '[adres]' },
  // Adresin yakınındaki numara, arada yol tarifi olsa da: "[adres] muhtarlık karşısı no 3" → yalnız numara silinir
  { r: kf(`\\[adres\\](?:[\\s,()-]+(?!(?:tank|rota|dura[kg]|yem|kupe|kulak|numune|fis)[a-z]*\\s+(?:no|numara))[a-z]+){1,3}[\\s,()-]*(?:${NOLU}|${SAYILI})`), y: '[adres]', basla: (_a, k) => k.search(new RegExp(`(?:${NOLU}|${SAYILI})$`, 'u')) },
];
