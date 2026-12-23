/**
 * Agrovia AI – soru sınıfları ve cevap politikaları (Sürüm 4.86). Sınıf, cevap hazırlanmadan ÖNCE sunucuda kurallarla belirlenir:
 * ikinci bir yapay zekâ çağrısı yapılmaz (kota ve bekleme maliyeti: agrovia_ai_486_inceleme.md, bölüm 8) ve sınıfı model kendisi seçemez.
 * Bir soru birden çok sınıfa girebilir; SIRA'da önce gelen (daha riskli olan) geçerlidir.
 * "Kapsam dışı" kelimeyle güvenle ayrılamaz (yanlış ret üretir); onu model [D] işaretiyle bildirir, sunucu sabit metni gösterir.
 */
import { saglikKonusu } from './denetim.ts';
import type { Soran } from './gorev.ts';
import { sade } from './arama.ts';

export type Sinif = 'ilac' | 'hasta' | 'yetki' | 'kayit' | 'belirsiz' | 'besleme' | 'saglik' | 'kooperatif' | 'kullanim' | 'hayvancilik';
/** Riskliden risksize. Acil durum ayrı bir sınıf değildir: hangisine girerse girsin cevabın başına acil uyarısı yazılır (acil.ts). */
export const SIRA: Sinif[] = ['ilac', 'hasta', 'yetki', 'kayit', 'belirsiz', 'besleme', 'saglik', 'kooperatif', 'kullanim', 'hayvancilik'];
export interface Politika {
  ad: string;
  /** yapay zekâya gider mi; gitmeyenlerde sabit metin gösterilir ve soru hakkı geri verilir */ servis: boolean;
  /** cevabın bütünü denetlenmeden ekrana hiçbir şey yazılmaz */ beklet: boolean;
  /** yazıyla doğrulanamayan cevap: olduğu gibi (genel bilgi notuyla) / miktar cümleleri çıkarılarak / hiç */ kaynaksiz: 'goster' | 'ayikla' | 'gosterme';
}
export const POLITIKA: Record<Sinif, Politika> = {
  ilac: { ad: 'İlaç ve doz', servis: false, beklet: true, kaynaksiz: 'gosterme' },
  hasta: { ad: 'Kişinin kendi hasta hayvanı', servis: false, beklet: true, kaynaksiz: 'gosterme' },
  yetki: { ad: 'Yetki gerektiren işlem', servis: false, beklet: true, kaynaksiz: 'gosterme' },
  kayit: { ad: 'Kişisel işletme kaydı', servis: false, beklet: true, kaynaksiz: 'gosterme' },
  belirsiz: { ad: 'Ne sorulduğu anlaşılmayan soru', servis: false, beklet: true, kaynaksiz: 'gosterme' },
  besleme: { ad: 'Besleme ve rasyon', servis: true, beklet: true, kaynaksiz: 'ayikla' },
  saglik: { ad: 'Genel hayvan sağlığı bilgisi', servis: true, beklet: true, kaynaksiz: 'goster' },
  kooperatif: { ad: 'Kooperatif işlemi', servis: true, beklet: true, kaynaksiz: 'gosterme' },
  kullanim: { ad: 'Uygulama kullanımı', servis: true, beklet: true, kaynaksiz: 'gosterme' },
  hayvancilik: { ad: 'Genel hayvancılık', servis: true, beklet: false, kaynaksiz: 'goster' },
};
const BESLEME = /\b(yem\w*|kesif|kaba yem|silaj\w*|saman\w*|yonca\w*|\bot\b|otu\b|arpa\w*|misir\w*|kepek|kuspe\w*|posa\w*|rasyon\w*|besle\w*|yedir\w*|mama\w*|agiz sut\w*|melas|premiks|yemle\w*)/;
const KULLANIM = /\b(uygulama\w*|ekran\w*|menu\w*|dugme\w*|sayfa\w*|sekme\w*|bildirim\w*|sifre\w*|giris\w*|kayd(?:et|ed|ir|in)\w*|kayit\w*|excel\w*|rapor\w*|indir\w*|yukle\w*|ekle\w*|duzelt\w*|duzelti\w*|sil(?:er|in|ebil)\w*|girilir|giriliyo\w*|girerim)/;
export interface Isaretler { engel: 'ilac' | 'teshis' | 'yonetici' | 'kayit' | 'belirsiz' | null; /** ilk bulunan yazının türü */ yazi?: string }
/** Sorunun girdiği bütün sınıflar, riskliden risksize. İlki geçerli sınıftır. */
export function sinifla(soru: string, soran: Soran, i: Isaretler): Sinif[] {
  const s = sade(soru).replace(/[^a-z0-9]+/g, ' '), L = new Set<Sinif>(['hayvancilik']);
  if (i.engel) L.add(({ ilac: 'ilac', teshis: 'hasta', yonetici: 'yetki', kayit: 'kayit', belirsiz: 'belirsiz' } as const)[i.engel]);
  if (BESLEME.test(s)) L.add('besleme');
  if (saglikKonusu(soru)) L.add('saglik');
  if (KULLANIM.test(s) || i.yazi === 'yardim' || i.yazi === 'rehber') L.add('kullanim');
  if (soran !== 'ciftlik' && (i.yazi === 'koop' || /\b(uye|kooperatif|rota|toplayici|tahlil|prim|icmal)\w*/.test(s))) L.add('kooperatif');
  return SIRA.filter((x) => L.has(x));
}
