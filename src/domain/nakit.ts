import { r2 } from '../lib/format';
import { aralikta, ggListesi, ggOzet, type GGKaynaklar, type GGSatir } from './gelirGider';
import type { Aralik } from './rapor';

/**
 * Nakit akışı (Bölüm 11.4; Sürüm 4.78): yalnız gerçekten el değiştiren para.
 * Kooperatif hesabına yazılan kalemler (süt teslimatı, kooperatiften alınan yem, kesinti) nakit değildir; kooperatifle
 * nakit yalnız caride "Tahsilat" ve "Ödeme" kaydıyla oluşur. Diğer gelir ve giderlerin ödeme durumu tutulmadığı için
 * kayıt gününde ödendiği kabul edilir.
 */
export const KOOPTEN = 'Kooperatiften alınan para';
export const KOOPA = 'Kooperatife ödenen para';

/** Kalem para olarak değil, kooperatif hesabına mı yazıldı? */
export const hesabaYazildi = (s: GGSatir): boolean =>
  s.kaynak === 'sut' || s.kaynak === 'kesinti' || s.kategori === 'Kooperatif kesintileri' || (s.kaynak === 'yem' && s.tedarikci === 'Kooperatif');

/** Kasaya/bankaya giren ve çıkan para; yeniden eskiye. Giren 'gelir', çıkan 'gider' olarak tutulur. */
export function nakitListesi(v: GGKaynaklar): GGSatir[] {
  const L = ggListesi(v).filter((s) => !hesabaYazildi(s));
  for (const k of v.koop) {
    if (k.iptal || k.tersId || (k.tur !== 'tahsil' && k.tur !== 'odeme') || !k.tutar) continue;
    // Caride eksi tutar alacağımızı azaltır: para bize gelmiştir
    const giren = k.tutar < 0;
    L.push({ id: 'cari:' + (k.uid ?? k.id), d: k.d, tur: giren ? 'gelir' : 'gider', kategori: giren ? KOOPTEN : KOOPA, tutar: r2(Math.abs(k.tutar)), ac: k.ac, kaynak: 'kesinti', otomatik: true, tedarikci: 'Kooperatif', isDemo: k.isDemo });
  }
  return L.sort((a, b) => b.d.getTime() - a.d.getTime());
}

export interface NakitAy { ay: Date; giren: number; cikan: number; net: number; /** dönem başından bu ayın sonuna kadar toplam net */ biriken: number }
export interface NakitRapor {
  liste: GGSatir[]; giren: number; cikan: number; net: number; girenK: [string, number][]; cikanK: [string, number][]; aylar: NakitAy[];
  /** Kârdan nakde: netKar − hesabaGelir + hesabaGider + koopten − koopa = net */
  kopru: { netKar: number; hesabaGelir: number; hesabaGider: number; koopten: number; koopa: number };
}

export function nakitRaporu(v: GGKaynaklar, A: Aralik): NakitRapor {
  const liste = aralikta(nakitListesi(v), A.bas, A.bit), o = ggOzet(liste);
  const gg = aralikta(ggListesi(v), A.bas, A.bit), hesap = ggOzet(gg.filter(hesabaYazildi));
  const aylar: NakitAy[] = [];
  for (let m = new Date(A.bas.getFullYear(), A.bas.getMonth(), 1), t = 0; m <= A.bit; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
    const x = ggOzet(liste.filter((s) => s.d.getFullYear() === m.getFullYear() && s.d.getMonth() === m.getMonth()));
    t = r2(t + x.net);
    aylar.push({ ay: m, giren: x.gelir, cikan: x.gider, net: x.net, biriken: t });
  }
  const kat = (K: [string, number][], ad: string) => K.find(([k]) => k === ad)?.[1] ?? 0;
  return { liste, giren: o.gelir, cikan: o.gider, net: o.net, girenK: o.gelirK, cikanK: o.giderK, aylar,
    kopru: { netKar: ggOzet(gg).net, hesabaGelir: hesap.gelir, hesabaGider: hesap.gider, koopten: kat(o.gelirK, KOOPTEN), koopa: kat(o.giderK, KOOPA) } };
}
