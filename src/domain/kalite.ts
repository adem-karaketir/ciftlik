/**
 * Sürüm 4.17: süt kalitesi ve kalite primi (Bölüm 43; rakip/pazar raporu madde 5).
 * Kooperatif üyelerin süt tahlillerini (yağ %, protein %, somatik hücre bin/ml, bakteri bin kob/ml) girer.
 * Ayın kalitesi o aydaki tahlillerin ortalamasıdır. Prim/kesinti (₺/L) kooperatifin kurallarıyla hesaplanır:
 *  - yağ ve protein: referansın her 0,1 puan üstü için +₺, altı için −₺;
 *  - somatik hücre ve bakteri: "iyi" sınırı ve altı +₺, "kesinti" sınırının üstü −₺, arası 0.
 * Hesaplanan tutar kooperatif isterse cariye "düzeltme" olarak işlenir (koop_cari_ekle).
 */
export interface KaliteTahlil { uyeId: string; tarih: string; yag?: number; protein?: number; shs?: number; bakteri?: number }

export interface KademeKural { iyi: number; iyiTL: number; sinir: number; kotuTL: number }
export interface KaliteKural { yagRef: number; yagTL: number; proteinRef: number; proteinTL: number; shs: KademeKural; bakteri: KademeKural }

/** Örnek başlangıç değerleri; kooperatif kendi rakamlarını yazar. */
export const VARSAYILAN_KURAL: KaliteKural = {
  yagRef: 3.6, yagTL: 0.1, proteinRef: 3.2, proteinTL: 0.15,
  shs: { iyi: 250, iyiTL: 0.2, sinir: 500, kotuTL: 0.5 },
  bakteri: { iyi: 50, iyiTL: 0.2, sinir: 100, kotuTL: 0.5 },
};

const sayi = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
/** Sunucudan gelen (eksik olabilecek) kuralı tamamlar */
export function kuralNormal(k: unknown): KaliteKural {
  const o = (k && typeof k === 'object' ? k : {}) as Record<string, unknown>;
  const kad = (x: unknown, d: KademeKural): KademeKural => {
    const q = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
    return { iyi: sayi(q.iyi, d.iyi), iyiTL: sayi(q.iyiTL, d.iyiTL), sinir: sayi(q.sinir, d.sinir), kotuTL: sayi(q.kotuTL, d.kotuTL) };
  };
  const V = VARSAYILAN_KURAL;
  return { yagRef: sayi(o.yagRef, V.yagRef), yagTL: sayi(o.yagTL, V.yagTL), proteinRef: sayi(o.proteinRef, V.proteinRef), proteinTL: sayi(o.proteinTL, V.proteinTL),
    shs: kad(o.shs, V.shs), bakteri: kad(o.bakteri, V.bakteri) };
}

/** Kural mantıklı mı; hata metni ya da null */
export function kuralHatasi(k: KaliteKural): string | null {
  if (!(k.yagRef > 0 && k.yagRef < 15) || !(k.proteinRef > 0 && k.proteinRef < 10)) return 'Yağ ve protein referansını yüzde olarak yazın (ör. 3,6).';
  for (const [ad, q] of [['Somatik hücre', k.shs], ['Bakteri', k.bakteri]] as const) {
    if (!(q.iyi >= 0 && q.sinir > q.iyi)) return `${ad}: kesinti sınırı, iyi sınırından büyük olmalı.`;
  }
  if ([k.yagTL, k.proteinTL, k.shs.iyiTL, k.shs.kotuTL, k.bakteri.iyiTL, k.bakteri.kotuTL].some((x) => !(x >= 0 && x < 100))) return 'Prim ve kesinti tutarlarını ₺/L olarak, eksi işaretsiz yazın.';
  return null;
}

export interface KaliteOrt { yag?: number; protein?: number; shs?: number; bakteri?: number; adet: number }
const ort = (L: (number | undefined)[]) => { const v = L.filter((x): x is number => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : undefined; };

/** Bir üyenin verilen aydaki (YYYY-MM) tahlil ortalaması; tahlil yoksa null */
export function ayKalite(L: KaliteTahlil[], uyeId: string, ay: string): KaliteOrt | null {
  const A = L.filter((t) => t.uyeId === uyeId && t.tarih.startsWith(ay));
  if (!A.length) return null;
  return { yag: ort(A.map((t) => t.yag)), protein: ort(A.map((t) => t.protein)), shs: ort(A.map((t) => t.shs)), bakteri: ort(A.map((t) => t.bakteri)), adet: A.length };
}

const r2 = (x: number) => Math.sign(x) * Math.round(Math.abs(x) * 100 + 1e-9) / 100;
const r3 = (x: number) => Math.round(x * 1000) / 1000;
const kademe = (v: number | undefined, q: KademeKural) => (v == null ? 0 : v <= q.iyi ? q.iyiTL : v > q.sinir ? -q.kotuTL : 0);
/** 0,1 puan adımı: 3,84 ile referans 3,6 → 2 adım (yarım adım sayılmaz) */
const adim = (v: number | undefined, ref: number) => (v == null ? 0 : Math.trunc(r3((v - ref) * 10)));

export interface Prim { yag: number; protein: number; shs: number; bakteri: number; toplam: number }
/** ₺/L prim (+) veya kesinti (−) */
export function primHesap(o: KaliteOrt, k: KaliteKural): Prim {
  const p = { yag: r3(adim(o.yag, k.yagRef) * k.yagTL), protein: r3(adim(o.protein, k.proteinRef) * k.proteinTL), shs: kademe(o.shs, k.shs), bakteri: kademe(o.bakteri, k.bakteri) };
  return { ...p, toplam: r3(p.yag + p.protein + p.shs + p.bakteri) };
}

export type KaliteDurum = 'iyi' | 'orta' | 'kotu';
export const kademeDurum = (v: number | undefined, q: KademeKural): KaliteDurum | undefined => (v == null ? undefined : v <= q.iyi ? 'iyi' : v > q.sinir ? 'kotu' : 'orta');

/** Aylık prim tutarı (₺): ₺/L × ayın sütü (L), kuruşa yuvarlanır */
export const primTutar = (primKg: number, kg: number) => r2(primKg * kg);

/** Cariye işlenen satırın açıklaması; aynı ay iki kez işlenmesin diye bununla aranır */
export const primAciklama = (ayAdi: string) => `Kalite primi – ${ayAdi}`;
