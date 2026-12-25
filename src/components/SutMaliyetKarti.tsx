/** Bir litre sütün maliyeti (Sürüm 5.24): ana panel kartı. Yalnız işletme sahibi ve yönetici görür. */
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, Droplet } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { enCokDegisen, gosterilecekAy, maliyetAylari, oncekiAy, type AyMaliyet } from '../domain/sutMaliyet';
import { ayAd, nf, tl } from '../lib/format';
import { Card } from './ui';

export function useSutMaliyet() {
  const { veri } = useVeri();
  const gorur = veri.isletme.rol !== 'personel';
  return useMemo(() => {
    const L = gorur ? maliyetAylari(veri) : [], x = gosterilecekAy(L);
    return { L, x, once: x && oncekiAy(L, x) };
  }, [veri, gorur]);
}
export const kucuk = (s: string) => s.toLocaleLowerCase('tr-TR');
export const ayYazi = (x: AyMaliyet) => ayAd(x.ay) + (x.bitmis ? '' : ' (ay bitmedi)');

/** Satış fiyatının ne kadarı masraf, ne kadarı kalan */
export function MaliyetCubugu({ x }: { x: AyMaliyet }) {
  if (!x.fiyat || !x.maliyet) return null;
  const o = Math.min(100, (x.maliyet / x.fiyat) * 100);
  return <div className={'sml-cubuk' + (x.maliyet > x.fiyat ? ' zarar' : '')} role="img" aria-label={`Satış fiyatının yüzde ${nf((x.maliyet / x.fiyat) * 100)} kadarı masraf`}><i style={{ width: o + '%' }} /></div>;
}

export function MaliyetUclu({ x }: { x: AyMaliyet }) {
  return (
    <dl className="sm-uc num">
      <div><dt>Mal oluyor</dt><dd>{tl(x.maliyet!)}</dd></div>
      <div><dt>Satıyorsunuz</dt><dd>{x.fiyat ? tl(x.fiyat) : 'Yazılmamış'}</dd></div>
      {x.kalan != null && <div className={x.kalan < 0 ? 'eksi' : 'arti'}><dt>{x.kalan < 0 ? 'Zarar' : 'Kalan'}</dt><dd>{tl(Math.abs(x.kalan))}</dd></div>}
    </dl>
  );
}

export function SutMaliyetKarti() {
  const nav = useNavigate();
  const { x, once } = useSutMaliyet();
  if (!x || x.durum === 'sutYok' || x.durum === 'gecmisYok') return null;
  if (x.durum === 'yemYok') return (
    <Card title="Bir litre sütün maliyeti" icon={Droplet}>
      <p className="muted" style={{ marginTop: 0 }}>Maliyeti hesaplamak için ineklerin ne yediği ve yemin fiyatı gerekiyor.</p>
      <button className="btn" onClick={() => nav('/yem')}>Yem ve rasyonu gir</button>
    </Card>
  );
  const fark = once?.maliyet != null ? x.maliyet! - once.maliyet : null, en = once && enCokDegisen(x, once);
  return (
    <Card title="Bir litre sütün maliyeti" icon={Droplet} className="sm-kart">
      <p className="muted sm-ay">{ayYazi(x)}</p>
      <MaliyetUclu x={x} />
      <MaliyetCubugu x={x} />
      <p className="sm-not">{fark == null ? `En büyük masraf: ${kucuk(x.kalemler[0].ad)}, litrede ${tl(x.kalemler[0].litre)}.`
        : Math.abs(fark) < 0.1 ? 'Maliyet önceki ayla aynı.'
        : `Önceki aydan ${tl(Math.abs(fark))} ${fark > 0 ? 'fazla' : 'az'}.${en ? ` En çok değişen: ${kucuk(en.ad)}.` : ''}`}</p>
      <button className="linkbtn" onClick={() => nav('/maliyet')}>Neye ne gidiyor?<ChevronRight aria-hidden /></button>
    </Card>
  );
}
