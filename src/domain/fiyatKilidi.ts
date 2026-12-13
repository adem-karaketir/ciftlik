/**
 * Sürüm 3.95: kooperatife bağlı çiftlikte süt ve yem fiyatını kooperatif belirler (Bölüm 43.5.13 adım 3).
 * Supabase'te bunu 39. veritabanı dosyası yapar; buradaki kurallar onun aynısıdır ve deneme (örnek) modunda,
 * ekran göstergelerinde kullanılır.
 */
import { isoD } from '../lib/format';
import type { KoopYem, KoopYemTur } from './kooperatif';
import type { FiyatKaydi, FiyatKod } from './types';

export const YEM_TUR_KOD: Record<KoopYemTur, FiyatKod> = { sut_yemi: 'sutyem', besi_yemi: 'besiyem', buzagi_yemi: 'buzyem' };
const r2 = (n: number) => Math.round(n * 100) / 100;
const sirala = (L: FiyatKaydi[]) => L.sort((a, b) => a.d.getTime() - b.d.getTime());
const gun = (s: string) => new Date(s + 'T00:00:00');

/**
 * Kooperatif fiyatını listeye yazar: aynı gündeki kaydın yerine geçer; bu tarihten kooperatifin bir sonraki kaydına
 * kadar çiftçinin girdiği fiyatlar kalkar (kooperatif fiyatı geçerli olsun). Bu tarihten önceki geçmiş kalır.
 */
export function koopFiyatYaz(liste: FiyatKaydi[], d: Date, p: number, not: string, kg?: number): FiyatKaydi[] {
  const g = isoD(d);
  const sonraki = liste.filter((e) => e.koop && isoD(e.d) > g).map((e) => isoD(e.d)).sort()[0];
  const L = liste.filter((e) => {
    const x = isoD(e.d);
    return x !== g && !(!e.koop && x > g && (!sonraki || x < sonraki));
  });
  L.push({ d: gun(g), p: r2(p), not, koop: true, ...(kg ? { kg } : {}) });
  return sirala(L);
}

/** Kooperatifin yem listesinden fiyatını belirlediği kalemler (torba fiyatı, satıştaki, türü işaretli) */
export function yemKilitleri(yemler: KoopYem[]): FiyatKod[] {
  return [...new Set(yemler.filter((y) => y.aktif && y.birim === 'torba' && y.urun).map((y) => YEM_TUR_KOD[y.urun!]))];
}

export const AY_ADI = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export const ayEtiket = (d: Date) => `${AY_ADI[d.getMonth()]} ${d.getFullYear()}`;

export type Fiyatlar = Record<FiyatKod, FiyatKaydi[]>;
const imza = (L: FiyatKaydi[]) => L.map((e) => `${isoD(e.d)}:${e.p}:${e.koop ? 1 : 0}:${e.kg ?? ''}:${e.not ?? ''}`).join('|');

/**
 * Bağlı çiftliğin fiyat listesini kooperatifinkiyle eşitler (SQL _koop_uye_fiyat_esitle ile aynı):
 * yem – bugün geçerli fiyat kooperatifinki değilse (fiyatı ya da torba ağırlığı farklıysa) bugünden yazılır; süt – kooperatifin her ay fiyatı ayın 1'inden yazılır,
 * kooperatifin artık olmayan ay fiyatı listeden kalkar. Değişiklik yoksa aynı nesne döner.
 */
export function koopFiyatEsitle(f: Fiyatlar, koop: string, yemler: KoopYem[], sutAy: Record<string, number>, bugun: Date): Fiyatlar {
  const n: Fiyatlar = { ...f };
  const b = isoD(bugun);
  for (const y of yemler) {
    if (!y.aktif || y.birim !== 'torba' || !y.urun) continue;
    const k = YEM_TUR_KOD[y.urun];
    const L = n[k];
    const gecerli = [...L].filter((e) => isoD(e.d) <= b).sort((a, c) => a.d.getTime() - c.d.getTime()).pop();
    const ileri = L.some((e) => !e.koop && isoD(e.d) > b);
    const kg = y.torbaKg || 50;
    if (!gecerli?.koop || gecerli.p !== r2(y.fiyat) || gecerli.kg !== kg || ileri) n[k] = koopFiyatYaz(L, bugun, y.fiyat, `${koop} – ${y.ad}`, kg);
  }
  const aylar = Object.keys(sutAy).filter((a) => /^\d{4}-\d{2}$/.test(a) && sutAy[a] > 0).sort();
  let S = n.sut.filter((e) => !e.koop || aylar.includes(isoD(e.d).slice(0, 7)));
  for (const a of aylar) S = koopFiyatYaz(S, gun(a + '-01'), sutAy[a], `${koop} – ${ayEtiket(gun(a + '-01'))} süt fiyatı`);
  n.sut = S;
  const degisti = (Object.keys(n) as FiyatKod[]).some((k) => imza(n[k]) !== imza(f[k]));
  return degisti ? n : f;
}

/** Fiyat listesinin bugün geçerli kaydı */
export function gecerliKayit(L: FiyatKaydi[], bugun: Date): FiyatKaydi | undefined {
  const b = isoD(bugun);
  return [...L].filter((e) => isoD(e.d) <= b).sort((a, c) => a.d.getTime() - c.d.getTime()).pop();
}

/**
 * Kilitli süt fiyatının hangi aya ait olduğu: kooperatif bu ayın fiyatını henüz açıklamadıysa önceki ayınki geçerlidir.
 * Dönüş: { ay: 'Kasım 2026', bekleyen: 'Aralık' } veya kayıt kooperatifin değilse null.
 */
export function sutAyBilgisi(L: FiyatKaydi[], bugun: Date): { ay: string; bekleyen?: string } | null {
  const e = gecerliKayit(L, bugun);
  if (!e?.koop) return null;
  const ayni = e.d.getFullYear() === bugun.getFullYear() && e.d.getMonth() === bugun.getMonth();
  return { ay: ayEtiket(e.d), bekleyen: ayni ? undefined : AY_ADI[bugun.getMonth()] };
}
