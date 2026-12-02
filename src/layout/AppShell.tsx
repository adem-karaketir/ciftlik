import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Baby, Bell, Beef, CircleUser, Dna, House, LayoutGrid, Milk, Plus, Search, Tag, Wallet, Wheat } from 'lucide-react';
import { MARKA, useApp } from '../state/AppContext';
import { BottomSheet } from '../components/BottomSheet';
import { ToastHost } from '../components/Toast';
import { useVeri } from '../data/VeriContext';
import { kategori } from '../domain/hayvan';
import { demoMode } from '../lib/supabase';

const SEKMELER = [
  { to: '/', ad: 'Ana Panel', I: House },
  { to: '/sut', ad: 'Süt', I: Milk },
  { to: '/hayvanlar', ad: 'Hayvanlar', I: Beef },
  { to: '/finans', ad: 'Finans', I: Wallet },
  { to: '/diger', ad: 'Diğer', I: LayoutGrid },
];

export function AppShell() {
  const { isletmeAdi, toast } = useApp();
  const nav = useNavigate();
  const loc = useLocation();
  const [hizli, setHizli] = useState(false);
  const [ara, setAra] = useState(false);
  const [q, setQ] = useState('');
  const { veri } = useVeri();
  const fab = ['/', '/sut', '/hayvanlar'].includes(loc.pathname);
  const sonuc = veri.hayvanlar.filter((a) => (a.kupe + ' ' + a.isim).toLocaleLowerCase('tr-TR').includes(q.trim().toLocaleLowerCase('tr-TR'))).slice(0, 30);
  const yakinda = (ne: string, asama: string) => { setHizli(false); toast(`${ne}: ${asama}'de eklenecek`); };

  return (
    <div className="shell">
      <header className="topbar">
        <div className="farm">
          <div className="farm-logo brand"><img src={MARKA.amblem} alt={MARKA.ad} width={40} height={40} /></div>
          <div style={{ minWidth: 0 }}>
            <div className="farm-name">{isletmeAdi}</div>
            <div className="farm-sub"><span className="dot-online" aria-hidden />Çevrimiçi{(demoMode || veri.hayvanlar.some((a) => a.isDemo)) && <> • <span className="demo-tag">{demoMode ? 'Deneme modu' : 'Örnek veriler'}</span></>}</div>
          </div>
        </div>
        <button className="icon-btn" aria-label="Hayvan ara" onClick={() => { setQ(''); setAra(true); }}><Search aria-hidden /></button>
        <button className="icon-btn" aria-label="Bildirimler" onClick={() => toast('Bildirim merkezi Aşama 1B\'de eklenecek')}><Bell aria-hidden /></button>
        <button className="icon-btn" aria-label="Ayarlar ve profil" onClick={() => nav('/ayarlar')}><CircleUser aria-hidden /></button>
      </header>
      <main id="main"><Outlet /></main>
      <nav className="bottomnav" aria-label="Ana gezinme">
        {SEKMELER.map(({ to, ad, I }) => (
          <NavLink key={to} to={to} end={to === '/'} className="navbtn">
            <I aria-hidden /><span>{ad}</span>
          </NavLink>
        ))}
      </nav>
      {fab && <button className="fab" aria-label="Hızlı işlem ekle" onClick={() => setHizli(true)}><Plus aria-hidden /></button>}
      <BottomSheet open={hizli} title="Hızlı işlem" onClose={() => setHizli(false)}>
        <div className="quick">
          <button onClick={() => { setHizli(false); nav('/sut'); }}><span className="qi"><Milk aria-hidden /></span>Süt gir</button>
          <button onClick={() => yakinda('Yem gir', 'Aşama 1B')}><span className="qi earth"><Wheat aria-hidden /></span>Yem gir</button>
          <button onClick={() => yakinda('Tohumlama', 'Aşama 1B')}><span className="qi warn"><Dna aria-hidden /></span>Kızgınlık / Tohumlama</button>
          <button onClick={() => yakinda('Doğum kaydı', 'Aşama 1B')}><span className="qi info"><Baby aria-hidden /></span>Doğum</button>
          <button onClick={() => yakinda('Hayvan ekle', 'Aşama 1A (veritabanı)')}><span className="qi"><Plus aria-hidden /></span>Hayvan ekle</button>
          <button onClick={() => yakinda('Fiyat gir', 'Aşama 1A (veritabanı)')}><span className="qi info"><Tag aria-hidden /></span>Fiyat gir</button>
        </div>
      </BottomSheet>
      <BottomSheet open={ara} title="Hayvan bul" onClose={() => setAra(false)}>
        <label className="search" htmlFor="ara-q" style={{ marginBottom: 10 }}><Search aria-hidden /><input id="ara-q" data-autofocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Küpe no veya isim" autoComplete="off" /></label>
        <div className="picker">
          {sonuc.map((a) => (
            <button key={a.id} className="pick" onClick={() => { setAra(false); nav('/hayvanlar/' + a.id); }}>
              <img src={a.foto} alt="" /><div style={{ minWidth: 0 }}><b className="num">{a.kupe}</b> • {a.isim}<div className="muted">{kategori(a)} • {a.yasam}</div></div><span />
            </button>
          ))}
          {!sonuc.length && <div className="empty"><b>Sonuç yok</b></div>}
        </div>
      </BottomSheet>
      <ToastHost />
    </div>
  );
}
