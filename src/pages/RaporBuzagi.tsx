/** Buzağı raporu (Bölüm 17; Sürüm 4.73): kayıplar, sütten kesme yaşı ve küpe eksikleri. Hesap: domain/buzagiRapor.ts */
import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Baby, Heart, Info, Tag } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { buzagiRaporu, KUPE_GUN } from '../domain/buzagiRapor';
import type { Aralik } from '../domain/rapor';
import { buzagiTablo } from '../domain/raporTablo';
import type { Hayvan } from '../domain/types';
import { ayAd, fmtD, nf, today } from '../lib/format';
import { Indir, Kpi } from '../components/RaporParca';
import { Card, Note } from '../components/ui';
import { etiket, tabloIndir } from './raporOrtak';

const yuzde = (n: number, t: number) => (t ? `%${nf((n / t) * 100, 1)}` : '—');
function Satir({ a, alt, sag }: { a: Hayvan; alt: string; sag: ReactNode }) {
  return <Link to={'/hayvanlar/' + a.id} className="grow bz-satir"><span className="g1"><b>{etiket(a)}</b><small>{alt}</small></span><span className="g2"><small>{sag}</small></span></Link>;
}
const Baslik = ({ children }: { children: ReactNode }) => <span className="lbl" style={{ marginTop: 12, display: 'block' }}>{children}</span>;

export function BuzagiRaporu({ A, ad }: { A: Aralik; ad: string }) {
  const { veri } = useVeri();
  const T = today();
  const r = useMemo(() => buzagiRaporu(veri.hayvanlar, A, T), [veri.hayvanlar, A, T]);
  const k = r.kayip;
  const H = useMemo(() => new Map(veri.hayvanlar.map((a) => [a.id, a])), [veri.hayvanlar]);
  const anne = (a: Hayvan) => { const m = a.anne ? H.get(a.anne) : undefined; return m ? ` • Anne ${etiket(m)}` : ''; };
  const olum = (a: Hayvan, gun: number) => `${gun <= 1 ? 'İlk 24 saatte' : `${gun}. günde`}${a.cikis?.neden ? ` • ${a.cikis.neden}` : ''}`;
  return (
    <>
      <Card title="Buzağı kayıpları" icon={Heart} right={<Indir onClick={(b) => tabloIndir(b, buzagiTablo(veri, A, T), ad)} />}>
        <Kpi rows={[['Doğan (dişi / erkek)', `${k.dogan} (${r.disi} / ${r.erkek})`], ['6 ayda ölen', String(k.olen)], ['Kayıp oranı', k.oran == null ? '—' : `%${nf(k.oran, 1)}`],
          ['İlk 24 saat', String(k.ilkGun)], ['2–30 gün', String(k.ilkAy)], ['31–180 gün', String(k.sonra)]]} />
        {k.oran != null && k.oran > 10 && <Note ton="warn" icon={Info}>Kayıp oranı %10'un üzerinde. İlk 24 saatteki kayıplar doğum güçlüğü ve ağız sütüne, ilk ay kayıpları ishal ve zatürreye işaret edebilir; veterinerinizle görüşün.</Note>}
        {k.dogan > 0 && r.aylar.length > 1 && <div className="rp-tablo"><table className="sut-gecmis num"><thead><tr><th>Doğum ayı</th><th>Doğan</th><th>Ölen</th><th>Kayıp</th></tr></thead>
          <tbody>{[...r.aylar].reverse().map((x) => <tr key={x.ay.getTime()}><td>{ayAd(x.ay)}</td><td>{x.dogan}</td><td>{x.olen}</td><td>{yuzde(x.olen, x.dogan)}</td></tr>)}</tbody></table></div>}
        {k.nedenler.length > 0 && <><Baslik>Ölüm nedenleri</Baslik>
          <div className="glist">{k.nedenler.map(([n, s]) => <div key={n} className="grow statik"><span className="g1"><b>{n}</b></span><span className="g2"><small>{s} buzağı</small></span></div>)}</div></>}
        <Baslik>Ölen buzağılar</Baslik>
        {k.olenler.length > 0 ? <div className="glist">{k.olenler.map(({ a, gun }) => <Satir key={a.id} a={a} alt={`Doğum ${fmtD(a.dob)}${anne(a)}`} sag={olum(a, gun)} />)}</div>
          : <p className="muted" style={{ margin: 0 }}>{k.dogan ? 'Bu dönemde doğan buzağılardan kayıp yok.' : 'Bu dönemde doğum yok.'}</p>}
        {r.oncekiOlenler.length > 0 && <><Baslik>Daha önce doğup bu dönemde ölenler ({r.oncekiOlenler.length})</Baslik>
          <div className="glist">{r.oncekiOlenler.map(({ a, gun }) => <Satir key={a.id} a={a} alt={`Doğum ${fmtD(a.dob)}${anne(a)}`} sag={olum(a, gun)} />)}</div></>}
        {r.kartsizOluDogum.length > 0 && <Note icon={Info}>{r.kartsizOluDogum.length} ölü doğumda yavru için kart açılmamış; yukarıdaki sayılara ve orana girmez: {r.kartsizOluDogum.map((x) => `${etiket(x.anne)} (${fmtD(x.tarih)})`).join(', ')}.</Note>}
        <small className="muted">İşletmede doğan buzağılar sayılır (satın alınanlar hariç). Satılan veya kesilen buzağı kayıp sayılmaz. Oran, seçilen dönemde doğanlara göredir; henüz 6 ayını doldurmayan buzağılar da doğan sayısındadır.</small>
      </Card>

      <Card title="Sütten kesme" icon={Baby}>
        <Kpi rows={[['Dönemde kesilen', String(r.kesilen.length)], ['Ortalama yaş', r.ortKesme == null ? '—' : `${r.ortKesme} gün`],
          ['En erken / en geç', r.enErken == null ? '—' : `${r.enErken} / ${r.enGec} gün`], ['Hedef (ayarınız)', `${r.hedef} gün`]]} />
        {r.kesilen.length > 0 && <div className="glist">{r.kesilen.map(({ a, gun }) => <Satir key={a.id} a={a} alt={`Kesildi ${fmtD(a.sutKesildi!)}`} sag={a.dogumTahmini ? `yaklaşık ${gun} günlükken` : `${gun} günlükken`} />)}</div>}
        <Baslik>Bugün: sütten kesme zamanı gelenler ({r.kesilecek.length})</Baslik>
        {r.kesilecek.length ? <div className="glist">{r.kesilecek.map(({ a, gun }) => <Satir key={a.id} a={a} alt={`Doğum ${fmtD(a.dob)}`} sag={`${gun} günlük`} />)}</div>
          : <p className="muted" style={{ margin: 0 }}>Bekleyen buzağı yok.</p>}
        <small className="muted">Yaş, hayvanın sayfasındaki "Sütten kesme" kaydından hesaplanır. Doğum tarihi tahmini olanlar ortalamaya katılmaz.</small>
      </Card>

      <Card title="Küpesi eksik buzağılar" icon={Tag}>
        {r.kupesiz.length ? <div className="glist">{r.kupesiz.map(({ a, gun, sonGun, gecti }) => <Satir key={a.id} a={a} alt={`${gun} günlük`}
          sag={gecti ? <span style={{ color: 'var(--danger)' }}>Süre {fmtD(sonGun)} günü doldu</span> : `Son gün ${fmtD(sonGun)}`} />)}</div>
          : <p className="muted" style={{ margin: 0 }}>Küpesi eksik buzağı yok.</p>}
        <small className="muted">Bugünkü durumdur, tarih aralığına bağlı değildir. Küpe doğumdan sonra {KUPE_GUN} gün içinde takılıp bildirilmelidir.</small>
      </Card>
    </>
  );
}
