/** Süt maliyeti ayrıntısı (Sürüm 5.24): ay seçimi, kalemler, eksik bilgiler ve hesabın nasıl yapıldığı */
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronRight, CircleAlert, Droplet, ListChecks } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { MaliyetCubugu, MaliyetUclu, ayYazi, useSutMaliyet } from '../components/SutMaliyetKarti';
import { Card, EmptyState } from '../components/ui';
import { oncekiAy, type AyMaliyet, type MaliyetEksik } from '../domain/sutMaliyet';
import { cap, nf, tl } from '../lib/format';

const EKSIK: Record<MaliyetEksik, (x: AyMaliyet) => { yazi: string; yol: string; dugme: string }> = {
  yem: () => ({ yazi: 'İneklerin rasyonu veya yem fiyatı yazılmamış.', yol: '/yem', dugme: 'Yeme git' }),
  yemKismi: () => ({ yazi: 'Bazı günlerin yem masrafı hesaplanamadı; gerçek maliyet daha yüksek olabilir.', yol: '/yem', dugme: 'Yeme git' }),
  sutGun: (x) => ({ yazi: `${x.gun - x.sutGun} günün sütü yazılmamış. O günler öteki günlerin ortalaması kadar sayıldı.`, yol: '/sut', dugme: 'Süte git' }),
  isci: () => ({ yazi: 'İşçilik gideri yok. Çalışanınız varsa yazın; kendi emeğiniz hesaba katılmaz.', yol: '/finans', dugme: 'Gider yaz' }),
  elektrik: () => ({ yazi: 'Elektrik ve su gideri yok; gerçek maliyet daha yüksek olabilir.', yol: '/finans', dugme: 'Gider yaz' }),
  fiyat: () => ({ yazi: 'Süt fiyatı yazılmamış.', yol: '/fiyat', dugme: 'Fiyat yaz' }),
};

export function SutMaliyet() {
  const nav = useNavigate();
  const { veri } = useVeri();
  const { L, x: ilk } = useSutMaliyet();
  const [ay, setAy] = useState<number | null>(null);
  if (veri.isletme.rol === 'personel') return <Navigate to="/" replace />;
  const x = L.find((y) => +y.ay === ay) ?? ilk;
  const once = x && oncekiAy(L, x);
  return (
    <>
      <div className="page-title"><button className="icon-btn" aria-label="Geri" onClick={() => nav(-1)}><ArrowLeft aria-hidden /></button><h1 style={{ flex: 1 }}>Süt maliyeti</h1></div>
      {!x ? <EmptyState icon={Droplet} title="Henüz süt kaydı yok" text="Bir hafta süt yazınca maliyet burada hesaplanır." action={<button className="btn primary" onClick={() => nav('/sut')}>Süt yaz</button>} /> : <>
        {L.length > 1 && <div className="chips" role="group" aria-label="Ay seçin">{L.map((y) => <button key={+y.ay} className="chip" aria-pressed={y === x} onClick={() => setAy(+y.ay)}>{cap(y.ay.toLocaleDateString('tr-TR', { month: 'long' }))}</button>)}</div>}
        <Card title={ayYazi(x)} icon={Droplet} className="sm-kart">
          {x.durum === 'tamam' ? <><MaliyetUclu x={x} /><MaliyetCubugu x={x} />
            <p className="sm-not">{x.kalan != null ? (x.kalan >= 0 ? `Sağılan ${nf(x.litre)} litreden yaklaşık ${tl(x.kalan * x.litre, 0)} kaldı.` : `Sağılan ${nf(x.litre)} litrede yaklaşık ${tl(-x.kalan * x.litre, 0)} zarar var.`) : `Sağılan süt: ${nf(x.litre)} litre.`}</p></>
            : <p className="muted" style={{ margin: 0 }}>{x.durum === 'yemYok' ? 'İneklerin rasyonu ve yem fiyatı yazılınca maliyet hesaplanır.' : 'Bu ayda en az 7 günün sütü yazılınca maliyet hesaplanır.'}</p>}
        </Card>
        {x.durum === 'tamam' && <Card title="Bir litrede neye ne gidiyor?" icon={ListChecks}>
          <ul className="sm-kalem">{x.kalemler.map((k) => {
            const e = once?.kalemler.find((y) => y.ad === k.ad), f = once ? k.litre - (e?.litre ?? 0) : 0;
            return <li key={k.ad}><span>{k.ad}<small className="num">Ay toplamı {tl(k.tutar, 0)}{Math.abs(f) >= 0.1 ? ` • önceki aydan ${tl(Math.abs(f))} ${f > 0 ? 'fazla' : 'az'}` : ''}</small></span><b className="num">{tl(k.litre)}</b><i style={{ width: Math.max(1, (k.tutar / x.kalemler[0].tutar) * 100) + '%' }} /></li>;
          })}</ul>
        </Card>}
        {x.eksik.length > 0 && <Card title="Eksik bilgiler" icon={CircleAlert}><ul className="ka-liste">{x.eksik.map((e) => { const t = EKSIK[e](x); return <li key={e} className="sm-eksik"><span>{t.yazi}</span><Link className="btn sm" to={t.yol}>{t.dugme}</Link></li>; })}</ul></Card>}
        <Link className="ka-git" to="/az-kazandiran"><span><b>Az kazandıran inekler</b><small>Sütü az, uzun süredir boş veya masrafı fazla olanlar</small></span><ChevronRight aria-hidden /></Link>
        <details className="ka-nasil"><summary>Nasıl hesaplanıyor?</summary>
          <p>Yem olarak yalnız sağmal ve kuru ineklerin yediği yem sayılır: rasyondaki miktar, o günkü fiyatla çarpılır. Düve, dana ve buzağıların yemi süte yazılmaz.</p>
          {x.pay < 0.995 && x.durum === 'tamam' && <p>İşçilik ve elektrik gibi ortak giderlerin yüzde {nf(x.pay * 100)} kadarı süte yazıldı, çünkü yem masrafının yüzde {nf(x.pay * 100)} kadarı ineklerin.</p>}
          <p>Hayvan alımı ve ailenizin kendi emeği maliyete katılmaz. {x.durum === 'tamam' && `Satış fiyatı, ${x.bitmis ? 'o ay' : 'bu ay'} teslim edilen sütün ortalamasıdır.`}</p></details>
      </>}
    </>
  );
}
