/**
 * Bilgi bankası (Sürüm 3.48): kategorilere ayrılmış, aranabilir pratik hayvancılık bilgileri.
 * /bilgi listesi, /bilgi/:id yazı. Diğer menüsünden, Yardım merkezinden ve ? yardım panelinden açılır.
 */
import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpenText, ChevronRight, CircleAlert, Info, Library, Search, Stethoscope } from 'lucide-react';
import { Card, Note } from '../components/ui';
import { BILGI, BILGI_FOTO, BILGI_KAT, bilgiAra, bilgiBul, bilgiKatAd, type BilgiKat, type BilgiMakale } from '../lib/bilgi';
import { Foto } from '../components/Foto';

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
  // Seçilen konu adreste durur: yazıdan geri dönünce aynı liste açık kalır
  const [sp, setSp] = useSearchParams();
  const konu = sp.get('konu'), hepsi = konu === 'hepsi';
  const kat = (BILGI_KAT.find((k) => k.id === konu)?.id ?? null) as BilgiKat | null;
  const setKonu = (k: string | null) => setSp(k ? { konu: k } : {}, { replace: true });
  // Sürüm 5.14: önce konular; yazılar konu seçilince, aranınca veya "Bütün yazılar"a basınca gelir
  const listeVar = !!kat || !!q.trim() || hepsi;
  const L = bilgiAra(q, kat);
  const gruplar = BILGI_KAT.map((k) => ({ ...k, L: L.filter((m) => m.kat === k.id) })).filter((g) => g.L.length);
  return (
    <>
      <div className="page-title"><button className="icon-btn" aria-label="Geri" onClick={() => nav(-1)}><ArrowLeft aria-hidden /></button><h1 style={{ flex: 1 }}>Bilgi bankası</h1></div>
      <p className="muted" style={{ marginTop: 0 }}>Kızgınlıktan ağız sütüne, mastitisten rasyona: işletmede sık gereken {BILGI.length} kısa ve pratik bilgi.</p>

      <label className="search" htmlFor="bq"><Search aria-hidden /><input id="bq" type="search" aria-label="Bilgi bankasında ara" placeholder="Ara (ör. kızgınlık, ishal, silaj)" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" /></label>
      <div className="bb-kat-grid" role="group" aria-label="Konu">
        {BILGI_KAT.map((k) => (
          <button key={k.id} className="bb-kat-kutu" aria-pressed={kat === k.id} onClick={() => setKonu(kat === k.id ? null : k.id)}>
            <Foto ad={BILGI_FOTO[k.id]} className="bb-kat-foto" oncelikli />
            <span><b>{k.ad}</b><small className="num">{BILGI.filter((m) => m.kat === k.id).length} yazı</small></span>
          </button>
        ))}
      </div>
      {listeVar ? (kat || hepsi) && <button className="linkbtn" onClick={() => setKonu(null)}>Konulara dön</button>
        : <button className="btn block" style={{ marginTop: 12 }} onClick={() => setKonu('hepsi')}><Library aria-hidden />Bütün yazıları göster ({BILGI.length})</button>}

      {listeVar && gruplar.map((g) => (
        <section key={g.id} className="card bb-grup">
          <header className="bb-grup-bas"><Foto ad={BILGI_FOTO[g.id]} className="bb-grup-foto" /><h2><BookOpenText aria-hidden />{g.ad}</h2></header>
          <div className="bb-liste">{g.L.map((m) => <BilgiSatiri key={m.id} m={m} onClick={() => nav('/bilgi/' + m.id)} />)}</div>
        </section>
      ))}
      {!L.length && <Note icon={Search}>"{q}" için yazı bulunamadı. Daha kısa bir kelime deneyin (ör. "süt", "buzağı").</Note>}
      <Note icon={Stethoscope}>{UYARI}</Note>
    </>
  );
}

/** `koop`: kooperatif panelindeki Agrovia AI'nın kaynak yazısı; çiftlik uygulamasına giden düğmeler gösterilmez */
export function BilgiYazi({ koop }: { koop?: boolean }) {
  const nav = useNavigate();
  const { id = '' } = useParams();
  const m = bilgiBul(id);
  if (!m) return (
    <>
      <div className="page-title"><button className="icon-btn" aria-label="Geri" onClick={() => nav(koop ? '/kooperatif' : '/bilgi')}><ArrowLeft aria-hidden /></button><h1>Bilgi bankası</h1></div>
      <Note icon={CircleAlert}>Bu yazı bulunamadı.</Note>
      {!koop && <button className="btn" onClick={() => nav('/bilgi')}><Library aria-hidden />Tüm yazılar</button>}
    </>
  );
  const ayni = BILGI.filter((x) => x.kat === m.kat && x.id !== m.id);
  return (
    <>
      <div className="page-title"><button className="icon-btn" aria-label="Geri" onClick={() => nav(-1)}><ArrowLeft aria-hidden /></button><h1 style={{ flex: 1 }}>{m.baslik}</h1></div>
      <article className="bb-yazi">
        <header className="bb-hero"><Foto ad={BILGI_FOTO[m.kat]} className="bb-hero-foto" oncelikli /><p className="bb-kat"><Library aria-hidden />Bilgi bankası • {bilgiKatAd(m.kat)}</p></header>
        <p className="bb-ozet">{m.ozet}</p>
        {m.bolumler.map((b) => (
          <section key={b.baslik} className={'card bb-bolum' + (b.uyari ? ' uyari' : '')}>
            <h2>{b.uyari && <CircleAlert aria-hidden />}{b.baslik}</h2>
            <ul>{b.maddeler.map((x) => <li key={x}>{x}</li>)}</ul>
            {b.tablo && <div className="bb-tablo-k"><table className="bb-tablo">
              <thead><tr>{b.tablo.basliklar.map((x) => <th key={x}>{x}</th>)}</tr></thead>
              <tbody>{b.tablo.satirlar.map((r) => <tr key={r[0]}>{r.map((x, i) => i === 0 ? <th key={i} scope="row">{x}</th> : <td key={i} className="num">{x}</td>)}</tr>)}</tbody>
            </table></div>}
          </section>
        ))}
      </article>
      {!koop && m.sayfa && <button className="btn block primary" onClick={() => nav(m.sayfa!.to)}>Uygulamada aç: {m.sayfa.ad}<ArrowRight aria-hidden /></button>}
      <Note icon={Info}>{UYARI}</Note>
      {ayni.length > 0 && <Card title={'Diğer yazılar: ' + bilgiKatAd(m.kat)} icon={BookOpenText}>
        <div className="bb-liste">{ayni.map((x) => <BilgiSatiri key={x.id} m={x} onClick={() => nav((koop ? '/kooperatif' : '') + '/bilgi/' + x.id)} />)}</div>
      </Card>}
      {!koop && <button className="btn block" onClick={() => nav('/bilgi')}><Library aria-hidden />Tüm yazılar</button>}
    </>
  );
}
