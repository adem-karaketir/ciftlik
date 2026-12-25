/**
 * Agrovia AI – hangi yazılar kimin için: çiftlikte kooperatif yazıları, kooperatif panelinde çiftlik uygulamasının yardımı aranmaz.
 * Sürüm 4.83: yönetici yazıları süt toplayıcı için hiç aranmaz; böylece yapay zekâya da gidemez (talimatla yasaklamak yetmedi).
 * Sürüm 4.86: toplayıcıya açık yazılar gorev.ts'deki görev tablosundan gelir; tabloda olmayan yazı aranmaz.
 * Sürüm 4.84: soruda yakalanmayan yönetici işi cevapta da aranır (toplayiciyaUygun). Kelime listesi tek koruma değildir: yazıyla doğrulanmayan ve
 * hayvancılık konusu olduğu belli olmayan cevap süt toplayıcıya gösterilmez.
 */
import { anlamliKokler, ara, type Belge, sade } from './arama.ts';
import { GOREV_ISLERI, type Soran } from './gorev.ts';

export type { Soran } from './gorev.ts';
/** Yalnız kooperatif yöneticisinin ekranında olan işin yazısı bu konu adını taşır */
export const KOOP_KONU = 'Kooperatif paneli', KOOP_KONU_YONETICI = 'Kooperatif paneli – yalnız yönetici';

const secilen = new WeakMap<Belge[], { ciftlik: Belge[]; yonetici: Belge[]; personel: Belge[] }>();
/** Aynı dizi için hep aynı alt diziyi döndürür (arama dizini bir kez kurulsun). Bilgi bankası yazıları panelde kendi adresinde açılır. */
export function belgeSec(B: Belge[], soran: Soran): Belge[] {
  let s = secilen.get(B);
  if (!s) {
    const yonetici = [...B.filter((b) => b.tur === 'koop'), ...B.filter((b) => b.tur === 'bilgi').map((b) => ({ ...b, adres: '/kooperatif' + b.adres }))];
    s = { ciftlik: B.filter((b) => b.tur !== 'koop'), yonetici, personel: yonetici.filter((b) => b.tur === 'bilgi' || GOREV_ISLERI.personel.yazi!.includes(b.id)) };
    secilen.set(B, s);
  }
  return s[soran];
}

/** Adı açıkça geçen yönetici işleri (sadeleştirilmiş yazımla). Toplayıcının kendi işi olan süt girişi, rotada toplama ve yem teslimi buraya girmemelidir. */
const SAT = 'sat(?!ir|ih|in al)', SIL = 'sil(?!aj|k|o)', PARA = 'para(?!zit)';
const YONETICI_ISI = new RegExp([
  'avans', 'cari hesap', 'bsks', 'mustahsil dokum', 'stopaj', 'aylik hesap', 'davet kod', 'odeme liste', `yem\\w* ${SAT}`, '(borc|kredi)\\w* limit', `borc\\w*( nasil)? (${SIL}|dus|kapat|degis)`,
  'odeme\\w*( nasil| nereden)? (gir|yap|yaz|kaydet)', `${PARA}\\w*( nasil| nereden)? (ode|ver(?!im)|yatir|hesapla)`, 'kesinti\\w*( nasil| nereden)? (gir|yap|yaz|ekle)',
  `uye(yi|ler|leri)?( nasil| nereden| liste\\w*| excel\\w*)* (ekle|${SIL}|kapat|cikar|yukle)`, `(calisan|toplayici)\\w*( nasil| nereden)? (ekle|${SIL}|cikar)`,
  `rota\\w*( nasil| nereden)? (kur|ekle|olustur|${SIL}|duzenle|degistir)`, '(rota|guzerga[hi])\\w*( \\w+){0,3} (ekle|koy|cikar|sil|degis)', 'durak\\w*( \\w+){0,2} (ekle|koy|cikar|sil|degis)', 'sut fiyat\\w*( nasil| nereden)? (gir|yaz|degis|belirle)', '(tahlil|prim)\\w*( sonuc\\w*)?( nasil| nereden)? (gir|yaz|ekle|belirle)',
  '(para(?!zit)|ucret|tutar|alacag|odeme)\\w*( \\w+){0,3} (aktar|gonder|isle|tahsil|havale|cikar)', '(uye|ciftci|mustahsil)\\w*( \\w+){0,2} (para|ucret|odeme|borc|alaca|bakiye|cari|ekstre)\\w*', '(borc|alaca|bakiye)\\w*( \\w+){0,3} (yaz|isle|gir|ekle|azalt|artir|sifirla|goster|listele)',
  `(yem|torba|cuval)\\w*( \\w+){0,3} (${SAT}|fatura)`, `(uye|ciftci|mustahsil|ortak|calisan|toplayici|personel)\\w*( (?!sut|yem)\\w+){0,2} (kaydet|kaydini (ac|yap)|tanimla|olustur|al(ayim|irim|abilir)|at(ayim|arim)|${SIL}|cikart|ekliy|ekley|ekler)`,
  '(litre|sut)\\w* (basina|fiyat|bedel|ucret)\\w*( \\w+){0,2} (gir|yaz|degis|belirle|guncelle|ayarla|artir|ekle)', '(sinir|limit)\\w*( \\w+){0,2} (yukselt|artir|kaldir|degis|dusur|ayarla|guncelle)',
  'depo\\w* .*(stok|sayim|giris|ekle|isle)', 'kooperatif\\w* (katil|uye ol|yeni uye)', 'hesap ac', 'hesab\\w* para', 'yonetici\\w* (ekran|panel)',
].map((x) => `\\b${x}`).join('|'));
/** "Süt tahlili nedir" gibi sorular iş tarifi istemez; bilgi olarak cevaplanır */
const TANIM = /\b(nedir|ne demek|ne ise yarar|neden|niye|nicin)\b/;
/** Aramada yönetici yazısının açık farkla öne çıktığı puan (ölçülen: toplayıcının kendi sorularında en çok 10,3) */
const ACIK_PUAN = 11;
/** Süt toplayıcının sorusu yönetici işini mi soruyor? Öyleyse yapay zekâya gitmez, hazır cevap verilir. `konu`: devam sorusunun konusu olan eski soru. */
export function yoneticiIsiMi(B: Belge[], soran: Soran, soru: string, konu: string | null = null): boolean {
  if (soran !== 'personel') return false;
  const s = sade(konu ? konu + ' ' + soru : soru).replace(/[^a-z0-9]+/g, ' ');
  if (TANIM.test(s) && !/\b(nasil|nereden|adim adim|anlat|goster|yapayim|yaparim)\b/.test(s)) return false;
  if (YONETICI_ISI.test(s)) return true;
  // Sütü toplamak toplayıcının kendi işidir; aramada rota kurma yazısı öne çıksa da yönetici işi sayılmaz
  if (/\btopla(?:nir|rim|riz|yay\w*|yac\w*)\b/.test(s)) return false;
  const ilk = ara(belgeSec(B, 'yonetici'), s, 1)[0];
  return !!ilk && ilk.belge.konu === KOOP_KONU_YONETICI && ilk.puan >= ACIK_PUAN;
}

/** Uygulamada veya kayıtta yapılan iş: kişi bilgisi, liste, durak, belge, teslim kaydı. Hayvancılık bilgisi değildir. */
const IS = /\b(koy(?:un|ler|lerin)? (?:sira|adi|adini)\w*|sirasini|telefon\w*|adres\w*|numara\w*|durak\w*|durag\w*|guzerga\w*|rota\w*|liste\w*|kayit\w*|kayd\w*|fis\w*|makbuz\w*|irsaliye\w*|belge\w*|evrak\w*|satir\w*|rozet\w*|uygulama\w*|teslim\w*|dagit\w*|konum\w*|bildirim\w*|iban|profil\w*|uyelik|uyeler\w*|(?:adini|soyadini|bilgisini|bilgilerini)( \w+){0,2} (duzelt|degis|guncelle|yaz))\b/;
/** Cevap iş tarifi mi veriyor? ("seçin, yazıp kaydedin, tıklayarak") */
const TARIF = /\b(sec|yaz|gir|bas|tikla|dokun|kaydet|kayded|isle|ekle|aktar|gonder|doldur|onayla|isaretle|belirle|tanimla|sil|guncelle|degistir|duzelt|duzenle|bul|sakla|koy|kaldir|cikar|tasi|surukle|dokun|git|gid|ac)(in|iniz|un|unuz|ip|up|erek|arak|er|ar|ersin\w*|arsin\w*|ilir|ulur|ilmeli|melisin\w*|malisin\w*|meniz|maniz|ebilirsin\w*|abilirsin\w*|yin|yiniz|yip|yerek|yebilirsin\w*|nir|tikten|diktan|dikten)\b/;
export const tarifMi = (metin: string): boolean => TARIF.test(sade(metin));
const EKRAN = /\b(ekran|menu|dugme|buton|sekme|sayfa(?!l)|panel|bolumu|bolumun|tikla|uygulamada|kaydet|giris yap|surukle|basili tut|uc nokta|arti isaret|(?:ekle|sil|kaydet|tamam|indir|al|yap|sec|bitir|gonder) de(?:yin|yip|yerek|rsiniz)|sag ust|sol ust|ust kose|alt kose|simge|ikon\b|ayarlar|secene[kg]\w* (?:\w+ )?(?:sec|ac|tikla|bas|dokun|kullan|isaretle))\w*|[a-z] > [a-z]/;
export const ekranSozu = (metin: string): boolean => EKRAN.test(sade(metin));
/** Para, üye ve çalışan yönetimi: süt toplayıcının ekranında yoktur */
const YONETIM = /\b(para(?!zit)\w*|odeme\w*|avans\w*|borc\w*|bakiye\w*|cari\b|tahsil\w*|ekstre\w*|fatura\w*|fiyat\w*|bedel\w*|tutar\w*|hesab\w*|hesap(?!la)\w*|limit\w*|kesinti\w*|prim\w*|yetki\w*|izin\w*|sifre\w*|rapor\w*|icmal\w*|satis\w*|depo\b|depoya|yonetici\w*|personel\w*|calisan\w*)/;
const HAYVANCILIK = /\b(ine[kg]|buzag|dana|duve|tosun|boga|sigir|manda|koyun|keci|hayvan|suru|gebe|dogum|tohum|kizgin|sagim|sagma|meme|mastit|somatik|antibiyoti|ilacli|yem|silaj|yonca|saman|mera|ahir|agil|sinek|altlik|asi\b|asisi|ishal|tank|sutun yag|sut yag|yag orani|protein|sut kalite|sut\w*( \w+){0,2} (neden|bozul|eksi|kesil|sogu|sakla|serin|temiz|yika|durula)|gugum|sogu[tk]|sut\w*( \w+){0,3} (tasi|sakla|bekle|sulu|su kat|derece|koku|reng|renk|tad|suz|don(?:ar|ma)|mavi|sari|kirmizi|kopu))/;
const cumle = (m: string) => sade(m).split(/[.!?\n;]+/).map((c) => c.replace(/[^a-z0-9]+/g, ' ').trim()).filter(Boolean);
/** Bakım işinin sözleri: böyle bir sözü olmayan "seçin, değiştirin, girin" cümlesi uygulama işlemi sayılır */
const BAKIM = new RegExp(HAYVANCILIK.source + '|\\b(gubre|hava|pencere|kapi|golge|su\\b|suyu|suluk|kova|hortum|yika|temiz|kuru|islak|ot\\b|tarla|toprak|ekim|bicim|balya|ortu|ustunu|derece|sicak|soguk|serin|eldiven|bez|makine|pulsat|vakum|zemin|bolme|kum|tirnak|deri|karni|goz|suz(?:un|erek)|calkala|sut\\w* \\w+ dokun\\b)');
/** Uygulamada yapılan bir işin sözü (sadeleştirilmiş cümle) */
const kaynaksizIslem = (c: string): boolean => IS.test(c) || tarifMi(c) && (!BAKIM.test(c) || YONETIM.test(c) || /\b(uye|ciftci|mustahsil|kisi|analiz|ekran|panel|sekme|menu|depo|takvim|tarihi?\b)/.test(c));
/** Uygulama işlemi anlatan cümle hayvancılık yazısıyla doğrulanmış sayılmaz; yardım yazısında aranır */
/* Toplayıcının sorusu, doğrulanmadan cevaplanacaksa yalnız bilgi bankasının konularından olmalıdır (Sürüm 4.86): yasaklanan işleri saymak yerine izin verilen konu tanınır */
/** Kooperatifin kişileri ve kayıtları: "yem alan üretici", "tank için sorumlu" */
const KISI = /\b(uye\w*|uretici\w*|ciftci\w*|mustahsil\w*|ortak(?!lasa)\w*|sorumlu\w*|gorevli\w*|mahalle\w*|koyler\w*|koylu\w*|nokta\w*|iskonto\w*|indirim\w*|vade\w*|pasif\w*|aktif et\w*|sistem\w*|kapasite\w*|plan(?:da|dan|ina|i)\b)/;
/** Kişinin uygulamada yapmak istediği iş: "atayabilir miyim, tanımlasam olur mu, uzatacağım" */
const YAPMAK = /\b\w+(?:[ae]b[iu]l[iu]r ?m[iu]y[iu]m|s[ae]m\b|[ae]c[ae][gk][iu]m|[iu]c[ae]m|c[ae]m\b|lic[ae]m|m[ae]m lazim|m[ae]k ist\w+)/;
/** "yazın, çekin, seçip, öteleyin": karşısındakine iş yaptıran cümle; fiil listesi değil çekim eki aranır */
const EMIR = /\b(?!icin\b|butun\b|uzun\b|yakin\b|gelin\b|sutun\b|yarin\b|zemin\b|protein\b|vitamin\b|kalin\b|serin\b|derin\b|inegin\b|memenin\b|hayvanin\b|tankin\b|temizligin\b)\w{2,}(?:y[iu]n|[iu]n[iu]z|[iu]n|[iu]p|m[ae]l[iu]s[iu]n[iu]z|[ae]b[iu]l[iu]rs[iu]n[iu]z)$/;
const sozluk = new WeakMap<Belge[], Set<string>>();
/** Bilgi bankası yazılarında geçen bütün kökler */
const bilgiSozu = (B: Belge[]): Set<string> => {
  let s = sozluk.get(B);
  if (!s) { s = new Set(B.filter((b) => b.tur === 'bilgi').flatMap((b) => anlamliKokler([b.baslik, b.etiket, b.ozet, JSON.stringify(b.bolumler)].join('\n')))); sozluk.set(B, s); }
  return s;
};
/** Soru, bilgi bankasının konularından bir hayvancılık sorusu mu? Kooperatif kişisi, kaydı veya uygulama işi geçiyorsa değildir. */
function hayvancilikSorusu(B: Belge[], s: string): boolean {
  if (!HAYVANCILIK.test(s) || YONETIM.test(s) || YONETICI_ISI.test(s) || IS.test(s) || KISI.test(s) && !/\b(?:neden|niye|nicin|nasil anlas)\w*/.test(s)) return false;
  if (!YAPMAK.test(s)) return true;
  // Yapmak istediği iş sütün korunması veya kabın temizliğiyse uygulama işi olamaz
  if (/\b(?:beklet|yika|durula|sogut|ort)\w*/.test(s)) return true;
  const S = bilgiSozu(B); return anlamliKokler(s).every((k) => S.has(k) || S.has(k.slice(0, 4)));
}
/** Kişiyi, yeri veya kaydı işlemin NESNESİ yapan söz: "üyeyi", "mahalle", "[adres]". "Üyenin kutusuna" nesne değildir. */
const YABANCI = /\b(?:uye|ciftci|uretici|mustahsil|ortag|ortak|kisi|calisan|sorumlu)(?:yi|leri|lari|ye|lere|i|a|e)\b|\b(?:mahalle|koy(?:u|ler|leri|lerin)|adres|sokak|nokta|iskonto|indirim|vade|abone|kullanici)\w*/;
/** Uygulamada da bakımda da kullanılan fiiller; "kapalı kapta taşıyın" uygulama işlemi değildir */
const EKRAN_FIIL = /\b(?:sec|yaz|gir|bas|tikla|dokun|kaydet|kayded|isle|ekle|aktar|gonder|doldur|onayla|isaretle|belirle|tanimla|sil|guncelle|degistir|duzelt|duzenle|ac)(?:in|iniz|un|unuz|ip|up|yin|yiniz|yip|erek|arak)\b/;
let izinli: RegExp | null = null;
/**
 * Toplayıcıya gösterilecek cevaptaki her uygulama işlemi görev tablosundaki bir nesne + eylem çiftine uymalıdır (gorev.ts). Yasak iş aranmaz, izinli iş tanınır:
 * "yem planında mahalle ekleyin" yazıya benzese bile tabloda olmadığı için geçmez. Toplayıcıya açık yazıdan aynen alınan cümle ve hayvancılık öğüdü bu denetime girmez.
 */
function islemUygun(B: Belge[], cevap: string, acik: string): boolean {
  izinli ??= new RegExp(GOREV_ISLERI.personel.islem!.map(([n, e]) => `\\b(?:${n})\\b.{0,40}\\b(?:${e})\\w*`).join('|'));
  const S = bilgiSozu(B);
  for (const c of cumle(cevap)) {
    if (acik.includes(c)) continue;
    let once = false;
    for (const p of c.split(/ (?:ve|sonra|ardindan) /)) {
      const islem = tarifMi(p) || EMIR.test(p), yabanci = YABANCI.test(p);
      if (!islem) continue;
      const uyar = izinli.test(p) && !yabanci, K = anlamliKokler(p).filter((k) => !TARIF.test(k));
      // Nesnesi söylenmeyen devam ("… yazıp kaydedin") öncekine bağlıdır; nesnesi bilgi bankasında olmayan "ekleyin, açın, seçin" uygulama işlemidir
      if (!uyar && (yabanci || !(once && K.length < 2) && (!BAKIM.test(p) || EKRAN_FIIL.test(p) && K.some((k) => !S.has(k) && !S.has(k.slice(0, 4)))))) return false;
      once = uyar;
    }
  }
  return true;
}
export const islemMi = (c: string): boolean => cumle(c).some((x) => tarifMi(x) && kaynaksizIslem(x));
/**
 * Süt toplayıcıya gösterilecek cevap onun görevine uyuyor mu? `kaynakli`: bütün iddiaları kendisine açık yazıda bulundu.
 * Kaynaklı cevapta da kendi yazısında geçmeyen yönetici işi aranır ve her işlem görev tablosuyla karşılaştırılır (Sürüm 4.87). Kaynaksız cevap yalnız hayvancılık bilgisiyse ve iş tarifi içermiyorsa geçer.
 */
export function toplayiciyaUygun(B: Belge[], soru: string, cevap: string, kaynakMetin: string, kaynakli: boolean): boolean {
  const acik = cumle(kaynakMetin).join(' | ');
  for (const c of cumle(cevap)) {
    const m = YONETICI_ISI.exec(c) ?? (tarifMi(c) ? YONETIM.exec(c) : null);
    if (m && !acik.includes(m[0])) return false;
    // Ortak yazıda anlatılsa bile teslimi iptal etmek, başka üyeye aktarmak ve götüreni değiştirmek yöneticinin işidir
    if (tarifMi(c) && !/\byonetici/.test(c) && /\b(teslim|gonderi|yem|sevk)\w*\b.{0,40}\b(iptal|geri al)|\bgoturen\w* degis|\b(baska|diger) (uye|ciftci)\w* (aktar|yaz|tasi)/.test(c)) return false;
  }
  if (!islemUygun(B, cevap, acik)) return false;
  if (kaynakli) return true;
  const s = cumle(soru).join(' '), c = cumle(cevap).join(' ');
  if (!hayvancilikSorusu(B, s) || YONETIM.test(c) || KISI.test(c) || ekranSozu(c)) return false;
  return !cumle(cevap).some((x) => kaynaksizIslem(x) || EMIR.test(x) && !BAKIM.test(x));
}

/** Karma soru ("süt nasıl girilir ve üyeye avans nasıl yazılır"): toplayıcının kendi işi olan kısmı; yoksa null */
const KENDI_PUAN = 5;
export function kendiKismi(B: Belge[], soru: string): string | null {
  const P = soru.split(/[?!;,\n]|\.(?=\s|$)|\s(?:ve|bir de|ayrıca|hem de|sonra da)\s/i).map((x) => x.trim()).filter((x) => x.length > 5);
  if (P.length < 2) return null;
  const L = P.filter((x) => !yoneticiIsiMi(B, 'personel', x) && !YONETIM.test(sade(x)) && (ara(belgeSec(B, 'personel'), x, 1)[0]?.puan ?? 0) >= KENDI_PUAN);
  return L.length ? L.join('? ') + '?' : null;
}
