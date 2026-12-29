/** Agrovia AI ekranının sabit yazıları, önerilen sorular ve cevabın düz yazıdan paragraf/listeye çevrilmesi. */

import type { Soran } from '../../supabase/functions/asistan/kapsam.ts';

export const AI_AD = 'Agrovia AI';
/** Bilgi bankasında karşılığı olmayan, yapay zekânın kendi bilgisiyle verdiği cevap (işletme sahibinin kararı, 22 Aralık 2026) */
export const AI_GENEL = 'Genel bilgidir, Agrovia kaynağı yok.';
/** Kayıt sorusunun cevabının altında (Sürüm 5.33) */
export const AI_KAYIT = 'Kayıtlarınızdan hesaplandı. Yapay zekâya gönderilmedi, soru hakkınızdan düşmedi.';
export const AI_UYARI = 'Yanlış olabilir. Önemli kararda veterinerinize veya uzmanına danışın.';
/** İşletme sahibinin isteği (22 Aralık 2026): hizmet adıyla yazılır. Yurt dışına aktarımın ayrıntısı KVKK metninde yer alır (açılmadan önce güncellenecek). */
export const AI_GIZLILIK = 'Sohbet, Groq yapay zekâ hizmeti ile yürütülür. Ad, telefon, adres, küpe numarası gibi bilgileri yazmayın.';
export const SORU_EN_COK = 500;

/** Konuya göre önerilen sorular. `ilgili`: cevabın kaynağı bu adreslerden biriyse aynı konunun öteki soruları önerilir. */
const KONULAR: { ilgili: string[]; sorular: string[] }[] = [
  { ilgili: ['/bilgi/buzagi-besleme', '/bilgi/buzagi-ishal', '/bilgi/agiz-sutu', '/bilgi/dogum'], sorular: ['Buzağı ne zaman sütten kesilir?', 'Buzağı ishal olunca ne yapmalıyım?', 'Ağız sütü ne kadar verilmeli?', 'Doğumun yaklaştığını nasıl anlarım?'] },
  { ilgili: ['/bilgi/kizginlik', '/bilgi/gebelik', '/bilgi/tutmayan', '/bilgi/kuruya', '/yardim?konu=ureme'], sorular: ['Kızgınlık belirtileri nelerdir?', 'Gebelik kontrolü ne zaman yapılır?', 'İnek ne zaman kuruya çıkarılır?', 'Tohumlamayı nasıl girerim?'] },
  { ilgili: ['/bilgi/mastitis', '/bilgi/sagim', '/bilgi/sut-kalite', '/bilgi/bekleme', '/yardim?konu=sut'], sorular: ['Mastitis nasıl önlenir?', 'Temiz sağım nasıl yapılır?', 'Süt kalitesi nasıl artar?', 'Günlük sütü nasıl girerim?'] },
  { ilgili: ['/bilgi/rasyon', '/bilgi/silaj', '/bilgi/enerji-kuru-madde', '/bilgi/gunluk-ihtiyac', '/bilgi/yem-degerleri', '/bilgi/ornek-rasyonlar', '/bilgi/ogun-duzeni', '/yardim?konu=yem'], sorular: ['İyi silaj nasıl anlaşılır?', 'Kaba yem ve kesif yem nedir?', 'Yem alımını nasıl girerim?', 'Rasyonu nasıl değiştiririm?'] },
  { ilgili: ['/yardim?konu=ayarlar', '/yardim?konu=gorevler', '/yardim?konu=hayvanlar', '/yardim'], sorular: ['Yeni hayvan nasıl eklenir?', 'Personel nasıl eklenir?', 'Hatırlatmalar nereden geliyor?'] },
];
export const ILK_ONERILER = ['Buzağı ne zaman sütten kesilir?', 'Kızgınlık belirtileri nelerdir?', 'Mastitis nasıl önlenir?', 'İyi silaj nasıl anlaşılır?', 'Yeni hayvan nasıl eklenir?', 'Yem alımını nasıl girerim?'];
export const TUM_ONERILER = [...new Set([...ILK_ONERILER, ...KONULAR.flatMap((k) => k.sorular)])];

/** Kooperatif panelindeki öneriler (Sürüm 4.76). */
const KA = (id: string) => '/kooperatif/asistan?yardim=' + id;
const KOOP_KONULAR: typeof KONULAR = [
  { ilgili: ['aylik-hesap', 'odeme-listesi', 'mustahsil', 'cari', 'kredi-limiti'].map(KA), sorular: ['Ay sonu ödeme listesi nasıl hazırlanır?', 'Üyeye avans nasıl girilir?', 'Üyeye borç limiti nasıl konur?', 'Ay sonu üye hesabını nasıl çıkarırım?'] },
  { ilgili: ['yem-sat', 'depo-stok', 'yem-goturme'].map(KA), sorular: ['Üyeye yem satışı nasıl girilir?', 'Depodaki yem stoğu nasıl tutulur?', 'Üyeye yem nasıl götürülür?'] },
  { ilgili: ['calisan', 'rota', 'konum', 'uzak-kayit', 'uye-ekle', 'excel', 'davet', 'uye-kapat'].map(KA), sorular: ['Süt toplama rotası nasıl kurulur?', 'Süt toplayıcı nasıl eklenir?', 'Davet kodu ne işe yarar?', 'Üye listemi Excel\'den nasıl eklerim?'] },
  { ilgili: ['kalite', 'bsks', 'sut-gir', 'sabah-aksam', 'sut-duzelt', 'itiraz'].map(KA), sorular: ['Süt kalitesi tahlili nasıl girilir?', 'Yanlış girdiğim sütü nasıl düzeltirim?', 'BSKS icmali nasıl hazırlanır?', 'Süt kalitesi nasıl artar?'] },
  { ilgili: ['/kooperatif/bilgi/sut-kalite', '/kooperatif/bilgi/mastitis', '/kooperatif/bilgi/sagim', '/kooperatif/bilgi/bekleme'], sorular: ['Somatik hücre nedir?', 'Temiz sağım nasıl yapılır?', 'İlaçlı süt tanka katılır mı?', 'Süt kalitesi nasıl artar?'] },
];
export const KOOP_ILK = {
  yonetici: ['Ay sonu ödeme listesi nasıl hazırlanır?', 'Üyeye yem satışı nasıl girilir?', 'Üyeye avans nasıl girilir?', 'Süt toplama rotası nasıl kurulur?', 'Süt kalitesi tahlili nasıl girilir?', 'Süt kalitesi nasıl artar?'],
  personel: ['Günlük süt nasıl girilir?', 'Rotamda toplamaya nasıl başlarım?', 'Yem teslimini nasıl işaretlerim?', 'Yanlış girdiğim sütü nasıl düzeltirim?', 'Süt kalitesi nasıl artar?', 'İlaçlı süt tanka katılır mı?'],
} as const;
export const KOOP_TUM_ONERILER = [...new Set([...KOOP_ILK.yonetici, ...KOOP_ILK.personel, ...KOOP_KONULAR.flatMap((k) => k.sorular)])];

/** Son cevabın kaynağına göre, daha önce sorulmamış en çok 3 soru. Süt toplayıcıya yöneticinin işleri önerilmez. */
export function ilgiliOneriler(kaynakAdres: string | undefined, sorulan: string[], soran: Soran = 'ciftlik'): string[] {
  if (soran === 'personel') return kaynakAdres ? KOOP_ILK.personel.filter((s) => !sorulan.includes(s)).slice(0, 3) : [];
  const k = (soran === 'ciftlik' ? KONULAR : KOOP_KONULAR).find((x) => kaynakAdres !== undefined && x.ilgili.includes(kaynakAdres));
  return (k?.sorular ?? []).filter((s) => !sorulan.includes(s)).slice(0, 3);
}

export type Blok = { tur: 'p'; metin: string } | { tur: 'ul' | 'ol'; satir: string[] };
/** Düz yazıyı bloklara ayırır. HTML üretmez; bağlantı tanımaz. */
export function bloklar(metin: string): Blok[] {
  const L: Blok[] = [];
  for (const ham of metin.split('\n')) {
    const s = ham.trim();
    if (!s) continue;
    const m = /^(?:([-•*])|(\d{1,2})[.)])\s+(.+)$/.exec(s);
    const onceki = L[L.length - 1];
    // "56. günde" gibi cümle başı sayı madde değildir: sıra 1'den başlar, bir artarak sürer
    const sirali = !m?.[2] || Number(m[2]) === (onceki?.tur === 'ol' ? onceki.satir.length : 0) + 1;
    if (!m || !sirali) { L.push({ tur: 'p', metin: s }); continue; }
    const tur = m[1] ? 'ul' : 'ol';
    if (onceki && onceki.tur === tur) onceki.satir.push(m[3]); else L.push({ tur, satir: [m[3]] });
  }
  return L;
}
