/**
 * Kooperatif paneli (Sürüm 3.75): kooperatif yetkilisi normal giriş ekranından girer; hesabı (onaylı e-postası)
 * bir kooperatife tanımlıysa çiftlik uygulaması yerine doğrudan bu panel açılır. Bölümler: Özet, Süt alımı, Üyeler.
 * Gerçek sitede Supabase'ten (20261231000001_kooperatif.sql), deneme modunda örnek verilerle çalışır.
 */
import { BaglantiEtiketi } from '../components/BaglantiEtiketi';
import { aramaEslesir } from '../domain/hayvan';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { BarChart3, Ellipsis, Building2, Calculator, Download, Eye, IdCard, Landmark, Warehouse, Lock, MessageCircle, Printer, Check, CircleAlert, CircleHelp, ClipboardPaste, FileSpreadsheet, KeyRound, Link2, RefreshCw, LogOut, MessageSquareWarning, Milk, Pencil, Plus, Search, ShieldAlert, Tractor, Trophy, UserPlus, Users, UserX, Wheat, Trash2, Route as RotaIkon, Truck } from 'lucide-react';
import { MARKA, useApp } from '../state/AppContext';
import { addDays, ayAd, fmtD, fmtDs, isoD, neZaman, nf, parseTL, sutYaz, tl as tlB, today } from '../lib/format';
import { Badge, Card, EmptyState, Note, Segmented } from '../components/ui';
import { Anahtar, MetinAlani, SayiAlani, TarihAlani, sayi as sayiOku, yaz as yazSayi } from '../components/form';
import { BottomSheet } from '../components/BottomSheet';
import { ToastHost } from '../components/Toast';
import { XYChart } from '../components/charts/XYChart';
import { ayAnahtar, aydaDuzeltme, aylikHesap, fiyatEtkisi, davetKodu, davetDurumu, DAVET_GUN, DEMO_KOOP, demoKoopVeri, duzeltilenler, GEREKCELER, gerekceGerekenler, gunAnahtar, ITIRAZ_SEBEP, koopOzet, uyeListesiAyristir, uyeToplam, type Kooperatif as KoopT, type KoopCalisan, type KoopGecmis, type KoopItiraz, type KoopSut, type KoopUye, type KoopYem, type KoopYemTur, YEM_BIRIM_AD, YEM_TUR_AD, yemDegisim, calisanAdi, KOOP_ROL_AD } from '../domain/kooperatif';
import { koopAtla, koopBilgisiGetir, koopBilgisiYenile, koopCalisanAc, koopCalisanGuncelle, koopCalisanlarGetir, koopCalisanSifre, koopCalisanSil, koopUyeAta, koopFiyatKaydet, koopFiyatlariGetir, koopGecmisGetir, koopHata, koopItirazCevapla, koopItirazlarGetir, koopAyriSutGetir, koopSutAralik, koopSutKaydet, koopUyeKaydet, koopDavetYenile, DAVET_EK, koopUyeTopluEkle, koopVeriGetir, koopYemGetir, koopYemKaydet, koopYemSil } from '../data/koopKaynak';
import { demoAtamalar, demoAyriSut, demoCalisanEkle, demoCalisanGuncelle, demoCalisanListesi, demoCalisanSil, demoGecmisi, demoItirazCevapla, demoItirazlari, demoSutUygula, demoSutYaz, demoUyeAta, demoUyeToplayici, demoYemKaydet, demoYemListesi, demoYemSil, KOOP_DEMO_OLAY } from '../data/koopDemo';
import { useCanli } from '../data/canli';
import { GecmisDugmesi, GecmisListesi, SecimListesi } from '../components/KoopGecmis';
import { ornekModu, supabase, toplayiciOturumuSekmeyeTasi } from '../lib/supabase';
import { OrnekSeridi } from '../components/OrnekSeridi';
import { xlsxIndir } from '../lib/xlsx';
import { KoopRehber, KoopYardim } from '../components/KoopRehber';
import { MesaiKurulum } from '../components/KoopMesai';
import { ToplamaFormu, ToplamaKurulum } from '../components/KoopToplama';
import { demoSagimYaz, oncekiKayit, sagimGetir, sagimHaritasi, sagimKaydetRpc, simdikiVardiya, sutYokGetir, sutYokYaz, toplamaGetir, toplamaKaydet, TOPLAMA_AD, TOPLAMA_EK, VARDIYA_AD, yokAnahtar, yokUyeler, type KoopSagim, type SutToplama, type Vardiya } from '../data/koopSagim';
import { KonumPaylas } from '../components/KonumPaylas';
import { konumSutKaydi } from '../data/koopKonum';
import { type Baglam, type UyeGirdi, type YemGirdi, useKoop } from './koopBaglam';
import { KoopCalisanlar } from './KoopCalisanlar';
import { KoopDepo } from './KoopDepo';
import { Ilerleme, KoopRotalar } from './KoopRotalar';
import { OzetRotaHaritasi } from './KoopRotalar';
import { BugunkuRotalarim, kalanDuraklar, RotaYolDugmeleri, SeferDugmeleri } from '../components/KoopRotaToplayici';
import { TeslimOnay, YemGorevKarti } from '../components/KoopYemGorev';
import { KaliteAyarFormu, KaliteGirisFormu, KaliteRozeti, KaliteUyariKarti } from '../components/KoopToplamaKalite';
import { useToplamaKalite } from '../components/koopToplamaKaliteKanca';
import { kaliteAnahtar, sinirYaz } from '../domain/toplamaKalite';
import { useBenimGorevlerim } from '../components/koopYemGorevKanca';
import type { YemGorev } from '../domain/koopPara';
import { seferYaz, useRotalar } from '../data/koopRota';
import { benimRotalarim, bugunSefer, rotaIlerleme } from '../domain/rota';
import { FinansSekme, KoopFinans, KoopOdemeListesi } from './KoopFinans';
import { KoopKalite } from './KoopKalite';
import { KoopBsks } from './KoopBsks';
import { OnayHost } from '../components/Onay';
import { supabaseParaKaynak, type ParaKaynak } from '../data/koopPara';
import { demoParaKaynak, demoYemKullaniliyor } from '../data/koopParaDemo';
import type { DepoKalem, UyeTank } from '../domain/koopPara';
import { TankKarti, TankRozeti } from '../components/KoopTank';
import { acilisHata, acilisYukleRpc, buAyBasi, demoDevirler, demoDevirYaz, devirDegistirRpc, devirGetir, type KoopDevir } from '../data/koopAcilis';
import { adAnahtar, type AcilisCevap, type AcilisVeri } from '../domain/koopAcilis';
import { KoopAcilis } from '../components/KoopAcilis';
import { paraHata } from '../data/koopPara';
import { telefonKontrol, telefonWa } from '../domain/telefon';


export default function Kooperatif() {
  return (
    <Routes>
      <Route element={<KoopKabuk />}>
        <Route index element={<KoopOzetSayfa />} />
        <Route path="sut" element={<KoopSutAlimi />} />
        <Route path="uyeler" element={<KoopUyeler />} />
        <Route path="hesap" element={<KoopHesap />} />
        <Route path="kalite" element={<KoopKalite />} />
        <Route path="bsks" element={<KoopBsks />} />
        <Route path="depo" element={<KoopDepo />} />
        <Route path="finans" element={<KoopFinans />} />
        <Route path="finans/odeme" element={<KoopOdemeListesi />} />
        <Route path="calisanlar" element={<KoopCalisanlar />} />
        <Route path="rotalar" element={<KoopRotalar />} />
        <Route path="rotalar/:id" element={<KoopRotalar />} />
        <Route path="*" element={<Navigate to="/kooperatif" replace />} />
      </Route>
    </Routes>
  );
}

const iskelet = <div className="iskelet" aria-busy="true"><div className="isk isk-hero" /></div>;

function KoopKabuk() {
  const { oturum, oturumHazir, sifreGerekli, cikisYap, toast } = useApp();
  const nav = useNavigate();
  const konum = useLocation();
  const demo = !!oturum?.demo || !supabase;
  const [koop, setKoop] = useState<KoopT | null | undefined>(demo ? DEMO_KOOP : undefined);
  const [uyeler, setUyeler] = useState<KoopUye[]>([]);
  const [sut, setSut] = useState<KoopSut[]>([]);
  const [hata, setHata] = useState('');
  const [yardim, setYardim] = useState(false);
  const [digerAcik, setDigerAcik] = useState(false);
  useEffect(() => { setDigerAcik(false); window.scrollTo(0, 0); }, [konum.pathname]);
  useEffect(() => {
    if (!digerAcik) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setDigerAcik(false); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [digerAcik]);
  const [fiyat, setFiyat] = useState<Record<string, number>>({});
  const [fiyatYerel, setFiyatYerel] = useState(true);
  const [gecmis, setGecmis] = useState<KoopGecmis[] | null>(null);
  const [itirazlar, setItirazlar] = useState<KoopItiraz[] | null>(null);
  const [ayriSut, setAyriSut] = useState<Set<string>>(() => new Set());
  const [yem, setYem] = useState<KoopYem[] | null>(null);
  // Sürüm 3.91: çalışanlar, üye ataması (deneme modunda bu tarayıcıda) ve yöneticinin toplayıcı önizlemesi
  const [calisanlarS, setCalisanlar] = useState<KoopCalisan[] | null>(null);
  const [atama, setAtama] = useState<Record<string, string>>(() => (demo ? demoAtamalar() : {}));
  const [demoSurum, setDemoSurum] = useState(0);
  const [onizleme, setOnizleme] = useState<KoopCalisan | null>(null);
  // Sürüm 3.97: kurulumda mesai saatleri sorulur; başlangıç rehberi ondan sonra açılır
  const [kurulumHazir, setKurulumHazir] = useState(false);
  // Sürüm 4.02: süt toplama düzeni (mesaiden sonra sorulur) ve sabah/akşam kayıtları
  const [mesaiHazir, setMesaiHazir] = useState(false);
  const [toplama, setToplama] = useState<{ toplama: SutToplama; secildi: boolean; ek: boolean }>({ toplama: 'gunluk', secildi: true, ek: demo });
  const [sagim, setSagim] = useState<KoopSagim[]>([]);
  const [sutYok, setSutYok] = useState<Set<string>>(() => new Set());
  const [toplamaHazir, setToplamaHazir] = useState(false);
  // Sürüm 4.11: Excel açılışında girilen ayın devir sütü (47. dosya)
  const [devir, setDevir] = useState<KoopDevir[]>([]);
  const [devirEki, setDevirEki] = useState<boolean>(demo);
  const devirYukle = useCallback(async (id: string) => { const d = await devirGetir(id, false).catch(() => null); setDevir(d ?? []); setDevirEki(d != null); }, []);
  const toplamaYukle = useCallback(async (id: string, bas: string, d: boolean) => {
    const t = await toplamaGetir(id, d).catch(() => null);
    if (t) setToplama(t);
    setToplamaHazir(true);
    if (t?.ek) {
      setSagim(await sagimGetir(id, bas, d).catch(() => []));
      setSutYok(await sutYokGetir(id, isoD(addDays(today(), -7)), d).catch(() => new Set<string>()));
    }
  }, []);
  // Sürüm 3.94: depo, yem satışı, cari ve tank doluluğu (38. dosya)
  const sutRef = useRef<KoopSut[]>([]);
  sutRef.current = sut;
  const para = useMemo<ParaKaynak>(() => (demo ? demoParaKaynak(() => sutRef.current) : supabaseParaKaynak(koop?.id ?? '')), [demo, koop?.id]);
  const [paraEki, setParaEki] = useState<boolean | null>(demo ? true : null);
  const [depo, setDepo] = useState<DepoKalem[] | null>(null);
  const [tanklar, setTanklar] = useState<Map<string, UyeTank>>(() => new Map());
  const [paraSurum, setParaSurum] = useState(0);
  const paraYukle = useCallback(async (k: KoopT, p: ParaKaynak) => {
    if (!k.id || k.kapali) return;
    const t = await p.tanklar().catch(() => null);
    setTanklar(new Map((t ?? []).map((x) => [x.uyeId, x])));
    if (k.rol !== 'yonetici') { setParaEki(t != null); return; }
    try { const d = await p.depoOzet(); setDepo(d); setParaEki(d != null); } catch { setDepo(null); }
  }, []);
  const yemYukle = useCallback(async (id: string) => { setYem(await koopYemGetir(id).catch(() => null)); }, []);
  const sutBas = useRef('9999-12-31');
  const izYukle = useCallback(async (id: string, bas: string) => {
    const [g, i] = await Promise.all([koopGecmisGetir(id, bas).catch(() => null), koopItirazlarGetir(id).catch(() => null)]);
    setGecmis(g); setItirazlar(i);
    setAyriSut(await koopAyriSutGetir(id, isoD(addDays(today(), -7))));
  }, []);
  const calisanGetir = useCallback(async (k: KoopT) => {
    if (k.rol !== 'yonetici' || !k.calisanId) { setCalisanlar(null); return; }
    setCalisanlar(await koopCalisanlarGetir(k.id).catch(() => null));
  }, []);
  const yukle = useCallback(async (k: KoopT) => {
    try { const v = await koopVeriGetir(k.id, !!k.calisanId); setUyeler(v.uyeler); setSut(v.sut); sutBas.current = v.bas; setHata(''); void izYukle(k.id, v.bas); void toplamaYukle(k.id, v.bas, false); } catch (e) { setHata(koopHata(e)); }
    // Süt toplayıcı fiyatı göremez (Sürüm 3.91); çalışan listesini yalnız yönetici alır
    if (k.rol === 'yonetici') { const f = await koopFiyatlariGetir(k.id, false); setFiyat(f.fiyat); setFiyatYerel(f.yerel); void calisanGetir(k); }
    void yemYukle(k.id);
    void devirYukle(k.id);
    void paraYukle(k, supabaseParaKaynak(k.id));
    setParaSurum((x) => x + 1);
  }, [izYukle, yemYukle, calisanGetir, paraYukle, toplamaYukle, devirYukle]);
  useEffect(() => {
    if (!oturum) return;
    if (demo) { const d = demoKoopVeri(); setKoop(DEMO_KOOP); setUyeler(d.uyeler); setSut(demoSutUygula(d.sut)); setGecmis([...demoGecmisi()]); setItirazlar([...demoItirazlari()]); void koopFiyatlariGetir(DEMO_KOOP.id, true).then((f) => setFiyat(f.fiyat)); void toplamaYukle(DEMO_KOOP.id, '0000-00-00', true); return; }
    let iptal = false;
    void koopBilgisiGetir(oturum.id ?? '').then((k) => { if (iptal) return; setKoop(k); if (k && !k.kapali) void yukle(k); });
    return () => { iptal = true; };
  }, [oturum, demo, yukle, toplamaYukle]);
  // Sürüm 4.50 (H9): süt toplayıcısında "oturumum açık kalsın" kendiliğinden kapalı (girişte açtıysa dokunulmaz)
  const koopRol = koop?.rol;
  useEffect(() => {
    if (demo || koopRol !== 'personel') return;
    if (toplayiciOturumuSekmeyeTasi()) toast('Toplayıcı hesabında oturum uygulama kapanınca kapanır. Açık kalsın isterseniz girişte "oturumum açık kalsın"ı açın.');
  }, [demo, koopRol, toast]);
  useEffect(() => {
    if (!demo) return;
    const f = () => { setAyriSut(new Set(demoAyriSut())); setYem(demoYemListesi()); setDevir(demoDevirler()); setAtama(demoAtamalar()); setDemoSurum((x) => x + 1); void paraYukle(DEMO_KOOP, para); setParaSurum((x) => x + 1); };
    f(); window.addEventListener(KOOP_DEMO_OLAY, f); return () => window.removeEventListener(KOOP_DEMO_OLAY, f);
  }, [demo, para, paraYukle]);

  // Canlı ekran (Sürüm 3.90): başka bir kooperatif çalışanı süt girer, çiftçi itiraz eder veya bağlanırsa panel kendiliğinden yenilenir
  const koopId = koop?.id || undefined;
  const kf = koopId ? `kooperatif_id=eq.${koopId}` : undefined;
  useCanli('koop-panel', [{ tablo: 'kooperatif_sut', filtre: kf }, { tablo: 'kooperatif_itirazlar', filtre: kf }, { tablo: 'kooperatif_ayri_sut', filtre: kf }, { tablo: 'kooperatif_uyeleri', filtre: kf }],
    () => { if (koop) void yukle(koop); }, !!koopId && !demo, 1200);
  useCanli('koop-yem-panel', [{ tablo: 'kooperatif_yem_fiyatlari', filtre: kf }], () => { if (koopId) void yemYukle(koopId); }, !!koopId && !demo, 300);
  // Sürüm 3.91: yönetici çalışan listesindeki, toplayıcı kendi kaydındaki (rol, durum, atama) değişikliği anında görür
  useCanli('koop-calisan', [{ tablo: 'kooperatif_yetkilileri', filtre: koop?.rol === 'yonetici' ? kf : koop?.calisanId ? `id=eq.${koop.calisanId}` : undefined }], () => {
    if (!oturum?.id) return;
    void koopBilgisiYenile(oturum.id).then((k) => {
      const eski = koop;
      if (!k || k.kapali || !eski || k.id !== eski.id || k.rol !== eski.rol) { setOnizleme(null); setKoop(k); if (k && !k.kapali) void yukle(k); return; }
      if (k.rol === 'yonetici') void calisanGetir(k); else void yukle(k);
    });
  }, !!koop?.calisanId && !demo, 800);

  // Sürüm 3.94: başka bir yönetici satış, ödeme veya depo kaydı girince Depo ve Finans ekranları kendiliğinden yenilenir
  useCanli('koop-para', ['kooperatif_cari', 'kooperatif_yem_satis', 'kooperatif_depo_hareket', 'kooperatif_depo_ayar', 'kooperatif_ayarlari'].map((tablo) => ({ tablo, filtre: kf })),
    () => { if (koop) { void paraYukle(koop, para); setParaSurum((x) => x + 1); } }, !!koopId && !demo && koop?.rol === 'yonetici' && paraEki === true, 700);
  useCanli('koop-devir', [{ tablo: 'kooperatif_sut_devir', filtre: kf }], () => { if (koopId) void devirYukle(koopId); }, !!koopId && !demo && devirEki, 700);

  // Deneme modunda atama üyelere bu tarayıcıdaki kayıttan eklenir; önizlemede yalnız o toplayıcının üyeleri görünür
  const tumUyeler = useMemo(() => (demo ? uyeler.map((u) => ({ ...u, toplayiciId: atama[u.id] })) : uyeler), [demo, uyeler, atama]);
  const calisanlar = useMemo(() => (demo ? demoCalisanListesi(tumUyeler, sut) : calisanlarS), [demo, tumUyeler, sut, calisanlarS, demoSurum]); // eslint-disable-line react-hooks/exhaustive-deps
  const gorunen = useMemo(() => {
    if (!onizleme) return { uyeler: tumUyeler, sut, itirazlar, sagim };
    const L = tumUyeler.filter((u) => u.toplayiciId === onizleme.id), S = new Set(L.map((u) => u.id));
    return { uyeler: L, sut: sut.filter((x) => S.has(x.uyeId)), itirazlar: itirazlar?.filter((i) => S.has(i.uyeId)) ?? null, sagim: sagim.filter((x) => S.has(x.uyeId)) };
  }, [tumUyeler, sut, itirazlar, onizleme, sagim]);

  const gorunenTank = onizleme ? new Map([...tanklar].filter(([id]) => gorunen.uyeler.some((u) => u.id === id))) : tanklar;
  const koopAdi = koop?.ad;
  useEffect(() => { document.title = koopAdi ? `${koopAdi} • Kooperatif paneli • Agrovia` : 'Kooperatif paneli • Agrovia'; }, [koopAdi]);
  if (!oturumHazir) return iskelet;
  if (sifreGerekli) return <Navigate to="/sifre-belirle" replace />;
  if (!oturum) return <Navigate to="/giris" replace />;
  if (koop === undefined) return iskelet;
  if (koop === null) return <Navigate to="/" replace />;
  const cikis = () => { koopAtla(false); cikisYap(); nav('/giris', { replace: true }); };
  const ciftlik = () => { koopAtla(true); nav('/', { replace: true }); };
  if (koop.kapali) return (
    <div className="yonetim koop"><main className="yonetim-icerik" id="main">
      <EmptyState icon={UserX} title="Hesabınız kapatıldı" text={`${koop.ad} çalışan hesabınızı pasifleştirdi. Kooperatif yöneticinizle görüşün.`}
        action={<button className="btn" onClick={cikis}><LogOut aria-hidden />Çıkış yap</button>} />
    </main><ToastHost /></div>
  );
  const yonetici = koop.rol === 'yonetici' && !onizleme;
  const calisanEki = demo || !!koop.calisanId;

  const sutKaydet: Baglam['sutKaydet'] = async (tarih, kg, gerekce) => {
    const once = new Map(sut.filter((x) => x.tarih === tarih).map((x) => [x.uyeId, x.kg]));
    const satir = [...kg].filter(([id, v]) => (v > 0 ? once.get(id) !== v : once.has(id)))
      .map(([uyeId, v]) => ({ uyeId, kg: v > 0 ? v : 0, gerekce: once.has(uyeId) ? gerekce : undefined }));
    try {
      if (demo) { demoSutYaz(satir.map((x) => ({ uyeId: x.uyeId, tarih, eski: once.get(x.uyeId), yeni: x.kg, gerekce: x.gerekce }))); setGecmis([...demoGecmisi()]); setItirazlar([...demoItirazlari()]); }
      else {
        await koopSutKaydet(koop.id, tarih, satir); void izYukle(koop.id, sutBas.current);
        // Sürüm 3.97: toplayıcı mesaide ve onaylıysa süt kaydı anının konumu (tek üyeyse üyesiyle) gönderilir
        if (koop.rol === 'personel' && satir.length) konumSutKaydi(satir.map((x) => x.uyeId));
      }
    } catch (e) { return koopHata(e); }
    setSut((s) => [...s.filter((x) => !(x.tarih === tarih && kg.has(x.uyeId))), ...[...kg].filter(([, v]) => v > 0).map(([uyeId, v]) => ({ uyeId, tarih, kg: v }))]);
    return null;
  };
  // Sürüm 4.02: sabah veya akşam kaydı; günün toplamı da güncellenir (gerçek sitede veritabanı hesaplar)
  const sagimKaydet: Baglam['sagimKaydet'] = async (tarih, vardiya, kg, gerekce) => {
    const once = new Map(sagim.filter((x) => x.tarih === tarih && x.vardiya === vardiya).map((x) => [x.uyeId, x.kg]));
    const satir = [...kg].filter(([id, v]) => (v > 0 ? once.get(id) !== v : once.has(id)))
      .map(([uyeId, v]) => ({ uyeId, kg: v > 0 ? Math.round(v * 10) / 10 : 0, gerekce: once.has(uyeId) ? gerekce : undefined }));
    if (!satir.length) return null;
    const gunOnce = new Map(sut.filter((x) => x.tarih === tarih).map((x) => [x.uyeId, x.kg]));
    const diger = vardiya === 'sabah' ? 'aksam' : 'sabah';
    const yeniGun = new Map(satir.map((x) => [x.uyeId, Math.round(((x.kg) + (sagim.find((y) => y.uyeId === x.uyeId && y.tarih === tarih && y.vardiya === diger)?.kg ?? 0)) * 10) / 10]));
    const vAd = vardiya === 'sabah' ? 'Sabah' : 'Akşam';
    try {
      if (demo) {
        demoSagimYaz(tarih, vardiya, satir);
        demoSutYaz(satir.filter((x) => gunOnce.get(x.uyeId) !== (yeniGun.get(x.uyeId) || undefined)).map((x) => ({ uyeId: x.uyeId, tarih, eski: gunOnce.get(x.uyeId), yeni: yeniGun.get(x.uyeId)!, ek: !once.has(x.uyeId),
          gerekce: !once.has(x.uyeId) ? (gunOnce.has(x.uyeId) ? `${vAd} sütü eklendi` : undefined) : `${vAd} sütü: ${x.gerekce ?? 'düzeltildi'}` })));
        setGecmis([...demoGecmisi()]); setItirazlar([...demoItirazlari()]);
      } else {
        await sagimKaydetRpc(koop.id, tarih, vardiya, satir); void izYukle(koop.id, sutBas.current);
        if (koop.rol === 'personel') konumSutKaydi(satir.map((x) => x.uyeId));
      }
    } catch (e) { return koopHata(e); }
    setSagim((s) => [...s.filter((x) => !(x.tarih === tarih && x.vardiya === vardiya && kg.has(x.uyeId) && satir.some((y) => y.uyeId === x.uyeId))),
      ...satir.filter((x) => x.kg > 0).map((x) => ({ uyeId: x.uyeId, tarih, vardiya, kg: x.kg }))]);
    setSut((s) => [...s.filter((x) => !(x.tarih === tarih && yeniGun.has(x.uyeId))), ...[...yeniGun].filter(([, v]) => v > 0).map(([uyeId, v]) => ({ uyeId, tarih, kg: v }))]);
    return null;
  };
  const toplamaAyarla: Baglam['toplamaAyarla'] = async (t) => {
    try { await toplamaKaydet(koop.id, t, demo, demo ? sut : undefined); } catch (e) { return koopHata(e); }
    setToplama((x) => ({ ...x, toplama: t, secildi: true }));
    if (demo) setSagim(await sagimGetir(koop.id, '0000-00-00', true));
    return null;
  };
  const davetYenile: Baglam['davetYenile'] = async (id) => {
    try {
      const y = demo ? { kod: davetKodu(), bitis: new Date(Date.now() + DAVET_GUN * 86400000).toISOString() } : await koopDavetYenile(id);
      setUyeler((x) => x.map((u) => (u.id === id ? { ...u, davetKodu: y.kod, davetBitis: y.bitis } : u)));
      return null;
    } catch (e) { const c = (e as { code?: string })?.code; return c === 'PGRST202' ? DAVET_EK : koopHata(e); }
  };
  const uyeKaydet: Baglam['uyeKaydet'] = async (u) => {
    if (uyeler.some((x) => x.no === u.no.trim() && x.id !== u.id)) return 'Bu üye no zaten kayıtlı. Başka bir numara yazın.';
    try {
      const k = demo ? { id: u.id ?? 'y' + Date.now(), no: u.no.trim(), ad: u.ad.trim(), telefon: u.telefon?.trim() || undefined, koy: u.koy?.trim() || undefined, aktif: u.aktif,
        bagli: uyeler.find((x) => x.id === u.id)?.bagli ?? false, davetKodu: uyeler.find((x) => x.id === u.id)?.davetKodu ?? davetKodu() } : await koopUyeKaydet(koop.id, u, calisanEki);
      if (demo && k && u.toplayiciId !== undefined) demoUyeToplayici(k.id, u.toplayiciId);
      if (k) setUyeler((x) => (u.id ? x.map((y) => (y.id === u.id ? k : y)) : [...x, k]).sort((a, b) => a.no.localeCompare(b.no, 'tr', { numeric: true })));
      if (!demo && u.toplayiciId !== undefined) void calisanGetir(koop);
      return null;
    } catch (e) { return koopHata(e); }
  };
  const fiyatKaydet: Baglam['fiyatKaydet'] = async (ay, f) => {
    try { await koopFiyatKaydet(koop.id, ay, f, demo || fiyatYerel); } catch (e) { return koopHata(e); }
    setFiyat((x) => { const y = { ...x }; if (f) y[ay] = f; else delete y[ay]; return y; });
    return null;
  };
  const sutYukle: Baglam['sutYukle'] = async (bas) => {
    if (demo || bas >= sutBas.current) return;
    try { const ek = await koopSutAralik(koop.id, bas, sutBas.current); sutBas.current = bas; setSut((x) => [...ek, ...x]); void izYukle(koop.id, bas); } catch (e) { setHata(koopHata(e)); }
  };
  const itirazCevapla: Baglam['itirazCevapla'] = async (id, cevap) => {
    try {
      if (demo) { demoItirazCevapla(id, cevap); setItirazlar([...demoItirazlari()]); return null; }
      await koopItirazCevapla(id, cevap); void izYukle(koop.id, sutBas.current); return null;
    } catch (e) { return koopHata(e); }
  };
  const yemKaydet: Baglam['yemKaydet'] = async (y) => {
    if (demo) { const h = demoYemKaydet({ ...y, urun: y.urun, torbaKg: y.birim === 'torba' ? y.torbaKg : undefined }); if (!h) setYem(demoYemListesi()); return h; }
    try { await koopYemKaydet(koop.id, y); await yemYukle(koop.id); return null; }
    catch (e) { return (e as { code?: string })?.code === '23505' ? 'Bu yem türü listede zaten var. Mevcut satırın fiyatını değiştirin.' : koopHata(e); }
  };
  const yemSil: Baglam['yemSil'] = async (id) => {
    // Sürüm 3.94: depo veya satış kaydı olan yem silinmez (geçmiş kayıtlar bozulmasın)
    const kullaniliyor = 'Bu yemin depo veya satış kaydı var; silmek yerine "Satışta" anahtarını kapatın.';
    if (demo) { if (demoYemKullaniliyor(id)) return kullaniliyor; demoYemSil(id); setYem(demoYemListesi()); return null; }
    try { await koopYemSil(id); await yemYukle(koop.id); return null; } catch (e) { return (e as { code?: string })?.code === '23503' ? kullaniliyor : koopHata(e); }
  };
  const topluEkle: Baglam['topluEkle'] = async (s) => {
    const yeni = s.filter((r, i) => !uyeler.some((u) => u.no === r.no) && s.findIndex((x) => x.no === r.no) === i);
    try {
      if (demo) { setUyeler((x) => [...x, ...yeni.map((r, i) => ({ id: 'y' + Date.now() + i, ...r, aktif: true, bagli: false, davetKodu: davetKodu() }))]); return { eklenen: yeni.length }; }
      const n = await koopUyeTopluEkle(koop.id, yeni);
      await yukle(koop);
      return { eklenen: n };
    } catch (e) { return { eklenen: 0, hata: koopHata(e) }; }
  };
  // Sürüm 3.91: çalışan işlemleri (deneme modunda bu tarayıcıda)
  const calisanIsle = async (gercek: () => Promise<unknown>, deneme: () => string | null): Promise<string | null> => {
    if (demo) return deneme();
    try { await gercek(); await calisanGetir(koop); return null; } catch (e) { return koopHata(e); }
  };
  const calisanAc: Baglam['calisanAc'] = (c) => calisanIsle(() => koopCalisanAc(koop.id, c), () => demoCalisanEkle(c));
  const calisanGuncelle: Baglam['calisanGuncelle'] = (id, c) => calisanIsle(() => koopCalisanGuncelle(koop.id, id, c), () => demoCalisanGuncelle(id, c));
  const calisanSifre: Baglam['calisanSifre'] = (id, s) => calisanIsle(() => koopCalisanSifre(koop.id, id, s), () => null);
  const calisanSil: Baglam['calisanSil'] = async (id) => { const h = await calisanIsle(() => koopCalisanSil(koop.id, id), () => demoCalisanSil(id)); if (!h && !demo) void yukle(koop); return h; };
  const uyeAta: Baglam['uyeAta'] = async (toplayici, liste) => {
    if (demo) { demoUyeAta(toplayici, liste); return null; }
    try { await koopUyeAta(koop.id, toplayici, liste); await yukle(koop); return null; } catch (e) { return koopHata(e); }
  };
  const sutYokIsaretle: Baglam['sutYokIsaretle'] = async (uyeId, tarih, v, varMi) => {
    if (!toplama.ek) return TOPLAMA_EK;
    try { await sutYokYaz(koop.id, uyeId, tarih, v, varMi, demo); } catch (e) { return koopHata(e); }
    setSutYok((s) => { const n = new Set(s); const k = yokAnahtar(uyeId, tarih, v); if (varMi) n.add(k); else n.delete(k); return n; });
    return null;
  };
  // Sürüm 4.11: Excel ile açılış (üyeler, devreden bakiye, ayın sütü, depo sayımı). Gerçek sitede tek işlemde veritabanı yazar.
  const demoAcilis = async (v: AcilisVeri): Promise<AcilisCevap> => {
    const ay = buAyBasi(), c: AcilisCevap = { yeniUye: 0, guncellenen: 0, bakiye: 0, bakiyeAtlanan: 0, sut: 0, sutAtlanan: 0, yem: 0 };
    for (const x of v.uyeler) { const u = uyeler.find((y) => y.no === x.no); if (u && adAnahtar(u.ad) !== adAnahtar(x.ad)) throw new Error(`Üye no ${x.no} sistemde "${u.ad}" adıyla kayıtlı, dosyada "${x.ad}" yazıyor.`); }
    const paraVar = v.uyeler.some((x) => x.bakiye || x.sut_kg);
    const f = paraVar ? await para.finans() : null;
    if (f && f.baslangic !== ay) {
      try { await para.baslangic(ay); } catch { throw new Error(`Kooperatifin hesabı ${fmtD(new Date(f.baslangic + 'T00:00:00'))} tarihinde başlamış ve bu aydan önce kayıtları var. Devreden hesap yalnız hesabı yeni başlayan kooperatife yüklenir; bakiye ve süt sütunlarını boş bırakıp yalnız üyeleri yükleyebilirsiniz.`); }
    }
    const L = [...uyeler];
    for (const [i, x] of v.uyeler.entries()) {
      const j = L.findIndex((y) => y.no === x.no);
      if (j < 0) { L.push({ id: 'y' + Date.now() + '-' + i, no: x.no, ad: x.ad, telefon: x.telefon ?? undefined, koy: x.koy ?? undefined, aktif: true, bagli: false, davetKodu: davetKodu() }); c.yeniUye++; }
      else if (v.guncelle && ((x.telefon && x.telefon !== L[j].telefon) || (x.koy && x.koy !== L[j].koy))) { L[j] = { ...L[j], telefon: x.telefon ?? L[j].telefon, koy: x.koy ?? L[j].koy }; c.guncellenen++; }
    }
    const id = (no: string) => L.find((u) => u.no === no)!.id;
    const acilisVar = new Set((f?.cari ?? []).filter((x) => x.tur === 'acilis' && x.adet > 0).map((x) => x.uyeId));
    const bak = v.uyeler.filter((x) => x.bakiye);
    const yaz = bak.filter((x) => !acilisVar.has(id(x.no)));
    c.bakiyeAtlanan = bak.length - yaz.length;
    if (yaz.length) c.bakiye = await para.cariEkle('acilis', ay, 'Açılış (Excel)', yaz.map((x) => ({ uyeId: id(x.no), tutar: x.bakiye! })));
    const D = demoDevirler();
    for (const x of v.uyeler.filter((y) => y.sut_kg)) {
      if (D.some((d) => d.uyeId === id(x.no))) { c.sutAtlanan++; continue; }
      D.push({ uyeId: id(x.no), ay, bitis: v.sut_bitis!, kg: x.sut_kg! }); c.sut++;
    }
    for (const y of v.yem) { await para.hareketEkle({ yemId: y.yem_id, tur: 'sayim', miktar: y.miktar, tarih: isoD(today()), aciklama: 'Açılış sayımı (Excel)' }); c.yem++; }
    setUyeler(L.sort((a, b) => a.no.localeCompare(b.no, 'tr', { numeric: true })));
    demoDevirYaz(D); setDevir(D);
    return c;
  };
  const acilisYukle: Baglam['acilisYukle'] = async (v) => {
    try {
      if (demo) { const c = await demoAcilis(v); void paraYukle(koop, para); setParaSurum((x) => x + 1); return { cevap: c }; }
      const c = await acilisYukleRpc(koop.id, v);
      await yukle(koop);
      return { cevap: c };
    } catch (e) { return { hata: demo ? paraHata(e) : acilisHata(e) }; }
  };
  const devirDegistir: Baglam['devirDegistir'] = async (uyeId, ay, kg) => {
    try {
      if (demo) { const D = demoDevirler().map((d) => (d.uyeId === uyeId && d.ay === ay ? { ...d, kg } : d)).filter((d) => d.kg > 0); demoDevirYaz(D); setDevir(D); return null; }
      await devirDegistirRpc(koop.id, uyeId, ay, kg); await devirYukle(koop.id); setParaSurum((x) => x + 1); return null;
    } catch (e) { return acilisHata(e); }
  };
  const personel = koop.rol === 'personel';
  const baglam: Baglam = { davetYenile, devir, devirEki, acilisYukle, devirDegistir, koop, uyeler: gorunen.uyeler, sut: gorunen.sut, demo, sutKaydet, uyeKaydet, topluEkle, fiyat, fiyatYerel: demo || fiyatYerel, fiyatKaydet, sutYukle,
    gecmis, itirazlar: gorunen.itirazlar, itirazCevapla, ayriSut, yem, yemKaydet, yemSil,
    yonetici, calisanEki, calisanlar, tumUyeler, onizleme, onizle: setOnizleme, calisanAc, calisanGuncelle, calisanSifre, calisanSil, uyeAta,
    para, paraEki, depo, tanklar: gorunenTank, paraSurum, paraYenile: () => { void paraYukle(koop, para); setParaSurum((x) => x + 1); },
    toplama: toplama.toplama, toplamaEki: toplama.ek, toplamaAyarla, sagim: gorunen.sagim, sagimKaydet, sutYok, sutYokIsaretle };

  // Sürüm 4.43: telefonda alt menü – yönetici ve çalışan eki açıkken 7 bölüm olur; Depo, Rotalar, Çalışanlar "Diğer"e girer
  const fazla = yonetici && calisanEki;
  const digerAktif = fazla && /^\/kooperatif\/(depo|rotalar|calisanlar)/.test(konum.pathname);
  return (
    <div className={'yonetim koop koop-altmenu' + (digerAcik ? ' diger-acik' : '')}>
      <header className="yonetim-ust">
        <div className="yonetim-marka"><img src={MARKA.amblem} alt="" width={36} height={36} /><span className="koop-ad"><b>{koop.ad}</b><small>{personel && koop.calisanAd ? `${koop.calisanAd} • ` : ''}{[koop.ilce, koop.il].filter(Boolean).join(' / ')}{demo ? (ornekModu ? ' • Örnek modu' : ' • Deneme modu') : ''}</small><BaglantiEtiketi /></span></div>
        <nav className="yonetim-sekme" aria-label="Kooperatif bölümleri">
          <NavLink to="/kooperatif" end><BarChart3 aria-hidden />Özet</NavLink>
          <NavLink to="/kooperatif/sut"><Milk aria-hidden />Süt alımı</NavLink>
          <NavLink to="/kooperatif/uyeler"><Users aria-hidden />{yonetici ? 'Üyeler' : 'Üyelerim'}</NavLink>
          {yonetici && !fazla && <NavLink to="/kooperatif/depo"><Warehouse aria-hidden />Depo</NavLink>}
          {yonetici && <NavLink to="/kooperatif/finans" className={({ isActive }) => (isActive || konum.pathname.startsWith('/kooperatif/hesap') || konum.pathname.startsWith('/kooperatif/kalite') || konum.pathname.startsWith('/kooperatif/bsks') ? 'active' : '')}><Landmark aria-hidden />Finans</NavLink>}
          {/* Sürüm 4.43: telefonda menü altta; yönetici ve çalışan eki açıkken Depo, Rotalar ve Çalışanlar "Diğer"in içinde (bilgisayarda yan yana) */}
          {fazla && <div className="koop-diger-menu" id="koop-diger-menu" onClick={() => setDigerAcik(false)}>
            <NavLink to="/kooperatif/depo"><Warehouse aria-hidden />Depo</NavLink>
            <NavLink to="/kooperatif/rotalar"><RotaIkon aria-hidden />Rotalar</NavLink>
            <NavLink to="/kooperatif/calisanlar"><IdCard aria-hidden />Çalışanlar</NavLink>
          </div>}
          {fazla && <button type="button" className={'koop-diger' + (digerAktif ? ' active' : '')} aria-expanded={digerAcik} aria-controls="koop-diger-menu" onClick={() => setDigerAcik((x) => !x)}><Ellipsis aria-hidden />Diğer</button>}
        </nav>
        {digerAcik && <div className="koop-diger-perde" aria-hidden onClick={() => setDigerAcik(false)} />}
        <div className="yonetim-sag"><Badge ton="earth">{personel ? KOOP_ROL_AD.personel : 'Kooperatif'}</Badge>
          <button className="icon-btn" aria-label="Kooperatif paneli yardımı" title="Yardım ve rehber" onClick={() => setYardim(true)}><CircleHelp aria-hidden /></button>
          {!demo && !personel && koop.ana !== false && <button className="icon-btn" aria-label="Çiftlik uygulamasına geç" title="Çiftlik uygulamasına geç" onClick={ciftlik}><Tractor aria-hidden /></button>}
          <button className="icon-btn" aria-label="Çıkış yap" onClick={cikis}><LogOut aria-hidden /></button></div>
      </header>
      <main className="yonetim-icerik" id="main">
        <OrnekSeridi />
        {!hata && personel && !demo && <KonumPaylas koopId={koop.id} koopAd={koop.ad} />}
        {onizleme && <div className="note koop-onizleme"><Eye aria-hidden /><div><b>Önizleme:</b> {calisanAdi(onizleme)} (süt toplayıcı) bu ekranları görür: yalnız kendisine atanan {gorunen.uyeler.length} üye. Süt fiyatı, hesaplar, ödemeler ve çalışanlar görünmez; yem fiyat listesini üyeye söyleyebilsin diye yalnız okur.
          <button className="btn sm" onClick={() => { setOnizleme(null); nav('/kooperatif/calisanlar'); }}>Önizlemeden çık</button></div></div>}
        {hata ? <Note ton="warn" icon={ShieldAlert}>{hata}</Note> : <Outlet context={baglam} />}
      </main>
      {!hata && <MesaiKurulum koopId={koop.id} demo={demo} yonetici={koop.rol === 'yonetici' && calisanEki} hazir={setMesaiHazir} />}
      {!hata && mesaiHazir && (toplamaHazir || koop.rol !== 'yonetici') && <ToplamaKurulum sor={!demo && koop.rol === 'yonetici' && toplama.ek && !toplama.secildi} kaydet={toplamaAyarla} hazir={setKurulumHazir} />}
      {!hata && yonetici && kurulumHazir && <KoopRehber sayim={{ uye: uyeler.length, sut: sut.length }} demo={demo} />}
      <KoopYardim open={yardim} kapat={() => setYardim(false)} />
      <ToastHost />
      <OnayHost />
    </div>
  );
}

const yuzde = (a: number, b: number) => (b > 0 ? ((a - b) / b) * 100 : null);
function Degisim({ a, b, metin }: { a: number; b: number; metin: string }) {
  const y = yuzde(a, b);
  if (y == null) return <span className="muted">{metin}</span>;
  return <span className={'koop-deg ' + (y >= 0 ? 'art' : 'az')}>{y >= 0 ? '▲' : '▼'} %{nf(Math.abs(y), 1)} <span className="muted">{metin}</span></span>;
}

function KoopOzetSayfa() {
  const { uyeler, sut, ayriSut, yonetici, koop, onizleme, tanklar, paraEki, demo, sagim, toplama, toplamaEki, fiyat, sutYok, devir, calisanEki } = useKoop();
  const nav = useNavigate();
  const T = today();
  const { veri: rotaVeri, yerler: rotaYerler } = useRotalar(koop.id, demo, !yonetici);
  const o = useMemo(() => koopOzet(uyeler, sut, T, devir.filter((d) => uyeler.some((u) => u.id === d.uyeId))), [uyeler, sut, devir]); // eslint-disable-line react-hooks/exhaustive-deps
  // Sürüm 4.02 (simülasyon): sabah-akşam toplamada "Bugün girilen" şimdiki sağıma göre sayılır; sabah bitince "akşam bekliyor" denir
  const vNow = toplamaEki && toplama === 'sabah_aksam' ? simdikiVardiya() : null;
  const girenSet = vNow ? new Set(sagim.filter((x) => x.tarih === isoD(T) && x.vardiya === vNow && x.kg > 0).map((x) => x.uyeId)) : new Set(sut.filter((x) => x.tarih === isoD(T) && x.kg > 0).map((x) => x.uyeId));
  const vGiren = girenSet.size;
  const yokSay = [...yokUyeler(sutYok, isoD(T), vNow)].filter((id) => !girenSet.has(id) && uyeler.some((u) => u.id === id && u.aktif)).length;
  const kalan = o.uye - vGiren - yokSay;
  const bugunMetin = (kalan > 0 ? `${kalan} üyenin ${vNow ? VARDIYA_AD[vNow].toLocaleLowerCase('tr-TR') + ' ' : ''}sütü girilmedi →`
    : vNow === 'sabah' ? 'Sabah tamam • akşam bekliyor' : 'Bugünkü alım tamam') + (yokSay ? ` (${yokSay} süt yok)` : '');
  const rotamVar = !yonetici && benimRotalarim(rotaVeri, onizleme?.id ?? koop.calisanId, isoD(T)).length > 0;
  const ad = (onizleme ? calisanAdi(onizleme) : koop.calisanAd)?.split(' ')[0];
  return (
    <>
      <div className="page-title"><h1 style={{ flex: 1 }}>{!yonetici && ad ? `Merhaba ${ad}` : 'Özet'}</h1><span className="muted">{fmtD(T)}</span></div>
      {!uyeler.length && (yonetici ? <Note icon={Users}><b>Hoş geldiniz!</b> Başlamak için <button className="linkbtn" onClick={() => nav('/kooperatif/uyeler')}>Üyeler</button> bölümünden üyelerinizi ekleyin (tek tek veya Excel'den). Sonra her gün Süt alımı'ndan sütü girin.</Note>
        : <Note icon={Users}><b>Size henüz üye atanmadı.</b> Kooperatif yöneticiniz Çalışanlar bölümünden size üye atayınca sütünü toplayacağınız üyeler burada ve Süt alımı'nda görünür.</Note>)}
      {!yonetici && uyeler.length > 0 && !rotamVar && <Note icon={Milk}>Sütünü topladığınız <b>{o.uye} üye</b> size atanmış. Süt alımı'ndan bugünün ve önceki iki günün sütünü girebilirsiniz; kaydettiğiniz miktar kilitlenir, yanlışsa yöneticinize haber verin.</Note>}
      {!yonetici && <YemGorevKarti />}
      {!yonetici && <BugunkuRotalarim veri={rotaVeri} yerler={rotaYerler} />}
      {/* Sürüm 4.02 (simülasyon): bu ay süt alınıyor ama kg fiyatı girilmemişse bağlı üyelerin karnesine süt yazılamaz */}
      {yonetici && o.buAy > 0 && !fiyat[ayAnahtar(T)] && <Note ton="warn" icon={CircleAlert}><b>{ayAd(T)} süt fiyatı girilmedi;</b> bağlı üyelerin karnesine süt yazılamıyor. <button className="linkbtn" onClick={() => nav('/kooperatif/hesap?ay=' + ayAnahtar(T))}>Fiyatı gir →</button></Note>}
      <ItirazKarti />
      {yonetici && <OzetKaliteUyarisi />}
      <AyriSutNotu uyeler={uyeler} ayriSut={ayriSut} />
      <div className="yonetim-kutular">
        <div className="stat"><span className="lbl"><Milk aria-hidden />Bu ay toplanan</span><span className="val num">{nf(o.buAy)} <small>L</small></span><Degisim a={o.buAy} b={o.gecenAyAyniGun} metin="geçen ayın aynı dönemine göre" /></div>
        <div className="stat"><span className="lbl"><Milk aria-hidden />Dün toplanan</span><span className="val num">{nf(o.dun)} <small>L</small></span><Degisim a={o.dun} b={o.onceki} metin="önceki güne göre" /></div>
        <button className="stat koop-bugun" onClick={() => nav('/kooperatif/sut')}><span className="lbl"><Check aria-hidden />{vNow ? `Bugün ${VARDIYA_AD[vNow].toLocaleLowerCase('tr-TR')}` : 'Bugün girilen'}</span><span className="val num">{vGiren} <small>/ {o.uye} üye</small></span>
          <span className={kalan > 0 ? 'muted' : 'muted koop-tamam'}>{bugunMetin}</span></button>
        <div className="stat"><span className="lbl"><Users aria-hidden />{yonetici ? 'Üye' : 'Üyelerim'}</span><span className="val num">{o.uye}</span><span className="muted">{o.bagli} üye Agrovia'da bağlı</span></div>
      </div>
      {/* Sürüm 4.41: yönetici bugünkü toplamayı haritada görür (rotalar, yeşil = sütü alındı, yol km) */}
      {yonetici && calisanEki && <OzetRotaHaritasi />}
      {paraEki !== false && <TankKarti uyeler={uyeler} tanklar={tanklar} yonetici={yonetici} bagliVar={uyeler.some((u) => u.aktif && u.bagli)} />}
      <KoopYemKarti />
      {/* Sürüm 4.02 (simülasyon): yeni kooperatifte süt girilene kadar boş grafik ve boş sıralama gösterilmez */}
      {o.son30.some((x) => x.kg > 0) && <div className="yonetim-iki koop-iki">
        <Card title="Son 30 gün toplanan süt" icon={BarChart3}>
          <XYChart etiket="Son 30 günde günlük toplanan süt" xEtiketleri={o.son30.map((x) => fmtDs(new Date(x.tarih)))} yBicim={(v) => nf(v)} sifirdan
            seriler={[{ ad: 'Toplanan süt', renk: '--s-total', veri: o.son30.map((x) => x.kg), tip: 'sutun' }]}
            ipucu={(i) => <><b>{fmtD(new Date(o.son30[i].tarih))}</b><br />{nf(o.son30[i].kg)} L</>} />
        </Card>
        <Card title={`${ayAd(T)} – en çok süt veren`} icon={Trophy}>
          <ol className="koop-sira">{o.enCok.map((x, i) => <li key={x.uye.id}><span className="koop-no">{i + 1}</span><span><b>{x.uye.ad}</b><small>{x.uye.koy} • Üye {x.uye.no}</small></span><b className="num">{nf(x.kg)} L</b></li>)}</ol>
        </Card>
      </div>}
    </>
  );
}

/** Özet (Sürüm 3.90): kooperatifin yem fiyat listesi; değişiklik bağlı çiftçilerin ana panelinde anında görünür */
function KoopYemKarti() {
  const { yem, yemKaydet, yemSil, uyeler, yonetici } = useKoop();
  const { toast } = useApp();
  const [sec, setSec] = useState<KoopYem | 'yeni' | null>(null);
  const [, setSaat] = useState(0);
  useEffect(() => { const t = window.setInterval(() => setSaat((x) => x + 1), 60_000); return () => window.clearInterval(t); }, []);
  if (yem == null) return null;
  const bagli = uyeler.filter((u) => u.bagli).length;
  if (!yonetici) {
    // Süt toplayıcı fiyatları görür (üye sorarsa söyleyebilsin) ama değiştiremez (Sürüm 3.91)
    const L = yem.filter((y) => y.aktif);
    if (!L.length) return null;
    return (
      <Card title="Yem fiyatları" icon={Wheat} className="koop-yem-kart">
        <ul className="koop-yem-liste salt">{L.map((y) => (
          <li key={y.id}><div><span className="ad"><b>{y.ad}</b><small>{YEM_BIRIM_AD[y.birim]}{y.birim === 'torba' && y.torbaKg ? ` • ${nf(y.torbaKg)} kg` : ''} • {neZaman(y.guncelleme)}</small></span>
            <span className="fy num"><b>{tlB(y.fiyat, y.fiyat < 100 ? 2 : 0)}</b></span></div></li>))}</ul>
        <small className="muted">Fiyatları kooperatif yöneticisi günceller.</small>
      </Card>
    );
  }
  return (
    <Card title="Yem fiyatları" icon={Wheat} className="koop-yem-kart" right={<button className="btn sm" onClick={() => setSec('yeni')}><Plus aria-hidden />Yem ekle</button>}>
      {!yem.length ? <p className="muted" style={{ margin: 0 }}>Sattığınız yemleri ve fiyatlarını ekleyin. Fiyatı değiştirdiğiniz anda Agrovia'ya bağlı üyelerinizin ana sayfasında da güncellenir.</p> : <>
        <ul className="koop-yem-liste">{yem.map((y) => { const dg = yemDegisim(y); return (
          <li key={y.id} className={y.aktif ? '' : 'pasif'}>
            <button type="button" onClick={() => setSec(y)} aria-label={`${y.ad} fiyatını değiştir`}>
              <span className="ad"><b>{y.ad}</b><small>{YEM_BIRIM_AD[y.birim]}{y.birim === 'torba' && y.torbaKg ? ` • ${nf(y.torbaKg)} kg` : ''}{y.urun ? ` • ${YEM_TUR_AD[y.urun]}` : ''}{!y.aktif ? ' • satışta değil' : ''} • {neZaman(y.guncelleme)}</small></span>
              <span className="fy num"><b>{tlB(y.fiyat, y.fiyat < 100 ? 2 : 0)}</b>{dg != null && Math.abs(dg) >= 0.05 && <small className={dg > 0 ? 'art' : 'az'}>{dg > 0 ? '▲' : '▼'} %{nf(Math.abs(dg), 1)}</small>}</span>
              <Pencil aria-hidden className="kalem" />
            </button>
          </li>); })}</ul>
        <small className="muted">{bagli ? `Değişiklikler Agrovia'ya bağlı ${bagli} üyenizin ana sayfasında anında görünür.` : "Üyeleriniz Agrovia'ya bağlanınca bu fiyatları ana sayfalarında canlı görür."} Süt, besi ve buzağı yemi torba fiyatı üyenin fiyat listesine de yazılır.</small>
      </>}
      <BottomSheet open={sec != null} title={sec === 'yeni' ? 'Yem ekle' : sec ? sec.ad : ''} onClose={() => setSec(null)}>
        {sec != null && <YemFormu y={sec === 'yeni' ? null : sec} kapat={() => setSec(null)}
          kaydet={async (g) => { const h = await yemKaydet(g); if (!h) { toast(sec === 'yeni' ? `${g.ad} eklendi` : `${g.ad} fiyatı güncellendi`); setSec(null); } return h; }}
          sil={sec !== 'yeni' ? async () => { const h = await yemSil(sec.id); if (h) toast(h); else { toast(`${sec.ad} listeden kaldırıldı`); setSec(null); } } : undefined} />}
      </BottomSheet>
    </Card>
  );
}

function YemFormu({ y, kaydet, sil, kapat }: { y: KoopYem | null; kaydet: (g: YemGirdi) => Promise<string | null>; sil?: () => Promise<void>; kapat: () => void }) {
  const [ad, setAd] = useState(y?.ad ?? '');
  const [urun, setUrun] = useState<KoopYemTur | 'yok'>(y?.urun ?? 'yok');
  const [birim, setBirim] = useState<KoopYem['birim']>(y?.birim ?? 'torba');
  const [torba, setTorba] = useState(y?.torbaKg != null ? yazSayi(y.torbaKg) : '50');
  const [fiyat, setFiyat] = useState(y ? yazSayi(y.fiyat, 2) : '');
  const [aktif, setAktif] = useState(y?.aktif ?? true);
  const [hata, setHata] = useState<Record<string, string>>({});
  const [bekle, setBekle] = useState(false);
  const [silSor, setSilSor] = useState(false);
  const gonder = async () => {
    const f = sayiOku(fiyat, NaN), t = sayiOku(torba, NaN), h: Record<string, string> = {};
    if (ad.trim().length < 2) h.ad = 'Yemin adını yazın.';
    if (!(f > 0)) h.fiyat = 'Fiyatı girin.';
    if (birim === 'torba' && !(t >= 1 && t <= 2000)) h.torba = 'Torbanın kaç kilo olduğunu girin.';
    setHata(h); if (Object.keys(h).length) return;
    setBekle(true);
    const e = await kaydet({ id: y?.id, ad: ad.trim(), urun: urun === 'yok' ? undefined : urun, birim, torbaKg: birim === 'torba' ? t : undefined, fiyat: Math.round(f * 100) / 100, aktif });
    setBekle(false);
    if (e) setHata({ genel: e });
  };
  return (
    <div className="form">
      <MetinAlani etiket="Yemin adı" deger={ad} onChange={setAd} hata={hata.ad} yerTutucu="ör. Süt yemi 19 protein" otomatikOdak={!y} />
      <SayiAlani etiket={`Fiyat (₺ / ${YEM_BIRIM_AD[birim]})`} birim="₺" deger={fiyat} onChange={setFiyat} hata={hata.fiyat} otomatikOdak={!!y} ipucu={y ? `Şu anki fiyat ${tlB(y.fiyat, 2)}` : undefined} />
      <div className="field"><span className="lbl">Satış birimi</span><Segmented label="Satış birimi" value={birim} onChange={setBirim} options={[{ v: 'torba', l: 'Torba' }, { v: 'kg', l: 'Kilo' }, { v: 'balya', l: 'Balya' }]} /></div>
      {birim === 'torba' && <SayiAlani etiket="Torba ağırlığı" birim="kg" deger={torba} onChange={setTorba} hata={hata.torba} />}
      <div className="field"><span className="lbl">Yem türü</span><Segmented label="Yem türü" value={urun} onChange={setUrun} options={[{ v: 'yok', l: 'Diğer' }, { v: 'sut_yemi', l: 'Süt yemi' }, { v: 'besi_yemi', l: 'Besi yemi' }, { v: 'buzagi_yemi', l: 'Buzağı yemi' }]} />
        <small className="muted">Süt, besi veya buzağı yemi seçilirse torba fiyatı üyelerinizin fiyat listesine de yazılır (yem maliyeti hesabında kullanılır).</small></div>
      <Anahtar etiket="Satışta" alt="Kapatırsanız üyeleriniz bu yemi görmez." acik={aktif} onChange={setAktif} />
      {hata.genel && <Note ton="danger" icon={CircleAlert}>{hata.genel}</Note>}
      <button className="btn primary block" disabled={bekle} onClick={gonder}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : y ? 'Kaydet' : 'Ekle'}</button>
      {sil && (silSor
        ? <div className="form"><Note ton="danger" icon={Trash2}>{ad} listeden kaldırılsın mı? Üyeleriniz artık görmez.</Note>
            <button className="btn danger block" onClick={sil}><Trash2 aria-hidden />Evet, kaldır</button><button className="btn ghost block" onClick={() => setSilSor(false)}>Vazgeç</button></div>
        : <button className="btn ghost block" onClick={() => setSilSor(true)}><Trash2 aria-hidden />Listeden kaldır</button>)}
      {!sil && <button className="btn ghost block" onClick={kapat}>Vazgeç</button>}
    </div>
  );
}

/** Bugün "ayrı tutulan süt var" bildiren üyeler (ilaç beklemesindeki inek sütü alınmamalı) */
function AyriSutNotu({ uyeler, ayriSut }: { uyeler: KoopUye[]; ayriSut: Set<string> }) {
  const t = isoD(today());
  const L = uyeler.filter((u) => ayriSut.has(gunAnahtar(u.id, t)));
  if (!L.length) return null;
  return <Note ton="warn" icon={CircleAlert}><b>Bugün {L.length} üye "ayrı tutulan süt var" bildirdi:</b> {L.map((u) => `${u.ad} (${u.no})`).join(', ')}. Bu üyelerin ilaçlı ineklerinden sağılan süt ayrı kapta tutuluyor; toplayıcı o sütü almamalı.</Note>;
}

/** Sürüm 4.58: toplamada kalite açıksa son 3 günün alkol pozitif / sıcak süt kayıtları */
function OzetKaliteUyarisi() {
  const { uyeler, koop, demo, toplama, toplamaEki } = useKoop();
  const nav = useNavigate();
  const kalite = useToplamaKalite(koop.id, demo);
  if (!kalite.ayar?.acik) return null;
  const adi = (id: string) => uyeler.find((u) => u.id === id)?.ad ?? 'Üye';
  return <KaliteUyariKarti kayit={kalite.kayit} sinir={kalite.ayar.sinir} adi={adi}
    git={(k) => nav(`/kooperatif/sut?tarih=${k.tarih}&uye=${k.uyeId}${toplamaEki && toplama === 'sabah_aksam' && k.vardiya !== 'gun' ? '&vardiya=' + k.vardiya : ''}`)} />;
}

function KoopSutAlimi() {
  const { uyeler, sut, sutKaydet, gecmis, itirazlar, ayriSut, yonetici, calisanlar, calisanEki, tanklar, koop, demo, onizleme, toplama, toplamaEki, toplamaAyarla, sagim, sagimKaydet, sutYok, sutYokIsaretle } = useKoop();
  const { toast } = useApp();
  const [sp] = useSearchParams();
  // Sürüm 4.02: sabah ve akşam ayrı toplanıyorsa sağım seçilir (saat 14'ten önce sabah); günün toplamı kendiliğinden yazılır
  const vardiyali = toplama === 'sabah_aksam' && toplamaEki;
  const [vardiya, setVardiya] = useState<Vardiya>(() => { const q = sp.get('vardiya'); return q === 'sabah' || q === 'aksam' ? q : simdikiVardiya(); });
  const [toplamaAc, setToplamaAc] = useState(false);
  // Sürüm 4.58: toplamada kalite (gelişmiş ayar, varsayılan kapalı)
  const kalite = useToplamaKalite(koop.id, demo);
  const [kaliteAyarAc, setKaliteAyarAc] = useState(false);
  const [kaliteSec, setKaliteSec] = useState<KoopUye | null>(null);
  const sh = useMemo(() => sagimHaritasi(sagim), [sagim]);
  // Sürüm 3.99: rota kipi – üyeler rotanın uğrama sırasıyla, sıradaki durak vurgulu ('' hepsi, '-' rotasız)
  const { veri: rotaVeri, yerler: rotaYerler } = useRotalar(koop.id, demo, yonetici ? !!calisanEki : true);
  const [rotaSec, setRotaSec] = useState(() => sp.get('rota') ?? '');
  const benim = onizleme?.id ?? koop.calisanId;
  // Sürüm 4.00: bu üyeye götürülecek yem varsa satırda rozet; dokununca "Teslim ettim" onayı
  const { liste: gorevler } = useBenimGorevlerim();
  const [teslimSec, setTeslimSec] = useState<YemGorev | null>(null);
  const yemGorev = useMemo(() => { const m = new Map<string, YemGorev>(); for (const g of gorevler ?? []) if (g.durum === 'bekliyor' && g.tarih <= isoD(addDays(today(), 1)) && !m.has(g.uyeId)) m.set(g.uyeId, g); return m; }, [gorevler]);
  // Sürüm 3.91: süt toplayıcı yalnız bugünü ve önceki iki günü girer; kaydettiği miktar kilitlenir (düzeltmeyi yönetici yapar)
  const enEski = yonetici ? undefined : addDays(today(), -2);
  const [tarih, setTarih] = useState(() => { const q = sp.get('tarih'); const d = q && /^\d{4}-\d{2}-\d{2}$/.test(q) ? new Date(q + 'T00:00:00') : today(); return enEski && d < enEski ? today() : d; });
  const [topSec, setTopSec] = useState('');
  const [ara, setAra] = useState(() => uyeler.find((u) => u.id === sp.get('uye'))?.ad ?? '');
  const duz = useMemo(() => duzeltilenler(gecmis ?? []), [gecmis]);
  const [gSec, setGSec] = useState<KoopUye | null>(null);
  const [sor, setSor] = useState<{ uye: KoopUye; eski: number; yeni: number }[] | null>(null);
  const [silOnay, setSilOnay] = useState<KoopUye[] | null>(null);
  const [eksikler, setEksikler] = useState(false);
  const [bekle, setBekle] = useState(false);
  const t = isoD(tarih), dun = isoD(addDays(tarih, -1));
  const v = vardiyali ? vardiya : null;
  const diger: Vardiya = vardiya === 'sabah' ? 'aksam' : 'sabah';
  /** Taslak anahtarı: gün | sağım | üye */
  const on = t + '|' + (v ?? '') + '|';
  const gunluk = useMemo(() => new Map(sut.filter((s) => s.tarih === t).map((s) => [s.uyeId, s.kg])), [sut, t]);
  const kayitli = useMemo(() => (v ? new Map(sagim.filter((s) => s.tarih === t && s.vardiya === v).map((s) => [s.uyeId, s.kg])) : gunluk), [v, sagim, t, gunluk]);
  const dunku = useMemo(() => (v ? new Map(sagim.filter((s) => s.tarih === dun && s.vardiya === v).map((s) => [s.uyeId, s.kg]))
    : toplama === 'iki_gunde' ? new Map([...oncekiKayit(sut, t)].map(([id, x]) => [id, x.kg])) : new Map(sut.filter((s) => s.tarih === dun).map((s) => [s.uyeId, s.kg]))), [v, sagim, sut, dun, t, toplama]);
  // Karışık gün: sabah/akşam düzeninde günlük toplam girilmiş gün, günlük düzende sabah/akşam girilmiş gün değiştirilemez
  const karisik = (id: string) => (v ? gunluk.has(id) && !sh.has(id + '|' + t) : sh.has(id + '|' + t));
  // Sürüm 4.02 (simülasyon): "süt yok" işaretli üyeler (sütü girilmediyse) uğranmış sayılır
  const yokSet = useMemo(() => new Set([...yokUyeler(sutYok, t, v)].filter((id) => !kayitli.has(id))), [sutYok, t, v, kayitli]);
  const yokIsaretle = async (u: KoopUye, varMi: boolean) => {
    const h = await sutYokIsaretle(u.id, t, v, varMi);
    toast(h ?? (varMi ? `${u.ad}: süt yok olarak işaretlendi` : `${u.ad}: "süt yok" kaldırıldı`));
  };
  const [taslak, setTaslak] = useState<Record<string, string>>({});
  const deger = (id: string) => taslak[on + id] ?? (kayitli.has(id) ? String(kayitli.get(id)).replace('.', ',') : '');
  const kilit = (id: string) => (!yonetici && kayitli.has(id)) || karisik(id);
  // Yönetici toplayıcıya göre süzebilir ('' hepsi, '-' atanmamış)
  const toplayicilar = yonetici && calisanEki ? (calisanlar ?? []).filter((c) => uyeler.some((u) => u.aktif && u.toplayiciId === c.id)) : [];
  const rotaListesi = rotaVeri ? (yonetici ? rotaVeri.rotalar.filter((r) => r.aktif) : benimRotalarim(rotaVeri, benim, t)) : [];
  const rota = rotaListesi.find((r) => r.id === rotaSec);
  // Sabah veya akşam rotası seçilince sağım da ona geçer
  useEffect(() => { if (vardiyali && (rota?.vakit === 'sabah' || rota?.vakit === 'aksam')) setVardiya(rota.vakit); }, [rota?.id, vardiyali]); // eslint-disable-line react-hooks/exhaustive-deps
  const rotadaki = new Set(rotaListesi.flatMap((r) => r.duraklar));
  const uyeMap = new Map(uyeler.map((u) => [u.id, u]));
  const temel = uyeler.filter((u) => u.aktif && (rota || !topSec || (topSec === '-' ? !u.toplayiciId : u.toplayiciId === topSec)));
  const aktif = rota ? rota.duraklar.flatMap((id) => { const u = uyeMap.get(id); return u?.aktif ? [u] : []; })
    : rotaSec === '-' && rotaListesi.length ? temel.filter((u) => !rotadaki.has(u.id)) : temel;
  const rotaIl = rota ? rotaIlerleme({ duraklar: aktif.map((u) => u.id) }, kayitli, yokSet) : undefined;
  const bugunMu = t === isoD(today());
  const rotaSefer = rota ? bugunSefer(rotaVeri, rota.id, t) : undefined;
  const L = aktif.filter((u) => aramaEslesir(ara, u.ad, u.no, u.koy)
    && (!eksikler || !kayitli.has(u.id) || taslak[on + u.id] != null));
  const sayi = (s: string) => { const n = s.trim() === '' ? 0 : parseTL(s); return Number.isFinite(n) ? Math.round(n * 10) / 10 : NaN; };
  const toplam = aktif.reduce((a, u) => a + (sayi(deger(u.id)) || 0), 0);
  const giren = aktif.filter((u) => sayi(deger(u.id)) > 0).length;
  const degisen = Object.keys(taslak).filter((k) => k.startsWith(on));
  const yeniDegerler = () => new Map(degisen.map((k) => { const id = k.slice(on.length); return [id, sayi(deger(id)) || 0]; }));
  // Sabah/akşamda günün toplamı: diğer sağım + bu sağım
  const oncekiAd = v ? `dünkü ${VARDIYA_AD[v].toLocaleLowerCase('tr-TR')} sütüdür; günün toplamı (sabah + akşam) karnesine kendiliğinden yazılır` : toplama === 'iki_gunde' ? 'bir önceki toplamadaki sütüdür' : 'önceki günkü sütüdür';
  const gunToplam = v ? aktif.reduce((a, u) => a + (sh.get(u.id + '|' + t)?.[diger] ?? 0) + (sayi(deger(u.id)) || 0), 0) : toplam;
  const kaydet = async () => {
    const hatali = degisen.map((k) => k.slice(on.length)).filter((id) => { const v = deger(id); return v.trim() !== '' && !(sayi(v) >= 0 && sayi(v) < 100000); });
    if (hatali.length) return toast(`Kilo hatalı: ${hatali.map((id) => uyeler.find((u) => u.id === id)?.ad).join(', ')}`);
    // Sürüm 4.13: kayıtlı sütü boşaltmak kaydı siler; bir kez sorulur
    const silinecek = [...yeniDegerler()].filter(([id, kg]) => !(kg > 0) && (kayitli.get(id) ?? 0) > 0).map(([id]) => uyeler.find((u) => u.id === id)).filter((u): u is KoopUye => !!u);
    if (silinecek.length && !silOnay) return setSilOnay(silinecek);
    setSilOnay(null);
    // Agrovia'ya bağlı üyenin kaydı değişiyorsa önce gerekçe sorulur (geçmiş tutuluyorsa)
    const gg = gecmis ? gerekceGerekenler(yeniDegerler(), kayitli, uyeler) : [];
    if (gg.length) return setSor(gg);
    await yaz();
  };
  const yaz = async (gerekce?: string) => {
    setBekle(true);
    const h = v ? await sagimKaydet(t, v, yeniDegerler(), gerekce) : await sutKaydet(t, yeniDegerler(), gerekce);
    setBekle(false);
    if (h) return toast(h);
    setSor(null);
    setTaslak((x) => Object.fromEntries(Object.entries(x).filter(([k]) => !k.startsWith(on))));
    toast(v ? `${fmtD(tarih)} ${VARDIYA_AD[v].toLocaleLowerCase('tr-TR')} sütü kaydedildi: ${nf(toplam, 1)} L` : `${fmtD(tarih)} süt alımı kaydedildi: ${nf(toplam, 1)} L`);
    // Toplayıcı "Toplamaya başla" demeden rotadan süt girdiyse rota bugün başlamış sayılır
    if (rota && !yonetici && bugunMu && !rotaSefer) void seferYaz(koop.id, rota.id, true, demo, benim);
  };
  if (!uyeler.some((u) => u.aktif)) return <><div className="page-title"><h1>Süt alımı</h1></div>
    {yonetici ? <EmptyState icon={Users} title="Henüz üye yok" text="Süt alımı girmek için önce Üyeler bölümünden üyelerinizi ekleyin (tek tek veya Excel'den)." />
      : <EmptyState icon={Users} title="Size atanmış üye yok" text="Kooperatif yöneticiniz Çalışanlar bölümünden size üye atayınca sütünü toplayacağınız üyeler burada görünür." />}</>;
  return (
    <>
      <div className="page-title"><h1 style={{ flex: 1 }}>Süt alımı</h1></div>
      {toplamaEki && <p className="koop-toplama-satir muted">Süt toplama: <b>{TOPLAMA_AD[toplama]}</b>{yonetici && <> • <button className="linkbtn" onClick={() => setToplamaAc(true)}>Değiştir</button></>}</p>}
      {yonetici && kalite.ayar && <p className="koop-kalite-satir muted">Gelişmiş ayar – toplamada kalite: <b>{kalite.ayar.acik ? `Açık (sınır ${sinirYaz(kalite.ayar.sinir)} °C)` : 'Kapalı'}</b> • <button className="linkbtn" onClick={() => setKaliteAyarAc(true)} data-test="kalite-ayar-ac">{kalite.ayar.acik ? 'Değiştir' : 'Aç'}</button></p>}
      <div className="koop-sut-ust">
        <TarihAlani etiket="Tarih" deger={tarih} onChange={(d) => setTarih(enEski && d < enEski ? enEski : d)} min={enEski} />
        {v && <div className="field"><span className="lbl">Sağım</span><Segmented label="Sağım" value={vardiya} onChange={setVardiya} options={[{ v: 'sabah', l: 'Sabah' }, { v: 'aksam', l: 'Akşam' }]} /></div>}
        <div className="field"><label htmlFor="k_ara">Üye ara</label><div className="koop-ara"><Search aria-hidden /><input id="k_ara" className="inp" value={ara} onChange={(e) => setAra(e.target.value)} placeholder="Ad, üye no veya köy" /></div></div>
        {rotaListesi.length > 0 && <div className="field"><label htmlFor="k_rota">Rota</label>
          <select id="k_rota" className="inp" value={rota ? rota.id : rotaSec === '-' ? '-' : ''} onChange={(e) => setRotaSec(e.target.value)}>
            <option value="">Bütün üyeler</option>
            {rotaListesi.map((r) => { const c = yonetici ? calisanlar?.find((x) => x.id === r.calisanId) : undefined; return <option key={r.id} value={r.id}>{r.ad}{c ? ` – ${calisanAdi(c)}` : ''}</option>; })}
            <option value="-">Rotasız üyeler</option>
          </select></div>}
        {toplayicilar.length > 0 && !rota && <div className="field"><label htmlFor="k_top">Toplayıcı</label>
          <select id="k_top" className="inp" value={topSec} onChange={(e) => setTopSec(e.target.value)}>
            <option value="">Bütün üyeler</option>
            {toplayicilar.map((c) => <option key={c.id} value={c.id}>{calisanAdi(c)}</option>)}
            <option value="-">Atanmamış üyeler</option>
          </select></div>}
      </div>
      {rota && rotaIl && <div className="rota-sut-cubuk">
        <span className="rota-kart-ad"><b>{rota.ad}</b><small className="muted">{rotaIl.siradaki && rotaIl.ugranan < rotaIl.toplam ? <>Sıradaki durak: <b>{uyeMap.get(rotaIl.siradaki)?.ad}</b></> : rotaIl.toplam ? 'Bütün duraklar tamam' : 'Bu rotada durak yok'}</small></span>
        <Ilerleme {...rotaIl} />
        {bugunMu && rotaIl.siradaki && rotaIl.ugranan < rotaIl.toplam && <RotaYolDugmeleri siradaki={rotaIl.siradaki} kalan={kalanDuraklar(aktif.map((u) => u.id).filter((id) => !kayitli.has(id) && !yokSet.has(id)), rotaIl.siradaki)} yerler={rotaYerler} />}
        {bugunMu && !yonetici && <SeferDugmeleri r={rota} sefer={rotaSefer} ilerleme={rotaIl} />}
      </div>}
      <Anahtar etiket={`Yalnız sütü girilmeyenleri göster (${aktif.filter((u) => !kayitli.has(u.id) && !yokSet.has(u.id)).length})`} acik={eksikler} onChange={setEksikler} />
      <Card className="koop-cizelge">
        <table className="sut-gecmis koop-tablo">
          <thead><tr><th>{rota ? 'Sıra' : 'No'}</th><th>Üye</th><th className="gizle-dar">{v ? `Dün ${VARDIYA_AD[v].toLocaleLowerCase('tr-TR')}` : toplama === 'iki_gunde' ? 'Önceki toplama' : 'Önceki gün'}</th><th>{v ? `${VARDIYA_AD[v]} (L)` : 'Süt (L)'}</th></tr></thead>
          <tbody>{L.map((u) => (
            <tr key={u.id} className={(taslak[on + u.id] != null ? 'degisti' : '') + (rotaIl && rotaIl.siradaki === u.id ? ' rota-siradaki' : '')}>
              <td className="num">{rota ? <span className={'rota-sira' + (kayitli.has(u.id) ? ' alindi' : '')}>{aktif.indexOf(u) + 1}</span> : u.no}</td>
              <td><b>{u.ad}</b><small className="muted"> {rota ? `Üye ${u.no}${u.koy ? ' • ' + u.koy : ''}` : u.koy}</small>{rotaIl?.siradaki === u.id && rotaIl.ugranan < rotaIl.toplam && <span className="rota-sira-etiket">Sıradaki</span>}{yokSet.has(u.id)
                ? <button type="button" className="sut-yok-etiket" onClick={() => void yokIsaretle(u, false)} aria-label={`${u.ad}: "süt yok" işaretini kaldır`}>Süt yok ✕</button>
                : toplamaEki && rotaIl?.siradaki === u.id && !kayitli.has(u.id) && !deger(u.id).trim() && <button type="button" className="sut-yok-dug" onClick={() => void yokIsaretle(u, true)}>Süt yok</button>}{tanklar.has(u.id) && <TankRozeti t={tanklar.get(u.id)!} />}{yemGorev.has(u.id) && <button type="button" className="yem-rozet" onClick={() => setTeslimSec(yemGorev.get(u.id)!)} aria-label={`${u.ad}: götürülecek yem`}><Truck aria-hidden />{nf(yemGorev.get(u.id)!.miktar)} {yemGorev.get(u.id)!.birim} yem</button>}{ayriSut.has(gunAnahtar(u.id, t)) && <span className="koop-ayri" title="Üye, ilaç beklemesindeki ineklerin sütünü ayrı tuttuğunu bildirdi">Ayrı tutulan süt var – o sütü almayın</span>}<SagimNotu v={v} diger={diger} s={sh.get(u.id + '|' + t)} gunluk={gunluk.get(u.id)} karisik={karisik(u.id)} />{kalite.ayar?.acik && <KaliteRozeti k={kalite.harita.get(kaliteAnahtar(u.id, t, v ?? 'gun'))} sinir={kalite.ayar.sinir} ad={u.ad} onClick={() => setKaliteSec(u)} />}</td>
              <td className="num gizle-dar muted">{dunku.has(u.id) ? nf(dunku.get(u.id)!, 1) : '–'}</td>
              <td><div className="koop-kg-hucre">{duz.has(gunAnahtar(u.id, t)) && <GecmisDugmesi etiket={`${u.ad} kaydının geçmişi`} onClick={() => setGSec(u)} />}{kilit(u.id) && <Lock aria-hidden className="koop-kilit" />}<input className="inp num" inputMode="decimal" aria-label={`${u.ad} süt (L)`} value={deger(u.id)} 
                disabled={kilit(u.id)} title={karisik(u.id) ? (v ? 'Bu günün sütü günlük toplam olarak girilmiş.' : 'Bu günün sütü sabah ve akşam ayrı girilmiş.') : kilit(u.id) ? 'Kaydedildi. Düzeltmeyi kooperatif yöneticisi yapar.' : undefined}
                onKeyDown={(e) => { if (e.key === 'Enter') { const g = [...document.querySelectorAll<HTMLInputElement>('.koop-tablo input')]; g[g.indexOf(e.currentTarget) + 1]?.focus(); } }}
                onChange={(e) => setTaslak((x) => ({ ...x, [on + u.id]: e.target.value.replace(/[^\d,.]/g, '') }))} /></div>{dunku.has(u.id) && <small className="koop-dun muted">{toplama === 'iki_gunde' && !v ? 'Önceki' : 'Dün'}: {nf(dunku.get(u.id)!, 1)} L</small>}</td>
            </tr>))}</tbody>
        </table>
      </Card>
      <TeslimOnay g={teslimSec} kapat={() => setTeslimSec(null)} />
      <div className="koop-alt">
        <span><b className="num">{nf(toplam, 1)} L</b> <span className="muted">• {giren} / {aktif.length} üye</span>{v && <small className="muted koop-alt-gun">{VARDIYA_AD[v]} • gün toplamı {nf(gunToplam, 1)} L</small>}</span>
        <button className="btn primary" onClick={kaydet} disabled={!degisen.length || bekle}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : degisen.length ? `Kaydet (${degisen.length})` : 'Kaydedildi'}</button>
      </div>
      {yonetici ? <p className="muted koop-ipucu">İpucu: Kutunun altındaki "Dün" yazısı üyenin {oncekiAd}. Enter ile alttaki üyeye geçilir. Kutuyu boşaltıp kaydederseniz, onay sorulduktan sonra o günün kaydı silinir.{gecmis && <> Agrovia'ya bağlı üyenin kaydını değiştirirken gerekçe sorulur; değişiklik üyenin uygulamasında da görünür. Düzeltilmiş kaydın yanında ↺ simgesi çıkar.</>}</p>
        : <p className="muted koop-ipucu">İpucu: Kutunun altındaki "Dün" yazısı üyenin {oncekiAd}. Enter ile alttaki üyeye geçilir. Kaydettiğiniz miktar kilitlenir (🔒); yanlış girdiyseniz kooperatif yöneticinize haber verin, o düzeltir. Bugün ve önceki iki günün sütünü girebilirsiniz.</p>}
      {toplamaAc && <ToplamaFormu deger={toplama} kaydet={toplamaAyarla} kapat={() => setToplamaAc(false)} />}
      {kaliteAyarAc && kalite.ayar && <KaliteAyarFormu ayar={kalite.ayar} kaydet={kalite.ayarKaydet} kapat={() => setKaliteAyarAc(false)} />}
      {kaliteSec && kalite.ayar && <KaliteGirisFormu uye={kaliteSec} tarih={t} vardiya={v ?? 'gun'} k={kalite.harita.get(kaliteAnahtar(kaliteSec.id, t, v ?? 'gun'))} sinir={kalite.ayar.sinir}
        kaydet={async (k) => { const h = await kalite.yaz(k, onizleme ? calisanAdi(onizleme) : koop.calisanAd ?? 'Yönetici'); if (!h) toast(`${kaliteSec.ad}: kalite kaydedildi`); return h; }} kapat={() => setKaliteSec(null)} />}
      <BottomSheet open={!!gSec} title={gSec ? `${gSec.ad} – ${fmtD(tarih)}` : ''} onClose={() => setGSec(null)}>
        {gSec && <GecmisListesi kooperatif gecmis={duz.get(gunAnahtar(gSec.id, t)) ?? []} itirazlar={(itirazlar ?? []).filter((i) => i.uyeId === gSec.id && i.tarih === t)} />}
      </BottomSheet>
      <BottomSheet open={!!silOnay} title="Kayıt silinsin mi?" onClose={() => setSilOnay(null)}>
        {silOnay && <div className="form">
          <p style={{ margin: 0 }}>Şu üyelerin kutusunu boşalttınız: <b>{silOnay.map((u) => u.ad).join(', ')}</b>. Kaydederseniz bu {v ? 'sağımın' : 'günün'} sütü <b>silinir</b>.</p>
          <button className="btn danger block" onClick={() => void kaydet()} disabled={bekle}><Check aria-hidden />Evet, sil ve kaydet</button>
          <button className="btn ghost block" onClick={() => setSilOnay(null)}>Vazgeç</button>
        </div>}
      </BottomSheet>
      <BottomSheet open={!!sor} title="Düzeltme gerekçesi" onClose={() => setSor(null)}>
        {sor && <GerekceSor satirlar={sor} bekle={bekle} kaydet={(g) => void yaz(g)} />}
      </BottomSheet>
    </>
  );
}

const kgYaz = sutYaz;
/** Sürüm 4.02: satırda diğer sağım ("Sabah: 80 kg") veya karışık günün açıklaması */
function SagimNotu({ v, diger, s, gunluk, karisik }: { v: Vardiya | null; diger: Vardiya; s?: Partial<Record<Vardiya, number>>; gunluk?: number; karisik: boolean }) {
  if (v && karisik && gunluk != null) return <small className="sagim-not muted">Günlük toplam girilmiş: {kgYaz(gunluk)}</small>;
  if (v && s?.[diger] != null) return <small className="sagim-not muted">{VARDIYA_AD[diger]}: {kgYaz(s[diger]!)}</small>;
  if (!v && karisik && s) return <small className="sagim-not muted">Sabah {s.sabah != null ? kgYaz(s.sabah) : '–'} + akşam {s.aksam != null ? kgYaz(s.aksam) : '–'}</small>;
  return null;
}
function GerekceSor({ satirlar, bekle, kaydet }: { satirlar: { uye: KoopUye; eski: number; yeni: number }[]; bekle: boolean; kaydet: (gerekce: string) => void }) {
  const [sec, setSec] = useState<string>('');
  const [diger, setDiger] = useState('');
  const g = sec === 'Diğer' ? diger.trim() : sec;
  return (
    <div className="form">
      <p style={{ margin: 0 }}>Bu üyeler Agrovia kullanıyor. Kayıtlarını değiştirdiğinizde değişiklik ve gerekçesi <b>üyenin uygulamasında da görünür</b>.</p>
      <ul className="koop-gerekce-liste">{satirlar.map((x) => <li key={x.uye.id}><b>{x.uye.ad}</b><span className="num">{kgYaz(x.eski)} → {x.yeni > 0 ? kgYaz(x.yeni) : 'silinecek'}</span></li>)}</ul>
      <SecimListesi etiket="Gerekçe" deger={sec} onChange={setSec} secenekler={[...GEREKCELER, 'Diğer'].map((v) => ({ v, l: v }))} />
      {sec === 'Diğer' && <MetinAlani etiket="Gerekçeyi yazın" deger={diger} onChange={setDiger} otomatikOdak />}
      <button className="btn block primary" disabled={bekle || g.length < 3} onClick={() => kaydet(g.slice(0, 200))}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : 'Gerekçeyle kaydet'}</button>
    </div>
  );
}

/** Özet sayfasında açık itirazlar: "Kayıt doğru" veya "Kaydı düzelt" (Süt alımı'nda o gün ve üye açılır) */
function ItirazKarti() {
  const { uyeler, sut, itirazlar, itirazCevapla, yonetici } = useKoop();
  const { toast } = useApp();
  const nav = useNavigate();
  const [cevapla, setCevapla] = useState<KoopItiraz | null>(null);
  const [not, setNot] = useState('');
  const [bekle, setBekle] = useState(false);
  const acik = (itirazlar ?? []).filter((i) => i.durum === 'acik');
  if (!acik.length) return null;
  const kg = (i: KoopItiraz) => sut.find((s) => s.uyeId === i.uyeId && s.tarih === i.tarih)?.kg;
  return (
    <Card title={`Açık itirazlar (${acik.length})`} icon={MessageSquareWarning} className="koop-itiraz-kart">
      <ul className="koop-itirazlar">{acik.map((i) => { const u = uyeler.find((x) => x.id === i.uyeId); const k = kg(i); return (
        <li key={i.id}>
          <div><b>{u?.ad ?? 'Üye'}</b> <span className="muted">• {fmtD(new Date(i.tarih + 'T00:00:00'))} • {k == null ? 'kayıt silinmiş' : nf(k, 1) + ' L'}</span>
            <div className="koop-itiraz-sebep">{ITIRAZ_SEBEP[i.sebep]}{i.aciklama ? ': ' + i.aciklama : ''}</div></div>
          {yonetici && <div className="koop-itiraz-dugmeler">
            <button className="btn sm" onClick={() => { setNot(''); setCevapla(i); }}><Check aria-hidden />Kayıt doğru</button>
            <button className="btn sm primary" onClick={() => nav(`/kooperatif/sut?tarih=${i.tarih}&uye=${i.uyeId}${/^akşam sütü/i.test(i.aciklama ?? '') ? '&vardiya=aksam' : /^sabah sütü/i.test(i.aciklama ?? '') ? '&vardiya=sabah' : ''}`)}><Pencil aria-hidden />Kaydı düzelt</button>
          </div>}
        </li>); })}</ul>
      <p className="muted koop-ipucu" style={{ margin: 0 }}>{yonetici ? `"Kaydı düzelt" Süt alımı'nda o günü açar; düzeltip kaydedince itiraz kendiliğinden kapanır ve üyeye görünür.` : 'İtirazları kooperatif yöneticisi cevaplar; kayıt düzeltilirse itiraz kendiliğinden kapanır.'}</p>
      <BottomSheet open={!!cevapla} title="Kayıt doğru" onClose={() => setCevapla(null)}>
        {cevapla && <div className="form">
          <p style={{ margin: 0 }}><b>{uyeler.find((x) => x.id === cevapla.uyeId)?.ad}</b> – {fmtD(new Date(cevapla.tarih + 'T00:00:00'))}. Kaydı değiştirmeden itirazı kapatıyorsunuz; cevabınız üyenin uygulamasında görünür.</p>
          <MetinAlani etiket="Üyeye not (isteğe bağlı)" deger={not} onChange={setNot} yerTutucu="ör. Tartı fişi kontrol edildi, kayıt doğru." />
          <button className="btn block primary" disabled={bekle} onClick={async () => {
            setBekle(true); const h = await itirazCevapla(cevapla.id, not.trim()); setBekle(false);
            if (h) return toast(h); setCevapla(null); toast('İtiraz cevaplandı: kayıt doğru');
          }}><Check aria-hidden />{bekle ? 'Gönderiliyor…' : 'Cevabı gönder'}</button>
        </div>}
      </BottomSheet>
    </Card>
  );
}

const tl = (n: number) => '₺' + nf(n, 2);
/** Aylık hesap (Sürüm 3.77): seçilen ayın üye başı süt toplamı, kg fiyatı ve tutarı; Excel'e indirilir, yazdırılır */
function KoopHesap() {
  const { yonetici } = useKoop();
  // Süt toplayıcı fiyat ve tutarları göremez (Sürüm 3.91, Bölüm 43.5.10)
  return yonetici ? <KoopHesapIcerik /> : <Navigate to="/kooperatif" replace />;
}
function KoopHesapIcerik() {
  const { koop, uyeler, sut, demo, fiyat, fiyatYerel, fiyatKaydet, sutYukle, gecmis, devir } = useKoop();
  const { toast } = useApp();
  const T = today();
  const aylar = useMemo(() => Array.from({ length: 12 }, (_, i) => new Date(T.getFullYear(), T.getMonth() - i, 1)), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [sp] = useSearchParams();
  const [ay, setAy] = useState(() => { const q = sp.get('ay'); return q && aylar.some((a) => ayAnahtar(a) === q) ? q : ayAnahtar(T.getDate() <= 5 ? aylar[1] : aylar[0]); });
  const ayT = aylar.find((a) => ayAnahtar(a) === ay) ?? aylar[0];
  const [yukleniyor, setYukleniyor] = useState(false);
  useEffect(() => { setYukleniyor(true); void sutYukle(isoD(ayT)).finally(() => setYukleniyor(false)); }, [ay]); // eslint-disable-line react-hooks/exhaustive-deps
  const [fGirdi, setFGirdi] = useState('');
  useEffect(() => { setFGirdi(fiyat[ay] ? String(fiyat[ay]).replace('.', ',') : ''); }, [ay, fiyat]);
  const h = useMemo(() => aylikHesap(uyeler, sut, ayT, fiyat[ay], devir), [uyeler, sut, ay, fiyat, devir]); // eslint-disable-line react-hooks/exhaustive-deps
  const fSayi = parseTL(fGirdi);
  const fDegisti = (fGirdi.trim() ? fSayi : null) !== (fiyat[ay] ?? null);
  // Sürüm 4.33 (R-03): kayıtlı fiyat değiştirilir veya silinirse önce etkisi gösterilir, onaylanınca kaydedilir
  const [onay, setOnay] = useState<{ yeni: number | null; e: ReturnType<typeof fiyatEtkisi> } | null>(null);
  useEffect(() => setOnay(null), [ay, fGirdi]);
  const kaydet = async (onayli = false) => {
    if (fGirdi.trim() && !(fSayi > 0 && fSayi < 10000)) return toast('Fiyatı doğru yazın (ör. 18,50).');
    const yeni = fGirdi.trim() ? Math.round(fSayi * 1000) / 1000 : null;
    if (!onayli && fiyat[ay] != null) {
      const e = fiyatEtkisi(uyeler, sut, ayT, fiyat[ay], yeni, devir);
      if (e.uyeSay > 0) { setOnay({ yeni, e }); return; }
    }
    setOnay(null);
    const e = await fiyatKaydet(ay, yeni);
    toast(e ?? (yeni != null ? `${ayAd(ayT)} süt fiyatı kaydedildi: ₺${nf(yeni, 2)} / L` : 'Fiyat silindi'));
  };
  const excel = () => {
    const dz = aydaDuzeltme(gecmis ?? [], ay);
    const dv = h.devirKg > 0;
    const satir = h.satirlar.map((x) => [x.uye.no, x.uye.ad, x.uye.koy ?? '', x.gun, ...(dv ? [x.devirKg || null] : []), x.kg, x.ort, fiyat[ay] ?? null, x.tutar, ...(gecmis ? [dz.get(x.uye.id) ?? 0] : [])]);
    satir.push(['', 'TOPLAM', '', h.gun, ...(dv ? [h.devirKg] : []), h.kg, null, fiyat[ay] ?? null, h.tutar, ...(gecmis ? [[...dz.values()].reduce((a, b) => a + b, 0)] : [])]);
    xlsxIndir(`kooperatif-sut-hesabi-${ay}`, 'Aylık hesap', ['Üye no', 'Ad soyad', 'Köy', 'Gün', ...(dv ? ['Açılıştan devreden (L)'] : []), 'Toplam (L)', 'Ortalama (L/gün)', 'Fiyat (₺/L)', 'Tutar (₺)', ...(gecmis ? ['Düzeltilen gün'] : [])], satir);
  };
  return (
    <>
      <FinansSekme />
      <div className="page-title koop-yazdirma"><h1 style={{ flex: 1 }}>Aylık hesap</h1>
        <button className="btn sm" onClick={excel} disabled={!h.satirlar.length}><Download aria-hidden />Excel'e indir</button>
        <button className="btn sm" onClick={() => window.print()} disabled={!h.satirlar.length}><Printer aria-hidden />Yazdır</button></div>
      <h2 className="koop-baski-baslik">{koop.ad} – {ayAd(ayT)} süt hesabı</h2>
      <div className="koop-sut-ust koop-yazdirma">
        <div className="field"><label htmlFor="k_ay">Ay</label>
          <select id="k_ay" className="inp" value={ay} onChange={(e) => setAy(e.target.value)}>
            {aylar.map((a) => <option key={ayAnahtar(a)} value={ayAnahtar(a)}>{ayAd(a)}</option>)}</select></div>
        <div className="field"><label htmlFor="k_fiyat">Süt fiyatı (₺ / L)</label>
          <div className="koop-fiyat"><input id="k_fiyat" className="inp num" inputMode="decimal" value={fGirdi} placeholder="ör. 18,50"
            onChange={(e) => setFGirdi(e.target.value.replace(/[^\d,.]/g, ''))} onKeyDown={(e) => { if (e.key === 'Enter' && fDegisti) void kaydet(); }} />
            <button className="btn primary" disabled={!fDegisti} onClick={() => void kaydet()}><Check aria-hidden />Kaydet</button></div></div>
      </div>
      {onay && <div className="koop-onay koop-yazdirma" role="alertdialog" aria-label="Fiyat değişikliği onayı">
        <b>{onay.yeni == null ? `${ayAd(ayT)} fiyatı silinsin mi?` : `${ayAd(ayT)} fiyatı ₺${nf(fiyat[ay], 2)} → ₺${nf(onay.yeni, 2)} olsun mu?`}</b>
        <p>Bu ay süt veren <b>{onay.e.uyeSay} üyenin</b> hesabı değişir. Ödenecek toplam: <b>{tl(onay.e.eskiToplam ?? 0)}</b> → <b>{onay.e.yeniToplam == null ? 'hesaplanmaz' : tl(onay.e.yeniToplam)}</b>
          {' '}(<span className={onay.e.fark < 0 ? 'eksi' : 'arti'}>{onay.e.fark > 0 ? '+' : ''}{tl(onay.e.fark)}</span>).</p>
        {onay.e.enBuyuk.length > 0 && <ul>{onay.e.enBuyuk.map((x) => <li key={x.uye.id}>{x.uye.no} {x.uye.ad}: {tl(x.eski ?? 0)} → {x.yeni == null ? '–' : tl(x.yeni)}</li>)}</ul>}
        <small className="muted">Üyelerin cari hesabındaki süt bedeli ve ödeme listesi de buna göre değişir.</small>
        <div className="koop-onay-dugme"><button className="btn" onClick={() => setOnay(null)}>Vazgeç</button>
          <button className="btn primary" onClick={() => void kaydet(true)}><Check aria-hidden />Evet, {onay.yeni == null ? 'sil' : 'değiştir'}</button></div>
      </div>}
      {fiyatYerel && !demo && <Note ton="warn" icon={ShieldAlert}>Fiyat şimdilik yalnız bu cihazda saklanıyor. Hesaba kaydedilmesi için Supabase'te 20261231000002_kooperatif_2.sql dosyasının çalıştırılması gerekir.</Note>}
      <div className="yonetim-kutular">
        <div className="stat"><span className="lbl"><Milk aria-hidden />Toplanan süt</span><span className="val num">{nf(h.kg, 1)} <small>L</small></span><span className="muted">{h.gun} gün • {h.uyeSay} üye</span></div>
        <div className="stat"><span className="lbl"><Calculator aria-hidden />Ödenecek toplam</span><span className="val num">{h.tutar == null ? '–' : tl(h.tutar)}</span><span className="muted">{fiyat[ay] ? `₺${nf(fiyat[ay], 2)} / L` : 'Fiyatı yazın, tutarlar hesaplansın'}</span></div>
      </div>
      {yukleniyor && !h.kg ? <p className="muted">Yükleniyor…</p> : !h.satirlar.length ? <EmptyState icon={Calculator} title="Bu ay kayıt yok" text="Seçilen ayda süt alımı girilmemiş." /> :
      <Card className="koop-cizelge">
        <table className="sut-gecmis koop-tablo koop-hesap">
          <thead><tr><th>No</th><th>Üye</th><th className="gizle-dar">Gün</th><th>Toplam (L)</th><th className="gizle-dar">Ort. (L/gün)</th><th>Tutar</th></tr></thead>
          <tbody>{h.satirlar.map((x) => (
            <tr key={x.uye.id} className={x.kg ? '' : 'bos'}>
              <td className="num">{x.uye.no}</td><td><b>{x.uye.ad}</b><small className="muted"> {x.uye.koy}</small></td>
              <td className="num gizle-dar">{x.gun || '–'}</td><td className="num">{x.kg ? nf(x.kg, 1) : '–'}{x.devirKg > 0 && <sup className="koop-devir-isaret" title={`${nf(x.devirKg, 1)} L açılıştan devreden`}>*</sup>}</td>
              <td className="num gizle-dar">{x.ort ? nf(x.ort, 1) : '–'}</td><td className="num"><b>{x.tutar == null ? '–' : tl(x.tutar)}</b></td>
            </tr>))}</tbody>
          <tfoot><tr><td></td><td><b>Toplam</b></td><td className="num gizle-dar">{h.gun}</td><td className="num"><b>{nf(h.kg, 1)}</b></td><td className="gizle-dar"></td><td className="num"><b>{h.tutar == null ? '–' : tl(h.tutar)}</b></td></tr></tfoot>
        </table>
      </Card>}
      {h.devirKg > 0 && <p className="muted koop-ipucu">* Toplama, Excel açılışında girilen ayın önceki günlerinin sütü dahildir ({nf(h.devirKg, 1)} L). Gün ve ortalama yalnız uygulamaya günlük girilen sütten hesaplanır.</p>}
      <p className="muted koop-ipucu koop-yazdirma">Liste o ay sütü olan bütün üyeleri ve sütü olmayan aktif üyeleri gösterir. Kesinti, yem veya avans düşülmemiştir; düşülmüş hali için Finans › Ödeme listesi'ne bakın.</p>
    </>
  );
}

function KoopUyeler() {
  const { uyeler, sut, uyeKaydet, demo, gecmis, itirazlar, yonetici, calisanlar, calisanEki, tanklar, paraEki, devir } = useKoop();
  const nav = useNavigate();
  const T = today();
  const [ara, setAra] = useState('');
  const [sec, setSec] = useState<KoopUye | null>(null);
  const [form, setForm] = useState<KoopUye | 'yeni' | null>(null);
  const [toplu, setToplu] = useState(false);
  const [acilis, setAcilis] = useState(false);
  const [pasif, setPasif] = useState(false);
  const { toast } = useApp();
  const ay = useMemo(() => { const m = uyeToplam(sut, isoD(new Date(T.getFullYear(), T.getMonth(), 1)), isoD(T)); for (const d of devir) if (d.ay.startsWith(ayAnahtar(T))) m.set(d.uyeId, (m.get(d.uyeId) ?? 0) + d.kg); return m; }, [sut, devir]); // eslint-disable-line react-hooks/exhaustive-deps
  const L = uyeler.filter((u) => (pasif || u.aktif) && (!ara.trim() || (u.ad + ' ' + u.no + ' ' + (u.koy ?? '')).toLocaleLowerCase('tr-TR').includes(ara.trim().toLocaleLowerCase('tr-TR'))));
  const aktif = uyeler.filter((u) => u.aktif), bagli = aktif.filter((u) => u.bagli).length, pasifSay = uyeler.length - aktif.length;
  // Sürüm 3.91: yönetici üyenin toplayıcısını görür ve seçer
  const toplayiciAd = (u: KoopUye) => { const c = yonetici && u.toplayiciId ? calisanlar?.find((x) => x.id === u.toplayiciId) : undefined; return c ? '🚚 ' + calisanAdi(c) : undefined; };
  const secenek = yonetici && calisanEki && calisanlar ? calisanlar.filter((c) => c.aktif) : undefined;
  return (
    <>
      <div className="page-title"><h1 style={{ flex: 1 }}>{yonetici ? 'Üyeler' : 'Üyelerim'}</h1>
        {yonetici && <button className="btn sm" onClick={() => setAcilis(true)}><FileSpreadsheet aria-hidden />Excel ile yükle</button>}
        {yonetici && <button className="btn sm primary" onClick={() => setForm('yeni')}><UserPlus aria-hidden />Üye ekle</button>}</div>
      {!uyeler.length ? (yonetici ? <EmptyState icon={Users} title="Henüz üye yok" text="Üyelerinizi tek tek ekleyin ya da Excel ile yükle'ye dokunup şablonu indirin: üyeleri, devreden hesaplarını ve bu ayın sütünü doldurup bir kerede yükleyin." />
        : <EmptyState icon={Users} title="Size atanmış üye yok" text="Kooperatif yöneticiniz Çalışanlar bölümünden size üye atayınca burada görünür." />) : <>
        <Note icon={Link2}><b>{aktif.length} üye{bagli ? `, ${bagli} tanesi Agrovia'da bağlı` : ''}.</b> Her üyenin bir davet kodu var (üyeye dokununca görünür). Üye, kendi Agrovia'sında <b>Ayarlar → Kooperatifim</b>'e bu kodu yazınca bağlanır; girdiğiniz süt onun uygulamasında da görünür.{!yonetici && ' Kodu üyeye siz de verebilirsiniz.'}</Note>
        <div className="koop-ara koop-ara-tam"><Search aria-hidden /><input className="inp" aria-label="Üye ara" value={ara} onChange={(e) => setAra(e.target.value)} placeholder="Ad, üye no veya köy" /></div>
        {pasifSay > 0 && <Anahtar etiket={`Ayrılan üyeleri de göster (${pasifSay})`} acik={pasif} onChange={setPasif} />}
        <div className="menu koop-uyeler">{L.map((u) => (
          <button key={u.id} onClick={() => setSec(u)} className={u.aktif ? '' : 'pasif'}>
            <span className="koop-no">{u.no}</span>
            <span><span className="mt">{u.ad}</span><br /><span className="ms2">{[u.koy, u.telefon, toplayiciAd(u)].filter(Boolean).join(' • ') || '—'}</span></span>
            <span className="koop-sag"><b className="num">{nf(ay.get(u.id) ?? 0, 1)} L</b>{!u.aktif ? <Badge ton="warn">Ayrıldı</Badge> : u.bagli ? <Badge ton="ok" icon={Link2}>Bağlı</Badge> : null}</span>
          </button>))}</div>
        <p className="muted koop-ipucu">Kilo: {ayAd(T)} toplamı.</p>
      </>}
      <BottomSheet open={!!sec} title={sec?.ad ?? ''} onClose={() => setSec(null)}>
        {sec && <UyeDetay u={uyeler.find((x) => x.id === sec.id) ?? sec} sut={sut} devir={devir.find((d) => d.uyeId === sec.id && d.ay.startsWith(ayAnahtar(T)))} gecmis={gecmis} itirazlar={itirazlar} toplayici={toplayiciAd(uyeler.find((x) => x.id === sec.id) ?? sec)}
          tank={tanklar.get(sec.id)} cari={yonetici && paraEki ? () => nav(`/kooperatif/finans?uye=${sec.id}`) : undefined}
          duzenle={yonetici ? () => { setForm(uyeler.find((x) => x.id === sec.id) ?? sec); setSec(null); } : undefined} />}
      </BottomSheet>
      <BottomSheet open={!!form} title={form === 'yeni' ? 'Üye ekle' : 'Üyeyi düzenle'} onClose={() => setForm(null)}>
        {form && <UyeFormu key={form === 'yeni' ? 'yeni' : form.id} u={form === 'yeni' ? null : form} sonNo={Math.max(100, ...uyeler.map((u) => Number(u.no) || 0))} toplayicilar={secenek}
          kaydet={async (g) => { const h = await uyeKaydet(g); if (h) return h; setForm(null); toast(g.id ? `${g.ad} güncellendi` : `${g.ad} eklendi`); return null; }} />}
      </BottomSheet>
      <BottomSheet open={acilis} title="Excel ile yükle" onClose={() => setAcilis(false)}>
        {acilis && <KoopAcilis kapat={(m) => { setAcilis(false); if (m) toast(m); }} yapistir={() => { setAcilis(false); setToplu(true); }} />}
      </BottomSheet>
      <BottomSheet open={toplu} title="Listeyi yapıştırarak ekle" onClose={() => setToplu(false)}>
        {toplu && <TopluEkle kapat={(m) => { setToplu(false); if (m) toast(m); }} demo={demo} />}
      </BottomSheet>
    </>
  );
}

function UyeDetay({ u, sut, gecmis, itirazlar, duzenle, toplayici, tank, cari, devir }: { u: KoopUye; sut: KoopSut[]; gecmis: KoopGecmis[] | null; itirazlar: KoopItiraz[] | null; duzenle?: () => void; toplayici?: string;
  tank?: UyeTank; cari?: () => void; devir?: KoopDevir }) {
  const T = today();
  const duz = useMemo(() => duzeltilenler((gecmis ?? []).filter((g) => g.uyeId === u.id)), [gecmis, u.id]);
  const [acik, setAcik] = useState<string | null>(null);
  const m = useMemo(() => new Map(sut.filter((s) => s.uyeId === u.id).map((s) => [s.tarih, s.kg])), [sut, u.id]);
  const son30 = Array.from({ length: 30 }, (_, i) => isoD(addDays(T, i - 29)));
  const ayBas = new Date(T.getFullYear(), T.getMonth(), 1), gAy = new Date(T.getFullYear(), T.getMonth() - 1, 1);
  const topla = (a: Date, b: Date) => { let t = 0, g = 0; for (let d = a; d <= b; d = addDays(d, 1)) { const k = m.get(isoD(d)); if (k) { t += k; g++; } } return { t, g }; };
  const bu = topla(ayBas, T), gecen = topla(gAy, addDays(ayBas, -1));
  const gun = Array.from({ length: 14 }, (_, i) => isoD(addDays(T, -i)));
  const { koop, davetYenile, yonetici } = useKoop();
  const { toast } = useApp();
  // Sürüm 4.33: kod 30 gün geçerlidir; süresi dolunca veya istenince yönetici yeniler
  const dd = davetDurumu(u.davetBitis);
  const [yeniliyor, setYeniliyor] = useState(false);
  const yenile = async () => { setYeniliyor(true); const h = await davetYenile(u.id); setYeniliyor(false); toast(h ?? `${u.ad} için yeni davet kodu oluşturuldu (${DAVET_GUN} gün geçerli).`); };
  // Sürüm 4.02 (simülasyon): davet kodu üyeye WhatsApp ile gönderilebilir
  const davetMetni = `Merhaba ${u.ad}, ${koop.ad} sütünüzü Agrovia'ya giriyor. Kendi telefonunuzdan görmek için ${window.location.origin} adresinde hesabınızla girip Ayarlar → Kooperatifim'e bu davet kodunu yazın: ${u.davetKodu}${dd.kalanGun != null ? ` (kod ${dd.kalanGun} gün geçerlidir)` : ''}`;
  return (
    <div className="form">
      <div className="koop-detay-ust"><Badge ton="earth">Üye {u.no}</Badge>{u.koy && <Badge>{u.koy}</Badge>}{u.telefon && <Badge>{u.telefon}</Badge>}{toplayici && <Badge>{toplayici}</Badge>}
        {!u.aktif ? <Badge ton="warn">Ayrıldı</Badge> : u.bagli ? <Badge ton="ok" icon={Link2}>Agrovia'da bağlı</Badge> : null}{tank && <TankRozeti t={tank} />}</div>
      {!u.bagli && !!u.davetKodu && (dd.doldu ? <Note ton="warn" icon={KeyRound}>Davet kodunun ({u.davetKodu}) süresi doldu; bu kodla bağlanılamaz. Yeni kod oluşturup üyeye verin.<br />
        <button className="linkbtn" disabled={yeniliyor} onClick={yenile}><RefreshCw aria-hidden />{yeniliyor ? 'Oluşturuluyor…' : 'Yeni kod oluştur'}</button></Note> :
      <Note icon={KeyRound}>Davet kodu: <b className="num koop-kod">{u.davetKodu}</b>{dd.kalanGun != null && <small className="muted"> • {dd.kalanGun} gün geçerli</small>}<br />Kodu üyeye verin: kendi Agrovia'sında Ayarlar → Kooperatifim'e yazınca bağlanır ve girdiğiniz süt onun uygulamasında görünür.<br />
        {telefonWa(u.telefon) ? <a className="linkbtn" href={`https://wa.me/${telefonWa(u.telefon)}?text=${encodeURIComponent(davetMetni)}`} target="_blank" rel="noreferrer"><MessageCircle aria-hidden />Kodu WhatsApp ile gönder</a>
          : <small className="muted">{u.telefon ? 'Telefon numarası hatalı; WhatsApp ile göndermek için üyeyi düzenleyip numarayı düzeltin.' : 'WhatsApp ile göndermek için üyeye telefon numarası ekleyin.'}</small>}
        {yonetici && <> <button className="linkbtn" disabled={yeniliyor} onClick={yenile}><RefreshCw aria-hidden />{yeniliyor ? 'Oluşturuluyor…' : 'Kodu yenile'}</button></>}</Note>)}
      <div className="ozet num koop-uye-ozet">
        <div><span>{ayAd(T)}</span><b>{nf(bu.t + (devir?.kg ?? 0), 1)} L</b><small className="muted">{bu.g} gün{bu.g ? ` • ort. ${nf(bu.t / bu.g, 1)} L` : ''}{devir ? ` • ${nf(devir.kg, 1)} L açılıştan` : ''}</small></div>
        <div><span>{ayAd(gAy)}</span><b>{nf(gecen.t, 1)} L</b><small className="muted">{gecen.g} gün{gecen.g ? ` • ort. ${nf(gecen.t / gecen.g, 1)} L` : ''}</small></div>
      </div>
      {devir && <DevirSatiri d={devir} />}
      {m.size > 0 && <XYChart etiket={`${u.ad} – son 30 gün süt`} xEtiketleri={son30.map((d) => fmtDs(new Date(d)))} yBicim={(v) => nf(v)} sifirdan yukseklik={150}
        seriler={[{ ad: 'Süt', renk: '--s-total', veri: son30.map((d) => m.get(d) ?? 0), tip: 'sutun' }]}
        ipucu={(i) => <><b>{fmtD(new Date(son30[i]))}</b><br />{m.has(son30[i]) ? nf(m.get(son30[i])!, 1) + ' L' : 'Kayıt yok'}</>} />}
      {m.size === 0 ? <p className="muted" style={{ margin: 0 }}>Bu üyenin henüz süt kaydı yok.</p> :
      <table className="sut-gecmis num"><thead><tr><th>Son 14 gün</th><th>Süt (L)</th></tr></thead>
        <tbody>{gun.map((g) => { const d = duz.get(gunAnahtar(u.id, g)); return [
          <tr key={g}><td>{fmtD(new Date(g))}</td><td className={m.has(g) ? '' : 'eksik'}><span className="koop-kg-hucre">{d && <GecmisDugmesi etiket={`${fmtD(new Date(g))} kaydının geçmişi`} onClick={() => setAcik(acik === g ? null : g)} />}{m.has(g) ? nf(m.get(g)!, 1) : '–'}</span></td></tr>,
          acik === g && d ? <tr key={g + 'g'} className="koop-gecmis-satir"><td colSpan={2}><GecmisListesi kooperatif gecmis={d} itirazlar={(itirazlar ?? []).filter((i) => i.uyeId === u.id && i.tarih === g)} /></td></tr> : null]; })}</tbody></table>}
      {cari && <button className="btn block" onClick={cari}><Landmark aria-hidden />Cari hesabı ve ekstresi</button>}
      {duzenle && <button className="btn block" onClick={duzenle}><Pencil aria-hidden />Bilgilerini düzenle</button>}
    </div>
  );
}

/** Sürüm 4.11: Excel açılışında girilen ayın önceki günlerinin sütü; yönetici düzeltebilir */
function DevirSatiri({ d }: { d: KoopDevir }) {
  const { yonetici, devirDegistir } = useKoop();
  const { toast } = useApp();
  const [ac, setAc] = useState(false);
  const [kg, setKg] = useState(String(d.kg).replace('.', ','));
  const [bekle, setBekle] = useState(false);
  const aralik = `1–${new Date(d.bitis + 'T00:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}`;
  const kaydet = async () => {
    const n = kg.trim() === '' ? 0 : parseTL(kg);
    if (!(n >= 0 && n < 100000)) return toast('Kiloyu doğru yazın (silmek için 0).');
    setBekle(true); const e = await devirDegistir(d.uyeId, d.ay, Math.round(n * 10) / 10); setBekle(false);
    if (e) return toast(e);
    setAc(false); toast(n > 0 ? 'Açılış sütü düzeltildi' : 'Açılış sütü silindi');
  };
  return (
    <Note icon={FileSpreadsheet}><b>{aralik}: {nf(d.kg, 1)} L</b> (Excel açılışında toplam olarak girildi; günlük grafikte görünmez, aylık hesaba eklenir.)
      {yonetici && !ac && <><br /><button className="linkbtn" onClick={() => setAc(true)}><Pencil aria-hidden />Düzelt</button></>}
      {ac && <div className="koop-fiyat" style={{ marginTop: 8 }}><input className="inp num" aria-label="Açılış sütü (L)" inputMode="decimal" value={kg} onChange={(e) => setKg(e.target.value.replace(/[^\d,.]/g, ''))} />
        <button className="btn primary" disabled={bekle} onClick={kaydet}><Check aria-hidden />Kaydet</button></div>}
    </Note>
  );
}

function UyeFormu({ u, sonNo, kaydet, toplayicilar }: { u: KoopUye | null; sonNo: number; kaydet: (g: UyeGirdi) => Promise<string | null>; toplayicilar?: KoopCalisan[] }) {
  const [no, setNo] = useState(u?.no ?? String(sonNo + 1));
  const [top, setTop] = useState(u?.toplayiciId ?? '');
  const [ad, setAd] = useState(u?.ad ?? '');
  const [tel, setTel] = useState(u?.telefon ?? '');
  const [koy, setKoy] = useState(u?.koy ?? '');
  const [aktif, setAktif] = useState(u?.aktif ?? true);
  const [hata, setHata] = useState<{ no?: string; ad?: string; tel?: string; genel?: string }>({});
  const [bekle, setBekle] = useState(false);
  return (
    <form className="form" noValidate onSubmit={async (e) => {
      e.preventDefault();
      const t = telefonKontrol(tel);
      const h = { no: !no.trim() ? 'Üye no yazın.' : no.trim().length > 20 ? 'En çok 20 karakter.' : undefined, ad: ad.trim().length < 2 ? 'Ad soyad yazın.' : undefined, tel: t.ok ? undefined : t.hata };
      if (h.no || h.ad || h.tel) return setHata(h);
      setBekle(true); const r = await kaydet({ id: u?.id, no, ad, telefon: t.ok ? t.deger : tel, koy, aktif, toplayiciId: toplayicilar ? (top || null) : undefined }); setBekle(false);
      if (r) setHata(/üye no/i.test(r) ? { no: r } : { genel: r });
    }}>
      <MetinAlani etiket="Üye no" deger={no} onChange={(v) => { setNo(v); setHata({}); }} hata={hata.no} />
      <MetinAlani etiket="Ad soyad" deger={ad} onChange={(v) => { setAd(v); setHata({}); }} hata={hata.ad} otomatikOdak={!u} />
      <MetinAlani etiket="Telefon (isteğe bağlı)" deger={tel} onChange={(v) => { setTel(v); setHata({}); }} hata={hata.tel} yerTutucu="0532 111 22 33" tur="tel" />
      <MetinAlani etiket="Köy / mahalle (isteğe bağlı)" deger={koy} onChange={setKoy} />
      {toplayicilar && <div className="field"><label htmlFor="k_uye_top">Sütünü toplayan</label>
        <select id="k_uye_top" className="inp" value={top} onChange={(e) => setTop(e.target.value)}>
          <option value="">Atanmamış (yalnız yöneticiler girer)</option>
          {toplayicilar.map((c) => <option key={c.id} value={c.id}>{calisanAdi(c)} – {KOOP_ROL_AD[c.rol]}</option>)}
          {u?.toplayiciId && !toplayicilar.some((c) => c.id === u.toplayiciId) && <option value={u.toplayiciId}>Pasif çalışan</option>}
        </select></div>}
      {u && <Anahtar etiket="Üye aktif" alt="Kooperatiften ayrılan üyeyi kapatın; geçmiş kayıtları kalır, süt alımı listesinde görünmez." acik={aktif} onChange={setAktif} />}
      {hata.genel && <Note ton="danger" icon={ShieldAlert}>{hata.genel}</Note>}
      <button className="btn block primary" type="submit" disabled={bekle}>{u ? <Check aria-hidden /> : <Plus aria-hidden />}{bekle ? 'Kaydediliyor…' : u ? 'Kaydet' : 'Üyeyi ekle'}</button>
      {!u && <p className="muted" style={{ margin: 0 }}><Building2 aria-hidden style={{ width: 14, height: 14, verticalAlign: -2 }} /> Eklenince üyeye bir davet kodu verilir.</p>}
    </form>
  );
}

function TopluEkle({ kapat, demo }: { kapat: (mesaj?: string) => void; demo: boolean }) {
  const { uyeler, topluEkle } = useKoop();
  const [metin, setMetin] = useState('');
  const [bekle, setBekle] = useState(false);
  const [hata, setHata] = useState('');
  const r = useMemo(() => uyeListesiAyristir(metin), [metin]);
  const var_ = r.satirlar.filter((s) => uyeler.some((u) => u.no === s.no)).length;
  const dosya = async (f?: File) => { if (!f) return; setMetin(await f.text()); };
  return (
    <div className="form">
      <p style={{ margin: 0 }}>Excel'de üye listenizi seçip kopyalayın (Ctrl+C) ve aşağıya yapıştırın. Sütunlar: <b>Üye no, Ad soyad, Telefon, Köy</b>. İlk satır başlık olabilir; telefon ve köy boş kalabilir.</p>
      <div className="field"><label htmlFor="k_toplu"><ClipboardPaste aria-hidden style={{ width: 16, height: 16, verticalAlign: -3 }} /> Liste</label>
        <textarea id="k_toplu" className="inp koop-toplu" rows={7} value={metin} onChange={(e) => { setMetin(e.target.value); setHata(''); }} placeholder={'Üye no\tAd soyad\tTelefon\tKöy\n101\tAhmet Yılmaz\t0532 111 22 33\tYeşilova'} /></div>
      <label className="btn sm" style={{ alignSelf: 'flex-start' }}><FileSpreadsheet aria-hidden />CSV dosyası seç<input type="file" accept=".csv,.txt,text/csv,text/plain" hidden onChange={(e) => void dosya(e.target.files?.[0])} /></label>
      {metin.trim() && <Note ton={r.satirlar.length ? 'info' : 'warn'} icon={Users}>
        <b>{r.satirlar.length - var_} yeni üye eklenecek.</b>{var_ > 0 && ` ${var_} üye no zaten kayıtlı, atlanacak.`}{r.hatali.length > 0 && ` Okunamayan satırlar: ${r.hatali.slice(0, 8).join(', ')}${r.hatali.length > 8 ? '…' : ''} (üye no veya ad eksik).`}
        {r.satirlar.length > 0 && <><br /><span className="muted">İlk satır: {r.satirlar[0].no} – {r.satirlar[0].ad}{r.satirlar[0].koy ? ' – ' + r.satirlar[0].koy : ''}</span></>}</Note>}
      {hata && <Note ton="danger" icon={ShieldAlert}>{hata}</Note>}
      <button className="btn block primary" disabled={bekle || r.satirlar.length - var_ <= 0} onClick={async () => {
        setBekle(true); const s = await topluEkle(r.satirlar); setBekle(false);
        if (s.hata) return setHata(s.hata);
        kapat(`${s.eklenen} üye eklendi${demo ? ' (deneme modu)' : ''}`);
      }}><Plus aria-hidden />{bekle ? 'Ekleniyor…' : `Üyeleri ekle (${Math.max(0, r.satirlar.length - var_)})`}</button>
    </div>
  );
}
