/**
 * Kooperatif paneli (Sürüm 3.75): kooperatif yetkilisi normal giriş ekranından girer; hesabı (onaylı e-postası)
 * bir kooperatife tanımlıysa çiftlik uygulaması yerine doğrudan bu panel açılır. Bölümler: Özet, Süt alımı, Üyeler.
 * Gerçek sitede Supabase'ten (20261231000001_kooperatif.sql), deneme modunda örnek verilerle çalışır.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, NavLink, Outlet, Route, Routes, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { BarChart3, Building2, Calculator, Download, Printer, Check, CircleAlert, CircleHelp, ClipboardPaste, FileSpreadsheet, KeyRound, Link2, LogOut, MessageSquareWarning, Milk, Pencil, Plus, Search, ShieldAlert, Tractor, Trophy, UserPlus, Users } from 'lucide-react';
import { MARKA, useApp } from '../state/AppContext';
import { addDays, ayAd, fmtD, fmtDs, isoD, nf, today } from '../lib/format';
import { Badge, Card, EmptyState, Note } from '../components/ui';
import { Anahtar, MetinAlani, TarihAlani } from '../components/form';
import { BottomSheet } from '../components/BottomSheet';
import { ToastHost } from '../components/Toast';
import { XYChart } from '../components/charts/XYChart';
import { ayAnahtar, aydaDuzeltme, aylikHesap, davetKodu, DEMO_KOOP, demoKoopVeri, duzeltilenler, GEREKCELER, gerekceGerekenler, gunAnahtar, ITIRAZ_SEBEP, koopOzet, uyeListesiAyristir, uyeToplam, type Kooperatif as KoopT, type KoopGecmis, type KoopItiraz, type KoopSut, type KoopUye, type UyeSatiri } from '../domain/kooperatif';
import { koopAtla, koopBilgisiGetir, koopFiyatKaydet, koopFiyatlariGetir, koopGecmisGetir, koopHata, koopItirazCevapla, koopItirazlarGetir, koopAyriSutGetir, koopSutAralik, koopSutKaydet, koopUyeKaydet, koopUyeTopluEkle, koopVeriGetir } from '../data/koopKaynak';
import { demoAyriSut, demoGecmisi, demoItirazCevapla, demoItirazlari, demoSutUygula, demoSutYaz, KOOP_DEMO_OLAY } from '../data/koopDemo';
import { GecmisDugmesi, GecmisListesi, SecimListesi } from '../components/KoopGecmis';
import { supabase } from '../lib/supabase';
import { xlsxIndir } from '../lib/xlsx';
import { KoopRehber, KoopYardim } from '../components/KoopRehber';

type UyeGirdi = { id?: string; no: string; ad: string; telefon?: string; koy?: string; aktif: boolean };
interface Baglam {
  koop: KoopT; uyeler: KoopUye[]; sut: KoopSut[]; demo: boolean;
  /** gerekce: Agrovia'ya bağlı üyenin kaydı değişiyorsa zorunlu (Sürüm 3.79) */
  sutKaydet: (tarih: string, kg: Map<string, number>, gerekce?: string) => Promise<string | null>;
  /** Kayıt geçmişi ve itirazlar; null: SQL eki (20261231000003) çalıştırılmamış */
  gecmis: KoopGecmis[] | null; itirazlar: KoopItiraz[] | null;
  itirazCevapla: (id: string, cevap: string) => Promise<string | null>;
  uyeKaydet: (u: UyeGirdi) => Promise<string | null>;
  topluEkle: (s: UyeSatiri[]) => Promise<{ eklenen: number; hata?: string }>;
  /** ay ('YYYY-MM') → kg fiyatı; fiyatYerel: SQL eki yok, fiyat bu cihazda */
  fiyat: Record<string, number>; fiyatYerel: boolean;
  fiyatKaydet: (ay: string, f: number | null) => Promise<string | null>;
  /** bu tarihten (YYYY-MM-DD) önceki süt de yüklü olsun */
  sutYukle: (bas: string) => Promise<void>;
  /** Sürüm 3.88: üyelerin "ayrı tutulan süt var" bildirimleri (uyeId|tarih) */
  ayriSut: Set<string>;
}
const useKoop = () => useOutletContext<Baglam>();

export default function Kooperatif() {
  return (
    <Routes>
      <Route element={<KoopKabuk />}>
        <Route index element={<KoopOzetSayfa />} />
        <Route path="sut" element={<KoopSutAlimi />} />
        <Route path="uyeler" element={<KoopUyeler />} />
        <Route path="hesap" element={<KoopHesap />} />
        <Route path="*" element={<Navigate to="/kooperatif" replace />} />
      </Route>
    </Routes>
  );
}

const iskelet = <div className="iskelet" aria-busy="true"><div className="isk isk-hero" /></div>;

function KoopKabuk() {
  const { oturum, oturumHazir, sifreGerekli, cikisYap } = useApp();
  const nav = useNavigate();
  const demo = !!oturum?.demo || !supabase;
  const [koop, setKoop] = useState<KoopT | null | undefined>(demo ? DEMO_KOOP : undefined);
  const [uyeler, setUyeler] = useState<KoopUye[]>([]);
  const [sut, setSut] = useState<KoopSut[]>([]);
  const [hata, setHata] = useState('');
  const [yardim, setYardim] = useState(false);
  const [fiyat, setFiyat] = useState<Record<string, number>>({});
  const [fiyatYerel, setFiyatYerel] = useState(true);
  const [gecmis, setGecmis] = useState<KoopGecmis[] | null>(null);
  const [itirazlar, setItirazlar] = useState<KoopItiraz[] | null>(null);
  const [ayriSut, setAyriSut] = useState<Set<string>>(() => new Set());
  const sutBas = useRef('9999-12-31');
  const izYukle = useCallback(async (id: string, bas: string) => {
    const [g, i] = await Promise.all([koopGecmisGetir(id, bas).catch(() => null), koopItirazlarGetir(id).catch(() => null)]);
    setGecmis(g); setItirazlar(i);
    setAyriSut(await koopAyriSutGetir(id, isoD(addDays(today(), -7))));
  }, []);
  const yukle = useCallback(async (k: KoopT) => {
    try { const v = await koopVeriGetir(k.id); setUyeler(v.uyeler); setSut(v.sut); sutBas.current = v.bas; setHata(''); void izYukle(k.id, v.bas); } catch (e) { setHata(koopHata(e)); }
    const f = await koopFiyatlariGetir(k.id, false); setFiyat(f.fiyat); setFiyatYerel(f.yerel);
  }, [izYukle]);
  useEffect(() => {
    if (!oturum) return;
    if (demo) { const d = demoKoopVeri(); setKoop(DEMO_KOOP); setUyeler(d.uyeler); setSut(demoSutUygula(d.sut)); setGecmis([...demoGecmisi()]); setItirazlar([...demoItirazlari()]); void koopFiyatlariGetir(DEMO_KOOP.id, true).then((f) => setFiyat(f.fiyat)); return; }
    let iptal = false;
    void koopBilgisiGetir(oturum.id ?? '').then((k) => { if (iptal) return; setKoop(k); if (k) void yukle(k); });
    return () => { iptal = true; };
  }, [oturum, demo, yukle]);
  useEffect(() => {
    if (!demo) return;
    const f = () => setAyriSut(new Set(demoAyriSut()));
    f(); window.addEventListener(KOOP_DEMO_OLAY, f); return () => window.removeEventListener(KOOP_DEMO_OLAY, f);
  }, [demo]);

  if (!oturumHazir) return iskelet;
  if (sifreGerekli) return <Navigate to="/sifre-belirle" replace />;
  if (!oturum) return <Navigate to="/giris" replace />;
  if (koop === undefined) return iskelet;
  if (koop === null) return <Navigate to="/" replace />;
  const cikis = () => { koopAtla(false); cikisYap(); nav('/giris', { replace: true }); };
  const ciftlik = () => { koopAtla(true); nav('/', { replace: true }); };

  const sutKaydet: Baglam['sutKaydet'] = async (tarih, kg, gerekce) => {
    const once = new Map(sut.filter((x) => x.tarih === tarih).map((x) => [x.uyeId, x.kg]));
    const satir = [...kg].filter(([id, v]) => (v > 0 ? once.get(id) !== v : once.has(id)))
      .map(([uyeId, v]) => ({ uyeId, kg: v > 0 ? v : 0, gerekce: once.has(uyeId) ? gerekce : undefined }));
    try {
      if (demo) { demoSutYaz(satir.map((x) => ({ uyeId: x.uyeId, tarih, eski: once.get(x.uyeId), yeni: x.kg, gerekce: x.gerekce }))); setGecmis([...demoGecmisi()]); setItirazlar([...demoItirazlari()]); }
      else { await koopSutKaydet(koop.id, tarih, satir); void izYukle(koop.id, sutBas.current); }
    } catch (e) { return koopHata(e); }
    setSut((s) => [...s.filter((x) => !(x.tarih === tarih && kg.has(x.uyeId))), ...[...kg].filter(([, v]) => v > 0).map(([uyeId, v]) => ({ uyeId, tarih, kg: v }))]);
    return null;
  };
  const uyeKaydet: Baglam['uyeKaydet'] = async (u) => {
    if (uyeler.some((x) => x.no === u.no.trim() && x.id !== u.id)) return 'Bu üye no zaten kayıtlı. Başka bir numara yazın.';
    try {
      const k = demo ? { id: u.id ?? 'y' + Date.now(), no: u.no.trim(), ad: u.ad.trim(), telefon: u.telefon?.trim() || undefined, koy: u.koy?.trim() || undefined, aktif: u.aktif,
        bagli: uyeler.find((x) => x.id === u.id)?.bagli ?? false, davetKodu: uyeler.find((x) => x.id === u.id)?.davetKodu ?? davetKodu() } : await koopUyeKaydet(koop.id, u);
      if (k) setUyeler((x) => (u.id ? x.map((y) => (y.id === u.id ? k : y)) : [...x, k]).sort((a, b) => a.no.localeCompare(b.no, 'tr', { numeric: true })));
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
  const topluEkle: Baglam['topluEkle'] = async (s) => {
    const yeni = s.filter((r, i) => !uyeler.some((u) => u.no === r.no) && s.findIndex((x) => x.no === r.no) === i);
    try {
      if (demo) { setUyeler((x) => [...x, ...yeni.map((r, i) => ({ id: 'y' + Date.now() + i, ...r, aktif: true, bagli: false, davetKodu: davetKodu() }))]); return { eklenen: yeni.length }; }
      const n = await koopUyeTopluEkle(koop.id, yeni);
      await yukle(koop);
      return { eklenen: n };
    } catch (e) { return { eklenen: 0, hata: koopHata(e) }; }
  };

  return (
    <div className="yonetim koop">
      <header className="yonetim-ust">
        <div className="yonetim-marka"><img src={MARKA.amblem} alt="" width={36} height={36} /><span className="koop-ad"><b>{koop.ad}</b><small>{[koop.ilce, koop.il].filter(Boolean).join(' / ')}{demo ? ' • Deneme modu' : ''}</small></span></div>
        <nav className="yonetim-sekme" aria-label="Kooperatif bölümleri">
          <NavLink to="/kooperatif" end><BarChart3 aria-hidden />Özet</NavLink>
          <NavLink to="/kooperatif/sut"><Milk aria-hidden />Süt alımı</NavLink>
          <NavLink to="/kooperatif/uyeler"><Users aria-hidden />Üyeler</NavLink>
          <NavLink to="/kooperatif/hesap"><Calculator aria-hidden />Aylık hesap</NavLink>
        </nav>
        <div className="yonetim-sag"><Badge ton="earth">Kooperatif</Badge>
          <button className="icon-btn" aria-label="Kooperatif paneli yardımı" title="Yardım ve rehber" onClick={() => setYardim(true)}><CircleHelp aria-hidden /></button>
          {!demo && <button className="icon-btn" aria-label="Çiftlik uygulamasına geç" title="Çiftlik uygulamasına geç" onClick={ciftlik}><Tractor aria-hidden /></button>}
          <button className="icon-btn" aria-label="Çıkış yap" onClick={cikis}><LogOut aria-hidden /></button></div>
      </header>
      <main className="yonetim-icerik" id="main">
        {hata ? <Note ton="warn" icon={ShieldAlert}>{hata}</Note>
          : <Outlet context={{ koop, uyeler, sut, demo, sutKaydet, uyeKaydet, topluEkle, fiyat, fiyatYerel: demo || fiyatYerel, fiyatKaydet, sutYukle, gecmis, itirazlar, itirazCevapla, ayriSut } satisfies Baglam} />}
      </main>
      {!hata && <KoopRehber sayim={{ uye: uyeler.length, sut: sut.length }} demo={demo} />}
      <KoopYardim open={yardim} kapat={() => setYardim(false)} />
      <ToastHost />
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
  const { uyeler, sut, ayriSut } = useKoop();
  const nav = useNavigate();
  const T = today();
  const o = useMemo(() => koopOzet(uyeler, sut, T), [uyeler, sut]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <div className="page-title"><h1 style={{ flex: 1 }}>Özet</h1><span className="muted">{fmtD(T)}</span></div>
      {!uyeler.length && <Note icon={Users}><b>Hoş geldiniz!</b> Başlamak için <button className="linkbtn" onClick={() => nav('/kooperatif/uyeler')}>Üyeler</button> bölümünden üyelerinizi ekleyin (tek tek veya Excel'den). Sonra her gün Süt alımı'ndan sütü girin.</Note>}
      <ItirazKarti />
      <AyriSutNotu uyeler={uyeler} ayriSut={ayriSut} />
      <div className="yonetim-kutular">
        <div className="stat"><span className="lbl"><Milk aria-hidden />Bu ay toplanan</span><span className="val num">{nf(o.buAy)} <small>kg</small></span><Degisim a={o.buAy} b={o.gecenAyAyniGun} metin="geçen ayın aynı dönemine göre" /></div>
        <div className="stat"><span className="lbl"><Milk aria-hidden />Dün toplanan</span><span className="val num">{nf(o.dun)} <small>kg</small></span><Degisim a={o.dun} b={o.onceki} metin="önceki güne göre" /></div>
        <button className="stat koop-bugun" onClick={() => nav('/kooperatif/sut')}><span className="lbl"><Check aria-hidden />Bugün girilen</span><span className="val num">{o.bugunGiren} <small>/ {o.uye} üye</small></span>
          <span className="muted">{o.uye - o.bugunGiren > 0 ? `${o.uye - o.bugunGiren} üyenin sütü girilmedi →` : 'Bugünkü alım tamam'}</span></button>
        <div className="stat"><span className="lbl"><Users aria-hidden />Üye</span><span className="val num">{o.uye}</span><span className="muted">{o.bagli} üye Agrovia'da bağlı</span></div>
      </div>
      <div className="yonetim-iki koop-iki">
        <Card title="Son 30 gün toplanan süt" icon={BarChart3}>
          <XYChart etiket="Son 30 günde günlük toplanan süt" xEtiketleri={o.son30.map((x) => fmtDs(new Date(x.tarih)))} yBicim={(v) => nf(v)} sifirdan
            seriler={[{ ad: 'Toplanan süt', renk: '--s-total', veri: o.son30.map((x) => x.kg), tip: 'sutun' }]}
            ipucu={(i) => <><b>{fmtD(new Date(o.son30[i].tarih))}</b><br />{nf(o.son30[i].kg)} kg</>} />
        </Card>
        <Card title={`${ayAd(T)} – en çok süt veren`} icon={Trophy}>
          <ol className="koop-sira">{o.enCok.map((x, i) => <li key={x.uye.id}><span className="koop-no">{i + 1}</span><span><b>{x.uye.ad}</b><small>{x.uye.koy} • Üye {x.uye.no}</small></span><b className="num">{nf(x.kg)} kg</b></li>)}</ol>
        </Card>
      </div>
    </>
  );
}

/** Bugün "ayrı tutulan süt var" bildiren üyeler (ilaç beklemesindeki inek sütü alınmamalı) */
function AyriSutNotu({ uyeler, ayriSut }: { uyeler: KoopUye[]; ayriSut: Set<string> }) {
  const t = isoD(today());
  const L = uyeler.filter((u) => ayriSut.has(gunAnahtar(u.id, t)));
  if (!L.length) return null;
  return <Note ton="warn" icon={CircleAlert}><b>Bugün {L.length} üye "ayrı tutulan süt var" bildirdi:</b> {L.map((u) => `${u.ad} (${u.no})`).join(', ')}. Bu üyelerin ilaçlı ineklerinden sağılan süt ayrı kapta tutuluyor; toplayıcı o sütü almamalı.</Note>;
}

function KoopSutAlimi() {
  const { uyeler, sut, sutKaydet, gecmis, itirazlar, ayriSut } = useKoop();
  const { toast } = useApp();
  const [sp] = useSearchParams();
  const [tarih, setTarih] = useState(() => { const q = sp.get('tarih'); return q && /^\d{4}-\d{2}-\d{2}$/.test(q) ? new Date(q + 'T00:00:00') : today(); });
  const [ara, setAra] = useState(() => uyeler.find((u) => u.id === sp.get('uye'))?.ad ?? '');
  const duz = useMemo(() => duzeltilenler(gecmis ?? []), [gecmis]);
  const [gSec, setGSec] = useState<KoopUye | null>(null);
  const [sor, setSor] = useState<{ uye: KoopUye; eski: number; yeni: number }[] | null>(null);
  const [eksikler, setEksikler] = useState(false);
  const [bekle, setBekle] = useState(false);
  const t = isoD(tarih), dun = isoD(addDays(tarih, -1));
  const kayitli = useMemo(() => new Map(sut.filter((s) => s.tarih === t).map((s) => [s.uyeId, s.kg])), [sut, t]);
  const dunku = useMemo(() => new Map(sut.filter((s) => s.tarih === dun).map((s) => [s.uyeId, s.kg])), [sut, dun]);
  const [taslak, setTaslak] = useState<Record<string, string>>({});
  const deger = (id: string) => taslak[t + '|' + id] ?? (kayitli.has(id) ? String(kayitli.get(id)).replace('.', ',') : '');
  const aktif = uyeler.filter((u) => u.aktif);
  const L = aktif.filter((u) => (!ara.trim() || (u.ad + ' ' + u.no + ' ' + (u.koy ?? '')).toLocaleLowerCase('tr-TR').includes(ara.trim().toLocaleLowerCase('tr-TR')))
    && (!eksikler || !kayitli.has(u.id) || taslak[t + '|' + u.id] != null));
  const sayi = (s: string) => { const n = Number(s.replace(',', '.')); return Number.isFinite(n) ? Math.round(n * 10) / 10 : NaN; };
  const toplam = aktif.reduce((a, u) => a + (sayi(deger(u.id)) || 0), 0);
  const giren = aktif.filter((u) => sayi(deger(u.id)) > 0).length;
  const degisen = Object.keys(taslak).filter((k) => k.startsWith(t + '|'));
  const yeniDegerler = () => new Map(degisen.map((k) => { const id = k.split('|')[1]; return [id, sayi(deger(id)) || 0]; }));
  const kaydet = async () => {
    const hatali = degisen.map((k) => k.split('|')[1]).filter((id) => { const v = deger(id); return v.trim() !== '' && !(sayi(v) >= 0 && sayi(v) < 100000); });
    if (hatali.length) return toast(`Kilo hatalı: ${hatali.map((id) => uyeler.find((u) => u.id === id)?.ad).join(', ')}`);
    // Agrovia'ya bağlı üyenin kaydı değişiyorsa önce gerekçe sorulur (geçmiş tutuluyorsa)
    const gg = gecmis ? gerekceGerekenler(yeniDegerler(), kayitli, uyeler) : [];
    if (gg.length) return setSor(gg);
    await yaz();
  };
  const yaz = async (gerekce?: string) => {
    setBekle(true);
    const h = await sutKaydet(t, yeniDegerler(), gerekce);
    setBekle(false);
    if (h) return toast(h);
    setSor(null);
    setTaslak((x) => Object.fromEntries(Object.entries(x).filter(([k]) => !k.startsWith(t + '|'))));
    toast(`${fmtD(tarih)} süt alımı kaydedildi: ${nf(toplam, 1)} kg`);
  };
  if (!aktif.length) return <><div className="page-title"><h1>Süt alımı</h1></div>
    <EmptyState icon={Users} title="Henüz üye yok" text="Süt alımı girmek için önce Üyeler bölümünden üyelerinizi ekleyin (tek tek veya Excel'den)." /></>;
  return (
    <>
      <div className="page-title"><h1 style={{ flex: 1 }}>Süt alımı</h1></div>
      <div className="koop-sut-ust">
        <TarihAlani etiket="Tarih" deger={tarih} onChange={setTarih} />
        <div className="field"><label htmlFor="k_ara">Üye ara</label><div className="koop-ara"><Search aria-hidden /><input id="k_ara" className="inp" value={ara} onChange={(e) => setAra(e.target.value)} placeholder="Ad, üye no veya köy" /></div></div>
      </div>
      <Anahtar etiket={`Yalnız sütü girilmeyenleri göster (${aktif.filter((u) => !kayitli.has(u.id)).length})`} acik={eksikler} onChange={setEksikler} />
      <Card className="koop-cizelge">
        <table className="sut-gecmis koop-tablo">
          <thead><tr><th>No</th><th>Üye</th><th className="gizle-dar">Önceki gün</th><th>Süt (kg)</th></tr></thead>
          <tbody>{L.map((u) => (
            <tr key={u.id} className={taslak[t + '|' + u.id] != null ? 'degisti' : ''}>
              <td className="num">{u.no}</td>
              <td><b>{u.ad}</b><small className="muted"> {u.koy}</small>{ayriSut.has(gunAnahtar(u.id, t)) && <span className="koop-ayri" title="Üye, ilaç beklemesindeki ineklerin sütünü ayrı tuttuğunu bildirdi">Ayrı tutulan süt var – o sütü almayın</span>}</td>
              <td className="num gizle-dar muted">{dunku.has(u.id) ? nf(dunku.get(u.id)!, 1) : '–'}</td>
              <td><div className="koop-kg-hucre">{duz.has(gunAnahtar(u.id, t)) && <GecmisDugmesi etiket={`${u.ad} kaydının geçmişi`} onClick={() => setGSec(u)} />}<input className="inp num" inputMode="decimal" aria-label={`${u.ad} süt (kg)`} value={deger(u.id)} placeholder={dunku.has(u.id) ? nf(dunku.get(u.id)!, 1) : ''}
                onKeyDown={(e) => { if (e.key === 'Enter') { const g = [...document.querySelectorAll<HTMLInputElement>('.koop-tablo input')]; g[g.indexOf(e.currentTarget) + 1]?.focus(); } }}
                onChange={(e) => setTaslak((x) => ({ ...x, [t + '|' + u.id]: e.target.value.replace(/[^\d,.]/g, '') }))} /></div></td>
            </tr>))}</tbody>
        </table>
      </Card>
      <div className="koop-alt">
        <span><b className="num">{nf(toplam, 1)} kg</b> <span className="muted">• {giren} / {aktif.length} üye</span></span>
        <button className="btn primary" onClick={kaydet} disabled={!degisen.length || bekle}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : degisen.length ? `Kaydet (${degisen.length})` : 'Kaydedildi'}</button>
      </div>
      <p className="muted koop-ipucu">İpucu: Kutudaki soluk sayı üyenin önceki günkü sütüdür. Enter ile alttaki üyeye geçilir. Kutuyu boşaltıp kaydederseniz o günün kaydı silinir.{gecmis && <> Agrovia'ya bağlı üyenin kaydını değiştirirken gerekçe sorulur; değişiklik üyenin uygulamasında da görünür. Düzeltilmiş kaydın yanında ↺ simgesi çıkar.</>}</p>
      <BottomSheet open={!!gSec} title={gSec ? `${gSec.ad} – ${fmtD(tarih)}` : ''} onClose={() => setGSec(null)}>
        {gSec && <GecmisListesi kooperatif gecmis={duz.get(gunAnahtar(gSec.id, t)) ?? []} itirazlar={(itirazlar ?? []).filter((i) => i.uyeId === gSec.id && i.tarih === t)} />}
      </BottomSheet>
      <BottomSheet open={!!sor} title="Düzeltme gerekçesi" onClose={() => setSor(null)}>
        {sor && <GerekceSor satirlar={sor} bekle={bekle} kaydet={(g) => void yaz(g)} />}
      </BottomSheet>
    </>
  );
}

const kgYaz = (n: number) => nf(n, Number.isInteger(n) ? 0 : 1) + ' kg';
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
  const { uyeler, sut, itirazlar, itirazCevapla } = useKoop();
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
          <div><b>{u?.ad ?? 'Üye'}</b> <span className="muted">• {fmtD(new Date(i.tarih + 'T00:00:00'))} • {k == null ? 'kayıt silinmiş' : nf(k, 1) + ' kg'}</span>
            <div className="koop-itiraz-sebep">{ITIRAZ_SEBEP[i.sebep]}{i.aciklama ? ': ' + i.aciklama : ''}</div></div>
          <div className="koop-itiraz-dugmeler">
            <button className="btn sm" onClick={() => { setNot(''); setCevapla(i); }}><Check aria-hidden />Kayıt doğru</button>
            <button className="btn sm primary" onClick={() => nav(`/kooperatif/sut?tarih=${i.tarih}&uye=${i.uyeId}`)}><Pencil aria-hidden />Kaydı düzelt</button>
          </div>
        </li>); })}</ul>
      <p className="muted koop-ipucu" style={{ margin: 0 }}>"Kaydı düzelt" Süt alımı'nda o günü açar; düzeltip kaydedince itiraz kendiliğinden kapanır ve üyeye görünür.</p>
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
  const { koop, uyeler, sut, demo, fiyat, fiyatYerel, fiyatKaydet, sutYukle, gecmis } = useKoop();
  const { toast } = useApp();
  const T = today();
  const aylar = useMemo(() => Array.from({ length: 12 }, (_, i) => new Date(T.getFullYear(), T.getMonth() - i, 1)), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [ay, setAy] = useState(ayAnahtar(T.getDate() <= 5 ? aylar[1] : aylar[0]));
  const ayT = aylar.find((a) => ayAnahtar(a) === ay) ?? aylar[0];
  const [yukleniyor, setYukleniyor] = useState(false);
  useEffect(() => { setYukleniyor(true); void sutYukle(isoD(ayT)).finally(() => setYukleniyor(false)); }, [ay]); // eslint-disable-line react-hooks/exhaustive-deps
  const [fGirdi, setFGirdi] = useState('');
  useEffect(() => { setFGirdi(fiyat[ay] ? String(fiyat[ay]).replace('.', ',') : ''); }, [ay, fiyat]);
  const h = useMemo(() => aylikHesap(uyeler, sut, ayT, fiyat[ay]), [uyeler, sut, ay, fiyat]); // eslint-disable-line react-hooks/exhaustive-deps
  const fSayi = Number(fGirdi.replace(',', '.'));
  const fDegisti = (fGirdi.trim() ? fSayi : null) !== (fiyat[ay] ?? null);
  const kaydet = async () => {
    if (fGirdi.trim() && !(fSayi > 0 && fSayi < 10000)) return toast('Fiyatı doğru yazın (ör. 18,50).');
    const e = await fiyatKaydet(ay, fGirdi.trim() ? Math.round(fSayi * 1000) / 1000 : null);
    toast(e ?? (fGirdi.trim() ? `${ayAd(ayT)} süt fiyatı kaydedildi: ₺${nf(fSayi, 2)} / kg` : 'Fiyat silindi'));
  };
  const excel = () => {
    const dz = aydaDuzeltme(gecmis ?? [], ay);
    const satir = h.satirlar.map((x) => [x.uye.no, x.uye.ad, x.uye.koy ?? '', x.gun, x.kg, x.ort, fiyat[ay] ?? null, x.tutar, ...(gecmis ? [dz.get(x.uye.id) ?? 0] : [])]);
    satir.push(['', 'TOPLAM', '', h.gun, h.kg, null, fiyat[ay] ?? null, h.tutar, ...(gecmis ? [[...dz.values()].reduce((a, b) => a + b, 0)] : [])]);
    xlsxIndir(`kooperatif-sut-hesabi-${ay}`, 'Aylık hesap', ['Üye no', 'Ad soyad', 'Köy', 'Gün', 'Toplam (kg)', 'Ortalama (kg/gün)', 'Fiyat (₺/kg)', 'Tutar (₺)', ...(gecmis ? ['Düzeltilen gün'] : [])], satir);
  };
  return (
    <>
      <div className="page-title koop-yazdirma"><h1 style={{ flex: 1 }}>Aylık hesap</h1>
        <button className="btn sm" onClick={excel} disabled={!h.satirlar.length}><Download aria-hidden />Excel'e indir</button>
        <button className="btn sm" onClick={() => window.print()} disabled={!h.satirlar.length}><Printer aria-hidden />Yazdır</button></div>
      <h2 className="koop-baski-baslik">{koop.ad} – {ayAd(ayT)} süt hesabı</h2>
      <div className="koop-sut-ust koop-yazdirma">
        <div className="field"><label htmlFor="k_ay">Ay</label>
          <select id="k_ay" className="inp" value={ay} onChange={(e) => setAy(e.target.value)}>
            {aylar.map((a) => <option key={ayAnahtar(a)} value={ayAnahtar(a)}>{ayAd(a)}</option>)}</select></div>
        <div className="field"><label htmlFor="k_fiyat">Süt fiyatı (₺ / kg)</label>
          <div className="koop-fiyat"><input id="k_fiyat" className="inp num" inputMode="decimal" value={fGirdi} placeholder="ör. 18,50"
            onChange={(e) => setFGirdi(e.target.value.replace(/[^\d,.]/g, ''))} onKeyDown={(e) => { if (e.key === 'Enter' && fDegisti) void kaydet(); }} />
            <button className="btn primary" disabled={!fDegisti} onClick={kaydet}><Check aria-hidden />Kaydet</button></div></div>
      </div>
      {fiyatYerel && !demo && <Note ton="warn" icon={ShieldAlert}>Fiyat şimdilik yalnız bu cihazda saklanıyor. Hesaba kaydedilmesi için Supabase'te 20261231000002_kooperatif_2.sql dosyasının çalıştırılması gerekir.</Note>}
      <div className="yonetim-kutular">
        <div className="stat"><span className="lbl"><Milk aria-hidden />Toplanan süt</span><span className="val num">{nf(h.kg, 1)} <small>kg</small></span><span className="muted">{h.gun} gün • {h.uyeSay} üye</span></div>
        <div className="stat"><span className="lbl"><Calculator aria-hidden />Ödenecek toplam</span><span className="val num">{h.tutar == null ? '–' : tl(h.tutar)}</span><span className="muted">{fiyat[ay] ? `₺${nf(fiyat[ay], 2)} / kg` : 'Fiyatı yazın, tutarlar hesaplansın'}</span></div>
      </div>
      {yukleniyor && !h.kg ? <p className="muted">Yükleniyor…</p> : !h.satirlar.length ? <EmptyState icon={Calculator} title="Bu ay kayıt yok" text="Seçilen ayda süt alımı girilmemiş." /> :
      <Card className="koop-cizelge">
        <table className="sut-gecmis koop-tablo koop-hesap">
          <thead><tr><th>No</th><th>Üye</th><th className="gizle-dar">Gün</th><th>Toplam (kg)</th><th className="gizle-dar">Ort. (kg/gün)</th><th>Tutar</th></tr></thead>
          <tbody>{h.satirlar.map((x) => (
            <tr key={x.uye.id} className={x.kg ? '' : 'bos'}>
              <td className="num">{x.uye.no}</td><td><b>{x.uye.ad}</b><small className="muted"> {x.uye.koy}</small></td>
              <td className="num gizle-dar">{x.gun || '–'}</td><td className="num">{x.kg ? nf(x.kg, 1) : '–'}</td>
              <td className="num gizle-dar">{x.ort ? nf(x.ort, 1) : '–'}</td><td className="num"><b>{x.tutar == null ? '–' : tl(x.tutar)}</b></td>
            </tr>))}</tbody>
          <tfoot><tr><td></td><td><b>Toplam</b></td><td className="num gizle-dar">{h.gun}</td><td className="num"><b>{nf(h.kg, 1)}</b></td><td className="gizle-dar"></td><td className="num"><b>{h.tutar == null ? '–' : tl(h.tutar)}</b></td></tr></tfoot>
        </table>
      </Card>}
      <p className="muted koop-ipucu koop-yazdirma">Liste o ay sütü olan bütün üyeleri ve sütü olmayan aktif üyeleri gösterir. Kesinti, yem veya avans düşülmemiştir.</p>
    </>
  );
}

function KoopUyeler() {
  const { uyeler, sut, uyeKaydet, demo, gecmis, itirazlar } = useKoop();
  const T = today();
  const [ara, setAra] = useState('');
  const [sec, setSec] = useState<KoopUye | null>(null);
  const [form, setForm] = useState<KoopUye | 'yeni' | null>(null);
  const [toplu, setToplu] = useState(false);
  const [pasif, setPasif] = useState(false);
  const { toast } = useApp();
  const ay = useMemo(() => uyeToplam(sut, isoD(new Date(T.getFullYear(), T.getMonth(), 1)), isoD(T)), [sut]); // eslint-disable-line react-hooks/exhaustive-deps
  const L = uyeler.filter((u) => (pasif || u.aktif) && (!ara.trim() || (u.ad + ' ' + u.no + ' ' + (u.koy ?? '')).toLocaleLowerCase('tr-TR').includes(ara.trim().toLocaleLowerCase('tr-TR'))));
  const aktif = uyeler.filter((u) => u.aktif), bagli = aktif.filter((u) => u.bagli).length, pasifSay = uyeler.length - aktif.length;
  return (
    <>
      <div className="page-title"><h1 style={{ flex: 1 }}>Üyeler</h1>
        <button className="btn sm" onClick={() => setToplu(true)}><FileSpreadsheet aria-hidden />Excel'den ekle</button>
        <button className="btn sm primary" onClick={() => setForm('yeni')}><UserPlus aria-hidden />Üye ekle</button></div>
      {!uyeler.length ? <EmptyState icon={Users} title="Henüz üye yok" text="Üyelerinizi tek tek ekleyin ya da Excel'deki üye listenizi kopyalayıp yapıştırın." /> : <>
        <Note icon={Link2}><b>{aktif.length} üye{bagli ? `, ${bagli} tanesi Agrovia'da bağlı` : ''}.</b> Her üyenin bir davet kodu var (üyeye dokununca görünür). Üye, kendi Agrovia'sında <b>Ayarlar → Kooperatifim</b>'e bu kodu yazınca bağlanır; girdiğiniz süt onun uygulamasında da görünür.</Note>
        <div className="koop-ara koop-ara-tam"><Search aria-hidden /><input className="inp" aria-label="Üye ara" value={ara} onChange={(e) => setAra(e.target.value)} placeholder="Ad, üye no veya köy" /></div>
        {pasifSay > 0 && <Anahtar etiket={`Ayrılan üyeleri de göster (${pasifSay})`} acik={pasif} onChange={setPasif} />}
        <div className="menu koop-uyeler">{L.map((u) => (
          <button key={u.id} onClick={() => setSec(u)} className={u.aktif ? '' : 'pasif'}>
            <span className="koop-no">{u.no}</span>
            <span><span className="mt">{u.ad}</span><br /><span className="ms2">{[u.koy, u.telefon].filter(Boolean).join(' • ') || '—'}</span></span>
            <span className="koop-sag"><b className="num">{nf(ay.get(u.id) ?? 0, 1)} kg</b>{!u.aktif ? <Badge ton="warn">Ayrıldı</Badge> : u.bagli ? <Badge ton="ok" icon={Link2}>Bağlı</Badge> : null}</span>
          </button>))}</div>
        <p className="muted koop-ipucu">Kilo: {ayAd(T)} toplamı.</p>
      </>}
      <BottomSheet open={!!sec} title={sec?.ad ?? ''} onClose={() => setSec(null)}>
        {sec && <UyeDetay u={uyeler.find((x) => x.id === sec.id) ?? sec} sut={sut} gecmis={gecmis} itirazlar={itirazlar} duzenle={() => { setForm(uyeler.find((x) => x.id === sec.id) ?? sec); setSec(null); }} />}
      </BottomSheet>
      <BottomSheet open={!!form} title={form === 'yeni' ? 'Üye ekle' : 'Üyeyi düzenle'} onClose={() => setForm(null)}>
        {form && <UyeFormu key={form === 'yeni' ? 'yeni' : form.id} u={form === 'yeni' ? null : form} sonNo={Math.max(100, ...uyeler.map((u) => Number(u.no) || 0))}
          kaydet={async (g) => { const h = await uyeKaydet(g); if (h) return h; setForm(null); toast(g.id ? `${g.ad} güncellendi` : `${g.ad} eklendi`); return null; }} />}
      </BottomSheet>
      <BottomSheet open={toplu} title="Excel'den üye ekle" onClose={() => setToplu(false)}>
        {toplu && <TopluEkle kapat={(m) => { setToplu(false); if (m) toast(m); }} demo={demo} />}
      </BottomSheet>
    </>
  );
}

function UyeDetay({ u, sut, gecmis, itirazlar, duzenle }: { u: KoopUye; sut: KoopSut[]; gecmis: KoopGecmis[] | null; itirazlar: KoopItiraz[] | null; duzenle: () => void }) {
  const T = today();
  const duz = useMemo(() => duzeltilenler((gecmis ?? []).filter((g) => g.uyeId === u.id)), [gecmis, u.id]);
  const [acik, setAcik] = useState<string | null>(null);
  const m = useMemo(() => new Map(sut.filter((s) => s.uyeId === u.id).map((s) => [s.tarih, s.kg])), [sut, u.id]);
  const son30 = Array.from({ length: 30 }, (_, i) => isoD(addDays(T, i - 29)));
  const ayBas = new Date(T.getFullYear(), T.getMonth(), 1), gAy = new Date(T.getFullYear(), T.getMonth() - 1, 1);
  const topla = (a: Date, b: Date) => { let t = 0, g = 0; for (let d = a; d <= b; d = addDays(d, 1)) { const k = m.get(isoD(d)); if (k) { t += k; g++; } } return { t, g }; };
  const bu = topla(ayBas, T), gecen = topla(gAy, addDays(ayBas, -1));
  const gun = Array.from({ length: 14 }, (_, i) => isoD(addDays(T, -i)));
  return (
    <div className="form">
      <div className="koop-detay-ust"><Badge ton="earth">Üye {u.no}</Badge>{u.koy && <Badge>{u.koy}</Badge>}{u.telefon && <Badge>{u.telefon}</Badge>}
        {!u.aktif ? <Badge ton="warn">Ayrıldı</Badge> : u.bagli ? <Badge ton="ok" icon={Link2}>Agrovia'da bağlı</Badge> : null}</div>
      {!u.bagli && <Note icon={KeyRound}>Davet kodu: <b className="num koop-kod">{u.davetKodu}</b><br />Kodu üyeye verin: kendi Agrovia'sında Ayarlar → Kooperatifim'e yazınca bağlanır ve girdiğiniz süt onun uygulamasında görünür.</Note>}
      <div className="ozet num koop-uye-ozet">
        <div><span>{ayAd(T)}</span><b>{nf(bu.t, 1)} kg</b><small className="muted">{bu.g} gün{bu.g ? ` • ort. ${nf(bu.t / bu.g, 1)} kg` : ''}</small></div>
        <div><span>{ayAd(gAy)}</span><b>{nf(gecen.t, 1)} kg</b><small className="muted">{gecen.g} gün{gecen.g ? ` • ort. ${nf(gecen.t / gecen.g, 1)} kg` : ''}</small></div>
      </div>
      {m.size > 0 && <XYChart etiket={`${u.ad} – son 30 gün süt`} xEtiketleri={son30.map((d) => fmtDs(new Date(d)))} yBicim={(v) => nf(v)} sifirdan yukseklik={150}
        seriler={[{ ad: 'Süt', renk: '--s-total', veri: son30.map((d) => m.get(d) ?? 0), tip: 'sutun' }]}
        ipucu={(i) => <><b>{fmtD(new Date(son30[i]))}</b><br />{m.has(son30[i]) ? nf(m.get(son30[i])!, 1) + ' kg' : 'Kayıt yok'}</>} />}
      <table className="sut-gecmis num"><thead><tr><th>Son 14 gün</th><th>Süt (kg)</th></tr></thead>
        <tbody>{gun.map((g) => { const d = duz.get(gunAnahtar(u.id, g)); return [
          <tr key={g}><td>{fmtD(new Date(g))}</td><td className={m.has(g) ? '' : 'eksik'}><span className="koop-kg-hucre">{d && <GecmisDugmesi etiket={`${fmtD(new Date(g))} kaydının geçmişi`} onClick={() => setAcik(acik === g ? null : g)} />}{m.has(g) ? nf(m.get(g)!, 1) : '–'}</span></td></tr>,
          acik === g && d ? <tr key={g + 'g'} className="koop-gecmis-satir"><td colSpan={2}><GecmisListesi kooperatif gecmis={d} itirazlar={(itirazlar ?? []).filter((i) => i.uyeId === u.id && i.tarih === g)} /></td></tr> : null]; })}</tbody></table>
      <button className="btn block" onClick={duzenle}><Pencil aria-hidden />Bilgilerini düzenle</button>
    </div>
  );
}

function UyeFormu({ u, sonNo, kaydet }: { u: KoopUye | null; sonNo: number; kaydet: (g: UyeGirdi) => Promise<string | null> }) {
  const [no, setNo] = useState(u?.no ?? String(sonNo + 1));
  const [ad, setAd] = useState(u?.ad ?? '');
  const [tel, setTel] = useState(u?.telefon ?? '');
  const [koy, setKoy] = useState(u?.koy ?? '');
  const [aktif, setAktif] = useState(u?.aktif ?? true);
  const [hata, setHata] = useState<{ no?: string; ad?: string; genel?: string }>({});
  const [bekle, setBekle] = useState(false);
  return (
    <form className="form" noValidate onSubmit={async (e) => {
      e.preventDefault();
      const h = { no: !no.trim() ? 'Üye no yazın.' : no.trim().length > 20 ? 'En çok 20 karakter.' : undefined, ad: ad.trim().length < 2 ? 'Ad soyad yazın.' : undefined };
      if (h.no || h.ad) return setHata(h);
      setBekle(true); const r = await kaydet({ id: u?.id, no, ad, telefon: tel, koy, aktif }); setBekle(false);
      if (r) setHata(/üye no/i.test(r) ? { no: r } : { genel: r });
    }}>
      <MetinAlani etiket="Üye no" deger={no} onChange={(v) => { setNo(v); setHata({}); }} hata={hata.no} />
      <MetinAlani etiket="Ad soyad" deger={ad} onChange={(v) => { setAd(v); setHata({}); }} hata={hata.ad} otomatikOdak={!u} />
      <MetinAlani etiket="Telefon (isteğe bağlı)" deger={tel} onChange={setTel} />
      <MetinAlani etiket="Köy / mahalle (isteğe bağlı)" deger={koy} onChange={setKoy} />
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
