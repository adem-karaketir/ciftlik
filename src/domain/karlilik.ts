import { addDays, isoD, today } from '../lib/format';
import { kategori, type YemGrubu } from './hayvan';
import { ggListesi, type GGKaynaklar } from './gelirGider';
import type { InekSut } from './inekSut';
import type { Hayvan } from './types';

/**
 * Hayvan başına maliyet ve kârlılık (Bölüm 11.5, 28; Sürüm 3.33). Finans kayıtlarını değiştirmez, mevcut kayıtlardan hesaplanır.
 *  - Süt geliri (paylaştırılmış): her teslimatın tutarı o gün sağmal olan ineklere bölünür; o gün hayvan bazlı ölçüm
 *    varsa ölçülen litre oranında, yoksa eşit. Sağmal olmak: son doğumdan sonra kuruya çıkarılmamış (olay kaydı yoksa
 *    hayvanın şimdiki süt durumu ve son doğum tarihi kullanılır).
 *  - Yem maliyeti (paylaştırılmış): hayvanın o gün bulunduğu grubun günlük rasyon maliyeti (güncel rasyon × son alım fiyatı).
 *    Sürüm 4.49: hayvan bazlı yem açıksa ve hayvanın özel rasyonu varsa onun maliyeti (güncel özel rasyon × gün).
 *  - Doğrudan: tohumlama ve tedavi masrafı, alış fiyatı, satış/kesim tutarı, hayvana bağlanan elle gelir/gider.
 */
export type KalemTur = 'dogrudan' | 'paylastirilmis';
export interface Kalem { ad: string; tutar: number; tur: KalemTur; not?: string }
export interface Karlilik { gelir: number; gider: number; net: number; kalemler: Kalem[]; sutL?: number; gun: number }

export interface KarKaynak extends GGKaynaklar { inekSut: InekSut[]; rasyon: Record<string, Record<string, number>>;
  /** Sürüm 4.49: hayvana özel rasyonlar; yalnız hayvan bazlı yem açıkken (isletme.ayar.yemTakip = 'hayvan') kullanılır */
  hayvanRasyon?: Record<string, Record<string, number>>; isletme?: { ayar: { yemTakip: 'grup' | 'hayvan' } } }

const yuv = (n: number) => Math.round(n * 100) / 100;

/** Olay geçmişine göre o gün sağmal mı */
export function gununSagmali(a: Hayvan, d: Date): boolean {
  if (a.cins !== 'D' || a.dob > d) return false;
  if (a.cikis && a.cikis.tarih < d) return false;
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
  const H = v.hayvanlar;
  const sut = new Map<string, number>(), sutL = new Map<string, number>(), yem = new Map<string, number>(), gun = new Map<string, number>();
  const ekle = (m: Map<string, number>, k: string, n: number) => m.set(k, (m.get(k) ?? 0) + n);

  // Süt geliri: teslimat günü sağmal olanlara
  const olcum = new Map<string, Map<string, number>>();
  for (const s of v.inekSut) if (s.litre && s.litre > 0) { const m = olcum.get(s.tarih) ?? new Map(); m.set(s.hayvanId, (m.get(s.hayvanId) ?? 0) + s.litre); olcum.set(s.tarih, m); }
  const inekler = H.filter((a) => a.cins === 'D');
  for (const t of v.teslimatlar) {
    if (t.d < bas || t.d > bit || !(t.tutar > 0)) continue;
    const m = olcum.get(isoD(t.d));
    const top = m ? [...m.values()].reduce((x, y) => x + y, 0) : 0;
    if (m && top > 0) { for (const [id, l] of m) { ekle(sut, id, (t.tutar * l) / top); ekle(sutL, id, l); } continue; }
    const S = inekler.filter((a) => gununSagmali(a, t.d));
    for (const a of S) ekle(sut, a.id, t.tutar / S.length);
  }

  // Yem maliyeti: grubun günlük rasyon maliyeti
  const fiyat = new Map(v.yemler.map((y) => [y.id, y.ortKgFiyat || 0]));
  const grupMaliyet = (g: string) => Object.entries(v.rasyon[g] ?? {}).reduce((t, [id, kg]) => t + kg * (fiyat.get(id) ?? 0), 0);
  const GM = new Map<string, number>();
  const hr = v.isletme?.ayar.yemTakip === 'hayvan' ? v.hayvanRasyon : undefined;
  const ozelVar = new Set<string>();
  for (const a of H) {
    const ar = bulundugu(a, bas, bit);
    if (!ar) continue;
    const oz = hr?.[a.id];
    const ozM = oz && Object.values(oz).some((kg) => kg > 0) ? Object.entries(oz).reduce((t, [id, kg]) => t + kg * (fiyat.get(id) ?? 0), 0) : undefined;
    if (ozM != null) {
      ozelVar.add(a.id);
      for (let d = ar[0]; d <= ar[1]; d = addDays(d, 1)) { ekle(yem, a.id, ozM); ekle(gun, a.id, 1); }
      continue;
    }
    for (let d = ar[0]; d <= ar[1]; d = addDays(d, 1)) {
      const g = gununGrubu(a, d);
      if (!GM.has(g)) GM.set(g, grupMaliyet(g));
      ekle(yem, a.id, GM.get(g)!);
      ekle(gun, a.id, 1);
    }
  }

  // Doğrudan kalemler (gelir-gider listesinden hayvana bağlı olanlar)
  const dogrudan = new Map<string, { ad: string; tutar: number }[]>();
  for (const s of ggListesi(v)) {
    if (!s.hayvanId || s.d < bas || s.d > bit) continue;
    const L = dogrudan.get(s.hayvanId) ?? [];
    L.push({ ad: s.kategori + (s.otomatik ? '' : ' (elle)'), tutar: s.tur === 'gelir' ? s.tutar : -s.tutar });
    dogrudan.set(s.hayvanId, L);
  }

  const R = new Map<string, Karlilik>();
  for (const a of H) {
    const kalemler: Kalem[] = [];
    const sg = sut.get(a.id) ?? 0;
    if (sg > 0) kalemler.push({ ad: 'Süt geliri', tutar: yuv(sg), tur: 'paylastirilmis', not: sutL.get(a.id) ? 'ölçülen litre oranında' : 'o gün sağmal ineklere eşit' });
    const grp = new Map<string, number>();
    for (const x of dogrudan.get(a.id) ?? []) grp.set(x.ad, (grp.get(x.ad) ?? 0) + x.tutar);
    for (const [ad, tutar] of grp) kalemler.push({ ad, tutar: yuv(tutar), tur: 'dogrudan' });
    const ym = yem.get(a.id) ?? 0;
    if (ym > 0) kalemler.push({ ad: 'Yem maliyeti', tutar: -yuv(ym), tur: 'paylastirilmis', not: ozelVar.has(a.id) ? 'hayvana özel rasyon × gün (tahmini)' : 'grup rasyonu × gün (tahmini)' });
    const gelir = yuv(kalemler.filter((k) => k.tutar > 0).reduce((t, k) => t + k.tutar, 0));
    const gider = yuv(-kalemler.filter((k) => k.tutar < 0).reduce((t, k) => t + k.tutar, 0));
    R.set(a.id, { gelir, gider, net: yuv(gelir - gider), kalemler, sutL: sutL.get(a.id), gun: gun.get(a.id) ?? 0 });
  }
  return R;
}

