/** İl → coğrafi bölge (UKON fiyat tablosundaki bölgeler; Bölüm 27, Sürüm 3.20) */
import type { Konum } from '../data/kaynak';

const BOLGELER: Record<string, string[]> = {
  'Marmara Bölgesi': ['Edirne', 'Kırklareli', 'Tekirdağ', 'İstanbul', 'Kocaeli', 'Yalova', 'Sakarya', 'Bilecik', 'Bursa', 'Balıkesir', 'Çanakkale'],
  'Ege Bölgesi': ['İzmir', 'Manisa', 'Aydın', 'Denizli', 'Kütahya', 'Afyonkarahisar', 'Uşak', 'Muğla'],
  'Akdeniz Bölgesi': ['Antalya', 'Isparta', 'Burdur', 'Adana', 'Mersin', 'Hatay', 'Osmaniye', 'Kahramanmaraş'],
  'İç Anadolu Bölgesi': ['Ankara', 'Konya', 'Karaman', 'Aksaray', 'Niğde', 'Nevşehir', 'Kırşehir', 'Kırıkkale', 'Kayseri', 'Sivas', 'Yozgat', 'Çankırı', 'Eskişehir'],
  'Karadeniz Bölgesi': ['Bolu', 'Düzce', 'Zonguldak', 'Bartın', 'Karabük', 'Kastamonu', 'Sinop', 'Samsun', 'Amasya', 'Tokat', 'Çorum', 'Ordu', 'Giresun', 'Trabzon', 'Rize', 'Artvin', 'Gümüşhane', 'Bayburt'],
  'Doğu Anadolu Bölgesi': ['Erzurum', 'Erzincan', 'Kars', 'Ardahan', 'Iğdır', 'Ağrı', 'Van', 'Muş', 'Bitlis', 'Bingöl', 'Tunceli', 'Elazığ', 'Malatya', 'Hakkari'],
  'Güneydoğu Anadolu Bölgesi': ['Gaziantep', 'Kilis', 'Adıyaman', 'Şanlıurfa', 'Diyarbakır', 'Mardin', 'Batman', 'Siirt', 'Şırnak'],
};
export const VARSAYILAN_BOLGE = 'İç Anadolu Bölgesi';
const kucuk = (s: string) => s.trim().toLocaleLowerCase('tr-TR');
const IL_BOLGE = new Map(Object.entries(BOLGELER).flatMap(([b, L]) => L.map((il) => [kucuk(il), b] as const)));

/** İlin bölgesi; il tanınmazsa undefined */
export const ilBolgesi = (il?: string) => (il ? IL_BOLGE.get(kucuk(il)) : undefined);

/** Fiyat için kullanılacak bölge: işletmenin konumundaki il → bölge; konum yoksa ayardaki bölge (varsayılan İç Anadolu) */
export function fiyatBolgesi(konum: Konum | undefined, ayarBolge?: string): { bolge: string; konumdan: boolean } {
  const b = ilBolgesi(konum?.il);
  return b ? { bolge: b, konumdan: true } : { bolge: ayarBolge || VARSAYILAN_BOLGE, konumdan: false };
}
