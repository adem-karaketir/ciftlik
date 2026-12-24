/**
 * Yönetim paneli (Sürüm 3.64): yalnız platform yöneticisi (uygulamanın sahibi) girer.
 * Giriş ekranının altındaki "Yönetim girişi" ile açılır (/yonetim/giris). Asıl kilit veritabanındadır:
 * her bilgi platform_yonetici_mi() denetiminden sonra gelir; başkası adresi bilse de bir şey göremez.
 * Bölümler: Özet (sayılar, aylık kayıt grafiği), İşletmeler (abonelik), Duyurular (tüm kullanıcılara mesaj).
 * İşletmelerin kendi kayıtları (süt, para, hayvan ayrıntısı) burada GÖRÜNMEZ.
 */
import { useCallback, useEffect, useState } from 'react';
import { OnayHost } from '../components/Onay';
import { Navigate, NavLink, Outlet, Route, Routes, useNavigate, useOutletContext } from 'react-router-dom';
import { Activity, BarChart3, Building2, Check, Copy, FlaskConical, LogOut, Megaphone, MessageCircle, MessageSquareWarning, PawPrint, Pencil, RefreshCw, Send, Settings, Share2, ShieldAlert, Store, Users } from 'lucide-react';
import { MARKA, useApp } from '../state/AppContext';
import { supabase } from '../lib/supabase';
import { hataMesaji } from '../data/yaz';
import { addDays, fmtD, nf, today } from '../lib/format';
import { Badge, Card, EmptyState, Note, Segmented } from '../components/ui';
import { Anahtar, MetinAlani, TarihAlani } from '../components/form';
import { KOOP_EK } from '../data/koopKaynak';
import { koopDavetMetni } from '../domain/kooperatif';
import { BottomSheet } from '../components/BottomSheet';
import { ToastHost } from '../components/Toast';
import { XYChart } from '../components/charts/XYChart';
import { paketCevir, PAKETLER_BASLANGIC, type Paket } from '../domain/abonelik';
import { YonetimAsistan } from './YonetimAsistan';
import { PlatformIsletmeler } from './Platform';
import { YonetimSorunlar } from './YonetimSorunlar';
import { IkiAdimKarti, KodEkrani } from './YonetimIkiAdim';
import { yoneticiDurumu, type YoneticiDurum } from '../data/ikiAdim';
import { betaAyarla, destekAyarla, destekGetir, numaraGoster, waBag, type Destek } from '../lib/destek';

export const YONETIM_EK = 'Yönetim eki (SQL) henüz çalıştırılmamış. Supabase SQL Editor\'de 20261229000001_yonetim.sql dosyasını çalıştırın.';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ekHatasi = (e: any) => (e?.code === 'PGRST202' || e?.code === 'PGRST205' ? YONETIM_EK : hataMesaji(e));

interface Baglam { paketler: Paket[]; durum: YoneticiDurum; durumSor: () => Promise<void> }

/** /yonetim/* altındaki bölümler (App.tsx bu dosyayı yalnız açıldığında yükler) */
export default function Yonetim() {
  return (
    <Routes>
      <Route element={<YonetimKabuk />}>
        <Route index element={<YonetimOzet />} />
        <Route path="isletmeler" element={<YonetimIsletmeler />} />
        <Route path="sorunlar" element={<YonetimSorunlar />} />
        <Route path="duyurular" element={<YonetimDuyurular />} />
        <Route path="kooperatifler" element={<YonetimKooperatifler />} />
        <Route path="ayarlar" element={<YonetimAyarlar />} />
        <Route path="*" element={<Navigate to="/yonetim" replace />} />
      </Route>
    </Routes>
  );
}

/** Oturum + yönetici denetimi + panel düzeni */
export function YonetimKabuk() {
  const { oturum, oturumHazir, sifreGerekli, cikisYap } = useApp();
  const nav = useNavigate();
  const [durum, setDurum] = useState<'bekle' | YoneticiDurum>('bekle');
  const [paketler, setPaketler] = useState<Paket[]>(PAKETLER_BASLANGIC);
  const sor = useCallback(async () => { setDurum(await yoneticiDurumu().catch(() => 'hata' as const)); }, []);
  useEffect(() => {
    if (!oturum || oturum.demo || !supabase) return;
    const sb = supabase;
    void sor();
    void sb.from('plans').select('*').order('sira').then(({ data, error }) => { if (!error && data?.length) setPaketler(data.map(paketCevir)); });
  }, [oturum, sor]);

  if (!oturumHazir) return <div className="iskelet" aria-busy="true"><div className="isk isk-hero" /></div>;
  if (sifreGerekli) return <Navigate to="/sifre-belirle" replace />;
  if (!oturum) return <Navigate to="/yonetim/giris" replace />;
  const cikis = () => { cikisYap(); nav('/yonetim/giris', { replace: true }); };

  const engel = oturum.demo || !supabase ? { b: 'Deneme modunda yönetim paneli yok', t: 'Yönetim paneli yalnız gerçek sunucuya bağlı sitede çalışır.' }
    : durum === 'hayir' ? { b: 'Bu hesabın yönetim yetkisi yok', t: 'Yönetim paneli yalnız uygulamanın sahibine açıktır. Çiftliğinizi yönetmek için uygulamaya geçin.' }
    : durum === 'ek-yok' ? { b: 'Yönetim henüz kurulmadı', t: 'Supabase SQL Editor\'de önce 20261226000001_abonelik.sql dosyasını, sonra platform_kurucu_ayarla komutunu çalıştırın.' }
    : durum === 'hata' ? { b: 'Bağlantı kurulamadı', t: 'Yönetim yetkiniz şu an sorulamadı. İnternetinizi kontrol edip yeniden deneyin.' }
    : null;
  if (engel) return (
    <main className="login giris-sahne"><div className="login-card">
      <EmptyState icon={ShieldAlert} title={engel.b} text={engel.t} />
      <div className="form">{durum === 'hata' && <button className="btn block primary" onClick={() => { setDurum('bekle'); void sor(); }}><RefreshCw aria-hidden />Yeniden dene</button>}
        <button className={'btn block' + (durum === 'hata' ? '' : ' primary')} onClick={() => nav('/', { replace: true })}>Uygulamaya git</button>
        <button className="btn block" onClick={cikis}><LogOut aria-hidden />Çıkış yap</button></div>
    </div></main>
  );
  if (durum === 'bekle') return <div className="iskelet" aria-busy="true"><div className="isk isk-hero" /></div>;

  // Sürüm 5.8: telefon eşleştirilmişse kod girilmeden panel açılmaz (kilit veritabanında; bu yalnız ekranı)
  if (durum === 'kod') return <><KodEkrani tamam={() => void sor()} cikis={cikis} /><ToastHost /></>;

  return (
    <div className="yonetim">
      <header className="yonetim-ust">
        <div className="yonetim-marka"><img src={MARKA.amblem} alt="" width={36} height={36} /><b>{MARKA.ad}</b><Badge ton="earth">Yönetim</Badge></div>
        <nav className="yonetim-sekme" aria-label="Yönetim bölümleri">
          <NavLink to="/yonetim" end><BarChart3 aria-hidden />Özet</NavLink>
          <NavLink to="/yonetim/isletmeler"><Store aria-hidden />İşletmeler</NavLink>
          <NavLink to="/yonetim/sorunlar"><MessageSquareWarning aria-hidden />Sorunlar</NavLink>
          <NavLink to="/yonetim/duyurular"><Megaphone aria-hidden />Duyurular</NavLink>
          <NavLink to="/yonetim/kooperatifler"><Building2 aria-hidden />Kooperatifler</NavLink>
          <NavLink to="/yonetim/ayarlar"><Settings aria-hidden />Ayarlar</NavLink>
        </nav>
        <div className="yonetim-sag">
          <button className="btn sm" onClick={() => nav('/')}>Uygulamaya git</button>
          <button className="icon-btn" aria-label="Çıkış yap" onClick={cikis}><LogOut aria-hidden /></button>
        </div>
      </header>
      <main className="yonetim-icerik" id="main">
        {durum === 'kur' && <Note ton="warn" icon={ShieldAlert}>Panel şu an yalnız şifreyle açılıyor. <NavLink to="/yonetim/ayarlar">Ayarlar'dan telefonunuzu eşleştirin</NavLink>; şifreniz başkasının eline geçse bile panel açılmaz.</Note>}
        <Outlet context={{ paketler, durum, durumSor: sor } satisfies Baglam} /></main>
      <ToastHost />
      <OnayHost />
    </div>
  );
}

const usePaketler = () => useOutletContext<Baglam>().paketler;
export function YonetimIsletmeler() { return <PlatformIsletmeler paketler={usePaketler()} />; }

interface Ozet {
  isletme: number; kullanici: number; sahip: number; hayvan: number; yeni_kullanici_7: number; yeni_kullanici_30: number; yeni_isletme_7: number; yeni_isletme_30: number;
  aktif_1: number; aktif_7: number; aktif_30: number; abonelik: Record<string, number>; aylik: { ay: string; kullanici: number; isletme: number }[];
}
const AB_AD: [string, string, 'info' | 'ok' | 'warn' | 'danger' | 'earth'][] = [['beta', 'Beta (ücretsiz)', 'ok'], ['deneme', 'Deneme', 'info'], ['aktif', 'Ücretli (aktif)', 'ok'], ['gecikmede', 'Ödeme gecikmede', 'warn'], ['sona_erdi', 'Salt okunur', 'danger'], ['kurucu', 'Kurucu', 'earth']];
const ayEt = (s: string) => new Date(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, 1);

function Kutu({ l, v, alt, I }: { l: string; v: number; alt?: string; I: typeof Users }) {
  return <div className="stat"><span className="lbl"><I aria-hidden />{l}</span><span className="val">{nf(v)}</span>{alt && <span className="muted">{alt}</span>}</div>;
}

export function YonetimOzet() {
  const [o, setO] = useState<Ozet | null>(null);
  const [hata, setHata] = useState('');
  const yukle = useCallback(async () => {
    if (!supabase) return;
    setHata('');
    const { data, error } = await supabase.rpc('platform_ozet');
    if (error) { setHata(ekHatasi(error)); return; }
    setO(data as Ozet);
  }, []);
  useEffect(() => { void yukle(); }, [yukle]);
  return (
    <>
      <div className="page-title"><h1 style={{ flex: 1 }}>Özet</h1>
        <button className="icon-btn" aria-label="Yenile" onClick={() => { setO(null); void yukle(); }}><RefreshCw aria-hidden /></button></div>
      {hata ? <Note ton="warn" icon={ShieldAlert}>{hata}</Note> : !o ? <p className="muted">Yükleniyor…</p> : <>
        <div className="yonetim-kutular">
          <Kutu I={Store} l="İşletme" v={o.isletme} alt={`Son 30 günde +${nf(o.yeni_isletme_30)}`} />
          <Kutu I={Users} l="Kullanıcı" v={o.kullanici} alt={`${nf(o.sahip)} işletme sahibi`} />
          <Kutu I={Activity} l="Son 7 günde kullanan" v={o.aktif_7} alt={`Bugün ${nf(o.aktif_1)} • 30 günde ${nf(o.aktif_30)}`} />
          <Kutu I={PawPrint} l="Takip edilen hayvan" v={o.hayvan} alt="Örnek hayvanlar hariç" />
        </div>
        <div className="yonetim-iki">
          <Card title="Yeni kayıtlar" icon={Users}>
            <table className="sut-gecmis num"><thead><tr><th></th><th>Son 7 gün</th><th>Son 30 gün</th></tr></thead>
              <tbody><tr><td>Kullanıcı</td><td>{nf(o.yeni_kullanici_7)}</td><td>{nf(o.yeni_kullanici_30)}</td></tr>
                <tr><td>İşletme</td><td>{nf(o.yeni_isletme_7)}</td><td>{nf(o.yeni_isletme_30)}</td></tr></tbody></table>
          </Card>
          <Card title="Abonelikler" icon={Store}>
            <div className="yonetim-abone">{AB_AD.map(([k, ad, ton]) => <div key={k}><Badge ton={ton}>{ad}</Badge><b>{nf(o.abonelik[k] ?? 0)}</b></div>)}</div>
          </Card>
        </div>
        <Card title="Aylık yeni kayıtlar (son 12 ay)" icon={BarChart3}>
          <XYChart etiket="Aylık yeni kullanıcı ve işletme" xEtiketleri={o.aylik.map((x) => ayEt(x.ay).toLocaleDateString('tr-TR', { month: 'short' }))} yBicim={(v) => nf(v)} tamSayi sifirdan lejant
            seriler={[{ ad: 'Kullanıcı', renk: '--s-total', veri: o.aylik.map((x) => x.kullanici), tip: 'sutun' }, { ad: 'İşletme', renk: '--s-sold', veri: o.aylik.map((x) => x.isletme), tip: 'sutun' }]}
            ipucu={(i) => <><b>{ayEt(o.aylik[i].ay).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}</b><br />Kullanıcı: {nf(o.aylik[i].kullanici)}<br />İşletme: {nf(o.aylik[i].isletme)}</>} />
        </Card>
        <p className="muted">"Kullanan": o dönemde giriş yapan veya uygulamayı açık tutan kullanıcı. Çıkarılan kullanıcılar sayılmaz. İşletmelerin kayıtları bu panelde görünmez.</p>
      </>}
    </>
  );
}

interface Duyuru { id: string; baslik: string; metin: string; hedef: 'herkes' | 'sahipler'; ton: 'bilgi' | 'onemli'; baslangic: Date; bitis?: Date; aktif: boolean; hedefSayi: number; okuyan: number }
const HEDEF_AD = { herkes: 'Tüm kullanıcılar', sahipler: 'Yalnız işletme sahipleri' };

export function YonetimDuyurular() {
  const app = useApp();
  const [L, setL] = useState<Duyuru[] | null>(null);
  const [hata, setHata] = useState('');
  const [form, setForm] = useState<Duyuru | 'yeni' | null>(null);
  const yukle = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('platform_duyurular');
    if (error) { setHata(ekHatasi(error)); setL([]); return; }
    setHata('');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    setL(((data ?? []) as any[]).map((r) => ({ id: r.id, baslik: r.baslik, metin: r.metin, hedef: r.hedef, ton: r.ton, baslangic: new Date(r.baslangic), bitis: r.bitis ? new Date(r.bitis) : undefined,
      aktif: !!r.aktif, hedefSayi: Number(r.hedef_sayi ?? 0), okuyan: Number(r.okuyan ?? 0) })));
  }, []);
  useEffect(() => { void yukle(); }, [yukle]);
  const durumDegis = async (d: Duyuru) => {
    if (!supabase) return;
    const { error } = await supabase.rpc('platform_duyuru_durum', { p_id: d.id, p_aktif: !d.aktif });
    if (error) { app.toast(ekHatasi(error)); return; }
    app.toast(d.aktif ? 'Duyuru yayından kaldırıldı' : 'Duyuru yeniden yayında'); void yukle();
  };
  const yayinda = (d: Duyuru) => d.aktif && (!d.bitis || d.bitis > new Date());
  return (
    <>
      <div className="page-title"><h1 style={{ flex: 1 }}>Duyurular</h1>
        <button className="btn primary sm" onClick={() => setForm('yeni')} disabled={!!hata}><Megaphone aria-hidden />Yeni duyuru</button></div>
      <p className="muted" style={{ marginTop: 0 }}>Yazdığınız duyuru, kullanıcılar uygulamayı açtığında sayfanın üstünde görünür. "Tamam"a basan bir daha görmez.</p>
      {hata && <Note ton="warn" icon={ShieldAlert}>{hata}</Note>}
      {L == null ? <p className="muted">Yükleniyor…</p> : !L.length && !hata ? <EmptyState icon={Megaphone} title="Henüz duyuru yok" text="Yeni bir özellik ya da önemli bir bilgi için ilk duyurunuzu yazın." /> : (
        <div className="yonetim-duyurular">
          {L.map((d) => (
            <div key={d.id} className={`card duyuru-kart${yayinda(d) ? '' : ' soluk'}`}>
              <div className="duyuru-ust"><b>{d.baslik}</b>
                <Badge ton={yayinda(d) ? 'ok' : 'neutral'}>{yayinda(d) ? 'Yayında' : d.aktif ? 'Süresi doldu' : 'Kaldırıldı'}</Badge>
                {d.ton === 'onemli' && <Badge ton="warn">Önemli</Badge>}</div>
              <p className="duyuru-metin">{d.metin}</p>
              <div className="muted">{HEDEF_AD[d.hedef]} • {fmtD(d.baslangic)}{d.bitis ? ` – ${fmtD(d.bitis)}` : ''} • {nf(d.okuyan)} / {nf(d.hedefSayi)} kişi okudu</div>
              <div className="hizli-btn" style={{ marginTop: 8 }}>
                <button className="btn sm" onClick={() => setForm(d)}><Pencil aria-hidden />Düzelt</button>
                <button className="btn sm" onClick={() => void durumDegis(d)}>{d.aktif ? 'Yayından kaldır' : 'Yeniden yayınla'}</button>
              </div>
            </div>
          ))}
        </div>
      )}
      <BottomSheet open={!!form} title={form === 'yeni' ? 'Yeni duyuru' : 'Duyuruyu düzelt'} onClose={() => setForm(null)}>
        {form && <DuyuruFormu d={form === 'yeni' ? null : form} kapat={(m) => { setForm(null); if (m) { app.toast(m); void yukle(); } }} />}
      </BottomSheet>
    </>
  );
}

function DuyuruFormu({ d, kapat }: { d: Duyuru | null; kapat: (mesaj?: string) => void }) {
  const [baslik, setBaslik] = useState(d?.baslik ?? '');
  const [metin, setMetin] = useState(d?.metin ?? '');
  const [hedef, setHedef] = useState<Duyuru['hedef']>(d?.hedef ?? 'herkes');
  const [ton, setTon] = useState<Duyuru['ton']>(d?.ton ?? 'bilgi');
  const [sureli, setSureli] = useState<'suresiz' | 'sureli'>(d?.bitis ? 'sureli' : 'suresiz');
  const [bitis, setBitis] = useState<Date>(d?.bitis ?? addDays(today(), 14));
  const [k, setK] = useState(false);
  const [hata, setHata] = useState('');
  const kaydet = async () => {
    if (!supabase) return;
    if (baslik.trim().length < 2 || baslik.trim().length > 80) return setHata('Başlık 2–80 karakter olmalı.');
    if (metin.trim().length < 2 || metin.trim().length > 1000) return setHata('Metin 2–1000 karakter olmalı.');
    setK(true);
    const son = sureli === 'sureli' ? new Date(bitis.getFullYear(), bitis.getMonth(), bitis.getDate(), 23, 59, 59).toISOString() : null;
    const { error } = await supabase.rpc('platform_duyuru_kaydet', { p_id: d?.id ?? null, p_baslik: baslik.trim(), p_metin: metin.trim(), p_hedef: hedef, p_ton: ton, p_bitis: son });
    setK(false);
    if (error) return setHata(ekHatasi(error));
    kapat(d ? 'Duyuru güncellendi' : 'Duyuru yayınlandı');
  };
  return (
    <div className="form">
      <MetinAlani etiket="Başlık" deger={baslik} onChange={(v) => { setBaslik(v); setHata(''); }} yerTutucu="Örn. Yeni özellik: profil fotoğrafı" />
      <MetinAlani etiket="Metin" deger={metin} onChange={(v) => { setMetin(v); setHata(''); }} cokSatir ipucu={`${metin.trim().length} / 1000`} />
      <Segmented label="Kime" value={hedef} onChange={setHedef} options={[{ v: 'herkes', l: HEDEF_AD.herkes }, { v: 'sahipler', l: 'İşletme sahipleri' }]} />
      <Segmented label="Görünüm" value={ton} onChange={setTon} options={[{ v: 'bilgi', l: 'Bilgi' }, { v: 'onemli', l: 'Önemli' }]} />
      <Segmented label="Süre" value={sureli} onChange={setSureli} options={[{ v: 'suresiz', l: 'Kaldırana kadar' }, { v: 'sureli', l: 'Bitiş tarihi var' }]} />
      {sureli === 'sureli' && <TarihAlani etiket="Bitiş tarihi" deger={bitis} onChange={setBitis} min={addDays(today(), 1)} max={null} />}
      <div className="duyuru-onizleme"><span className="muted">Kullanıcılar böyle görecek:</span>
        <div className={`duyuru-serit ${ton}`}><Megaphone aria-hidden /><div><b>{baslik.trim() || 'Başlık'}</b><p>{metin.trim() || 'Metin'}</p></div></div></div>
      {hata && <p className="err" role="alert">{hata}</p>}
      <button className="btn primary block" onClick={kaydet} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : d ? 'Kaydet' : 'Yayınla'}</button>
    </div>
  );
}

// ---------------- Kooperatifler (Sürüm 3.75) ----------------
interface KoopSatir { id: string; ad: string; il: string; ilce: string; aktif: boolean; olusturma: Date; eposta: string; girdi: boolean; uye: number; bagli: number; sonAlim?: Date }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const koopEkHatasi = (e: any) => (e?.code === 'PGRST202' || e?.code === 'PGRST205' ? KOOP_EK : e?.code === '22023' ? String(e.message) : hataMesaji(e));

export function YonetimKooperatifler() {
  const app = useApp();
  const [L, setL] = useState<KoopSatir[] | null>(null);
  const [hata, setHata] = useState('');
  const [form, setForm] = useState<KoopSatir | 'yeni' | null>(null);
  const [davet, setDavet] = useState<KoopSatir | null>(null);
  const yukle = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('platform_kooperatifler');
    if (error) { setHata(koopEkHatasi(error)); setL([]); return; }
    setHata('');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    setL(((data ?? []) as any[]).map((r) => ({ id: r.id, ad: r.ad, il: r.il ?? '', ilce: r.ilce ?? '', aktif: !!r.aktif, olusturma: new Date(r.olusturma), eposta: r.yonetici_eposta ?? '',
      girdi: !!r.giris_yapti, uye: Number(r.uye ?? 0), bagli: Number(r.bagli ?? 0), sonAlim: r.son_alim ? new Date(r.son_alim) : undefined })));
  }, []);
  useEffect(() => { void yukle(); }, [yukle]);
  return (
    <>
      <div className="page-title"><h1 style={{ flex: 1 }}>Kooperatifler</h1>
        <button className="btn primary sm" onClick={() => setForm('yeni')} disabled={!!hata}><Building2 aria-hidden />Kooperatif ekle</button></div>
      <p className="muted" style={{ marginTop: 0 }}>Kooperatifi ekleyip yöneticisinin e-postasını yazın. Yönetici aynı e-postayla "Hesap oluşturun" ile hesap açıp e-postasını onaylayınca, girişte doğrudan kooperatif paneli açılır.</p>
      {hata && <Note ton="warn" icon={ShieldAlert}>{hata}</Note>}
      {L == null ? <p className="muted">Yükleniyor…</p> : !L.length && !hata ? <EmptyState icon={Building2} title="Henüz kooperatif yok" text="İlk kooperatifi ekleyin; yöneticisi giriş yapınca üyelerini ve süt alımını girmeye başlar." /> : (
        <div className="yonetim-duyurular">
          {L.map((k) => (
            <div key={k.id} className={`card duyuru-kart${k.aktif ? '' : ' soluk'}`}>
              <div className="duyuru-ust"><b>{k.ad}</b>
                <Badge ton={!k.aktif ? 'neutral' : k.girdi ? 'ok' : 'warn'}>{!k.aktif ? 'Kapalı' : k.girdi ? 'Yönetici giriş yaptı' : 'Yönetici henüz girmedi'}</Badge></div>
              <div className="muted">{[k.ilce, k.il].filter(Boolean).join(' / ') || '—'} • Yönetici: {k.eposta || '—'}</div>
              <div className="muted">{nf(k.uye)} üye{k.bagli ? ` (${nf(k.bagli)} bağlı)` : ''} • Son süt alımı: {k.sonAlim ? fmtD(k.sonAlim) : 'yok'} • Eklendi: {fmtD(k.olusturma)}</div>
              <div className="hizli-btn" style={{ marginTop: 8 }}><button className="btn sm" onClick={() => setForm(k)}><Pencil aria-hidden />Düzelt</button>
                {k.aktif && k.eposta && <button className="btn sm" onClick={() => setDavet(k)}><Send aria-hidden />Davet mesajı</button>}</div>
            </div>
          ))}
        </div>
      )}
      <BottomSheet open={!!form} title={form === 'yeni' ? 'Kooperatif ekle' : 'Kooperatifi düzelt'} onClose={() => setForm(null)}>
        {form && <KoopFormu k={form === 'yeni' ? null : form} kapat={(m) => { setForm(null); if (m) { app.toast(m); void yukle(); } }} />}
      </BottomSheet>
      <BottomSheet open={!!davet} title="Yöneticiye davet mesajı" onClose={() => setDavet(null)}>
        {davet && <KoopDavet k={davet} />}
      </BottomSheet>
    </>
  );
}

function KoopDavet({ k }: { k: KoopSatir }) {
  const app = useApp();
  const metin = koopDavetMetni(k, window.location.origin, app.uygulamaAdi);
  const kopyala = async () => { try { await navigator.clipboard.writeText(metin); app.toast('Davet mesajı kopyalandı'); } catch { app.toast('Kopyalanamadı; mesajı seçip elle kopyalayın'); } };
  const paylas = typeof navigator !== 'undefined' && 'share' in navigator;
  return (
    <div className="form">
      <p className="muted" style={{ margin: 0 }}>Agrovia otomatik e-posta göndermez. Bu mesajı yöneticiye WhatsApp veya SMS ile gönderin.</p>
      <textarea className="inp metin koop-davet-metin" readOnly rows={9} value={metin} aria-label="Davet mesajı" onFocus={(e) => e.currentTarget.select()} />
      <a className="btn primary block" href={`https://wa.me/?text=${encodeURIComponent(metin)}`} target="_blank" rel="noreferrer"><MessageCircle aria-hidden />WhatsApp ile gönder</a>
      <div className="grid2">
        <button type="button" className="btn block" onClick={kopyala}><Copy aria-hidden />Kopyala</button>
        {paylas && <button type="button" className="btn block" onClick={() => { navigator.share({ text: metin }).catch(() => undefined); }}><Share2 aria-hidden />Paylaş</button>}
      </div>
    </div>
  );
}

function KoopFormu({ k, kapat }: { k: KoopSatir | null; kapat: (mesaj?: string) => void }) {
  const [ad, setAd] = useState(k?.ad ?? '');
  const [il, setIl] = useState(k?.il ?? '');
  const [ilce, setIlce] = useState(k?.ilce ?? '');
  const [eposta, setEposta] = useState(k?.eposta ?? '');
  const [aktif, setAktif] = useState(k?.aktif ?? true);
  const [bekle, setBekle] = useState(false);
  const [hata, setHata] = useState('');
  const kaydet = async () => {
    if (!supabase) return;
    if (ad.trim().length < 3) return setHata('Kooperatifin adını yazın.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(eposta.trim())) return setHata('Yöneticinin geçerli e-posta adresini yazın.');
    setBekle(true);
    const { error } = await supabase.rpc('platform_kooperatif_kaydet', { p_id: k?.id ?? null, p_ad: ad.trim(), p_il: il.trim(), p_ilce: ilce.trim(), p_eposta: eposta.trim(), p_aktif: aktif });
    setBekle(false);
    if (error) return setHata(koopEkHatasi(error));
    kapat(k ? 'Kooperatif güncellendi' : 'Kooperatif eklendi. "Davet mesajı" ile yöneticiye gönderebilirsiniz.');
  };
  return (
    <div className="form">
      <MetinAlani etiket="Kooperatifin adı" deger={ad} onChange={(v) => { setAd(v); setHata(''); }} yerTutucu="Örn. Yeşilova Tarımsal Kalkınma Kooperatifi" />
      <MetinAlani etiket="İl" deger={il} onChange={setIl} />
      <MetinAlani etiket="İlçe" deger={ilce} onChange={setIlce} />
      <div className="field"><label htmlFor="k_eposta">Yöneticinin e-postası</label>
        <input id="k_eposta" className="inp" type="email" inputMode="email" autoComplete="off" value={eposta} onChange={(e) => { setEposta(e.target.value); setHata(''); }} />
        <span className="hint">Kooperatif paneline bu e-postayla açılan ve onaylanan hesap girer. Değiştirirseniz eski e-posta artık giremez.</span></div>
      {k && <Anahtar etiket="Kooperatif açık" alt="Kapatırsanız yetkilileri panele giremez; kayıtlar silinmez." acik={aktif} onChange={setAktif} />}
      {hata && <p className="err" role="alert">{hata}</p>}
      <button className="btn primary block" onClick={kaydet} disabled={bekle}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : k ? 'Kaydet' : 'Kooperatifi ekle'}</button>
    </div>
  );
}

/** Sürüm 4.19: destek hattı (WhatsApp numarası ve çalışma saatleri); boş bırakılırsa düğmeler görünmez */
function YonetimAyarlar() {
  const { durum, durumSor } = useOutletContext<Baglam>();
  const { toast } = useApp();
  const [d, setD] = useState<Destek | null>(null);
  const [no, setNo] = useState('');
  const [saat, setSaat] = useState('');
  const [bekle, setBekle] = useState(false);
  const [hata, setHata] = useState('');
  useEffect(() => { void destekGetir(true).then((x) => { setD(x); setNo(x.whatsapp ? numaraGoster(x.whatsapp) : ''); setSaat(x.saatler ?? ''); }); }, []);
  const kaydet = async () => {
    setBekle(true); setHata('');
    try { const x = await destekAyarla(no, saat); setD(x); setNo(x.whatsapp ? numaraGoster(x.whatsapp) : ''); toast(x.whatsapp ? 'Destek hattı kaydedildi' : 'Destek hattı kaldırıldı; düğmeler görünmeyecek'); }
    catch (e) { const m = String((e as { message?: string })?.message ?? ''); setHata(/ülke kodu|yalnız platform/.test(m) ? m : /could not find|does not exist/i.test(m) ? 'Önce Supabase\'te 20270121000001_whatsapp_destek.sql (53. dosya) çalıştırılmalı.' : 'Kaydedilemedi. Biraz sonra tekrar deneyin.'); }
    finally { setBekle(false); }
  };
  return (
    <>
      <div className="page-title"><h1>Ayarlar</h1></div>
      {durum !== 'eski' && <IkiAdimKarti degisti={() => void durumSor()} />}
      <Card title="WhatsApp destek hattı" icon={MessageCircle}>
        <div className="form">
          <p className="muted" style={{ margin: 0 }}>Numara yazılınca giriş sayfasında, yardım panellerinde, kooperatif yardımında ve tanıtım sitesinde "WhatsApp'tan yazın" düğmesi görünür. Boş bırakıp kaydederseniz düğmeler kalkar.</p>
          <MetinAlani etiket="WhatsApp numarası" deger={no} onChange={(v) => { setNo(v); setHata(''); }} ipucu="Ör. 0532 123 45 67" hata={hata || undefined} />
          <MetinAlani etiket="Destek saatleri (isteğe bağlı)" deger={saat} onChange={setSaat} ipucu="Ör. Hafta içi 09.00–18.00" />
          <button className="btn block primary" disabled={bekle || d === null} onClick={kaydet}>{bekle ? 'Kaydediliyor…' : 'Kaydet'}</button>
          {d?.whatsapp && <a className="btn block wa-btn" href={waBag(d.whatsapp, 'Deneme mesajı')} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden />Bağlantıyı dene</a>}
        </div>
      </Card>
      <BetaKarti d={d} degisti={setD} />
      <YonetimAsistan />
    </>
  );
}

/** Sürüm 4.42: beta dönemi (60. dosya). Açıkken deneme paketindeki herkes ücretsiz, süre ve sınır yok; kapatınca herkese 60 gün deneme. */
function BetaKarti({ d, degisti }: { d: Destek | null; degisti: (x: Destek) => void }) {
  const { toast } = useApp();
  const [sor, setSor] = useState(false);
  const [bekle, setBekle] = useState(false);
  if (!d || d.beta === undefined) return d ? <Card title="Beta dönemi" icon={FlaskConical}><p className="muted" style={{ margin: 0 }}>Beta düğmesi için önce Supabase'te 20270128000001_beta_donemi.sql (60. dosya) çalıştırılmalı.</p></Card> : null;
  const ayarla = async (acik: boolean) => {
    setBekle(true);
    try { const x = await betaAyarla(acik); degisti({ ...d, beta: x.beta }); setSor(false); toast(x.beta ? 'Beta açıldı: herkes ücretsiz' : `Beta kapandı; ${x.denemeVerilen} işletmeye 60 gün deneme verildi`); }
    catch (e) { toast(String((e as { message?: string })?.message ?? '') || 'Kaydedilemedi'); }
    finally { setBekle(false); }
  };
  return (
    <Card title="Beta dönemi" icon={FlaskConical} right={<Badge ton={d.beta ? 'ok' : 'info'}>{d.beta ? 'Açık' : 'Kapalı'}</Badge>}>
      <div className="form">
        <p className="muted" style={{ margin: 0 }}>{d.beta
          ? 'Beta açık: deneme paketindeki bütün işletmeler ücretsiz kullanır; süre ve hayvan sınırı yok, salt okunur olan olmaz. Giriş sayfasında ve sitede "Beta" yazar.'
          : 'Beta kapalı: yeni işletmeler 60 gün ücretsiz denemeyle başlar, sonra paket seçer.'}</p>
        {d.beta ? <button className="btn block" disabled={bekle} onClick={() => setSor(true)}>Betayı kapat</button>
          : <button className="btn block primary" disabled={bekle} onClick={() => void ayarla(true)}>Betayı aç</button>}
      </div>
      <BottomSheet open={sor} title="Beta kapatılsın mı?" onClose={() => setSor(false)}>
        <div className="form">
          <p style={{ margin: 0 }}>Beta kapanınca deneme paketindeki <b>bütün işletmelere bugünden 60 gün</b> ücretsiz deneme süresi başlar. Süre bitince paket seçmeyen işletme salt okunur olur (kayıtları silinmez). Ücretli ve kurucu işletmeler etkilenmez.</p>
          <button className="btn block danger" disabled={bekle} onClick={() => void ayarla(false)}>{bekle ? 'Kaydediliyor…' : 'Evet, betayı kapat'}</button>
          <button className="btn block" onClick={() => setSor(false)}>Vazgeç</button>
        </div>
      </BottomSheet>
    </Card>
  );
}
