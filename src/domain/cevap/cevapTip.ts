/** "Çiftliğime sor" cevabının ortak tipleri ve gidilecek ekranlar (cevap.ts ve cevapEk.ts kullanır) */
import type { Asi, AsiTuru } from '../asi';
import type { Tartim } from '../besi';
import type { Hatirlatma } from '../hatirlatma';
import type { InekSut } from '../inekSut';
import type { RasyonDonem } from '../karlilik';
import type { SutTakipAyar } from '../sutDusus';
import type { FiyatKaydi, FiyatKod, GelirGider, Hayvan, KoopHareket, SutGun, Teslimat, Yem, YemHareket } from '../types';
import type { HayvanRasyon } from '../yemOzet';

export interface CevapVeri {
  isletme: { rol: 'sahip' | 'yonetici' | 'personel'; ayar: SutTakipAyar & { sagimSayisi?: 1 | 2; yemTakip?: 'grup' | 'hayvan' } };
  hayvanlar: Hayvan[]; sut: Record<string, SutGun | null>; inekSut: InekSut[]; asilar?: Asi[]; teslimatlar: Teslimat[]; koop: KoopHareket[]; gelirGider: GelirGider[];
  yemler: Yem[]; yemHareket: YemHareket[]; rasyon: Record<string, Record<string, number>>; hayvanRasyon?: HayvanRasyon; tavan?: string[]; rasyonGecmis?: RasyonDonem[];
  /** role göre süzülmüş, göreve çevrilmemiş hatırlatmalar (Gorevler.useHatirlatmalar) */ hatirlatmalar?: Hatirlatma[];
  asiTurleri?: AsiTuru[]; tartimlar?: Tartim[]; fiyatlar?: Record<FiyatKod, FiyatKaydi[]>;
}
export interface CevapSatir { ad: string; deger: string; not?: string; hedef?: string; /** çubuk için −1…1 arası pay; eksi azaltan */ pay?: number; /** bir üst satırın ayrıntısı */ alt?: boolean }
export interface Cevap {
  durum: 'tamam' | 'kayit_yok' | 'yetki';
  /** tek cümlelik sonuç */
  sonuc: string; satirlar: CevapSatir[];
  /** hesabın nasıl yapıldığı ve hangi tarihler */
  nasil: string;
  /** kaydın eksik olduğu yer; boş değilse mutlaka gösterilir */
  eksik: string[];
  ekran: { ad: string; yol: string };
  /** aynı günlerde kayda geçenler; sebep değildir, ekranda böyle yazılır */
  olaylar?: CevapSatir[];
}

export const EKRAN = { sut: { ad: 'Süt', yol: '/sut' }, ureme: { ad: 'Üreme', yol: '/ureme' }, hayvan: { ad: 'Hayvanlar', yol: '/hayvanlar' }, yem: { ad: 'Yem', yol: '/yem' }, finans: { ad: 'Gelir-gider', yol: '/finans' }, saglik: { ad: 'Aşı ve ilaç', yol: '/saglik' }, koop: { ad: 'Kooperatif hesabı', yol: '/finans' } };
