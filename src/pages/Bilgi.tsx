/**
 * Bilgi bankası (Sürüm 3.48): kategorilere ayrılmış, aranabilir pratik hayvancılık bilgileri.
 * /bilgi listesi, /bilgi/:id yazı. Diğer menüsünden, Yardım merkezinden ve ? yardım panelinden açılır.
 */
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpenText, ChevronRight, CircleAlert, Info, Library, Search, Stethoscope } from 'lucide-react';
import { Card, Note } from '../components/ui';
import { BILGI, BILGI_KAT, bilgiAra, bilgiBul, bilgiKatAd, type BilgiKat, type BilgiMakale } from '../lib/bilgi';

const UYARI = 'Bu bilgiler geneldir; hasta hayvanda veteriner muayenesinin, aşıda resmi programın yerini tutmaz.';

export function BilgiSatiri({ m, onClick }: { m: BilgiMakale; onClick: () => void }) {
  return (
    <button className="bb-satir" onClick={onClick}>
      <span><b>{m.baslik}</b><small>{m.ozet}</small></span>
      <ChevronRight aria-hidden />
    </button>
  );
}

export function Bilgi() {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [kat, setKat] = useState<BilgiKat | null>(null);
  const L = bilgiAra(q, kat);
  const gruplar = BILGI_KAT.map((k) => ({ ...k, L: L.filter((m) => m.kat === k.id) })).filter((g) => g.L.length);
  return (
    <>
      <div className="page-title"><button className="icon-btn" aria-label="Geri" onClick={() => nav(-1)}><ArrowLeft aria-hidden /></button><h1 style={{ flex: 1 }}>Bilgi bankası</h1></div>
      <p className="muted" style={{ marginTop: 0 }}>Kızgınlıktan ağız sütüne, mastitisten rasyona: işletmede sık gereken {BILGI.length} kısa ve pratik bilgi.</p>

      <label className="search" htmlFor="bq"><Search aria-hidden /><input id="bq" type="search" aria-label="Bilgi bankasında ara" placeholder="Ara (ör. kızgınlık, ishal, silaj)" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" /></label>
      <div className="chips" role="group" aria-label="Konu">
        <button className="chip" aria-pressed={kat === null} onClick={() => setKat(null)}>Tümü</button>
        {BILGI_KAT.map((k) => <button key={k.id} className="chip" aria-pressed={kat === k.id} onClick={() => setKat(kat === k.id ? null : k.id)}>{k.ad}</button>)}
      </div>

      {gruplar.map((g) => (
        <Card key={g.id} title={g.ad} icon={BookOpenText}>
          <div className="bb-liste">{g.L.map((m) => <BilgiSatiri key={m.id} m={m} onClick={() => nav('/bilgi/' + m.id)} />)}</div>
        </Card>
      ))}
      {!L.length && <Note icon={Search}>"{q}" için yazı bulunamadı. Daha kısa bir kelime deneyin (ör. "süt", "buzağı").</Note>}
      <Note icon={Stethoscope}>{UYARI}</Note>
    </>
  );
}

export function BilgiYazi() {
  const nav = useNavigate();
  const { id = '' } = useParams();
  const m = bilgiBul(id);
  if (!m) return (
    <>
      <div className="page-title"><button className="icon-btn" aria-label="Geri" onClick={() => nav('/bilgi')}><ArrowLeft aria-hidden /></button><h1>Bilgi bankası</h1></div>
      <Note icon={CircleAlert}>Bu yazı bulunamadı.</Note>
      <button className="btn" onClick={() => nav('/bilgi')}><Library aria-hidden />Tüm yazılar</button>
    </>
  );
  const ayni = BILGI.filter((x) => x.kat === m.kat && x.id !== m.id);
  return (
    <>
      <div className="page-title"><button className="icon-btn" aria-label="Geri" onClick={() => nav(-1)}><ArrowLeft aria-hidden /></button><h1 style={{ flex: 1 }}>{m.baslik}</h1></div>
      <article className="bb-yazi">
        <p className="bb-kat"><Library aria-hidden />Bilgi bankası • {bilgiKatAd(m.kat)}</p>
        <p className="bb-ozet">{m.ozet}</p>
        {m.bolumler.map((b) => (
          <section key={b.baslik} className={'card bb-bolum' + (b.uyari ? ' uyari' : '')}>
            <h2>{b.uyari && <CircleAlert aria-hidden />}{b.baslik}</h2>
            <ul>{b.maddeler.map((x) => <li key={x}>{x}</li>)}</ul>
          </section>
        ))}
      </article>
      {m.sayfa && <button className="btn block primary" onClick={() => nav(m.sayfa!.to)}>Uygulamada aç: {m.sayfa.ad}<ArrowRight aria-hidden /></button>}
      <Note icon={Info}>{UYARI}</Note>
      {ayni.length > 0 && <Card title={'Diğer yazılar: ' + bilgiKatAd(m.kat)} icon={BookOpenText}>
        <div className="bb-liste">{ayni.map((x) => <BilgiSatiri key={x.id} m={x} onClick={() => nav('/bilgi/' + x.id)} />)}</div>
      </Card>}
      <button className="btn block" onClick={() => nav('/bilgi')}><Library aria-hidden />Tüm yazılar</button>
    </>
  );
}
