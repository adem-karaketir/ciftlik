import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Milk, Wallet } from 'lucide-react';
import { AppProvider, useApp } from './state/AppContext';
import { VeriProvider } from './data/VeriContext';
import { SifreBelirle } from './pages/SifreBelirle';
import { AppShell } from './layout/AppShell';
import { Login } from './pages/Login';
import { Panel } from './pages/Panel';
import { Hayvanlar, HayvanDetay } from './pages/Hayvanlar';
import { Diger } from './pages/Diger';
import { Ayarlar } from './pages/Ayarlar';
import { Yakinda } from './pages/Yakinda';
import type { ReactNode } from 'react';

function Korumali({ children }: { children: ReactNode }) {
  const { oturum, oturumHazir, sifreGerekli } = useApp();
  if (!oturumHazir) return <div className="iskelet" aria-busy="true"><div className="isk isk-hero" /></div>;
  if (sifreGerekli) return <Navigate to="/sifre-belirle" replace />;
  return oturum ? <VeriProvider>{children}</VeriProvider> : <Navigate to="/giris" replace />;
}
function GirisSayfasi() {
  const { oturum, oturumHazir, sifreGerekli } = useApp();
  if (sifreGerekli) return <Navigate to="/sifre-belirle" replace />;
  if (oturumHazir && oturum) return <Navigate to="/" replace />;
  return <Login />;
}

const SUT_MADDE = ['Tank kartı: tanktaki süt, doluluk, son teslimat', 'Süt ekle: sabah/akşam veya toplam; hayvan bazlı modda inek listesi', 'Tanktaki sütü teslim et: kg, kabul kg, ₺/kg, kooperatif alacağı', 'Teslim edilen süt tutarı grafiği (Günlük/Haftalık/Aylık/Yıllık)', 'Süt grafiği ve son 30 gün kullanım dağılımı'];
const FIN_MADDE = ['Süt – yem kâr/zarar (devreden bakiyeyle)', 'Kooperatif karnesi, devir zinciri, ay kapatma, ekstre', 'Son 6 ay gelir–gider grafiği ve aylık döküm', 'Gelir/gider ekleme ve son işlemler'];

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/giris" element={<GirisSayfasi />} />
          <Route path="/sifre-belirle" element={<SifreBelirle />} />
          <Route element={<Korumali><AppShell /></Korumali>}>
            <Route index element={<Panel />} />
            <Route path="sut" element={<Yakinda baslik="Süt" icon={Milk} asama="Aşama 1A" maddeler={SUT_MADDE} />} />
            <Route path="hayvanlar" element={<Hayvanlar />} />
            <Route path="hayvanlar/:id" element={<HayvanDetay />} />
            <Route path="finans" element={<Yakinda baslik="Finans" icon={Wallet} asama="Aşama 1C" maddeler={FIN_MADDE} />} />
            <Route path="diger" element={<Diger />} />
            <Route path="ayarlar" element={<Ayarlar />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
