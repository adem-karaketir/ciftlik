import { addDays, diffDays } from '../lib/format';
import { kupeAnahtar } from './hayvan';
import { bogaHayvani } from './soy';
import type { Cinsiyet, Hayvan } from './types';
import { hayvanAdi } from './kupeOku';

/**
 * Doğum ekranı (Bölüm 15.8; Sürüm 3.30): doğum yaptı / ölü doğum / anne öldü / henüz doğmadı;
 * ikiz-üçüz için birden çok yavru; yavru ırkı anne ve babadan önerilir; küpe boşsa geçici numara.
 */
export type DogumSonucu = 'dogum' | 'olu' | 'anne_oldu';
export type Zorluk = 'kolay' | 'guc' | 'mudahale';
export const ZORLUK: Record<Zorluk, string> = { kolay: 'Kolay doğum', guc: 'Güç doğum', mudahale: 'Müdahaleli doğum' };

export interface YavruGirdi { cins: Cinsiyet; irk: string; canli: boolean; /** ölü yavru kayda eklensin mi (canlı her zaman eklenir) */ kaydet: boolean; isim: string; kupe: string; agirlik?: number }
export interface DogumGirdi { sonuc: DogumSonucu; tarih: Date; zorluk?: Zorluk; not?: string; yavrular: YavruGirdi[]; anneNeden?: string }

/** Yavru ırkı önerisi: anne ve baba ırkı aynıysa o ırk, farklıysa Melez; baba ırkı bilinmiyorsa annenin ırkı */
export function yavruIrki(anne: Hayvan, babaIrk?: string): string {
  if (!babaIrk || babaIrk === anne.irk) return anne.irk;
  return 'Melez';
}

/** Bu doğumun babası: annenin gebe olduğu tohumlamadaki boğa (işletmedeyse hayvan, değilse adı) */
export function dogumBabasi(anne: Hayvan, H: Hayvan[]): { id?: string; ad?: string; irk?: string } {
  const ad = anne.ureme && (anne.ureme.d === 'gebe' || anne.ureme.d === 'tohum') ? anne.ureme.baba?.trim() : undefined;
  if (!ad) return {};
  const h = bogaHayvani(ad, H);
  return h ? { id: h.id, ad: hayvanAdi(h), irk: h.irk } : { ad };
}

/** Küpe boş bırakılan yavrulara benzersiz geçici numara: GEÇİCİ-<annenin son 4 hanesi>-<sıra> */
export function geciciKupeler(anne: Hayvan, H: Hayvan[], adet: number): string[] {
  const var_ = new Set(H.map((h) => kupeAnahtar(h.kupe)));
  const kok = 'GEÇİCİ-' + anne.kupe.replace(/\s+/g, '').slice(-4);
  const L: string[] = [];
  for (let n = H.filter((h) => h.anne === anne.id).length + 1; L.length < adet; n++) {
    const k = `${kok}-${n}`;
    if (!var_.has(kupeAnahtar(k))) { L.push(k); var_.add(kupeAnahtar(k)); }
  }
  return L;
}

/** Olay notu: "Güç doğum • İkiz: 1 dişi canlı, 1 erkek ölü • <not>" */
export function dogumNotu(g: Pick<DogumGirdi, 'zorluk' | 'yavrular' | 'not' | 'sonuc'>): string {
  const n = g.yavrular.length;
  const tur = n === 2 ? 'İkiz' : n === 3 ? 'Üçüz' : n > 3 ? `${n} yavru` : '';
  const y = g.yavrular.map((v) => `${v.cins === 'D' ? 'dişi' : 'erkek'} ${v.canli ? 'canlı' : 'ölü'}`);
  return [g.sonuc === 'anne_oldu' ? 'Anne doğumda öldü' : '', g.zorluk ? ZORLUK[g.zorluk] : '', n ? `${tur ? tur + ': ' : ''}${y.join(', ')}` : '', g.not?.trim() ?? '']
    .filter(Boolean).join(' • ');
}

/** Doğum girdisini denetler; hata yoksa null */
export function dogumKontrol(anne: Hayvan, g: DogumGirdi, H: Hayvan[], T: Date): string | null {
  if (g.tarih > T) return 'Doğum tarihi ileri bir gün olamaz.';
  const dogumVar = g.sonuc !== 'anne_oldu' || g.yavrular.length > 0;
  if (dogumVar && diffDays(anne.dob, g.tarih) < 300) return 'Doğum tarihi annenin yaşına göre çok erken.';
  if (dogumVar && anne.sonDogum && diffDays(anne.sonDogum, g.tarih) < 200 && g.tarih > anne.sonDogum) return `Annenin son doğumu ${anne.sonDogum.toLocaleDateString('tr-TR')}. Bu kadar kısa sürede yeni doğum olamaz; tarihi kontrol edin.`;
  if (g.sonuc !== 'anne_oldu' && !g.yavrular.length) return 'En az bir yavru bilgisi girin.';
  if (g.yavrular.length > 4) return 'En fazla 4 yavru girilebilir.';
  const kupeler = g.yavrular.filter((v) => (v.canli || v.kaydet) && v.kupe.trim()).map((v) => kupeAnahtar(v.kupe));
  if (new Set(kupeler).size !== kupeler.length) return 'İki yavruya aynı küpe numarası verilmiş.';
  const var_ = new Set(H.map((h) => kupeAnahtar(h.kupe)));
  const cakisan = g.yavrular.find((v) => (v.canli || v.kaydet) && v.kupe.trim() && var_.has(kupeAnahtar(v.kupe)));
  if (cakisan) return `${cakisan.kupe.trim()} küpe numarası zaten kayıtlı.`;
  if (g.yavrular.some((v) => v.agirlik !== undefined && (Number.isNaN(v.agirlik) || v.agirlik <= 0 || v.agirlik > 90))) return 'Doğum ağırlığını kilogram olarak girin (ör. 38).';
  return null;
}

/** "Henüz doğmadı" ertelemesi: son tohumlamadan sonraki en son erteleme hâlâ sürüyorsa bitiş günü */
export function ertelemeBitisi(a: Hayvan, T: Date): Date | undefined {
  const L = (a.olaylar ?? []).filter((o) => o.olay === 'dogum_erteleme').sort((x, y) => y.tarih.getTime() - x.tarih.getTime());
  const son = L[0];
  if (!son) return undefined;
  const sonDogum = (a.olaylar ?? []).some((o) => (o.olay === 'dogum' || o.olay === 'yavru_atma') && o.tarih >= son.tarih);
  if (sonDogum) return undefined;
  const bitis = addDays(son.tarih, Math.max(1, Math.min(3, Number(son.sonuc) || 1)));
  return bitis > T ? bitis : undefined;
}

/** Doğum ekranının ön bilgisi: işletmedeki baba, önerilen ırk */
export function dogumOnerisi(anne: Hayvan, H: Hayvan[]) {
  const b = dogumBabasi(anne, H);
  // baba kayıtlı değilse tahmin edilmez; yavru "Bilinmiyor" babayla kaydedilir
  return { baba: b, irk: yavruIrki(anne, b.irk) };
}
