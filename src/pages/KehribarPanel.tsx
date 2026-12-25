/**
 * Kehribar temasının ana sayfası (Sürüm 5.20, işletme sahibinin seçtiği örnek tasarım): üstte koyu zeminde sıradaki iş,
 * altında düz satırlar. Görev buradan tamamlanır ve geri alınır; hatırlatma, kaydı girilince kendiliğinden kalktığı için ilgili sayfayı açar.
 * Fiyat listesi, grafikler ve öteki kartlar kaybolmaz: en alttaki "Bütün kartlar" ile aynı sayfada açılır (`kartlar`).
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronDown, ChevronRight, Milk, Undo2 } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { useApp } from '../state/AppContext';
import { useBugunSatirlari, type BugunSatiri } from '../components/BugunKarti';
import { useHava } from '../components/HavaKarti';
import { ayYazi, useSutMaliyet } from '../components/SutMaliyetKarti';
import { UrunMenusu } from '../components/UrunMenusu';
import { bakiye } from '../domain/koop';
import { fiyatOzet } from '../domain/fiyat';
import type { Gorev } from '../domain/types';
import { havaAd, yagisUyarisi } from '../lib/hava';
import { addDays, isoD, nf, today } from '../lib/format';

const KALAN = 5;

/** "Acil • Bugün • TR34 0001 Sarıkız" → vade kalın, hayvan yanında */
function IsAlti({ x }: { x: BugunSatiri }) {
  const p = x.alt.split(' • '), n = p[0] === 'Acil' ? 2 : 1;
  const vade = p.slice(0, n).map((y, i) => (i ? y.toLocaleLowerCase('tr-TR') : y)).join(', ');
  return <p><b>{vade}{p.length > n ? '.' : ''}</b> {p.slice(n).join(' • ')}</p>;
}

export function KehribarPanel({ kartlar }: { kartlar: ReactNode }) {
  const nav = useNavigate();
  const { toast } = useApp();
  const { veri, yaz: w } = useVeri();
  const { sirali, toplam } = useBugunSatirlari();
  const { h: hava } = useHava();
  /** "Sonra" denilenler; yalnız bu ekranda sırayı değiştirir, iş silinmez veya ertelenmez */
  const [sonra, setSonra] = useState<string[]>([]);
  const [one, setOne] = useState<string | null>(null);
  const [son, setSon] = useState<Gorev | null>(null);
  const [bekle, setBekle] = useState(false);
  const [acik, setAcik] = useState(false);
  const detay = useRef<HTMLDivElement>(null);
  const havayaGit = useRef(false);
  useEffect(() => {
    if (!acik || !havayaGit.current) return;
    havayaGit.current = false;
    (detay.current?.querySelector('.hava-p') ?? detay.current)?.scrollIntoView({ block: 'center' });
  }, [acik]);

  const isler = sirali.filter((x) => x.k !== 'sut');
  const is = isler.find((x) => x.k === one) ?? isler.find((x) => !sonra.includes(x.k)) ?? isler[0];
  const kalan = isler.filter((x) => x !== is);
  // Fotoğraf zorunluysa iş, görev sayfasında fotoğrafla tamamlanır
  const g = veri.isletme.ayar.gorevFoto === 'zorunlu' ? undefined : is?.gorev;
  const yaptim = async () => {
    if (!g) { is?.git(); return; }
    setBekle(true);
    const e = await w.gorevTamamla(g);
    setBekle(false);
    if (e) { toast(e); return; }
    setSon(g); setOne(null);
  };
  const geriAl = async () => {
    if (!son) return;
    const e = await w.gorevGeriAl(son);
    if (typeof e === 'string') { toast(e); return; }
    setOne('g:' + son.id); setSon(null);
  };
  const sonraya = () => {
    if (!is) return;
    const y = [...sonra.filter((k) => k !== is.k), is.k];
    setSonra(isler.every((x) => y.includes(x.k)) ? [] : y); setOne(null); setSon(null);
  };

  const T = today();
  const sut = veri.sut[isoD(T)], dun = veri.sut[isoD(addDays(T, -1))];
  const fark = sut && dun ? Math.round((sut.total - dun.total) * 10) / 10 : null;
  const { x: sm } = useSutMaliyet();
  const bal = bakiye(veri.koop), tank = Math.max(0, veri.tank.litre), sf = fiyatOzet(veri.fiyatlar.sut, T);
  const durum: { ad: string; alt?: string; deger: string; git: () => void }[] = [
    ...(veri.isletme.rol !== 'personel' ? [{ ad: bal < -0.005 ? 'Kooperatife borcunuz' : 'Kooperatifteki alacağınız', alt: Math.abs(bal) < 0.005 ? 'Hesap denk' : undefined, deger: `₺${nf(Math.abs(bal))}`, git: () => nav('/finans') }] : []),
    { ad: 'Tanktaki süt', alt: veri.tank.kapasite > 0 ? `Tankın %${nf(Math.min(100, (tank / veri.tank.kapasite) * 100))} kadarı dolu` : undefined, deger: `${nf(tank)} L`, git: () => nav('/sut') },
    sf ? { ad: 'Süt fiyatı', alt: Math.abs(sf.degisim) < 0.05 ? undefined : `Öncekine göre %${nf(Math.abs(sf.degisim), 1)} ${sf.degisim > 0 ? 'arttı' : 'azaldı'}`, deger: `₺${nf(sf.fiyat, 2)}`, git: () => nav('/fiyat') }
      : { ad: 'Süt fiyatı', alt: 'Henüz girilmedi', deger: 'Gir', git: () => nav('/fiyat?ekle=') },
    ...(sm?.durum === 'tamam' ? [{ ad: 'Bir litre sütün maliyeti', alt: sm.kalan == null ? ayYazi(sm) : `${ayYazi(sm)}, litrede ₺${nf(Math.abs(sm.kalan), 2)} ${sm.kalan < 0 ? 'zarar' : 'kalıyor'}`, deger: `₺${nf(sm.maliyet!, 2)}`, git: () => nav('/maliyet') }] : []),
    ...(hava ? [{ ad: havaAd(hava.kod).ad, alt: yagisUyarisi(hava) ?? 'Yağış beklenmiyor', deger: `${Math.round(hava.sicaklik)}°`, git: () => { if (acik) detay.current?.querySelector('.hava-p')?.scrollIntoView({ block: 'center' }); else { havayaGit.current = true; setAcik(true); } } }] : []),
    { ad: 'Sürüdeki hayvan', deger: nf(veri.hayvanlar.filter((a) => a.yasam === 'Aktif').length), git: () => nav('/hayvanlar') },
  ];

  return (
    <div className="khp">
      <div className="khp-sol">
        <section className="khp-gece" aria-label="Sıradaki iş">
          <div className="khp-is" key={is?.k ?? 'bos'} aria-live="polite">
            {is ? <><h1>{is.baslik}</h1><IsAlti x={is} /></> : <><h1>Bugünün işleri bitti</h1><p>Yeni iş çıkınca burada görünür.</p></>}
          </div>
          {is && <div className="khp-dug">
            <button className="btn primary" onClick={() => void yaptim()} disabled={bekle}>{g && <Check aria-hidden />}{g ? 'Yaptım' : is.gorev ? 'Görevi aç' : 'Kaydı aç'}</button>
            {kalan.length > 0 && <button className="btn khp-sonra" onClick={sonraya}>Sonra</button>}
          </div>}
          {son && <div className="khp-geri" role="status"><span>{son.baslik}: yapıldı</span><button onClick={() => void geriAl()}><Undo2 aria-hidden />Geri al</button></div>}
        </section>
        <button className="khp-sut" onClick={() => nav('/sut?ekle=1')}><Milk aria-hidden />
          <span>{sut ? <><b>Bugün {nf(sut.total, Number.isInteger(sut.total) ? 0 : 1)} L süt</b>{fark != null && <small>{fark === 0 ? 'Dünle aynı' : `Dünden ${nf(Math.abs(fark), Number.isInteger(fark) ? 0 : 1)} L ${fark < 0 ? 'az' : 'fazla'}`}</small>}</>
            : <><b>Bugünün sütü yazılmadı</b>{dun && <small>Dün {nf(dun.total)} L</small>}</>}</span>
          <span className="khp-yaz">{sut ? 'Düzelt' : 'Yaz'}</span></button>
        {kalan.length > 0 && <section className="khp-bol"><div className="khp-bas"><h2>Sonraki işler</h2><button className="linkbtn" onClick={() => nav('/gorevler')}>Tümü ({toplam})</button></div>
          <ul>{kalan.slice(0, KALAN).map((x) => <li key={x.k}><button className="khp-satir" onClick={() => { setOne(x.k); setSon(null); window.scrollTo({ top: 0 }); }}>
            <span><b>{x.baslik}</b><small className={x.ton === 'acil' ? 'k' : ''}>{x.alt.replace(/^Acil • /, '')}</small></span><ChevronRight aria-hidden /></button></li>)}</ul></section>}
      </div>
      <div className="khp-sag">
        <section className="khp-bol khp-durum"><h2>Çiftliğin durumu</h2>
          <ul>{durum.map((x) => <li key={x.ad}><button className="khp-satir" onClick={x.git}><span>{x.ad}{x.alt && <small>{x.alt}</small>}</span><strong className="num">{x.deger}</strong></button></li>)}
            <li><button className="khp-satir" aria-expanded={acik} onClick={() => setAcik(!acik)}><span>Bütün kartlar<small>Fiyatlar, grafikler, karne, hava</small></span><ChevronDown aria-hidden /></button></li></ul></section>
        <div className="khp-urun"><UrunMenusu serit simdi="farm" /></div>
      </div>
      {acik && <div className="khp-detay" ref={detay}>{kartlar}</div>}
    </div>
  );
}
