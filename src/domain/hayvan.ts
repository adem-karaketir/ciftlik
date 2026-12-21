import { addDays, diffDays, today } from '../lib/format';
import type { Hayvan, Kategori } from './types';

/** Varsayılan süreler (Bölüm 15.1); Ayarlar > Üreme süreleri'nden değişebilir (Sürüm 3.31). */
export const UREME_VARSAYILAN = { tohumYasAy: 15, kontrolGun: 40, gebelik: 283, kuruOnce: 60, dinlenme: 60, dongu: 21, sutKesmeGun: 56, sorunluEsik: 3 };
export type UremeAyar = typeof UREME_VARSAYILAN;
/** İzin verilen aralıklar (yanlış girilen değer hesapları bozmasın) */
export const UREME_ARALIK: Record<keyof UremeAyar, [number, number]> = {
  tohumYasAy: [12, 24], dongu: [18, 24], kontrolGun: [28, 60], gebelik: [270, 295], kuruOnce: [45, 65], dinlenme: [40, 90], sutKesmeGun: [42, 90], sorunluEsik: [2, 5],
};
/** İşletmenin geçerli üreme süreleri. Tek nesnedir; uremeAyarUygula ile yerinde güncellenir, böylece varsayılan parametre olarak kullanan her hesap yeni değeri görür. */
export const UREME_AYAR: UremeAyar = { ...UREME_VARSAYILAN };
/** Kayıtlı ayarı (farm_settings.ureme) doğrular; eksik/hatalı alan varsayılana, aralık dışı değer sınıra çekilir */
export function uremeAyarNormal(ham: unknown): UremeAyar {
  const o = (ham && typeof ham === 'object' ? ham : {}) as Record<string, unknown>;
  const r = { ...UREME_VARSAYILAN };
  (Object.keys(UREME_VARSAYILAN) as (keyof UremeAyar)[]).forEach((k) => {
    const v = Number(o[k]);
    if (o[k] !== null && o[k] !== undefined && o[k] !== '' && Number.isFinite(v)) { const [a, b] = UREME_ARALIK[k]; r[k] = Math.min(b, Math.max(a, Math.round(v))); }
  });
  return r;
}
export function uremeAyarUygula(ham: unknown): UremeAyar { return Object.assign(UREME_AYAR, uremeAyarNormal(ham)); }

/** Küpe karşılaştırması: boşluk, tire, nokta ve büyük/küçük harf farkı yok sayılır ("TR34 0001" = "tr34-0001") */
export const kupeAnahtar = (s: string) => s.replace(/[ıiİ]/g, 'I').toUpperCase().replace(/[\s\-_./]/g, '');
/** İsim karşılaştırması: boşluklar, büyük/küçük harf ve Türkçe harf farkı (ı/i, ş/s, ğ/g, ü/u, ö/o, ç/c) yok sayılır: "Sarikiz" = "Sarıkız" */
export const isimAnahtar = (s: string) => s.trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr-TR')
  .replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/â/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u');

export const yasGun = (a: Hayvan, ref = today()) => diffDays(a.dob, ref);

/** Kategori elle seçilmez; yaş, cinsiyet ve doğum geçmişinden hesaplanır (Bölüm 7.2). */
export function kategori(a: Pick<Hayvan, 'dob' | 'cins' | 'sonDogum'> & { lakt?: Hayvan['lakt']; yavruVar?: boolean; sutKesildi?: Date }, ref = today()): Kategori {
  const g = diffDays(a.dob, ref), m = g / 30.44;
  // Sürüm 4.40: buzağı yalnız süt içtiği sürece buzağıdır; sütten kesme günü (Ayarlar › Üreme süreleri) geçince
  // ya da sütten kesme kaydı girilince Dana sayılır (önceden 6 ay buzağı kalıyordu)
  if (g < UREME_AYAR.sutKesmeGun && !(a.sutKesildi && a.sutKesildi <= ref)) return 'Buzağı';
  if (m < 12) return 'Dana';
  if (a.cins === 'E') return 'Tosun';
  // Sürüm 3.50: doğum kaydı olmasa da sağmal/kuru olarak girilmiş dişi inektir (önceden "Düve" sayılıyordu)
  // Sürüm 4.20: yavrusu kayıtlı (anne olarak bağlı) dişi de inektir; doğurmuş hayvan düve olamaz
  return a.sonDogum || a.yavruVar || a.lakt === 'Sağmal' || a.lakt === 'Kuru' ? 'İnek' : 'Düve';
}

/** Sürüm 4.48: sütü sağılan (ya da sağmal/kuru bilgisi girilmemiş) inek. Düve, dana, buzağı ve kuru inek sağılmaz. */
export const sagilir = (a: Hayvan, ref = today()) => kategori(a, ref) === 'İnek' && a.lakt !== 'Kuru';
/** Süt ilaç beklemesi yalnız sağılan inekte anlamlıdır (Sürüm 4.48: düvede "ilaçlı süt" uyarısı çıkmaz) */
export const beklemeAktif = (a: Hayvan, ref = today()) => !!a.bekleme && a.bekleme.sut >= ref && sagilir(a, ref);
export const etBeklemeAktif = (a: Hayvan, ref = today()) => !!a.bekleme?.et && a.bekleme.et >= ref;
/** Sürüm 4.13: bekleme süresinden bugünden sonra kalan gün (bitiş günü dahil; bitiş bugünse 0) – her ekranda aynı hesap ve yazı */
export const beklemeKalanGun = (bitis: Date, ref = today()) => Math.max(0, diffDays(ref, bitis));
export const beklemeKalanYazi = (bitis: Date, ref = today()) => { const n = beklemeKalanGun(bitis, ref); return n <= 0 ? 'bugün son gün' : `${n} gün daha`; };

export type UremeBilgi =
  | { durum: 'Gebe'; gun: number; kalan: number; dogum: Date; kuru: Date }
  | { durum: 'Tohumlandı'; gun: number; kontrol: number; tekrar: boolean }
  | { durum: 'Dinlenmede'; kalan: number }
  | { durum: 'Genç'; kalan: number }
  | { durum: 'Boş'; bos: number; /** doğum kaydı yok ama sağmal/kuru: boş gün bilinmez */ bosBilinmiyor?: boolean; pencereAcik: boolean; pencereKalan: number | null; sorunlu: boolean; n: number };

/** Üreme durumu (Bölüm 15.2). Yalnız düve ve inekte. */
export function uremeBilgi(a: Hayvan, ref = today(), S = UREME_AYAR): UremeBilgi | null {
  if (a.cins !== 'D') return null;
  const k = kategori(a, ref);
  if (k !== 'İnek' && k !== 'Düve') return null;
  const u = a.ureme ?? { d: 'genc' as const };
  if (u.d === 'gebe') {
    const g = diffDays(u.t, ref);
    return { durum: 'Gebe', gun: g, kalan: S.gebelik - g, dogum: addDays(u.t, S.gebelik), kuru: addDays(u.t, S.gebelik - S.kuruOnce) };
  }
  if (u.d === 'tohum') {
    const g = diffDays(u.t, ref);
    return { durum: 'Tohumlandı', gun: g, kontrol: S.kontrolGun - g, tekrar: g >= 18 && g <= 24 };
  }
  if (u.d === 'dinlen' && a.sonDogum) return { durum: 'Dinlenmede', kalan: S.dinlenme - diffDays(a.sonDogum, ref) };
  if (u.d === 'genc') {
    const kalan = Math.round(S.tohumYasAy * 30.44 - diffDays(a.dob, ref));
    if (kalan > 0) return { durum: 'Genç', kalan };
  }
  const bos = a.sonDogum ? diffDays(a.sonDogum, ref) : Math.max(0, Math.round(diffDays(a.dob, ref) - S.tohumYasAy * 30.44));
  let pencereAcik = false, pencereKalan: number | null = null;
  if (u.d === 'bos' && u.kizginlik) {
    const gecen = diffDays(u.kizginlik, ref), g = gecen % S.dongu;
    pencereAcik = gecen >= 18 && (g >= 18 || g <= 3);
    pencereKalan = g >= 18 ? 0 : S.dongu - g;
  }
  return { durum: 'Boş', bos, bosBilinmiyor: !a.sonDogum && !!a.lakt, pencereAcik, pencereKalan, sorunlu: u.d === 'bos' && !!u.sorunlu, n: 'n' in u ? u.n : 0 };
}

/** Süt/yem gruplaması (Bölüm 25.5) */
export type YemGrubu = 'Sağmal İnek' | 'Kuru İnek' | 'Düve' | 'Tosun' | 'Dana' | 'Buzağı';
export function yemGrubu(a: Hayvan, ref = today()): YemGrubu {
  const k = kategori(a, ref);
  if (k === 'İnek') return a.lakt === 'Sağmal' ? 'Sağmal İnek' : 'Kuru İnek';
  return k;
}

/** Sürüm 4.40: arama anahtarı – Türkçe harf (ı/i, ş/s, ğ/g, ü/u, ö/o, ç/c), büyük/küçük harf, boşluk, tire ve nokta farkı yok sayılır */
export const aramaAnahtar = (s: string) => isimAnahtar(s).replace(/[\s\-_./]/g, '');
/** "gozluklu" → "Gözlüklü", "tr340004" → "TR34 0004", "kara gul" → "Karagül" bulunur */
export const aramaEslesir = (q: string, ...alanlar: (string | undefined | null)[]) => {
  const k = aramaAnahtar(q);
  return !k || alanlar.some((m) => !!m && aramaAnahtar(m).includes(k));
};

/** Küpe yazısını büyük harfe çevirir (Türkçe ı/i/İ → I). Sürüm 4.47: components/form.tsx'ten buraya taşındı (veri katmanı bileşenlere bağımlı olmasın). */
export const kupeBuyuk = (s: string) => s.replace(/[ıi]/g, 'I').replace(/İ/g, 'I').toUpperCase();
