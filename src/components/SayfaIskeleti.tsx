/**
 * Sürüm 4.44: yükleme sırasında ekran bir an bomboş kalmasın (DUET 5. rapor). kabuk: uygulamanın üst çubuğu ve menüsü
 * yerinde durur, yalnız içerik alanında gri yer tutucular yanıp söner. Kooperatif ve yönetim panellerinde kabuksuz kullanılır.
 */
import { MARKA } from '../lib/marka';

export function SayfaIskeleti({ kabuk = true }: { kabuk?: boolean }) {
  const icerik = (
    <div className="iskelet" aria-busy="true" aria-label="Yükleniyor">
      <div className="isk isk-hero" /><div className="isk isk-row" /><div className="isk isk-card" />
    </div>
  );
  if (!kabuk) return icerik;
  return (
    <div className="shell iskelet-kabuk">
      <header className="topbar">
        <div className="farm"><div className="farm-logo brand"><img src={MARKA.amblem} alt="" width={40} height={40} /></div><div className="isk isk-ad" /></div>
      </header>
      <main>{icerik}</main>
      <nav className="bottomnav" aria-hidden>
        <div className="nav-marka"><img src={MARKA.amblem} alt="" width={36} height={36} /><b>{MARKA.ad}</b></div>
        {[0, 1, 2, 3, 4].map((i) => <span key={i} className="navbtn"><span className="isk isk-nav" /></span>)}
      </nav>
    </div>
  );
}
