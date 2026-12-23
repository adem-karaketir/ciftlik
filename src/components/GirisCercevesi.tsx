/** Giriş öncesi sayfaların ortak görünümü: üst çubuk, fotoğraflı kapak ve seçenek satırları */
import { useEffect, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronRight, Ticket, type LucideIcon } from 'lucide-react';
import { InekIkon } from './InekIkon';
import { MARKA } from '../lib/marka';
import { useApp } from '../state/AppContext';
import { URUNLER, type UrunId } from './urunler';
import '../styles/giris.css';

export function GirisUst({ sag = 'giris' }: { sag?: 'giris' | 'basla' }) {
  const { oturum } = useApp();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  if (oturum) return <header className="agv-ust"><Link to="/hub" className="agv-marka" aria-label="Agrovia ürünleri"><img src={MARKA.amblem} alt="" width={44} height={44} /><b>{MARKA.ad}</b></Link></header>;
  return (
    <header className="agv-ust">
      <Link to="/hosgeldiniz" className="agv-marka" aria-label="Agrovia tanıtım sayfası"><img src={MARKA.amblem} alt="" width={44} height={44} /><b>{MARKA.ad}</b></Link>
      <nav aria-label="Giriş ve davet">
        <Link to="/davet" className="agv-duz"><Ticket aria-hidden />Davet kodum var</Link>
        {sag === 'giris' ? <Link to="/giris" className="agv-dugme">Giriş yap<ArrowRight aria-hidden /></Link> : <Link to="/basla" className="agv-dugme">Hesap aç<ArrowRight aria-hidden /></Link>}
      </nav>
    </header>
  );
}

/** Solda (telefonda üstte) ürün fotoğrafı, sağda içerik. geri: gidilecek sayfa; verilmezse bir önceki sayfa */
export function GirisCercevesi({ urun = 'farm', sag, geri, children }: { urun?: UrunId; sag?: 'giris' | 'basla'; geri?: string; children: ReactNode }) {
  const u = URUNLER.find((x) => x.id === urun)!;
  const nav = useNavigate();
  // Sayfa doğrudan açıldıysa dönülecek yer yoktur; tanıtıma gidilir
  const don = () => { if (geri) nav(geri); else if (((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0) nav(-1); else nav('/hosgeldiniz'); };
  return (
    <div className="agv">
      <GirisUst sag={sag} />
      <main id="main" className="agv-iki">
        <aside className={`agv-kapak u-${urun}`}><img src={`/foto/${u.foto}.webp`} alt="" /><div><span className="agv-etiket">{u.ad}</span><p className="agv-kapak-ad">{u.alt}</p><p className="agv-kapak-ne">{u.ne}</p></div></aside>
        <section className="agv-ic login-card">
          <button type="button" className="agv-geri" onClick={don}><ArrowLeft aria-hidden />Geri</button>
          {children}
        </section>
      </main>
    </div>
  );
}

export function Secenek({ I, ad, ne, to, onClick }: { I: LucideIcon | typeof InekIkon; ad: string; ne: string; to?: string; onClick?: () => void }) {
  const ic = <><span className="agv-simge"><I aria-hidden /></span><span><b>{ad}</b><small>{ne}</small></span><ChevronRight aria-hidden /></>;
  return to ? <Link className="agv-secenek" to={to}>{ic}</Link> : <button type="button" className="agv-secenek" onClick={onClick}>{ic}</button>;
}
