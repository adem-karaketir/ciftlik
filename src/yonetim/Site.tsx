/**
 * Agrovia Yönetim (Sürüm 5.11): çiftlik uygulamasından ayrı site. Yalnız platform yöneticisi girer; kilit veritabanındadır.
 * Aynı veritabanını ve aynı hesabı kullanır. Bölüm sayfaları uygulamadaki panelle ortaktır (src/pages/Yonetim*.tsx).
 */
import { useEffect } from 'react';
import { BrowserRouter, Navigate, NavLink, Outlet, Route, Routes, useLocation, useOutletContext } from 'react-router-dom';
import { ExternalLink, Headphones, House, LogOut, Megaphone, Settings, UserPlus, Users, type LucideIcon } from 'lucide-react';
import { OnayHost } from '../components/Onay';
import { ToastHost } from '../components/Toast';
import { uygulamaAdresi } from '../lib/adres';
import { MARKA } from '../lib/marka';
import { Login } from '../pages/Login';
import { SifreBelirle } from '../pages/SifreBelirle';
import { YonetimAsistan } from '../pages/YonetimAsistan';
import { YonetimAyarlar, YonetimDuyurular, YonetimIsletmeler, YonetimKooperatifler, YonetimOzet } from '../pages/Yonetim';
import { YonetimKapi } from '../pages/YonetimKapi';
import { YonetimSorunlar } from '../pages/YonetimSorunlar';
import { AppProvider, useApp } from '../state/AppContext';
import { HesapAc } from './HesapAc';
import { DurumAyrinti, Merkez } from './Merkez';

const MENU: [string, string, LucideIcon][] = [['/', 'Ana sayfa', House], ['/hesaplar', 'Hesaplar', Users], ['/destek', 'Destek', Headphones], ['/duyurular', 'Duyurular', Megaphone], ['/ayarlar', 'Ayarlar', Settings]];
const uygulamayaGit = () => window.location.assign(uygulamaAdresi());

function Kabuk() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <YonetimKapi giris="/giris" ayar="/ayarlar" uygulamayaGit={uygulamayaGit}>{({ baglam, cikis, uyari }) => (
      <div className="ym">
        <header className="ym-ust">
          <NavLink to="/" className="ym-marka"><img src={MARKA.amblem} alt="" width={40} height={40} /><b>{MARKA.ad} <span>Yönetim</span></b></NavLink>
          <button className="icon-btn" aria-label="Çıkış yap" onClick={cikis}><LogOut aria-hidden /></button>
        </header>
        <nav className="ym-menu" aria-label="Yönetim bölümleri">
          {MENU.map(([y, ad, I]) => <NavLink key={y} to={y} end={y === '/'}><I aria-hidden /><span>{ad}</span></NavLink>)}
          <a className="ym-uyg" href={uygulamaAdresi()} target="_blank" rel="noreferrer"><ExternalLink aria-hidden /><span>Çiftlik uygulaması</span></a>
        </nav>
        <main className="ym-icerik" id="main">{pathname === '/' && uyari}<Outlet context={baglam} /></main>
        <ToastHost />
        <OnayHost />
      </div>)}
    </YonetimKapi>
  );
}

/** İşletmeler ve kooperatifler tek başlık altında; ikisi arasında üstteki düğmelerle geçilir */
function Hesaplar() {
  return (
    <>
      <div className="ym-gecis"><NavLink to="/hesaplar" end>Çiftlikler</NavLink><NavLink to="/hesaplar/kooperatifler">Kooperatifler</NavLink>
        <NavLink to="/hesap-ac" className="btn primary sm"><UserPlus aria-hidden />Hesap aç</NavLink></div>
      <Outlet context={useOutletContext()} />
    </>
  );
}

function GirisSayfasi() {
  const { oturum, oturumHazir } = useApp();
  if (oturumHazir && oturum) return <Navigate to="/" replace />;
  return <Login yonetim />;
}

export function Yollar() {
  return (
    <Routes>
      <Route path="/giris" element={<GirisSayfasi />} />
      <Route path="/sifre-belirle" element={<SifreBelirle />} />
      <Route element={<Kabuk />}>
        <Route index element={<Merkez />} />
        <Route path="sayilar" element={<YonetimOzet />} />
        <Route path="durum/:ad" element={<DurumAyrinti />} />
        <Route path="hesap-ac" element={<HesapAc />} />
        <Route path="hesaplar" element={<Hesaplar />}>
          <Route index element={<YonetimIsletmeler />} />
          <Route path="kooperatifler" element={<YonetimKooperatifler />} />
        </Route>
        <Route path="destek" element={<YonetimSorunlar />} />
        <Route path="duyurular" element={<YonetimDuyurular />} />
        <Route path="yapay-zeka" element={<><div className="page-title"><h1>Yapay zekâ</h1></div><YonetimAsistan /></>} />
        <Route path="ayarlar" element={<YonetimAyarlar asistan={false} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default function Site() {
  return <AppProvider><BrowserRouter useTransitions={false}><Yollar /></BrowserRouter></AppProvider>;
}
