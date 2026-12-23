/** Sürüm 5.2: ilaçlı sütü inek ölçümlerindekinden az yazılmış günler. Kayıt değişmez; fazlası, gün düzeltilene kadar satılabilir süt sayılmaz */
import { r1 } from '../lib/format';
import type { InekSut } from './inekSut';

/** sunucu: 82. dosyanın sut_ilacli_farklari cevabı (bütün günler); dosya yoksa telefona inen ölçümlerden bulunur */
export function ilacliFarklari(gunler: { tarih: string; ilacli: number }[], olcumler: InekSut[], sunucu: unknown): Map<string, number> {
  const olcum = new Map<string, number>(), F = new Map<string, number>();
  olcumler.forEach((x) => { if (x.ilacli && x.litre) olcum.set(x.tarih, (olcum.get(x.tarih) ?? 0) + x.litre); });
  gunler.forEach((g) => { const f = r1((olcum.get(g.tarih) ?? 0) - g.ilacli); if (f > 0.05) F.set(g.tarih, f); });
  if (Array.isArray(sunucu)) sunucu.forEach((x: { tarih?: unknown; fark_l?: unknown } | null) => { const f = r1(Number(x?.fark_l)); if (typeof x?.tarih === 'string' && f > 0.05) F.set(x.tarih, f); });
  return F;
}
