/**
 * Besi ve tartım (Bölüm 16, 28; Sürüm 3.57).
 *  - Tartım: tarihli canlı ağırlık. Yöntem "tarti" (kantar/baskül) gerçek ölçüm, "serit" (şerit metre) tahminidir.
 *  - Günlük canlı ağırlık artışı (GCAA) yalnız iki gerçek tartım arasından hesaplanır: (son kg − önceki kg) / geçen gün.
 *  - Tahmini değer: canlı ağırlık × karkas randımanı × dana karkas fiyatı (UKON / fiyat listesi). Tahmin olduğu ekranda yazılır.
 */
import { diffDays, today } from '../lib/format';
import { kategori } from './hayvan';
import type { Hayvan } from './types';

export type TartimYontem = 'tarti' | 'serit';
export interface Tartim { id: string; hayvanId: string; tarih: Date; kg: number; yontem: TartimYontem; notlar?: string }

export const YONTEM_AD: Record<TartimYontem, string> = { tarti: 'Kantar / baskül', serit: 'Şerit metre (tahmini)' };
export const RANDIMAN_VARSAYILAN = 58;
/** Bir tartımda kabul edilen ağırlık aralığı (kg) */
export const KG_ARALIK: [number, number] = [5, 2000];
/** İki tartım arası GCAA bu değerin üstündeyse "kontrol edin" uyarısı (kg/gün) */
export const GCAA_SUPHELI = 3;

/**
 * Besideki hayvan: aktif ve amacı "Besi", ya da amacı girilmemiş 6 aylıktan büyük erkek (dana/tosun).
 * Damızlık işaretli erkek ve süt amaçlı hayvanlar besi listesine girmez (tartımları yine hayvan sayfasında görünür).
 */
export function besideMi(a: Hayvan, T = today()): boolean {
  if (a.yasam !== 'Aktif') return false;
  if (a.amac === 'Besi') return true;
  if (a.amac || a.cins !== 'E') return false;
  // Sürüm 4.40: buzağı sütten kesilince Dana olur; besi listesine yine 6 aylıktan büyük erkekler girer
  const k = kategori(a, T);
  return (k === 'Dana' || k === 'Tosun') && diffDays(a.dob, T) >= 183;
}

export interface Artis { kg: number; gun: number; gcaa: number; bas: Tartim; son: Tartim }
export interface BesiOzet {
  tartimlar: Tartim[];
  /** ilk ölçüm (giriş ağırlığı) */
  ilk?: Tartim;
  /** en son ölçüm (güncel ağırlık; şerit metreyse tahmini) */
  son?: Tartim;
  /** son iki gerçek tartım arası */
  sonArtis?: Artis;
  /** ilk ve son gerçek tartım arası (genel ortalama) */
  genelArtis?: Artis;
  /** gerçek tartım yoksa veya bir tane ise, şerit ölçümleri de katılarak bulunan tahmini artış */
  tahminiArtis?: Artis;
  /** son ölçümden bu yana geçen gün */
  gecenGun?: number;
}

const artis = (bas: Tartim, son: Tartim): Artis | undefined => {
  const gun = diffDays(bas.tarih, son.tarih);
  if (gun < 1) return undefined;
  const kg = Math.round((son.kg - bas.kg) * 10) / 10;
  return { kg, gun, gcaa: Math.round((kg / gun) * 100) / 100, bas, son };
};

/** Bir hayvanın tartım özeti */
export function besiOzet(tumu: Tartim[], hayvanId: string, T = today()): BesiOzet {
  const L = tumu.filter((t) => t.hayvanId === hayvanId).sort((x, y) => x.tarih.getTime() - y.tarih.getTime());
  if (!L.length) return { tartimlar: [] };
  const gercek = L.filter((t) => t.yontem === 'tarti');
  const n = gercek.length;
  const o: BesiOzet = { tartimlar: L, ilk: L[0], son: L[L.length - 1], gecenGun: diffDays(L[L.length - 1].tarih, T) };
  if (n >= 2) {
    o.sonArtis = artis(gercek[n - 2], gercek[n - 1]);
    o.genelArtis = n > 2 ? artis(gercek[0], gercek[n - 1]) : o.sonArtis;
  } else if (L.length >= 2) {
    o.tahminiArtis = artis(L[L.length - 2], L[L.length - 1]);
  }
  return o;
}

/** Tahmini karkas değeri (₺): canlı kg × randıman % × karkas ₺/kg */
export const tahminiDeger = (kg: number, randiman: number, karkasFiyat: number) => Math.round(kg * (randiman / 100) * karkasFiyat);

/** Tartım girişi denetimi; hata yoksa null */
export function tartimHatasi(kg: number): string | null {
  if (!Number.isFinite(kg) || kg < KG_ARALIK[0] || kg > KG_ARALIK[1]) return `Ağırlığı kilogram olarak girin (${KG_ARALIK[0]}–${KG_ARALIK[1]} kg).`;
  return null;
}

/** Önceki ölçüme göre olağandışı değişim uyarısı (kaydı engellemez) */
export function tartimUyari(kg: number, tarih: Date, onceki?: Tartim): string | null {
  if (!onceki || onceki.tarih >= tarih) return null;
  const gun = diffDays(onceki.tarih, tarih);
  const g = (kg - onceki.kg) / gun;
  if (g > GCAA_SUPHELI) return `Önceki ölçüme göre günde ${g.toFixed(1).replace('.', ',')} kg artış görünüyor; ağırlığı kontrol edin.`;
  if (kg < onceki.kg * 0.85) return 'Önceki ölçümden belirgin düşük; ağırlığı kontrol edin.';
  return null;
}

/** Verilen tarihten önceki son ölçüm */
export const oncekiTartim = (tumu: Tartim[], hayvanId: string, tarih: Date) =>
  tumu.filter((t) => t.hayvanId === hayvanId && t.tarih < tarih).sort((x, y) => y.tarih.getTime() - x.tarih.getTime())[0];

/** Sürünün besi özeti: sayılar ve ortalama GCAA (son gerçek artışı olanlardan) */
export function suruOzet(hayvanlar: Hayvan[], tumu: Tartim[], T = today()) {
  const B = hayvanlar.filter((a) => besideMi(a, T));
  const O = B.map((a) => ({ a, o: besiOzet(tumu, a.id, T) }));
  const artisli = O.filter((x) => x.o.sonArtis);
  const ortGcaa = artisli.length ? Math.round((artisli.reduce((t, x) => t + x.o.sonArtis!.gcaa, 0) / artisli.length) * 100) / 100 : undefined;
  const toplamKg = O.reduce((t, x) => t + (x.o.son?.kg ?? 0), 0);
  return { liste: O, sayi: B.length, tartilan: O.filter((x) => x.o.son).length, ortGcaa, toplamKg: Math.round(toplamKg) };
}

/* ---------- Hedef ağırlık ve toplu tartım (Sürüm 4.36) ---------- */
export const HEDEF_ARALIK: [number, number] = [50, 2000];

/** Hesapta kullanılacak günlük artış: kantar tartımlarının son artışı, yoksa tahmini (şerit dahil) artış */
export const kullanilanArtis = (o: BesiOzet) => o.sonArtis ?? o.tahminiArtis;

export interface HedefDurum { ulasti: boolean; kalanGun?: number; tarih?: Date; tahminiKg: number }
/**
 * Hedefe kalan gün: son ölçümden bu yana aynı hızla büyüdüğü varsayılarak bugünkü tahmini ağırlık bulunur,
 * kalan kilo günlük artışa bölünür (yukarı yuvarlanır). Artış bilinmiyor veya sıfır/eksiyse gün yazılmaz.
 */
export function hedefDurumu(o: BesiOzet, hedef: number | null | undefined, T = today()): HedefDurum | null {
  if (!hedef || !o.son) return null;
  const ar = kullanilanArtis(o);
  const gecen = Math.max(0, diffDays(o.son.tarih, T));
  const tahminiKg = Math.round(ar && ar.gcaa > 0 ? o.son.kg + ar.gcaa * gecen : o.son.kg);
  if (o.son.kg >= hedef || (ar && ar.gcaa > 0 && tahminiKg >= hedef)) return { ulasti: true, tahminiKg };
  if (!ar || !(ar.gcaa > 0)) return { ulasti: false, tahminiKg };
  const kalanGun = Math.max(1, Math.ceil((hedef - tahminiKg) / ar.gcaa));
  return { ulasti: false, kalanGun, tarih: new Date(T.getFullYear(), T.getMonth(), T.getDate() + kalanGun), tahminiKg };
}

/** Toplu tartım formunda satırdaki canlı günlük artış (önceki ölçüme göre); aynı gün veya önceki yoksa boş */
export function canliArtis(kg: number, tarih: Date, onceki?: Tartim): number | null {
  if (!onceki || !Number.isFinite(kg) || kg <= 0) return null;
  const gun = diffDays(onceki.tarih, tarih);
  return gun >= 1 ? Math.round(((kg - onceki.kg) / gun) * 100) / 100 : null;
}

export type TartimGrubu = 'hepsi' | 'dana' | 'tosun' | 'gecikmis';
/** Toplu tartım için grup: dana, tosun veya 30 günden fazladır (ya da hiç) tartılmayanlar */
export function tartimGrubu(L: { a: Hayvan; o: BesiOzet }[], g: TartimGrubu, T = today()): string[] {
  return L.filter(({ a, o }) => g === 'hepsi' || (g === 'gecikmis' ? !o.son || (o.gecenGun ?? 0) > 30 : kategori(a, T) === (g === 'dana' ? 'Dana' : 'Tosun'))).map((x) => x.a.id);
}
