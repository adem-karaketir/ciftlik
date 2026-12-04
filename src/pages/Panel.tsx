import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BugunkuIsler } from './Gorevler';
import { HavaKarti } from '../components/HavaKarti';
import { Activity, ChartPie, FileText, Handshake, Heart, Milk, Scale, Tag, Wheat, ChevronRight } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import type { SutGun } from '../domain/types';
import { addDays, ayAd, cap, fmtD, fmtDs, isoD, nf, today, tlSigned } from '../lib/format';
import { bakiye, koopAy } from '../domain/koop';
import { FIYAT_KALEMLERI, fiyatOzet } from '../domain/fiyat';
import { kategori, uremeBilgi } from '../domain/hayvan';
import { Card, Segmented } from '../components/ui';
import { XYChart } from '../components/charts/XYChart';
import { Donut } from '../components/charts/Donut';
import { store } from '../lib/storage';
import { useApp } from '../state/AppContext';
import { useGenisEkran } from '../lib/genisEkran';

type Donem = 'Haftalık' | 'Aylık' | 'Yıllık';
const KAT_RENK: Record<string, string> = { İnek: '--c-inek', Düve: '--c-duve', Tosun: '--c-tosun', Dana: '--c-dana', Buzağı: '--c-buzagi' };

function sutSerisi(S: Record<string, SutGun | null>, p: Donem) {
  const T = today();
  const lab: string[] = [], tot: (number | null)[] = [], sold: (number | null)[] = [], calf: (number | null)[] = [];
  let cur = 0, gun = 0, onceki = 0;
  const ekle = (l: string, x: { total: number; sold: number; calf: number } | null) => { lab.push(l); tot.push(x?.total ?? null); sold.push(x?.sold ?? null); calf.push(x?.calf ?? null); };
  if (p === 'Haftalık') {
    for (let i = 7; i >= 1; i--) { const d = addDays(T, -i), m = S[isoD(d)] ?? null; ekle(d.toLocaleDateString('tr-TR', { weekday: 'short' }) + ' ' + fmtDs(d), m); if (m) { cur += m.total; gun++; } }
    for (let i = 14; i >= 8; i--) { const m = S[isoD(addDays(T, -i))]; if (m) onceki += m.total; }
  } else if (p === 'Aylık') {
    const s = new Date(T.getFullYear(), T.getMonth() - 1, 1), e = new Date(T.getFullYear(), T.getMonth(), 0);
    for (let d = new Date(s); d <= e; d = addDays(d, 1)) { const m = S[isoD(d)] ?? null; ekle(String(d.getDate()), m); if (m) { cur += m.total; gun++; } }
    for (let d = new Date(T.getFullYear(), T.getMonth() - 2, 1); d < s; d = addDays(d, 1)) { const m = S[isoD(d)]; if (m) onceki += m.total; }
  } else {
    for (let k = 11; k >= 0; k--) {
      const s = new Date(T.getFullYear(), T.getMonth() - k, 1), e = new Date(T.getFullYear(), T.getMonth() - k + 1, 0);
      let a = 0, b = 0, c = 0, dd = 0;
      for (let d = new Date(s); d <= e && d < T; d = addDays(d, 1)) { const m = S[isoD(d)]; if (m) { a += m.total; b += m.sold; c += m.calf; dd++; } }
      ekle(s.toLocaleDateString('tr-TR', { month: 'short' }), dd ? { total: a, sold: b, calf: c } : null);
      cur += a; gun += dd;
    }
    onceki = cur;
  }
  const baslik = p === 'Haftalık' ? 'Son 7 gün' : p === 'Aylık' ? ayAd(new Date(T.getFullYear(), T.getMonth() - 1, 1)) : 'Son 12 ay';
  return { lab, tot, sold, calf, cur, gun, degisim: p !== 'Yıllık' && onceki ? ((cur - onceki) / onceki) * 100 : null, baslik };
}

export function Panel() {
  const nav = useNavigate();
  const { skin } = useApp();
  const genis = useGenisEkran();
  /** Geniş panel teması (yalnız bilgisayar ekranında): hava sağ üstte, güncel rakamlar en sağda dikey sütun. */
  const pano = skin === 'panorama' && genis;

  const T = today();
  const [donem, setDonem] = useState<Donem>(() => store.get('sutDonem', 'Haftalık'));
  const [gizli, setGizli] = useState<Record<string, boolean>>({});
  const { veri } = useVeri();
  const finansGorur = veri.isletme.rol !== 'personel';
  const koop = veri.koop;
  const bal = bakiye(koop), buAy = koopAy(koop, T), gecen = koopAy(koop, new Date(T.getFullYear(), T.getMonth() - 1, 1));
  const dun = veri.sut[isoD(addDays(T, -1))];
  const aktif = veri.hayvanlar.filter((a) => a.yasam === 'Aktif');
  const s = useMemo(() => sutSerisi(veri.sut, donem), [veri.sut, donem]);
  const sonrakiAy = cap(new Date(gecen.s.getFullYear(), gecen.s.getMonth() + 1, 1).toLocaleDateString('tr-TR', { month: 'long' }));
  const kats = ['İnek', 'Düve', 'Tosun', 'Dana', 'Buzağı'].map((c) => ({ ad: c, deger: aktif.filter((a) => kategori(a) === c).length, renk: KAT_RENK[c] }));
  const inekler = aktif.map((a) => uremeBilgi(a)).filter(Boolean);
  const uremeDilim = [{ ad: 'Boş', renk: '--warn' }, { ad: 'Tohumlandı', renk: '--info' }, { ad: 'Gebe', renk: '--ok' }].map((x) => ({ ...x, deger: inekler.filter((u) => u!.durum === x.ad).length }));
  const satir = (l: string, v: number, alt?: string) => (
    <div className="krow"><span>{l}{alt && <small>{alt}</small>}</span><b className="num" style={{ color: v > 0 ? 'var(--ok)' : v < 0 ? 'var(--danger)' : 'var(--text-2)' }}>{tlSigned(v)}</b></div>
  );
  const h = new Date().getHours();

  const ust = <div className="hero-top"><div><div className="hero-gr">{h < 11 ? 'Günaydın' : h < 18 ? 'İyi günler' : 'İyi akşamlar'}</div><div className="hero-date">{fmtD(T)}</div></div><span className="hero-pill"><Handshake aria-hidden />Kooperatif</span></div>;

  const rakamlar = (
      <Card title="Güncel rakamlar" icon={Activity} className="rakamlar">
        <div className="ticker">
          {FIYAT_KALEMLERI.map((k) => {
            const o = fiyatOzet(veri.fiyatlar[k.kod], T);
            if (!o) return null;
            const iyi = k.satis ? o.degisim > 0 : o.degisim < 0;
            return (
              <button className="tick" key={k.kod} onClick={() => nav('/fiyat')} aria-label={`${k.ad} fiyat geçmişi`}>
                <span className="tick-h">{k.ad}</span>
                <span className="tick-p num">₺{nf(o.fiyat, 2)}</span>
                <span className="tick-u">{k.birim}{k.torbaKg ? ` • ${k.torbaKg} kg` : ''}</span>
                <span className={`tick-c num ${o.degisim === 0 ? '' : iyi ? 'up' : 'down'}`}>{o.degisim > 0 ? '▲' : o.degisim < 0 ? '▼' : '■'} %{nf(Math.abs(o.degisim), 1)}</span>
                {k.kaynak && <span className="tick-s">{k.kaynak} • {fmtDs(o.tarih)}</span>}
              </button>
            );
          })}
        </div>
        <div className="parite"><Scale aria-hidden /><span>1 torba süt yemi = <b className="num">{nf(fiyatOzet(veri.fiyatlar.sutyem, T)!.fiyat / fiyatOzet(veri.fiyatlar.sut, T)!.fiyat, 1)} kg</b> süt • 1 kg dana karkas = <b className="num">{nf(fiyatOzet(veri.fiyatlar.dana, T)!.fiyat / fiyatOzet(veri.fiyatlar.sut, T)!.fiyat, 1)} kg</b> süt</span></div>
      </Card>
  );

  const icerik = (
    <>
      <div className="kolonlar">
      <div className="kolon">
      <section className="hero">
        {ust}
        <div>
          {finansGorur ? <>
          <div className="hero-lbl">Kooperatif cari bakiye</div>
          <div className="hero-bal num">{bal >= 0 ? '+' : '−'}₺{nf(Math.abs(bal), 2)}</div>
          <div className="hero-lbl">{bal >= 0 ? 'Kooperatiften alacaklısınız' : 'Kooperatife borçlusunuz'} • {cap(T.toLocaleDateString('tr-TR', { month: 'long' }))} devreden ₺{nf(buAy.dev)}</div>
          </> : <div className="hero-lbl">{veri.isletme.ad}</div>}
        </div>
        <div className="hero-stats">
          <button onClick={() => nav('/sut')}><span>Dünkü süt</span><b className="num">{nf(dun?.total ?? 0)} L</b></button>
          <button onClick={() => nav('/sut')}><span>Tank</span><b className="num">{nf(veri.tank.litre)} L</b></button>
          <button onClick={() => nav('/hayvanlar')}><span>Aktif hayvan</span><b className="num">{aktif.length}</b></button>
        </div>
      </section>
      {!pano && <HavaKarti />}

      <nav className="qa" aria-label="Hızlı işlemler">
        <button onClick={() => nav('/sut?ekle=1')}><span className="qai g"><Milk aria-hidden /></span>Süt gir</button>
        <button onClick={() => nav('/yem?ekle=1')}><span className="qai e"><Wheat aria-hidden /></span>Yem gir</button>
        <button onClick={() => nav('/fiyat?ekle=')}><span className="qai b"><Tag aria-hidden /></span>Fiyat gir</button>
        <button onClick={() => nav('/finans')}><span className="qai w"><FileText aria-hidden /></span>Ekstre</button>
      </nav>
      <BugunkuIsler />
      </div>

      <div className="kolon">
      {pano ? <HavaKarti /> : rakamlar}
      </div>
      </div>

      <div className={finansGorur ? 'kolonlar' : ''} style={finansGorur ? undefined : { display: 'contents' }}>
      <div className="kolon">
      <Card title="Süt" icon={Milk} right={<Segmented label="Süt grafiği dönemi" value={donem} onChange={(v) => { setDonem(v); store.set('sutDonem', v); }} options={[{ v: 'Haftalık', l: 'Haftalık' }, { v: 'Aylık', l: 'Aylık' }, { v: 'Yıllık', l: 'Yıllık' }]} />}>
        <div className="muted" style={{ margin: '-4px 0 8px' }}>{s.baslik}</div>
        <div className="summary-row num">
          <div><b>{nf(s.cur)} L</b><span>Toplam</span></div>
          <div><b>{nf(s.gun ? s.cur / s.gun : 0, 1)} L</b><span>Günlük ortalama</span></div>
          {s.degisim != null && <div><b className={`delta ${s.degisim >= 0 ? 'up' : 'down'}`} style={{ fontSize: 20 }}>{s.degisim >= 0 ? '▲' : '▼'} %{nf(Math.abs(s.degisim), 1)}</b><span>Önceki döneme göre</span></div>}
        </div>
        <XYChart etiket="Süt grafiği: toplam, satılan ve buzağıya verilen" xEtiketleri={s.lab} yBicim={(v) => nf(v) + ' L'}
          seriler={[{ ad: 'Toplam', renk: '--s-total', veri: s.tot, gizli: gizli.tot, kalinlik: 3 }, { ad: 'Satılan', renk: '--s-sold', veri: s.sold, gizli: gizli.sold }, { ad: 'Buzağıya', renk: '--s-calf', veri: s.calf, gizli: gizli.calf }]}
          ipucu={(i) => <><b>{s.lab[i]}</b>{s.tot[i] == null ? <><br />Kayıt yok</> : <><br />Toplam: {nf(s.tot[i]!)} L<br />Satılan: {nf(s.sold[i]!)} L<br />Buzağıya: {nf(s.calf[i]!)} L</>}</>} />
        <div className="legend">
          {([['tot', 'Toplam süt', '--s-total'], ['sold', 'Satılan süt', '--s-sold'], ['calf', 'Buzağıya verilen', '--s-calf']] as const).map(([k, l, c]) => (
            <button key={k} aria-pressed={!gizli[k]} onClick={() => setGizli({ ...gizli, [k]: !gizli[k] })}><span className="sw" style={{ background: `var(${c})` }} />{l}</button>
          ))}
        </div>
      </Card>
      </div>

      {finansGorur && <div className="kolon"><Card title={`${cap(gecen.s.toLocaleDateString('tr-TR', { month: 'long' }))} karnesi`} icon={FileText} right={<button className="btn sm" onClick={() => nav('/finans')}>Ekstre <ChevronRight aria-hidden /></button>}>
        {satir('Önceki aydan devreden', gecen.dev + gecen.acilis)}
        {satir('Teslim edilen süt', gecen.sut, nf(gecen.sutKg) + ' kg')}
        {satir('Alınan yem', gecen.yem, nf(gecen.yemTorba) + ' torba')}
        {satir('Kesintiler', gecen.kesinti)}
        {satir('Ayın net sonucu', gecen.ayNet, 'süt − yem − kesinti')}
        {satir('Tahsilat ve ödemeler', gecen.para)}
        <div className="krow total"><span>{sonrakiAy} ayına devreden</span><b className="num" style={{ color: gecen.son >= 0 ? 'var(--ok)' : 'var(--danger)' }}>{tlSigned(gecen.son)}</b></div>
      </Card></div>}
      </div>

      <div className="dash-grid">
        <Card title="Hayvan dağılımı" icon={ChartPie}>
          <div className="pie-wrap">
            <div className="pie-box"><Donut etiket="Kategoriye göre aktif hayvan" dilimler={kats} onSec={(i) => nav('/hayvanlar?f=' + encodeURIComponent(kats[i].ad))} /><div className="pie-center"><div><b className="num">{aktif.length}</b><br /><span>aktif hayvan</span></div></div></div>
            <div className="pie-list">{kats.map((x) => (
              <button key={x.ad} className="pie-row" onClick={() => nav('/hayvanlar?f=' + encodeURIComponent(x.ad))}><span className="sw" style={{ background: `var(${x.renk})` }} />{x.ad}<span className="n num">{x.deger}</span><span className="p num">%{nf(aktif.length ? (x.deger / aktif.length) * 100 : 0)}</span></button>
            ))}</div>
          </div>
        </Card>
        <Card title="İnek durumu" icon={Heart}>
          <div className="pie-wrap">
            <div className="pie-box"><Donut etiket="İnek ve düvelerin üreme durumu" dilimler={uremeDilim} onSec={(i) => nav('/hayvanlar?f=' + encodeURIComponent(uremeDilim[i].ad))} /><div className="pie-center"><div><b className="num">{uremeDilim.reduce((a, x) => a + x.deger, 0)}</b><br /><span>inek + düve</span></div></div></div>
            <div className="pie-list">{uremeDilim.map((x) => (
              <button key={x.ad} className="pie-row" onClick={() => nav('/hayvanlar?f=' + encodeURIComponent(x.ad))}><span className="sw" style={{ background: `var(${x.renk})` }} />{x.ad}<span className="n num">{x.deger}</span></button>
            ))}</div>
          </div>
        </Card>
      </div>
    </>
  );
  if (!pano) return icerik;
  return (
    <div className="pano">
      <div className="pano-ana">{icerik}</div>
      <aside className="pano-yan" aria-label="Güncel rakamlar">{rakamlar}</aside>
    </div>
  );
}
