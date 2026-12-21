/**
 * En ucuz dengeli rasyon (Sürüm 3.69).
 * Elinizdeki yemlerin kg fiyatı ve besin değerleriyle, grubun kuru madde, enerji, protein ve kaba yem
 * ihtiyacını karşılayan en düşük maliyetli rasyonu doğrusal programlama (simplex) ile bulur.
 * Sağmal inekte ihtiyaç hedef süt verimine göre hesaplanır (600 kg inek, %4 yağlı süt).
 */
import type { Yem } from './types';
import type { YemGrubu } from './hayvan';
import { besinDegeri, HEDEF, kmKapasite, MINERAL_ANAHTAR, SUT_IHTIYAC, tabloAnahtari, type BesinDeger } from './besin';

/* ---------- Küçük simplex çözücü ---------- */
export type Kisit = { a: number[]; tur: '<=' | '>=' | '='; b: number };
const EPS = 1e-9;

/** Sürüm 4.57: adım sınırı (çok yemli ve çok kurallı problemde bile yeterli; aşılırsa "hesap tamamlanamadı" denir) */
export const SIMPLEX_ADIM = 3000;
/** min c·x, Ax (≤,≥,=) b, x ≥ 0. Çözüm yoksa null. İki aşamalı simplex, Bland kuralı. */
export function simplex(c: number[], kisitlar: Kisit[]): { x: number[]; deger: number } | null {
  const r = simplexDetay(c, kisitlar);
  return 'x' in r ? r : null;
}
/** Sürüm 4.57: çözüm yoksa nedeni – 'yok' (kurallar birlikte sağlanamıyor) veya 'sinir' (adım sınırı aşıldı) */
export function simplexDetay(c: number[], kisitlar: Kisit[], adim = SIMPLEX_ADIM): { x: number[]; deger: number } | { neden: 'yok' | 'sinir' } {
  const n = c.length;
  // b ≥ 0 olacak şekilde çevir
  const K = kisitlar.map((k) => (k.b < 0 ? { a: k.a.map((v) => -v), tur: (k.tur === '<=' ? '>=' : k.tur === '>=' ? '<=' : '=') as Kisit['tur'], b: -k.b } : k));
  const m = K.length;
  let nSlack = 0, nArt = 0;
  K.forEach((k) => { if (k.tur !== '=') nSlack++; if (k.tur !== '<=') nArt++; });
  const W = n + nSlack + nArt; // değişken sayısı
  const T: number[][] = []; // m satır, W+1 sütun (son sütun b)
  const taban: number[] = [];
  let si = n, ai = n + nSlack;
  const yapay: number[] = [];
  K.forEach((k) => {
    const r = new Array(W + 1).fill(0);
    k.a.forEach((v, j) => { r[j] = v; });
    r[W] = k.b;
    if (k.tur === '<=') { r[si] = 1; taban.push(si); si++; }
    else if (k.tur === '>=') { r[si] = -1; si++; r[ai] = 1; taban.push(ai); yapay.push(ai); ai++; }
    else { r[ai] = 1; taban.push(ai); yapay.push(ai); ai++; }
    T.push(r);
  });
  const pivot = (pr: number, pc: number) => {
    const p = T[pr][pc];
    for (let j = 0; j <= W; j++) T[pr][j] /= p;
    for (let i = 0; i < m; i++) if (i !== pr && Math.abs(T[i][pc]) > EPS) { const f = T[i][pc]; for (let j = 0; j <= W; j++) T[i][j] -= f * T[pr][j]; }
    taban[pr] = pc;
  };
  /** maliyet vektörüyle simplex; izinli: girebilecek sütunlar */
  let sinir = false;
  const coz = (cost: number[], izinli: (j: number) => boolean) => {
    for (let it = 0; it < adim; it++) {
      // indirgenmiş maliyet: c_j − c_B·B⁻¹A_j
      let giren = -1;
      for (let j = 0; j < W; j++) {
        if (!izinli(j) || taban.includes(j)) continue;
        let d = cost[j];
        for (let i = 0; i < m; i++) d -= cost[taban[i]] * T[i][j];
        if (d < -EPS) { giren = j; break; } // Bland: en küçük indeks
      }
      if (giren < 0) return true;
      let cik = -1, en = Infinity;
      for (let i = 0; i < m; i++) if (T[i][giren] > EPS) { const o = T[i][W] / T[i][giren]; if (o < en - EPS || (Math.abs(o - en) <= EPS && taban[i] < taban[cik])) { en = o; cik = i; } }
      if (cik < 0) return false; // sınırsız
      pivot(cik, giren);
    }
    sinir = true;
    return false;
  };
  // Aşama 1: yapay değişkenlerin toplamını sıfırla
  if (yapay.length) {
    const c1 = new Array(W).fill(0); yapay.forEach((j) => { c1[j] = 1; });
    coz(c1, () => true);
    if (sinir) return { neden: 'sinir' };
    const kalan = yapay.reduce((t, j) => { const i = taban.indexOf(j); return t + (i >= 0 ? T[i][W] : 0); }, 0);
    if (kalan > 1e-7) return { neden: 'yok' };
    // tabanda sıfır değerli yapay kalırsa dışarı al
    for (let i = 0; i < m; i++) if (yapay.includes(taban[i])) { const j = [...Array(n + nSlack).keys()].find((j) => Math.abs(T[i][j]) > EPS); if (j != null) pivot(i, j); }
  }
  const c2 = new Array(W).fill(0); c.forEach((v, j) => { c2[j] = v; });
  if (!coz(c2, (j) => !yapay.includes(j))) return { neden: sinir ? 'sinir' : 'yok' };
  const x = new Array(n).fill(0);
  taban.forEach((j, i) => { if (j < n) x[j] = T[i][W]; });
  return { x, deger: x.reduce((t, v, j) => t + v * c[j], 0) };
}

/* ---------- Rasyon problemi ---------- */
/** Bir yemin günlük en çok miktarı (kg, verildiği hâliyle) – hayvan sağlığı ve yenebilirlik için */
export function ustSinir(y: Pick<Yem, 'ad' | 'grup'>, grup: YemGrubu): number {
  const k = tabloAnahtari(y) ?? '';
  const buyuk = grup === 'Sağmal İnek' || grup === 'Tosun';
  if (MINERAL_ANAHTAR.includes(k)) return 0; // mineral ayrıca verilir
  if (['arpa', 'misir', 'bugday'].includes(k)) return grup === 'Buzağı' ? 0.5 : buyuk ? 4 : 2;
  if (['soya', 'aycicek', 'pamuk'].includes(k)) return grup === 'Buzağı' ? 0.3 : buyuk ? 3 : 1.5;
  if (k === 'kepek') return buyuk ? 3 : 1.5;
  if (k === 'kuruPosa') return buyuk ? 4 : 2;
  if (k === 'yasPosa') return buyuk ? 15 : 6;
  if (k === 'saman') return grup === 'Sağmal İnek' ? 3 : grup === 'Buzağı' ? 0.5 : 8;
  if (['misirSilaj', 'otSilaj', 'yoncaSilaj'].includes(k)) return grup === 'Buzağı' ? 0 : grup === 'Dana' ? 10 : 35;
  if (k === 'buzyem') return grup === 'Buzağı' ? 3 : 4;
  if (k === 'sutyem' || k === 'besiyem') return grup === 'Buzağı' ? 0 : 14;
  return 30;
}

export { kmKapasite };

export type Ihtiyac = 'km' | 'enerji' | 'protein' | 'kaba' | 'ndf';
export interface OptimSonuc {
  /** Sürüm 4.57: 'sinir' – hesap adım sınırına takıldı (çözüm olabilir ama bulunamadı) */
  durum: 'tamam' | 'yok' | 'yem-yok' | 'sinir';
  /** kg / baş / gün (0,1 kg'a yuvarlanmış) */
  kalem: Record<string, number>;
  /** baş başına günlük maliyet (₺) */
  tl: number;
  /** fiyatı veya besin değeri olmadığı, stokta bulunmadığı için kullanılmayan yemler */
  disarida: { id: string; neden: 'fiyat' | 'besin' | 'mineral' | 'stok' }[];
  /** Sürüm 4.50: fiyatı bilinmediği için aynı türdeki yemlerin ortalama fiyatı varsayılan yemler (maliyet yaklaşıktır) */
  tahmini: string[];
  /** Sürüm 4.50: stok en az 7 gün yetecek şekilde kurulamadı; bazı yemlerin stoğu kısa sürede biter */
  kisaStok?: boolean;
  /** çözüm yoksa: karşılanamayan ihtiyaç (bu kısıt gevşetilince çözülüyor) */
  eksik?: Ihtiyac[];
}

/** Fiyatı bilinmeyen yem için varsayılan kg fiyatı (₺): işletmedeki aynı türden yemlerin ortancası, yoksa kaba yaklaşık değer */
const VARSAYILAN_FIYAT: Record<string, number> = { kaba: 4, kesif: 14, diger: 8 };
export function tahminiFiyat(yemler: Yem[], sinif: string): number {
  const L = yemler.filter((y) => y.ortKgFiyat > 0 && besinDegeri(y)?.sinif === sinif).map((y) => y.ortKgFiyat).sort((a, b) => a - b);
  return L.length ? L[Math.floor(L.length / 2)] : VARSAYILAN_FIYAT[sinif] ?? VARSAYILAN_FIYAT.diger;
}

export interface OptimSecenek {
  /** Sürüm 4.50: yalnız stokta olan (kg > 0) yemlerle kur */
  eldeki?: boolean;
  /** Sürüm 4.50: fiyatı bilinmeyen yemi dışarıda bırakma; aynı türün ortalama fiyatıyla hesaba kat */
  fiyatsizTahmin?: boolean;
  /** Sürüm 4.50: eldeki yemlerle kurulurken grubun baş sayısı; her yem stoğu en az minGun yetecek kadar kullanılır */
  basSayisi?: number;
  /** varsayılan 7 gün; bu sınırla çözüm yoksa sınır kaldırılıp yeniden denenir (sonuçta kisaStok: true) */
  minGun?: number;
  /** Sürüm 4.53: aynı stoktan başka hayvanların günlük tüketimi (yem id → kg/gün); tek hayvana öneride 7 gün kuralı bununla birlikte uygulanır */
  digerTuketim?: Record<string, number>;
}

/** En ucuz dengeli rasyon. sutKg yalnız sağmal inekte kullanılır. */
export function enUcuzRasyon(yemler: Yem[], grup: YemGrubu, sutKg = 25, o: OptimSecenek = {}): OptimSonuc {
  const disarida: OptimSonuc['disarida'] = [];
  const tahmini: string[] = [];
  const F: { y: Yem; d: BesinDeger; ust: number; f: number }[] = [];
  for (const y of yemler) {
    const d = besinDegeri(y);
    if (!d) { disarida.push({ id: y.id, neden: 'besin' }); continue; }
    let ust = ustSinir(y, grup);
    if (MINERAL_ANAHTAR.includes(tabloAnahtari(y) ?? '')) { disarida.push({ id: y.id, neden: 'mineral' }); continue; }
    if (o.eldeki && !(y.kg > 0)) { disarida.push({ id: y.id, neden: 'stok' }); continue; }
    let f = y.ortKgFiyat;
    if (!(f > 0)) {
      if (!o.fiyatsizTahmin) { disarida.push({ id: y.id, neden: 'fiyat' }); continue; }
      f = tahminiFiyat(yemler, d.sinif); tahmini.push(y.id);
    }
    // eldeki yemle: her yemi stoğu en az minGun (7) gün yetecek kadar kullan
    if (o.eldeki && (o.basSayisi ?? 0) > 0) ust = Math.min(ust, Math.max(0, Math.floor(((y.kg / (o.minGun ?? 7) - (o.digerTuketim?.[y.id] ?? 0)) / (o.basSayisi ?? 1)) * 10) / 10)); // 0,1 kg'a aşağı yuvarlanır ki sonuçtaki yukarı yuvarlama sınırı aşmasın
    if (ust > 0) F.push({ y, d, ust, f });
  }
  if (!F.length) return { durum: 'yem-yok', kalem: {}, tl: 0, disarida, tahmini };
  const a = F.map((f) => f.d.km / 100), nel = F.map((f) => f.d.nel), hp = F.map((f) => f.d.hp), kaba = F.map((f) => (f.d.sinif === 'kaba' ? 1 : 0)), ndf = F.map((f) => f.d.ndf);
  const h = HEDEF[grup], S = SUT_IHTIYAC;
  const sagmal = grup === 'Sağmal İnek';
  const kurallar = (haric?: Ihtiyac): Kisit[] => {
    const K: Kisit[] = [];
    const km = sagmal ? [kmKapasite(sutKg) - 1.5, kmKapasite(sutKg) + 1.5] : h.km;
    // küçük pay: 0,1 kg yuvarlamadan sonra da alt sınırın altına düşmesin
    if (haric !== 'km') { K.push({ a: [...a], tur: '>=', b: km[0] + 0.15 }); }
    K.push({ a: [...a], tur: '<=', b: km[1] }); // yiyebileceğinden fazlası hiçbir zaman verilmez
    if (haric !== 'enerji') {
      if (sagmal) K.push({ a: a.map((v, i) => v * nel[i]), tur: '>=', b: S.yasamaNel + S.kgSutNel * sutKg + 0.5 });
      else K.push({ a: a.map((v, i) => v * (nel[i] - h.nel[0] - 0.05)), tur: '>=', b: 0 });
    }
    K.push({ a: a.map((v, i) => v * (nel[i] - h.nel[1] + 0.05 - (sagmal ? 0.1 : 0))), tur: '<=', b: 0 });
    if (haric !== 'protein') {
      if (sagmal) K.push({ a: a.map((v, i) => v * hp[i] * 10), tur: '>=', b: S.yasamaHp + S.kgSutHp * sutKg + 15 });
      else K.push({ a: a.map((v, i) => v * (hp[i] - h.hp[0] - 0.2)), tur: '>=', b: 0 });
    }
    K.push({ a: a.map((v, i) => v * (hp[i] - h.hp[1] + 0.2 - (sagmal ? 0.5 : 0))), tur: '<=', b: 0 });
    if (haric !== 'kaba') K.push({ a: a.map((v, i) => v * (kaba[i] - (h.kaba[0] + 1) / 100)), tur: '>=', b: 0 });
    if (h.kaba[1] < 100) K.push({ a: a.map((v, i) => v * (kaba[i] - (h.kaba[1] - 1) / 100)), tur: '<=', b: 0 });
    // Sürüm 4.57: lif (NDF) alt ve üst sınırı (% KM; 0,1 kg yuvarlamaya karşı küçük pay)
    if (haric !== 'ndf') {
      K.push({ a: a.map((v, i) => v * (ndf[i] - h.ndf[0] - 0.5)), tur: '>=', b: 0 });
      K.push({ a: a.map((v, i) => v * (ndf[i] - h.ndf[1] + 0.5)), tur: '<=', b: 0 });
    }
    F.forEach((f, i) => { const r = new Array(F.length).fill(0); r[i] = 1; K.push({ a: r, tur: '<=', b: f.ust }); });
    return K;
  };
  const c = F.map((f) => f.f);
  const rd = simplexDetay(c, kurallar());
  if ('neden' in rd && rd.neden === 'sinir') return { durum: 'sinir', kalem: {}, tl: 0, disarida, tahmini };
  const r = 'x' in rd ? rd : null;
  if (!r && o.eldeki && (o.basSayisi ?? 0) > 0) {
    // stok sınırıyla kurulamadı: sınırsız dene; olursa kısa süren stok ayrıca söylenir
    const g = enUcuzRasyon(yemler, grup, sutKg, { ...o, basSayisi: undefined });
    return g.durum === 'tamam' ? { ...g, kisaStok: true } : g;
  }
  if (!r) {
    const eksik = (['protein', 'enerji', 'kaba', 'ndf'] as Ihtiyac[]).filter((k) => simplex(c, kurallar(k)) != null);
    return { durum: 'yok', kalem: {}, tl: 0, disarida, eksik, tahmini };
  }
  const kalem: Record<string, number> = {};
  F.forEach((f, i) => { const v = Math.ceil(r.x[i] * 10 - 0.05) / 10; if (v >= 0.1) kalem[f.y.id] = v; });
  const tl = Object.entries(kalem).reduce((t, [id, kg]) => t + kg * (F.find((f) => f.y.id === id)!.f), 0);
  return { durum: 'tamam', kalem, tl, disarida, tahmini: tahmini.filter((id) => kalem[id]) };
}

export const IHTIYAC_AD: Record<Ihtiyac, string> = { km: 'kuru madde (doyurma)', enerji: 'enerji', protein: 'protein', kaba: 'kaba yem payı', ndf: 'lif (NDF) dengesi' };
export const IHTIYAC_ONERI: Record<Ihtiyac, string> = {
  protein: 'Proteinli bir yem ekleyin veya fiyatını girin (ör. yonca, %19–21 HP süt yemi, soya / ayçiçeği küspesi).',
  enerji: 'Enerjisi yüksek bir yem ekleyin veya fiyatını girin (ör. arpa, mısır, mısır silajı, süt yemi).',
  kaba: 'Kaba yem ekleyin veya fiyatını girin (saman, kuru ot, yonca, silaj).',
  km: 'Daha çok yem çeşidi gerekiyor; kaba yem ekleyin.',
  ndf: 'Lif dengesi tutmuyor: kaba yem çok az ise saman veya kuru ot, rasyon saman ağırlıklıysa daha kaliteli ot, silaj veya kesif yem ekleyin.',
};
/** Sürüm 4.57: adım sınırı aşılınca gösterilen sade mesaj */
export const SINIR_MESAJ = 'Hesap tamamlanamadı (çok fazla yem ve kural var). "Yalnız stokta olan yemler"i açın ya da kullanmadığınız yemleri listeden çıkarıp yeniden deneyin.';
