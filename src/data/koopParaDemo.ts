/**
 * Deneme modu: örnek kooperatifin depo, yem satışı ve üye carisi (Sürüm 3.94). Bu tarayıcıda saklanır; ay değişince
 * baştan kurulur. Kurallar veritabanındaki işlevlerle aynıdır: ileri tarihe kayıt yok, cari başlangıcından önce kayıt yok,
 * kayıt silinmez (gerekçeyle iptal edilir), satış iptali depo ve cari satırını da geri alır.
 */
import { addDays, ayAd, isoD, today, r2 } from '../lib/format';
import { ayAnahtar, DEMO_KOOP, demoKoopVeri, demoYemler, type KoopSut, type KoopYem } from '../domain/kooperatif';
import { cariIsaret, depoOzetHesapla, depoStok, satisTutar, type CariGirisTur, type CariSatir, type CiftciYemTeslim, type DepoHareket, type FinansVeri, type KrediLimit, type UyeTank, type YemGorev, type YemSatis } from '../domain/koopPara';
import { demoCalisanAdi, demoYemListesi, KOOP_DEMO_OLAY } from './koopDemo';
import type { HareketGirdi, ParaKaynak } from './koopPara';
import { fotoKucult } from '../lib/foto';
import { demoDevirler } from './koopAcilis';

/** s: örnek verinin sürümü (4.00'da yem gönderileri, 4.01'de teslim fotoğrafları eklendi; eski kayıt baştan kurulur) */
interface ParaDurum { s?: number; ay: string; hareket: DepoHareket[]; satis: YemSatis[]; cari: CariSatir[]; kritik: Record<string, number>; baslangic: string; ayarli: boolean; limit?: KrediLimit }
const ANAHTAR = 'agrovia_demo_koop_para';
const SURUM = 3;
let bellek: ParaDurum | null = null;
const trSayi = (n: number, d?: number) => n.toLocaleString('tr-TR', d == null ? { maximumFractionDigits: 2 } : { minimumFractionDigits: d, maximumFractionDigits: d });
const trTarih = (iso: string) => iso.slice(8, 10) + '.' + iso.slice(5, 7) + '.' + iso.slice(0, 4);
/** Veritabanı hatası gibi (kod + Türkçe ileti): paraHata olduğu gibi gösterir */
const hata = (message: string, code = '22023') => Object.assign(new Error(message), { code });
const haber = () => { try { window.dispatchEvent(new Event(KOOP_DEMO_OLAY)); } catch { /* yok say */ } };

/** Örnek süt fiyatları: iki ay önce ₺18,50, geçen ay ₺19,00 (bu ayın fiyatı ay sonunda girilir) */
export function demoSutFiyatlari(T = today()): Record<string, number> {
  return { [ayAnahtar(new Date(T.getFullYear(), T.getMonth() - 2, 1))]: 18.5, [ayAnahtar(new Date(T.getFullYear(), T.getMonth() - 1, 1))]: 19 };
}

function durum(): ParaDurum {
  const T = today(), ay = ayAnahtar(T);
  if (bellek && bellek.ay === ay) return bellek;
  try {
    const j = localStorage.getItem(ANAHTAR);
    if (j) { const d = JSON.parse(j) as ParaDurum; if (d?.ay === ay && d.s === SURUM && Array.isArray(d.hareket) && Array.isArray(d.cari)) return (bellek = d); }
  } catch { /* yok say */ }
  bellek = tohumla(T);
  try { localStorage.setItem(ANAHTAR, JSON.stringify(bellek)); } catch { /* yok say */ }
  return bellek;
}
/** Bu açıklamayla yazılmış, iptal edilmemiş örnek cari satırları (müstahsil dökümü, Sürüm 5.22) */
export const demoCariAciklama = (aciklama: string) => durum().cari.filter((c) => !c.iptal && c.aciklama === aciklama);
function kaydet() { try { localStorage.setItem(ANAHTAR, JSON.stringify(bellek)); } catch { /* yok say */ } haber(); }
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === ANAHTAR) { bellek = null; haber(); } });

let sira = 0;
// Bugüne düşen örnek kayıtlar ileri saatli olmasın (yoksa o günkü sayımdan sonra yapılmış sayılır)
const zamanOf = (tarih: string, saat = 9) => new Date(Math.min(new Date(tarih + 'T00:00:00').getTime() + saat * 3600_000 + (sira++ % 3000) * 1000, Date.now() - 20 * 60_000)).toISOString();
let sonAn = 0;
/** Kayıt anı: aynı milisaniyede iki kayıt girilirse sıra karışmasın diye hep artar (veritabanında now() her işlemde farklıdır) */
const simdi = () => { sonAn = Math.max(Date.now(), sonAn + 1); return new Date(sonAn).toISOString(); };
const kimlik = (on: string) => on + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);

/** Örnek geçmiş: iki ay önce başlayan cari, fabrikadan alışlar, üyelere satışlar, aidat, avans ve iki ay önceki sütün ödemesi */
function tohumla(T: Date): ParaDurum {
  sira = 0;
  const B = new Date(T.getFullYear(), T.getMonth() - 2, 1), A1 = new Date(T.getFullYear(), T.getMonth() - 1, 1), A2 = new Date(T.getFullYear(), T.getMonth(), 1);
  const g = (d: Date, n: number) => isoD(addDays(d, n));
  const Y = new Map(demoYemler(T).map((y) => [y.id, y]));
  const d: ParaDurum = { s: SURUM, ay: ayAnahtar(T), hareket: [], satis: [], cari: [], kritik: { y1: 150, y3: 40, y5: 30 }, baslangic: isoD(B), ayarli: false };
  let n = 0;
  const hr = (yemId: string, tarih: string, tur: DepoHareket['tur'], miktar: number, ek: Partial<DepoHareket> = {}) =>
    d.hareket.push({ id: 'dh' + ++n, yemId, tarih, tur, miktar, zaman: zamanOf(tarih, 8), iptal: false, olusturanAd: 'Deneme Yöneticisi', ...ek });
  const cr = (uyeId: string, tarih: string, tur: CariSatir['tur'], tutar: number, aciklama?: string, satisId?: string) =>
    d.cari.push({ id: 'dc' + ++n, uyeId, tarih, tur, tutar: r2(tutar), aciklama, satisId, zaman: zamanOf(tarih, 10), iptal: false, olusturanAd: 'Deneme Yöneticisi' });
  // Fabrikadan alış (süt yemi ayda iki-üç kez gelir)
  ([['y1', 400, 720], ['y2', 200, 640], ['y3', 60, 760], ['y4', 5000, 9.8], ['y5', 150, 300]] as const).forEach(([y, m, f]) => hr(y, g(B, 1), 'alis', m, { birimMaliyet: f, aciklama: 'Fabrika faturası' }));
  hr('y1', g(B, 24), 'alis', 300, { birimMaliyet: 725, aciklama: 'Fabrika faturası' });
  hr('y1', g(A1, 17), 'alis', 300, { birimMaliyet: 735, aciklama: 'Fabrika faturası' });
  hr('y4', g(A1, 9), 'fire', -40, { aciklama: 'Yağmurda ıslandı' });
  const yesilova = new Set(['u1', 'u2', 'u4', 'u8', 'u11', 'u14']);
  const sat = (tarih: string, uyeId: string, yemId: string, miktar: number, odeme: 'cari' | 'pesin', teslim: 'depo' | 'arac') => {
    const y = Y.get(yemId)!; const id = 'ds' + ++n; const z = zamanOf(tarih, 9);
    const tc = teslim === 'arac' ? (yesilova.has(uyeId) ? 'c1' : 'c2') : undefined;
    d.satis.push({ id, uyeId, yemId, yemAd: y.ad, birim: y.birim, torbaKg: y.torbaKg, tarih, miktar, birimFiyat: y.fiyat, tutar: satisTutar(miktar, y.fiyat), odeme, teslim, durum: 'teslim', olusturanAd: 'Deneme Yöneticisi', zaman: z,
      ...(tc ? { teslimCalisanId: tc, teslimZaman: z, teslimEdenAd: tc === 'c1' ? 'Serkan Aksoy' : 'Cemal Uçar', teslimFoto: 'ornek:' + (n % 3) } : {}) });
    d.hareket.push({ id: 'dh' + ++n, yemId, tarih, tur: 'satis', miktar: -miktar, satisId: id, zaman: z, iptal: false, olusturanAd: 'Deneme Yöneticisi' });
    if (odeme === 'cari') cr(uyeId, tarih, 'yem', -satisTutar(miktar, y.fiyat), `${y.ad} – ${trSayi(miktar)} ${y.birim} × ₺${trSayi(y.fiyat, 2)}`, id);
  };
  // Üyelere düzenli satış: [üye, yem, miktar, kaç günde bir, ödeme]; Yeşilova'ya araçla götürülür, diğerleri depodan alır
  const duzen: [string, string, number, number, 'cari' | 'pesin'][] = [
    ['u1', 'y1', 19, 10, 'cari'], ['u2', 'y1', 11, 10, 'cari'], ['u3', 'y1', 9, 10, 'cari'], ['u4', 'y1', 6, 10, 'pesin'], ['u6', 'y1', 14, 10, 'cari'],
    ['u8', 'y1', 7, 10, 'cari'], ['u10', 'y1', 12, 10, 'cari'], ['u12', 'y1', 10, 10, 'cari'], ['u6', 'y2', 8, 20, 'cari'], ['u12', 'y2', 6, 20, 'cari'],
    ['u2', 'y3', 3, 15, 'cari'], ['u10', 'y3', 3, 15, 'cari'], ['u6', 'y4', 500, 30, 'cari'], ['u7', 'y5', 2, 15, 'pesin'], ['u5', 'y1', 4, 15, 'cari'],
  ];
  const sonOfset = Math.round((T.getTime() - B.getTime()) / 86400000) - 1;
  duzen.forEach(([u, y, m, aralik, odeme], i) => { for (let o = 2 + ((i * 3) % aralik); o <= sonOfset; o += aralik) sat(g(B, o), u, y, m, odeme, yesilova.has(u) ? 'arac' : 'depo'); });
  // Zeynep Aydın geçen ay çok aldı ve avans çekti: borçlu üye örneği
  sat(g(A1, 8), 'u11', 'y5', 60, 'cari', 'arac'); sat(g(A1, 14), 'u11', 'y1', 20, 'cari', 'arac');
  sat(isoD(T), 'u2', 'y1', 5, 'cari', 'arac');
  // Geçen ayın son günü sayım: 2 torba eksik çıktı
  const sonGun = g(A2, -1), sz = new Date(new Date(sonGun + 'T00:00:00').getTime() + 18 * 3600_000).toISOString();
  const say = depoStok(d.hareket, 'y1', { tarih: sonGun, zaman: sz }) - 2;
  d.hareket.push({ id: 'dh' + ++n, yemId: 'y1', tarih: sonGun, tur: 'sayim', miktar: -2, sayilan: say, aciklama: 'Ay sonu sayımı', zaman: sz, iptal: false, olusturanAd: 'Deneme Yöneticisi' });
  // Cari: devreden bakiyeler, aidat, tahsilat, avans
  cr('u3', d.baslangic, 'acilis', -1250, 'Önceki dönemden yem borcu');
  cr('u6', d.baslangic, 'acilis', 2400, 'Önceki dönemden alacak');
  for (let i = 1; i <= 14; i++) cr('u' + i, isoD(A1), 'kesinti', -250, `${A1.getFullYear()} yılı aidatı`);
  cr('u3', g(A1, 4), 'tahsilat', 1000, 'Elden ödedi');
  cr('u8', g(A1, 19), 'avans', -3000, 'Avans');
  cr('u11', g(A1, 21), 'avans', -10000, 'Traktör tamiri için avans');
  ilkOdeme(d, demoKoopVeri(T).sut, T);
  // Sürüm 4.00: götürülecek yemler (bekliyor) – Serkan Yeşilova'ya, Cemal Karapınar'a götürür
  const gonder = (uyeId: string, yemId: string, miktar: number, gun: number, calisan: string | undefined, aciklama?: string) => {
    const y = Y.get(yemId)!;
    d.satis.push({ id: 'dg' + ++n, uyeId, yemId, yemAd: y.ad, birim: y.birim, torbaKg: y.torbaKg, tarih: g(T, gun), miktar, birimFiyat: y.fiyat, tutar: satisTutar(miktar, y.fiyat),
      odeme: 'cari', teslim: 'arac', aciklama, durum: 'bekliyor', olusturanAd: 'Deneme Yöneticisi', zaman: zamanOf(isoD(T), 7), teslimCalisanId: calisan });
  };
  gonder('u1', 'y1', 5, 0, 'c1', 'Ahır kapısına bırakılacak');
  gonder('u2', 'y3', 2, 1, 'c1');
  gonder('u3', 'y1', 8, 0, 'c2');
  gonder('u9', 'y2', 3, 2, undefined);
  return d;
}

/** İki ay önceki sütün ödemesi (geçen ayın 5'inde yapılmış): örnek süt ve o güne kadarki cari kayıtlarla hesaplanır */
function ilkOdeme(d: ParaDurum, sut: KoopSut[], T: Date) {
  const B = new Date(d.baslangic + 'T00:00:00'), bAy = ayAnahtar(B), odemeGun = isoD(addDays(new Date(T.getFullYear(), T.getMonth() - 1, 1), 4));
  const fB = demoSutFiyatlari(T)[bAy] ?? 18.5;
  const kg = new Map<string, number>();
  for (const s of sut) if (s.tarih.startsWith(bAy) && s.tarih >= d.baslangic) kg.set(s.uyeId, (kg.get(s.uyeId) ?? 0) + s.kg);
  const uyeler = [...new Set([...kg.keys(), ...d.cari.map((c) => c.uyeId)])].sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
  let i = 0;
  for (const u of uyeler) {
    const net = r2(r2((Math.round((kg.get(u) ?? 0) * 10) / 10) * fB) + d.cari.filter((c) => c.uyeId === u && !c.iptal && c.tarih <= odemeGun).reduce((t, c) => t + c.tutar, 0));
    if (net > 0) d.cari.push({ id: 'do' + ++i, uyeId: u, tarih: odemeGun, tur: 'odeme', tutar: -net, aciklama: `${ayAd(B)} süt ödemesi`, zaman: zamanOf(odemeGun, 15), iptal: false, olusturanAd: 'Deneme Yöneticisi' });
  }
}

const tarihSart = (t: string) => {
  const b = isoD(today());
  if (t > b) throw hata('İleri bir tarihe kayıt girilemez.');
  if (t < isoD(addDays(today(), -366))) throw hata('Bir yıldan eski tarihe kayıt girilemez.');
  return t;
};
const gerekceSart = (g: string) => { const x = g.trim(); if (x.length < 3) throw hata('İptal gerekçesini yazın.'); return x.slice(0, 200); };
const yemBul = (id: string): KoopYem => { const y = demoYemListesi().find((x) => x.id === id); if (!y) throw hata('Yem bulunamadı.', 'P0002'); return y; };

// ---------------- Tank doluluğu (deneme) ----------------
let tankPaylas = false;
let tankAnlik: { litre: number; kapasite: number; zaman: string } | null = null;
/** Çiftçi tarafı (deneme): "Tank doluluğumu kooperatif görsün" anahtarı; anlik: çiftliğin o anki tank tahmini */
export function demoTankPaylas(acik: boolean, anlik?: { litre: number; kapasite: number }) {
  tankPaylas = acik;
  if (anlik) tankAnlik = { ...anlik, zaman: new Date().toISOString() };
  haber();
}
export const demoTankPaylasiyor = () => tankPaylas;

/** Deneme modunun para kaynağı. sutAl: panelin o anki süt listesi (deneme düzeltmeleri dahil) */
export function demoParaKaynak(sutAl: () => KoopSut[]): ParaKaynak {
  return {
    async depoOzet() { const d = durum(); return depoOzetHesapla(demoYemListesi(), d.hareket, d.kritik, isoD(today())); },
    async hareketler(yemId) { return durum().hareket.filter((h) => h.yemId === yemId).sort((a, b) => b.tarih.localeCompare(a.tarih) || b.zaman.localeCompare(a.zaman)); },
    async hareketEkle(g: HareketGirdi) {
      const d = durum(); yemBul(g.yemId); const tarih = tarihSart(g.tarih);
      const m = r2(g.miktar), acik = g.aciklama?.trim().slice(0, 200) || undefined;
      if (!Number.isFinite(m)) throw hata('Miktarı yazın.');
      const z = simdi();
      let miktar = m, sayilan: number | undefined;
      if (g.tur === 'alis') { if (m <= 0) throw hata('Alış miktarı sıfırdan büyük olmalı.'); }
      else if (g.tur === 'fire') { if (m <= 0) throw hata('Fire miktarı sıfırdan büyük olmalı.'); miktar = -m; }
      else if (g.tur === 'duzeltme') { if (m === 0) throw hata('Düzeltme miktarı sıfır olamaz.'); if (!acik) throw hata('Düzeltmenin nedenini yazın.'); }
      else if (g.tur === 'sayim') { if (m < 0) throw hata('Sayılan miktar eksi olamaz.'); sayilan = m; miktar = r2(m - depoStok(d.hareket, g.yemId, { tarih, zaman: z })); }
      else throw hata('Hareket türü alış, fire, sayım veya düzeltme olmalı.');
      if (g.tur === 'alis' && g.birimMaliyet != null && !(g.birimMaliyet > 0 && g.birimMaliyet < 1e6)) throw hata('Alış fiyatı geçersiz.');
      d.hareket.push({ id: kimlik('dh'), yemId: g.yemId, tarih, tur: g.tur, miktar, sayilan, birimMaliyet: g.tur === 'alis' ? g.birimMaliyet : undefined, aciklama: acik, zaman: z, iptal: false, olusturanAd: 'Deneme Yöneticisi' });
      kaydet();
    },
    async hareketIptal(id, gerekce) {
      const d = durum(), h = d.hareket.find((x) => x.id === id);
      if (!h) throw hata('Kayıt bulunamadı.', 'P0002');
      if (h.iptal) throw hata('Bu kayıt zaten iptal edilmiş.');
      if (h.tur === 'satis' || h.tur === 'iade') throw hata('Satış kaydını Satışlar listesinden iptal edin.');
      const gr = gerekceSart(gerekce);
      Object.assign(h, { iptal: true, iptalGerekce: gr, iptalEdenAd: 'Deneme Yöneticisi', iptalZaman: new Date().toISOString() });
      kaydet();
    },
    async kritik(yemId, k) { const d = durum(); if (k == null) delete d.kritik[yemId]; else d.kritik[yemId] = r2(k); kaydet(); },
    async bekleyenler() { return durum().satis.filter((s) => s.durum === 'bekliyor'); },
    async satislar() { return [...durum().satis].sort((a, b) => b.tarih.localeCompare(a.tarih) || b.zaman.localeCompare(a.zaman)); },
    async sat(g) {
      const d = durum(), y = yemBul(g.yemId);
      if (!y.aktif) throw hata('Bu yem satışta değil. Önce yem listesinde "Satışta" anahtarını açın.');
      if (!(g.miktar > 0 && g.miktar < 1e6)) throw hata('Miktarı yazın.');
      const f = r2(g.birimFiyat || y.fiyat); if (!(f > 0 && f < 1e6)) throw hata('Birim fiyatı yazın.');
      const tarih = tarihSart(g.tarih);
      if (g.odeme === 'cari' && tarih < d.baslangic) throw hata(`Cari ${trTarih(d.baslangic)} tarihinde başlıyor; daha önceki bir tarihe cariye satış yazılamaz.`);
      const miktar = r2(g.miktar), tutar = satisTutar(miktar, f), id = kimlik('ds'), z = simdi(), acik = g.aciklama?.trim().slice(0, 200) || undefined;
      d.satis.push({ id, uyeId: g.uyeId, yemId: y.id, yemAd: y.ad, birim: y.birim, torbaKg: y.torbaKg, tarih, miktar, birimFiyat: f, tutar, odeme: g.odeme, teslim: g.teslim, aciklama: acik, durum: 'teslim', olusturanAd: 'Deneme Yöneticisi', zaman: z });
      d.hareket.push({ id: kimlik('dh'), yemId: y.id, tarih, tur: 'satis', miktar: -miktar, satisId: id, zaman: z, iptal: false, olusturanAd: 'Deneme Yöneticisi' });
      if (g.odeme === 'cari') d.cari.push({ id: kimlik('dc'), uyeId: g.uyeId, tarih, tur: 'yem', tutar: -tutar, aciklama: `${y.ad} – ${trSayi(miktar)} ${y.birim} × ₺${trSayi(f, 2)}`, satisId: id, zaman: z, iptal: false, olusturanAd: 'Deneme Yöneticisi' });
      kaydet();
    },
    async satisIptal(id, gerekce) {
      const d = durum(), s = d.satis.find((x) => x.id === id);
      if (!s) throw hata('Satış bulunamadı.', 'P0002');
      if (s.durum === 'iptal') throw hata('Bu satış zaten iptal edilmiş.');
      const gr = gerekceSart(gerekce), ek = { iptalGerekce: gr, iptalEdenAd: 'Deneme Yöneticisi', iptalZaman: new Date().toISOString() };
      Object.assign(s, { durum: 'iptal', ...ek });
      for (const h of d.hareket) if (h.satisId === id && !h.iptal) Object.assign(h, { iptal: true, ...ek });
      for (const c of d.cari) if (c.satisId === id && !c.iptal) Object.assign(c, { iptal: true, ...ek });
      kaydet();
    },
    async gonder(g) {
      const d = durum(), y = yemBul(g.yemId);
      if (!y.aktif) throw hata('Bu yem satışta değil. Önce yem listesinde "Satışta" anahtarını açın.');
      if (!(g.miktar > 0 && g.miktar < 1e6)) throw hata('Miktarı yazın.');
      const f = r2(g.birimFiyat || y.fiyat); if (!(f > 0 && f < 1e6)) throw hata('Birim fiyatı yazın.');
      const tarih = g.tarih || isoD(today());
      if (tarih < isoD(addDays(today(), -7)) || tarih > isoD(addDays(today(), 60))) throw hata('Teslim gününü bugünden en fazla 60 gün sonrasına yazın.');
      const miktar = r2(g.miktar);
      d.satis.push({ id: kimlik('dg'), uyeId: g.uyeId, yemId: y.id, yemAd: y.ad, birim: y.birim, torbaKg: y.torbaKg, tarih, miktar, birimFiyat: f, tutar: satisTutar(miktar, f), odeme: g.odeme, teslim: 'arac',
        aciklama: g.aciklama?.trim().slice(0, 200) || undefined, durum: 'bekliyor', olusturanAd: 'Deneme Yöneticisi', zaman: simdi(), teslimCalisanId: g.calisanId ?? undefined });
      kaydet();
    },
    async gonderiAta(id, calisanId) {
      const s = durum().satis.find((x) => x.id === id);
      if (!s) throw hata('Kayıt bulunamadı.', 'P0002');
      if (s.durum !== 'bekliyor') throw hata('Bu yem teslim edilmiş veya iptal edilmiş.');
      s.teslimCalisanId = calisanId ?? undefined;
      kaydet();
    },
    async teslimEt(id, foto) { teslimYap(id, 'c0', foto ? await demoFotoSakla(id, foto) : undefined); },
    async finans(): Promise<FinansVeri> {
      const d = durum(), sut = sutAl();
      const s = new Map<string, number>();
      for (const x of sut) if (x.tarih >= d.baslangic && x.kg > 0) { const k = x.uyeId + '|' + x.tarih.slice(0, 7); s.set(k, (s.get(k) ?? 0) + x.kg); }
      // Sürüm 4.11: Excel açılışındaki ayın devir sütü
      for (const x of demoDevirler()) if (x.ay.slice(0, 7) >= d.baslangic.slice(0, 7) && x.kg > 0) { const k = x.uyeId + '|' + x.ay.slice(0, 7); s.set(k, (s.get(k) ?? 0) + x.kg); }
      const c = new Map<string, { toplam: number; adet: number; son: string }>();
      for (const x of d.cari) {
        if (x.iptal) continue;
        const k = x.uyeId + '|' + x.tur, v = c.get(k) ?? { toplam: 0, adet: 0, son: x.tarih };
        v.toplam = r2(v.toplam + x.tutar); v.adet++; if (x.tarih > v.son) v.son = x.tarih; c.set(k, v);
      }
      return {
        baslangic: d.baslangic, baslangicAyarli: d.ayarli,
        cari: [...c].map(([k, v]) => ({ uyeId: k.split('|')[0], tur: k.split('|')[1] as CariSatir['tur'], ...v })),
        sut: [...s].map(([k, kg]) => ({ uyeId: k.split('|')[0], ay: k.split('|')[1], kg: Math.round(kg * 10) / 10 })),
      };
    },
    async cari(uyeId) { return durum().cari.filter((c) => c.uyeId === uyeId).sort((a, b) => a.tarih.localeCompare(b.tarih) || a.zaman.localeCompare(b.zaman)); },
    async cariEkle(tur: CariGirisTur, tarih, aciklama, satirlar) {
      const d = durum(), acik = aciklama.trim().slice(0, 200) || undefined;
      if (!satirlar.length || satirlar.length > 5000) throw hata('Geçersiz liste.');
      if ((tur === 'kesinti' || tur === 'duzeltme') && !acik) throw hata('Açıklama yazın (ör. 2027 aidatı).');
      const t = tur === 'acilis' ? d.baslangic : tarihSart(tarih);
      if (t < d.baslangic) throw hata(`Cari ${trTarih(d.baslangic)} tarihinde başlıyor; daha önceki bir tarihe kayıt girilemez.`);
      const yeni: CariSatir[] = [], z = simdi();
      for (const s of satirlar) {
        const v = r2(s.tutar);
        if (!v || !Number.isFinite(v)) throw hata('Tutarı yazın.');
        if ((tur === 'tahsilat' || tur === 'odeme' || tur === 'avans' || tur === 'kesinti') && v < 0) throw hata('Tutarı eksi işaretsiz yazın.');
        if (tur === 'acilis' && [...d.cari, ...yeni].some((c) => c.uyeId === s.uyeId && c.tur === 'acilis' && !c.iptal))
          throw Object.assign(new Error('duplicate key value violates unique constraint "kooperatif_cari_acilis_tek"'), { code: '23505' });
        yeni.push({ id: kimlik('dc'), uyeId: s.uyeId, tarih: t, tur, tutar: cariIsaret(tur, v), aciklama: acik, zaman: z, iptal: false, olusturanAd: 'Deneme Yöneticisi' });
      }
      d.cari.push(...yeni);
      kaydet();
      return yeni.length;
    },
    async cariIptal(id, gerekce) {
      const d = durum(), c = d.cari.find((x) => x.id === id);
      if (!c) throw hata('Kayıt bulunamadı.', 'P0002');
      if (c.iptal) throw hata('Bu kayıt zaten iptal edilmiş.');
      if (c.tur === 'yem') throw hata("Yem satışını Depo › Satışlar'dan iptal edin; cari satırı da geri alınır.");
      Object.assign(c, { iptal: true, iptalGerekce: gerekceSart(gerekce), iptalEdenAd: 'Deneme Yöneticisi', iptalZaman: new Date().toISOString() });
      kaydet();
    },
    async baslangic(tarih) {
      const d = durum();
      if (!tarih || tarih > isoD(today())) throw hata('Başlangıç tarihi bugünden sonra olamaz.');
      const n = d.cari.filter((c) => !c.iptal && c.tur !== 'acilis' && c.tarih < tarih).length;
      if (n > 0) throw hata(`Bu tarihten önce ${n} hesap kaydı var. Daha erken bir tarih seçin veya o kayıtları iptal edin.`);
      if (d.satis.some((s) => s.durum !== 'iptal' && s.durum !== 'bekliyor' && s.odeme === 'cari' && s.tarih < tarih)) throw hata('Bu tarihten önce cariye yazılmış yem satışı var. Daha erken bir tarih seçin.');
      d.baslangic = tarih; d.ayarli = true;
      for (const c of d.cari) if (c.tur === 'acilis') c.tarih = tarih;
      kaydet();
    },
    async tanklar(): Promise<UyeTank[]> {
      const s = Date.now(), once = (saat: number) => new Date(s - saat * 3600_000).toISOString(), bugun = isoD(today());
      const L: UyeTank[] = [
        { uyeId: 'u2', litre: 640, kapasite: 1000, sonKayit: once(1.5), sonGun: bugun },
        { uyeId: 'u4', litre: 455, kapasite: 500, sonKayit: once(3), sonGun: bugun },
        { uyeId: 'u7', litre: 96, kapasite: 300, sonKayit: once(14), sonGun: isoD(addDays(today(), -1)) },
        { uyeId: 'u10', litre: 410, kapasite: 1500, sonKayit: once(72), sonGun: isoD(addDays(today(), -3)) },
      ];
      if (tankPaylas) L.unshift({ uyeId: 'u1', litre: Math.round(tankAnlik?.litre ?? 870), kapasite: tankAnlik?.kapasite || 1500, sonKayit: tankAnlik?.zaman ?? once(0.5), sonGun: bugun });
      return L;
    },
    async limitler() { return limitAl(); },
    async limitAyarla(uyeId, limit) {
      const d = durum(), l = limitAl();
      if (uyeId && !demoKoopVeri().uyeler.some((u) => u.id === uyeId)) throw hata('Üye bu kooperatifte değil.', 'P0002');
      const v = limit == null ? null : r2(limit);
      if (v != null && (!Number.isFinite(v) || v <= 0 || v >= 1e8)) throw hata('Kredi limiti sıfırdan büyük olmalı (boş bırakılırsa limit yok).');
      if (uyeId) { const u = { ...l.uyeler }; if (v == null) delete u[uyeId]; else u[uyeId] = v; d.limit = { genel: l.genel, uyeler: u }; }
      else d.limit = { genel: v, uyeler: l.uyeler };
      kaydet();
    },
  };
}

/** Deneme kredi limiti (Sürüm 4.56): eski kayıtta yoksa genel ₺15.000 ile başlar */
const limitAl = (): KrediLimit => { const l = durum().limit; return l ? { genel: l.genel, uyeler: { ...l.uyeler } } : { genel: 15000, uyeler: {} }; }

/** Deneme: yemin depo veya satış kaydı var mı (varsa silinmez; veritabanındaki yabancı anahtar kuralı gibi) */
export const demoYemKullaniliyor = (yemId: string) => durum().hareket.some((h) => h.yemId === yemId) || durum().satis.some((x) => x.yemId === yemId);

// ---------------- Yem teslimi (Sürüm 4.00, deneme) ----------------
/** "Teslim edildi": yönetici (c0) her gönderiyi, çalışan yalnız kendisine atananı teslim eder */
function teslimYap(id: string, calisanId: string, foto?: string) {
  const d = durum(), s = d.satis.find((x) => x.id === id);
  if (!s) throw hata('Kayıt bulunamadı.', 'P0002');
  if (calisanId !== 'c0' && s.teslimCalisanId !== calisanId) throw hata('Bu teslim size atanmamış.', '42501');
  if (s.durum === 'teslim') throw hata('Bu yem zaten teslim edilmiş.');
  if (s.durum !== 'bekliyor') throw hata('Bu gönderi iptal edilmiş.');
  if (!foto && calisanId !== 'c0') throw hata('Yemi bıraktığınız yerin fotoğrafını çekin.');
  const tarih = isoD(today()), z = simdi(), ad = demoCalisanAdi(calisanId) ?? 'Deneme Yöneticisi';
  Object.assign(s, { durum: 'teslim', tarih, teslimZaman: z, teslimEdenAd: ad, teslimCalisanId: calisanId === 'c0' ? s.teslimCalisanId ?? 'c0' : calisanId, teslimFoto: foto });
  d.hareket.push({ id: kimlik('dh'), yemId: s.yemId, tarih, tur: 'satis', miktar: -s.miktar, satisId: s.id, zaman: z, iptal: false, olusturanAd: ad });
  if (s.odeme === 'cari') d.cari.push({ id: kimlik('dc'), uyeId: s.uyeId, tarih, tur: 'yem', tutar: -s.tutar, aciklama: `${s.yemAd} – ${trSayi(s.miktar)} ${s.birim} × ₺${trSayi(s.birimFiyat, 2)}`, satisId: s.id, zaman: z, iptal: false, olusturanAd: ad });
  kaydet();
}
export async function demoTeslimEt(id: string, calisanId: string, foto?: Blob) { teslimYap(id, calisanId, foto ? await demoFotoSakla(id, foto) : undefined); }

// ---------------- Teslim fotoğrafları (Sürüm 4.01, deneme) ----------------
// Çekilen fotoğraf küçültülüp bu tarayıcıda saklanır (son 12 fotoğraf); örnek teslimlerde çizim gösterilir.
const FOTO_ANAHTAR = 'agrovia_demo_teslim_foto';
const fotoBellek = new Map<string, string>();
async function dataUrl(b: Blob): Promise<string> {
  if (typeof FileReader === 'undefined') { let s = ''; new Uint8Array(await b.arrayBuffer()).forEach((x) => { s += String.fromCharCode(x); }); return `data:${b.type || 'image/jpeg'};base64,${btoa(s)}`; }
  return new Promise<string>((ok, hata) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => hata(new Error('Fotoğraf okunamadı.')); r.readAsDataURL(b); });
}
async function demoFotoSakla(id: string, foto: Blob): Promise<string> {
  let url: string;
  try { url = await dataUrl(await fotoKucult(new File([foto], 'teslim.jpg', { type: foto.type || 'image/jpeg' }), 640)); } catch { url = await dataUrl(foto); }
  const k = 'demo:' + id;
  fotoBellek.set(k, url);
  try {
    const m = JSON.parse(localStorage.getItem(FOTO_ANAHTAR) ?? '{}') as Record<string, string>;
    m[k] = url;
    const A = Object.keys(m); while (A.length > 12) delete m[A.shift()!];
    localStorage.setItem(FOTO_ANAHTAR, JSON.stringify(m));
  } catch { /* yer yoksa yalnız bu oturumda kalır */ }
  return k;
}
/** Örnek teslim fotoğrafı: ahır kapısının önüne bırakılmış yem torbaları (çizim) */
function ornekFoto(i: number): string {
  const duvar = ['#c98b5a', '#b9a58a', '#9c7b5b'][i % 3], kapi = ['#7a4a2a', '#5f6b4a', '#6b4a3a'][i % 3];
  const torba = (x: number, y: number) => `<g transform="translate(${x} ${y})"><rect width="92" height="54" rx="12" fill="#f3ead8" stroke="#bfae8c" stroke-width="3"/><text x="46" y="33" font-family="sans-serif" font-size="13" font-weight="700" text-anchor="middle" fill="#2f6b3a">SÜT YEMİ</text></g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360"><rect width="480" height="360" fill="#cfe6f5"/><rect y="60" width="480" height="220" fill="${duvar}"/>`
    + `<path d="M0 60 L240 0 L480 60Z" fill="#8b3a2e"/><rect x="170" y="110" width="140" height="170" fill="${kapi}"/><path d="M170 110 L310 280 M310 110 L170 280" stroke="#00000033" stroke-width="6"/>`
    + `<rect y="280" width="480" height="80" fill="#9aa07a"/>${torba(100, 250)}${torba(196, 250)}${torba(292, 250)}${i !== 1 ? torba(148, 204) + torba(244, 204) : ''}`
    + `<text x="16" y="344" font-family="sans-serif" font-size="14" fill="#ffffffcc">Örnek teslim fotoğrafı</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
/** Deneme fotoğrafının adresi (yoksa null) */
export function demoTeslimFoto(k: string): string | null {
  if (k.startsWith('ornek:')) return ornekFoto(Number(k.slice(6)) || 0);
  if (fotoBellek.has(k)) return fotoBellek.get(k)!;
  try { return (JSON.parse(localStorage.getItem(FOTO_ANAHTAR) ?? '{}') as Record<string, string>)[k] ?? null; } catch { return null; }
}

/** Çalışana atanan bekleyen teslimler ve bas gününden beri teslim ettikleri (fiyatsız) */
export function demoGorevlerim(calisanId: string, bas: string): YemGorev[] {
  const U = new Map(demoKoopVeri().uyeler.map((u) => [u.id, u]));
  return durum().satis
    .filter((s) => s.teslimCalisanId === calisanId && (s.durum === 'bekliyor' || (s.durum === 'teslim' && !!s.teslimZaman && s.tarih >= bas)))
    .sort((a, b) => Number(b.durum === 'bekliyor') - Number(a.durum === 'bekliyor') || a.tarih.localeCompare(b.tarih))
    .map((s) => { const u = U.get(s.uyeId); return { id: s.id, uyeId: s.uyeId, uyeAd: u?.ad ?? 'Üye', uyeNo: u?.no, koy: u?.koy, yemAd: s.yemAd, birim: s.birim, torbaKg: s.torbaKg, miktar: s.miktar,
      tarih: s.tarih, durum: s.durum === 'bekliyor' ? 'bekliyor' : 'teslim', teslimZaman: s.teslimZaman, aciklama: s.aciklama }; });
}

/** Deneme çiftliği (örnek kooperatifte u1 olarak bağlı): yolda olan ve son 30 günde teslim edilen kooperatif yemi */
export function demoCiftciTeslimleri(uyeId = 'u1'): CiftciYemTeslim[] {
  const bas = isoD(addDays(today(), -30)), Y = new Map(demoYemListesi().map((y) => [y.id, y]));
  return durum().satis
    .filter((s) => s.uyeId === uyeId && (s.durum === 'bekliyor' || (s.durum === 'teslim' && s.tarih >= bas)))
    .sort((a, b) => Number(b.durum === 'bekliyor') - Number(a.durum === 'bekliyor') || b.tarih.localeCompare(a.tarih) || b.zaman.localeCompare(a.zaman))
    .map((s) => ({ id: s.id, kooperatif: DEMO_KOOP.ad, yemAd: s.yemAd, urun: Y.get(s.yemId)?.urun, birim: s.birim, torbaKg: s.torbaKg, miktar: s.miktar, birimFiyat: s.birimFiyat, tutar: s.tutar,
      odeme: s.odeme, durum: s.durum === 'bekliyor' ? 'bekliyor' : 'teslim', tarih: s.tarih, teslimZaman: s.teslimZaman,
      getiren: s.durum === 'teslim' ? s.teslimEdenAd : demoCalisanAdi(s.teslimCalisanId), teslimFoto: s.durum === 'teslim' ? s.teslimFoto : undefined }));
}
