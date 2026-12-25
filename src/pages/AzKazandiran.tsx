/** Az kazandıran inekler (Sürüm 5.24): nedenleriyle liste; karar vermez */
import { useMemo } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronRight, CircleCheck, Info } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { azKazananlar, type KazancNeden } from '../domain/azKazanc';
import { kupeKisa } from '../domain/kupeOku';
import { EmptyState, Note } from '../components/ui';
import { fmtD, nf, tl } from '../lib/format';

const neden = (n: KazancNeden) => n.tur === 'zarar' ? `Masrafı gelirinden ${tl(n.tutar, 0)} fazla`
  : n.tur === 'sut' ? `Günde ${nf(n.litre, 1)} litre süt veriyor, sürünün ortalaması ${nf(n.suru, 1)} litre`
  : n.tur === 'bos' ? `Doğumundan beri ${n.gun} gün geçti, gebe değil`
  : `${n.n} kez tohumlandı, gebe kalmadı`;

export function AzKazandiran() {
  const nav = useNavigate();
  const { veri } = useVeri();
  const personel = veri.isletme.rol === 'personel';
  const s = useMemo(() => (personel ? null : azKazananlar(veri)), [veri, personel]);
  if (!s) return <Navigate to="/" replace />;
  return (
    <>
      <div className="page-title"><button className="icon-btn" aria-label="Geri" onClick={() => nav(-1)}><ArrowLeft aria-hidden /></button><h1 style={{ flex: 1 }}>Az kazandıran inekler</h1></div>
      {!s.inek ? <EmptyState icon={Info} title="Kayıtlı inek yok" action={<button className="btn primary" onClick={() => nav('/hayvanlar')}>Hayvanlara git</button>} /> : <>
        <p className="muted ka-giris">Son {Math.max(1, Math.min(90, s.gun))} günün kayıtlarına göre {s.inek} inekten {s.liste.length ? `${s.liste.length} tanesi dikkat istiyor.` : 'dikkat isteyen yok.'}</p>
        {!s.liste.length ? <EmptyState icon={CircleCheck} title="Listeye giren inek yok" text="Sütü az, uzun süredir boş veya masrafı gelirini geçen inek olursa burada görünür." />
          : <ul className="ak-liste">{s.liste.map((x) => (
            <li key={x.a.id}><Link to={'/hayvanlar/' + x.a.id}>
              <img src={x.a.foto} alt="" loading="lazy" />
              <div><b>{x.a.isim || kupeKisa(x.a.kupe)}</b>{x.a.isim && <small className="num"> {kupeKisa(x.a.kupe)}</small>}
                <ul>{x.nedenler.map((n) => <li key={n.tur}>{neden(n)}</li>)}</ul>
                {x.gebeDogum && <p className="ak-gebe">Gebe, {fmtD(x.gebeDogum)} günü doğurması bekleniyor.</p>}
                {x.gelir > 0 && <small className="num">Süt geliri {tl(x.gelir, 0)}, masrafı {tl(x.gider, 0)}</small>}</div>
              <ChevronRight aria-hidden /></Link></li>))}</ul>}
        {!s.olcumVar && <Note icon={Info}>İneklerin sütü tek tek ölçülmediği için süt geliri hepsine eşit bölündü. Az süt vereni görmek için haftada bir gün inek inek ölçüm yeter: <Link to="/ayarlar?bolum=gelismis">Gelişmiş ayarlar</Link>.</Note>}
        {!s.karVar && <Note icon={Info}>Gelir ve masraf karşılaştırması için rasyonu, yem fiyatını ve süt teslimatlarını yazın.</Note>}
        <p className="muted ka-dip">Bu liste yalnız rakamları gösterir. Satma veya tutma kararında ineğin yaşını, soyunu ve sağlığını da düşünün.</p>
      </>}
    </>
  );
}
