/**
 * Kooperatifin depo, yem satışı ve üye carisi (Sürüm 3.94; 20270106000001_kooperatif_para.sql).
 * Buradaki hesaplar saftır (sunucuya gitmez): depo stoğu (veritabanındaki _koop_depo_stok_an ile aynı kural),
 * üye bakiyesi, ay sonu ödenecek tutar, hesap ekstresi ve tank doluluğu.
 *
 * İşaret kuralı (üyenin gözünden): + kooperatif üyeye borçlu (süt bedeli, tahsilat, alacaklı devreden),
 * − üye kooperatife borçlu ya da alacağı azalır (yem, ödeme, avans, kesinti). Süt bedeli kayıt olarak tutulmaz;
 * her ayın kilosu o ayın fiyatıyla çarpılarak hesaplanır (Aylık hesap ile aynı yuvarlama).
 */
import { ayAd, r2, tl } from '../lib/format';
import type { DevirSut, KoopSut, KoopUye, KoopYem } from './kooperatif';


// ---------------- Depo ----------------
export type DepoTur = 'alis' | 'satis' | 'iade' | 'fire' | 'sayim' | 'duzeltme';
/** Yöneticinin elle girdiği hareketler (satış, Yem sat ekranından girilir) */
export type DepoGirisTur = 'alis' | 'fire' | 'sayim' | 'duzeltme';
export const DEPO_TUR_AD: Record<DepoTur, string> = { alis: 'Fabrikadan alış', satis: 'Satış', iade: 'İade', fire: 'Fire / kayıp', sayim: 'Sayım', duzeltme: 'Düzeltme' };
export interface DepoHareket {
  id: string; yemId: string; tarih: string; tur: DepoTur;
  /** işaretli: giriş +, çıkış −; sayımda sayılan ile önceki stok farkı */
  miktar: number; sayilan?: number; birimMaliyet?: number; aciklama?: string; satisId?: string; olusturanAd?: string;
  /** sıralama için kayıt anı (ISO) */
  zaman: string; iptal: boolean; iptalGerekce?: string; iptalEdenAd?: string; iptalZaman?: string;
}
/** Depo özetinde bir yem kalemi (koop_depo_ozet) */
export interface DepoKalem { yemId: string; stok: number; kritik?: number; sayimTarih?: string; sayimMiktar?: number; sonAlis?: string; son30Satis: number; hareket: number }

const anMs = (z: string) => { const t = Date.parse(z); return Number.isNaN(t) ? 0 : t; };
/** a, b'den önce mi? (önce tarih, aynı günse kayıt anı) */
const onceMi = (a: { tarih: string; zaman: string }, b: { tarih: string; zaman: string }) =>
  a.tarih < b.tarih || (a.tarih === b.tarih && (anMs(a.zaman) < anMs(b.zaman) || (anMs(a.zaman) === anMs(b.zaman) && a.zaman < b.zaman)));

/**
 * Bir kalemin stoğu (an verilmezse şimdi): an'dan önceki son sayımda sayılan + o sayımdan an'a kadarki hareketler.
 * İptal edilen hareketler sayılmaz. Veritabanındaki _koop_depo_stok_an ile aynı kural.
 */
export function depoStok(H: DepoHareket[], yemId: string, an?: { tarih: string; zaman: string }): number {
  const L = H.filter((h) => h.yemId === yemId && !h.iptal);
  let s: DepoHareket | undefined;
  for (const h of L) if (h.tur === 'sayim' && (!an || onceMi(h, an)) && (!s || onceMi(s, h))) s = h;
  let t = s?.sayilan ?? 0;
  for (const h of L) if (h.tur !== 'sayim' && (!an || !onceMi(an, h)) && (!s || onceMi(s, h))) t += h.miktar;
  return r2(t);
}

/** Hareketleri eskiden yeniye sıralar ve her birinin ardından kalan stoğu ekler (iptaller stoğu değiştirmez) */
export function depoSeyri(H: DepoHareket[]): { h: DepoHareket; kalan: number }[] {
  const L = [...H].sort((a, b) => (onceMi(a, b) ? -1 : onceMi(b, a) ? 1 : 0));
  let k = 0;
  return L.map((h) => {
    if (!h.iptal) k = h.tur === 'sayim' ? h.sayilan ?? 0 : r2(k + h.miktar);
    return { h, kalan: k };
  });
}

/** Hareket listesinden depo özeti (deneme modu ve sınama için; gerçek sitede koop_depo_ozet hesaplar) */
export function depoOzetHesapla(yemler: KoopYem[], H: DepoHareket[], kritik: Record<string, number | undefined>, bugun: string): DepoKalem[] {
  const otuz = new Date(bugun + 'T00:00:00'); otuz.setDate(otuz.getDate() - 30);
  const sinir = `${otuz.getFullYear()}-${String(otuz.getMonth() + 1).padStart(2, '0')}-${String(otuz.getDate()).padStart(2, '0')}`;
  return yemler.map((y) => {
    const L = H.filter((h) => h.yemId === y.id);
    const ok = L.filter((h) => !h.iptal);
    const sayimlar = ok.filter((h) => h.tur === 'sayim').sort((a, b) => (onceMi(a, b) ? 1 : -1));
    const alis = ok.filter((h) => h.tur === 'alis').map((h) => h.tarih).sort();
    return {
      yemId: y.id, stok: depoStok(H, y.id), kritik: kritik[y.id] ?? undefined, sayimTarih: sayimlar[0]?.tarih, sayimMiktar: sayimlar[0]?.sayilan,
      sonAlis: alis[alis.length - 1], son30Satis: r2(-ok.filter((h) => h.tur === 'satis' && h.tarih > sinir).reduce((t, h) => t + h.miktar, 0)), hareket: L.length,
    };
  });
}

export type DepoDurum = 'yok' | 'eksi' | 'bitti' | 'kritik' | 'yeterli';
/** Sürüm 4.48: "Azaldı" satış hızına da bakar: yöneticinin yazdığı eşik geçerli kalır, eşik yazılmasa da stok son 30 günün
 * satışıyla 14 günden az yetecekse "Azaldı". Eşiğin altında ama bir aydan uzun yetiyorsa ekranda bu açıkça yazılır
 * (önceden aynı yem açıklamasız hem "Azaldı" hem "~75 gün yeter" diyordu). */
export const DEPO_AZ_GUN = 14, DEPO_RAHAT_GUN = 30;
export function depoDurum(k: DepoKalem): DepoDurum {
  if (!k.hareket) return 'yok';
  if (k.stok < 0) return 'eksi';
  if (k.stok === 0) return 'bitti';
  const g = kacGunYeter(k);
  if (g != null && g < DEPO_AZ_GUN) return 'kritik';
  if (k.kritik != null && k.stok <= k.kritik) return 'kritik';
  return 'yeterli';
}
export const DEPO_DURUM_AD: Record<DepoDurum, string> = { yok: 'Kayıt yok', eksi: 'Eksiye düştü', bitti: 'Bitti', kritik: 'Azaldı', yeterli: 'Yeterli' };
/** Son 30 günün satış hızıyla stok kaç gün yeter (satış yoksa veya stok bittiyse null) */
export function kacGunYeter(k: DepoKalem): number | null {
  if (!(k.son30Satis > 0) || !(k.stok > 0)) return null;
  return Math.floor(k.stok / (k.son30Satis / 30));
}
/** Miktarı birimiyle yazar: "12 torba", "1.250,5 kg" */
export const miktarYaz = (n: number, birim: KoopYem['birim'], nf: (n: number, d?: number) => string) => nf(n, Number.isInteger(n) ? 0 : 2) + ' ' + birim;

// ---------------- Yem satışı ----------------
export type Odeme = 'cari' | 'pesin';
export type Teslim = 'depo' | 'arac';
export interface YemSatis {
  id: string; uyeId: string; yemId: string; yemAd: string; birim: KoopYem['birim']; torbaKg?: number; tarih: string; miktar: number; birimFiyat: number; tutar: number;
  odeme: Odeme; teslim: Teslim; aciklama?: string; durum: 'bekliyor' | 'teslim' | 'itiraz' | 'iptal'; olusturanAd?: string; zaman: string;
  iptalGerekce?: string; iptalEdenAd?: string; iptalZaman?: string;
  /** Sürüm 4.00 (yem teslimi): götürecek / götüren çalışan, teslim anı ve teslim edenin adı */
  teslimCalisanId?: string; teslimZaman?: string; teslimEdenAd?: string;
  /** Sürüm 4.01: yemin bırakıldığı yerin fotoğrafı (koop-teslim-foto alanındaki yol; deneme modunda demo:/ornek: anahtarı) */
  teslimFoto?: string;
}
/** Sürüm 4.00: götürülecek yem ("bekliyor"); teslim edilince depodan düşer ve cariye yazılır */
export interface GonderiGirdi { uyeId: string; yemId: string; miktar: number; birimFiyat: number; tarih: string; odeme: Odeme; calisanId: string | null; aciklama?: string }
/** Sürüm 4.00: çalışana atanan teslim (fiyat ve tutar yok) */
export interface YemGorev {
  id: string; uyeId: string; uyeAd: string; uyeNo?: string; koy?: string; yemAd: string; birim: KoopYem['birim']; torbaKg?: number; miktar: number;
  tarih: string; durum: 'bekliyor' | 'teslim'; teslimZaman?: string; aciklama?: string;
}
/** Sürüm 4.00: çiftçinin gördüğü kooperatif yemi (yolda veya teslim edildi) */
export interface CiftciYemTeslim {
  id: string; kooperatif: string; yemAd: string; urun?: string; birim: KoopYem['birim']; torbaKg?: number; miktar: number; birimFiyat: number; tutar: number;
  odeme: Odeme; durum: 'bekliyor' | 'teslim'; tarih: string; teslimZaman?: string; getiren?: string; teslimFoto?: string;
}
/** Teslim edilmiş (veya eski) satış mı: bekleyen gönderi ve iptal satış sayılmaz */
export const satisGecerli = (s: Pick<YemSatis, 'durum'>) => s.durum === 'teslim' || s.durum === 'itiraz';
/**
 * Satışlar listesindeki aylar (yeniden eskiye); içinde bulunulan ay hep vardır. Sürüm 5.36: bekleyen gönderi satış
 * sayılmaz, planlandığı gelecek ay listeye girmez.
 */
export const satisAylari = (satislar: Pick<YemSatis, 'durum' | 'tarih'>[], buAy: string) =>
  [...new Set([buAy, ...satislar.filter((s) => s.durum !== 'bekliyor').map((s) => s.tarih.slice(0, 7))])].sort().reverse();
export interface SatisGirdi { uyeId: string; yemId: string; miktar: number; birimFiyat: number; tarih: string; odeme: Odeme; teslim: Teslim; aciklama?: string }
/** Satış tutarı (veritabanındaki tutar sütunuyla aynı: kuruşa yuvarlanır) */
export const satisTutar = (miktar: number, birimFiyat: number) => r2(r2(miktar) * r2(birimFiyat));

// ---------------- Üye carisi ----------------
export type CariTur = 'acilis' | 'yem' | 'tahsilat' | 'odeme' | 'avans' | 'kesinti' | 'duzeltme';
/** Yöneticinin elle girdiği türler (yem satırı satıştan gelir) */
export type CariGirisTur = Exclude<CariTur, 'yem'>;
export const CARI_TUR_AD: Record<CariTur, string> = { acilis: 'Devreden bakiye', yem: 'Yem', tahsilat: 'Tahsilat', odeme: 'Ödeme', avans: 'Avans', kesinti: 'Kesinti', duzeltme: 'Düzeltme' };
export interface CariSatir {
  id: string; uyeId: string; tarih: string; tur: CariTur; tutar: number; aciklama?: string; satisId?: string; olusturanAd?: string; zaman: string;
  iptal: boolean; iptalGerekce?: string; iptalEdenAd?: string; iptalZaman?: string;
}
export interface CariToplam { uyeId: string; tur: CariTur; toplam: number; adet: number; son: string }
export interface SutAy { uyeId: string; ay: string; kg: number }
/** koop_finans: cari başlangıcı, iptal edilmemiş cari toplamları ve başlangıçtan beri aylık süt (L) */
export interface FinansVeri { baslangic: string; baslangicAyarli: boolean; cari: CariToplam[]; sut: SutAy[] }

/** tahsilat/ödeme/avans/kesinti pozitif yazılır, işareti türden gelir; devreden ve düzeltme işaretli yazılır */
export const cariIsaret = (tur: CariGirisTur, tutar: number) => (tur === 'odeme' || tur === 'avans' || tur === 'kesinti' ? -Math.abs(tutar) : tur === 'tahsilat' ? Math.abs(tutar) : tutar);

export interface UyeCari {
  uye: KoopUye;
  /** fiyatı girilmiş aylardaki süt bedeli (başlangıçtan beri) */
  sut: number; sutKg: number;
  /** fiyatı girilmemiş geçmiş aylar (bu ay hariç) */
  fiyatsizAylar: string[];
  /** tür başına toplam (işaretli, iptaller hariç) */
  tur: Partial<Record<CariTur, number>>;
  /** + kooperatif üyeye borçlu (üye alacaklı), − üye borçlu */
  bakiye: number;
  sonHareket?: string;
}

/** Ay anahtarı ('YYYY-MM') ve bugün → ay bitmiş mi */
const ayBitti = (ay: string, bugunAy: string) => ay < bugunAy;
const bugunAyi = (T: Date) => `${T.getFullYear()}-${String(T.getMonth() + 1).padStart(2, '0')}`;
export const aySutTutar = (kg: number, f?: number) => (f && f > 0 ? r2(r2(kg) * f) : null);

/** Üye başına bakiye. Listede aktif üyeler ile kaydı (süt veya cari) olan ayrılmış üyeler bulunur; sıra üye no. */
export function cariOzetleri(uyeler: KoopUye[], f: FinansVeri, fiyat: Record<string, number>, T: Date): UyeCari[] {
  const bAy = bugunAyi(T);
  const m = new Map<string, UyeCari>();
  const al = (u: KoopUye) => { let x = m.get(u.id); if (!x) { x = { uye: u, sut: 0, sutKg: 0, fiyatsizAylar: [], tur: {}, bakiye: 0 }; m.set(u.id, x); } return x; };
  const U = new Map(uyeler.map((u) => [u.id, u]));
  for (const u of uyeler) if (u.aktif) al(u);
  for (const s of f.sut) {
    const u = U.get(s.uyeId); if (!u || !(s.kg > 0)) continue;
    const x = al(u); x.sutKg = Math.round((x.sutKg + s.kg) * 10) / 10;
    const t = aySutTutar(s.kg, fiyat[s.ay]);
    if (t == null) { if (ayBitti(s.ay, bAy) && !x.fiyatsizAylar.includes(s.ay)) x.fiyatsizAylar.push(s.ay); } else x.sut = r2(x.sut + t);
  }
  for (const c of f.cari) {
    const u = U.get(c.uyeId); if (!u) continue;
    const x = al(u); x.tur[c.tur] = r2((x.tur[c.tur] ?? 0) + c.toplam);
    if (!x.sonHareket || c.son > x.sonHareket) x.sonHareket = c.son;
  }
  for (const x of m.values()) { x.bakiye = r2(x.sut + Object.values(x.tur).reduce((a, b) => a + (b ?? 0), 0)); x.fiyatsizAylar.sort(); }
  return [...m.values()].sort((a, b) => a.uye.no.localeCompare(b.uye.no, 'tr', { numeric: true }));
}

/** Sürüm 4.33: günlük süt + devir sütünden, verilen başlangıçtan itibaren aylık toplam (koop_finans ile aynı kural) */
export function sutAylari(sut: readonly KoopSut[], devir: readonly DevirSut[], bas: string): SutAy[] {
  const m = new Map<string, SutAy>(), basAy = bas.slice(0, 7);
  const ekle = (uyeId: string, ay: string, kg: number) => { const k = uyeId + '|' + ay; const x = m.get(k) ?? { uyeId, ay, kg: 0 }; x.kg += kg; m.set(k, x); };
  for (const s of sut) if (s.tarih >= bas && s.kg > 0) ekle(s.uyeId, s.tarih.slice(0, 7), s.kg);
  for (const d of devir) if (d.ay.slice(0, 7) >= basAy && d.kg > 0) ekle(d.uyeId, d.ay.slice(0, 7), d.kg);
  return [...m.values()].map((x) => ({ ...x, kg: Math.round(x.kg * 10) / 10 }));
}

/** Sürüm 4.33 (R-03): cari başlangıcı değişince bakiyelere etkisi (yalnız süt bedeli değişir; cari kayıtlar aynı kalır) */
export interface BaslangicEtkisi { uyeSay: number; eskiToplam: number; yeniToplam: number; fark: number; enBuyuk: { uye: KoopUye; eski: number; yeni: number; fark: number }[]; fiyatsizAylar: string[] }
export function baslangicEtkisi(uyeler: KoopUye[], f: FinansVeri, fiyat: Record<string, number>, T: Date, sut: readonly KoopSut[], devir: readonly DevirSut[], yeniBas: string, adet = 3): BaslangicEtkisi {
  const once = cariOzetleri(uyeler, { ...f, sut: sutAylari(sut, devir, f.baslangic) }, fiyat, T);
  const sonra = cariOzetleri(uyeler, { ...f, baslangic: yeniBas, sut: sutAylari(sut, devir, yeniBas) }, fiyat, T);
  const O = new Map(once.map((x) => [x.uye.id, x.bakiye]));
  const satir = sonra.map((x) => ({ uye: x.uye, eski: O.get(x.uye.id) ?? 0, yeni: x.bakiye, fark: r2(x.bakiye - (O.get(x.uye.id) ?? 0)) }));
  for (const x of once) if (!sonra.some((y) => y.uye.id === x.uye.id)) satir.push({ uye: x.uye, eski: x.bakiye, yeni: 0, fark: r2(-x.bakiye) });
  const degisen = satir.filter((x) => x.fark !== 0);
  const eskiFs = new Set(once.flatMap((x) => x.fiyatsizAylar));
  return {
    uyeSay: degisen.length, eskiToplam: r2(once.reduce((t, x) => t + x.bakiye, 0)), yeniToplam: r2(sonra.reduce((t, x) => t + x.bakiye, 0)),
    fark: r2(degisen.reduce((t, x) => t + x.fark, 0)), enBuyuk: degisen.sort((p, q) => Math.abs(q.fark) - Math.abs(p.fark)).slice(0, adet),
    fiyatsizAylar: [...new Set(sonra.flatMap((x) => x.fiyatsizAylar))].filter((a) => !eskiFs.has(a)).sort(),
  };
}

export interface OdemeSatiri {
  uye: KoopUye; ayKg: number;
  /** seçilen ayın süt bedeli (fiyat yoksa null) */
  aySut: number | null;
  /** önceki aylardan kalan + kesinti, yem, avans, ödeme vb. (işaretli) */
  devreden: number;
  /** ödenecek net (eksiyse 0) ve üyenin borcu (eksiyse) */
  odenecek: number; borc: number;
}
export interface OdemeListesi { satirlar: OdemeSatiri[]; fiyatYok: boolean; oncekiFiyatsiz: string[]; odenecek: number; borc: number; kg: number; sut: number }

/**
 * Ay sonu ödeme listesi: üyenin o ayın sonuna kadarki süt bedeli ile bütün cari kayıtları (yem, avans, kesinti, yapılmış
 * ödemeler…) netleşir; sonraki ayların sütü henüz ödenmez. Ödeme yapılıp cariye yazılınca ödenecek sıfırlanır.
 */
export function odemeListesi(ozet: UyeCari[], f: FinansVeri, fiyat: Record<string, number>, ay: string): OdemeListesi {
  const sonra = new Map<string, number>(), kgAy = new Map<string, number>();
  for (const s of f.sut) {
    if (s.ay === ay) kgAy.set(s.uyeId, Math.round(((kgAy.get(s.uyeId) ?? 0) + s.kg) * 10) / 10);
    else if (s.ay > ay) { const t = aySutTutar(s.kg, fiyat[s.ay]); if (t != null) sonra.set(s.uyeId, r2((sonra.get(s.uyeId) ?? 0) + t)); }
  }
  const fAy = fiyat[ay] && fiyat[ay] > 0 ? fiyat[ay] : null;
  const satirlar = ozet.map((x) => {
    const ayKg = kgAy.get(x.uye.id) ?? 0;
    const aySut = fAy == null ? null : r2(r2(ayKg) * fAy);
    const net = r2(x.bakiye - (sonra.get(x.uye.id) ?? 0));
    return { uye: x.uye, ayKg, aySut, devreden: r2(net - (aySut ?? 0)), odenecek: Math.max(0, net), borc: Math.max(0, -net) };
  }).filter((s) => s.ayKg > 0 || s.odenecek > 0 || s.borc > 0);
  const oncekiFiyatsiz = [...new Set(ozet.flatMap((x) => x.fiyatsizAylar.filter((a) => a < ay)))].sort();
  return {
    satirlar, fiyatYok: fAy == null, oncekiFiyatsiz,
    odenecek: r2(satirlar.reduce((t, s) => t + s.odenecek, 0)), borc: r2(satirlar.reduce((t, s) => t + s.borc, 0)),
    kg: Math.round(satirlar.reduce((t, s) => t + s.ayKg, 0) * 10) / 10, sut: r2(satirlar.reduce((t, s) => t + (s.aySut ?? 0), 0)),
  };
}

export interface EkstreSatir {
  anahtar: string; tarih: string; tur: CariTur | 'sut'; aciklama: string;
  /** null: fiyatı girilmemiş ayın sütü (bakiyeye katılmaz) */
  tutar: number | null;
  /** bu satırdan sonraki bakiye */
  bakiye: number; satir?: CariSatir; iptal?: boolean;
}
/** Ayın son günü ('YYYY-MM' → 'YYYY-MM-DD') */
const aySonu = (ay: string) => { const [y, a] = ay.split('-').map(Number); const d = new Date(y, a, 0); return `${ay}-${String(d.getDate()).padStart(2, '0')}`; };

/**
 * Üyenin hesap ekstresi (eskiden yeniye, yürüyen bakiyeyle). Süt her ay için tek satırdır: biten ay ayın son gününde,
 * bu ay bugünün tarihiyle (şimdiye kadarki kilo). İptal edilen kayıtlar görünür ama bakiyeyi değiştirmez.
 */
export function cariEkstre(uyeId: string, f: FinansVeri, satirlar: CariSatir[], fiyat: Record<string, number>, T: Date, nf: (n: number, d?: number) => string): EkstreSatir[] {
  const bAy = bugunAyi(T), bugun = `${bAy}-${String(T.getDate()).padStart(2, '0')}`;
  type Ham = Omit<EkstreSatir, 'bakiye'> & { sira: number; zaman: string };
  const L: Ham[] = [];
  const basAy = f.baslangic.slice(0, 7), basGun = Number(f.baslangic.slice(8, 10));
  for (const s of f.sut) {
    if (s.uyeId !== uyeId || !(s.kg > 0)) continue;
    const ft = fiyat[s.ay], t = aySutTutar(s.kg, ft);
    const ad = ayAd(new Date(Number(s.ay.slice(0, 4)), Number(s.ay.slice(5, 7)) - 1, 1));
    const ek = s.ay === basAy && basGun > 1 ? ` (${basGun}'inden itibaren)` : '';
    const acik = `${ad} sütü${ek}${s.ay === bAy ? ' (şimdiye kadar)' : ''} – ${nf(s.kg, Number.isInteger(s.kg) ? 0 : 1)} L` + (t == null ? ' • fiyat girilmemiş' : ` × ₺${nf(ft, 2)}`);
    L.push({ anahtar: 'sut-' + s.ay, tarih: s.ay === bAy ? bugun : aySonu(s.ay), tur: 'sut', aciklama: acik, tutar: t, sira: 2, zaman: '' });
  }
  for (const c of satirlar) {
    if (c.uyeId !== uyeId) continue;
    L.push({ anahtar: c.id, tarih: c.tarih, tur: c.tur, aciklama: c.aciklama || CARI_TUR_AD[c.tur], tutar: c.tutar, satir: c, iptal: c.iptal, sira: c.tur === 'acilis' ? 0 : 1, zaman: c.zaman });
  }
  L.sort((a, b) => a.tarih.localeCompare(b.tarih) || a.sira - b.sira || anMs(a.zaman) - anMs(b.zaman));
  let b = 0;
  return L.map((h) => {
    if (!h.iptal && h.tutar != null) b = r2(b + h.tutar);
    return { anahtar: h.anahtar, tarih: h.tarih, tur: h.tur, aciklama: h.aciklama, tutar: h.tutar, bakiye: b, satir: h.satir, iptal: h.iptal };
  });
}

/** Bakiyeyi sözle: "Kooperatif ödeyecek" / "Üye borçlu" / "Hesap kapalı" */
export const bakiyeSoz = (b: number) => (b > 0.004 ? 'Alacaklı' : b < -0.004 ? 'Borçlu' : 'Kapalı');

// ---------------- Tank doluluğu (çiftçi izin verirse) ----------------
export interface UyeTank { uyeId: string; litre: number; kapasite: number; sayimZamani?: string; sonKayit?: string; sonGun?: string }
export const tankYuzde = (t: Pick<UyeTank, 'litre' | 'kapasite'>) => (t.kapasite > 0 ? Math.max(0, (Math.max(0, t.litre) / t.kapasite) * 100) : 0);
/** Sürüm 4.13: yüzde 100'ü aşabilir (gerçek oran gösterilir); çubuk 100'de durur */
export const cubukYuzde = (y: number) => Math.min(100, Math.max(0, y));
/** Son kayıt 36 saatten eskiyse tahmin güvenilmez */
export const tankEski = (t: Pick<UyeTank, 'sonKayit'>, simdi = Date.now()) => !t.sonKayit || simdi - anMs(t.sonKayit) > 36 * 3600_000;
export type TankSeviye = 'dolu' | 'yuksek' | 'orta' | 'az';
export const tankSeviye = (yuzde: number): TankSeviye => (yuzde >= 90 ? 'dolu' : yuzde >= 70 ? 'yuksek' : yuzde >= 30 ? 'orta' : 'az');

/**
 * Sürüm 4.56 (67. dosya): üye başına kredi (borç) limiti. genel: kooperatifin herkese limiti (null: yok);
 * uyeler: üyeye özel limitler (genelin yerine geçer). Limit üyenin borcu içindir (bakiye eksiye düştüğünde).
 */
export interface KrediLimit { genel: number | null; uyeler: Record<string, number> }
export const LIMIT_YOK: KrediLimit = { genel: null, uyeler: {} };
/** Üyenin geçerli limiti ve kaynağı */
export function uyeLimiti(l: KrediLimit | null | undefined, uyeId: string): { limit: number | null; ozel: boolean } {
  const o = l?.uyeler[uyeId];
  if (o != null && o > 0) return { limit: o, ozel: true };
  return { limit: l?.genel != null && l.genel > 0 ? l.genel : null, ozel: false };
}
export interface LimitDurum { limit: number; ozel: boolean; /** üyenin şimdiki borcu (≥ 0) */ borc: number; /** işlemden sonraki borç (≥ 0) */ sonraBorc: number;
  /** işlemden sonra limitin ne kadar üstünde (≤ 0 ise aşmıyor) */ asim: number; asar: boolean; /** işlemden önce de limit aşılmış mı */ zatenAsik: boolean }
/** bakiye: + üye alacaklı, − üye borçlu; tutar: cariye yazılacak borç (yem satışı). Limit yoksa null. */
export function limitKontrol(l: KrediLimit | null | undefined, uyeId: string, bakiye: number, tutar = 0): LimitDurum | null {
  const { limit, ozel } = uyeLimiti(l, uyeId);
  if (limit == null) return null;
  const borc = r2(Math.max(0, -bakiye)), sonraBorc = r2(Math.max(0, -(bakiye - Math.max(0, tutar))));
  const asim = r2(sonraBorc - limit);
  return { limit, ozel, borc, sonraBorc, asim, asar: asim > 0.004, zatenAsik: borc - limit > 0.004 };
}
/** Satış notunun başına eklenen işaret (kayıt geçmişinde görünür; sunucuda 200 karakterle kesilir) */
export function limitNotu(d: LimitDurum, not?: string): string {
  const n = `Kredi limiti aşıldı – yönetici onayıyla (limit ${tlKisa(d.limit)}, satıştan sonra borç ${tlKisa(d.sonraBorc)})`;
  return (not?.trim() ? `${n}. ${not.trim()}` : n).slice(0, 200);
}
const tlKisa = (n: number) => tl(n, Number.isInteger(n) ? 0 : 2);
