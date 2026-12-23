/** "Çiftliğime sor": tanınan sözler ve hangi sözlerin hangi konuyu verdiği. Yeni söz eklenince cevap.test.ts'e hem kabul hem ret örneği yazılır. */
import { aramaAnahtar } from '../hayvan';
import { KALEM_KOK } from './giderKalem';
import type { Grup, Konu } from './sorguTip';

export const sade = (s: string) => aramaAnahtar(s);
export const ayri = (s: string) => s.replace(/['’`]\p{L}+/gu, '').split(/[^\p{L}\p{N}-]+/u).filter(Boolean);
/** "öldü" ile "oldu" sadeleşince aynı görünür; ö ile yazılan ölüm sözleri ayrı tutulur. "oldu" yazılmışsa ölüm sayılmaz. */
export const kelime = (h: string) => (/^öl[dmeü]/.test(h.toLocaleLowerCase('tr-TR')) ? 'x' : '') + sade(h).replace(/â/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u');
/** ad durumu ve iyelik ekleri: "ineklerimin, sütü, buzağıdan" */
export const EK = '(?:l[ae]r)?(?:[iu]?m[iu]z|[iu]?m|s?[iu])?(?:n?[iu]n|n?[iu]|n?[ae]|n?[dt][ae]n?|y[iu]|y[ae]|nd[ae]n?|l[ae])?';
export const ad = (kok: string) => new RegExp(`^(?:${kok})${EK}$`);
export const fiil = (kok: string) => new RegExp(`^(?:${kok})$`);

/**
 * Fiil çekimi, kökten kuralla: "sağdık, sağmışız, sağıyoruz, sağıyoz, sağdığım". Geniş ağız söyleyişi tek tek yazılmasın diye.
 * OLUMSUZ ("sağmadık, vermiyor"), GELECEK ("sağacağız") ve soru dışı kipler bilerek uymaz: onlar başka şey sorar, reddedilmelidir.
 */
const GECMIS = '[dt][iu](?:m|k|n|niz|nuz|ler|lar|r|rler)?', MIS = 'm[iu]s(?:im|iz|uz|um|ik|uk|iniz|unuz|lar|ler|t[iu]r?)?', YOR = '[iu]?yo(?:r(?:um|uz|lar|du|mus)?|z|m)?', DIK = '[dt][iu][gk](?:im|imiz|um|umuz|i|leri|imizi|umuzu)?', AN = '[ae]n(?:l[ae]r[iu]?)?';
export const eylem = (kok: string, an = false) => new RegExp(`^(?:${kok})(?:${[GECMIS, MIS, YOR, DIK, ...(an ? [AN] : [])].join('|')})$`);
const ya = (...R: RegExp[]) => new RegExp(R.map((x) => x.source).join('|'));

/** Tek başına anlam değiştirmeyen kelimeler. Olumsuzluk, istisna, bağlaç ve karşılaştırma sözleri bilerek YOKTUR ("hariç, değil, olmayan, ve, veya, fazla"). */
export const BOS = fiil('benim|bizim|bana|bize|bende|bizde|ne|nedir|kadar|su|bu|o|acaba|lutfen|soyle|goster|yaz|suan|suanda|simdi|an|anda|de|da|durum|durumu|ciftligim|ciftlikte|ciftlik|elimde|elimizde|icinde|boyunca|icin|dir|idi|miktar|miktari|hakkinda|ya|say|neydi|bizimkiler|bizimkilerin|ben|biz|boyle|kadardi|gosterir|soyler|gorebilir|ogrenebilir|bakabilir|ogrenmek|istiyorum|hatirlatir|siralar|listeler|misin|misiniz|musun|miyim|miyiz|hele|yav|gari|acep|emmi|bi|abi|pls|edilen|ettigim|ettigimiz');
/**
 * Sorunun BİÇİMİ de anlamdır: "hangi inekler" liste, "kaç" sayı, "en" sıralama ister. Biçim konuya uymuyorsa soru reddedilir;
 * yoksa "sütü olan inekler" sorusuna litre, "Duman var" sözüne hayvan kartı verilirdi (Codex incelemesi, 23 Aralık 2026).
 */
export const BICIM = {
  sayi: fiil('kac|kactir|kacti|kacmis'), /** adet sözleri: litre, kilo ve para sorusunda geçerse soru bozuktur ("mazot gideri kaç tane") */ adet: fiil('tane|tanesi|adet|adedi|sayisi|sayisini|sayim|sayimiz'), bas: fiil('bas'), toplam: fiil('toplam|toplami|toplamda'), liste: fiil('hangi|hangisi|hangileri|(?:hangisi|hangileri|kimler)(?:ydi|di|ymis|mis)|nelerdi|kim|kime|kimde|kimler|neler|isimleri|isimlerini|adlari|adlarini|listesini|olan|olanlar|olanlari|listele|liste|listesi'), var: fiil('var|varmi|mi|mu'), en: fiil('en'), zaman: fiil('zaman|vakit'),
  yapti: fiil('oldu|olmus|etti|ettim|ettik|yaptim|yaptik'), suru: fiil('surudeki|ahirda|ahirdaki|suruda|surude|surumde|surum'),
};
export type Bicim = keyof typeof BICIM;
export const SOR: Bicim[] = ['sayi', 'toplam', 'var', 'yapti'], LISTE: Bicim[] = ['sayi', 'adet', 'bas', 'liste', 'var', 'suru'];

/** Birim sözleri yalnız o birimle cevap verilebilen konularda geçer: "Benekli kaç kilo" sorusuna yaşıyla, "sütten kaç lira" sorusuna litreyle cevap verilmez */
export const SUT_KONU: Konu[] = ['sut', 'sutSagim', 'sutDagilim', 'sutSatis', 'inekSut', 'enCokSut', 'enAzSut', 'sutDusen'], YEM_KONU: Konu[] = ['yemStok', 'yemYeter'], PARA_KONU: Konu[] = ['gelir', 'gider', 'kar', 'yemGider', 'koopBakiye', 'sutSatis', 'giderKalem'];
export const BIRIM: [RegExp, Konu[]][] = [[fiil('(?:litre|lt|l)(?:ydi|ymis|dir)?'), [...SUT_KONU, 'sutFiyat']], [fiil('(?:kilo|kg)(?:ydu|ymus|dur)?'), [...SUT_KONU, ...YEM_KONU, 'agirlik']], [fiil('(?:lira|tl|para)(?:ydi|ymis|dir)?|liralik|param|paramiz|parayi|parasi'), [...PARA_KONU, 'sutFiyat']]];

export const DESEN: Record<string, RegExp> = {
  sut: ad('sut'), sagim: ya(fiil('sag(il|d|t)?[iu]?[dmk]?[iu]?[mk]?|sagilan|uretilen|veren|verenler|verir|verdi|vermis|veriyo|veriyor|aldim|aldik|aldigim|aldigimiz|almisiz|almisim|geldi|gelmis|cikti|cikmis'), ad('uretim|verim|sagim'), eylem('sag|sagil|uret|uretil')),
  sagimNet: ya(fiil('sag(il|d|t)?[iu]?[dmk]?[iu]?[mk]?|sagilan|verimli|verimsiz'), ad('verim|sagim'), eylem('sag|sagil')), sutVerdik: fiil('verdik|verdim|verdigim|verdigimiz|vermisiz|vermisim'), koopaGitti: fiil('gitti|gitmis|giden|gonderdik|gonderdim|gondermisiz|yolladik|verildi|verilen|verilmis'),
  cok: fiil('cok|fazla|yuksek|iyi|verimli'), az: fiil('az|dusuk|kotu|verimsiz'),
  dusen: ya(fiil('dususte|dusus|dususu'), eylem('dus|azal|eksil', true)), dusenler: fiil('(?:dusen|azalan|eksilen)ler[iu]?'), kim: fiil('kim|hangisi|hangileri'),
  sagmal: ad('sagmal|sagilan|sagiliyor'), kuru: ad('kuru|kurudaki|kuruda'), gebe: ad('gebe|hamile'), inek: ad('inek|ineg'), duve: ad('duve'), buzagi: ad('buzagi'), dana: ad('dana'), tosun: ad('tosun'),
  hayvan: ad('hayvan|mal'), tedavi: fiil('tedavide|tedavideki|tedavi|goren|hasta|hastalar'),
  doguracak: fiil('doguracak|doguracaklar|dogurur|buzagilayacak|buzagilayacaklar'), dogumAd: fiil('dogum|dogumu|dogumlar|dogumlari|buzagilama'), yakinda: fiil('yakinda|yakin|yaklasik'), yaklasan: fiil('yaklasan|yaklasti|yaklasanlar|beklenen'), yaptiD: fiil('yapan|yapti|yapmis'), dogan: fiil('dogdu|dogan|doganlar|dogmus'), olduB: fiil('oldu|olmus|oldum'),
  bos: fiil('bos|boslar|bosta|bostaki|tohumlanacak|tohumlanacaklar'), bekleme: fiil('bekleme|beklemede|beklemedeki|ilacli'), sure: fiil('ilac|suresinde|suresindeki|suresi'),
  yem: ad('yem'), stok: ad('stok|stog|depo'), kaldi: fiil('kaldi|kalan|kalmis|bitiyor'), gunlukS: fiil('gunluk'), elime: fiil('elime|elimize'), tuttu: fiil('tuttu|tutmus|tutuyor'), uzere: fiil('uzere'), bitti: fiil('bitti|bitmis'), yeter: fiil('yeter|yetecek|yetiyor|yetiyo|dayanir|biter|bitecek|bitmek'), yeterEk: fiil('gun|gune|gunluk|daha'), giderY: fiil('gider'), gunY: fiil('gun|gune'), yapmali: fiil('yapmaliyim|yapmaliyiz|yapacagim|yapacagiz|yapayim|yapilacak|yapilacaklar|yapilacaklari|yapilmali|napcam|napicam|napacagim|napayim'), yapmam: fiil('yapmam|yapmamiz|yapilmasi'), gerek: fiil('gereken|gerekenler|gerekiyor|lazim'), is: ad('is|hatirlatma'), eksikF: fiil('eksik|eksikmi|fazla|fazlami|tam|tutuyor|tutuyormu|uyuyor|uyuyormu|ayni'), yazmis: fiil('yazmis|yazmislar|yaziyor|yazdi|yazilmis|aliyor|almis|kaydi|kayitlari|kaydettigi|teslim|teslimat|teslimi|teslimati|teslimatim|teslimatlarim|teslimlerim|teslimim|teslimatimiz'), asi: ad('asi'), vakit: fiil('zamani|vakti|gunu|gelen|gelenler|geldi|gelmis|gecen|gecenler|gecti|gecmis|geciken|gecikenler|gecikenleri|gecikti|gecikmis|yaklasan|yaklasti|gereken|gerekenler|gerekiyor|lazim|yapilacak|yapilacaklar|olacak|olacaklar|bekleyen|bekleyenler|bekliyor|bekliyo|gelecek|gelecekler'), geciken: fiil('geciken|gecikenler|gecikenleri|gecikti|gecikmis|gecen|gecenler|gecti|gecmis'), yaklasanD: fiil('yaklasan|yaklasti|yaklasanlar|yakinda|gelecek|gelecekler'), kuruya: fiil('kuruya'), cikacak: fiil('cikacak|cikacaklar|cikarilacak|cikarilacaklar|cikmali|cikarmaliyim|cikaracagim|cikaracam|cikarcam|ayrilacak|ayrilacaklar|alinacak|cikar'), gebelik: fiil('gebelik|gebeligi'), kontrol: fiil('kontrol|kontrolu|kontrolleri|muayene|muayenesi'), kizgin: fiil('kizana|kizgin|kizginlik|kizginlikta|kizginligi|kizginliga|kizginlar'), tohumlandi: fiil('tohum|tohumu|tohumlanali|tohumlandi|tohumlandigi|tohumlanmis|tohumlandin|tohumlama|tohumlamasi|tohumladik|tohumlattik'), enSon: fiil('son'), tarih: fiil('tarih|tarihi|tarihini|once|gun'), tartim: fiil('tarti|tartim|tartimi|tartisi'), litreS: fiil('(?:litre|lt)(?:ydi|ymis|dir)?'), fiyat: ad('fiyat'), litresi: fiil('litresi'), kacPara: fiil('para'), agirlik: ad('agirlik|agirlig|kilo|kg'), agirF: fiil('kilo|kg|geldi|geliyor|agirliginda'),
  neden: fiil('neden|niye|nicin|nedeni|sebebi'), degisti: ya(fiil('azalma|azalmasi|dusme|dusmesi|dusus|dususu|dusuk|artis|artisi'), eylem('eksil|azal|dus|art')), sattim: ya(fiil('satilan|teslim'), ad('satis'), eylem('sat|satil')), /** çoğul veya sahiplikli: tek başına "inek" sayı sorusudur ("sabah sağım kaç inek") */ inekler: ya(fiil('inekler(?:im|imiz)?(?:in)?|(?:inegim|inegimiz)in'), ad('suru')),
  gelir: ad('gelir'), kazan: ad('kazanc|kazanci|kazandim|kazandik'), paraAd: fiil('para|parasi|param|paramiz|paralari'), gider: ad('gider|masraf|harcama'), giderF: fiil('harcadim|harcadik|gitti|odedim|odedik'),
  kar: fiil('kar|karim|karimiz|kari|zarar|zararim|zararimiz|kardamiyim|net'), koop: ad('kooperatif|koop'), verecek: fiil('verecek|vericek|odeyecek|odicek|borclu'), bakiye: ad('bakiye|borc|alacak|alacag|hesap|hesab|cari'),
  olen: fiil('xoldu|xolen|xolenler|xolmus|xolduler|olen|olenler|kaybettik|kaybettim|telef'), satilan: ya(fiil('satilanlar|satis'), eylem('sat|satil', true)),
  ve: fiil('ve|ile'), yas: fiil('yasinda|yasi|yaslarinda'),
  kiyas: fiil('gore|artti|arttimi|azaldi|azaldimi|dustu|dustumu|karsilastir|oncekine|onceki|donem|doneme|farki|fark'), ort: ya(fiil('gunluk|gunde'), ad('ortalama')),
  sabah: fiil('sabah|sabahki|sabahleyin'), aksam: fiil('aksam|aksamki|aksamleyin'), kalem: ad(KALEM_KOK), suAd: ad('su'), odemeAd: ad('fatura|iscilik|iscilig'), ucretAd: ad('maas|yevmiye'), kalemFiil: fiil('geldi|verdik|verdim|odedim|odedik|tuttu|harcamisim|harcamisiz'),
  buzagiya: fiil('buzagiya|buzagilara|buzagimiza|buzagilarimiza|danalara'), ayrildi: ya(fiil('satilabilir|satilik|satislik'), eylem('ayril|ayir', true)), satisA: fiil('satisa|satmaya'), nereye: fiil('nereye|nerelere'), icirdi: eylem('icir|icil', true), ilacliS: fiil('ilacli'), dokulen: eylem('dok|dokul', true),
  bilgi: ya(fiil('nasil|anlat'), ad('bilgi|ozet|kart')), ozetS: ad('ozet'), sutVeriyor: fiil('veren|veriyor|veriyo'), /** yalnız şimdiki zaman: "kaç inek sağdık" gerçekleşen sağımı sorar, sürüdeki sağmal sayısını değil */ sagiyoruz: new RegExp(`^sag${YOR}$`), kiloS: fiil('(?:kilo|kg)(?:ydu|ymus|dur)?'),
};
/** Konu → en az bulunması gereken desenler ve ek olarak kabul edilenler. İlk uyan değil, bütün kelimeleri açıklayan konu seçilir. */
export interface Kural {
  /** 'sor': soru iki anlama gelir; cevap yerine açık seçenekler gösterilir */ konu: Konu | 'sor'; secenek?: string[]; gerek: string[][]; izin?: string[]; bicim: Bicim[];
  /** cevap hep bu grupla verilir ("kaç inek süt veriyor": sağmal) */ sabitGrup?: Grup; /** yalnız aşı türü söylendiyse */ asiTuru?: boolean;
  /** sonucu daraltan hayvan grubu sözleri; söylendiyse mutlaka uygulanır */ suz?: string[]; hayvan?: 'gerekli' | 'olabilir'; yem?: 'gerekli' | 'olabilir'; grup?: boolean; kiyas?: boolean; anlik?: boolean; adet?: boolean;
}
export const HAYVANLAR = ['inek', 'hayvan', 'sagmal'], TURLER = ['inek', 'duve', 'buzagi', 'dana', 'tosun'];
/** Durum ve tür ayrı eksenlerdir: "tedavideki inekler" kesişimdir, "inek ve düve" iki ayrı sorudur */
export const DURUM: Grup[] = ['sagmal', 'kuru', 'gebe', 'tedavi'], GRUP_ADLARI: Grup[] = [...DURUM, ...(TURLER as Grup[])];
export const KURALLAR: Kural[] = [
  { konu: 'asi', gerek: [['asi'], ['vakit']], izin: ['hayvan', 'yapmam', 'gerek', 'yaklasanD'], suz: ['inek', 'buzagi', 'duve', 'dana', 'tosun'], bicim: [...LISTE, 'zaman'], hayvan: 'olabilir', anlik: true },
  { konu: 'asi', gerek: [['asi']], bicim: ['zaman'], hayvan: 'gerekli', anlik: true },
  { konu: 'asi', gerek: [['asi']], bicim: ['zaman'], asiTuru: true, anlik: true },
  { konu: 'sor', secenek: ['Aşı zamanı gelen hayvanlar hangileri', 'Aşı zamanı yaklaşan hayvanlar hangileri'], gerek: [['asi']], izin: ['hayvan', ...['inek', 'buzagi', 'duve', 'dana', 'tosun']], bicim: ['sayi', 'liste', 'var', 'zaman'] },
  { konu: 'kuruya', gerek: [['kuruya'], ['cikacak', 'vakit']], izin: ['gebe', 'hayvan', 'inek', 'sagmal'], bicim: [...LISTE, 'zaman'], hayvan: 'olabilir', anlik: true },
  { konu: 'gebelikKontrol', gerek: [['gebelik', 'gebe'], ['kontrol']], izin: ['vakit', 'hayvan', 'yapmam', 'gerek'], suz: ['inek', 'duve'], bicim: [...LISTE, 'zaman'], hayvan: 'olabilir', anlik: true },
  { konu: 'kizginlik', gerek: [['kizgin'], ['vakit', 'yaklasan']], izin: ['hayvan'], suz: ['inek', 'duve'], bicim: LISTE, anlik: true },
  // Hayvanın şu an kızgın olduğunu kayıt bilemez; yalnız beklenen dönem hesaplanır
  { konu: 'sor', secenek: ['Kızgınlık beklenen hayvanlar hangileri'], gerek: [['kizgin']], izin: ['hayvan', 'inek', 'duve', 'olduB'], bicim: LISTE },
  { konu: 'tohumTarihi', gerek: [['tohumlandi']], izin: ['enSon', 'tarih', 'olduB'], bicim: ['zaman', 'en', 'sayi', 'var'], hayvan: 'gerekli', anlik: true },
  { konu: 'sutFiyat', gerek: [['sut'], ['fiyat', 'litresi']], izin: ['olduB'], bicim: ['sayi'], anlik: true },
  { konu: 'sor', secenek: ['Süt fiyatı ne kadar', 'Bu ay süt parası ne kadar'], gerek: [['sut'], ['kacPara']], bicim: ['sayi'] },
  { konu: 'agirlik', gerek: [['agirlik', 'tartim']], izin: ['agirlik', 'agirF', 'tartim', 'enSon'], bicim: ['sayi'], hayvan: 'gerekli', anlik: true },
  { konu: 'isler', gerek: [['yapmali']], izin: ['is', 'yaklasanD'], bicim: ['var', 'liste', 'sayi', 'adet'], anlik: true },
  { konu: 'isler', gerek: [['yapmam'], ['gerek']], izin: ['is'], bicim: ['var', 'liste', 'sayi', 'adet'], anlik: true },
  { konu: 'isler', gerek: [['is']], izin: ['geciken', 'yaklasanD'], bicim: ['var', 'liste', 'sayi', 'adet'], anlik: true },
  { konu: 'teslim', gerek: [['sut'], ['koop', 'yazmis'], ['eksikF']], izin: ['koop', 'yazmis'], bicim: ['var'] },
  // "Süt nereye gitti": satış, buzağı, ev, ilaçlı ve dökülen birlikte gösterilir
  { konu: 'sutDagilim', gerek: [['sut'], ['nereye']], izin: ['ayrildi', 'koopaGitti'], bicim: SOR },
  { konu: 'sutDagilim', gerek: [['sut'], ['ayrildi']], izin: ['satisA', 'buzagiya', 'ilacliS'], bicim: SOR },
  { konu: 'sutDagilim', gerek: [['sut'], ['buzagiya']], izin: ['sutVerdik', 'koopaGitti', 'icirdi'], bicim: SOR },
  { konu: 'sutDagilim', gerek: [['sut'], ['ilacliS', 'dokulen'], ['litreS', 'dokulen']], bicim: SOR },
  { konu: 'sutNeden', gerek: [['sut', 'sagimNet'], ['neden'], ['degisti']], izin: ['sut', 'inekler', 'sagim', 'kiyas', 'sattim'], bicim: [] },
  { konu: 'enCokSut', gerek: [['cok'], ['sut', 'sagimNet'], [...HAYVANLAR, 'kim']], izin: ['sagim', 'sut'], bicim: ['liste', 'var', 'en'], adet: true },
  { konu: 'enAzSut', gerek: [['az'], ['sut', 'sagimNet'], [...HAYVANLAR, 'kim']], izin: ['sagim', 'sut'], bicim: ['liste', 'var', 'en'], adet: true },
  { konu: 'sutDusen', gerek: [['sut'], ['dusen'], HAYVANLAR], bicim: LISTE, anlik: true },
  { konu: 'sutDusen', gerek: [['sut'], ['dusenler']], bicim: LISTE, anlik: true },
  { konu: 'sayi', sabitGrup: 'sagmal', gerek: [['inek', 'hayvan'], ['sut'], ['sutVeriyor']], bicim: ['sayi', 'adet', 'bas', 'liste', 'var'], anlik: true },
  { konu: 'sayi', sabitGrup: 'sagmal', gerek: [['inek', 'hayvan'], ['sagiyoruz']], bicim: ['sayi', 'adet', 'bas'], anlik: true },
  { konu: 'inekSut', gerek: [['sagim', 'litreS'], ['litreS']], izin: ['sagim', 'ort'], bicim: SOR, hayvan: 'gerekli' },
  { konu: 'inekSut', gerek: [['sut', 'sagimNet']], izin: ['sagim', 'ort', 'inek', 'kiyas'], bicim: SOR, hayvan: 'gerekli', kiyas: true },
  { konu: 'sutSatis', gerek: [['sut'], ['sattim', 'paraAd', 'gelir', 'kazan']], izin: ['kiyas', 'tuttu', 'koop'], bicim: SOR, kiyas: true },
  { konu: 'sutSatis', gerek: [['sut', 'litreS'], ['koop'], ['koopaGitti', 'sutVerdik', 'sattim']], izin: ['kiyas'], bicim: SOR, kiyas: true },
  { konu: 'sor', secenek: ['kaç litre süt sağdık', 'kaç litre süt sattık'], gerek: [['sut'], ['sutVerdik']], izin: ['ort', 'kiyas'], bicim: SOR },
  { konu: 'sutSagim', gerek: [['sut', 'sagimNet'], ['sabah', 'aksam']], izin: ['sagim', 'ort', 'inekler'], bicim: SOR },
  { konu: 'sutSagim', gerek: [['sabah', 'aksam'], ['litreS']], izin: ['sagim', 'ort'], bicim: SOR },
  { konu: 'sut', gerek: [['sut']], izin: ['sagim', 'ort', 'kiyas', 'inekler'], bicim: SOR, kiyas: true },
  { konu: 'sut', gerek: [['sagimNet'], ['litreS']], izin: ['sagim', 'ort', 'kiyas', 'inekler'], bicim: SOR, kiyas: true },
  { konu: 'sor', secenek: ['İlaç bekleme süresinde inek var mı', 'Bugün kaç litre süt aldık'], gerek: [['bekleme'], ['sut']], bicim: SOR },
  { konu: 'bekleme', gerek: [['bekleme']], izin: ['sure', 'sut'], suz: ['sagmal', 'inek', 'hayvan', 'duve', 'dana', 'tosun'], bicim: LISTE, anlik: true },
  { konu: 'dogumYaklasan', gerek: [['doguracak']], izin: ['gebe', 'yakinda'], suz: ['duve', 'inek', 'hayvan', 'sagmal', 'kuru'], bicim: [...LISTE, 'zaman'], hayvan: 'olabilir', anlik: true },
  { konu: 'dogumYaklasan', gerek: [['dogumAd'], ['yaklasan']], suz: ['duve', 'inek', 'hayvan', 'sagmal', 'kuru'], bicim: LISTE, hayvan: 'olabilir', anlik: true },
  { konu: 'dogumYaklasan', gerek: [['dogumAd'], ['yakinda']], bicim: ['zaman', 'en', 'liste', 'var'], anlik: true },
  { konu: 'dogumYaklasan', gerek: [['dogumAd']], bicim: ['zaman'], hayvan: 'gerekli', anlik: true },
  { konu: 'gebeler', gerek: [['gebe']], suz: ['duve', 'inek', 'hayvan', 'sagmal', 'kuru'], bicim: LISTE, anlik: true },
  { konu: 'boslar', gerek: [['bos']], suz: ['duve', 'inek', 'hayvan', 'sagmal'], bicim: LISTE, anlik: true },
  { konu: 'dogum', gerek: [['dogan']], izin: ['buzagi'], bicim: ['sayi', 'adet', 'bas', 'toplam', 'var'] },
  { konu: 'sor', secenek: ['Bu yıl kaç buzağı doğdu', 'Bu ay kim doğuracak'], gerek: [['dogumAd']], izin: ['yaptiD', ...TURLER, 'hayvan'], bicim: [...LISTE, 'toplam', 'yapti', 'zaman'] },
  { konu: 'olum', gerek: [['olen'], ['hayvan', ...TURLER]], grup: true, bicim: [...LISTE, 'toplam'] },
  { konu: 'satis', gerek: [['satilan'], ['hayvan', ...TURLER]], grup: true, bicim: [...LISTE, 'toplam'] },
  { konu: 'sor', secenek: ['Kaç buzağım var', 'Bu yıl kaç buzağı doğdu', 'Bu yıl kaç buzağı öldü'], gerek: [['buzagi'], ['olduB']], bicim: ['sayi', 'adet', 'bas', 'var', 'toplam'] },
  { konu: 'sayi', gerek: [['hayvan', 'tedavi', ...GRUP_ADLARI]], grup: true, bicim: [...LISTE, 'toplam'], anlik: true },
  { konu: 'yemYeter', gerek: [['yem', 'stok'], ['yeter']], izin: ['kaldi', 'yeterEk', 'uzere'], bicim: ['sayi', 'liste', 'var', 'zaman'], yem: 'olabilir', anlik: true },
  { konu: 'yemYeter', gerek: [['yem'], ['gunY'], ['giderY']], izin: ['yeterEk'], bicim: ['sayi', 'liste', 'var'], yem: 'olabilir', anlik: true },
  { konu: 'yemYeter', gerek: [['yem', 'stok'], ['gunlukS'], ['kaldi']], bicim: ['sayi'], yem: 'olabilir', anlik: true },
  { konu: 'yemStok', gerek: [['bitti']], izin: ['yem'], bicim: ['var'], yem: 'gerekli', anlik: true },
  { konu: 'yemStok', gerek: [['yem', 'stok'], ['stok', 'kaldi', 'yem']], bicim: ['sayi', 'liste', 'var'], yem: 'olabilir', anlik: true },
  { konu: 'sor', secenek: ['Yemim kaç gün yeter', 'Yem ne kadar kaldı'], gerek: [['yeter', 'kaldi', 'bitti']], izin: ['yeterEk', 'yem'], bicim: ['sayi', 'liste', 'var', 'zaman'] },
  { konu: 'yemGider', gerek: [['yem'], ['gider', 'giderF', 'paraAd']], izin: ['kiyas', 'sutVerdik', 'tuttu'], bicim: SOR, kiyas: true },
  // "su masrafı": "şu" ile aynı yazılır; bütün gider sanılmasın
  { konu: 'sor', secenek: ['Elektrik gideri ne kadar', 'Bu ay gider'], gerek: [['suAd'], ['gider', 'giderF', 'paraAd', 'kacPara', 'kalemFiil', 'odemeAd']], bicim: SOR },
  { konu: 'giderKalem', gerek: [['kalem'], ['gider', 'giderF', 'paraAd', 'kacPara', 'kalemFiil', 'odemeAd']], izin: ['kiyas', 'kalem', 'odemeAd', 've'], bicim: SOR, kiyas: true },
  // "yevmiye kaç para": günlük ücret kayıtta yoktur; ödenen toplam mı istendiği sorulur
  { konu: 'sor', secenek: ['Bu ay işçiliğe ne kadar ödedim'], gerek: [['ucretAd']], izin: ['kalem', 'paraAd', 'kacPara'], bicim: SOR },
  { konu: 'kar', gerek: [['elime'], ['kaldi']], bicim: SOR },
  { konu: 'kar', gerek: [['gelir'], ['gider']], izin: ['kiyas', 've', 'ozetS'], bicim: SOR, kiyas: true },
  { konu: 'gelir', gerek: [['gelir']], izin: ['kiyas'], bicim: SOR, kiyas: true },
  { konu: 'gider', gerek: [['gider', 'giderF']], izin: ['kiyas', 'tuttu'], bicim: SOR, kiyas: true },
  { konu: 'kar', gerek: [['kar', 'kazan']], izin: ['kiyas'], bicim: SOR, kiyas: true },
  { konu: 'koopBakiye', gerek: [['koop'], ['bakiye', 'verecek']], bicim: SOR, anlik: true },
  { konu: 'sor', secenek: ['Kooperatiften alacağım ne kadar', 'Bu ay gelir', 'Bu ay gider'], gerek: [['bakiye']], bicim: SOR },
  { konu: 'hayvan', gerek: [['yas', 'gebe']], izin: ['kaldi'], bicim: ['var', 'sayi'], hayvan: 'gerekli', anlik: true },
  { konu: 'hayvan', gerek: [['bilgi', 'inek', 'hayvan']], izin: ['bilgi'], bicim: [], hayvan: 'gerekli', anlik: true },
];
