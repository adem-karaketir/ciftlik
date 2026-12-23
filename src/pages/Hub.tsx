/**
 * Agrovia Hub: bütün Agrovia ürünlerinin seçim ekranı. Farm kartı mevcut çiftlik uygulamasını, Coop kartı mevcut kooperatif panelini,
 * Milk kartı kooperatifteki süt toplayıcının (sütçü) ekranını açar; yönetici bu ekranı toplayıcı önizlemesiyle görür. Vet ve Sense konsept sayfasına gider.
 * Süt ve besi ayrı çiftlik değildir; ikisi de aynı çiftliğin içindedir (sahibin kararı, 22 Aralık 2026).
 * Kart yalnız yönlendirir, yetki vermez: ne görüleceğine her zaman o ekranın kendi kontrolleri ve veritabanı (RLS) karar verir.
 * Yeni ürün eklemek için components/urunler.ts içindeki URUNLER dizisine bir satır yazılır.
 * Birden çok ürünü olan kişide uygulama açılınca ilk bu ekran görünür; tek ürünü olan doğrudan ona girer (App.tsx, Korumali).
 */
import { Navigate, useNavigate } from 'react-router-dom';
import { ChevronRight, LogOut, Ticket } from 'lucide-react';
import { MARKA, useApp } from '../state/AppContext';
import { Foto } from '../components/Foto';
import { OrnekSeridi } from '../components/OrnekSeridi';
import { SayfaIskeleti } from '../components/SayfaIskeleti';
import { URUNLER, urunEngeli, useUrunler } from '../components/urunler';
import '../styles/hub.css';

export default function Hub() {
  const { oturum, oturumHazir, sifreGerekli, cikisYap } = useApp();
  const nav = useNavigate();
  const { koop, demo, git } = useUrunler();
  if (!oturumHazir) return <SayfaIskeleti kabuk={false} />;
  if (sifreGerekli) return <Navigate to="/sifre-belirle" replace />;
  if (!oturum) return <Navigate to="/giris" replace />;
  if (!demo && koop === undefined) return <SayfaIskeleti kabuk={false} />;
  if (koop?.kapali) return <Navigate to="/kooperatif" replace />;
  const engel = urunEngeli(koop ?? null, demo);
  const ortak = koop ? koop.ad : '';
  const acik = URUNLER.filter((u) => !u.yakinda && !engel[u.id]), diger = URUNLER.filter((u) => u.yakinda || engel[u.id]);
  const satir = ({ id, ad, alt, ne, foto, I, yol, yakinda }: (typeof URUNLER)[number]) => {
    const durum = yakinda ? 'Yakında' : engel[id];
    const ic = <>
      <span className="hub-foto"><img src={`/foto/${foto}.webp`} alt="" /><span className="hub-ikon"><I aria-hidden /></span></span>
      <span className="hub-yazi"><b className="hub-ad">{ad}</b><span>{alt}</span><small>{id !== 'farm' && !durum && ortak ? ortak : ne}</small>
        {durum && <span className="hub-durum">{durum}</span>}</span>
      {(!engel[id]) && <ChevronRight className="hub-ok" aria-hidden />}</>;
    return engel[id] ? <div key={id} className={`hub-kart kapali ${id}`}>{ic}</div>
      : <button key={id} type="button" className={`hub-kart ${id}${yakinda ? ' kapali' : ''}`} onClick={() => git(yol)}>{ic}</button>;
  };
  return (
    <div className="hub">
      <header className="hub-ust"><img src={MARKA.amblem} alt="" width={40} height={40} /><b>{MARKA.ad}</b>
        <button type="button" onClick={cikisYap}><LogOut aria-hidden />Çıkış</button></header>
      <main id="main">
        <OrnekSeridi />
        <section className="hub-kapak"><Foto ad="hava-gunes" oncelikli /><div><h1>Hoş geldiniz</h1><p>Çalışmak istediğiniz ürünü seçin.</p></div></section>
        <div className="hub-iki">
          <section><h2>Ürünlerim</h2><div className="hub-kartlar">{acik.map(satir)}</div></section>
          <section>{!engel.farm && <><h2>Kooperatif bağlantısı</h2>
            <div className="hub-kartlar hub-davet"><button type="button" className="hub-kart" onClick={() => nav('/davet')}>
              <span className="hub-ikon"><Ticket aria-hidden /></span><span className="hub-yazi"><b className="hub-ad">Davet kodu gir</b><small>Çiftliğinizi süt verdiğiniz kooperatife bağlayın</small></span><ChevronRight className="hub-ok" aria-hidden /></button></div></>}
            <h2>Diğer ürünler</h2><div className="hub-kartlar">{diger.map(satir)}</div></section>
        </div>
      </main>
    </div>
  );
}
