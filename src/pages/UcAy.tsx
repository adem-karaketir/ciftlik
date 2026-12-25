/** Önümüzdeki 3 ay (Sürüm 5.24): geçen haftanın özeti, doğumlar, kuruya çıkacaklar, yaklaşık süt, bitecek yemler */
import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Baby, CalendarDays, CircleAlert, Milk, Wheat } from 'lucide-react';
import { XYChart } from '../components/charts/XYChart';
import { Card, Note } from '../components/ui';
import { useVeri } from '../data/VeriContext';
import { haftaOzeti, haftaYazisi, pazartesiBul } from '../domain/haftalikOzet';
import { kupeKisa } from '../domain/kupeOku';
import { ucAy, type AyIsi } from '../domain/ucAy';
import type { Hayvan } from '../domain/types';
import { ayAd, diffDays, fmtD, fmtDs, nf, today } from '../lib/format';
import { yemHesap } from './yemOrtak';

const ad = (a: Hayvan) => (a.isim ? `${a.isim} (${kupeKisa(a.kupe)})` : kupeKisa(a.kupe));
const yuv = (n: number) => Math.round(n / 5) * 5;
const say = (n: number, y: string) => (n ? `${n} ${y}` : '');

function Is({ x }: { x: AyIsi }) {
  return <li><Link to={'/hayvanlar/' + x.a.id}><time className="num">{fmtDs(x.tarih)}</time><span>{ad(x.a)}<small>{x.tur === 'dogum' ? 'Doğum bekleniyor' : 'Kuruya çıkacak'}{x.gecikti ? `, günü ${diffDays(x.tarih, today())} gün geçti` : ''}</small></span>{x.tur === 'dogum' ? <Baby aria-hidden /> : <Milk aria-hidden />}</Link></li>;
}

export function UcAy() {
  const nav = useNavigate();
  const { veri } = useVeri();
  const p = useMemo(() => ucAy(veri, yemHesap(veri).gunluk), [veri]);
  const hafta = useMemo(() => haftaYazisi(haftaOzeti(veri, pazartesiBul(today()))), [veri]);
  const ilk = p.sut[0]?.litre ?? 0, son = p.sut[p.sut.length - 1]?.litre ?? 0;
  const enAz = p.sut.length ? p.sut.reduce((x, y) => (y.litre < x.litre ? y : x)) : null;
  return (
    <>
      <div className="page-title"><button className="icon-btn" aria-label="Geri" onClick={() => nav(-1)}><ArrowLeft aria-hidden /></button><h1 style={{ flex: 1 }}>Önümüzdeki 3 ay</h1></div>
      {hafta && <p className="ua-hafta"><b>{hafta.baslik}.</b> {hafta.parcalar.map((x) => x + '.').join(' ')}</p>}
      <div className="kolonlar"><div className="kolon">
        <Card title="Doğum ve kuruya çıkarma" icon={CalendarDays}>
          {!p.dogum && !p.kuru ? <p className="muted" style={{ margin: 0 }}>3 ay içinde beklenen doğum veya kuruya çıkarma yok.</p>
            : p.aylar.filter((m) => m.isler.length).map((m) => <section key={+m.ay} className="ua-ay"><h3>{ayAd(m.ay)}<small>{[say(m.dogum, 'doğum'), say(m.kuru, 'kuruya çıkarma')].filter(Boolean).join(', ')}</small></h3><ul className="ua-is">{m.isler.map((x) => <Is key={x.tur + x.a.id} x={x} />)}</ul></section>)}
          {p.belirsiz.length > 0 && <Note ton="warn" icon={CircleAlert}>{p.belirsiz.length === 1 ? `${ad(p.belirsiz[0])} tohumlanmış ama gebeliği yazılmamış.` : `${p.belirsiz.length} hayvan tohumlanmış ama gebeliği yazılmamış: ${p.belirsiz.slice(0, 4).map(ad).join(', ')}${p.belirsiz.length > 4 ? '…' : ''}`} 3 ay içinde doğurabilir; gebelik kontrolünü yazın.</Note>}
        </Card>
      </div><div className="kolon">
        <Card title="Yaklaşık süt" icon={Milk}>
          {!p.sut.length ? <p className="muted" style={{ margin: 0 }}>Son 7 günün sütü yazılınca tahmin burada görünür.</p> : <>
            <p className="ua-sut">Bugün günde <b className="num">{nf(yuv(ilk))} L</b>, 3 ay sonra yaklaşık <b className="num">{nf(yuv(son))} L</b>.{enAz && enAz.litre < Math.min(ilk, son) * 0.95 && enAz !== p.sut[0] ? ` En düşük olduğu hafta: ${fmtDs(enAz.d)}, günde yaklaşık ${nf(yuv(enAz.litre))} L.` : ''}</p>
            <XYChart etiket="Önümüzdeki 3 ayda yaklaşık günlük süt" xEtiketleri={p.sut.map((x) => fmtDs(x.d))} yBicim={(v) => nf(v) + ' L'} sifirdan yukseklik={180}
              seriler={[{ ad: 'Yaklaşık günlük süt', renk: '--s-total', veri: p.sut.map((x) => yuv(x.litre)) }]} ipucu={(i) => <><b>{fmtD(p.sut[i].d)}</b><br />Günde yaklaşık {nf(yuv(p.sut[i].litre))} L</>} />
            <small className="muted">Doğumlar, kuruya çıkacaklar ve ineklerin doğumdan bu yana geçen süresiyle hesaplanır. Hastalık, yem ve hava değişikliği bilinemez.</small></>}
        </Card>
        <Card title="Bitecek yemler" icon={Wheat}>
          {!p.yemler.length ? <p className="muted" style={{ margin: 0 }}>Bugünkü rasyonla 3 ay içinde bitecek yem görünmüyor. Stok veya rasyon yazılmamışsa hesaplanamaz.</p>
            : <><ul className="ua-is">{p.yemler.map((y) => <li key={y.id}><Link to="/yem"><time className="num">{fmtDs(y.bitis)}</time><span>{y.ad}<small>{Math.floor(y.kalanGun + 0.01) < 1 ? 'Bugün bitiyor' : `${nf(Math.floor(y.kalanGun + 0.01))} gün yeter`}</small></span></Link></li>)}</ul><small className="muted">Bugünkü stok ve rasyona göre; yeni alım katılmaz.</small></>}
        </Card>
      </div></div>
    </>
  );
}
