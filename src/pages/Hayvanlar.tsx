import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Info, Search, SearchX } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { kategori, uremeBilgi } from '../domain/hayvan';
import { fmtD, yasStr } from '../lib/format';
import { HayvanRozetleri } from '../components/HayvanRozetleri';
import { Card, EmptyState, KV, Note, Segmented } from '../components/ui';
import type { Hayvan } from '../domain/types';

const CIPLER = ['Tümü', 'Sağmal', 'Gebe', 'Boş', 'Tohumlandı', 'Sorunlu', 'Buzağı', 'İnek', 'Düve', 'Tosun', 'Dana'];

function filtre(L: Hayvan[], f: string) {
  switch (f) {
    case 'Sağmal': return L.filter((a) => a.lakt === 'Sağmal');
    case 'Gebe': case 'Boş': case 'Tohumlandı': return L.filter((a) => uremeBilgi(a)?.durum === f);
    case 'Sorunlu': return L.filter((a) => { const u = uremeBilgi(a); return u?.durum === 'Boş' && u.sorunlu; });
    case 'Buzağı': case 'İnek': case 'Düve': case 'Tosun': case 'Dana': return L.filter((a) => kategori(a) === f);
    default: return L;
  }
}

export function Hayvanlar() {
  const [sp, setSp] = useSearchParams();
  const f = sp.get('f') ?? 'Tümü';
  const [q, setQ] = useState('');
  const [arsiv, setArsiv] = useState<'aktif' | 'arsiv'>('aktif');
  const tum = useVeri().veri.hayvanlar;
  const L = useMemo(() => {
    const k = q.trim().toLocaleLowerCase('tr-TR');
    return filtre(tum.filter((a) => (arsiv === 'aktif') === (a.yasam === 'Aktif')), f)
      .filter((a) => !k || (a.kupe + ' ' + a.isim).toLocaleLowerCase('tr-TR').includes(k))
      .sort((a, b) => a.kupe.localeCompare(b.kupe, 'tr'));
  }, [tum, f, q, arsiv]);
  const aktifSay = tum.filter((a) => a.yasam === 'Aktif').length;
  return (
    <>
      <div className="page-title"><h1>Hayvanlar</h1></div>
      <Segmented big label="Aktif veya arşiv" value={arsiv} onChange={setArsiv} options={[{ v: 'aktif', l: `Aktif (${aktifSay})` }, { v: 'arsiv', l: `Arşiv (${tum.length - aktifSay})` }]} />
      <label className="search" htmlFor="hq"><Search aria-hidden /><input id="hq" type="search" placeholder="Küpe no veya isim ile ara" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" /></label>
      <div className="chips" role="group" aria-label="Hızlı filtre">
        {CIPLER.map((c) => <button key={c} className="chip" aria-pressed={f === c} onClick={() => setSp(c === 'Tümü' ? {} : { f: c })}>{c}</button>)}
      </div>
      <div className="muted num">{L.length} hayvan</div>
      <div className="alist">
        {L.length ? L.map((a) => (
          <Link key={a.id} to={'/hayvanlar/' + a.id} className="arow" style={{ textDecoration: 'none', color: 'inherit' }}>
            <img src={a.foto} alt={a.isim + ' fotoğrafı'} loading="lazy" />
            <div style={{ minWidth: 0 }}>
              <div className="t1"><span className="kupe num">{a.kupe}</span><span className="name">{a.isim}</span></div>
              <div className="t2">{kategori(a)} • {a.cins === 'D' ? 'Dişi' : 'Erkek'} • {yasStr(a.dob)} • {a.irk}</div>
              <HayvanRozetleri a={a} />
            </div>
            <span className="chev"><ChevronRight aria-hidden /></span>
          </Link>
        )) : <EmptyState icon={SearchX} title="Bu filtreye uyan hayvan yok" action={<button className="btn" onClick={() => { setQ(''); setSp({}); }}>Filtreyi temizle</button>} />}
      </div>
    </>
  );
}

export function HayvanDetay() {
  const { id } = useParams();
  const nav = useNavigate();
  const { veri } = useVeri();
  const bul = (x?: string) => veri.hayvanlar.find((h) => h.id === x);
  const a = bul(id);
  if (!a) return <EmptyState icon={SearchX} title="Hayvan bulunamadı" action={<button className="btn" onClick={() => nav('/hayvanlar')}>Listeye dön</button>} />;
  const anne = a.anne ? bul(a.anne) : undefined;
  const u = uremeBilgi(a);
  return (
    <>
      <div className="page-title"><button className="icon-btn" aria-label="Geri" onClick={() => nav(-1)}><ArrowLeft aria-hidden /></button><h1 style={{ flex: 1 }}>{a.kupe} • {a.isim}</h1></div>
      <div className="hero-photo"><img src={a.foto} alt={a.isim + ' fotoğrafı'} /></div>
      <div className="hero-info"><div className="row-between"><span className="k num">{a.kupe}</span><span className="badge b-neutral">{kategori(a)} • {yasStr(a.dob)}</span></div><HayvanRozetleri a={a} hepsi /></div>
      <Card title="Genel bilgiler">
        <KV rows={[
          ['Küpe no', a.kupe], ['İsim', a.isim], ['Kategori', <>{kategori(a)} <span className="muted">(otomatik)</span></>],
          ['Cinsiyet', a.cins === 'D' ? 'Dişi' : 'Erkek'], ['Doğum tarihi', fmtD(a.dob)], ['Irk', a.irk],
          ['Anne', anne ? <Link to={'/hayvanlar/' + anne.id}>{anne.isim} • {anne.kupe}</Link> : 'Bilinmiyor'],
          ['Yaşam durumu', a.yasam], ...(u?.durum === 'Gebe' ? [['Tahmini doğum', fmtD(u.dogum)] as [string, string]] : []),
        ]} />
      </Card>
      <Note icon={Info}>Üreme, sağlık, süt ve maliyet sekmeleri ile düzenleme/çıkış işlemleri veritabanı bağlandıktan sonra (Aşama 1A–1B) eklenecek.</Note>
    </>
  );
}
