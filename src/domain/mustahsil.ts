/**
 * Ay sonu müstahsil dökümü (Sürüm 5.22). Üyenin o ayki brüt süt bedeli, kesintileri ve neti; muhasebeci makbuzları bu listeden
 * keser, liste makbuzun yerine geçmez. Süt ve fiyat, ödeme listesiyle aynı kaynaktan (FinansVeri) hesaplanır.
 * Oranları kooperatif yazar; Agrovia oran önermez. Kesinti kuruşa yuvarlanır ve brüt tutar üzerinden hesaplanır.
 */
import { r2 } from '../lib/format';
import type { KoopUye } from './kooperatif';
import { aySutTutar, type FinansVeri } from './koopPara';

export type KesintiTur = 'stopaj' | 'bagkur' | 'borsa';
export type Oranlar = Record<KesintiTur, number>;
export const KESINTILER: { k: KesintiTur; ad: string }[] = [{ k: 'stopaj', ad: 'Stopaj' }, { k: 'bagkur', ad: 'Bağ-Kur' }, { k: 'borsa', ad: 'Borsa payı' }];
export const ORAN_UST = 20;
/** ay: 'YYYY-MM'; kayıt yazıldığı aydan başlayarak geçerlidir */
export interface OranKaydi extends Oranlar { ay: string }
export interface BagkurKaydi { uyeId: string; ay: string; yok: boolean }

/** Cari satırının açıklaması; veritabanındaki tekrar koruması (88. dosya) bu başlangıca bakar */
export const mustahsilAciklama = (ayAdi: string) => `Müstahsil kesintisi – ${ayAdi}`;

/** Ayın oranı: o ay veya daha önce yazılmış en son oran; hiç yazılmamışsa null */
export function ayOrani(L: readonly OranKaydi[], ay: string): OranKaydi | null {
  return L.reduce<OranKaydi | null>((s, o) => (o.ay <= ay && (!s || o.ay > s.ay) ? o : s), null);
}
/** O ay Bağ-Kur kesilmeyecek üyeler */
export function bagkurKesilmeyen(L: readonly BagkurKaydi[], ay: string): Set<string> {
  const m = new Map<string, BagkurKaydi>();
  for (const b of L) if (b.ay <= ay && (m.get(b.uyeId)?.ay ?? '') < b.ay) m.set(b.uyeId, b);
  return new Set([...m.values()].filter((b) => b.yok).map((b) => b.uyeId));
}

export interface DokumSatiri extends Oranlar {
  uye: KoopUye; kg: number; sut: number; prim: number; brut: number; kesinti: number; net: number;
  bagkurYok: boolean;
  /** cariye işlenmiş kesinti (artı sayı); işlenmediyse null */
  cari: number | null;
  /** süt, fiyat veya oran sonradan değişmiş: carideki tutar listeden farklı */
  farkli: boolean;
}
export interface Dokum { satirlar: DokumSatiri[]; toplam: Oranlar & { kg: number; sut: number; prim: number; brut: number; kesinti: number; net: number }; islenecek: DokumSatiri[]; farkli: number }

/**
 * prim: cariye işlenmiş kalite primi (kesintiyse eksi); makbuzdaki brüt tutara girer. cari: o ayın işlenmiş müstahsil kesintileri (eksi tutar).
 * fiyat yoksa boş liste döner. O ay sütü olan ya da kesintisi işlenmiş üyeler listelenir.
 */
export function mustahsilDokumu(uyeler: readonly KoopUye[], f: FinansVeri, fiyat: number | undefined, ay: string, oran: Oranlar | null, kesilmeyen: ReadonlySet<string>,
  prim: ReadonlyMap<string, number>, cari: ReadonlyMap<string, number>): Dokum {
  const kgM = new Map<string, number>();
  for (const s of f.sut) if (s.ay === ay) kgM.set(s.uyeId, Math.round(((kgM.get(s.uyeId) ?? 0) + s.kg) * 10) / 10);
  const satirlar = !(fiyat && fiyat > 0) ? [] : uyeler.filter((u) => (kgM.get(u.id) ?? 0) > 0 || cari.has(u.id)).map((u): DokumSatiri => {
    const kg = kgM.get(u.id) ?? 0, sut = aySutTutar(kg, fiyat) ?? 0, p = kg > 0 ? prim.get(u.id) ?? 0 : 0, brut = r2(sut + p), yok = kesilmeyen.has(u.id);
    const kes = (k: KesintiTur) => (oran && brut > 0 && !(k === 'bagkur' && yok) ? r2(brut * oran[k] / 100) : 0);
    const stopaj = kes('stopaj'), bagkur = kes('bagkur'), borsa = kes('borsa'), kesinti = r2(stopaj + bagkur + borsa);
    const c = cari.has(u.id) ? r2(-cari.get(u.id)!) : null;
    return { uye: u, kg, sut, prim: p, brut, stopaj, bagkur, borsa, kesinti, net: r2(brut - kesinti), bagkurYok: yok, cari: c, farkli: c != null && Math.abs(c - kesinti) > 0.004 };
  }).sort((a, b) => a.uye.no.localeCompare(b.uye.no, 'tr', { numeric: true }));
  const t = (k: 'sut' | 'prim' | 'brut' | 'kesinti' | 'net' | KesintiTur) => r2(satirlar.reduce((a, s) => a + s[k], 0));
  return {
    satirlar, islenecek: satirlar.filter((s) => s.cari == null && s.kesinti > 0), farkli: satirlar.filter((s) => s.farkli).length,
    toplam: { kg: Math.round(satirlar.reduce((a, s) => a + s.kg, 0) * 10) / 10, sut: t('sut'), prim: t('prim'), brut: t('brut'), stopaj: t('stopaj'), bagkur: t('bagkur'), borsa: t('borsa'), kesinti: t('kesinti'), net: t('net') },
  };
}
