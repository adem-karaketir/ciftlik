/**
 * "Şunu mu sormak istediniz?" (deneme): anlaşılmayan soruda, tanınan ipuçlarından en yakın hazır soruları önerir.
 * RAKAM VERMEZ, konu SEÇMEZ: yalnız düğme gösterir; kişi dokununca o açık soru sorgu.ts'nin katı kuralından geçip cevaplanır.
 * Bu yüzden burada kelimeler gevşek (kökten) eşleşir. Olumsuz soruda, başkasının kaydında ve kayıtta olmayan konularda öneri yapılmaz.
 */
import { today } from '../../lib/format';
import { GIDER_KALEM } from './giderKalem';
import { ayri, BOS, kelime } from './sorguSoz';
import { donemOku, hayvanBul, sorguCikar, yemBul } from './sorgu';
import type { Sozluk } from './sorguTip';

const kok = (s: string) => new RegExp(`^(?:${s})`);
/** İpucu kökleri (sadeleşmiş yazım: ı→i, ş→s, ğ→g) */
const K = {
  sut: kok('sut(?!cu)'), sag: kok('sag(?!lik|lam|ol)|uretim'), litre: kok('litre|lt$|l$'), al: kok('al[dm]|aldig'), para: kok('para|lira|tl$|gelir|kazan|kazanc|tutar|gayme|ucret'), sat: kok('sat|teslim|gitti|giden|yolla|gonder'), koop: kok('koop|mandira|sutcu'),
  cok: kok('cok|fazla|sutlu|lider|yuksek|bol|verimli'), az: kok('az$|dusuk|kotu'), kim: kok('hangi|kim|inek|ineg|lider'), dus: kok('dus|azal|eksil|art|asagi|az$|indi|geril'), neden: kok('neden|niye|nicin|sebe|dokumu'), fiyat: kok('fiyat|litresi|kactan|kaca'),
  sabah: kok('sabah'), aksam: kok('aksam'), tek: kok('tek$|ayri'), gebe: kok('gebe$|yuklu|gebelig|gebel?er|gebeyi|hamile'), bos: kok('bos$|bosta|boslar'), kuru: kok('kuru'), cikar: kok('cik|ayril|alin'), sagmal: kok('sagmal|sagilan'),
  inek: kok('inek|ineg'), duve: kok('duve'), buzagi: kok('buzag'), dana: kok('dana'), tosun: kok('tosun|erkek'), hayvan: kok('hayvan|mal(?:lar|i|im|imiz)?(?:a|da|in)?$|bas$|suru|dam(?:da|im|imiz)?$|ahir'),
  kac: kok('kac|say|toplam|adet|adedi|ne$|liste|var'), dogur: kok('dogur|buzagilay|buzagilam|dogum'), yakin: kok('yakin|yaklas|bekle|sirada|sonraki|zaman'), dogdu: kok('dogan|dogdu|dogmus|dogum'), elden: kok('sat|elden|cikmis|cikti|cikard'), olen: kok('xol|telef|kaybet'),
  yem: kok('yem(?!ek)|saman|silaj|arpa|yonca|kepek|kuspe|balya'), kal: kok('kal|stok|stog|depo|eldeki|elimiz|mevcut|durum'), yet: kok('yet|bit|idare|dayan|gun$'), gider: kok('gider|masraf|harca|ode|verdi|bayil|dokt|gitti|para|lira|tl$|dokmus'), asi: kok('asi$|asi[lmns]|vur(?!gun)'),
  gecik: kok('gecik|gecen$|gecti|gecmis|sarkan|bitme|tamamlanma|acik|duran|bekle'), ileri: kok('yaklas|yakin|sirada|gelecek|onumuz|yarin|haftaya|takvim'), tohum: kok('tohum'), kontrol: kok('kontrol|muayene|bakt[iu]'), gebelik: kok('gebel'), kizgin: kok('kizgin|kizan'),
  is: kok('is$|yapca|isi$|oncelik|isle[rm]|isim$|gorev|yapacak|yapilacak|yapma[ml]|hatirlatma'), kar: kok('kar$|kari|karim|net$|kazan|kazanc|cebi|cebe'), gelir: kok('gelir|kazan|cebi|cebe'), toplamGider: kok('gider|masraf|harca'), vet: kok('vet|baytar|ilac'),
  alacak: kok('alacag|alacak|borc|bekli|odeye|verecek|hesa[pb]|bakiye|kalan'), ilac: kok('ilac|bekleme|tedavi'), fark: kok('fark|karsilas|tutuyo|tutm|tam$|eksik|denk'), buzagiya: kok('buzagi(?:ya|lara|m[iu]za)|danalara'), ilacliS: kok('ilacli'), ayrilan: kok('ayir|ayril|satisa|satmaya|satilabilir|satislik|dokul|dokt|nere(?:ye|ler)|dagil|bol(?:d|us)'), kilo: kok('kilo|kg$|agirl|tart'), bilgi: kok('bilgi|yas|durum|kart|gebe'),
};
type Ipucu = keyof typeof K;
/** Bu sözler varsa öneri yapılmaz: başkasının kaydı, tahmin, sağlık yorumu, uygulama dışı konular */
const ENGEL = kok('komsu|baskas|elalem|onlarin|onun$|senin|obur|oteki|diger|karsi|yan$|koy(?:un|de|deki)?$|abi(?:nin|min)|amca|dayi|sence|sizce|dersin|dersiniz|yagmur|hava(?:lar)?$|don$|ayaz|yildirim|kredi|banka|destek|oner|onerir|konum|eniste|kayin|rakip|rakib|ortag|kuzen|yegen|marka|makina|makine|bayi(?!l)|vadeli|ketoz|mudahale|sanci|belirti|ucuz|pahal|euro|dolar|derece|baskan|kimin|kiminle|neresinde|nerede|musait|secim|tekme|irk|calin|bilerek|gizli|hata|uyudu|konus|normal|zam$'
  + '|oksur|hasta(?!ne)|iyiles|toparla|mastit|mast|ates|ishal|kan(?:li|ama|iyor|i$)|pihti|agri|zehir|zarar|nazar|sorun|bogur|kok(?:u|uyor)|topal|sis(?:lik|mis|ti)|yara|enfeks|mikrop|salgin|kist|dusuk$|yavru at|korur|igne|doz|karnim|'
  + 'seneye|bayram|sonra(?!ki)|kisin|yazin|kurak|tahminen|olur(?:um|uz|sa)?$|olabilir|olacak|kalir|azalir|duser|doger|dogar|yukselir|ikiye|kat(?:ina|lan)|keser|yapar$|kesin$');
/** "-sa/-se" koşulu, "artar mı" sorusu ve "gebe değil / aşısı yok": yön değiştirir, öneri kişiyi yanıltır */
const KOSUL = /^(?!yaklas|saysa|yazsa|aksam|soylese|satisa|kisa|arsa|masa|kasa|hassa).{2,}(?:s[ae](?:m|n|k|niz|lar|ler|ydi[km]?)?)$/, TUR_MU = /^(?!var|yeter|verir|gosterir|olabilir).{2,}[aeiu]r$/;
/** Anlamı değiştirmeyen süs sözleri; tanınmayan sayılmaz */
const DOLGU = kok('hepi|topu|toplam|evvel|ettik|etmis|elde|oldu|olmus|cikmis|tuttu|gelen|goster|cikar|sirala|sayar|topla|bakalim|bakim|mevcut|lazim|birlikte|kayit|aktif|basindan|basinda|simdiye|bugune|bulundug|icinde|kayd|alabil|adin|isim|gun|tarih|vakt|vakit|sira|zaman|verir|misin|dokse|dokus|be$|ki$|usta$|oglum');
const SORU_EKI = /^m[iu]$/;
/** Başka bir kişinin adı: "Ahmetlerin, Hüseyin'in, dayımların". Tanınan bir ipucu taşımayan iyelikli söz */
const KISI = /(?:l[ae]r[iu]n|n[iu]n)$/;
/** olumsuz çekim: "vermeyen, sağmadık, satmıyoruz"; "bitmeyen / tamamlanmayan iş" ise geçerli bir sorudur */
const OLUMSUZ = /^(?!bitme|tamamlanma).{2,}(?:m[ae](?:d[iu]|m[iu]s|y[ae]n|yaca|yece|z$|zlar$)|m[iu]yo)/, GELECEK = /^(?!alaca|yapaca|yapilaca|dogurac|cikac|cikaraca|cikarilac|vurac|odeyece).*(?:[ae]ca[gkmz]|[ae]ce[gkmz])/;

interface Oneri { /** false: tek gün için sorulamaz */ gunluk?: boolean; /** ayırt edici ipucu taşıyan soru öne geçer */ ust?: number; soru: (d: string) => string; /** her gruptan en az biri soruda geçmeli */ gerek: Ipucu[][]; /** soruda ayrıca geçmesi gereken söz (gider kalemi) */ desen?: RegExp; ek?: Ipucu[]; /** dönem söylenmediyse yazılacak dönem; '' = dönemsiz soru */ donem?: string; /** gelecek zaman sözüyle de önerilebilir */ ileri?: boolean }
const L: Oneri[] = [
  { soru: (d) => `${d} sabah kaç litre süt sağdık`, gerek: [['sabah'], ['sut', 'sag', 'litre']], ek: ['kac', 'al'], donem: 'bugün' },
  { soru: (d) => `${d} akşam kaç litre süt sağdık`, gerek: [['aksam'], ['sut', 'sag', 'litre']], ek: ['kac', 'al'], donem: 'bugün' },
  { soru: (d) => `${d} en çok süt veren 5 inek`, gerek: [['cok'], ['sut', 'sag', 'kim']], ek: ['kim', 'sut'], donem: 'son 30 gün' },
  { soru: (d) => `${d} en az süt veren 5 inek`, gerek: [['az'], ['sut', 'sag', 'kim']], ek: ['kim', 'sut'], donem: 'son 30 gün' },
  { soru: (d) => `${d} en çok süt veren 50 inek`, gerek: [['tek'], ['sut', 'sag'], ['inek', 'hayvan']], donem: 'son 30 gün' },
  { soru: () => 'Sütüm neden azaldı', gerek: [['neden'], ['sut', 'sag'], ['dus']], ust: 2 }, { soru: () => 'Sütüm neden azaldı', gerek: [['sut', 'sag'], ['dus']], ust: -0.6 },
  { soru: (d) => `${d} süt nereye ayrıldı`, gerek: [['sut', 'litre'], ['buzagiya', 'ilacliS', 'ayrilan']], ek: ['litre', 'kac'], donem: 'son 30 gün', ust: 1.5 },
  { soru: () => 'Sütü düşen inekler hangileri', gerek: [['dus'], ['sut', 'sag', 'inek']], ek: ['kim', 'inek'] },
  { soru: (d) => `${d} süt parası ne kadar`, gerek: [['sut'], ['para', 'sat', 'koop']], ek: ['para', 'sat', 'koop', 'gider'], donem: 'bu ay' },
  { soru: (d) => `${d} kaç litre süt sattık`, gerek: [['sut', 'litre'], ['sat', 'koop']], ek: ['sat', 'koop', 'litre', 'kac', 'al'], donem: 'bu ay' },
  { soru: () => 'Süt fiyatı ne kadar', gerek: [['sut'], ['fiyat']], ust: 1 },
  { soru: (d) => `${d} kaç litre süt sağdık`, gerek: [['sut', 'sag', 'litre']], ek: ['sut', 'sag', 'litre', 'kac', 'al'], donem: 'son 30 gün' },
  { gunluk: false, soru: (d) => `${d} süt teslimatım tam mı`, gerek: [['koop', 'sat'], ['sut'], ['dus', 'fark', 'az']], ek: ['litre', 'koop', 'sat'], donem: 'son 30 gün', ust: 2 },
  // sürü
  { soru: () => 'Gebe hayvanlar hangileri', gerek: [['gebe']], ek: ['kac', 'hayvan', 'inek', 'duve', 'kim'] }, { soru: () => 'Gebe inekler hangileri', gerek: [['gebe'], ['inek']], ek: ['kac'] }, { soru: () => 'Gebe düveler hangileri', gerek: [['gebe'], ['duve']], ek: ['kac'] },
  { soru: () => 'Boş inekler hangileri', gerek: [['bos']], ek: ['kac', 'inek', 'kim'] }, { soru: () => 'Kurudaki inekler hangileri', gerek: [['kuru'], ['inek', 'kac', 'kim']], ek: ['kac', 'inek', 'kim', 'cikar'] }, { soru: () => 'Kuruya çıkacak inekler hangileri', gerek: [['kuru'], ['cikar', 'yakin', 'kim']], ek: ['inek', 'ileri'], ileri: true },
  { soru: () => 'Kaç sağmal ineğim var', gerek: [['sag', 'sagmal'], ['inek', 'hayvan']], ek: ['kac', 'kim'] },
  { soru: () => 'Kaç ineğim var', gerek: [['inek'], ['kac']] }, { soru: () => 'Kaç düvem var', gerek: [['duve'], ['kac']] }, { soru: () => 'Kaç buzağım var', gerek: [['buzagi'], ['kac']] }, { soru: () => 'Kaç danam var', gerek: [['dana'], ['kac']] }, { soru: () => 'Kaç tosunum var', gerek: [['tosun'], ['kac', 'dana', 'buzagi']] }, { soru: () => 'Kaç hayvanım var', gerek: [['hayvan'], ['kac', 'kal']], ek: ['kal'] },
  { soru: (d) => `${d} kaç buzağı doğdu`, gerek: [['dogdu']], ek: ['kac', 'buzagi', 'dana', 'kim'], donem: 'bu yıl' }, { soru: () => 'Kim doğuracak', gerek: [['dogur']], ek: ['yakin', 'ileri', 'kim', 'inek'], ileri: true },
  { soru: (d) => `${d} satılan hayvanlar hangileri`, gerek: [['elden'], ['hayvan', 'inek', 'dana', 'tosun', 'duve', 'buzagi']], ek: ['kac', 'kim'], donem: 'bu yıl' }, { soru: (d) => `${d} ölen hayvanlar hangileri`, gerek: [['olen'], ['hayvan', 'inek', 'dana', 'buzagi', 'kac', 'kim']], ek: ['kac', 'kim'], donem: 'bu yıl' },
  // yem
  { soru: () => 'Yem ne kadar kaldı', gerek: [['yem'], ['kal', 'kilo', 'kac']], ek: ['kal', 'kac', 'kilo'] }, { soru: () => 'Yemim kaç gün yeter', gerek: [['yem'], ['yet']], ek: ['kac', 'kal'] }, { soru: (d) => `${d} yem gideri ne kadar`, gerek: [['yem'], ['gider']], ek: ['kac', 'para'], donem: 'bu ay' },
  // sağlık ve üreme
  { soru: () => 'Aşı günü geciken hayvanlar hangileri', gerek: [['asi'], ['gecik']], ek: ['hayvan', 'kim', 'kac'] }, { soru: () => 'Aşı zamanı gelen hayvanlar hangileri', gerek: [['asi']], ek: ['hayvan', 'kim', 'kac', 'yakin', 'is'] }, { soru: () => 'Aşı zamanı yaklaşan hayvanlar hangileri', gerek: [['asi']], ek: ['ileri', 'yakin'], ileri: true },
  { soru: () => 'Gebelik kontrolü zamanı gelen hayvanlar hangileri', gerek: [['gebelik', 'gebe', 'inek'], ['kontrol']], ek: ['hayvan', 'kim', 'yakin'], ileri: true }, { soru: () => 'Kızgınlık beklenen hayvanlar hangileri', gerek: [['kizgin']], ek: ['kim', 'hayvan', 'inek', 'yakin'], ileri: true },
  { soru: () => 'İlaç bekleme süresinde inek var mı', gerek: [['ilac']], ek: ['inek', 'hayvan', 'kim'] }, { soru: () => 'Tedavideki hayvanlar hangileri', gerek: [['ilac'], ['hayvan', 'inek', 'kim']], ek: ['hayvan', 'inek', 'kim'] },
  // iş ve para
  { soru: () => 'Geciken işlerim neler', gerek: [['is'], ['gecik']] }, { soru: () => 'Yaklaşan işlerim neler', gerek: [['is'], ['ileri']], ileri: true }, { soru: () => 'Bugün ne yapmalıyım', gerek: [['is']], ek: ['kac', 'gecik'] },
  { soru: (d) => `${d} ne kadar kazandım`, gerek: [['kar', 'gelir']], ek: ['kar', 'para', 'gider', 'kac'], donem: 'bu ay' }, { soru: (d) => `${d} ne kadar kazandım`, gerek: [['kal'], ['toplamGider', 'para']], ek: ['kac'], donem: 'bu ay' }, { soru: (d) => `${d} gelir ne kadar`, gerek: [['gelir']], ek: ['para', 'kac'], donem: 'bu ay' }, { soru: (d) => `${d} gider ne kadar`, gerek: [['toplamGider']], ek: ['para', 'kac'], donem: 'bu ay' },
  ...GIDER_KALEM.filter((g) => g.ad !== 'Veteriner/ilaç' && g.ad !== 'Tohumlama').map((g): Oneri => { const soz = g.kok.split('|')[0]; return { soru: (d) => `${d} ${soz === 'isci' ? 'işçilik' : soz} gideri ne kadar`, desen: kok(g.kok), gerek: [soz === 'isci' ? ['gider', 'para'] : ['gider', 'para', 'kac']], ek: ['kac', 'para'], donem: 'bu ay', ust: 2 }; }),
  { soru: (d) => `${d} veteriner gideri ne kadar`, gerek: [['vet'], ['gider', 'para']], ek: ['kac'], donem: 'bu ay' }, { soru: () => 'Kooperatiften alacağım ne kadar', gerek: [['koop'], ['alacak', 'para']], ek: ['kac', 'para'] },
];
const HAYVAN: Oneri[] = [
  { soru: (d) => `# ${d} kaç litre süt verdi`, gerek: [['sut', 'sag', 'litre']], ek: ['sut', 'litre', 'kac'], donem: 'son 30 gün' }, { soru: () => '# doğum ne zaman', gerek: [['dogur']], ek: ['yakin'], ileri: true }, { soru: () => '# ne zaman tohumlandı', gerek: [['tohum']], ek: ['yakin'] },
  { soru: () => '# kaç kilo', gerek: [['kilo']], ek: ['kac'] }, { soru: () => '# aşı ne zaman', gerek: [['asi']], ek: ['yakin'], ileri: true }, { soru: () => '# bilgileri', gerek: [['bilgi']] },
];
const buyuk = (s: string) => s[0].toLocaleUpperCase('tr-TR') + s.slice(1);

/** Gevşek dönem okuma: "önceki ay, 7 günde, son 7g, aylık" */
function donemi(k: string[], T: Date): { ad: string; n: Set<number>; ileri: boolean } {
  for (let i = 0; i < k.length; i++) {
    const w = k[i], b = k[i + 1] ?? '';
    if (/^onceki$/.test(w) && /^(ay|hafta|yil)/.test(b)) return { ad: `geçen ${b.startsWith('yil') ? 'yıl' : b.startsWith('ay') ? 'ay' : 'hafta'}`, n: new Set([i, i + 1]), ileri: false };
    const d = donemOku(k, i, T);
    if (d === 'gelecek') return { ad: '', n: new Set([i]), ileri: true };
    if (d) return { ad: d.ad.replace(/ \(.*/, ''), n: new Set(Array.from({ length: d.n }, (_, j) => i + j)), ileri: false };
    const g = /^(\d{1,2})g$/.exec(w)?.[1] ?? (/^\d{1,2}$/.test(w) && /^gun(de|luk)?$/.test(b) ? w : null); if (g && +g) return { ad: `son ${+g} gün`, n: new Set(w === g ? [i, i + 1] : [i]), ileri: false };
  }
  return { ad: '', n: new Set(), ileri: false };
}

/** En çok üç öneri; tanınan söz yoksa boş. Her öneri sorgu.ts tarafından anlaşılan, açık yazılmış bir sorudur. */
export function sorguOner(soru: string, S: Sozluk, T = today()): string[] {
  const ham = ayri(soru), k = ham.map(kelime);
  if (k.some((w, i) => ENGEL.test(w) || OLUMSUZ.test(w) || KOSUL.test(w) || (TUR_MU.test(w) && SORU_EKI.test(k[i + 1] ?? '')) || /^(degil|hic|haric|disind.*)$/.test(w) || (w === 'yok' && !SORU_EKI.test(k[i + 1] ?? '')))) return [];
  if (ham.some((x, i) => i > 0 && /^\p{Lu}/u.test(x) && /^\p{Ll}/u.test(x.slice(1)) && !hayvanBul([k[i]], S.hayvanlar) && !yemBul([k[i]], S.yemler) && !Object.values(K).some((d) => d.test(k[i])) && !donemOku(k, i, T)) || k.some((w) => KISI.test(w) && !Object.values(K).some((d) => d.test(w)) && !/^(bun|sun|hepsin|gun|ay|hafta|yil|ocag|subat|mart|nisan|mayis|haziran|temmuz|agustos|eylul|ekim|kasim|aralig)/.test(w) && !hayvanBul([w], S.hayvanlar) && !yemBul([w], S.yemler))) return [];
  // "hangi ilacı / iğneyi vereyim": tavsiye istenir
  if (k.some((w, i) => /^hangi$/.test(w) && /^ilac/.test(k[i + 1] ?? ''))) return [];
  // Kaç tohumlama yapıldığı sayılmaz; ilgisiz öneri göstermektense hiç önerilmez
  if (k.some((w) => K.tohum.test(w)) && !hayvanBul(k, S.hayvanlar)) return [];
  const D = donemi(k, T), h = hayvanBul(k, S.hayvanlar), y = yemBul(k, S.yemler), hAd = h && h !== 'belirsiz' ? S.hayvanlar.find((a) => a.id === h.id)! : null, ileri = D.ileri || k.some((w) => GELECEK.test(w));
  const disi = (i: number) => (!D.ileri && D.n.has(i)) || (!!h && h !== 'belirsiz' && i >= h.i && i < h.i + h.n);
  const var_ = (p: Ipucu) => k.flatMap((w, i) => (!disi(i) && (K[p].test(w) || (p === 'yem' && !!y && y !== 'belirsiz' && i >= y.i && i < y.i + y.n)) ? [i] : []));
  // Sorunun çoğu tanınmıyorsa ("ineğin gözü akıyor ne damlatayım") tek tanıdık söze bakıp öneri yapılmaz
  const bilinen = (w: string, i: number) => disi(i) || (!!y && y !== 'belirsiz' && i >= y.i && i < y.i + y.n) || Object.values(K).some((d) => d.test(w)) || GIDER_KALEM.some((g) => kok(g.kok).test(w)), icerik = k.map((w, i) => ({ w, i })).filter(({ w, i }) => w.length > 2 && !BOS.test(w) && (!DOLGU.test(w) || bilinen(w, i)));
  if (icerik.filter(({ w, i }) => !bilinen(w, i)).length > icerik.filter(({ w, i }) => bilinen(w, i)).length) return [];
  const aday = (hAd ? HAYVAN : L).flatMap((o, sira) => {
    if ((ileri && !o.ileri) || (o.gunluk === false && /^(bugün|dün)$/.test(D.ad))) return [];
    // Aynı kelime iki ipucunu birden karşılamaz ("sattık" hem satış hem para değildir)
    const kul = new Set<number>(); if (o.desen) { const i = k.findIndex((w) => o.desen!.test(w)); if (i < 0) return []; kul.add(i); } for (const g of o.gerek) { const i = g.flatMap(var_).find((x) => !kul.has(x)); if (i === undefined) return []; kul.add(i); }
    const acik = new Set([...kul, ...(o.ek ?? []).flatMap(var_)]), yemAdi = y && y !== 'belirsiz' ? S.yemler.find((x) => x.id === y.id)!.ad : null;
    let s = o.soru(D.ad || (o.donem ?? '')).trim(); if (hAd) s = s.replace('#', hAd.isim && S.hayvanlar.filter((a) => a.isim === hAd.isim).length === 1 ? hAd.isim : hAd.kupe.replace(/\s/g, '').slice(-4)); if (yemAdi && /^Yem ne|^Yemim/.test(s)) s = /^Yem ne/.test(s) ? `${yemAdi} ne kadar kaldı` : `${yemAdi} kaç gün yeter`;
    return [{ s: buyuk(s.replace(/\s+/g, ' ')) + '?', puan: acik.size + o.gerek.length * 0.5 + (o.ust ?? 0), sira }];
  }).sort((a, b) => b.puan - a.puan || a.sira - b.sira);
  const cik: string[] = [];
  for (const a of aday) { if (cik.length === 3) break; if (!cik.includes(a.s) && sorguCikar(a.s, S, T).tamam) cik.push(a.s); }
  return cik;
}
