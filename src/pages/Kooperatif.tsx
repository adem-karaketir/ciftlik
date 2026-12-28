/**
 * Kooperatif paneli (Sürüm 3.75): kooperatif yetkilisi normal giriş ekranından girer; hesabı (onaylı e-postası)
 * bir kooperatife tanımlıysa çiftlik uygulaması yerine doğrudan bu panel açılır. Bölümler: Özet, Süt alımı, Üyeler.
 * Gerçek sitede Supabase'ten (20261231000001_kooperatif.sql), deneme modunda örnek verilerle çalışır.
 */
import { BaglantiEtiketi } from '../components/BaglantiEtiketi';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { BarChart3, Ellipsis, Eye, IdCard, Landmark, Warehouse, CircleHelp, CircleUser, LogOut, Milk, ShieldAlert, Sparkles, Users, UserX, Route as RotaIkon } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { addDays, fmtD, isoD, today } from '../lib/format';
import { Badge, EmptyState, Note } from '../components/ui';
import { ToastHost } from '../components/Toast';
import { davetKodu, DAVET_GUN, DEMO_KOOP, demoKoopVeri, type Kooperatif as KoopT, type KoopCalisan, type KoopGecmis, type KoopItiraz, type KoopSut, type KoopUye, type KoopYem, calisanAdi, KOOP_ROL_AD } from '../domain/kooperatif';
import { koopAtla, koopBilgisiGetir, koopBilgisiYenile, koopCalisanAc, koopCalisanGuncelle, koopCalisanlarGetir, koopCalisanSifre, koopCalisanSil, koopUyeAta, koopFiyatKaydet, koopFiyatlariGetir, koopGecmisGetir, koopHata, koopItirazCevapla, koopItirazlarGetir, koopAyriSutGetir, koopSutAralik, koopSutKaydet, koopUyeKaydet, koopDavetYenile, DAVET_EK, koopUyeTopluEkle, koopVeriGetir, koopYemGetir, koopYemKaydet, koopYemSil } from '../data/koopKaynak';
import { demoAtamalar, demoAyriSut, demoCalisanEkle, demoCalisanGuncelle, demoCalisanListesi, demoCalisanSil, demoGecmisi, demoItirazCevapla, demoItirazlari, demoSutUygula, demoSutYaz, demoUyeAta, demoUyeToplayici, demoYemKaydet, demoYemListesi, demoYemSil, KOOP_DEMO_OLAY } from '../data/koopDemo';
import { useCanli } from '../data/canli';
import { ornekModu, supabase, toplayiciOturumuSekmeyeTasi } from '../lib/supabase';
import { OrnekSeridi } from '../components/OrnekSeridi';
import { KoopHesapSeridi } from './KoopOnay';
import { UrunMenusu } from '../components/UrunMenusu';
import { KoopRehber, KoopYardim } from '../components/KoopRehber';
import { MesaiKurulum } from '../components/KoopMesai';
import { ToplamaKurulum } from '../components/KoopToplama';
import { demoSagimYaz, sagimGetir, sagimKaydetRpc, sutYokGetir, sutYokYaz, toplamaGetir, toplamaKaydet, TOPLAMA_EK, yokAnahtar, type KoopSagim, type SutToplama } from '../data/koopSagim';
import { KonumPaylas } from '../components/KonumPaylas';
import { konumSutKaydi } from '../data/koopKonum';
import { type Baglam } from './koopBaglam';
import { KoopCalisanlar } from './KoopCalisanlar';
import { KoopDepo } from './KoopDepo';
import { KoopRotalar } from './KoopRotalar';
import { KoopFinans, KoopOdemeListesi } from './KoopFinans';
import { KoopKalite } from './KoopKalite';
import { KoopBsks } from './KoopBsks';
import { KoopMustahsil } from './KoopMustahsil';
import { HesabimPaneli, useCikis } from '../components/Hesabim';
import { OnayHost } from '../components/Onay';
import { supabaseParaKaynak, type ParaKaynak } from '../data/koopPara';
import { demoParaKaynak, demoYemKullaniliyor } from '../data/koopParaDemo';
import type { DepoKalem, UyeTank } from '../domain/koopPara';
import { acilisHata, acilisYukleRpc, buAyBasi, demoDevirler, demoDevirYaz, devirDegistirRpc, devirGetir, type KoopDevir } from '../data/koopAcilis';
import { adAnahtar, type AcilisCevap, type AcilisVeri } from '../domain/koopAcilis';
import { paraHata } from '../data/koopPara';
import { KoopOzetSayfa } from './KoopOzet';
import { KoopSutAlimi } from './KoopSutAlimi';
import { KoopHesap } from './KoopHesap';
import { KoopUyeler } from './KoopUyeler';
import { KoopAsistan, KoopBilgiYazi } from './KoopAsistan';
import { useAsistanDurum } from '../data/asistan';
import { useKoopKuyruk, type KoopKuyruk } from './koopInternetsiz';
import { KapaliHesapKayitlari, KoopInternetSeridi } from '../components/KoopBekleyenKarti';
import { kisininBekleyenleri } from '../data/koopBekleyen';
import { koopKopyaEkle, koopKopyaOku, koopKopyaSahibi, koopKopyaSil } from '../data/koopKopya';
import { agHatasiMi } from '../lib/baglanti';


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
        <Route path="finans/mustahsil" element={<KoopMustahsil />} />
        <Route path="depo" element={<KoopDepo />} />
        <Route path="finans" element={<KoopFinans />} />
        <Route path="finans/odeme" element={<KoopOdemeListesi />} />
        <Route path="calisanlar" element={<KoopCalisanlar />} />
        <Route path="rotalar" element={<KoopRotalar />} />
        <Route path="rotalar/:id" element={<KoopRotalar />} />
        <Route path="asistan" element={<KoopAsistan />} />
        <Route path="bilgi/:id" element={<KoopBilgiYazi />} />
        <Route path="*" element={<Navigate to="/kooperatif" replace />} />
      </Route>
    </Routes>
  );
}

const iskelet = <div className="iskelet" aria-busy="true"><div className="isk isk-hero" /></div>;

function KoopKabuk() {
  const { oturum, oturumHazir, sifreGerekli, toast } = useApp();
  const cikis = useCikis();
  const [hesabim, setHesabim] = useState(false);
  const nav = useNavigate();
  const konum = useLocation();
  const demo = !!oturum?.demo || !supabase;
  const [koop, setKoop] = useState<KoopT | null | undefined>(demo ? DEMO_KOOP : undefined);
  const [uyeler, setUyeler] = useState<KoopUye[]>([]);
  const [sut, setSut] = useState<KoopSut[]>([]);
  const [hata, setHata] = useState('');
  const [yardim, setYardim] = useState(false);
  // Sürüm 4.76: Agrovia AI (73. dosya); cevabın kaynağı ?yardim=<soru> ile yardım penceresini o soruda açar
  const [sp, setSp] = useSearchParams();
  const yardimSoru = sp.get('yardim');
  const yardimKapat = () => { setYardim(false); if (yardimSoru) setSp((x) => { x.delete('yardim'); return x; }, { replace: true }); };
  const ai = useAsistanDurum({ id: koop && !koop.kapali ? koop.id : '', koop: true });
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
  // Sürüm 5.21: toplayıcının internetsiz çalışması – sunucudan taze veri geldi mi, gösterilen kopyanın saati, liste hiç gelmedi mi
  const [taze, setTaze] = useState(false);
  const [tazeSagim, setTazeSagim] = useState(false);
  const [kopyaZamani, setKopyaZamani] = useState<number | null>(null);
  const [listeYok, setListeYok] = useState(false);
  // Sürüm 4.11: Excel açılışında girilen ayın devir sütü (47. dosya)
  const [devir, setDevir] = useState<KoopDevir[]>([]);
  const [devirEki, setDevirEki] = useState<boolean>(demo);
  const devirYukle = useCallback(async (id: string) => { const d = await devirGetir(id, false).catch(() => null); setDevir(d ?? []); setDevirEki(d != null); }, []);
  const toplamaYukle = useCallback(async (id: string, bas: string, d: boolean) => {
    const t = await toplamaGetir(id, d).catch(() => null);
    if (t) setToplama(t);
    setToplamaHazir(true);
    if (!t) return;
    if (!t.ek) { setTazeSagim(true); return; }
    // Alınamayan parça ekrandaki (ya da telefondaki kopyadan gelen) hâliyle kalır; boş liste "kayıt yok" anlamına gelirdi (Sürüm 5.21)
    const s = await sagimGetir(id, bas, d).catch(() => null), y = await sutYokGetir(id, isoD(addDays(today(), -7)), d).catch(() => null);
    if (s) setSagim(s);
    if (y) setSutYok(y);
    if (s && y) setTazeSagim(true);
    if (!d) void koopKopyaEkle({ toplama: t, ...(s ? { sagim: s } : {}), ...(y ? { sutYok: [...y] } : {}) });
  }, []);
  // Sürüm 3.94: depo, yem satışı, cari ve tank doluluğu (38. dosya)
  const sutRef = useRef<KoopSut[]>([]);
  sutRef.current = sut;
  const para = useMemo<ParaKaynak>(() => (demo ? demoParaKaynak(() => sutRef.current) : supabaseParaKaynak(koop?.id ?? '', oturum?.id ?? '')), [demo, koop?.id, oturum?.id]);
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
    try { const v = await koopVeriGetir(k.id, !!k.calisanId); setUyeler(v.uyeler); setSut(v.sut); sutBas.current = v.bas; setHata(''); setTaze(true); setKopyaZamani(null); setListeYok(false); if (k.rol === 'personel') void koopKopyaEkle({ uyeler: v.uyeler, sut: v.sut }); void izYukle(k.id, v.bas); void toplamaYukle(k.id, v.bas, false); }
    catch (e) {
      // Sürüm 5.21: toplayıcının ekranı bağlantı koptu diye kapanmaz; liste yoksa bunu açıkça söyler
      if (k.rol === 'personel' && agHatasiMi(e)) setListeYok(true); else setHata(koopHata(e));
    }
    // Süt toplayıcı fiyatı göremez (Sürüm 3.91); çalışan listesini yalnız yönetici alır
    if (k.rol === 'yonetici') { const f = await koopFiyatlariGetir(k.id, false); setFiyat(f.fiyat); setFiyatYerel(f.yerel); void calisanGetir(k); }
    void yemYukle(k.id);
    void devirYukle(k.id);
    void paraYukle(k, supabaseParaKaynak(k.id));
    setParaSurum((x) => x + 1);
  }, [izYukle, yemYukle, calisanGetir, paraYukle, toplamaYukle, devirYukle]);
  const tazeRef = useRef(taze);
  tazeRef.current = taze;
  /** Kooperatif bilgisi geldi: toplayıcıda önce telefondaki kopya gösterilir, sonra sunucudan tazelenir */
  const kisiGeldi = useCallback(async (k: KoopT | null, kim: string, iptal: () => boolean) => {
    const toplayici = !!k && !k.kapali && k.rol === 'personel';
    koopKopyaSahibi(toplayici ? { kim, koopId: k.id, calisanId: k.calisanId } : null);
    if (k?.kapali) void koopKopyaSil(kim);
    // Bu açılışta sunucudan veri geldiyse ekrana eski kopya yeniden konmaz
    const kopya = toplayici && !tazeRef.current ? await koopKopyaOku(kim, k.id).catch(() => null) : null;
    if (iptal()) return;
    if (kopya?.veri.uyeler.length) {
      const v = kopya.veri;
      setUyeler(v.uyeler); setSut(v.sut); setSagim(v.sagim); setSutYok(new Set(v.sutYok)); if (v.toplama) setToplama(v.toplama);
      setKopyaZamani(kopya.zaman);
    }
    setKoop(k);
    if (k && !k.kapali) void yukle(k);
  }, [yukle]);
  useEffect(() => {
    if (!oturum) return;
    if (demo) { const d = demoKoopVeri(); setKoop(DEMO_KOOP); setUyeler(d.uyeler); setSut(demoSutUygula(d.sut)); setGecmis([...demoGecmisi()]); setItirazlar([...demoItirazlari()]); void koopFiyatlariGetir(DEMO_KOOP.id, true).then((f) => setFiyat(f.fiyat)); void toplamaYukle(DEMO_KOOP.id, '0000-00-00', true); return; }
    let iptal = false;
    void koopBilgisiGetir(oturum.id ?? '').then((k) => { if (iptal) return; void kisiGeldi(k, oturum.id ?? '', () => iptal); });
    return () => { iptal = true; koopKopyaSahibi(null); };
  }, [oturum, demo, yukle, toplamaYukle, kisiGeldi]);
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

  // Sürüm 5.21: toplayıcının internetsiz sırası
  const kuyrukAcik = !demo && koop?.rol === 'personel' && !koop.kapali && !!oturum?.id;
  const internetTazele = useCallback(() => {
    if (oturum?.id) void koopBilgisiYenile(oturum.id).then((k) => kisiGeldi(k, oturum.id!, () => false));
  }, [oturum?.id, kisiGeldi]);
  const gonderimHaberi = useCallback((n: number, ret: number) => toast([n && `Telefonda bekleyen ${n} kayıt gönderildi`, ret && `${ret} kayıt gönderilemedi; Süt alımı'nın en üstünde nedeni yazıyor`].filter(Boolean).join('. ')), [toast]);
  const { kuyruk: sira, tazeGeldi } = useKoopKuyruk({ kim: oturum?.id ?? '', koopId: koop?.id ?? '', acik: kuyrukAcik, sagim, setSut, setSagim, setSutYok, tazele: internetTazele, haber: gonderimHaberi });
  useEffect(() => { if (taze && tazeSagim) tazeGeldi({ sut, sagim, sutYok }); }, [taze, tazeSagim, tazeGeldi, sut, sagim, sutYok]);
  const kuyruk = useMemo<KoopKuyruk | null>(() => (kuyrukAcik ? { ...sira, taze: taze && tazeSagim, kopyaZamani, listeYok: listeYok && !kopyaZamani && !taze } : null), [kuyrukAcik, sira, taze, tazeSagim, kopyaZamani, listeYok]);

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
      if (!k || k.kapali || !eski || k.id !== eski.id || k.rol !== eski.rol) { if (k?.kapali) void koopKopyaSil(oturum.id!); setOnizleme(null); setKoop(k); if (k && !k.kapali) void yukle(k); return; }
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

  // Agrovia ürünleri › Milk (?milk=1): yönetici paneli bir süt toplayıcının gözünden açar; toplayıcı yoksa sütü kendisi girer.
  // Toplayıcı hesabında önizleme gerekmez, zaten kendi ekranı açılır.
  const milk = sp.get('milk') === '1';
  useEffect(() => {
    if (!milk || !koop || koop.kapali) return;
    if (koop.rol === 'yonetici') {
      if (demo ? !tumUyeler.length : !!koop.calisanId && !calisanlar) return;
      const L = (calisanlar ?? []).filter((c) => c.rol === 'personel' && c.aktif);
      const c = L.find((x) => tumUyeler.some((u) => u.toplayiciId === x.id)) ?? L[0];
      if (!c) { nav('/kooperatif/sut', { replace: true }); return; }
      setOnizleme(c);
    }
    setSp((x) => { x.delete('milk'); return x; }, { replace: true });
  }, [milk, koop, demo, tumUyeler, calisanlar, nav, setSp]);

  const gorunenTank = onizleme ? new Map([...tanklar].filter(([id]) => gorunen.uyeler.some((u) => u.id === id))) : tanklar;
  const koopAdi = koop?.ad;
  useEffect(() => { document.title = koopAdi ? `${koopAdi} • Kooperatif paneli • Agrovia` : 'Kooperatif paneli • Agrovia'; }, [koopAdi]);
  const calisanYenile = useCallback(() => { if (koop && !demo) void calisanGetir(koop); }, [koop, demo, calisanGetir]);
  if (!oturumHazir) return iskelet;
  if (sifreGerekli) return <Navigate to="/sifre-belirle" replace />;
  if (!oturum) return <Navigate to="/giris" replace />;
  if (koop === undefined) return iskelet;
  if (koop === null) return <Navigate to="/" replace />;
  const ciftlik = () => { koopAtla(true); nav('/', { replace: true }); };
  if (koop.kapali) return (
    <div className="yonetim koop"><main className="yonetim-icerik" id="main">
      <EmptyState icon={UserX} title="Hesabınız kapatıldı" text={`${koop.ad} çalışan hesabınızı pasifleştirdi. Kooperatif yöneticinizle görüşün.`}
        action={<button className="btn" onClick={() => void cikis()}><LogOut aria-hidden />Çıkış yap</button>} />
      <KapaliHesapKayitlari L={kisininBekleyenleri(oturum.id ?? '')} />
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
    yonetici, calisanEki, calisanlar, tumUyeler, onizleme, onizle: setOnizleme, calisanAc, calisanGuncelle, calisanSifre, calisanSil, calisanYenile, uyeAta,
    para, paraEki, depo, tanklar: gorunenTank, paraSurum, paraYenile: () => { void paraYukle(koop, para); setParaSurum((x) => x + 1); },
    toplama: toplama.toplama, toplamaEki: toplama.ek, toplamaAyarla, sagim: gorunen.sagim, sagimKaydet, sutYok, sutYokIsaretle, kuyruk };

  // Sürüm 4.43: telefonda alt menü – yönetici ve çalışan eki açıkken 7 bölüm olur; Depo, Rotalar, Çalışanlar "Diğer"e girer
  const onizlenebilir = (calisanlar ?? []).filter((c) => c.rol === 'personel' && (c.aktif || c.id === onizleme?.id));
  const fazla = yonetici && calisanEki;
  const aiAcik = !onizleme && !!ai?.gorunur;
  const digerAktif = fazla && /^\/kooperatif\/(depo|rotalar|calisanlar|asistan|bilgi)/.test(konum.pathname);
  return (
    <div className={'yonetim koop koop-altmenu' + (digerAcik ? ' diger-acik' : '')}>
      <header className="yonetim-ust">
        <div className="yonetim-marka"><UrunMenusu simdi={personel || onizleme ? 'milk' : 'coop'} className="marka-dugme" boyut={36} once={() => setOnizleme(null)} /><span className="koop-ad"><b>{koop.ad}</b><small className={personel ? undefined : 'koop-yer'}>{personel && koop.calisanAd ? `${koop.calisanAd} • ` : ''}{[koop.ilce, koop.il].filter(Boolean).join(' / ')}</small><span className="farm-sub"><BaglantiEtiketi />{demo && <span className="demo-tag">{ornekModu ? 'Örnek modu' : 'Deneme modu'}</span>}</span></span></div>
        <nav className="yonetim-sekme" aria-label="Kooperatif bölümleri">
          <NavLink to="/kooperatif" end><BarChart3 aria-hidden />Özet</NavLink>
          <NavLink to="/kooperatif/sut"><Milk aria-hidden />Süt alımı</NavLink>
          <NavLink to="/kooperatif/uyeler"><Users aria-hidden />{yonetici ? 'Üyeler' : 'Üyelerim'}</NavLink>
          {yonetici && !fazla && <NavLink to="/kooperatif/depo"><Warehouse aria-hidden />Depo</NavLink>}
          {yonetici && <NavLink to="/kooperatif/finans" className={({ isActive }) => (isActive || konum.pathname.startsWith('/kooperatif/hesap') || konum.pathname.startsWith('/kooperatif/kalite') || konum.pathname.startsWith('/kooperatif/bsks') ? 'active' : '')}><Landmark aria-hidden />Finans</NavLink>}
          {/* Sürüm 4.43: telefonda menü altta; yönetici ve çalışan eki açıkken Depo, Rotalar, Çalışanlar ve Agrovia AI "Diğer"in içinde (bilgisayarda yan yana) */}
          {fazla && <div className="koop-diger-menu" id="koop-diger-menu" onClick={() => setDigerAcik(false)}>
            <NavLink to="/kooperatif/depo"><Warehouse aria-hidden />Depo</NavLink>
            <NavLink to="/kooperatif/rotalar"><RotaIkon aria-hidden />Rotalar</NavLink>
            <NavLink to="/kooperatif/calisanlar"><IdCard aria-hidden />Çalışanlar</NavLink>
            {(aiAcik || ai?.isletmeKapali) && <NavLink to="/kooperatif/asistan"><Sparkles aria-hidden />Agrovia AI</NavLink>}
          </div>}
          {!fazla && aiAcik && <NavLink to="/kooperatif/asistan"><Sparkles aria-hidden />Agrovia AI</NavLink>}
          {fazla && <button type="button" className={'koop-diger' + (digerAktif ? ' active' : '')} aria-expanded={digerAcik} aria-controls="koop-diger-menu" onClick={() => setDigerAcik((x) => !x)}><Ellipsis aria-hidden />Diğer</button>}
        </nav>
        {digerAcik && <div className="koop-diger-perde" aria-hidden onClick={() => setDigerAcik(false)} />}
        <div className="yonetim-sag"><Badge ton="earth">{personel ? KOOP_ROL_AD.personel : 'Kooperatif'}</Badge>
          <button className="icon-btn" aria-label="Kooperatif paneli yardımı" title="Yardım ve rehber" onClick={() => setYardim(true)}><CircleHelp aria-hidden /></button>
          <button className="icon-btn" aria-label="Hesabım" title="Hesabım" onClick={() => setHesabim(true)}><CircleUser aria-hidden /></button></div>
      </header>
      <main className="yonetim-icerik" id="main">
        <OrnekSeridi />
        {!hata && /^\/kooperatif\/?$/.test(konum.pathname) && <UrunMenusu serit simdi={personel || onizleme ? 'milk' : 'coop'} once={() => setOnizleme(null)} />}
        {!hata && !demo && <KoopHesapSeridi koopId={koop.id} yonetici={yonetici} />}
        {!hata && kuyruk && <KoopInternetSeridi kuyruk={kuyruk} sutSayfasi={konum.pathname === '/kooperatif/sut'} />}
        {!hata && personel && !demo && <KonumPaylas koopId={koop.id} koopAd={koop.ad} />}
        {onizleme && <div className="note koop-onizleme"><Eye aria-hidden /><div><b>Önizleme:</b> {calisanAdi(onizleme)} (süt toplayıcı) bu ekranları görür: yalnız kendisine atanan {gorunen.uyeler.length} üye. Süt fiyatı, hesaplar, ödemeler ve çalışanlar görünmez; yem fiyat listesini üyeye söyleyebilsin diye yalnız okur.
          {onizlenebilir.length > 1 && <label className="koop-onizle-sec">Sütçü: <select value={onizleme.id} onChange={(e) => setOnizleme(onizlenebilir.find((c) => c.id === e.target.value) ?? onizleme)}>
            {onizlenebilir.map((c) => <option key={c.id} value={c.id}>{calisanAdi(c)}</option>)}</select></label>}
          <button className="btn sm" onClick={() => { setOnizleme(null); nav('/kooperatif/calisanlar'); }}>Önizlemeden çık</button></div></div>}
        {hata ? <Note ton="warn" icon={ShieldAlert}>{hata}</Note> : <Outlet context={baglam} />}
      </main>
      {!hata && <MesaiKurulum koopId={koop.id} demo={demo} yonetici={koop.rol === 'yonetici' && calisanEki} hazir={setMesaiHazir} />}
      {!hata && mesaiHazir && (toplamaHazir || koop.rol !== 'yonetici') && <ToplamaKurulum sor={!demo && koop.rol === 'yonetici' && toplama.ek && !toplama.secildi} kaydet={toplamaAyarla} hazir={setKurulumHazir} />}
      {!hata && yonetici && kurulumHazir && <KoopRehber sayim={{ uye: uyeler.length, sut: sut.length }} demo={demo} />}
      <HesabimPaneli open={hesabim} kapat={() => setHesabim(false)} ad={personel && koop.calisanAd ? koop.calisanAd : koop.ad} alt={personel ? `${KOOP_ROL_AD.personel} • ${koop.ad}` : 'Kooperatif yöneticisi'} yardim={() => setYardim(true)}
        ciftlik={!demo && !personel && koop.ana !== false ? ciftlik : undefined} />
      <KoopYardim open={yardim || !!yardimSoru} soru={yardimSoru} kapat={yardimKapat} ai={aiAcik && konum.pathname !== '/kooperatif/asistan' ? () => { setYardim(false); nav('/kooperatif/asistan'); } : undefined} />
      <ToastHost />
      <OnayHost />
    </div>
  );
}
