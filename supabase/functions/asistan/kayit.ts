/**
 * Agrovia AI – kişinin kendi kayıtları (Sürüm 4.86). Yapay zekâ kayıtları görmez; bu yüzden:
 * 1) kayitSorusuMu: kayıt isteyen soru yapay zekâya hiç gönderilmez, sabit açıklama ve ilgili ekranın düğmesi gösterilir.
 * 2) kayitUydurma: soru yakalanmadıysa, kişiye ait rakam söyleyen cevap gösterilmez.
 * Kural kelimeye değil cümlenin yapısına bakar: "benim / -im / -dim" + "kaç, ne kadar, hangi" + olmuş veya olacak bir iş.
 * İleride onaylı veri sorgusu eklenirse yeri burasıdır: KONU tablosundaki satır hangi kaydın istendiğini zaten söyler (docs/ortak/agrovia_ai_486_inceleme.md, bölüm 6).
 */
import { sade } from './arama.ts';
import type { Soran } from './kapsam.ts';
import type { Kaynak } from './kaynak.ts';
import { rakamla } from './sayi.ts';

const NASIL = /\b(nasil|nereden|nerede|nereye|hangi ekran|hangi sayfa)\b/;
const GUNCEL = /\b(bugun\w*|dun\w*|bu (ay|hafta|sabah|aksam|yil)|gecen (ay|hafta|yil)|su an\w*|simdi\w*|son)\b/;
/** Soru belirli bir kaydı (bir hayvan, üye, borç, süt miktarı) veya güncel fiyatı mı istiyor? Yapay zekâ bunları göremez. */
function bilinenKayit(soru: string): 'kayit' | 'fiyat' | null {
  const s = sade(soru).replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  if (NASIL.test(s) || /\b(olmali|gerek\w*|dayanir|yeterli|yeter)\b/.test(s)) return null;
  if (/\bfiyat\w*/.test(s) && (GUNCEL.test(s) || /\b(kac (lira|tl)|kac para|ne kadar|ne oldu)\b/.test(s)) || /\b(destek|tesvik)\w*[^.?!]{0,30}\b(kac (lira|tl)|ne kadar)\b/.test(s)) return 'fiyat';
  if (/\b(borc|alaca[kg]|bakiye|param|parasi|stok)\w*[^.?!]{0,30}\b(ne kadar|kac|var mi|yaz|listele|goster|soyle|dok)\w*|\b(ne kadar|kac \w+|kimin)( \w+){0,2} (borc|alaca[kg]|bakiye|param|parasi|stok)\w*/.test(s)) return 'kayit';
  if (/\bne zaman (doguracak|buzagilayacak|kuruya cikacak|kizginlik gosterecek)\b|\bkac (inegim|hayvanim|buzagim|duvem|uyem|uyemiz|uye var|ineg?im)\w*/.test(s)) return 'kayit';
  if (GUNCEL.test(s) && /\b(kac (litre|kilo|kg|lira|tl)|ne kadar)\b[^.?!]{0,30}\b(getir|ver|sat|al|topla|sag|ode|kazan|harca|yap|kal|teslim)\w*(di|du|ti|tu|dik|duk|tik|dim|dum|tim|mis|mus)\w*\b/.test(s)) return 'kayit';
  // "Depoda kaç çuval kaldı", "en çok süt veren ineğim hangisi", "son tartımda danam kaç kilo geldi"
  if (/\b(depo|ambar|kasa|banka|tank)\w*[^.?!]{0,20}\b(kac|ne kadar)\b[^.?!]{0,25}\b(kaldi|var)\b|\b(ineg|buzag|duve|dana|hayvan|uye|kec|koyun)\w*(?:im|imiz|am|em|m) (hangisi|kac (kilo|litre|yasinda) \w+(di|ti|du|tu))\b/.test(s)) return 'kayit';
  // "Hangi hayvanlar bekleme süresinde", "en çok süt getiren üye kim", "yem masrafım ne kadar", "ineklerimin yaş ortalaması kaç"
  if (/\bhangi (hayvan|inek|ineg|buzag|duve|uye|ciftci)\w*( \w+){0,2} (suresinde|gebe|borclu|kuruda|sagmal|hasta|bos|eksik)$|\ben (cok|az|iyi|yuksek|dusuk)\b[^.?!]{0,30}\b(uye|ciftci|inegim|hayvanim|kisi)\w* (kim|hangisi)\b|\b(masraf|gider|gelir|kazanc|kar|ciro|harcama)\w*m(iz)?\b[^.?!]{0,15}\b(ne kadar|kac|nasil)\b|\w+(lerimin|larimin|surumun|surumde)\b[^.?!]{0,25}\b(ortalama\w* (kac|ne)|durum ne|kac bas)/.test(s)) return 'kayit';
  // "Kaç buzağı doğdu", "dün kim süt getirmedi"
  if (/\bkac (inek|buzagi|duve|hayvan|dana|uye|ciftci)\w* (dogdu|oldu|olmus|satildi|getirdi|getirmedi|kaldi|gebe|verdi)\b/.test(s) || GUNCEL.test(s) && /\bkim(ler)?\b[^.?!]{0,30}\w(di|du|ti|tu)$/.test(s)) return 'kayit';
  // "Toplam kaç kilo süt sattım": kişinin kendi yaptığı işin miktarı
  if (/\b(kac|ne kadar)\b[^.?!]{0,40}\b\w+(?:dim|dum|tim|tum|dik|duk|tik|tuk)\b/.test(s)) return 'kayit';
  return /\b(butun|tum|her)\b[^.?!]{0,20}\b(uye|hayvan|inek|kayit|kayd|calisan)\w*[^.?!]{0,30}\b(yaz|listele|dok|goster|ver)\b/.test(s) ? 'kayit' : null;
}

const SAY = '(?:\\d|\\b(?:iki|uc|dort|bes|alti|yedi|sekiz|dokuz|on|yirmi|otuz|kirk|elli|altmis|yetmis|seksen|doksan|yuz|bin)\\b)';
const KISISEL = [new RegExp(`\\b(?:suru|masraf|gider|gelir|kazanc|kar|ciro|stok|depo|borc|alacag|bakiye|satis|harcama|ortalama)\\w{0,4}(?:niz|nuz)\\w{0,3}\\b(?![^.!?\\n]*\\b(?:olmali|gerek|icin|yetmeli|ayirin|tutun))[^.!?\\n]*${SAY}`), new RegExp(`${SAY}[^.!?\\n]*\\b\\w+(?:diniz|dunuz|tiniz|tunuz)\\b`), new RegExp(`\\b\\w+(?:diniz|dunuz|tiniz|tunuz)\\b[^.!?\\n]*${SAY}`),
  new RegExp(`\\b(?:borcunuz|alacaginiz|bakiyeniz|geliriniz|gideriniz|kazanciniz|stogunuz|kasaniz|karniz|zarariniz)\\w*[^.!?\\n]*${SAY}`),
  new RegExp(`\\b(?:deponuz|ambariniz|tankiniz|kasaniz|danan?iz|duveniz|sutunuz|ineginiz|inekleriniz|hayvaniniz|hayvanlariniz|buzaginiz|uyeniz)\\w*[^.!?\\n]*${SAY}[^.!?\\n]*\\b(?:oldu|var\\b|vardir|verdi|kaldi|tutmus|olmus|vermis)`), new RegExp(`\\b(?:ineg|buzag|duve|dana|hayvan)\\w*n[iu]z(?: \\w+)?,? ${SAY}+ ?(?:litre|kilo|kg)`), new RegExp(`${SAY}[^.!?\\n]{0,30}\\b(?:ineginiz|hayvaniniz|buzaginiz|duveniz|uyeniz|kaydiniz)\\s+(?:var|kaldi|oldu)`)];
/** Cevap, kişinin kaydına ait bir rakam mı söylüyor? ("Bugün kırk litre süt verdiniz.") Yapay zekâ kayıtları görmez; böyle bir söz uydurmadır. */
const bilinenUydurma = (cevap: string): boolean => { const s = rakamla(cevap); return KISISEL.some((r) => r.test(s)); };

/* ---------- Yapı kuralları (Sürüm 4.86) ---------- */
/** "-im" ile biten ama iyelik olmayan sözler */
const IM_DEGIL = 'sagim|kesim|besim|verim|bolum|dogum|yarim|bakim|ekim|bicim|tohum|kim|isim|durum|olum|uretim|egitim|oturum|yudum|adim|yetim|alim|satim|seçim|secim|gecim|yonetim|denetim|iklim|islim|resim|vitamin|gubrelim|uzum|kurum|toplum|yarinim|akim|takim|ilkim|basim|taksim|teslim|ozum|cozum|donum|lutfum|bugunum|tarim|hanim|yildirim';
const IYELIK = new RegExp(`\\b(?!(?:${IM_DEGIL})\\w{0,4}\\b)\\w{2,}(?:im|um|imiz|umuz|am|em)(?:iz)?(?:da|de|dan|den|in|un|i|u|a|e|la|le)?\\b`);
const BEN = /\b(benim|bizim|bana|bize|benden|bizden|bende|bizde|elim(?:de|e|den)|elimiz(?:de|e|den))\b/;
/** "topladım, ettik, vermişim, borçluyum" */
const BEN_YAPTI = /\b\w{2,}(?:[dt][iu](?:m|k)|m[iu]s(?:im|um|iz|uz)|luyum|liyim)\b/;
const NE_KADAR = /\b(kac\w*|ne kadar|ne (?!yap|zaman|olur|dersin|icin|gibi|ver(?:sem|meli|eyim)|ed(?:eyim|iyim)|tur)\w+|hangi\w*|toplam\w*|ortalama\w*|kim(?:ler)?|en son|ne zaman)\b/;
/** Öğüt isteyen soru kayıt istemez: "ne kadar vereyim, kaç olmalı, versem olur mu" */
const OGUT = /\b(nasil|nere\w*|neden|niye|nicin|olmali\w*|gerek\w*|lazim|yeterli|uygun|normal|iyi olur|olur mu|olurmu|dogru mu|\w+(?:mali|meli)\w*|\w+(?:[ae]yim|[ae]lim|yim mi|sam|sem|sak|sek)|\w+(?:abilir|ebilir)\w*)\b/;
const OLMUS = /\b(?!simdi\b|kendi\b|yedi\b|hadi\b|alti\b|kutu\b)\w{2,}(?:[dt][iu](?:m|k|lar|ler)?|m[iu]s(?:im|um|iz|uz|lar|ler)?|[dt][iu]r)\b|\b(var|yok|kaldi|geliyor|gorunuyor|tutuyor|ediyor|girdi)\b/;
const GELECEK = /\b\w+(?:acak|ecek)\w*\b/;
const GECMIS = /\b(bugun\w*|dun\w*|bu (?:ay|hafta|sabah|aksam|yil|sene|kis|yaz)\w*|gecen(?:ki)? \w+|su an\w*|simdi\w*|son \w+|en son|bu ara\w*|(?:bu|su) sira\w*|bu gunler\w*|haftalik|aylik|yillik)\b/;
const OLCU = /\b(litre\w*|kilo\w*|kg|lira\w*|tl|cuval\w*|torba\w*|balya\w*|bas\b|tane\w*|adet|inek|ineg\w*|buzagi\w*|uye\w*|ciftci\w*|kisi\w*|kez|kere|dogum\w*|tartim\w*)\b/;
/** Kişinin genel bir işi: "ineğim günde kaç litre süt verir" (geniş zaman) kayıt istemez */
const GENIS = /\b(?!kadar\b|zarar\b|karar\b|benzer\b|haber\b|tekrar\b|her\b|bir\b|var\b|gider\b|gelir\b)\w{2,}(?:[iuae]r|m[ae]z)\b(?: m[iu])?$/;
/** Kişinin malından, parasından veya sütünden kalan / biten: "samanım daha kaç gün gider" */
const KALAN = /\bdaha (?:kac|ne kadar)\b|\bkac (?:gun|hafta|ay) (?:gider|yeter|dayanir|idare)/;
const YAS_VERILI = /\b\d+ (?:aylik|gunluk|haftalik|yasinda)\b/;

function yapisalKayit(s: string): boolean {
  if (OGUT.test(s) || YAS_VERILI.test(s)) return false;
  const benim = BEN.test(s) || IYELIK.test(s), yaptim = BEN_YAPTI.test(s), sorar = NE_KADAR.test(s), oldu = OLMUS.test(s);
  if ((benim || yaptim) && sorar && KALAN.test(s)) return true;
  if (GENIS.test(s)) return false;
  // "Benim malların kaç tanesi hamile": fiilsiz de olsa kendi sürüsünü sayar
  if (benim && /\bkac (?:tane\w*|bas\w*|adet\w*)\b/.test(s)) return true;
  // "Bu ara hangi köyden az süt geliyor": kooperatifin kaydı
  if (GECMIS.test(s) && /\b(?:hangi|kim\w*)\b/.test(s) && /\b(?:koy|uye|ciftci|mahalle|uretici)\w*/.test(s)) return true;
  // "sütüm arttı mı, zarar mı ettim"
  if ((benim || yaptim) && /\bm[iu]\b/.test(s) && oldu && (GECMIS.test(s) || /\b(kar|zarar)\b/.test(s))) return true;
  if (/\bne zaman\b/.test(s) && yaptim) return true;
  if (!sorar) return /\b(soyle|goster|yaz|listele|dok|ver)$/.test(s) && (GECMIS.test(s) || benim) && /\b(sut|litre|borc|para|gelir|gider|stok|bakiye|kayit|liste)\w*/.test(s);
  if ((benim || yaptim) && (oldu || GELECEK.test(s) || GECMIS.test(s) && !/\w+(?:yor|iyo)\w*$/.test(s))) return true;
  if (/\b(kac|ne kadar)\b.*\b\w{2,}(?<!\bsimdi)(?:[dt][iu]|m[iu]s)(?:lar|ler)?$/.test(s)) return true;
  return GECMIS.test(s) && (oldu || GELECEK.test(s)) && (OLCU.test(s) || /\b(kim|kac|ne kadar|toplam)\b/.test(s));
}
/** Kaydı değil, kaydın nasıl girileceğini soruyor: "aldığım sütü hangi birimde gireceğim" (olmuş iş değil, yapılacak ekran işi) */
const EKRAN_ISI = /\bhangi (?:birim|ekran|sayfa|sekme|bolum|menu|dugme|kutu|tarih|gun)\w*(?: \w+){0,2} (?:gir|yaz|sec|kaydet|kayded|isle|bas|ac|tikla)(?:[iuae]?y?(?:[ae]c[ae][gk]|[iu]yor|[ae]bil|[iu]l[iu]r|[iuae]r)|m[ae]l[iu])\w*(?: m[iu]\w*)?$/;
/** Soru belirli bir kaydı (hayvan, üye, süt, para, stok) veya güncel fiyatı mı istiyor? */
export function kayitSorusuMu(soru: string): 'kayit' | 'fiyat' | null {
  const s = sade(soru).replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  if (EKRAN_ISI.test(s)) return null;
  const b = bilinenKayit(soru); if (b) return b;
  return !/\bfiyat/.test(s) && yapisalKayit(s) ? 'kayit' : null;
}

/** Öğüt ve genel bilgi kipi: "verin, olmalı, verir, sürer" */
const OGUT_SONU = /(?:\b\w+(?:in|un|iniz|unuz|m[ae]l[iu]\w*|[iuae]r|m[ae]z|(?:[ae]b[iu]l[iu]r\w*)|[iuae]rs[iu]n[iu]z)|\bgerek\w*|\blazim)$/;
const SIZIN = /\b\w{2,}(?:in|un|n)(?:iz|uz)(?:in|un|i|u|a|e|da|de|dan|den|la|le)?\b/, SIZSINIZ = /\b\w+(?:s[iu]n[iu]z|[dt][iu]n[iu]z)\b/;
const BIRIMLI = new RegExp(`${SAY}[^.!?\\n]{0,12}\\b(?:litre|kilo|kg|lira|tl|bin|cuval|torba|balya|bas|tane|adet|ine[kg]|buzagi|uye|ciftci|kisi|kez|kere|dogum|numara|yas)\\w*`);
/** Cevap, kişinin kaydına ait bir rakam mı söylüyor? Rakam + "sizin" veya rakam + olmuş iş; öğüt ve genel bilgi cümleleri değildir. */
export const kayitUydurma = (cevap: string): boolean => bilinenUydurma(cevap) || rakamla(cevap).split(/(?<=[.!?;])\s+|\n+/).some((c0) => {
  const c = c0.replace(/['’]/g, '').replace(/(\d)[.,](?=\d)/g, '$1').replace(/[^a-z0-9]+/g, ' ').trim();
  if (!new RegExp(SAY).test(c)) return false;
  if (SIZIN.test(c) && !OGUT_SONU.test(c)) return true;
  if (SIZSINIZ.test(c) && !OGUT_SONU.test(c)) return true;
  if (/\b(?:saman|yem|silaj|stok|arpa|yonca|para|butce)\w*n[iu]z\b/.test(c) && /\b(yeter|gider|kalir|dayanir)$/.test(c)) return true;
  return BIRIMLI.test(c) && /\b\w{2,}(?:[dt][iu]|m[iu]s)(?:lar|ler)?$|\b(var|gorunuyor|cikiyor)$/.test(c);
});

/* ---------- Hangi ekran? ---------- */
interface KayitKonu { id: string; soz: RegExp; /** görevine göre ekran; null = o görevde böyle bir ekran yok */ ekran: Record<Soran, Kaynak | null> }
const e = (baslik: string, adres: string): Kaynak => ({ baslik, adres });
/** Sıra önemlidir: "yem borcum" para, "gebe ineğim" üreme konusudur */
export const KAYIT_KONU: KayitKonu[] = [
  { id: 'para', soz: /\b(para(?!zit)\w*|borc\w*|alaca[kg]\w*|bakiye\w*|hakedis\w*|ode\w+|avans\w*|gelir\w*|gider(?:im|ler|i\b)\w*|masraf\w*|harca\w*|kar\b|karim\w*|zarar\w*|lira\w*|fatura\w*|elim\w* ne gec\w*|yatir\w*|yatt\w*|kazan\w*|cari\w*)/, ekran: { ciftlik: e('Finans ekranı', '/finans'), yonetici: e('Finans ekranı', '/kooperatif/finans'), personel: null } },
  { id: 'ureme', soz: /\b(gebe\w*|dogur\w*|dogum\w*|dogdu\w*|buzagila\w*|tohum\w*|kizgin\w*|kuruya\w*|kuruda\w*)/, ekran: { ciftlik: e('Üreme ekranı', '/ureme'), yonetici: null, personel: null } },
  { id: 'saglik', soz: /\b(asi(?:si|lar|yi|\b)\w*|ilac\w*|tedavi\w*|igne\w*|bekleme suresi\w*)/, ekran: { ciftlik: e('Aşı ve ilaç ekranı', '/saglik'), yonetici: null, personel: null } },
  { id: 'stok', soz: /\b(saman\w*|yem\w*|cuval\w*|torba\w*|arpa\w*|depo\w*|ambar\w*|stok\w*|balya\w*|silaj\w*|yonca\w*)/, ekran: { ciftlik: e('Yem ekranı', '/yem'), yonetici: e('Depo ekranı', '/kooperatif/depo'), personel: null } },
  { id: 'sut', soz: /\b(sut\w*|litre\w*|sag(?:im|di|il|mal(?!\w*im))\w*|verim\w*|tank\w*|topla(?!m)\w*|getir\w*)/, ekran: { ciftlik: e('Süt ekranı', '/sut'), yonetici: e('Süt alımı ekranı', '/kooperatif/sut'), personel: e('Süt alımı ekranı', '/kooperatif/sut') } },
  { id: 'uye', soz: /\b(uye\w*|ciftci\w*|uretici\w*|rota\w*)/, ekran: { ciftlik: null, yonetici: e('Üyeler ekranı', '/kooperatif/uyeler'), personel: e('Üyelerim ekranı', '/kooperatif/uyeler') } },
  { id: 'hayvan', soz: /\b(ine[kg]\w*|buzag\w*|duve\w*|dana\w*|tosun\w*|boga\w*|hayvan\w*|mal\w*|sagmal\w*|bas\b|suru\w*|kupe\w*|sari ?kiz\w*|tart\w*|kilo\w*)/, ekran: { ciftlik: e('Hayvanlar ekranı', '/hayvanlar'), yonetici: null, personel: null } },
];
/** Sorulan kaydın bulunduğu ekran; konu veya ekran yoksa null */
export function kayitEkrani(soru: string, soran: Soran): Kaynak | null {
  const s = sade(soru).replace(/[^a-z0-9]+/g, ' ');
  return KAYIT_KONU.find((k) => k.soz.test(s))?.ekran[soran] ?? null;
}
