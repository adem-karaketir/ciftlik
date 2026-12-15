import { diffDays } from '../lib/format';
import { kupeKisa } from './kupeOku';
import type { GelirGider, Hayvan, KoopHareket, Teslimat, Yem, YemHareket } from './types';

/**
 * Gelir-gider (Bölüm 11; Sürüm 3.32). Elle girilen kayıtlar (finance_entries) ile kaynak kayıtlardan
 * kendiliğinden okunan kalemler tek listede birleşir. Otomatik kalemler ikinci kez yazılmaz; kaynağı
 * değişince (iptal, düzeltme) liste de kendiliğinden değişir. Yem gideri yalnız satın almada oluşur (11.3).
 */
export const GELIR_KATEGORI = ['Süt', 'Hayvan satışı', 'Kesim geliri', 'Gübre', 'Destek/prim', 'Diğer'] as const;
export const GIDER_KATEGORI = ['Yem', 'Veteriner/ilaç', 'Tohumlama', 'Hayvan alımı', 'İşçilik', 'Elektrik/su', 'Yakıt', 'Bakım-onarım', 'Sağım makinesi bakımı', 'Nakliye', 'Kooperatif kesintileri', 'Diğer'] as const;

export type GGKaynak = 'elle' | 'sut' | 'yem' | 'kesinti' | 'tohumlama' | 'ilac' | 'satis' | 'alis';
export const KAYNAK_AD: Record<GGKaynak, string> = {
  elle: 'Elle girildi', sut: 'Süt teslimatı', yem: 'Yem alımı', kesinti: 'Kooperatif carisi', tohumlama: 'Tohumlama kaydı', ilac: 'Tedavi kaydı', satis: 'Hayvan çıkışı', alis: 'Hayvan kaydı (alış)',
};
/** Otomatik kalemin hangi kategoriye düştüğü (mükerrer uyarısı için) */
const OTO_KATEGORI: Partial<Record<string, GGKaynak>> = { Süt: 'sut', Yem: 'yem', 'Kooperatif kesintileri': 'kesinti', Tohumlama: 'tohumlama', 'Veteriner/ilaç': 'ilac', 'Hayvan satışı': 'satis', 'Kesim geliri': 'satis', 'Hayvan alımı': 'alis' };

export interface GGSatir {
  id: string; d: Date; tur: 'gelir' | 'gider'; kategori: string; tutar: number; ac: string;
  kaynak: GGKaynak; otomatik: boolean; hayvanId?: string; tedarikci?: string; isDemo?: boolean;
}

export interface GGKaynaklar { gelirGider: GelirGider[]; teslimatlar: Teslimat[]; koop: KoopHareket[]; yemHareket: YemHareket[]; yemler: Yem[]; hayvanlar: Hayvan[] }

const yuvarla = (n: number) => Math.round(n * 100) / 100;
const etiket = (a: Hayvan) => `${kupeKisa(a.kupe)}${a.isim ? ' ' + a.isim : ''}`;

export function ggListesi(v: GGKaynaklar): GGSatir[] {
  const L: GGSatir[] = v.gelirGider.map((g) => ({ id: g.id, d: g.d, tur: g.tur, kategori: g.kategori, tutar: g.tutar, ac: g.ac ?? '', kaynak: 'elle', otomatik: false, hayvanId: g.hayvanId, tedarikci: g.tedarikci, isDemo: g.isDemo }));
  for (const t of v.teslimatlar) if (t.tutar > 0)
    L.push({ id: 'sut:' + t.id, d: t.d, tur: 'gelir', kategori: 'Süt', tutar: yuvarla(t.tutar), ac: `Süt teslimatı ${Math.round(t.kabulKg)} kg`, kaynak: 'sut', otomatik: true, isDemo: t.isDemo });
  const yemAd = new Map(v.yemler.map((y) => [y.id, y.ad]));
  for (const h of v.yemHareket) {
    if (h.tur !== 'alim' || h.iptal || h.tersId) continue;
    const tutar = h.torba && h.torbaFiyat ? h.torba * h.torbaFiyat : h.kgFiyat ? h.kg * h.kgFiyat : 0;
    if (tutar > 0) L.push({ id: 'yem:' + h.id, d: h.d, tur: 'gider', kategori: 'Yem', tutar: yuvarla(tutar), ac: `Yem alımı – ${yemAd.get(h.feedId) ?? 'yem'}${h.torba ? ` (${h.torba} torba)` : ` (${Math.round(h.kg)} kg)`}`, kaynak: 'yem', otomatik: true, tedarikci: h.tedarikci, isDemo: h.isDemo });
  }
  // Yem alımından kendiliğinden doğan cari satırı (otomatik) zaten yukarıda sayıldı; kaynağı olmayan eski/elle cari yem satırları ayrıca sayılır
  for (const k of v.koop) {
    if (k.iptal || k.tersId) continue;
    if (k.tur === 'kesinti' && k.tutar < 0) L.push({ id: 'kes:' + (k.uid ?? k.id), d: k.d, tur: 'gider', kategori: 'Kooperatif kesintileri', tutar: yuvarla(-k.tutar), ac: k.ac, kaynak: 'kesinti', otomatik: true, isDemo: k.isDemo });
    if (k.tur === 'yem' && !k.otomatik && k.tutar < 0) L.push({ id: 'kyem:' + (k.uid ?? k.id), d: k.d, tur: 'gider', kategori: 'Yem', tutar: yuvarla(-k.tutar), ac: k.ac, kaynak: 'yem', otomatik: true, tedarikci: 'Kooperatif', isDemo: k.isDemo });
  }
  for (const a of v.hayvanlar) {
    for (const o of a.olaylar ?? []) if (o.olay === 'tohumlama' && o.maliyet && o.maliyet > 0)
      L.push({ id: 'toh:' + (o.id ?? a.id + o.tarih.getTime()), d: o.tarih, tur: 'gider', kategori: 'Tohumlama', tutar: yuvarla(o.maliyet), ac: `Tohumlama – ${etiket(a)}${o.boga ? ` (${o.boga})` : ''}`, kaynak: 'tohumlama', otomatik: true, hayvanId: a.id, isDemo: a.isDemo });
    for (const t of a.tedaviler ?? []) if (t.maliyet && t.maliyet > 0)
      L.push({ id: 'ted:' + t.id, d: t.baslangic, tur: 'gider', kategori: 'Veteriner/ilaç', tutar: yuvarla(t.maliyet), ac: `${t.ilac} – ${etiket(a)}`, kaynak: 'ilac', otomatik: true, hayvanId: a.id, isDemo: a.isDemo });
    if (a.alisFiyati && a.alisFiyati > 0 && a.giris === 'Satın alındı')
      L.push({ id: 'alis:' + a.id, d: a.alisTarihi ?? a.dob, tur: 'gider', kategori: 'Hayvan alımı', tutar: yuvarla(a.alisFiyati), ac: `Alış – ${etiket(a)}`, kaynak: 'alis', otomatik: true, hayvanId: a.id, isDemo: a.isDemo });
    if (a.cikis?.tutar && a.cikis.tutar > 0 && (a.yasam === 'Satıldı' || a.yasam === 'Kesildi'))
      L.push({ id: 'cik:' + a.id, d: a.cikis.tarih, tur: 'gelir', kategori: a.yasam === 'Satıldı' ? 'Hayvan satışı' : 'Kesim geliri', tutar: yuvarla(a.cikis.tutar), ac: `${a.yasam === 'Satıldı' ? 'Satış' : 'Kesim'} – ${etiket(a)}`, kaynak: 'satis', otomatik: true, hayvanId: a.id, isDemo: a.isDemo });
  }
  return L.sort((x, y) => y.d.getTime() - x.d.getTime() || (x.otomatik === y.otomatik ? 0 : x.otomatik ? 1 : -1));
}

export interface GGOzet { gelir: number; gider: number; net: number; gelirK: [string, number][]; giderK: [string, number][] }
export function ggOzet(L: GGSatir[]): GGOzet {
  const t = (tur: 'gelir' | 'gider') => { const m = new Map<string, number>(); L.filter((s) => s.tur === tur).forEach((s) => m.set(s.kategori, (m.get(s.kategori) ?? 0) + s.tutar)); return [...m.entries()].sort((a, b) => b[1] - a[1]); };
  const gelirK = t('gelir'), giderK = t('gider');
  const gelir = yuvarla(gelirK.reduce((s, [, v]) => s + v, 0)), gider = yuvarla(giderK.reduce((s, [, v]) => s + v, 0));
  return { gelir, gider, net: yuvarla(gelir - gider), gelirK, giderK };
}

export const aralikta = (L: GGSatir[], bas: Date, bit: Date) => L.filter((s) => s.d >= bas && s.d <= bit);

/**
 * Mükerrer uyarısı (11.3): elle girilen kalem, kendiliğinden gelen bir kalemle aynı kategoride,
 * ±3 gün içinde ve tutarı ±%2 aynıysa o kalem döner.
 */
export function mukerrer(L: GGSatir[], g: { tur: 'gelir' | 'gider'; kategori: string; tutar: number; d: Date }): GGSatir | undefined {
  const k = OTO_KATEGORI[g.kategori];
  return L.find((s) => s.otomatik && s.tur === g.tur && s.kategori === g.kategori && (!k || s.kaynak === k) && Math.abs(diffDays(s.d, g.d)) <= 3 && Math.abs(s.tutar - g.tutar) <= Math.max(1, g.tutar * 0.02));
}

/** Kategori kendiliğinden geliyorsa formda gösterilecek bilgi */
export function otomatikNotu(kategori: string): string | undefined {
  return ({
    Süt: 'Süt geliri, kooperatife yapılan teslimatlardan kendiliğinden yazılır. Teslimat dışında bir süt satışınız yoksa buraya girmeyin.',
    Yem: 'Yem gideri, Yem sayfasındaki alım kaydından kendiliğinden yazılır. Alımı orada girdiyseniz buraya tekrar girmeyin.',
    'Kooperatif kesintileri': 'Kesintiler kooperatif carisinden kendiliğinden gelir.',
    Tohumlama: 'Tohumlama kaydında maliyet girdiyseniz gider kendiliğinden yazılır.',
    'Veteriner/ilaç': 'Tedavi kaydında maliyet girdiyseniz gider kendiliğinden yazılır. Hayvana bağlı olmayan veteriner masrafını buradan girebilirsiniz.',
    'Hayvan satışı': 'Hayvanı "Satıldı" olarak çıkarırken tutar girerseniz gelir kendiliğinden yazılır.',
    'Kesim geliri': 'Hayvanı "Kesildi" olarak çıkarırken tutar girerseniz gelir kendiliğinden yazılır.',
    'Hayvan alımı': 'Satın alınan hayvanın kaydında alış fiyatı girerseniz gider kendiliğinden yazılır.',
  } as Record<string, string>)[kategori];
}
