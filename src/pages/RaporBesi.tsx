/** Besi performansı raporu (Bölüm 16, 17; Sürüm 4.90): kilo artışı, geride kalanlar, eksik tartımlar, satılan ve kesilenler. Hesap: domain/besiRapor.ts */
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { HandCoins, Info, Scale, TrendingUp } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { besiRaporu, CIKIS_TARTIM_GUN } from '../domain/besiRapor';
import type { Aralik } from '../domain/rapor';
import { besiCikisTablo, besiTablo, OLCUM_EKSIK_AD } from '../domain/raporTablo';
import { ayAd, fmtD, nf, tl, today } from '../lib/format';
import { XYChart } from '../components/charts/XYChart';
import { Indir, Kpi } from '../components/RaporParca';
import { Card, Note } from '../components/ui';
import { etiket, tabloIndir } from './raporOrtak';

const isaretli = (n: number, d: number) => (n < 0 ? '−' : '') + nf(Math.abs(n), d);
const kgYaz = (n: number) => isaretli(n, Number.isInteger(n) ? 0 : 1);

export function BesiRaporu({ A, ad }: { A: Aralik; ad: string }) {
  const { veri } = useVeri();
  const T = today();
  const para = veri.isletme.rol !== 'personel';
  const r = useMemo(() => besiRaporu(veri, A, para, T), [veri, A, para, T]);
  const geride = r.satirlar.filter((x) => x.geride).length;
  const aylar = r.aylar.filter((x) => x.gcaa != null);
  return (
    <>
      <Card title="Besi performansı" icon={TrendingUp} right={<Indir onClick={(b) => tabloIndir(b, besiTablo(veri, A, para, T), ad)} />}>
        <Kpi rows={[['Ölçülen hayvan', String(r.satirlar.length)], ['Ort. günlük artış', r.gcaa == null ? '—' : `${isaretli(r.gcaa, 2)} kg`], ['Toplam kilo artışı', r.satirlar.length ? `${kgYaz(r.toplamKg)} kg` : '—'], ['Geride kalan', String(geride)],
          ...(para ? [['1 kg artışın yemi', r.yemKg == null ? '—' : tl(r.yemKg, 2)] as [string, string]] : [])]} />
        {!r.satirlar.length && <Note icon={Info}>Bu dönemde kilo artışı hesaplanamıyor. Bir hayvan için en az iki kantar tartımı gerekir. Tartımları <Link to="/besi">Besi</Link> sayfasından girebilirsiniz.</Note>}
        {aylar.length > 1 && <>
          <XYChart etiket="Aylara göre ortalama günlük kilo artışı" xEtiketleri={aylar.map((x) => x.ay.toLocaleDateString('tr-TR', { month: 'short' }))} yBicim={(v) => nf(v, 1) + ' kg'} yukseklik={190} sifirdan
            seriler={[{ ad: 'Günlük artış', renk: '--s-total', tip: 'sutun', veri: aylar.map((x) => x.gcaa) }]}
            ipucu={(i) => <><b>{ayAd(aylar[i].ay)}</b><br />Günde {isaretli(aylar[i].gcaa!, 2)} kg • {aylar[i].hayvan} hayvan</>} />
          <div className="rp-tablo"><table className="sut-gecmis num"><thead><tr><th>Ay</th><th>Hayvan</th><th>Artış kg</th><th>kg/gün</th></tr></thead>
            <tbody>{[...aylar].reverse().map((x) => <tr key={x.ay.getTime()}><td>{ayAd(x.ay)}</td><td>{x.hayvan}</td><td>{kgYaz(x.kg)}</td><td><b>{isaretli(x.gcaa!, 2)}</b></td></tr>)}</tbody></table></div>
        </>}
        {r.satirlar.length > 0 && <>
          <span className="lbl" style={{ marginTop: 12, display: 'block' }}>Hayvanlar (en çok kilo alandan aza)</span>
          <div className="rp-tablo besi-rapor"><table className="sut-gecmis num"><thead><tr><th>Hayvan</th><th>Gün</th><th>Artış kg</th><th>kg/gün</th>{para && <th>Yem ₺/kg</th>}</tr></thead>
            <tbody>{r.satirlar.map((x) => <tr key={x.a.id}><td style={{ textAlign: 'left' }}><Link to={'/hayvanlar/' + x.a.id}>{etiket(x.a)}</Link><small className="muted" style={{ display: 'block' }}>{kgYaz(x.sonKg)} kg{x.geride ? ' • geride' : ''}</small></td>
              <td>{x.gun}</td><td>{kgYaz(x.kg)}</td><td><b style={x.geride ? { color: 'var(--danger)' } : undefined}>{isaretli(x.gcaa, 2)}</b></td>{para && <td>{x.yemKg == null ? '—' : nf(x.yemKg)}</td>}</tr>)}</tbody></table></div>
        </>}
        {geride > 0 && <Note ton="warn" icon={Info}>{geride} hayvan sürü ortalamasının belirgin gerisinde (en az %30 az) veya kilo kaybetmiş. Önce tartımı kontrol edin; doğruysa yem yeme durumuna bakın, gerekirse veterinerinize danışın.</Note>}
        <small className="muted">Yalnız kantar tartımları sayılır; şerit metre tahmin olduğu için katılmaz. İki tartım arasında hayvanın her gün eşit kilo aldığı kabul edilir ve yalnız seçilen döneme düşen günler alınır.
          {para && ' Yem maliyeti tahminidir: o gün geçerli rasyon × o günkü yem fiyatı. Rasyonu veya yem fiyatı eksik hayvanda "—" yazar.'}</small>
      </Card>

      {r.eksik.length > 0 && <Card title="Tartısı eksik olanlar" icon={Scale} right={<Link className="btn sm" to="/besi">Tartım gir</Link>}>
        <div className="glist">{r.eksik.map((x) => <Link key={x.a.id} to={'/hayvanlar/' + x.a.id} className="grow bz-satir"><span className="g1"><b>{etiket(x.a)}</b><small>{OLCUM_EKSIK_AD[x.neden]}</small></span>
          <span className="g2"><small>{x.sonTarih ? `Son ${fmtD(x.sonTarih)}` : 'Hiç tartılmadı'}</small></span></Link>)}</div>
        <small className="muted">Bu hayvanlar yukarıdaki ortalamaya katılmaz.</small>
      </Card>}

      <Card title="Satılan ve kesilen besi hayvanları" icon={HandCoins} right={r.cikislar.length ? <Indir onClick={(b) => tabloIndir(b, besiCikisTablo(veri, A, para, T), ad)} /> : undefined}>
        {r.cikislar.length ? <div className="glist">{r.cikislar.map((x) => <Link key={x.a.id} to={'/hayvanlar/' + x.a.id} className="grow bz-satir">
          <span className="g1"><b>{etiket(x.a)}</b><small>{x.a.yasam} • {fmtD(x.tarih)} • {x.besiGun} gün işletmede{x.gcaa != null ? ` • günde ${isaretli(x.gcaa, 2)} kg` : ''}</small></span>
          <span className="g2"><small>{x.sonKg != null ? `${kgYaz(x.sonKg)} kg` : 'Çıkışta tartılmamış'}{x.tutar != null && <><br />{tl(x.tutar, 0)}</>}{x.kgFiyat != null && <><br />{tl(x.kgFiyat, 2)}/kg canlı</>}{x.tutar != null && x.net != null && <><br /><span style={{ color: x.net >= 0 ? 'var(--ok)' : 'var(--danger)' }}>Net ~{tl(x.net, 0)}</span></>}</small></span></Link>)}</div>
          : <p className="muted" style={{ margin: 0 }}>Bu dönemde satılan veya kesilen besi hayvanı yok.</p>}
        <small className="muted">Çıkış ağırlığı, çıkıştan en çok {CIKIS_TARTIM_GUN} gün önceki son kantar tartımıdır.{para && ' Net tahminidir: satış veya kesim tutarı − (alış, yem, ilaç ve hayvana yazılan diğer masraflar). Genel giderler dağıtılmaz; uygulamadan önceki masraflar bilinmez.'}</small>
      </Card>
    </>
  );
}
