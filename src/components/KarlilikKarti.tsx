import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Scale } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { kayitBasi, karlilikHesapla } from '../domain/karlilik';
import { fmtD, nf, tl, today } from '../lib/format';
import { Card, Segmented } from './ui';
import type { Hayvan } from '../domain/types';

type Donem = 'ay' | 'yil' | 'omur';
/** Hayvan kartında "Maliyet ve kârlılık" (Bölüm 11.5, 28; Sürüm 3.33). Sınırlı personel görmez. */
export function KarlilikKarti({ a }: { a: Hayvan }) {
  const { veri } = useVeri();
  const [d, setD] = useState<Donem>('yil');
  const T = today();
  const bas = d === 'ay' ? new Date(T.getFullYear(), T.getMonth(), 1) : d === 'yil' ? new Date(T.getFullYear(), 0, 1) : new Date(1990, 0, 1);
  const K = useMemo(() => karlilikHesapla(veri, bas, T).get(a.id), [veri, a.id, d]); // eslint-disable-line react-hooks/exhaustive-deps
  const kb = kayitBasi(veri);
  if (veri.isletme.rol === 'personel' || !K) return null;
  return (
    <Card title="Maliyet ve kârlılık" icon={Scale}>
      <Segmented label="Dönem" value={d} onChange={setD} options={[{ v: 'ay', l: 'Bu ay' }, { v: 'yil', l: 'Bu yıl' }, { v: 'omur', l: 'Yaşam boyu' }]} />
      <div className="kar-net num" style={{ color: K.net >= 0 ? 'var(--ok)' : 'var(--danger)' }}>Net: {K.net >= 0 ? '+' : '−'}{tl(Math.abs(K.net), 0)}</div>
      {K.kalemler.length ? <div className="glist">
        {K.kalemler.map((k) => (
          <div key={k.ad} className="grow statik kar-satir">
            <span className="g2"><b>{k.ad}</b><small>{k.tur === 'dogrudan' ? 'Doğrudan' : 'Paylaştırılmış'}{k.not ? ' • ' + k.not : ''}</small></span>
            <span className="g3 num" style={{ color: k.tutar >= 0 ? 'var(--ok)' : 'var(--danger)' }}>{k.tutar >= 0 ? '+' : '−'}{tl(Math.abs(k.tutar), 0)}</span>
          </div>
        ))}
      </div> : <p className="muted" style={{ margin: '8px 0 0' }}>Bu dönemde hesaplanacak kayıt yok.</p>}
      <p className="muted" style={{ margin: '8px 0 0', fontSize: 14 }}>Tahminidir; finans kayıtlarını değiştirmez. {K.gun ? `${nf(K.gun)} gün hesaba katıldı${d === 'omur' && kb ? ` (kayıtların başladığı ${fmtD(kb)} tarihinden beri)` : ''}. ` : ''}Genel giderler (işçilik, elektrik…) dağıtılmaz. Tüm hayvanlar: <Link to="/rapor?r=karlilik">Raporlar › Kârlılık</Link>.</p>
    </Card>
  );
}
