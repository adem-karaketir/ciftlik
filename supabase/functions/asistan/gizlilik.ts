/**
 * Agrovia AI – kişisel bilgi temizliği (sunucuda, dışarı gitmeden önce). Ortama bağlı değildir.
 * Numaralar, adresler, plaka, konum, bağlantı ve sık görülen kişi adları silinir. Listede olmayan ad ve çiftlik adları güvenilir
 * biçimde ayıklanamaz; ekranda bu yüzden sürekli uyarı durur.
 */
// deno-lint-ignore no-control-regex
// eslint-disable-next-line no-control-regex
const GORUNMEZ = /[\u0000-\u0009\u000B-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;
/** Görünmez ve yön değiştiren karakterler silinir, tam genişlikte rakamlar normale çevrilir, boşluklar toplanır */
export const duzMetin = (s: string) => s.normalize('NFKC').replace(GORUNMEZ, ' ').replace(/[^\S\n]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();

const HARF_YOK = '(?![\\p{L}\\d])', ONCE_YOK = '(?<![\\p{L}\\d])';
const EK = "(?:['’]\\p{L}{1,6}|e|a|i|ı|u|ü|in|ın|un|ün|ten|tan|den|dan|de|da|te|ta|le|la|ye|ya|yi|yı|yu|yü|nin|nın|nun|nün)?";
/** Yaygın adlar; aynı zamanda günlük kelime olanlar (Deniz, Çiçek, Bahar, Toprak…) bilerek yoktur */
const AD = ('ahmet mehmet mustafa ali hüseyin hasan ibrahim ismail osman yusuf ömer halil süleyman abdullah mahmut recep salih kemal orhan metin? hakan serkan volkan erkan gökhan murat emre fatih kadir '
  + 'bekir cemal cemil celal hamza ilyas veli şaban şükrü nuri rıza selim sinan tahir turgut yakup yasin zeki adem cengiz ercan erdal erol ertuğrul ferhat hamit harun hikmet ihsan levent necati nevzat '
  + 'fatma ayşe emine hatice zeynep elif meryem şerife zehra sultan? hanife havva zeliha hacer fadime rabia esra kübra büşra merve özlem hülya songül gülsüm döndü? nurcan sevim ayten aysel nuray hava?')
  .split(' ').filter((x) => !x.endsWith('?')).map((x) => x.replace(/i/g, '[iİ]').replace(/ı/g, '[ıI]')).join('|');
const SAYI_SOZ = '(?:sıfır|bir|iki|üç|dört|beş|altı|yedi|sekiz|dokuz|on|yirmi|otuz|kırk|elli|altmış|yetmiş|seksen|doksan|yüz)';

const KURAL: [RegExp, string][] = [
  [/[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}/gi, '[kimlik]'],
  [/[\w.+-]+\s?(?:@|\(at\)|\[at\])\s?[\w-]+(\.[\w-]+)+/gi, '[e-posta]'],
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
  // Adres
  [new RegExp(`${ONCE_YOK}(?:[\\p{L}\\d.]+\\s+){1,2}(?:mahalle(?:si)?|mah\\.|sokağı|sokak|cadde(?:si)?|cad\\.|bulvarı|sok\\.?(?=\\s*(?:no|\\d)))(?:\\p{L}{1,4})?(?:[\\s,]*(?:kapı\\s*)?(?:no\\s*[:.]?\\s*)?\\d+[\\p{L}/\\d]*)?`, 'giu'), '[adres]'],
  [/(?<![\p{L}\d])\p{Lu}\p{L}+\s+[Kk]öyü\p{L}{0,4}(?!\p{L})/gu, '[adres]'],
  // Kişi adı: "benim adım …", "Ahmet Bey", yaygın adlar (varsa arkasındaki büyük harfli soyadıyla)
  [/(?<=benim (?:adım|ismim)\s*:?\s+)\p{L}{2,}(?:\s+\p{Lu}\p{L}+)?/giu, '[ad]'],
  [/(?<=(?:[Aa]dım|[İi]smim|[Ss]oyadım)\s*:?\s+)\p{Lu}\p{L}+(?:\s+\p{Lu}\p{L}+)?/gu, '[ad]'],
  [/(?<![\p{L}\d])\p{Lu}\p{L}+(?:\s+\p{Lu}\p{L}+)?\s+(?:[Bb]ey|[Hh]anım|[Aa]mca|[Dd]ayı|[Aa]bi|[Aa]ğabey|[Tt]eyze|[Uu]sta)(?:['’]?\p{L}{0,4})?(?!\p{L})/gu, '[ad]'],
  [new RegExp(`${ONCE_YOK}(?:${AD})${EK}${HARF_YOK}`, 'giu'), '[ad]'],
  [/(?<=\[ad\])(?:\s+\p{Lu}\p{Ll}+(?:['’]\p{L}+)?)(?!\p{L})/gu, ''],
];
const bir = (ham: string) => {
  let metin = ham, silinen = 0;
  for (const [r, y] of KURAL) metin = metin.replace(r, () => { silinen++; return y; });
  return { metin, silinen };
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
export const yerTutucusuz = (s: string) => s.replace(/\[[^\]]{1,12}\]/g, ' ');
