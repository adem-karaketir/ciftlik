/**
 * Ana panel kart düzeni (Sürüm 3.23): kullanıcı kartları taşır, sütun değiştirir, gizler.
 * Telefon (tek sütun) ve bilgisayar (sol, orta, dar sağ sütun) düzenleri ayrı saklanır.
 * Sürüm 3.71: "Bugün yapılacaklar" kartı; kart ekle / kaldır (gizli kartlar "Kart ekle" listesinde);
 * sade ilk ekran için hızlı işlemler ve eski "Bugünkü işler" kartı varsayılan olarak kapalı.
 */
export const KARTLAR = ['karsilama', 'bugun', 'hizli', 'isler', 'hava', 'rakamlar', 'sut', 'karne', 'dagilim', 'inek'] as const;
export type KartId = (typeof KARTLAR)[number];
export const KART_AD: Record<KartId, string> = {
  karsilama: 'Karşılama ve ana rakamlar', bugun: 'Bugün yapılacaklar', hizli: 'Hızlı işlem düğmeleri', isler: 'Bugünkü işler / hatırlatmalar', hava: 'Hava durumu', rakamlar: 'Güncel rakamlar',
  sut: 'Süt ve yem grafiği', karne: 'Aylık karne', dagilim: 'Hayvan dağılımı', inek: 'İnek durumu',
};

/** tel: telefon/tablet (tek sütun); masa: bilgisayar; pano: bilgisayar + Yayla temasının "Geniş ana panel" düğmesi */
export type DuzenTuru = 'tel' | 'masa' | 'pano';
export interface Duzen { kolonlar: KartId[][]; gizli: KartId[] }
export type Duzenler = Partial<Record<DuzenTuru, Duzen>>;
export const KOLON_AD = ['Sol', 'Orta', 'Sağ (dar)'];

export const VARSAYILAN: Record<DuzenTuru, Duzen> = {
  tel: { kolonlar: [['karsilama', 'bugun', 'hava', 'rakamlar', 'sut', 'karne', 'dagilim', 'inek', 'hizli', 'isler']], gizli: ['hizli', 'isler'] },
  masa: { kolonlar: [['karsilama', 'bugun', 'hava', 'sut', 'dagilim', 'hizli', 'isler'], ['rakamlar', 'karne', 'inek'], []], gizli: ['hizli', 'isler'] },
  pano: { kolonlar: [['karsilama', 'bugun', 'sut', 'dagilim', 'hizli', 'isler'], ['hava', 'karne', 'inek'], ['rakamlar']], gizli: ['hizli', 'isler'] },
};
/** Kehribar teması (Sürüm 5.20): kişi kartlarını kendisi dizmediyse sıradaki iş karşılamadan önce gelir; dizdiyse onun sırası geçerlidir */
export const bugunOnde = (tur: DuzenTuru): Duzen => {
  const d = VARSAYILAN[tur];
  return { gizli: [...d.gizli], kolonlar: d.kolonlar.map((k) => (k.includes('bugun') ? ['bugun', ...k.filter((x) => x !== 'bugun')] : [...k])) };
};
const kopya = (d: Duzen): Duzen => ({ kolonlar: d.kolonlar.map((k) => [...k]), gizli: [...d.gizli] });

/** Saklanan düzeni onarır: bilinmeyen kart atılır, tekrar eden tek kalır, yeni eklenen kart varsayılan sütununa eklenir. */
export function duzenNormal(tur: DuzenTuru, ham: unknown): Duzen {
  const v = VARSAYILAN[tur];
  const n = v.kolonlar.length;
  const d = ham as Partial<Duzen> | null | undefined;
  if (!d || !Array.isArray(d.kolonlar)) return kopya(v);
  const gorulen = new Set<string>();
  const kolonlar: KartId[][] = Array.from({ length: n }, (_, i) => (Array.isArray(d.kolonlar![i]) ? d.kolonlar![i] : [])
    .filter((x): x is KartId => (KARTLAR as readonly string[]).includes(x) && !gorulen.has(x) && !!gorulen.add(x)));
  // Fazla sütun (ör. eski biçim) varsa içerikleri son sütuna
  d.kolonlar.slice(n).flat().forEach((x) => { if ((KARTLAR as readonly string[]).includes(x) && !gorulen.has(x)) { gorulen.add(x); kolonlar[n - 1].push(x as KartId); } });
  // Sonradan eklenen kart (ör. 3.71'de "bugun"), varsayılandaki önceki kartın hemen arkasına; bulunamazsa sütunun sonuna
  KARTLAR.forEach((k) => {
    if (gorulen.has(k)) return;
    const i = Math.max(0, v.kolonlar.findIndex((c) => c.includes(k)));
    const V = v.kolonlar[i], L = kolonlar[i];
    let yer = -1;
    for (let j = V.indexOf(k) - 1; j >= 0 && yer < 0; j--) { const x = L.indexOf(V[j]); if (x >= 0) yer = x + 1; }
    if (yer < 0) L.push(k); else L.splice(yer, 0, k);
    gorulen.add(k);
  });
  const gizli = (Array.isArray(d.gizli) ? d.gizli : []).filter((x, i, L): x is KartId => (KARTLAR as readonly string[]).includes(x) && L.indexOf(x) === i);
  return { kolonlar, gizli };
}

const yer = (d: Duzen, id: KartId) => { for (let k = 0; k < d.kolonlar.length; k++) { const s = d.kolonlar[k].indexOf(id); if (s >= 0) return { k, s }; } return null; };

/** Yukarı (-1) / aşağı (+1) taşı; sütunun ucundaysa yerinde kalır */
export function kaydir(d: Duzen, id: KartId, yon: -1 | 1, atla: (x: KartId) => boolean = () => false): Duzen {
  const y = yer(d, id); if (!y) return d;
  const L = d.kolonlar[y.k];
  let h = y.s + yon;
  while (h >= 0 && h < L.length && atla(L[h])) h += yon; // görünmeyen kartın (yetki yok) üzerinden atlanır
  if (h < 0 || h >= L.length) return d;
  const r = kopya(d); [r.kolonlar[y.k][y.s], r.kolonlar[y.k][h]] = [r.kolonlar[y.k][h], r.kolonlar[y.k][y.s]];
  return r;
}

/** Kartı başka bir sütuna (sonuna) veya bir kartın önüne taşır (sürükle-bırak) */
export function tasi(d: Duzen, id: KartId, kolon: number, onune?: KartId | null): Duzen {
  if (onune === id || kolon < 0 || kolon >= d.kolonlar.length) return d;
  const r = kopya(d), y = yer(r, id); if (!y) return d;
  r.kolonlar[y.k].splice(y.s, 1);
  const L = r.kolonlar[kolon], i = onune ? L.indexOf(onune) : -1;
  if (i >= 0) L.splice(i, 0, id); else L.push(id);
  return r;
}

/** Gizli kartı panele ekler: ilk sütunda ilk kartın hemen altına (karşılamanın altı), böylece hemen görünür */
export function kartEkle(d: Duzen, id: KartId): Duzen {
  const r = kopya(d);
  r.gizli = r.gizli.filter((x) => x !== id);
  const y = yer(r, id); if (y) r.kolonlar[y.k].splice(y.s, 1);
  const L = r.kolonlar[0];
  L.splice(Math.min(1, L.length), 0, id);
  return r;
}
export const kartKaldir = (d: Duzen, id: KartId): Duzen => (d.gizli.includes(id) ? d : { ...kopya(d), gizli: [...d.gizli, id] });
export const gizleAc = (d: Duzen, id: KartId): Duzen => ({ ...kopya(d), gizli: d.gizli.includes(id) ? d.gizli.filter((x) => x !== id) : [...d.gizli, id] });
export const ayniMi = (a: Duzen, b: Duzen) => JSON.stringify(a) === JSON.stringify(b);
