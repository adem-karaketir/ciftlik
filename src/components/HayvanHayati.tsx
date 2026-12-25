/** Kehribar temasının hayvan sayfası parçaları (Sürüm 5.20) */
import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { durumCumlesi, hayatCizgisi, type HayatTuru } from '../domain/hayatCizgisi';
import { rozetler } from '../domain/rozet';
import type { Asi } from '../domain/asi';
import type { Hayvan } from '../domain/types';
import { fmtD, today, yasStr } from '../lib/format';
import { Badge, Card, Segmented } from './ui';

/** Sarı küpe, cins/yaş ve tek cümlelik durum. Cümlede geçmeyen uyarılar rozet olarak kalır */
export function KupeliBaslik({ a, kategori }: { a: Hayvan; kategori: string }) {
  const uyari = rozetler(a, true).filter((r) => ['pulse', 'tag', 'flame'].includes(r.ikon) || r.metin.startsWith('Kesime gitmez'));
  return (
    <div className="kupeli">
      <span className={'kulak-kupe num' + (a.kupeGecici ? ' gecici' : '')}>{a.kupe}</span>
      <h1>{a.isim || a.kupe}</h1>
      <p className="muted">{[a.irk, `${a.irk ? kategori.toLocaleLowerCase('tr-TR') : kategori}, ${yasStr(a.dob)}`].filter(Boolean).join(' ')}</p>
      <p className="kupeli-durum">{durumCumlesi(a)}</p>
      {uyari.length > 0 && a.yasam === 'Aktif' && <div className="badges">{uyari.map((r) => <Badge key={r.metin} ton={r.ton}>{r.metin}</Badge>)}</div>}
    </div>
  );
}

/** Kehribar: kartlar yerine dokununca açılan düz satır; başka temada kart olduğu gibi durur */
export function Acilir({ ac, ad, sag, children }: { ac: boolean; ad: string; sag?: ReactNode; children: ReactNode }) {
  if (!ac) return <>{children}</>;
  return <details className="kh-ac"><summary><span>{ad}</span>{sag != null && <b className="num">{sag}</b>}<ChevronRight aria-hidden /></summary>{children}</details>;
}

const ILK = 8;
type Suz = 'hepsi' | Exclude<HayatTuru, 'diger'>;

export function HayvanHayati({ a, asilar }: { a: Hayvan; asilar: Asi[] }) {
  const [suz, setSuz] = useState<Suz>('hepsi');
  const [tumu, setTumu] = useState(false);
  const hepsi = useMemo(() => hayatCizgisi(a, asilar), [a, asilar]);
  const L = suz === 'hepsi' ? hepsi : hepsi.filter((x) => x.tur === suz);
  const gorunen = tumu ? L : L.slice(0, ILK);
  const beklenen = L.filter((x) => x.gelecek).length;
  return (
    <Card title="Hayatı">
      <div className="hayat-suz"><Segmented label="Hayatından göster" value={suz} onChange={(v) => { setSuz(v); setTumu(false); }} options={[{ v: 'hepsi', l: 'Hepsi' }, { v: 'ureme', l: 'Üreme' }, { v: 'saglik', l: 'Sağlık' }]} /></div>
      {L.length ? <ol className="hayat">
        {gorunen.map((x, i) => (
          <Fragment key={x.k}>
            {beklenen > 0 && i === beklenen && <li className="hayat-bugun"><time className="num">{fmtD(today())}</time><b>Bugün</b></li>}
            <li><time className="num">{fmtD(x.tarih)}</time><span><b>{x.baslik}</b>{x.alt && <small>{x.alt}</small>}</span></li>
          </Fragment>
        ))}
      </ol> : <p className="muted">Kayıt yok.</p>}
      {L.length > gorunen.length && <button className="linkbtn" onClick={() => setTumu(true)}>Daha eskiler ({L.length - gorunen.length})</button>}
    </Card>
  );
}
