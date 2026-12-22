/**
 * Agrovia AI – hangi yazılar kimin için: çiftlikte kooperatif yazıları, kooperatif panelinde çiftlik uygulamasının yardımı aranmaz.
 * Sürüm 4.83: yönetici yazıları süt toplayıcı için hiç aranmaz; böylece yapay zekâya da gidemez (talimatla yasaklamak yetmedi).
 * Sürüm 4.84: soruda yakalanmayan yönetici işi cevapta da aranır (toplayiciyaUygun). Kelime listesi tek koruma değildir: yazıyla doğrulanmayan ve
 * hayvancılık konusu olduğu belli olmayan cevap süt toplayıcıya gösterilmez.
 */
import { ara, type Belge, sade } from './arama.ts';

/** Soran: çiftlik uygulaması veya kooperatif panelinin yöneticisi / süt toplayıcısı ("personel") */
export type Soran = 'ciftlik' | 'yonetici' | 'personel';
/** Yalnız kooperatif yöneticisinin ekranında olan işin yazısı bu konu adını taşır */
export const KOOP_KONU = 'Kooperatif paneli', KOOP_KONU_YONETICI = 'Kooperatif paneli – yalnız yönetici';

const secilen = new WeakMap<Belge[], { ciftlik: Belge[]; yonetici: Belge[]; personel: Belge[] }>();
/** Aynı dizi için hep aynı alt diziyi döndürür (arama dizini bir kez kurulsun). Bilgi bankası yazıları panelde kendi adresinde açılır. */
export function belgeSec(B: Belge[], soran: Soran): Belge[] {
  let s = secilen.get(B);
  if (!s) {
    const yonetici = [...B.filter((b) => b.tur === 'koop'), ...B.filter((b) => b.tur === 'bilgi').map((b) => ({ ...b, adres: '/kooperatif' + b.adres }))];
    s = { ciftlik: B.filter((b) => b.tur !== 'koop'), yonetici, personel: yonetici.filter((b) => b.konu !== KOOP_KONU_YONETICI) };
    secilen.set(B, s);
  }
  return s[soran];
}

/** Adı açıkça geçen yönetici işleri (sadeleştirilmiş yazımla). Toplayıcının kendi işi olan süt girişi, rotada toplama ve yem teslimi buraya girmemelidir. */
const YONETICI_ISI = new RegExp([
  'avans', 'cari hesap', 'bsks', 'aylik hesap', 'davet kod', 'odeme liste', 'yem\\w* sat', '(borc|kredi)\\w* limit', 'borc\\w*( nasil)? (sil|dus|kapat|degis)',
  'odeme\\w*( nasil| nereden)? (gir|yap|yaz|kaydet)', 'para\\w*( nasil| nereden)? (ode|ver|yatir|hesapla)', 'kesinti\\w*( nasil| nereden)? (gir|yap|yaz|ekle)',
  'uye(yi|ler|leri)?( nasil| nereden| liste\\w*| excel\\w*)* (ekle|sil|kapat|cikar|yukle)', '(calisan|toplayici)\\w*( nasil| nereden)? (ekle|sil|cikar)',
  'rota\\w*( nasil| nereden)? (kur|ekle|olustur|sil|duzenle|degistir)', 'sut fiyat\\w*( nasil| nereden)? (gir|yaz|degis|belirle)', '(tahlil|prim)\\w*( sonuc\\w*)?( nasil| nereden)? (gir|yaz|ekle|belirle)',
  '(para|ucret|tutar|alacag|odeme)\\w*( \\w+){0,3} (aktar|gonder|isle|tahsil|havale|cikar)', '(uye|ciftci|mustahsil)\\w*( \\w+){0,2} (para|ucret|odeme|borc|alaca|bakiye|cari|ekstre)\\w*', '(borc|alaca|bakiye)\\w*( \\w+){0,3} (yaz|isle|gir|ekle|azalt|artir|sifirla|goster|listele)',
  '(yem|torba|cuval)\\w*( \\w+){0,3} (sat|fatura)', '(uye|ciftci|mustahsil|ortak|calisan|toplayici|personel)\\w*( (?!sut|yem)\\w+){0,2} (kaydet|kaydini (ac|yap)|tanimla|olustur|al(ayim|irim|abilir)|at(ayim|arim)|sil|cikart|ekliy|ekley|ekler)',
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
  const ilk = ara(belgeSec(B, 'yonetici'), s, 1)[0];
  return !!ilk && ilk.belge.konu === KOOP_KONU_YONETICI && ilk.puan >= ACIK_PUAN;
}

/** Cevap iş tarifi mi veriyor? ("seçin, yazıp kaydedin, tıklayarak") */
const TARIF = /\b(sec|yaz|gir|bas|tikla|dokun|kaydet|kayded|isle|ekle|aktar|gonder|doldur|onayla|isaretle|belirle|tanimla|sil|guncelle|degistir|ac)(in|iniz|un|unuz|ip|up|erek|arak|ilir|ulur|ilmeli|melisin\w*|malisin\w*|meniz|maniz|ebilirsin\w*|abilirsin\w*|yin|yiniz|yip|yerek|yebilirsin\w*|nir|tikten|diktan|dikten)\b/;
export const tarifMi = (metin: string): boolean => TARIF.test(sade(metin));
const EKRAN = /\b(ekran|menu|dugme|buton|sekme|sayfa(?!l)|panel|bolumu|bolumun|tikla|uygulamada|kaydet|giris yap)\w*/;
export const ekranSozu = (metin: string): boolean => EKRAN.test(sade(metin));
/** Para, üye ve çalışan yönetimi: süt toplayıcının ekranında yoktur */
const YONETIM = /\b(para(?!zit)\w*|odeme\w*|avans\w*|borc\w*|bakiye\w*|cari\b|tahsil\w*|ekstre\w*|fatura\w*|fiyat\w*|bedel\w*|tutar\w*|hesab\w*|hesap(?!la)\w*|limit\w*|kesinti\w*|prim\w*|yetki\w*|izin\w*|sifre\w*|rapor\w*|icmal\w*|satis\w*|depo\b|depoya|yonetici\w*|personel\w*|calisan\w*)/;
const HAYVANCILIK = /\b(ine[kg]|buzag|dana|duve|tosun|boga|sigir|manda|koyun|keci|hayvan|suru|gebe|dogum|tohum|kizgin|sagim|sagma|meme|mastit|somatik|antibiyoti|ilacli|yem|silaj|yonca|saman|mera|ahir|agil|sinek|altlik|asi\b|asisi|ishal|tank|sutun yag|sut yag|yag orani|protein|sut kalite|sut\w* (neden|bozul|eksi|kesil|sogut|sakla)|sogut)/;
const cumle = (m: string) => sade(m).split(/[.!?\n;]+/).map((c) => c.replace(/[^a-z0-9]+/g, ' ').trim()).filter(Boolean);
/**
 * Süt toplayıcıya gösterilecek cevap onun görevine uyuyor mu? `kaynakli`: bütün iddiaları kendisine açık yazıda bulundu.
 * Kaynaklı cevapta da kendi yazısında geçmeyen yönetici işi aranır. Kaynaksız cevap yalnız hayvancılık bilgisiyse ve iş tarifi içermiyorsa geçer.
 */
export function toplayiciyaUygun(soru: string, cevap: string, kaynakMetin: string, kaynakli: boolean): boolean {
  const acik = cumle(kaynakMetin).join(' | ');
  for (const c of cumle(cevap)) {
    const m = YONETICI_ISI.exec(c) ?? (tarifMi(c) ? YONETIM.exec(c) : null);
    if (m && !acik.includes(m[0])) return false;
  }
  if (kaynakli) return true;
  const s = cumle(soru).join(' '), c = cumle(cevap).join(' ');
  return HAYVANCILIK.test(s) && !YONETIM.test(s) && !YONETICI_ISI.test(s) && !YONETIM.test(c) && !ekranSozu(c);
}

/** Karma soru ("süt nasıl girilir ve üyeye avans nasıl yazılır"): toplayıcının kendi işi olan kısmı; yoksa null */
const KENDI_PUAN = 5;
export function kendiKismi(B: Belge[], soru: string): string | null {
  const P = soru.split(/[?!;,\n]|\.(?=\s|$)|\s(?:ve|bir de|ayrıca|hem de|sonra da)\s/i).map((x) => x.trim()).filter((x) => x.length > 5);
  if (P.length < 2) return null;
  const L = P.filter((x) => !yoneticiIsiMi(B, 'personel', x) && !YONETIM.test(sade(x)) && (ara(belgeSec(B, 'personel'), x, 1)[0]?.puan ?? 0) >= KENDI_PUAN);
  return L.length ? L.join('? ') + '?' : null;
}
