/**
 * Raporlar (Bölüm 17; Sürüm 3.27). Hepsi seçilen tarih aralığında (iki uç dahil) mevcut kayıtlardan hesaplanır;
 * kaydı olmayan gün/ay sıfır sayılmaz, "kayıt yok" olarak bırakılır.
 */
import { addDays, isoD, r2, today } from '../lib/format';
import { asiDurumu, uygunMu, type Asi, type AsiTuru } from './asi';
import { kategori, uremeBilgi } from './hayvan';
import type { Hayvan, Kategori, KoopHareket, KoopTur, SutGun, Teslimat, Yem, YemHareket } from './types';

export interface Aralik { bas: Date; bit: Date }
const icinde = (d: Date, A: Aralik) => d >= A.bas && d <= A.bit;
const r1 = (n: number) => Math.round(n * 10) / 10;
const ayAnahtar = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

/** Hazır aralıklar */
export function hazirAralik(tur: 'bu_ay' | 'gecen_ay' | 'son_3_ay' | 'bu_yil' | 'son_12_ay', T = today()): Aralik {
  const y = T.getFullYear(), m = T.getMonth();
  if (tur === 'bu_ay') return { bas: new Date(y, m, 1), bit: T };
  if (tur === 'gecen_ay') return { bas: new Date(y, m - 1, 1), bit: new Date(y, m, 0) };
  if (tur === 'son_3_ay') return { bas: new Date(y, m - 2, 1), bit: T };
  if (tur === 'bu_yil') return { bas: new Date(y, 0, 1), bit: T };
  return { bas: new Date(y, m - 11, 1), bit: T };
}

/* ---------- Süt ---------- */
export interface SutSatir { anahtar: string; bas: Date; gun: number; toplam: number; satilan: number; buzagi: number; harici: number; dokulen: number; ilacli: number; teslimKg: number; kabulKg: number; tutar: number }
export function sutRaporu(sut: Record<string, SutGun | null>, teslimatlar: Teslimat[], A: Aralik) {
  const ayBazli = (A.bit.getTime() - A.bas.getTime()) / 86400000 > 62;
  const M = new Map<string, SutSatir>();
  const satir = (d: Date) => {
    const k = ayBazli ? ayAnahtar(d) : isoD(d);
    let s = M.get(k);
    if (!s) { s = { anahtar: k, bas: ayBazli ? new Date(d.getFullYear(), d.getMonth(), 1) : d, gun: 0, toplam: 0, satilan: 0, buzagi: 0, harici: 0, dokulen: 0, ilacli: 0, teslimKg: 0, kabulKg: 0, tutar: 0 }; M.set(k, s); }
    return s;
  };
  for (let d = new Date(A.bas); d <= A.bit; d = addDays(d, 1)) {
    const g = sut[isoD(d)];
    if (!g) { if (!ayBazli) satir(d); continue; }
    const s = satir(d);
    s.gun++; s.toplam += g.total; s.satilan += g.sold; s.buzagi += g.calf; s.harici += g.ext; s.dokulen += g.dokulen ?? 0; s.ilacli += g.ilacli ?? 0;
  }
  for (const t of teslimatlar) if (icinde(t.d, A)) { const s = satir(t.d); s.teslimKg += t.teslimKg; s.kabulKg += t.kabulKg; s.tutar += t.tutar; }
  const satirlar = [...M.values()].sort((a, b) => a.anahtar.localeCompare(b.anahtar)).map((s) => ({ ...s, toplam: r1(s.toplam), satilan: r1(s.satilan), buzagi: r1(s.buzagi), harici: r1(s.harici), dokulen: r1(s.dokulen), ilacli: r1(s.ilacli) }));
  const top = (f: keyof SutSatir) => r1(satirlar.reduce((a, s) => a + (s[f] as number), 0));
  const gun = top('gun');
  return { ayBazli, satirlar, toplam: { gun, toplam: top('toplam'), satilan: top('satilan'), buzagi: top('buzagi'), harici: top('harici'), dokulen: top('dokulen'), ilacli: top('ilacli'), teslimKg: top('teslimKg'), kabulKg: top('kabulKg'), tutar: Math.round(top('tutar') * 100) / 100, gunlukOrt: gun ? r1(top('toplam') / gun) : null } };
}

/* ---------- Hayvan envanteri ---------- */
export function envanterRaporu(hayvanlar: Hayvan[], A: Aralik, T = today()) {
  const aktif = hayvanlar.filter((a) => a.yasam === 'Aktif');
  const KAT: Kategori[] = ['İnek', 'Düve', 'Tosun', 'Dana', 'Buzağı'];
  const kategoriler = KAT.map((k) => ({ k, dis: aktif.filter((a) => kategori(a, T) === k && a.cins === 'D').length, erk: aktif.filter((a) => kategori(a, T) === k && a.cins === 'E').length }));
  const cikislar = hayvanlar.filter((a) => a.yasam !== 'Aktif' && a.cikis && icinde(a.cikis.tarih, A)).sort((a, b) => a.cikis!.tarih.getTime() - b.cikis!.tarih.getTime());
  const dogumlar = hayvanlar.filter((a) => a.giris === 'İşletmede doğdu' && icinde(a.dob, A));
  const say = (y: Hayvan['yasam']) => cikislar.filter((a) => a.yasam === y).length;
  return { aktif: aktif.length, kategoriler, cikislar, dogumlar, satildi: say('Satıldı'), kesildi: say('Kesildi'), oldu: say('Öldü'),
    sagmal: aktif.filter((a) => a.lakt === 'Sağmal' && kategori(a, T) === 'İnek').length, kuru: aktif.filter((a) => a.lakt === 'Kuru' && kategori(a, T) === 'İnek').length };
}

/* ---------- Üreme ---------- */
export function uremeRaporu(hayvanlar: Hayvan[], A: Aralik, T = today()) {
  let kizginlik = 0, tohumlama = 0, gebe = 0, gebeDegil = 0, dogum = 0, yavruAtma = 0;
  const tohumlanan = new Set<string>();
  for (const a of hayvanlar) for (const o of a.olaylar ?? []) {
    if (!icinde(o.tarih, A)) continue;
    if (o.olay === 'kizginlik') kizginlik++;
    else if (o.olay === 'tohumlama') { tohumlama++; tohumlanan.add(a.id); }
    else if (o.olay === 'gebelik_kontrol') { if (o.sonuc === 'gebe') gebe++; else if (o.sonuc === 'gebe_degil') gebeDegil++; }
    else if (o.olay === 'dogum') dogum++;
    else if (o.olay === 'yavru_atma') yavruAtma++;
  }
  const aktif = hayvanlar.filter((a) => a.yasam === 'Aktif');
  const durumlar = aktif.map((a) => ({ a, u: uremeBilgi(a, T) })).filter((x) => x.u);
  const gebeler = durumlar.filter((x) => x.u!.durum === 'Gebe');
  // Gebe kalana kadar tohumlama: şu an gebe olanların bu dönemdeki tohumlama sayısı
  const nler = gebeler.map((x) => (x.a.ureme && 'n' in x.a.ureme ? x.a.ureme.n : 0)).filter((n) => n > 0);
  const boslar = durumlar.filter((x) => x.u!.durum === 'Boş');
  const yaklasan = gebeler.filter((x) => x.u!.durum === 'Gebe' && x.u!.kalan <= 30).map((x) => ({ a: x.a, u: x.u as Extract<ReturnType<typeof uremeBilgi>, { durum: 'Gebe' }> })).sort((p, q) => p.u.kalan - q.u.kalan);
  return {
    kizginlik, tohumlama, tohumlananHayvan: tohumlanan.size, gebe, gebeDegil, gebelikOrani: gebe + gebeDegil ? Math.round((gebe / (gebe + gebeDegil)) * 100) : null, dogum, yavruAtma,
    gebeSayisi: gebeler.length, bosSayisi: boslar.length, ortTohumlama: nler.length ? r1(nler.reduce((a, n) => a + n, 0) / nler.length) : null,
    ortBosGun: (() => { const B = boslar.filter((x) => x.u!.durum === 'Boş' && !x.u!.bosBilinmiyor); return B.length ? Math.round(B.reduce((a, x) => a + (x.u!.durum === 'Boş' ? x.u!.bos : 0), 0) / B.length) : null; })(),
    sorunlu: boslar.filter((x) => x.u!.durum === 'Boş' && x.u!.sorunlu).map((x) => x.a), yaklasan,
    gecmisVar: hayvanlar.some((a) => a.olaylar?.length),
  };
}

/* ---------- Sağlık ---------- */
export function saglikRaporu(hayvanlar: Hayvan[], turler: AsiTuru[], asilar: Asi[], A: Aralik, T = today()) {
  const M = new Map<string, number>();
  asilar.filter((x) => icinde(x.tarih, A)).forEach((x) => M.set(x.ad, (M.get(x.ad) ?? 0) + 1));
  const asiSayilari = [...M.entries()].map(([ad, n]) => ({ ad, n })).sort((a, b) => b.n - a.n);
  const eksik = turler.filter((t) => t.aktif).map((t) => {
    const L = hayvanlar.filter((a) => uygunMu(t, a, T)).map((a) => ({ a, d: asiDurumu(asilar, a, t, T) }));
    return { t, uygun: L.length, gecikti: L.filter((x) => x.d.durum === 'gecikti').map((x) => x.a), yok: L.filter((x) => x.d.durum === 'yok').map((x) => x.a) };
  });
  const tedaviler = hayvanlar.flatMap((a) => (a.tedaviler ?? []).filter((t) => icinde(t.baslangic, A)).map((t) => ({ a, t }))).sort((p, q) => q.t.baslangic.getTime() - p.t.baslangic.getTime());
  return { asiToplam: asiSayilari.reduce((a, x) => a + x.n, 0), asiSayilari, eksik, tedaviler };
}

/* ---------- Kooperatif cari ---------- */
export function cariRaporu(koop: KoopHareket[], A: Aralik) {
  const once = koop.filter((h) => h.d < A.bas).reduce((a, h) => a + h.tutar, 0);
  const L = koop.filter((h) => icinde(h.d, A)).sort((a, b) => a.d.getTime() - b.d.getTime());
  const turlar: Partial<Record<KoopTur, number>> = {};
  L.forEach((h) => { turlar[h.tur] = (turlar[h.tur] ?? 0) + h.tutar; });
  const artis = L.filter((h) => h.tutar > 0).reduce((a, h) => a + h.tutar, 0), azalis = L.filter((h) => h.tutar < 0).reduce((a, h) => a + h.tutar, 0);
  return { devreden: r2(once), hareketler: L, turlar, alacak: r2(artis), borc: r2(azalis), kapanis: r2(once + artis + azalis) };
}

/* ---------- Yem ---------- */
export function yemRaporu(hareket: YemHareket[], yemler: Yem[], A: Aralik) {
  const L = hareket.filter((h) => icinde(h.d, A));
  return yemler.map((y) => {
    const H = L.filter((h) => h.feedId === y.id);
    const top = (t: YemHareket['tur']) => r1(H.filter((h) => h.tur === t).reduce((a, h) => a + Math.abs(h.kg), 0));
    return { y, alim: top('alim'), tuketim: top('tuketim'), fire: top('fire'), iade: top('iade'), stok: r1(y.kg) };
  }).filter((x) => x.alim || x.tuketim || x.fire || x.iade || x.stok);
}

// ---------------- Hayvan başı süt raporu (Sürüm 3.77; Bölüm 25.2) ----------------
export interface InekRaporSatir { hayvanId: string; gun: number; toplam: number; ort: number; enYuksek: number; ilacli: number; oncekiOrt: number | null; degisim: number | null }
/**
 * Seçilen aralıkta her ineğin ölçülen sütü (sabah + akşam + tek sağım). Kaydı olmayan gün ortalamaya katılmaz.
 * Karşılaştırma: aynı uzunluktaki bir önceki dönemin günlük ortalamasına göre % değişim.
 */
export function inekSutRaporu(K: { hayvanId: string; tarih: string; litre: number | null; ilacli: boolean }[], A: Aralik): { satirlar: InekRaporSatir[]; toplam: number; inek: number } {
  const bas = isoD(A.bas), bit = isoD(A.bit);
  const uzun = Math.round((A.bit.getTime() - A.bas.getTime()) / 86400000) + 1;
  const obas = isoD(new Date(A.bas.getFullYear(), A.bas.getMonth(), A.bas.getDate() - uzun)), obit = isoD(new Date(A.bas.getFullYear(), A.bas.getMonth(), A.bas.getDate() - 1));
  type G = Map<string, { l: number; ilacli: number }>;
  const bu = new Map<string, G>(), once = new Map<string, G>();
  for (const k of K) {
    if (k.litre == null || !(k.litre > 0)) continue;
    const hedef = k.tarih >= bas && k.tarih <= bit ? bu : k.tarih >= obas && k.tarih <= obit ? once : null;
    if (!hedef) continue;
    const g = hedef.get(k.hayvanId) ?? new Map(); hedef.set(k.hayvanId, g);
    const x = g.get(k.tarih) ?? { l: 0, ilacli: 0 }; x.l += k.litre; if (k.ilacli) x.ilacli += k.litre; g.set(k.tarih, x);
  }
  const r1 = (n: number) => Math.round(n * 10) / 10;
  const satirlar = [...bu].map(([hayvanId, g]) => {
    const gunler = [...g.values()];
    const toplam = r1(gunler.reduce((t, x) => t + x.l, 0));
    const ort = r1(toplam / gunler.length);
    const o = once.get(hayvanId);
    const oncekiOrt = o && o.size ? r1([...o.values()].reduce((t, x) => t + x.l, 0) / o.size) : null;
    return { hayvanId, gun: gunler.length, toplam, ort, enYuksek: r1(Math.max(...gunler.map((x) => x.l))), ilacli: r1(gunler.reduce((t, x) => t + x.ilacli, 0)),
      oncekiOrt, degisim: oncekiOrt ? r1(((ort - oncekiOrt) / oncekiOrt) * 100) : null };
  }).sort((a, b) => b.toplam - a.toplam);
  return { satirlar, toplam: r1(satirlar.reduce((t, s) => t + s.toplam, 0)), inek: satirlar.length };
}

// ---------------- İnek başı süt geliri ve laktasyon günü (Sürüm 4.35) ----------------
export interface InekGelir { olculenDeger: number; gunlukGelir: number | null }
/**
 * Her ineğin seçilen aralıkta ölçülen sütünün tahmini değeri: tanka giden (ilaçsız) litre × o günkü süt fiyatı (₺/L; Sürüm 4.46'dan beri kgL = 1).
 * Haftada bir ölçen işletme için anlamlı olan "günlük gelir"dir: ölçülen günlerin değeri ÷ ölçülen gün.
 * Fiyatı bilinmeyen gün değere katılmaz (tahmin yazılmaz). Hiç fiyat yoksa günlük gelir boş kalır.
 */
export function inekSutGeliri(K: { hayvanId: string; tarih: string; litre: number | null; ilacli: boolean }[], A: Aralik,
  fiyatAl: (d: Date) => number | null, kgL: number): Map<string, InekGelir> {
  const bas = isoD(A.bas), bit = isoD(A.bit);
  const fiyatGun = new Map<string, number | null>();
  const g = new Map<string, { deger: number; gunler: Set<string> }>();
  for (const k of K) {
    if (k.litre == null || !(k.litre > 0) || k.tarih < bas || k.tarih > bit) continue;
    if (!fiyatGun.has(k.tarih)) { const [y, m, d] = k.tarih.split('-').map(Number); fiyatGun.set(k.tarih, fiyatAl(new Date(y, m - 1, d))); }
    const f = fiyatGun.get(k.tarih);
    if (f == null) continue;
    const x = g.get(k.hayvanId) ?? { deger: 0, gunler: new Set<string>() }; g.set(k.hayvanId, x);
    x.gunler.add(k.tarih);
    if (!k.ilacli) x.deger += k.litre * kgL * f;
  }
  return new Map([...g].map(([id, x]) => [id, { olculenDeger: r2(x.deger), gunlukGelir: x.gunler.size ? r2(x.deger / x.gunler.size) : null }]));
}

/** Son doğumdan bu yana geçen gün (laktasyon günü); doğum kaydı yoksa veya kuruda ise boş */
export const laktasyonGunu = (a: Pick<Hayvan, 'sonDogum' | 'lakt'>, ref: Date) =>
  a.sonDogum && a.lakt !== 'Kuru' && a.sonDogum <= ref ? Math.round((ref.getTime() - a.sonDogum.getTime()) / 86400000) : null;

// ---------------- Buzağı kayıp raporu (Sürüm 3.77; Bölüm 17) ----------------
/** İşletmede doğan hayvan (satın alınanlar buzağı raporlarına girmez) */
export const isletmedeDogdu = (a: Pick<Hayvan, 'alisTarihi' | 'giris'>) => !a.alisTarihi && a.giris !== 'Satın alındı';
export interface BuzagiKayip { dogan: number; olen: number; oran: number | null; ilkGun: number; ilkAy: number; sonra: number; nedenler: [string, number][]; olenler: { a: Hayvan; gun: number }[] }
/**
 * Seçilen aralıkta doğan (doğum tarihi aralıkta, işletmede doğmuş) buzağılardan 6 aylık olmadan ölenler.
 * Dilimler: ilk 24 saat (ölü doğum dahil), 2–30 gün, 31–180 gün. Satılan/kesilen kayıp sayılmaz.
 */
export function buzagiKayip(hayvanlar: Hayvan[], A: Aralik): BuzagiKayip {
  const dogan = hayvanlar.filter((a) => icinde(a.dob, A) && isletmedeDogdu(a));
  const olenler = dogan.filter((a) => a.yasam === 'Öldü' && a.cikis?.tarih)
    .map((a) => ({ a, gun: Math.max(0, Math.round((a.cikis!.tarih.getTime() - a.dob.getTime()) / 86400000)) }))
    .filter((x) => x.gun <= 180).sort((x, y) => x.gun - y.gun);
  const say = new Map<string, number>();
  for (const x of olenler) { const n = (x.a.cikis?.neden || 'Belirtilmemiş').trim(); say.set(n, (say.get(n) ?? 0) + 1); }
  return { dogan: dogan.length, olen: olenler.length, oran: dogan.length ? r1((olenler.length / dogan.length) * 100) : null,
    ilkGun: olenler.filter((x) => x.gun <= 1).length, ilkAy: olenler.filter((x) => x.gun > 1 && x.gun <= 30).length, sonra: olenler.filter((x) => x.gun > 30).length,
    nedenler: [...say].sort((p, q) => q[1] - p[1]), olenler };
}
