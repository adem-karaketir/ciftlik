import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Sut } from './pages/Sut';
import { Yem } from './pages/Yem';
import { Kurulum, IsletmeKur } from './pages/Kurulum';
import { Gorevler } from './pages/Gorevler';
import { AppProvider, useApp } from './state/AppContext';
import { VeriProvider } from './data/VeriContext';
import { AppShell } from './layout/AppShell';
import { GeriTusuIzle } from './components/useGeriTusu';
import { useBasitMi } from './components/BasitParca';
import { Login } from './pages/Login';
import { Panel } from './pages/Panel';
import { Hayvanlar, HayvanDetay } from './pages/Hayvanlar';
import { Saglik } from './pages/Saglik';
import { Besi } from './pages/Besi';
import { Abonelik } from './pages/Abonelik';
import { Yardim } from './pages/Yardim';
import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { YONETIM_ADRES } from './lib/adres';
import { ornekModu, ornekModundanCik, type OrnekCikis } from './lib/supabase';
import { urunSecildi, urunSecimiYaz } from './lib/urunSecim';
import { bekleyenDavet, karsilamaGoruldu, karsilamaIsaretle } from './lib/karsilama';
import { koopAtlandi, koopOnbellek, useKoopDurum } from './data/koopKaynak';
import { SayfaIskeleti } from './components/SayfaIskeleti';
// Kooperatif paneli de yalnız açıldığında yüklenir
const Kooperatif = lazy(() => import('./pages/Kooperatif'));
// Soy ağacı yalnız açıldığında yüklenir (Bölüm 23: lazy load)
const Vitrin = lazy(() => import('./pages/Vitrin'));
/** Bileşen vitrini yalnız geliştirme ve Vercel önizleme adresinde açılır; canlı adreste yoktur */
const VITRIN_YOLU = '/vitrin';
const VITRIN = import.meta.env.DEV || (typeof location !== 'undefined' && location.hostname.endsWith('.vercel.app'));
// Sürüm 4.51: az kullanılan sayfalar da yalnız açıldığında yüklenir (ilk açılış hızlanır); kabuk içindekiler AppShell'deki Suspense ile
const Finans = lazy(() => import('./pages/Finans').then((m) => ({ default: m.Finans })));
const Fiyat = lazy(() => import('./pages/Fiyat').then((m) => ({ default: m.Fiyat })));
const IslemGecmisi = lazy(() => import('./pages/IslemGecmisi').then((m) => ({ default: m.IslemGecmisi })));
const Rapor = lazy(() => import('./pages/Rapor').then((m) => ({ default: m.Rapor })));
const Ureme = lazy(() => import('./pages/Ureme').then((m) => ({ default: m.Ureme })));
const Ayarlar = lazy(() => import('./pages/Ayarlar').then((m) => ({ default: m.Ayarlar })));
const Diger = lazy(() => import('./pages/Diger').then((m) => ({ default: m.Diger })));
const Kayit = lazy(() => import('./pages/Kayit').then((m) => ({ default: m.Kayit })));
const SifreBelirle = lazy(() => import('./pages/SifreBelirle').then((m) => ({ default: m.SifreBelirle })));
const Aydinlatma = lazy(() => import('./pages/Yasal').then((m) => ({ default: m.Aydinlatma })));
const Kosullar = lazy(() => import('./pages/Yasal').then((m) => ({ default: m.Kosullar })));
const Bilgi = lazy(() => import('./pages/Bilgi').then((m) => ({ default: m.Bilgi })));
const BilgiYazi = lazy(() => import('./pages/Bilgi').then((m) => ({ default: m.BilgiYazi })));
const Asistan = lazy(() => import('./pages/Asistan').then((m) => ({ default: m.Asistan })));
/** Agrovia ürünleri seçim ekranı; Farm kartı bu uygulamadaki çiftliği açar */
const Hub = lazy(() => import('./pages/Hub'));
const Karsilama = lazy(() => import('./pages/Karsilama'));
const Basla = lazy(() => import('./pages/Karsilama').then((m) => ({ default: m.Basla })));
const UrunTanit = lazy(() => import('./pages/Karsilama').then((m) => ({ default: m.UrunTanit })));
const Davet = lazy(() => import('./pages/Davet'));
const HubKonsept = lazy(() => import('./pages/HubKonsept'));
/** Karar ekranları (Sürüm 5.24) */
const SutMaliyet = lazy(() => import('./pages/SutMaliyet').then((m) => ({ default: m.SutMaliyet })));
const AzKazandiran = lazy(() => import('./pages/AzKazandiran').then((m) => ({ default: m.AzKazandiran })));
const UcAy = lazy(() => import('./pages/UcAy').then((m) => ({ default: m.UcAy })));
const Soy = lazy(() => import('./pages/Soy').then((m) => ({ default: m.Soy })));

/** Basit görünüm (Sürüm 5.25): kişi seçtiyse aynı adreslerde sade ekranlar açılır; yalnız açıldığında yüklenir */
const BasitKabuk = lazy(() => import('./layout/BasitKabuk'));
function Kabuk() {
  return useBasitMi() ? <Suspense fallback={yukleniyor}><BasitKabuk /></Suspense> : <AppShell />;
}

function Korumali({ children }: { children: ReactNode }) {
  const { oturum, oturumHazir, sifreGerekli } = useApp();
  // Hesabı bir kooperatife tanımlıysa çiftlik yerine kooperatif paneli açılır (Sürüm 3.75)
  const koop = useKoopDurum(oturumHazir ? oturum : null);
  const { pathname, search } = useLocation();
  if (!oturumHazir) return <SayfaIskeleti />;
  if (sifreGerekli) return <Navigate to="/sifre-belirle" replace />;
  // Bu cihazda ilk açılışta tanıtım görünür; bağlantıyla açılan başka sayfa doğrudan girişe gider
  if (!oturum) return <Navigate to={pathname === '/' && !karsilamaGoruldu() ? '/hosgeldiniz' : '/giris'} replace />;
  if (koop === 'bekle') return <SayfaIskeleti />;
  // Uygulama açılınca: birden çok ürünü olan ürün seçer, tek ürünü olan doğrudan ona girer; bağlantıyla açılan sayfalara dokunulmaz
  if (pathname === '/' && !search && !urunSecildi()) {
    const yonetici = koop === 'koop' && koopOnbellek(oturum.id)?.rol === 'yonetici';
    if (oturum.demo || yonetici) return <Navigate to="/hub" replace />;
    if (koop === 'ciftci' && bekleyenDavet()) return <Navigate to="/davet" replace />;
  }
  if (koop === 'koop' && !koopAtlandi()) return <Navigate to="/kooperatif" replace />;
  // Sürüm 3.91: pasifleştirilmiş kooperatif çalışanı (çiftliği yok) kooperatif sayfasında "hesabınız kapatıldı" görür
  if (koop === 'kapali') return <Navigate to="/kooperatif" replace />;
  // key: başka sekmede hesap değişirse önceki kişinin verileri ekranda kalmaz (Sürüm 5.10)
  return <VeriProvider key={oturum.id ?? 'ornek'} kurulum={(kuruldu) => <IsletmeKur kuruldu={kuruldu} />}>{children}</VeriProvider>;
}
/** Örnek modunda giriş, kayıt veya yönetim girişi istenirse örnekten çıkılır ve o sayfa gerçek modda açılır (Sürüm 3.93) */
function OrnektenCik({ hedef }: { hedef: OrnekCikis }) {
  useEffect(() => { ornekModundanCik(hedef); }, [hedef]);
  return <SayfaIskeleti />;
}
function GirisSayfasi() {
  const { oturum, oturumHazir, sifreGerekli } = useApp();
  // Sürüm 4.48: örnek moddayken /giris önce örnek moddan çıkarır (önceden oturum kontrolü önce geldiği için panele dönülüyordu)
  if (ornekModu) return <OrnektenCik hedef="/giris" />;
  if (sifreGerekli) return <Navigate to="/sifre-belirle" replace />;
  if (oturumHazir && oturum) return <Navigate to="/" replace />;
  return <Login />;
}
/** Yönetim ayrı sitededir (Sürüm 5.12); eski /yonetim adresi oraya gider */
function YonetimeGit() {
  useEffect(() => { window.location.replace(YONETIM_ADRES); }, []);
  return <SayfaIskeleti kabuk={false} />;
}
const yukleniyor = <SayfaIskeleti kabuk={false} />;
function KayitSayfasi() {
  const { oturum, oturumHazir } = useApp();
  if (ornekModu) return <OrnektenCik hedef="/kayit" />;
  if (oturumHazir && oturum) return <Navigate to="/" replace />;
  return <Suspense fallback={yukleniyor}><Kayit /></Suspense>;
}

/** Tanıtım sayfaları yalnız giriş yapmamış kişiye açılır */
function TanitimSayfasi({ hedef, children }: { hedef?: OrnekCikis; children: ReactNode }) {
  const { oturum, oturumHazir } = useApp();
  if (ornekModu) return hedef ? <OrnektenCik hedef={hedef} /> : <Navigate to="/" replace />;
  if (oturumHazir && oturum) return <Navigate to="/" replace />;
  return <Suspense fallback={yukleniyor}>{children}</Suspense>;
}

/** Sekme başlığı: "<Sayfa> • <İşletme> • Agrovia". Girişsiz sayfalarda işletme adı yazılmaz; kooperatif paneli kendi adını yazar. */
const SAYFA_ADI: Record<string, string> = {
  '': 'Ana sayfa', sut: 'Süt', hayvanlar: 'Hayvanlar', finans: 'Finans', yem: 'Yem', fiyat: 'Fiyatlar', gorevler: 'Hatırlatmalar',
  'islem-gecmisi': 'İşlem geçmişi', rapor: 'Raporlar', ureme: 'Üreme ve doğum', soy: 'Soy ağacı', saglik: 'Sağlık', besi: 'Besi',
  abonelik: 'Abonelik', diger: 'Diğer', ayarlar: 'Ayarlar', yardim: 'Yardım', bilgi: 'Bilgi köşesi', asistan: 'Agrovia AI', kurulum: 'Kurulum',
  hub: 'Agrovia ürünleri', hosgeldiniz: 'Hoş geldiniz', basla: 'Başlayın', urun: 'Agrovia ürünleri', davet: 'Davet kodu', giris: 'Giriş', kayit: 'Kayıt ol', kvkk: 'Aydınlatma metni', kosullar: 'Kullanım koşulları', 'sifre-belirle': 'Şifre belirle', yonetim: 'Yönetim',
};
const GIRISSIZ = new Set(['hub', 'hosgeldiniz', 'basla', 'urun', 'davet', 'giris', 'kayit', 'kvkk', 'kosullar', 'sifre-belirle', 'yonetim']);
function SayfaBasligi() {
  const { pathname } = useLocation();
  const { isletmeAdi, oturum } = useApp();
  const bolum = pathname.split('/')[1] ?? '';
  // Bir ürünün içindeki sayfa açıldıysa seçim yapılmıştır; giriş/kayıt ekranına dönülünce yeni giriş ürün seçimiyle başlar
  useEffect(() => {
    if (bolum === 'giris' || bolum === 'kayit') urunSecimiYaz(false);
    else if (bolum && !GIRISSIZ.has(bolum)) urunSecimiYaz(true);
  }, [bolum]);
  useEffect(() => { if (oturum) karsilamaIsaretle(); }, [oturum]);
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
      {/* Sürüm 4.72: React Router 7 geçişi varsayılan olarak erteler; ertelenirse giriş/çıkış sırasında oturum kontrolü önce
          çalışıp yanlış sayfaya yönlendirir (ör. girişten kooperatif paneline geçilemez). Geçişler hemen yapılır. */}
      <BrowserRouter useTransitions={false}>
        <SayfaBasligi />
        <GeriTusuIzle />
        <Routes>
          {VITRIN && <Route path={VITRIN_YOLU} element={<Suspense fallback={yukleniyor}><Vitrin /></Suspense>} />}
          <Route path="/hosgeldiniz" element={<TanitimSayfasi hedef="/hosgeldiniz"><Karsilama /></TanitimSayfasi>} />
          <Route path="/basla" element={<TanitimSayfasi hedef="/basla"><Basla /></TanitimSayfasi>} />
          <Route path="/urun/:id" element={<TanitimSayfasi><UrunTanit /></TanitimSayfasi>} />
          <Route path="/davet" element={<Suspense fallback={yukleniyor}><Davet /></Suspense>} />
          <Route path="/giris" element={<GirisSayfasi />} />
          <Route path="/kayit" element={<KayitSayfasi />} />
          <Route path="/kvkk" element={<Suspense fallback={yukleniyor}><Aydinlatma /></Suspense>} />
          <Route path="/kosullar" element={<Suspense fallback={yukleniyor}><Kosullar /></Suspense>} />
          <Route path="/sifre-belirle" element={<Suspense fallback={yukleniyor}><SifreBelirle /></Suspense>} />
          <Route path="/yonetim/*" element={<YonetimeGit />} />
          <Route path="/kooperatif/*" element={<Suspense fallback={yukleniyor}><Kooperatif /></Suspense>} />
          <Route path="/hub/:urun" element={<Suspense fallback={yukleniyor}><HubKonsept /></Suspense>} />
          <Route path="/hub" element={<Suspense fallback={yukleniyor}><Hub /></Suspense>} />
          <Route path="/kurulum" element={<Korumali><Kurulum /></Korumali>} />
          <Route element={<Korumali><Kabuk /></Korumali>}>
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
            <Route path="soy" element={<Suspense fallback={<SayfaIskeleti kabuk={false} />}><Soy /></Suspense>} />
            <Route path="maliyet" element={<Suspense fallback={<SayfaIskeleti kabuk={false} />}><SutMaliyet /></Suspense>} />
            <Route path="az-kazandiran" element={<Suspense fallback={<SayfaIskeleti kabuk={false} />}><AzKazandiran /></Suspense>} />
            <Route path="onumuz" element={<Suspense fallback={<SayfaIskeleti kabuk={false} />}><UcAy /></Suspense>} />
            <Route path="saglik" element={<Saglik />} />
            <Route path="besi" element={<Besi />} />
            <Route path="abonelik" element={<Abonelik />} />
            <Route path="diger" element={<Diger />} />
            <Route path="ayarlar" element={<Ayarlar />} />
            <Route path="yardim" element={<Yardim />} />
            <Route path="asistan" element={<Asistan />} />
            <Route path="bilgi" element={<Bilgi />} />
            <Route path="bilgi/:id" element={<BilgiYazi />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
