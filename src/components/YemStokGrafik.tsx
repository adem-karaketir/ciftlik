import { useMemo } from 'react';
import { stokGecmisi } from '../domain/stok';
import type { YemHareket } from '../domain/types';
import { addDays, fmtD, fmtDs, kgS, nf, today } from '../lib/format';
import { XYChart, type Seri } from './charts/XYChart';

const GUN = 30;

/** Sürüm 4.63: yem detayında son 30 günün stok grafiği (her günün sonundaki kg) ve en az stok çizgisi.
 *  Tüketim satırları veritabanından son 35 gün yüklendiği için 30 gün güvenle hesaplanır. */
export function YemStokGrafik({ feedId, stokKg, hareketler, minKg }: { feedId: string; stokKg: number; hareketler: YemHareket[]; minKg?: number }) {
  const T = today();
  const G = useMemo(() => stokGecmisi(stokKg, hareketler, feedId, GUN, T), [stokKg, hareketler, feedId, T.getTime()]); // eslint-disable-line react-hooks/exhaustive-deps
  const toplam = useMemo(() => {
    const bas = addDays(T, -(GUN - 1)).getTime(), son = T.getTime();
    let alim = 0, tuketim = 0, diger = 0;
    for (const h of hareketler) {
      const t = h.d.getTime();
      if (h.feedId !== feedId || t < bas || t > son) continue;
      if (h.tur === 'alim') alim += h.kg; else if (h.tur === 'tuketim') tuketim -= h.kg; else diger += h.kg;
    }
    return { alim, tuketim, diger };
  }, [hareketler, feedId, T.getTime()]); // eslint-disable-line react-hooks/exhaustive-deps
  const lab = G.map((x) => fmtDs(x.d));
  const seriler: Seri[] = [{ ad: 'Stok', renk: '--info', veri: G.map((x) => x.kg), basamak: true, kalinlik: 2.5 }];
  if (minKg && minKg > 0) seriler.push({ ad: 'En az stok', renk: '--warn', veri: G.map(() => minKg), kalinlik: 1.5 });
  const hepsiAyni = G.every((x) => x.kg === G[0].kg);
  return (
    <div data-test="yem-stok-grafik">
      <div className="lbl-ara">Son {GUN} gün stok</div>
      <XYChart etiket={`Son ${GUN} gün stok (kg)`} xEtiketleri={lab} yBicim={(v) => nf(v)} sifirdan yukseklik={170} lejant={seriler.length > 1}
        seriler={seriler} ipucu={(i) => <><b>{fmtD(G[i].d)}</b><br />Gün sonu stok: {kgS(G[i].kg)} kg{minKg ? <><br />En az: {kgS(minKg)} kg</> : null}</>} />
      <small className="muted" data-test="yem-stok-ozet">
        {hepsiAyni && !toplam.alim && !toplam.tuketim && !toplam.diger
          ? `Son ${GUN} günde stok değişmedi.`
          : [`${GUN} gün önce ${kgS(G[0].kg)} kg → bugün ${kgS(G[G.length - 1].kg)} kg`,
            toplam.alim ? `alım ${toplam.alim > 0 ? '+' : '−'}${kgS(Math.abs(toplam.alim))} kg` : '',
            toplam.tuketim ? `tüketim −${kgS(toplam.tuketim)} kg` : '',
            toplam.diger ? `sayım/fire/iade ${toplam.diger > 0 ? '+' : '−'}${kgS(Math.abs(toplam.diger))} kg` : ''].filter(Boolean).join(' • ')}
      </small>
    </div>
  );
}
