/** Süt düşüşü uyarısı (Sürüm 4.91): Süt sayfasında bütün düşenler, hayvan kartında yalnız o inek */
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { TrendingDown } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { hayvanAdi } from '../domain/kupeOku';
import { DUSUS_BAK, dususYazi, SURU_BAK, suruYazi, sutDususleri } from '../domain/sutDusus';
import { Note } from './ui';

export function SutDususNotu({ hayvanId }: { hayvanId?: string }) {
  const { veri } = useVeri();
  const d = useMemo(() => sutDususleri(veri.inekSut, veri.hayvanlar, veri.isletme.ayar), [veri.inekSut, veri.hayvanlar, veri.isletme.ayar]);
  if (hayvanId) {
    const x = d.inekler.find((i) => i.a.id === hayvanId);
    return x ? <Note ton={x.acil ? 'danger' : 'warn'} icon={TrendingDown}><b>Sütü düştü.</b> {dususYazi(x)} {DUSUS_BAK}</Note> : null;
  }
  return <>
    {d.suru && <Note ton="warn" icon={TrendingDown}><b>Sürü genelinde süt düştü.</b> {suruYazi(d.suru)} {SURU_BAK}</Note>}
    {d.inekler.length > 0 && <Note ton="warn" icon={TrendingDown}>
      <b>Sütü düşen inekler</b>
      {d.inekler.map((x) => <span key={x.a.id} style={{ display: 'block', marginTop: 6 }}><Link to={'/hayvanlar/' + x.a.id}>{hayvanAdi(x.a)}</Link>: {dususYazi(x)}</span>)}
    </Note>}
  </>;
}
