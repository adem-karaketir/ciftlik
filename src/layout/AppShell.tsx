import { Suspense, useEffect, useState } from 'react';
import { SayfaIskeleti } from '../components/SayfaIskeleti';
import { OnayHost } from '../components/Onay';
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { KURULUM_ERTELE } from '../pages/Kurulum';
import { useBildirimPlani, useBugunSayi } from '../pages/Gorevler';
import { Baby, Bell, CircleHelp, CircleUser, Dna, House, LayoutGrid, Milk, Plus, Search, Syringe, Tag, Wallet, Wheat, WifiOff, CircleAlert } from 'lucide-react';
import { InekIkon } from '../components/InekIkon';
import { MARKA, useApp } from '../state/AppContext';
import { BottomSheet } from '../components/BottomSheet';
import { ToastHost } from '../components/Toast';
import { useVeri } from '../data/VeriContext';
import { aramaEslesir, kategori, uremeBilgi } from '../domain/hayvan';
import { demoMode, ornekModu, supabase } from '../lib/supabase';
import { Rehber } from '../components/Rehber';
import { HataSiniri } from '../components/HataSiniri';
import { YardimPaneli } from '../pages/Yardim';
import { AbonelikSeridi } from '../pages/Abonelik';
import { Avatar } from '../components/Avatar';
import { DuyuruSeridi } from '../components/DuyuruSeridi';
import { OrnekSeridi } from '../components/OrnekSeridi';
import { AsiGetirici } from '../components/AsiGetir';
import { UrunMenusu } from '../components/UrunMenusu';
import { HizliAi } from '../components/HizliAi';
import { DemoKoopFiyatEsitle } from '../data/fiyatKilidi';
import { useBaglanti, type BaglantiDurumu } from '../lib/baglanti';
import { BaglantiEtiketi } from '../components/BaglantiEtiketi';
import { today, fmtDs, isoD } from '../lib/format';
import { kupeKisa } from '../domain/kupeOku';

const SEKMELER = [
  { to: '/', ad: 'Ana Panel', I: House },
  { to: '/sut', ad: 'Süt', I: Milk },
  { to: '/hayvanlar', ad: 'Hayvanlar', I: InekIkon },
  { to: '/finans', ad: 'Finans', I: Wallet },
  { to: '/diger', ad: 'Diğer', I: LayoutGrid },
];
/** Sürüm 4.15: personel Finans'ı göremez; alt menüde onun yerine Sağlık durur */
const PERSONEL_SEKME = { to: '/saglik', ad: 'Sağlık', I: Syringe };

/** İnternet yokken sayfanın üstünde: ne çalışır, ne beklenir (Sürüm 4.09) */
function CevrimdisiSerit({ d, kopya, canli }: { d: BaglantiDurumu; kopya: number | null; canli: boolean }) {
  const z = kopya ? new Date(kopya) : null;
  const ne = z ? (isoD(z) === isoD(new Date()) ? 'bugün ' : fmtDs(z) + ' ') + z.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : '';
  return (
    <div className="cevrimdisi-serit" role="status">
      <WifiOff aria-hidden />
      <span><b>İnternet yok.</b> {canli ? <>{z ? `Telefondaki son veriler gösteriliyor (${ne}). ` : ''}Süt kayıtları telefonda saklanır, internet gelince kendiliğinden gönderilir{d.bekleyen ? ` (${d.bekleyen} kayıt bekliyor)` : ''}. Diğer kayıtlar için internet gerekir.</> : 'Uygulama telefondaki verilerle çalışmaya devam ediyor.'}</span>
    </div>
  );
}

export function AppShell() {
  const { isletmeAdi, skin } = useApp();
  const nav = useNavigate();
  const loc = useLocation();
  // Sayfa değişince en üstten başla (yalnız yol değişince; ?ekle=1 gibi parametrelerde kaydırma korunur)
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  const [hizli, setHizli] = useState(false);
  // Sürüm 4.40: aşağı kaydırırken + düğmesi kenara çekilir (satır oklarını ve "Gir" düğmelerini kapatmasın); yukarı kaydırınca geri gelir
  const [fabGizli, setFabGizli] = useState(false);
  useEffect(() => {
    let son = window.scrollY;
    const kaydir = () => {
      const y = window.scrollY, dip = window.innerHeight + y >= document.documentElement.scrollHeight - 24;
      if (Math.abs(y - son) < 8 && !dip) return;
      setFabGizli(dip || (y > son && y > 80));
      son = y;
    };
    window.addEventListener('scroll', kaydir, { passive: true });
    return () => window.removeEventListener('scroll', kaydir);
  }, []);
  const [ara, setAra] = useState(false);
  const [yardim, setYardim] = useState(false);
  const [q, setQ] = useState('');
  /** Hızlı menüden üreme işlemi seçildiyse arama penceresi yalnız inek ve düveleri listeler */
  const [secim, setSecim] = useState<null | 'tohumlama' | 'dogum' | 'tedavi'>(null);
  const { veri, kopyaZamani } = useVeri();
  // Sürüm 4.48: zildeki sayı "Bugün" kartıyla aynı hesaptan (görevler + hatırlatmalar)
  const { toplam: hatSay, acil: acilSay } = useBugunSayi();
  useBildirimPlani();
  // Sürüm 3.71: zilde yalnız acil işler sayılır (sürekli kırmızı sayı göz alıştırır); acil yoksa küçük nokta

  // Sürüm 4.09: bağlantı durumu her zaman yazılır (Çevrimiçi / Çevrimdışı, bekleyen kayıt, gönderiliyor)
  const bag = useBaglanti();
  const demoEtiket = demoMode || veri.hayvanlar.some((a) => a.isDemo);
  const benFoto = veri.uyeler.find((u) => u.id === veri.benId)?.foto;
  // Çevrimiçi sinyali: uygulama ekrandayken 2 dakikada bir (Sürüm 3.14; SQL eki yoksa sessizce geçilir)
  useEffect(() => {
    if (veri.kaynak !== 'supabase' || !supabase) return;
    const sb = supabase;
    const sinyal = () => { if (document.visibilityState === 'visible') void sb.rpc('ben_buradayim').then(() => undefined, () => undefined); };
    sinyal();
    const t = window.setInterval(sinyal, 120_000);
    document.addEventListener('visibilitychange', sinyal);
    return () => { window.clearInterval(t); document.removeEventListener('visibilitychange', sinyal); };
  }, [veri.kaynak]);
  // Kehribar'da + düğmesi alt çubuğun içindedir; hiçbir satırı kapatmadığı için her sayfada durur (Sürüm 5.20)
  const cubukta = skin === 'kehribar';
  /** Kehribar: ana sayfada üst çubuk koyu bölümün parçasıdır; hayvan sayfası telefonda fotoğrafla başlar */
  const khSayfa = !cubukta ? '' : loc.pathname === '/' ? ' kh-bugun' : /^\/hayvanlar\/[^/]+$/.test(loc.pathname) ? ' kh-hayvan' : '';
  const fab = cubukta || ['/', '/sut', '/hayvanlar'].includes(loc.pathname);
  // İşletme sahibi ilk girişte bir kez kurulum sihirbazına yönlendirilir ("Sonra" derse bu oturumda sorulmaz)
  const ertelendi = (() => { try { return sessionStorage.getItem(KURULUM_ERTELE) === '1'; } catch { return false; } })();
  const kurulumGerekli = veri.kaynak === 'supabase' && veri.isletme.rol === 'sahip' && !veri.isletme.kurulumTamam && !ertelendi;
  // Sürüm 4.48 (dış test raporu 6, H5): "Hangi inek doğurdu?" listesinde gebeler doğum tarihine göre en yakın üstte, beklenen doğum yazılır
  const dogumGunu = (a: (typeof veri.hayvanlar)[number]) => { const u = secim === 'dogum' ? uremeBilgi(a) : null; return u?.durum === 'Gebe' ? u : null; };
  const aday = secim === 'tedavi' ? veri.hayvanlar.filter((a) => a.yasam === 'Aktif').sort((x, z) => x.kupe.localeCompare(z.kupe, 'tr'))
    : secim ? veri.hayvanlar.filter((a) => a.yasam === 'Aktif' && a.cins === 'D' && ['İnek', 'Düve'].includes(kategori(a)))
      .map((a) => ({ a, g: dogumGunu(a) }))
      .sort((x, z) => (x.g ? x.g.dogum.getTime() : Infinity) - (z.g ? z.g.dogum.getTime() : Infinity) || Number(z.a.ureme?.d === 'gebe') - Number(x.a.ureme?.d === 'gebe') || x.a.kupe.localeCompare(z.a.kupe, 'tr'))
      .map((x) => x.a) : veri.hayvanlar;
  const sonuc = aday.filter((a) => aramaEslesir(q, a.kupe, kupeKisa(a.kupe), a.isim)).slice(0, secim ? 200 : 30);
  const uremeIcin = (s: 'tohumlama' | 'dogum' | 'tedavi') => { setHizli(false); setQ(''); setSecim(s); setAra(true); };

  const sekmeler = veri.isletme.rol === 'personel' ? SEKMELER.map((x) => (x.to === '/finans' ? PERSONEL_SEKME : x)) : SEKMELER;
  const sekmeAd = (to: string, ad: string) => (cubukta && to === '/' ? 'Bugün' : ad);
  const digerSecili = !sekmeler.some((x) => x.to !== '/diger' && (x.to === '/' ? loc.pathname === '/' : loc.pathname === x.to || loc.pathname.startsWith(x.to + '/')));
  if (kurulumGerekli) return <Navigate to="/kurulum" replace />;
  return (
    <div className={`shell${fab ? ' fab-var' : ''}${khSayfa}`}>
      <header className="topbar">
        <div className="farm">
          <UrunMenusu simdi="farm" className="farm-logo brand" boyut={40} />
          <div style={{ minWidth: 0 }}>
            <div className="farm-name">{isletmeAdi}</div>
            <div className="farm-sub">{khSayfa === ' kh-bugun' && <span className="kh-gun">{today().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' })}</span>}<BaglantiEtiketi d={bag} />{demoEtiket && <span className="demo-tag">{ornekModu ? 'Örnek modu' : demoMode ? 'Deneme modu' : 'Örnek veriler'}</span>}</div>
          </div>
        </div>
        <button className="icon-btn" aria-label="Bu sayfanın yardımı" onClick={() => setYardim(true)}><CircleHelp aria-hidden /></button>
        <button className="icon-btn" aria-label="Hayvan ara" onClick={() => { setQ(''); setSecim(null); setAra(true); }}><Search aria-hidden /></button>
        <button className="icon-btn" aria-label={hatSay ? `Hatırlatmalar: ${hatSay}${acilSay ? `, ${acilSay} acil` : ''}` : 'Hatırlatmalar'} onClick={() => nav('/gorevler')}><Bell aria-hidden />
          {acilSay > 0 ? <span className="count" aria-hidden>{acilSay > 99 ? '99+' : acilSay}</span> : hatSay > 0 && <span className="count nokta" aria-hidden />}</button>
        <button className={`icon-btn${benFoto ? ' avatar-btn' : ''}`} aria-label="Ayarlar ve profil" onClick={() => nav('/ayarlar')}>{benFoto ? <Avatar ad="" foto={benFoto} boyut={40} /> : <CircleUser aria-hidden />}</button>
      </header>
      <main id="main"><AsiGetirici /><OrnekSeridi />{!bag.cevrimici && <CevrimdisiSerit d={bag} kopya={kopyaZamani} canli={veri.kaynak === 'supabase'} />}{bag.sorunlu > 0 && loc.pathname !== '/sut' && <Link to="/sut" className="cevrimdisi-serit" role="status"><CircleAlert aria-hidden /><span><b>{bag.sorunlu} süt kaydı gönderilemedi.</b> Telefonda saklanıyor; bakmak için dokunun.</span></Link>}<DuyuruSeridi etkin={veri.kaynak === 'supabase'} />{!!veri.tavan?.length && <div className="tavan-serit" role="status">Kayıt sayısı çok fazla: {veri.tavan.join(', ')} kayıtlarının en eskileri bu ekranda gösterilmiyor (raporlar ve toplamlar eksik olabilir). Destek hattına yazın.</div>}{loc.pathname !== '/abonelik' && <AbonelikSeridi />}<HataSiniri key={loc.pathname}><Suspense fallback={<SayfaIskeleti kabuk={false} />}><Outlet /></Suspense></HataSiniri></main>
      <nav className="bottomnav" aria-label="Ana gezinme">
        <div className="nav-marka" aria-hidden><img src={MARKA.amblem} alt="" width={36} height={36} /><b>{MARKA.ad}</b></div>
        {sekmeler.map(({ to, ad, I }) => to === '/diger'
          // Sürüm 4.44: Raporlar, Yem, Ayarlar… gibi Diğer'den açılan sayfalarda menüde Diğer seçili görünür
          ? <Link key={to} to={to} className="navbtn" aria-current={digerSecili ? 'page' : undefined}><I aria-hidden /><span>{ad}</span></Link>
          : <NavLink key={to} to={to} end={to === '/'} className="navbtn"><I aria-hidden /><span>{sekmeAd(to, ad)}</span></NavLink>)}
      </nav>
      {fab && <button className={`fab${fabGizli && !cubukta ? ' gizli' : ''}`} aria-label="Hızlı işlem ekle" onClick={() => setHizli(true)}><Plus aria-hidden /></button>}
      <BottomSheet open={hizli} title="Hızlı işlem" onClose={() => setHizli(false)}>
        <div className="quick">
          <button onClick={() => { setHizli(false); nav('/sut?ekle=1'); }}><span className="qi"><Milk aria-hidden /></span>Süt gir</button>
          <button onClick={() => { setHizli(false); nav('/yem?ekle=1'); }}><span className="qi earth"><Wheat aria-hidden /></span>Yem gir</button>
          <button onClick={() => uremeIcin('tohumlama')}><span className="qi warn"><Dna aria-hidden /></span>Kızgınlık / Tohumlama</button>
          <button onClick={() => uremeIcin('dogum')}><span className="qi info"><Baby aria-hidden /></span>Doğum</button>
          <button onClick={() => uremeIcin('tedavi')}><span className="qi danger"><Syringe aria-hidden /></span>Tedavi / ilaç</button>
          <button onClick={() => { setHizli(false); nav('/hayvanlar?ekle=1'); }}><span className="qi"><InekIkon arti /></span>Hayvan ekle</button>
          <button onClick={() => { setHizli(false); nav('/fiyat?ekle='); }}><span className="qi info"><Tag aria-hidden /></span>Fiyat gir</button>
          <HizliAi git={() => { setHizli(false); nav('/asistan'); }} />
        </div>
      </BottomSheet>
      <BottomSheet open={ara} title={secim === 'tohumlama' ? 'Hangi hayvan tohumlandı / kızgın?' : secim === 'dogum' ? 'Hangi inek doğurdu?' : secim === 'tedavi' ? 'Hangi hayvan tedavi edildi?' : 'Hayvan bul'} onClose={() => setAra(false)}>
        <label className="search" htmlFor="ara-q" style={{ marginBottom: 10 }}><Search aria-hidden /><input id="ara-q" data-autofocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Küpe no veya isim" autoComplete="off" /></label>
        <div className="picker">
          {sonuc.map((a) => (
            <button key={a.id} className="pick" onClick={() => { setAra(false); nav('/hayvanlar/' + a.id + (secim ? '?islem=' + secim : '')); }}>
              <img src={a.foto} alt="" /><div style={{ minWidth: 0 }}><b className="num">{kupeKisa(a.kupe)}</b> • {a.isim}<div className="muted">{kategori(a)} • {(() => { const g = dogumGunu(a); return g ? <>Gebe • doğum {fmtDs(g.dogum)} ({g.kalan < 0 ? `${-g.kalan} gün gecikti` : g.kalan === 0 ? 'bugün' : `${g.kalan} gün kaldı`})</> : a.yasam; })()}</div></div><span />
            </button>
          ))}
          {!sonuc.length && <div className="empty"><b>Sonuç yok</b></div>}
        </div>
      </BottomSheet>
      <YardimPaneli open={yardim} kapat={() => setYardim(false)} yol={loc.pathname} />
      <Rehber />
      <ToastHost />
      <OnayHost />
      {veri.kaynak !== 'supabase' && <DemoKoopFiyatEsitle />}
    </div>
  );
}
