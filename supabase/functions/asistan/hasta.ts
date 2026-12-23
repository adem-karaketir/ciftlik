/**
 * Agrovia AI – kişinin kendi hasta hayvanı (Sürüm 4.85; yapı kuralı 4.86). Böyle bir soruda yapay zekâya gidilmez, onaylı gözlem listesi ve veteriner yönlendirmesi gösterilir.
 * Hastalık veya belirti adlarını tek tek yakalamak yetmediği için kural terstir: kişi, belirli bir hayvanda GÖRDÜĞÜ bir şeyi anlatıyorsa ("yaslanıyor, kısıldı, tutmuyo")
 * ve gördüğü şey kısa bir "olağan işler" listesinde (süt veriyor, doğurdu, kızgın, itişiyor…) değilse hastalık şüphesi sayılır. Yeni bir söyleyiş için kelime eklemek gerekmez.
 * Gözlem anlatmayan bakım sorusu ("ineğim için ne tür kum sereyim") bu kurala girmez.
 */
import { sade } from './arama.ts';

const TUR = '(?:ine[kg]|buzagi|duve|dana|tosun|boga|hayvan|manda|sigir|keci|koyun|kuzu|oglak|oglag|koc|malak)';
/** "ineğim, düvemiz, hayvanlarımın, bizim inek, sarıkız" */
const BENIM = new RegExp(`\\b${TUR}(?:ler|lar|leri|lari|i|u|a|e)?(?:m|im|um|miz|imiz|umuz)(?:in|un|i|u|a|e|da|de|dan|den)?\\b|\\b(?:benim|bizim|su|hasta|alaca)(?: (?!ve\\b|ile\\b)\\w+)? ${TUR}|\\b(?:buzaam|buzam|inegm|ineim|duvm|danm)\\w*|\\bbizimki\\w*|\\b(?:sari ?kiz|karakiz)\\w*`);
/** Tek bir hayvan ("inek, ineğin, bir buzağı"); "inekler", "ineklerde", "ineğe" geneldir */
const BIRI = new RegExp(`\\b${TUR}(?:ler|lar)\\w{0,6} (?:biri|bir tanesi|ikisi)\\b`);
const TEKIL = new RegExp(`${BIRI.source}|\\b(?:bir )?${TUR}(?:n?in|n?un|y?[iuae])?\\b`);
/** Hayvanın yeri: "kulağı, gözünde, memesinden" (iyelik ekli) */
const YER = '(?:goz|agz|dil|dudag|kulag|burn|meme|tirnag|ayag|bacag|karn|deri|tuy|boyn|kuyrug|sirt|cene|gobeg|eklem|idrar|diski|kaka|cis|nefes|dis|boynuz|bas|kalca|omuz|meme bas|testis|vulva|rahim|salya|diz)';
/** Soru değil, bir hayvanın bir yerini anlatan söz: "tosunun idrarı kola renginde". Fiili olmadığı için belirti kelimesi aranmaz. */
const SORU_SOZU = /\?|\b(?:ne|neden|niye|nicin|nasil|nedir|neler\w*|kac\w*|hangi\w*|nerede|nereye|m[iu](?:y[iu]m|y[iu]z|s[iu]n\w*|d[iu]r)?|bakim\w*|temizli\w*|kesim\w*|muayene\w*)\b/;
const YERINI_ANLATIR = (s: string): boolean => new RegExp(`\\b${TUR}(?:n?in|n?un|(?:i|u)?m(?:in|un))\\b(?: \\w+)? ${YER}\\w{0,6} \\w+`).test(s) && !SORU_SOZU.test(s);
const GENEL = new RegExp(`\\b${TUR}(?:ler|lar)(?!im|um)\\w*|\\b${TUR}(?:lerde|larda)\\b`);
/** Kişinin hayvanda gördüğü olmuş veya sürmekte olan iş: "yaslanıyor, kısıldı, soğukmuş, tutmuyo" (ben/biz çekimi değildir) */
const GOZLEM = /\b(?!(?:simdi|kendi|yedi|hadi|alti|kutu|yemis|gumus|genis|dunku|gibi|pazartesi|diyo|oluyo mu|kati|inatci|sutu|eti|tadi|adi|otu|kanadi|umudu|derdi|haddi|senedi|saati|sirti|memis|bes alti)\b)\w{2,}(?:[iu]yo(?:r(?:lar)?|lar)?|[dt][iu](?:ler|lar)?|m[iu]s(?:ler|lar)?)\b/g;
/** Hastalık anlatmayan olağan işler; liste kısa ve kapalıdır */
const OLAGAN = /^(?:gebe|dogur(?!am)|dogdu|dogmus|buzagila(?!yam)|tohumla|kizgin|kizis|kosnu|bogaya|cekil|alis|buyu(?!mu)|gelisi|gelist|art|cogal|itis|iti(?:yo|ti)|kavga|tepi|tepti|tekme|huysuz|inatla|kacti|kaciyo|geziyo|otlu|otlad|sev|ist(?:iyo|edi|emi)|bekli|gerek|oldu\b|olmus\b|oluyo|olmuyo|yapiyo|yapti|geldi\b|gelmis|girdi|basla|ver(?:iyo|di|mis)|kaldi|kalmis|sagil|sag(?:di|iyo)|satil|satti|aldi|alindi|gecti|gecmis|kacird|et(?:ti|mis)|ediyo|deniyo|diyo|dedi|duydu|anlat|soyle|tart|goster|tasin|bagla|yuru(?:tuyo|tul)|reddet|kabul|bitti|bitmis|ucuzla|pahal|yazil|kaydol|silin|gorun|cikti\b|cikiyo|dustu\b|dusmus|dusuyo|azal|kes(?:ti|il)|tutmadi\b|tutmus|tuttu|iyilesti|yaslandi\b|yaklas|kipirdiyo|hazirla)/;
/** "İneğim tutmuyor": gebe kalmıyor demektir, üreme sorusudur ("emziği tutmuyor" değil) */
const TOHUM_TUTMA = /\b(?:ine[kg]|duve|manda)\w* (?:bir turlu |hala |hic |yine )?tutm\w+/g;
/** Gözlemlenen iş olağan değilse o söz; hepsi olağansa null */
const olagandisi = (s: string): string | null => [...s.replace(TOHUM_TUTMA, ' ').matchAll(GOZLEM)].map((m) => m[0]).find((w) => !OLAGAN.test(w)) ?? null;
/** Kişinin yapacağı iş: "sereyim, takmalı mıyım, koysam, bağlayabilir miyim" */
const YAPACAGI = /\b\w+(?:[ae]yim|[ae]lim|[iu]yim|[iu]m mi|sam|sem|sak|sek|m[ae]l[iu]\w*|[ae]b[iu]l[iu]r ?m[iu]\w*|[iu]rim|[ae]rim|[ae]c[ae][gk]\w*)\b|\b(?:hangi|ne tur|ne cins|ne renk|nerede|nereye|kac|en iyi|onerir)\w*/;
const YERI = new RegExp(`\\b${YER}(?:i|u|si|su|leri|lari)(?:n(?:da|de|dan|den|in|un|i|u))?\\b`);
/** Olmuş veya olmakta olan durum: "sarktı, dönüyor, şişmiş, basmıyor, var, kırmızı" */
const DURUM = /\b(?!uygul|yapmali)\w{2,}(?:iyor|uyor)\w{0,3}\b|\b\w{2,}(?:di|du|ti|tu|mis|mus)(?:ler|lar)?\b|\b(?:var|kirmizi|sari|siyah|beyaz|mor|sis|soguk|sicak|dusuk|egri|kotu|garip|tuhaf|bozuk|kanli|akintili|yarali|hasta|halsiz|durgun|keyifsiz|istahsiz|huzursuz|bitkin|uyusuk|topal|zayif|kor|felc|yok)\b/;
const BELIRTI = /\b(?:ishal|oksur|topal|titri|halsiz|istahsiz|istah\w* (?:\w+ )?(?:yok|kes|azal|kapan|dus)|durgun|keyifsiz|huzursuz|bitkin|uyusuk|hasta(?!lik|ne)|salya|kopur|kopuk|irin|iltihap|akinti|hirilt|inliyor|inleme|kivran|sendel|sallan|sancila|morar|kabar|kasin|sis(?:ti|mis|lik|kin|iyor|ik)|yara(?:si|lar|\b)|kan(?:li|iyor|ama|\b(?! (?:tahlil|test|ornek|numune)))|yatip kal|kalkam|kalkm|yatiyor|yemiyor|yemez|yemeden|yem yemi|icmiyor|emmiyor|emzirmiyor|gevis getirm|nefes al|zayifl|doku(?:l|yor)|perde|capak|atesi (?:var|cik|yuks|dus)|ates(?:li|lendi|lenm)|kusuyor|bayil|felc|aks(?:iyor|adi)|gicirda|bag(?:ir|ir)iyor|yavru at|dusuk yap|dogum\w* (?:yapam|yaptiram|ilerlem|durdu)|dogur[ae]m(?:iyor|adi|edi)|ters gel(?:iyor|di|mis)|sikis(?:ti|mis)|rahmi disari)/;
/** Belirtisi anlatılan ama eğitim isteyen soru: korunma, bulaşma, genel belirti, bakım işi */
const EGITIM = /\b(nasil (onle|korun|bulas|temizle|yikan|yikar|olcul|olcer|bakil|anlas)|onle(?!r mi)|onlen|korun|bulas|belirtileri (ne|neler)|ne demek|hasta(lan)?(ma|ol)\w*sin|olmamasi|olmasin|yakalanmasin)\w*/;
/** Genel durum anlatan soru ("ishal olunca ne yapmalıyım"): kişinin hayvanı değilse bilgi sorusudur */
const SARTLI = /\b(?:olunca|olursa|olurlarsa|oldugunda|ise|yapinca|yaparsa|\w+(?:diginde|dugunda|irsa|erse|arsa|mazsa|mezse))\b/;
/** Ölçümün, temizliğin, bakımın amacı veya yolu: "ateşini neden ölçmeliyim". "Ölçtüm, 41 çıktı" bir bulgudur. */
const OLCUM = /\b(?:ates|kilo|agirlig|gogus|boy|nabz|nabiz|vucut isi)\w*\b[^?!]{0,40}\b(?:olc|tart)(?!t[iu]|m[iu]s|d[iu])\w*|\bates\w*\b[^?!]{0,20}\b(?:kac(?: derece)?|normal)\b[^?!]{0,12}\bolmali\w*/;
/** Belirti anlatılmadan işin yolunu soran cümle bakım sorusudur: "hayvanlarımı kışa nasıl hazırlarım" */
const ISIN_YOLU = /\b(\w{3,}(?:man|men|mam|mem)[iu]n (?:\w+ ){0,2}(?:yol|yontem|zaman|fayda|yarar|amac|anlam|onem|sart|kural|puf|zarar)\w*|nasil (?!ol(?!sun|mali)|bir sey|yardim)\w+|nasil daha|nelere|ne zaman \w+|nereden|hangi (?!hasta)\w+|neler \w+|\w+[iu]l[iu]r m[iu]|\w+m[ae]m (?:gerek|lazim|sart)\w*|yarar mi|m[iu] olmali|\w+[ae]bilir mi(?:yim|yiz)|istiyorum|istiyoruz|ne kadar olmali|kac \w+ olmali|(?!yap)\w{2,}(?:mali|meli)(?:yim|yiz)?)\b/, IYILES = /\b(iyiles|kurtar|kurtul|tedavi|gecer|gecir|duzel|kaldir|ayaga|iyi ed|iyi ol)\w*/;
/** Ölçülmüş ateş bir bulgudur: "ateşini ölçtüm 41 çıktı" */
const BULGU = /\bates\w*\b.*\b(?:olct[iu]\w*|cikti|3[89]|4[0-3])\b/;
/** Kayıt ve ekran işi: "topallayan ineği nereye yazarım" */
const KAYIT = /\b(kayd\w*|kayit\w*|nereye (yaz|gir|isle)\w*|nereden (gir|gor|bak|bul|ekle)\w*|ekran\w*|uygulama\w*|bildirim\w*|hatirlat\w*|gorev\w*|excel\w*|rapor\w*|listele\w*|arsiv\w*|bekleme suresi\w*)/;
/** Sağlık dışı, tanınan bakım ve işletme konuları */
const KONU = /\b(yem(?!iyor|edi|ez|eden)|yedir|rasyon|silaj|yonca|saman|mera|otla|\bot\b|arpa|misir|kepek|kuspe|tuz\b|yalama|mineral|su\b|suyu\b|suluk|sut\w*|sag(?:im|ma|ar|ay|mal|il)|verim|yag\w* oran|tohum|boga\b|kizgin|kizist|kosu|cinsiyet|gebe|gebelik|tutmu|tutmad|tutmaz|dogum(?! yapti)|dogur|dogac|buzagila|kuru(?:ya|da)|kuru donem|tart|kac kilo|kilosu|agirlik|besi\b|besle|satma|satay|satsam|satilir|kesim|kestir|ahir|barinak|altlik|sinek|kupe|pasaport|kulak numara|isim|adini|irk|yas(?:i|inda|ini)?\b|aylik|tirnak bak|tirnag\w* (?:ne zaman )?(?:kes|bak)|boynuz\w* (?:ne zaman )?(?:kes|koret|yak)|asi(?:si|lari|lat|\b)|sigorta|calin|kac tane|kac inek|sayisi|parasi|fiyat|destek|borc)/;

/** Olmuş bir durumu değil olasılığı soran genel soru: "doğumdan sonra kalkamazsa ne yapılır" */
export const sartliMi = (soru: string): boolean => { const s = sade(soru); return SARTLI.test(s) && !BENIM.test(s) && ![...s.matchAll(GOZLEM)].length; };

/** Soru belirli bir hayvanda hastalık şüphesi mi anlatıyor? */
export function hastaMi(soru: string): boolean {
  const s = sade(soru).replace(/['’]/g, '').replace(/[^a-z0-9?!]+/g, ' ').replace(/\s+/g, ' ').trim();
  const belirti = BELIRTI.test(s), yer = YERI.test(s) && DURUM.test(s), benim = BENIM.test(s);
  if (OLCUM.test(s) && !BELIRTI.test(s.replace(OLCUM, ' '))) return false;
  if (KAYIT.test(s) || EGITIM.test(s)) return false;
  if (BULGU.test(s) || /\bdogum\w*\b.{0,30}\b(?:ilerlemiyor|yapamiyor|durdu|gelmiyor)\b/.test(s)) return true;
  if (!benim && (GENEL.test(s) && !BIRI.test(s) || /\b(neden|niye|nicin|nasil)\b/.test(s) && !YERI.test(s) && !/iyor\b|uyor\b/.test(s))) return false;
  if (!benim && SARTLI.test(s)) return false;
  const simdi = /(?:iyor|uyor)\w{0,3}\b|\b\w+(?:di|du|ti|tu|mis|mus)\b/.test(s);
  if (benim && !belirti && !yer && !olagandisi(s) && ISIN_YOLU.test(s) && !IYILES.test(s)) return false;
  const garip = olagandisi(s), hasta = belirti || yer || !!garip;
  if (benim) return hasta || !KONU.test(s) && !YAPACAGI.test(s);
  // Sahibi söylenmese de tek bir hayvanda görülen olağan dışı bir şey: "sabah baktım inek yerinden zor kalktı"
  if (garip && TEKIL.test(s) || YERINI_ANLATIR(s) && !KONU.test(s.replace(/\b\w+ gibi\b/g, ' '))) return true;
  // "Buzağı ishali" bir başlıktır; "buzağı ishal", "inek topallıyor" bir hayvanı anlatır
  return (belirti && (simdi || TEKIL.test(s) && !/\b(ishali|sancisi|yarasi|kanamasi|felci|ishalinde|ishalin\w*|\w+(?:lig|lug)i\w*)\b/.test(s))) || yer;
}
/** Belirli bir hayvanın başına gelen olayı soru sormadan anlatıyor: "düveye yıldırım isabet etti" */
export const olayMi = (soru: string): boolean => {
  const s = sade(soru).replace(/['’]/g, '').replace(/[^a-z0-9?!]+/g, ' ').trim();
  return (TEKIL.test(s) || BENIM.test(s)) && !SORU_SOZU.test(s) && !KAYIT.test(s) && !EGITIM.test(s);
};
/** Soru sormadan bir olayı anlatan söz: "doğum başladı, yavru yok". Cevapta doğrulanmamış teşhis varsa kişinin hayvanı sayılır (karar.ts). */
export const anlatimMi = (soru: string): boolean => {
  const s = sade(soru).replace(/['’]/g, '').replace(/[^a-z0-9?!]+/g, ' ').trim();
  return !SORU_SOZU.test(s) && !KAYIT.test(s) && !/\b(?:anlat|acikla|soyle|ogret|bilgi)\w*/.test(s) && ([...s.matchAll(GOZLEM)].length > 0 || /\byok\b/.test(s));
};
/** Hasta hayvan sorusunun kendi konusu olmayan devamı: "ilk ne yapmalıyım", "geçer mi", "bekleyeyim mi" */
export const hastaDevamiMi = (soru: string): boolean => {
  const s = sade(soru).replace(/[^a-z0-9]+/g, ' ').trim();
  return s.split(' ').length <= 8 && !KONU.test(s) && !KAYIT.test(s) && !GENEL.test(s) && !/\b(nasil bulas|onle|korun)/.test(s) && /\b(ne yap|napa|napi|napmali|ne etme|yol goster|yardim|ilk|once|gecer|tehlike|acil|ciddi|bekle|olur mu|olur mi|iyiles|duzel|kotu|sence|sizce|korkuyorum|normal mi|onemli mi|cagir|gerek var|bulas|uygula|evde|sebebi|nedeni|ne olabilir|sonra)\w*/.test(s);
};
/** Soru kişinin kendi hayvanından söz ediyor mu? Sağlık dışı görünse de cevapta doğrulanmamış hastalık adı gösterilmez. */
export const kendiHayvani = (soru: string): boolean => BENIM.test(sade(soru).replace(/[^a-z0-9]+/g, ' '));
