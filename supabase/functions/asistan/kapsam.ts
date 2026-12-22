/**
 * Agrovia AI – hangi yazılar kimin için: çiftlikte kooperatif yazıları, kooperatif panelinde çiftlik uygulamasının yardımı aranmaz.
 * Sürüm 4.83: yönetici yazıları süt toplayıcı için hiç aranmaz; böylece yapay zekâya da gidemez (talimatla yasaklamak yetmedi).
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
  if (TANIM.test(s)) return false;
  if (YONETICI_ISI.test(s)) return true;
  const ilk = ara(belgeSec(B, 'yonetici'), s, 1)[0];
  return !!ilk && ilk.belge.konu === KOOP_KONU_YONETICI && ilk.puan >= ACIK_PUAN;
}
