import { FiyatKutuSecici, TickGorsel } from '../components/TickGorsel';
import { tickSinif, useFiyatKutu } from '../lib/fiyatKutu';
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { PanelDuzeni } from '../components/PanelDuzeni';
import type { KartId } from '../domain/panelDuzen';
import { useNavigate } from 'react-router-dom';
import { BugunkuIsler } from './Gorevler';
import { HavaKarti } from '../components/HavaKarti';
import { BugunKarti } from '../components/BugunKarti';
import { Activity, ChartPie, FileText, Heart, Milk, Scale, Tag, Wheat, ChevronRight, ChevronLeft, ChevronDown, ChevronUp } from 'lucide-react';
import { HavaSatiri, Selam, SutOzeti, TankVeKooperatif, type PanelOzet } from '../features/panel/bloklar';
import { panelDuzeni, type PanelBlok } from '../features/panel/panelDuzeni';
import { useVeri } from '../data/VeriContext';
import type { SutGun } from '../domain/types';
import { addDays, ayAd, cap, fmtD, fmtDs, isoD, nf, today, tlSigned } from '../lib/format';
import { bakiye, koopAy } from '../domain/koop';
import { FIYAT_KALEMLERI, fiyatOzet, torbaKgTarihte } from '../domain/fiyat';
import { useFiyatKilidi } from '../data/fiyatKilidi';
import { AY_ADI } from '../domain/fiyatKilidi';
import { CanliIsaret, useKoopYemCanli } from '../components/Kooperatifim';
import { YEM_BIRIM_AD, yemDegisim, yemDiger } from '../domain/kooperatif';
import { YEM_TUR_KOD } from '../domain/fiyatKilidi';
import { kategori, uremeBilgi } from '../domain/hayvan';
import { Card, Segmented } from '../components/ui';
import { XYChart } from '../components/charts/XYChart';
import { Donut } from '../components/charts/Donut';
import { store } from '../lib/storage';
import { useGorunum } from '../lib/gorunum';
import { useGenisEkran } from '../lib/genisEkran';
import { ALIM_GRUPLARI, alimlar, koopAlimlari, yemAlimSerisi, type YemDonem } from '../domain/yemAlim';

/** Yana kaydırılan grafik alanı (Bölüm 6.1): noktalar ve oklarla da geçilir, son bakılan grafik hatırlanır */
function GrafikKarusel({ slaytlar }: { slaytlar: { ad: string; icerik: ReactNode }[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(() => Math.min(Math.max(0, Number(store.get('grafikSlayt', 0)) || 0), slaytlar.length - 1));
  useEffect(() => { const el = ref.current; if (el && i) el.scrollLeft = el.clientWidth * i; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const sec = (n: number) => { setI(n); store.set('grafikSlayt', n); };
  const git = (n: number) => { const el = ref.current; if (el) el.scrollTo({ left: el.clientWidth * n, behavior: 'smooth' }); sec(n); };
  const kaydi = () => {
    const el = ref.current; if (!el || !el.clientWidth) return;
    const n = Math.round(el.scrollLeft / el.clientWidth);
    if (n !== i) sec(n);
  };
  return (
    <div className="carousel-wrap grafik-karusel">
      <div className="carousel" ref={ref} onScroll={kaydi}>
        {slaytlar.map((s, k) => <div className="slide" key={s.ad} data-aktif={k === i}>{s.icerik}</div>)}
      </div>
      <div className="car-nav">
        <button className="arrow" aria-label="Önceki grafik" disabled={i === 0} onClick={() => git(i - 1)}><ChevronLeft aria-hidden /></button>
        <div className="dots">{slaytlar.map((s, k) => <button key={s.ad} aria-label={s.ad} aria-current={k === i} onClick={() => git(k)}><span /></button>)}</div>
        <button className="arrow" aria-label="Sonraki grafik" disabled={i === slaytlar.length - 1} onClick={() => git(i + 1)}><ChevronRight aria-hidden /></button>
      </div>
    </div>
  );
}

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
  const gor = useGorunum();
  const genis = useGenisEkran();
  /** Geniş panel teması (yalnız bilgisayar ekranında): hava sağ üstte, güncel rakamlar en sağda dikey sütun. */
  const pano = gor.gorunum === 'klasik' && gor.renk === 'panorama' && genis;

  const T = today();
  const [digerAcik, setDigerAcik] = useState(() => store.get('panelDigerAcik', false));
  const [donem, setDonem] = useState<Donem>(() => store.get('sutDonem', 'Haftalık'));
  const [gizli, setGizli] = useState<Record<string, boolean>>({});
  const [yDonem, setYDonem] = useState<YemDonem>(() => store.get('yemDonem', 'Aylık'));
  const [yGizli, setYGizli] = useState<Record<string, boolean>>({});
  const { veri } = useVeri();
  const { kilitli } = useFiyatKilidi(); // Sürüm 3.95: kooperatifin belirlediği fiyatlar şeritte 'Kooperatif' diye işaretlenir
  // Sürüm 4.07: kooperatifin "Diğer" ürünleri (yonca, saman…) şeritte ayrı kutu; kooperatif fiyat değiştirince kutu kısa süre vurgulanır
  const ky = useKoopYemCanli();
  const kutu = useFiyatKutu();
  const kyYeniKod = new Set(ky.liste.filter((y) => ky.yeni.has(y.id) && !yemDiger(y)).map((y) => YEM_TUR_KOD[y.urun!]));
  // Örnek işletmede stok hareketi yok: yem alımları kooperatif carisinden alınır
  const alimL = useMemo(() => (veri.kaynak === 'demo' ? koopAlimlari(veri.koop) : alimlar(veri.yemHareket, veri.yemler)), [veri.kaynak, veri.koop, veri.yemHareket, veri.yemler]);
  const ys = useMemo(() => yemAlimSerisi(alimL, yDonem, today()), [alimL, yDonem]);
  const finansGorur = veri.isletme.rol !== 'personel';
  const koop = veri.koop;
  const bal = bakiye(koop), gecen = koopAy(koop, new Date(T.getFullYear(), T.getMonth() - 1, 1));
  const dun = veri.sut[isoD(addDays(T, -1))];
  const aktif = veri.hayvanlar.filter((a) => a.yasam === 'Aktif');
  const s = useMemo(() => sutSerisi(veri.sut, donem), [veri.sut, donem]);
  const sonrakiAy = cap(new Date(gecen.s.getFullYear(), gecen.s.getMonth() + 1, 1).toLocaleDateString('tr-TR', { month: 'long' }));
  const kats = ['İnek', 'Düve', 'Tosun', 'Dana', 'Buzağı'].map((c) => ({ ad: c, deger: aktif.filter((a) => kategori(a) === c).length, renk: KAT_RENK[c] }));
  const inekler = aktif.map((a) => uremeBilgi(a)).filter(Boolean);
  // Sürüm 3.50: doğum sonrası dinlenmedeki ve tohumlama yaşına gelmemiş düveler de sayılır (ortadaki sayı tüm inek + düve sayısıdır)
  const uremeDilim = [{ ad: 'Boş', renk: '--warn' }, { ad: 'Tohumlandı', renk: '--info' }, { ad: 'Gebe', renk: '--ok' }, { ad: 'Dinlenmede', renk: '--s-other' }, { ad: 'Genç', renk: '--c-duve' }]
    .map((x) => ({ ...x, deger: inekler.filter((u) => u!.durum === x.ad).length })).filter((x, i) => i < 3 || x.deger > 0);
  const satir = (l: string, v: number, alt?: string) => (
    <div className="krow"><span>{l}{alt && <small>{alt}</small>}</span><b className="num" style={{ color: v > 0 ? 'var(--ok)' : v < 0 ? 'var(--danger)' : 'var(--text-2)' }}>{tlSigned(v)}</b></div>
  );
  const h = new Date().getHours();

  const ust = <div className="hero-top"><div><div className="hero-gr">{h < 11 ? 'Günaydın' : h < 18 ? 'İyi günler' : 'İyi akşamlar'}</div><div className="hero-date">{cap(T.toLocaleDateString('tr-TR', { weekday: 'long' }))}, {fmtD(T)}</div></div>
    {finansGorur && <button className={'hero-fin' + (bal < 0 ? ' borc' : '')} onClick={() => nav('/finans')} aria-label={`Kooperatif cari bakiye: ${bal >= 0 ? 'alacak' : 'borç'} ₺${nf(Math.abs(bal), 2)}`}>
      <span>Kooperatif (bugün)</span><b className="num">₺{nf(Math.abs(bal))}</b><em>{Math.abs(bal) < 0.005 ? 'hesap denk' : bal > 0 ? 'alacaklısınız' : 'borçlusunuz'}</em></button>}</div>;
  const onceki = veri.sut[isoD(addDays(T, -2))];
  const sutDeg = dun && onceki && onceki.total > 0 ? ((dun.total - onceki.total) / onceki.total) * 100 : null;
  const rakamlar = (
      <Card title="Güncel rakamlar" icon={Activity} className="rakamlar" right={<div className="rakam-sag">{ky.koop && <CanliIsaret />}<FiyatKutuSecici /></div>}>
        <div className="ticker">
          {FIYAT_KALEMLERI.map((k) => {
            const o = fiyatOzet(veri.fiyatlar[k.kod], T, k.torbaKg);
            if (!o) return null;
            const iyi = k.satis ? o.degisim > 0 : o.degisim < 0;
            return (
              <button className={'tick' + tickSinif(kutu) + (kyYeniKod.has(k.kod) ? ' yeni' : '')} key={k.kod} onClick={() => nav('/fiyat')} aria-label={`${k.ad} fiyat geçmişi`}>
                <TickGorsel urun={k.kod} gorunum={kutu} />
                <span className="tick-h">{k.ad}</span>
                <span className="tick-p num">₺{nf(o.fiyat, 2)}</span>
                <span className="tick-u">{k.birim}{k.torbaKg ? ` • ${nf(torbaKgTarihte(veri.fiyatlar[k.kod], T, k.torbaKg)!)} kg` : ''}</span>
                <span className={`tick-c num ${o.degisim === 0 ? '' : iyi ? 'up' : 'down'}`}>{o.degisim > 0 ? '▲' : o.degisim < 0 ? '▼' : '■'} %{nf(Math.abs(o.degisim), 1)}</span>
                {k.kaynak ? <span className="tick-s">{k.kaynak} • {fmtDs(o.tarih)}</span>
                  : kilitli.has(k.kod) && <span className="tick-s">Kooperatif • {k.kod === 'sut' ? AY_ADI[o.tarih.getMonth()] : fmtDs(o.tarih)}</span>}
              </button>
            );
          })}
          {ky.liste.filter(yemDiger).map((y) => {
            const dg = yemDegisim(y);
            const deg = dg != null && Math.abs(dg) >= 0.05 ? dg : 0;
            return (
              <button className={'tick tick-koop' + tickSinif(kutu) + (ky.yeni.has(y.id) ? ' yeni' : '')} key={y.id} onClick={() => nav('/fiyat#ky-' + y.id)} aria-label={`${y.ad} fiyat geçmişi (${ky.koop})`}>
                <TickGorsel urun={y.ad} gorunum={kutu} />
                <span className="tick-h">{y.ad}</span>
                <span className="tick-p num">₺{nf(y.fiyat, 2)}</span>
                <span className="tick-u">₺/{YEM_BIRIM_AD[y.birim]}{y.birim === 'torba' && y.torbaKg ? ` • ${nf(y.torbaKg)} kg` : ''}</span>
                <span className={`tick-c num ${deg === 0 ? '' : deg < 0 ? 'up' : 'down'}`}>{deg > 0 ? '▲' : deg < 0 ? '▼' : '■'} %{nf(Math.abs(deg), 1)}</span>
                <span className="tick-s">Kooperatif • {fmtDs(new Date(y.guncelleme))}</span>
              </button>
            );
          })}
        </div>
        {ky.yeni.size > 0 && <p className="koop-yem-not" role="status">{ky.koop} fiyatı güncelledi.</p>}
        {(() => {
          // Fiyat girilmemişse (yeni işletme, temizlenmiş veriler) oran gösterilmez; boş ekran yerine fiyat girişine yönlendirilir (Sürüm 3.52)
          const f = (k: keyof typeof veri.fiyatlar) => fiyatOzet(veri.fiyatlar[k], T)?.fiyat;
          const sut = f('sut'), yem = f('sutyem'), dana = f('dana');
          const ykg = torbaKgTarihte(veri.fiyatlar.sutyem, T, 50);
          const parca = [yem && sut ? <>1 torba{ykg !== 50 ? ` (${nf(ykg!)} kg)` : ''} süt yemi = <b className="num">{nf(yem / sut, 1)} litre</b> süt</> : null, dana && sut ? <>1 kg dana karkas = <b className="num">{nf(dana / sut, 1)} litre</b> süt</> : null].filter(Boolean);
          if (!sut) return <button className="btn block" onClick={() => nav('/fiyat')}><Scale aria-hidden />Süt fiyatını girin (fiyat listesi)</button>;
          return parca.length ? <div className="parite"><Scale aria-hidden /><span>{parca.map((x, n) => <Fragment key={n}>{n > 0 && ' • '}{x}</Fragment>)}</span></div> : null;
        })()}
      </Card>
  );

  const sutKart = (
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
  );

  const yemKart = (
      <Card title="Yem alımı" icon={Wheat} right={<Segmented label="Yem grafiği dönemi" value={yDonem} onChange={(v) => { setYDonem(v); store.set('yemDonem', v); }} options={[{ v: 'Aylık', l: 'Aylık' }, { v: 'Yıllık', l: 'Yıllık' }]} />}>
        <div className="muted" style={{ margin: '-4px 0 8px' }}>{ys.baslik}</div>
        <div className="summary-row num">
          <div><b>{nf(ys.toplam.kg.top)} kg</b><span>Toplam alım</span></div>
          {ys.toplam.torba > 0 && <div><b>{nf(ys.toplam.torba)}</b><span>torba</span></div>}
          {finansGorur && <div><b>₺{nf(ys.toplam.tl)}</b><span>Tutar</span></div>}
        </div>
        <XYChart etiket="Yem grafiği: süt yemi, besi yemi, buzağı yemi ve toplam alım" xEtiketleri={ys.lab} yBicim={(v) => nf(v) + ' kg'} sifirdan
          seriler={[{ ad: 'Toplam', renk: '--s-total', veri: ys.noktalar.map((n) => n.kg.top), gizli: yGizli.top, kalinlik: 3 },
            ...ALIM_GRUPLARI.map((g) => ({ ad: g.ad, renk: g.renk, veri: ys.noktalar.map((n) => n.kg[g.k]), gizli: yGizli[g.k] }))]}
          ipucu={(i) => { const n = ys.noktalar[i]; return <><b>{ys.lab[i]}</b>{!n.kg.top ? <><br />Alım yok</> : <>{ALIM_GRUPLARI.filter((g) => n.kg[g.k]).map((g) => <span key={g.k}><br />{g.ad}: {nf(n.kg[g.k])} kg</span>)}<br />Toplam: {nf(n.kg.top)} kg{n.torba > 0 ? ` • ${nf(n.torba)} torba` : ''}{finansGorur && n.tl > 0 ? <><br />Tutar: ₺{nf(n.tl)}</> : null}</>}</>; }} />
        <div className="legend">
          {([['top', 'Toplam', '--s-total'], ...ALIM_GRUPLARI.map((g) => [g.k, g.ad, g.renk])] as [string, string, string][]).map(([k, l, c]) => (
            <button key={k} aria-pressed={!yGizli[k]} onClick={() => setYGizli({ ...yGizli, [k]: !yGizli[k] })}><span className="sw" style={{ background: `var(${c})` }} />{l}</button>
          ))}
        </div>
        <small className="muted">{ys.toplam.kg.top ? 'Torbalı yem alımları (süt, besi, buzağı yemi). Saman, silaj ve kuru ot bu grafikte yok.' : 'Bu dönemde süt, besi veya buzağı yemi alımı girilmemiş.'}</small>
      </Card>
  );

  const kartlar: Record<KartId, ReactNode> = {
    karsilama: (
      <section className="hero hero-kisa" aria-label="Karşılama ve ana rakamlar">
        {ust}
        <div className="hero-stats">
          <button onClick={() => nav('/sut')}><span>Dünkü süt</span><b className={dun ? 'num' : 'hs-bos'}>{dun ? nf(dun.total) + ' L' : 'Girilmedi'}</b>
            {sutDeg != null && <em className="num">{sutDeg >= 0 ? '▲' : '▼'} %{nf(Math.abs(sutDeg), 0)}</em>}</button>
          <button onClick={() => nav('/sut')}><span>Tank</span><b className="num">{nf(Math.max(0, veri.tank.litre))} L</b>
            {veri.tank.kapasite > 0 && <em className="num">%{nf(Math.min(100, (Math.max(0, veri.tank.litre) / veri.tank.kapasite) * 100))} dolu</em>}</button>
          <button onClick={() => nav('/hayvanlar')}><span>Hayvan</span><b className="num">{aktif.length}</b><em>aktif</em></button>
        </div>
      </section>
    ),
    hizli: (
      <nav className="qa" aria-label="Hızlı işlemler">
        <button onClick={() => nav('/sut?ekle=1')}><span className="qai g"><Milk aria-hidden /></span>Süt gir</button>
        <button onClick={() => nav('/yem?ekle=1')}><span className="qai e"><Wheat aria-hidden /></span>Yem gir</button>
        <button onClick={() => nav('/fiyat?ekle=')}><span className="qai b"><Tag aria-hidden /></span>Fiyat gir</button>
        <button onClick={() => nav('/finans')}><span className="qai w"><FileText aria-hidden /></span>Ekstre</button>
      </nav>
    ),
    bugun: <BugunKarti />,
    isler: <BugunkuIsler />,
    hava: <HavaKarti />,
    rakamlar,
    sut: <GrafikKarusel slaytlar={[{ ad: 'Süt grafiği', icerik: sutKart }, { ad: 'Yem grafiği', icerik: yemKart }]} />,
    // Sürüm 4.02 (simülasyon): yeni işletmede hep sıfır olan karne ve hayvan kartları gösterilmez (ilk ekran kalabalıklaşmasın)
    karne: finansGorur && [gecen.dev + gecen.acilis, gecen.sut, gecen.yem, gecen.kesinti, gecen.para, gecen.son].some((v) => Math.abs(v) >= 0.005) ? (<Card title={`${cap(gecen.s.toLocaleDateString('tr-TR', { month: 'long' }))} karnesi (geçen ay)`} icon={FileText} right={<button className="btn sm" onClick={() => nav('/finans')}>Ekstre <ChevronRight aria-hidden /></button>}>
        {satir('Önceki aydan devreden', gecen.dev + gecen.acilis)}
        {satir('Teslim edilen süt', gecen.sut, nf(gecen.sutKg) + ' L')}
        {satir('Alınan yem', gecen.yem, nf(gecen.yemTorba) + ' torba')}
        {satir('Kesintiler', gecen.kesinti)}
        {satir('Ayın net sonucu', gecen.ayNet, 'süt − yem − kesinti')}
        {satir('Tahsilat ve ödemeler', gecen.para)}
        <div className="krow total"><span>{sonrakiAy} ayına devreden</span><b className="num" style={{ color: gecen.son >= 0 ? 'var(--ok)' : 'var(--danger)' }}>{tlSigned(gecen.son)}</b></div>
      </Card>) : null,
    dagilim: aktif.length === 0 ? null : (
        <Card title="Hayvan dağılımı" icon={ChartPie}>
          <div className="pie-wrap">
            <div className="pie-box"><Donut etiket="Kategoriye göre aktif hayvan" dilimler={kats} onSec={(i) => nav('/hayvanlar?f=' + encodeURIComponent(kats[i].ad))} /><div className="pie-center"><div><b className="num">{aktif.length}</b><br /><span>aktif hayvan</span></div></div></div>
            <div className="pie-list">{kats.map((x) => (
              <button key={x.ad} className="pie-row" onClick={() => nav('/hayvanlar?f=' + encodeURIComponent(x.ad))}><span className="sw" style={{ background: `var(${x.renk})` }} />{x.ad}<span className="n num">{x.deger}</span><span className="p num">%{nf(aktif.length ? (x.deger / aktif.length) * 100 : 0)}</span></button>
            ))}</div>
          </div>
        </Card>
    ),
    inek: uremeDilim.every((x) => !x.deger) ? null : (
        <Card title="İnek durumu" icon={Heart}>
          <div className="pie-wrap">
            <div className="pie-box"><Donut etiket="İnek ve düvelerin üreme durumu" dilimler={uremeDilim} onSec={(i) => nav('/hayvanlar?f=' + encodeURIComponent(uremeDilim[i].ad))} /><div className="pie-center"><div><b className="num">{uremeDilim.reduce((a, x) => a + x.deger, 0)}</b><br /><span>inek + düve</span></div></div></div>
            <div className="pie-list">{uremeDilim.map((x) => (
              <button key={x.ad} className="pie-row" onClick={() => nav('/hayvanlar?f=' + encodeURIComponent(x.ad))}><span className="sw" style={{ background: `var(${x.renk})` }} />{x.ad}<span className="n num">{x.deger}</span></button>
            ))}</div>
          </div>
        </Card>
    ),
  };

  const v2Duzen = panelDuzeni[gor.gorunum];
  if (v2Duzen) {
    // Tasarım v2 (Bölüm 5.2): ilk ekranda yalnız bugünü ilgilendiren bloklar; diğer kartlar kaybolmaz, "Diğer kartlar" altında durur
    const yedi = Array.from({ length: 7 }, (_, i) => { const d = addDays(T, i - 7); return { etiket: d.toLocaleDateString('tr-TR', { weekday: 'short' }), litre: veri.sut[isoD(d)]?.total ?? null }; });
    const o: PanelOzet = {
      selam: h < 11 ? 'Günaydın' : h < 18 ? 'İyi günler' : 'İyi akşamlar', tarih: `${cap(T.toLocaleDateString('tr-TR', { weekday: 'long' }))}, ${fmtD(T)}`,
      dunSut: dun ? dun.total : null, sutDegisim: sutDeg, yediGun: yedi,
      tankLitre: veri.tank.litre, tankKapasite: veri.tank.kapasite, kooperatif: finansGorur ? { bakiye: bal } : null,
    };
    const blok: Partial<Record<PanelBlok, ReactNode>> = {
      selam: <Selam o={o} />, sutOzeti: <SutOzeti o={o} />, tankVeKooperatif: <TankVeKooperatif o={o} />,
      bugun: <BugunKarti enCok={3} />, havaSatiri: <HavaSatiri />,
    };
    const digerKartlar = { ...kartlar, karsilama: null, hizli: null, bugun: null, hava: null };
    return (
      <div className="pb">
        {v2Duzen.map((b) => <Fragment key={b}>{blok[b]}</Fragment>)}
        <button type="button" className="pb-diger" aria-expanded={digerAcik} onClick={() => { setDigerAcik(!digerAcik); store.set('panelDigerAcik', !digerAcik); }}>
          {digerAcik ? 'Diğer kartları gizle' : 'Diğer kartlar: fiyatlar, grafikler, karne'}{digerAcik ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />}
        </button>
        {digerAcik && <PanelDuzeni kartlar={digerKartlar} tur={genis ? 'masa' : 'tel'} kullanici={veri.kaynak === 'supabase' ? veri.benId : undefined} />}
      </div>
    );
  }
  return <PanelDuzeni kartlar={kartlar} tur={genis ? (pano ? 'pano' : 'masa') : 'tel'} kullanici={veri.kaynak === 'supabase' ? veri.benId : undefined} />;
}
