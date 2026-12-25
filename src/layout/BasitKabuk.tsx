/**
 * Basit görünümün kabuğu (Sürüm 5.25). Yeni adres eklemez: aynı adreslerde (/, /sut, /gorevler, /hayvanlar, /finans, /yardim, /ayarlar)
 * sade ekranlar açılır, böylece telefon bildirimleri ve kayıtlı bağlantılar iki görünümde de çalışır. Öteki sayfalar ana sayfaya döner.
 * Alt menü, + düğmesi ve rehber yoktur. İnternet, abonelik ve duyuru şeritleri ile arka plan işleri ayrıntılı kabukla aynıdır.
 */
import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { CircleAlert, WifiOff } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { useBaglanti } from '../lib/baglanti';
import { useBuradayim } from '../data/buradayim';
import { DemoKoopFiyatEsitle } from '../data/fiyatKilidi';
import { kurulumBekliyor } from '../pages/Kurulum';
import { useBildirimPlani } from '../pages/Gorevler';
import { BasitAna, BasitBugun, BasitGorunum, BasitParam, BasitYardim } from '../pages/Basit';
import { BasitHayvan, BasitHayvanlar } from '../pages/BasitHayvan';
import { AbonelikSeridi } from '../pages/Abonelik';
import { AsiGetirici } from '../components/AsiGetir';
import { DuyuruSeridi } from '../components/DuyuruSeridi';
import { HataSiniri } from '../components/HataSiniri';
import { OnayHost } from '../components/Onay';
import { OrnekSeridi } from '../components/OrnekSeridi';
import { SayfaIskeleti } from '../components/SayfaIskeleti';
import { ToastHost } from '../components/Toast';
import '../styles/basit.css';

const BasitSut = lazy(() => import('../pages/BasitSut'));

export default function BasitKabuk() {
  const { veri } = useVeri();
  const { pathname } = useLocation();
  const bag = useBaglanti();
  useBildirimPlani();
  useBuradayim();
  if (kurulumBekliyor(veri)) return <Navigate to="/kurulum" replace />;
  return (
    <div className="bst-kabuk">
      <main id="main" className="bst">
        <AsiGetirici /><OrnekSeridi />
        {!bag.cevrimici && <div className="cevrimdisi-serit" role="status"><WifiOff aria-hidden /><span><b>İnternet yok.</b> Sütü yine yazabilirsiniz; internet gelince kendiliğinden gönderilir. Öteki kayıtlar internet ister.</span></div>}
        {bag.sorunlu > 0 && <div className="cevrimdisi-serit" role="status"><CircleAlert aria-hidden /><span><b>{bag.sorunlu} süt kaydı gönderilemedi.</b> Telefonda saklanıyor. Görünümü ayrıntılı yapıp Süt sayfasına bakın ya da yardım isteyin.</span></div>}
        <DuyuruSeridi etkin={veri.kaynak === 'supabase'} />{pathname === '/' && <AbonelikSeridi paketsiz />}
        <HataSiniri key={pathname}><Suspense fallback={<SayfaIskeleti kabuk={false} />}>
          <Routes>
            <Route index element={<BasitAna />} />
            <Route path="sut" element={<BasitSut />} />
            <Route path="gorevler" element={<BasitBugun />} />
            <Route path="hayvanlar" element={<BasitHayvanlar />} />
            <Route path="hayvanlar/:id" element={<BasitHayvan />} />
            {veri.isletme.rol !== 'personel' && <Route path="finans" element={<BasitParam />} />}
            <Route path="yardim" element={<BasitYardim />} />
            <Route path="ayarlar" element={<BasitGorunum />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense></HataSiniri>
      </main>
      <ToastHost /><OnayHost />
      {veri.kaynak !== 'supabase' && <DemoKoopFiyatEsitle />}
    </div>
  );
}
