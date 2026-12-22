/**
 * Agrovia Hub: bütün Agrovia ürünlerinin seçim ekranı. Farm kartı mevcut çiftlik uygulamasını, Coop kartı mevcut kooperatif panelini,
 * Milk kartı kooperatifteki süt toplayıcının (sütçü) ekranını açar; yönetici bu ekranı toplayıcı önizlemesiyle görür. Vet ve Sense konsept sayfasına gider.
 * Süt ve besi ayrı çiftlik değildir; ikisi de aynı çiftliğin içindedir (sahibin kararı, 22 Aralık 2026).
 * Kart yalnız yönlendirir, yetki vermez: ne görüleceğine her zaman o ekranın kendi kontrolleri ve veritabanı (RLS) karar verir.
 * Yeni ürün eklemek için components/urunler.ts içindeki URUNLER dizisine bir satır yazılır.
 * Uygulama açılınca ve girişten sonra ilk bu ekran görünür (lib/urunSecim.ts).
 */
import { Navigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { MARKA, useApp } from '../state/AppContext';
import { OrnekSeridi } from '../components/OrnekSeridi';
import { SayfaIskeleti } from '../components/SayfaIskeleti';
import { URUNLER, urunEngeli, useUrunler } from '../components/urunler';
import '../styles/hub.css';

export default function Hub() {
  const { oturum, oturumHazir, sifreGerekli } = useApp();
  const { koop, demo, git } = useUrunler();
  if (!oturumHazir) return <SayfaIskeleti kabuk={false} />;
  if (sifreGerekli) return <Navigate to="/sifre-belirle" replace />;
  if (!oturum) return <Navigate to="/giris" replace />;
  if (!demo && koop === undefined) return <SayfaIskeleti kabuk={false} />;
  if (koop?.kapali) return <Navigate to="/kooperatif" replace />;
  const engel = urunEngeli(koop ?? null, demo);
  return (
    <div className="hub">
      <header className="hub-ust"><img src={MARKA.amblem} alt="" width={40} height={40} /><b>{MARKA.ad}</b></header>
      <main id="main">
        <OrnekSeridi />
        <h1>Agrovia ürünleri</h1>
        <p className="hub-soru">Bugün hangi alanda çalışmak istersiniz?</p>
        <div className="hub-kartlar">
          {URUNLER.map(({ id, ad, alt, ne, I, foto, yol, yakinda }) => {
            const ac = !engel[id];
            const durum = yakinda ? 'Yakında' : engel[id];
            const ic = <>
              <img src={`/foto/${foto}.webp`} alt="" />
              {durum && <span className="hub-durum">{durum}</span>}
              <span className="hub-yazi">
                <span className="hub-ad"><span className="hub-ikon"><I aria-hidden /></span><b>{ad}</b>{ac && <ArrowRight className="hub-ok" aria-hidden />}</span>
                <span>{alt}</span><small>{ne}</small>
              </span></>;
            return ac ? <button key={id} type="button" className={`hub-kart ${id}${yakinda ? ' kapali' : ''}`} onClick={() => git(yol)}>{ic}</button>
              : <div key={id} className={`hub-kart kapali ${id}`}>{ic}</div>;
          })}
        </div>
      </main>
    </div>
  );
}
