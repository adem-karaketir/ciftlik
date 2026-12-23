/** "Çiftliğime sor" sorgusunun tipleri (sorgu.ts ve sorguSoz.ts kullanır) */
import type { Hayvan } from '../types';

export const KONULAR = ['sut', 'inekSut', 'enCokSut', 'enAzSut', 'sutDusen', 'sayi', 'gebeler', 'dogumYaklasan', 'boslar', 'bekleme', 'yemStok', 'yemYeter', 'gelir', 'gider', 'kar', 'yemGider', 'koopBakiye', 'dogum', 'olum', 'satis', 'sutSatis', 'sutNeden', 'isler', 'teslim', 'asi', 'kuruya', 'gebelikKontrol', 'kizginlik', 'tohumTarihi', 'sutFiyat', 'agirlik', 'giderKalem', 'sutSagim', 'sutDagilim', 'hayvan'] as const;
export type Konu = typeof KONULAR[number];
export const GRUPLAR = ['hepsi', 'sagmal', 'kuru', 'gebe', 'inek', 'duve', 'buzagi', 'dana', 'tosun', 'tedavi'] as const;
export type Grup = typeof GRUPLAR[number];
/** iso tarihler; ad: ekranda okunan dönem adı; sozlu: soruda söylenmiş mi (söylenmediyse cevapta hangi dönemin alındığı yazılır) */
export interface Donem { bas: string; bit: string; ad: string; sozlu: boolean }
export interface Sorgu { konu: Konu; donem: Donem; grup?: Grup; /** "tedavide kaç inek var": ikisi birden (kesişim) */ grup2?: Grup; hayvanId?: string; /** yem adı */ yemId?: string; /** "bu sabah kaç litre süt" */ ogun?: 'sabah' | 'aksam'; /** yalnız günü geçenler ya da yalnız yaklaşanlar istenmiş */ vade?: 'geciken' | 'yaklasan'; /** aşı türü ("şap aşısı") */ asiTurId?: string; /** "sağım sütü, ineklerin sütü neden düştü": satışa ayrılan değil, sağılan süt */ uretim?: boolean; /** süt "kaç kilo" diye soruldu: cevap litredir, çevrilmediği söylenir */ kilo?: boolean; /** gider kalemi (giderKalem.ts) */ kalem?: string; adet?: number; /** önceki dönemle karşılaştır */ kiyas?: boolean; /** soruda söylenen karşılaştırma dönemi ("geçen aya göre") */ kiyasDonem?: Donem; /** doğum için bakılan son gün ("bu ay kim doğuracak") */ sonGun?: string; ortalama?: boolean }
export type Anlama = { tamam: true; sorgu: Sorgu } | { tamam: false; neden: 'bos' | 'kelime' | 'konu' | 'hayvan' | 'yem' | 'uyusmaz' | 'gelecek' | 'belirsiz'; kelimeler: string[]; /** belirsiz soruda kişinin seçebileceği açık sorular */ secenek?: string[] };
export interface Sozluk { hayvanlar: Hayvan[]; yemler: { id: string; ad: string }[]; asiTurleri?: { id: string; ad: string; aktif: boolean }[] }
