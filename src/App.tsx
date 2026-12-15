import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Sut } from './pages/Sut';
import { Yem } from './pages/Yem';
import { Fiyat } from './pages/Fiyat';
import { Finans } from './pages/Finans';
import { Kurulum } from './pages/Kurulum';
import { Gorevler } from './pages/Gorevler';
import { IslemGecmisi } from './pages/IslemGecmisi';
import { AppProvider, useApp } from './state/AppContext';
import { VeriProvider } from './data/VeriContext';
import { SifreBelirle } from './pages/SifreBelirle';
import { AppShell } from './layout/AppShell';
import { Login } from './pages/Login';
import { Kayit } from './pages/Kayit';
import { Aydinlatma, Kosullar } from './pages/Yasal';
import { Panel } from './pages/Panel';
import { Hayvanlar, HayvanDetay } from './pages/Hayvanlar';
import { Diger } from './pages/Diger';
import { Saglik } from './pages/Saglik';
import { Besi } from './pages/Besi';
import { Abonelik } from './pages/Abonelik';
import { Platform } from './pages/Platform';
import { Ureme } from './pages/Ureme';
import { Rapor } from './pages/Rapor';
import { Ayarlar } from './pages/Ayarlar';
import { Yardim } from './pages/Yardim';
import { Bilgi, BilgiYazi } from './pages/Bilgi';
import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { ornekModu, ornekModundanCik } from './lib/supabase';
import { koopAtlandi, useKoopDurum } from './data/koopKaynak';
// Yönetim paneli yalnız açıldığında yüklenir (kullanıcıların uygulamasını büyütmez)
const Yonetim = lazy(() => import('./pages/Yonetim'));
// Kooperatif paneli de yalnız açıldığında yüklenir
const Kooperatif = lazy(() => import('./pages/Kooperatif'));
// Soy ağacı yalnız açıldığında yüklenir (Bölüm 23: lazy load)
const Vitrin = lazy(() => import('./pages/Vitrin'));
/** Bileşen vitrini yalnız geliştirme ve Vercel önizleme adresinde açılır; canlı adreste yoktur */
const VITRIN_YOLU = '/vitrin';
const VITRIN = import.meta.env.DEV || (typeof location !== 'undefined' && location.hostname.endsWith('.vercel.app'));
const Soy = lazy(() => import('./pages/Soy').then((m) => ({ default: m.Soy })));

function Korumali({ children }: { children: ReactNode }) {
  const { oturum, oturumHazir, sifreGerekli } = useApp();
  // Hesabı bir kooperatife tanımlıysa çiftlik yerine kooperatif paneli açılır (Sürüm 3.75)
  const koop = useKoopDurum(oturumHazir ? oturum : null);
  if (!oturumHazir) return <div className="iskelet" aria-busy="true"><div className="isk isk-hero" /></div>;
  if (sifreGerekli) return <Navigate to="/sifre-belirle" replace />;
  if (!oturum) return <Navigate to="/giris" replace />;
  if (koop === 'bekle') return <div className="iskelet" aria-busy="true"><div className="isk isk-hero" /></div>;
  if (koop === 'koop' && !koopAtlandi()) return <Navigate to="/kooperatif" replace />;
  // Sürüm 3.91: pasifleştirilmiş kooperatif çalışanı (çiftliği yok) kooperatif sayfasında "hesabınız kapatıldı" görür
  if (koop === 'kapali') return <Navigate to="/kooperatif" replace />;
  return <VeriProvider>{children}</VeriProvider>;
}
/** Örnek modunda giriş, kayıt veya yönetim girişi istenirse örnekten çıkılır ve o sayfa gerçek modda açılır (Sürüm 3.93) */
function OrnektenCik({ hedef }: { hedef: '/giris' | '/kayit' | '/yonetim/giris' }) {
  useEffect(() => { ornekModundanCik(hedef); }, [hedef]);
  return <div className="iskelet" aria-busy="true"><div className="isk isk-hero" /></div>;
}
function GirisSayfasi() {
  const { oturum, oturumHazir, sifreGerekli } = useApp();
  if (sifreGerekli) return <Navigate to="/sifre-belirle" replace />;
  if (oturumHazir && oturum) return <Navigate to="/" replace />;
  if (ornekModu) return <OrnektenCik hedef="/giris" />;
  return <Login />;
}
function YonetimGirisSayfasi() {
  const { oturum, oturumHazir, sifreGerekli } = useApp();
  if (ornekModu) return <OrnektenCik hedef="/yonetim/giris" />;
  if (sifreGerekli) return <Navigate to="/sifre-belirle" replace />;
  if (oturumHazir && oturum) return <Navigate to="/yonetim" replace />;
  return <Login yonetim />;
}
const yukleniyor = <div className="iskelet" aria-busy="true"><div className="isk isk-hero" /></div>;
function KayitSayfasi() {
  const { oturum, oturumHazir } = useApp();
  if (ornekModu) return <OrnektenCik hedef="/kayit" />;
  if (oturumHazir && oturum) return <Navigate to="/" replace />;
  return <Kayit />;
}


/** Sekme başlığı: "<Sayfa> • <İşletme> • Agrovia". Girişsiz sayfalarda işletme adı yazılmaz; kooperatif paneli kendi adını yazar. */
const SAYFA_ADI: Record<string, string> = {
  '': 'Ana sayfa', sut: 'Süt', hayvanlar: 'Hayvanlar', finans: 'Finans', yem: 'Yem', fiyat: 'Fiyatlar', gorevler: 'Hatırlatmalar',
  'islem-gecmisi': 'İşlem geçmişi', rapor: 'Raporlar', ureme: 'Üreme ve doğum', soy: 'Soy ağacı', saglik: 'Sağlık', besi: 'Besi',
  abonelik: 'Abonelik', platform: 'Platform', diger: 'Diğer', ayarlar: 'Ayarlar', yardim: 'Yardım', bilgi: 'Bilgi köşesi', kurulum: 'Kurulum',
  giris: 'Giriş', kayit: 'Kayıt ol', kvkk: 'Aydınlatma metni', kosullar: 'Kullanım koşulları', 'sifre-belirle': 'Şifre belirle', yonetim: 'Yönetim',
};
const GIRISSIZ = new Set(['giris', 'kayit', 'kvkk', 'kosullar', 'sifre-belirle', 'yonetim']);
function SayfaBasligi() {
  const { pathname } = useLocation();
  const { isletmeAdi, oturum } = useApp();
  const bolum = pathname.split('/')[1] ?? '';
  useEffect(() => {
    if (bolum === 'kooperatif') return;
    const ad = SAYFA_ADI[bolum] ?? 'Agrovia';
    const isletme = (oturum || ornekModu) && !GIRISSIZ.has(bolum) ? isletmeAdi : '';
    document.title = [ad, isletme, 'Agrovia'].filter(Boolean).join(' • ');
  }, [bolum, isletmeAdi, oturum]);
  return null;
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <SayfaBasligi />
        <Routes>
          {VITRIN && <Route path={VITRIN_YOLU} element={<Suspense fallback={yukleniyor}><Vitrin /></Suspense>} />}
          <Route path="/giris" element={<GirisSayfasi />} />
          <Route path="/kayit" element={<KayitSayfasi />} />
          <Route path="/kvkk" element={<Aydinlatma />} />
          <Route path="/kosullar" element={<Kosullar />} />
          <Route path="/sifre-belirle" element={<SifreBelirle />} />
          <Route path="/yonetim/giris" element={<YonetimGirisSayfasi />} />
          <Route path="/yonetim/*" element={<Suspense fallback={yukleniyor}><Yonetim /></Suspense>} />
          <Route path="/kooperatif/*" element={<Suspense fallback={yukleniyor}><Kooperatif /></Suspense>} />
          <Route path="/kurulum" element={<Korumali><Kurulum /></Korumali>} />
          <Route element={<Korumali><AppShell /></Korumali>}>
            <Route index element={<Panel />} />
            <Route path="sut" element={<Sut />} />
            <Route path="hayvanlar" element={<Hayvanlar />} />
            <Route path="hayvanlar/:id" element={<HayvanDetay />} />
            <Route path="finans" element={<Finans />} />
            <Route path="yem" element={<Yem />} />
            <Route path="fiyat" element={<Fiyat />} />
            <Route path="gorevler" element={<Gorevler />} />
            <Route path="islem-gecmisi" element={<IslemGecmisi />} />
            <Route path="rapor" element={<Rapor />} />
            <Route path="ureme" element={<Ureme />} />
            <Route path="soy" element={<Suspense fallback={<p className="muted" style={{ padding: 16 }}>Soy ağacı yükleniyor…</p>}><Soy /></Suspense>} />
            <Route path="saglik" element={<Saglik />} />
            <Route path="besi" element={<Besi />} />
            <Route path="abonelik" element={<Abonelik />} />
            <Route path="platform" element={<Platform />} />
            <Route path="diger" element={<Diger />} />
            <Route path="ayarlar" element={<Ayarlar />} />
            <Route path="yardim" element={<Yardim />} />
            <Route path="bilgi" element={<Bilgi />} />
            <Route path="bilgi/:id" element={<BilgiYazi />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
