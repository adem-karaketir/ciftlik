import { addDays, isoD, today } from '../lib/format';
import { kategori, type YemGrubu } from './hayvan';
import { ggListesi, type GGKaynaklar } from './gelirGider';
import type { InekSut } from './inekSut';
import type { FiyatKaydi, FiyatKod, Hayvan } from './types';

/**
 * Hayvan başına maliyet ve kârlılık (Bölüm 11.5, 28; Sürüm 3.33). Finans kayıtlarını değiştirmez, mevcut kayıtlardan hesaplanır.
 *  - Süt geliri (paylaştırılmış): her teslimatın tutarı o gün sağmal olan ineklere bölünür; o gün hayvan bazlı ölçüm
 *    varsa ölçülen litre oranında, yoksa eşit. Sağmal olmak: son doğumdan sonra kuruya çıkarılmamış (olay kaydı yoksa
 *    hayvanın şimdiki süt durumu ve son doğum tarihi kullanılır).
 *  - Yem maliyeti (paylaştırılmış): hayvanın o gün bulunduğu grubun günlük rasyon maliyeti.
 *    Sürüm 4.49: hayvan bazlı yem açıksa ve hayvanın özel rasyonu varsa onun maliyeti.
 *    Sürüm 4.60: o gün geçerli olan rasyon (rasyon geçmişi) × o günkü yem fiyatı (o güne kadarki son alım, yoksa fiyat listesi,
 *    o da yoksa güncel fiyat). Rasyon geçmişi yoksa (deneme verisi, eski kayıt) güncel rasyon kullanılır.
 *  - Doğrudan: tohumlama ve tedavi masrafı, alış fiyatı, satış/kesim tutarı, hayvana bağlanan elle gelir/gider.
 */
export type KalemTur = 'dogrudan' | 'paylastirilmis';
export interface Kalem { ad: string; tutar: number; tur: KalemTur; not?: string }
export interface Karlilik { gelir: number; gider: number; net: number; kalemler: Kalem[]; sutL?: number; gun: number; /** Sürüm 4.90: yem maliyeti hesaplanabilen gün (rasyonu ve fiyatı olan) */ yemGun?: number }

export interface KarKaynak extends GGKaynaklar { inekSut: InekSut[]; rasyon: Record<string, Record<string, number>>;
  /** Sürüm 4.49: hayvana özel rasyonlar; yalnız hayvan bazlı yem açıkken (isletme.ayar.yemTakip = 'hayvan') kullanılır */
  hayvanRasyon?: Record<string, Record<string, number>>; isletme?: { ayar: { yemTakip: 'grup' | 'hayvan' } };
  /** Sürüm 4.60: tarihli rasyonlar (kapanmışlar dahil); yoksa güncel rasyon her güne uygulanır */
  rasyonGecmis?: RasyonDonem[];
  /** Sürüm 4.60: fiyat listesi (alımı olmayan torbalı yemin o günkü fiyatı için) */
  fiyatlar?: Partial<Record<FiyatKod, FiyatKaydi[]>> }

/** Bir rasyonun geçerli olduğu dönem: bas günü dahil, bit günü hariç (o gün yenisi başlar); bit yoksa sürüyor */
export interface RasyonDonem { hedef: 'grup' | 'hayvan'; /** grup adı veya hayvan id */ anahtar: string; bas: string; bit?: string; kalemler: Record<string, number> }

/** O gün geçerli rasyon (iso gün). Geçmiş yoksa (veya boşsa) güncel rasyon; geçmiş varsa o günü kapsayan dönem (yoksa rasyon yok) */
export function gununRasyonu(v: Pick<KarKaynak, 'rasyon' | 'hayvanRasyon' | 'rasyonGecmis'>, hedef: 'grup' | 'hayvan', anahtar: string, gun: string): Record<string, number> | undefined {
  if (!v.rasyonGecmis?.length) return hedef === 'grup' ? v.rasyon[anahtar] : v.hayvanRasyon?.[anahtar];
  return v.rasyonGecmis.find((r) => r.hedef === hedef && r.anahtar === anahtar && r.bas <= gun && (!r.bit || r.bit > gun))?.kalemler;
}

/**
 * Deneme modunda rasyon kaydı (veritabanındaki rasyon_kaydet ile aynı kural): bugün başlamış dönem silinir, süren dönem bugün kapanır,
 * kalem varsa yenisi bugün başlar.
 */
export function rasyonDonemiYaz(L: readonly RasyonDonem[], hedef: 'grup' | 'hayvan', anahtar: string, kalemler: Record<string, number>, bugun: string): RasyonDonem[] {
  const ayni = (r: RasyonDonem) => r.hedef === hedef && r.anahtar === anahtar && !r.bit;
  const out = L.filter((r) => !(ayni(r) && r.bas >= bugun)).map((r) => (ayni(r) ? { ...r, bit: bugun } : r));
  if (Object.values(kalemler).some((kg) => kg > 0)) out.push({ hedef, anahtar, bas: bugun, kalemler });
  return out;
}

/** Yemin o günkü kg fiyatı: o güne kadarki son alım, yoksa o güne kadarki fiyat listesi (torba fiyatı / torba kg), yoksa güncel fiyat */
export function yemFiyatCizelgesi(v: Pick<KarKaynak, 'yemler' | 'yemHareket' | 'fiyatlar'>): (feedId: string, gun: string) => number {
  // [gün, kg fiyatı, sıra]: sıra büyük olan aynı günün daha yeni kaydıdır
  const alim = new Map<string, [string, number, number][]>(), liste = new Map<string, [string, number, number][]>();
  // Yem hareketleri yeniden eskiye gelir (önce görülen daha yeni); fiyat listesi eskiden yeniye gelir.
  v.yemHareket.forEach((h, i) => {
    if (h.tur !== 'alim' || h.tersId || h.iptal || !h.kgFiyat || !(h.kgFiyat > 0)) return;
    const L = alim.get(h.feedId) ?? []; L.push([isoD(h.d), h.kgFiyat, -i]); alim.set(h.feedId, L);
  });
  for (const y of v.yemler) {
    const F = y.fiyatKod && y.torbaKg ? v.fiyatlar?.[y.fiyatKod] : undefined;
    // torba kg'ı 0 veya boş olan fiyat atlanır (sıfıra bölme olmasın)
    if (F?.length) liste.set(y.id, F.flatMap((f, i) => { const kg = f.kg || y.torbaKg || 0; return f.p > 0 && kg > 0 ? [[isoD(f.d), f.p / kg, i] as [string, number, number]] : []; }));
  }
  // aynı gün birden çok kayıtta en yenisi geçerli: önce güne, sonra sıraya göre dizilir, sonuncu alınır
  for (const m of [alim, liste]) for (const L of m.values()) L.sort((a, b) => a[0].localeCompare(b[0]) || a[2] - b[2]);
  const guncel = new Map(v.yemler.map((y) => [y.id, y.ortKgFiyat || 0]));
  const sonuncu = (L: [string, number, number][] | undefined, gun: string) => { let r: number | undefined; for (const [d, p] of L ?? []) { if (d > gun) break; r = p; } return r; };
  const onbellek = new Map<string, number>();
  return (feedId, gun) => {
    const k = feedId + '|' + gun;
    let r = onbellek.get(k);
    if (r == null) { r = sonuncu(alim.get(feedId), gun) ?? sonuncu(liste.get(feedId), gun) ?? guncel.get(feedId) ?? 0; onbellek.set(k, r); }
    return r;
  };
}

const yuv = (n: number) => Math.round(n * 100) / 100;

/** O gün işletmede mi: doğmuş (satın alındıysa alış günü gelmiş) ve çıkmamış */
export function isletmede(a: Hayvan, d: Date): boolean {
  const giris = a.giris === 'Satın alındı' && a.alisTarihi ? a.alisTarihi : a.dob;
  return giris <= d && !(a.cikis && a.cikis.tarih < d);
}

/** Olay geçmişine göre o gün sağmal mı */
export function gununSagmali(a: Hayvan, d: Date): boolean {
  if (a.cins !== 'D' || !isletmede(a, d)) return false;
  const o = (a.olaylar ?? []).filter((x) => (x.olay === 'dogum' || x.olay === 'kuruya_cikarma') && x.tarih <= d);
  if ((a.olaylar ?? []).some((x) => x.olay === 'dogum' || x.olay === 'kuruya_cikarma')) {
    const sonD = o.filter((x) => x.olay === 'dogum').sort((x, y) => y.tarih.getTime() - x.tarih.getTime())[0];
    if (!sonD) return false;
    return !o.some((x) => x.olay === 'kuruya_cikarma' && x.tarih >= sonD.tarih);
  }
  // Olay kaydı yok (örnek veya eski kayıt): şimdiki süt durumu, son doğumdan beri geçerli sayılır
  return a.lakt === 'Sağmal' && !!a.sonDogum && a.sonDogum <= d;
}

/** O günkü yem grubu (kategori ve süt durumu geçmişe göre) */
export function gununGrubu(a: Hayvan, d: Date): YemGrubu {
  const sonDogum = (a.olaylar ?? []).filter((x) => x.olay === 'dogum' && x.tarih <= d).sort((x, y) => y.tarih.getTime() - x.tarih.getTime())[0]?.tarih
    ?? (a.sonDogum && a.sonDogum <= d ? a.sonDogum : undefined);
  const k = kategori({ dob: a.dob, cins: a.cins, sonDogum }, d);
  if (k === 'İnek') return gununSagmali(a, d) ? 'Sağmal İnek' : 'Kuru İnek';
  return k;
}

/** Hayvanın işletmede bulunduğu günler (aralıkla kesişen) */
function bulundugu(a: Hayvan, bas: Date, bit: Date): [Date, Date] | null {
  const giris = a.giris === 'Satın alındı' && a.alisTarihi ? a.alisTarihi : a.dob;
  const cikis = a.cikis?.tarih;
  const b = giris > bas ? giris : bas;
  const s = cikis && cikis < bit ? cikis : bit;
  return b <= s ? [b, s] : null;
}

/** Uygulamada kaydın başladığı gün: ilk teslimat, süt ölçümü, cari ya da yem hareketi. Öncesi için gelir bilinmediğinden yem de sayılmaz. */
export function kayitBasi(v: Pick<KarKaynak, 'teslimatlar' | 'koop' | 'yemHareket' | 'inekSut'>): Date | undefined {
  const L = [...v.teslimatlar.map((t) => t.d), ...v.koop.map((k) => k.d), ...v.yemHareket.map((h) => h.d)];
  for (const s of v.inekSut) { const [y, m, d] = s.tarih.split('-').map(Number); L.push(new Date(y, m - 1, d)); }
  return L.length ? new Date(Math.min(...L.map((d) => d.getTime()))) : undefined;
}

/** Bütün hayvanların [bas, bit] aralığındaki kârlılığı (kayıt başlangıcından önceki günler sayılmaz) */
export function karlilikHesapla(v: KarKaynak, bas0: Date, bit0: Date, T = today()): Map<string, Karlilik> {
  const bit = bit0 > T ? T : bit0;
  const kb = kayitBasi(v);
  const bas = kb && kb > bas0 ? kb : bas0;
  // gün karşılaştırması (kayıt tarihinde saat olsa da bitiş günü dahil)
  const basG = isoD(bas), bitG = isoD(bit), bas0G = isoD(bas0);
  const H = v.hayvanlar;
  const sut = new Map<string, number>(), sutL = new Map<string, number>(), yem = new Map<string, number>(), gun_ = new Map<string, number>(), yemGun = new Map<string, number>();
  const ekle = (m: Map<string, number>, k: string, n: number) => m.set(k, (m.get(k) ?? 0) + n);
  const yemEkle = (id: string, tl: number) => { ekle(yem, id, tl); if (tl > 0) ekle(yemGun, id, 1); };

  // Süt geliri: teslimat günü sağmal olanlara. O gün ölçülen inekler ölçülen litre oranında; ölçülmeyen sağmal inekler
  // ölçülenlerin ortalaması kadar sayılır (kısmi ölçümde gelir yalnız ölçülenlere yığılmaz). O gün işletmede olmayan
  // (henüz alınmamış, satılmış) hayvana gelir yazılmaz.
  const olcum = new Map<string, Map<string, number>>();
  for (const s of v.inekSut) if (s.litre && s.litre > 0) { const m = olcum.get(s.tarih) ?? new Map(); m.set(s.hayvanId, (m.get(s.hayvanId) ?? 0) + s.litre); olcum.set(s.tarih, m); }
  const inekler = H.filter((a) => a.cins === 'D');
  const HId = new Map(H.map((a) => [a.id, a]));
  const pay = new Map<string, { agirlik: Map<string, number>; top: number }>();
  const gunPayi = (gun: string, d: Date) => {
    let p = pay.get(gun);
    if (p) return p;
    const agirlik = new Map<string, number>();
    const m = olcum.get(gun);
    if (m) for (const [id, l] of m) { const a = HId.get(id); if (a && isletmede(a, d)) agirlik.set(id, l); }
    const olculen = [...agirlik.values()];
    const ort = olculen.length ? olculen.reduce((x, y) => x + y, 0) / olculen.length : 1;
    for (const a of inekler) if (!agirlik.has(a.id) && gununSagmali(a, d)) agirlik.set(a.id, ort);
    if (m) for (const id of agirlik.keys()) if (m.has(id)) ekle(sutL, id, m.get(id)!); // ölçülen litre gün başına bir kez
    p = { agirlik, top: [...agirlik.values()].reduce((x, y) => x + y, 0) };
    pay.set(gun, p);
    return p;
  };
  for (const t of v.teslimatlar) {
    const gun = isoD(t.d);
    if (gun < basG || gun > bitG || !(t.tutar > 0)) continue;
    const p = gunPayi(gun, t.d);
    if (p.top > 0) for (const [id, w] of p.agirlik) ekle(sut, id, (t.tutar * w) / p.top);
  }

  // Yem maliyeti: o gün geçerli rasyon × o günkü yem fiyatı (Sürüm 4.60)
  const fiyat = yemFiyatCizelgesi(v);
  const maliyet = (r: Record<string, number> | undefined, gun: string) => Object.entries(r ?? {}).reduce((t, [id, kg]) => t + kg * fiyat(id, gun), 0);
  const GM = new Map<string, number>();
  const ozelAcik = v.isletme?.ayar.yemTakip === 'hayvan';
  const ozelVar = new Set<string>();
  for (const a of H) {
    const ar = bulundugu(a, bas, bit);
    if (!ar) continue;
    for (let d = ar[0]; d <= ar[1]; d = addDays(d, 1)) {
      const gun = isoD(d);
      const oz = ozelAcik ? gununRasyonu(v, 'hayvan', a.id, gun) : undefined;
      if (oz && Object.values(oz).some((kg) => kg > 0)) { ozelVar.add(a.id); yemEkle(a.id, maliyet(oz, gun)); ekle(gun_, a.id, 1); continue; }
      const g = gununGrubu(a, d);
      const k = g + '|' + gun;
      if (!GM.has(k)) GM.set(k, maliyet(gununRasyonu(v, 'grup', g, gun), gun));
      yemEkle(a.id, GM.get(k)!);
      ekle(gun_, a.id, 1);
    }
  }

  // Doğrudan kalemler (gelir-gider listesinden hayvana bağlı olanlar)
  // Doğrudan kalemlerin tarihi belli olduğu için kayıt başlangıcından önce de olsa seçilen aralıkta sayılır (ör. alış)
  const dogrudan = new Map<string, { ad: string; tutar: number }[]>();
  for (const s of ggListesi(v)) {
    const gun = isoD(s.d);
    if (!s.hayvanId || gun < bas0G || gun > bitG) continue;
    const L = dogrudan.get(s.hayvanId) ?? [];
    L.push({ ad: s.kategori + (s.otomatik ? '' : ' (elle)'), tutar: s.tur === 'gelir' ? s.tutar : -s.tutar });
    dogrudan.set(s.hayvanId, L);
  }

  const R = new Map<string, Karlilik>();
  for (const a of H) {
    const kalemler: Kalem[] = [];
    const sg = sut.get(a.id) ?? 0;
    if (sg > 0) kalemler.push({ ad: 'Süt geliri', tutar: yuv(sg), tur: 'paylastirilmis', not: sutL.get(a.id) ? 'ölçülen litre oranında' : 'o gün sağmal ineklere eşit (ölçüm varsa ortalama kadar)' });
    const grp = new Map<string, number>();
    for (const x of dogrudan.get(a.id) ?? []) grp.set(x.ad, (grp.get(x.ad) ?? 0) + x.tutar);
    for (const [ad, tutar] of grp) kalemler.push({ ad, tutar: yuv(tutar), tur: 'dogrudan' });
    const ym = yem.get(a.id) ?? 0;
    if (ym > 0) kalemler.push({ ad: 'Yem maliyeti', tutar: -yuv(ym), tur: 'paylastirilmis', not: (ozelVar.has(a.id) ? 'hayvana özel rasyon' : 'grup rasyonu') + (v.rasyonGecmis ? ' (o gün geçerli olan)' : '') + ' × o günkü yem fiyatı × gün (tahmini)' });
    const gelir = yuv(kalemler.filter((k) => k.tutar > 0).reduce((t, k) => t + k.tutar, 0));
    const gider = yuv(-kalemler.filter((k) => k.tutar < 0).reduce((t, k) => t + k.tutar, 0));
    R.set(a.id, { gelir, gider, net: yuv(gelir - gider), kalemler, sutL: sutL.get(a.id), gun: gun_.get(a.id) ?? 0, yemGun: yemGun.get(a.id) ?? 0 });
  }
  return R;
}

