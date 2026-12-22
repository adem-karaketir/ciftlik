/** Nakit akışı raporu (Bölüm 11.4; Sürüm 4.78): gerçekten giren ve çıkan para, kârla farkı. Hesap: domain/nakit.ts */
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Info, Wallet } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { nakitRaporu } from '../domain/nakit';
import type { Aralik } from '../domain/rapor';
import { nakitTablo } from '../domain/raporTablo';
import { ayAd, fmtDs, nf, tl, tlSigned } from '../lib/format';
import { XYChart } from '../components/charts/XYChart';
import { Indir, Kpi } from '../components/RaporParca';
import { Card, Note } from '../components/ui';
import { tabloIndir } from './raporOrtak';

const renk = (v: number) => ({ color: v >= 0 ? 'var(--ok)' : 'var(--danger)' });
const kisaAy = (d: Date) => `${d.toLocaleDateString('tr-TR', { month: 'short' })} ${String(d.getFullYear()).slice(2)}`;
const tek = { whiteSpace: 'nowrap' } as const;

export function NakitRaporu({ A, ad }: { A: Aralik; ad: string }) {
  const { veri } = useVeri();
  const r = useMemo(() => nakitRaporu(veri, A), [veri, A]);
  const k = r.kopru;
  const kopru: [string, number][] = [
    ['Süt alacağı: kooperatif hesabına yazıldı, elinize geçmedi', -k.hesabaGelir], ['Kooperatif yemi ve kesinti: hesaptan düştü, cebinizden çıkmadı', k.hesabaGider],
    ['Kooperatiften aldığınız para', k.koopten], ['Kooperatife ödediğiniz para', -k.koopa],
  ];
  return (
    <Card title="Nakit akışı" icon={Wallet} right={<Indir onClick={(b) => tabloIndir(b, nakitTablo(veri, A), ad)} />}>
      <Kpi rows={[['Giren para', tl(r.giren, 0)], ['Çıkan para', tl(r.cikan, 0)], [r.net >= 0 ? 'Elde kalan' : 'Eksilen', <span style={renk(r.net)}>{tl(r.net, 0)}</span>]]} />
      {k.hesabaGelir > 0 && !k.koopten && <Note ton="warn" icon={Info}>Bu dönemde süt teslimatı var ama kooperatiften alınan para kaydı yok. Para yattıysa <Link to="/finans">Finans</Link> sayfasında "Tahsilat" olarak girin; yoksa rapor eksik görünür.</Note>}
      {r.liste.length === 0 && <p className="muted" style={{ margin: '10px 0 0' }}>Bu aralıkta para girişi veya çıkışı kaydı yok.</p>}
      {r.liste.length > 0 && r.aylar.length > 1 && <>
        <XYChart etiket="Aylık giren, çıkan ve kalan para" xEtiketleri={r.aylar.map((x) => x.ay.toLocaleDateString('tr-TR', { month: 'short' }))} yBicim={(v) => (Math.abs(v) < 0.5 ? '0' : (v < 0 ? '−' : '') + '₺' + nf(Math.abs(v) / 1000) + ' bin')} lejant
          seriler={[{ ad: 'Giren', renk: '--s-total', veri: r.aylar.map((x) => x.giren), tip: 'sutun' }, { ad: 'Çıkan', renk: '--s-calf', veri: r.aylar.map((x) => -x.cikan), tip: 'sutun' }, { ad: 'Kalan', renk: '--s-sold', veri: r.aylar.map((x) => x.net), kalinlik: 3 }]}
          ipucu={(i) => <><b>{ayAd(r.aylar[i].ay)}</b><br />Giren: {tl(r.aylar[i].giren, 0)}<br />Çıkan: {tl(r.aylar[i].cikan, 0)}<br />Kalan: {tl(r.aylar[i].net, 0)}</>} />
        <div className="rp-tablo nakit-ay"><table className="sut-gecmis num"><thead><tr><th>Ay</th><th>Giren</th><th>Çıkan</th><th>Kalan</th><th>Biriken</th></tr></thead>
          <tbody>{[...r.aylar].reverse().map((x) => <tr key={x.ay.getTime()}><td style={tek}>{kisaAy(x.ay)}</td><td>{nf(x.giren)}</td><td>{nf(x.cikan)}</td><td><b style={renk(x.net)}>{nf(x.net)}</b></td><td>{nf(x.biriken)}</td></tr>)}</tbody></table></div>
      </>}
      {r.liste.length > 0 && <div className="rp-tablo"><table className="sut-gecmis num"><thead><tr><th>Nereden / nereye</th><th>Yön</th><th>Tutar</th></tr></thead>
        <tbody>
          {r.girenK.map(([ad_, v]) => <tr key={'g' + ad_}><td>{ad_}</td><td>Giren</td><td>{nf(v)}</td></tr>)}
          {r.cikanK.map(([ad_, v]) => <tr key={'c' + ad_}><td>{ad_}</td><td>Çıkan</td><td>{nf(v)}</td></tr>)}
        </tbody></table></div>}
      <span className="lbl" style={{ marginTop: 12, display: 'block' }}>Kâr ile eldeki para neden farklı?</span>
      <div className="rp-tablo nakit-kopru" style={{ maxHeight: 'none' }}><table className="sut-gecmis num"><tbody>
        <tr><td><b>Net {k.netKar >= 0 ? 'kâr' : 'zarar'} (Gelir-gider)</b></td><td style={tek}><b>{tl(k.netKar, 0)}</b></td></tr>
        {kopru.filter(([, v]) => v).map(([a, v]) => <tr key={a}><td>{a}</td><td style={tek}>{tlSigned(v)}</td></tr>)}
        <tr><td><b>{r.net >= 0 ? 'Elde kalan' : 'Eksilen'} para</b></td><td style={{ ...tek, ...renk(r.net) }}><b>{tl(r.net, 0)}</b></td></tr>
      </tbody></table></div>
      {r.liste.length > 0 && <><span className="lbl" style={{ marginTop: 12, display: 'block' }}>Son para hareketleri</span>
        <div className="rp-tablo" style={{ maxHeight: 'none' }}><table className="sut-gecmis num"><tbody>{r.liste.slice(0, 10).map((s) => <tr key={s.id}><td><b>{s.kategori}</b><small className="muted" style={{ display: 'block' }}>{fmtDs(s.d)}{s.ac ? ` • ${s.ac}` : ''}</small></td>
          <td style={{ ...tek, ...renk(s.tur === 'gelir' ? 1 : -1) }}><b>{tlSigned(s.tur === 'gelir' ? s.tutar : -s.tutar)}</b></td></tr>)}</tbody></table></div></>}
      <small className="muted">Yalnız seçilen dönemde giren ve çıkan paradır; kasanızdaki veya bankadaki toplam para değildir. Kooperatif dışındaki gelir ve giderlerin kayıt günü ödendiği kabul edilir. Kooperatiften aldığınız ve ödediğiniz para <Link to="/finans">Finans</Link> sayfasındaki "Tahsilat" ve "Ödeme" kayıtlarından gelir. Bütün hareketler Excel dosyasındadır.</small>
    </Card>
  );
}
