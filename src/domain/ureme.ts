import { addDays, diffDays, today, ymd } from '../lib/format';
import { UREME_AYAR, kategori, uremeBilgi, type UremeBilgi } from './hayvan';
import type { Hayvan, UremeKaydi, UremeOlay } from './types';

/**
 * Üreme durumu kayıtlardan türetilir, elle tutulmaz (Bölüm 15.2).
 * Son doğumdan (yoksa başlangıçtan) sonraki olaylara bakılır:
 *  - son tohumlamadan sonra "gebe" sonuçlu kontrol varsa → Gebe
 *  - son olay tohumlamaysa (ardından kızgınlık/olumsuz kontrol yoksa) → Tohumlandı
 *  - doğumdan sonra dinlenme süresi dolmadıysa → Dinlenmede
 *  - hiç doğum yapmamış ve tohumlama yaşına gelmemişse → Genç
 *  - aksi hâlde → Boş (son kızgınlık tarihi ve bu dönemdeki tohumlama sayısıyla); ayardaki sayıda (varsayılan 3) tutmayan tohumlama → sorunlu
 */
/** Tohumlamadan sonra görülen kızgınlık ancak birkaç gün sonra ise "tutmadı" sayılır; aynı gün (veya ertesi gün)
 * girilen kızgınlık, tohumlamanın yapıldığı kızgınlığın kendisidir (Sürüm 3.51). */
const KIZGINLIK_AYNI_DONEM = 4;
const donusKizginligi = (o: UremeOlay, t: UremeOlay) => o.olay === 'kizginlik' && diffDays(t.tarih, o.tarih) > KIZGINLIK_AYNI_DONEM;

export function uremeTuret(olaylar: UremeOlay[], dob: Date, ref: Date, S = UREME_AYAR): { kayit: UremeKaydi; sonDogum?: Date; sutKesildi?: Date } {
  const sirali = [...olaylar].sort((a, b) => a.tarih.getTime() - b.tarih.getTime());
  const dogumlar = sirali.filter((o) => o.olay === 'dogum' || o.olay === 'yavru_atma');
  const sonDogumOlayi = dogumlar.length ? dogumlar[dogumlar.length - 1] : undefined;
  const sonDogum = [...sirali].reverse().find((o) => o.olay === 'dogum')?.tarih;
  const sutKesildi = [...sirali].reverse().find((o) => o.olay === 'sutten_kesme')?.tarih;
  const donem = sonDogumOlayi ? sirali.filter((o) => o.tarih > sonDogumOlayi.tarih) : sirali;
  const tohumlar = donem.filter((o) => o.olay === 'tohumlama');
  const sonTohum = tohumlar[tohumlar.length - 1];
  const n = tohumlar.length;
  if (sonTohum) {
    const sonra = donem.filter((o) => o.tarih >= sonTohum.tarih && o !== sonTohum);
    const gebe = sonra.find((o) => o.olay === 'gebelik_kontrol' && o.sonuc === 'gebe');
    const olumsuz = sonra.find((o) => (o.olay === 'gebelik_kontrol' && o.sonuc === 'gebe_degil') || donusKizginligi(o, sonTohum));
    if (gebe && !olumsuz) return { kayit: { d: 'gebe', t: sonTohum.tarih, n, baba: sonTohum.boga ?? undefined }, sonDogum, sutKesildi };
    if (!olumsuz && sonTohum.sonuc !== 'tutmadi') return { kayit: { d: 'tohum', t: sonTohum.tarih, n, baba: sonTohum.boga ?? undefined }, sonDogum, sutKesildi };
  }
  if (sonDogumOlayi && diffDays(sonDogumOlayi.tarih, ref) < S.dinlenme) return { kayit: { d: 'dinlen' }, sonDogum, sutKesildi };
  if (!sonDogum && diffDays(dob, ref) < S.tohumYasAy * 30.44 && !n) return { kayit: { d: 'genc' }, sonDogum, sutKesildi };
  const kizginliklar = donem.filter((o) => o.olay === 'kizginlik');
  const tutmayan = tohumlar.filter((t) => t.sonuc === 'tutmadi' || donem.some((o) => donusKizginligi(o, t) || (o.tarih > t.tarih && o.olay === 'gebelik_kontrol' && o.sonuc === 'gebe_degil'))).length;
  const muayene = donem.some((o) => o.olay === 'veteriner_muayene' && (!sonTohum || o.tarih > sonTohum.tarih));
  return { kayit: { d: 'bos', kizginlik: kizginliklar[kizginliklar.length - 1]?.tarih, n, sorunlu: tutmayan >= S.sorunluEsik && !muayene }, sonDogum, sutKesildi };
}

/**
 * Örnek hayvanlarda üreme durumu özet olarak tutulur (olay geçmişi yok). Örnek bir hayvana yeni olay girildiğinde
 * durum olaylardan yeniden türetileceği için özet önce eşdeğer olaylara çevrilir (son doğum, tohumlamalar, kontrol, kızgınlık).
 */
export function ozettenOlaylar(a: Pick<Hayvan, 'ureme' | 'sonDogum' | 'sutKesildi'>, T = today(), S = UREME_AYAR): UremeOlay[] {
  const L: UremeOlay[] = [];
  const o = (olay: UremeOlay['olay'], tarih: Date, ek: Partial<UremeOlay> = {}) => L.push({ id: 'oz' + L.length, olay, tarih, ...ek });
  if (a.sonDogum) o('dogum', a.sonDogum);
  if (a.sutKesildi) o('sutten_kesme', a.sutKesildi);
  const u = a.ureme;
  if (u && (u.d === 'gebe' || u.d === 'tohum')) {
    for (let i = u.n - 1; i >= 1; i--) o('tohumlama', addDays(u.t, -S.dongu * i), { sonuc: 'tutmadi' });
    o('tohumlama', u.t, { boga: u.baba ?? null });
    if (u.d === 'gebe') o('gebelik_kontrol', addDays(u.t, Math.max(1, Math.min(S.kontrolGun, diffDays(u.t, T)))), { sonuc: 'gebe' });
  } else if (u && u.d === 'bos') {
    const son = u.kizginlik ?? T;
    for (let i = u.n; i >= 1; i--) o('tohumlama', addDays(son, -S.dongu * i), { sonuc: 'tutmadi' });
    if (u.kizginlik) o('kizginlik', u.kizginlik);
  }
  return L;
}

/** Gebelik seviye çubuğu (Bölüm 15.6): dolan/kalan ay-gün, kilometre taşları, renk */
export function gebelikIlerleme(tohum: Date, T = today(), S = UREME_AYAR) {
  const gun = diffDays(tohum, T), dogum = addDays(tohum, S.gebelik), kalanGun = diffDays(T, dogum);
  const dolan = ymd(tohum, T), kalan = kalanGun >= 0 ? ymd(T, dogum) : { m: 0, d: 0 };
  const ton: 'ok' | 'warn' | 'danger' = kalanGun < 0 ? 'danger' : kalanGun < 14 ? 'warn' : 'ok';
  const taslar = [
    { gun: S.kontrolGun, ad: 'Gebelik kontrolü' },
    { gun: S.gebelik - S.kuruOnce, ad: 'Kuruya çıkarma' },
    { gun: S.gebelik - 14, ad: 'Doğuma hazırlık' },
    { gun: S.gebelik, ad: 'Tahmini doğum' },
  ];
  return { gun, toplam: S.gebelik, oran: Math.max(0, Math.min(1, gun / S.gebelik)), dolan, kalan, kalanGun, dogum, kuru: addDays(tohum, S.gebelik - S.kuruOnce), ton, taslar };
}

/** "8 ay 5 gün" */
export const ayGun = (x: { m: number; d: number }) => [x.m ? `${x.m} ay` : '', x.d || !x.m ? `${x.d} gün` : ''].filter(Boolean).join(' ');

export type UremeSatir = { a: Hayvan; u: UremeBilgi };
/** Üreme ekranının listeleri (Bölüm 15.3–15.9) */
export function uremeListeleri(hayvanlar: Hayvan[], T = today(), S = UREME_AYAR) {
  const L: UremeSatir[] = [];
  for (const a of hayvanlar) {
    if (a.yasam !== 'Aktif') continue;
    const u = uremeBilgi(a, T, S);
    if (u) L.push({ a, u });
  }
  const tur = <D extends UremeBilgi['durum']>(d: D) => L.filter((x): x is { a: Hayvan; u: Extract<UremeBilgi, { durum: D }> } => x.u.durum === d);
  const gebe = tur('Gebe').sort((p, q) => p.u.kalan - q.u.kalan);
  const tohum = tur('Tohumlandı').sort((p, q) => p.u.kontrol - q.u.kontrol);
  const bos = tur('Boş').sort((p, q) => Number(q.u.pencereAcik) - Number(p.u.pencereAcik) || q.u.bos - p.u.bos);
  const dinlen = tur('Dinlenmede').sort((p, q) => p.u.kalan - q.u.kalan);
  const genc = tur('Genç').sort((p, q) => p.u.kalan - q.u.kalan);
  /** Bugün kızgınlık açısından izlenecekler: penceresi açık boşlar ve tohumlamanın 18–24. günündekiler */
  const izlenecek = [...bos.filter((x) => x.u.pencereAcik && !x.u.sorunlu), ...tohum.filter((x) => x.u.tekrar)];
  /** Gebelik kontrolü zamanı gelmiş (3 gün kala veya geçmiş) */
  const kontrol = tohum.filter((x) => x.u.kontrol <= 3);
  const sorunlu = bos.filter((x) => x.u.sorunlu);
  const buzagilar = hayvanlar.filter((a) => a.yasam === 'Aktif' && (kategori(a, T) === 'Buzağı' || (kategori(a, T) === 'Dana' && !a.sutKesildi)))
    .sort((p, q) => q.dob.getTime() - p.dob.getTime());
  return { gebe, tohum, bos, dinlen, genc, izlenecek, kontrol, sorunlu, buzagilar, tumu: L };
}

/** Buzağı sütten kesme süreci (Bölüm 15.9): en erken 42, azaltmaya başla hedeften 10 gün önce, hedef (ayardan; varsayılan 56), geç hedeften 14 gün sonra */
export const SUTTEN = {
  enErken: 42,
  get hedef() { return UREME_AYAR.sutKesmeGun; },
  get azalt() { return Math.max(42, UREME_AYAR.sutKesmeGun - 10); },
  get gec() { return UREME_AYAR.sutKesmeGun + 14; },
};
export function buzagiDurumu(a: Pick<Hayvan, 'dob' | 'sutKesildi' | 'kupeGecici'>, T = today()) {
  const gun = diffDays(a.dob, T);
  const durum = a.sutKesildi ? 'kesildi' : gun >= SUTTEN.gec ? 'gec' : gun >= SUTTEN.hedef ? 'zamani' : gun >= SUTTEN.azalt ? 'azalt' : 'emziriliyor';
  return { gun, durum: durum as 'kesildi' | 'gec' | 'zamani' | 'azalt' | 'emziriliyor', hedefKalan: SUTTEN.hedef - gun, kupeEksik: !!a.kupeGecici };
}
