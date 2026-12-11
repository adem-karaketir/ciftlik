/**
 * Kooperatif paneli: kooperatif yetkilisi normal giriş ekranından girer; hesabı bir kooperatife tanımlıysa
 * çiftlik uygulaması yerine doğrudan bu panel açılır. Bölümler: Özet, Süt alımı (günlük çizelge), Üyeler.
 * Şimdilik deneme modunda örnek verilerle çalışır (önizleme).
 */
import { useMemo, useState } from 'react';
import { Navigate, NavLink, Outlet, Route, Routes, useNavigate, useOutletContext } from 'react-router-dom';
import { BarChart3, Building2, Check, FileSpreadsheet, KeyRound, Link2, LogOut, Milk, Plus, Search, Trophy, UserPlus, Users } from 'lucide-react';
import { MARKA, useApp } from '../state/AppContext';
import { addDays, ayAd, fmtD, fmtDs, isoD, nf, today } from '../lib/format';
import { Badge, Card, Note } from '../components/ui';
import { MetinAlani, TarihAlani } from '../components/form';
import { BottomSheet } from '../components/BottomSheet';
import { ToastHost } from '../components/Toast';
import { XYChart } from '../components/charts/XYChart';
import { davetKodu, DEMO_KOOP, demoKoopVeri, koopOzet, uyeToplam, type Kooperatif as KoopT, type KoopSut, type KoopUye } from '../domain/kooperatif';

interface Baglam { koop: KoopT; uyeler: KoopUye[]; sut: KoopSut[]; setUyeler: (f: (u: KoopUye[]) => KoopUye[]) => void; setSut: (f: (s: KoopSut[]) => KoopSut[]) => void }
const useKoop = () => useOutletContext<Baglam>();

export default function Kooperatif() {
  return (
    <Routes>
      <Route element={<KoopKabuk />}>
        <Route index element={<KoopOzetSayfa />} />
        <Route path="sut" element={<KoopSutAlimi />} />
        <Route path="uyeler" element={<KoopUyeler />} />
        <Route path="*" element={<Navigate to="/kooperatif" replace />} />
      </Route>
    </Routes>
  );
}

function KoopKabuk() {
  const { oturum, oturumHazir, cikisYap } = useApp();
  const nav = useNavigate();
  const ilk = useMemo(() => demoKoopVeri(), []);
  const [uyeler, setUyeler] = useState(ilk.uyeler);
  const [sut, setSut] = useState(ilk.sut);
  if (!oturumHazir) return <div className="iskelet" aria-busy="true"><div className="isk isk-hero" /></div>;
  if (!oturum) return <Navigate to="/giris" replace />;
  const koop = DEMO_KOOP;
  const cikis = () => { cikisYap(); nav('/giris', { replace: true }); };
  return (
    <div className="yonetim koop">
      <header className="yonetim-ust">
        <div className="yonetim-marka"><img src={MARKA.amblem} alt="" width={36} height={36} /><span className="koop-ad"><b>{koop.ad}</b><small>{koop.ilce} / {koop.il}{oturum.demo ? ' • Deneme modu' : ''}</small></span></div>
        <nav className="yonetim-sekme" aria-label="Kooperatif bölümleri">
          <NavLink to="/kooperatif" end><BarChart3 aria-hidden />Özet</NavLink>
          <NavLink to="/kooperatif/sut"><Milk aria-hidden />Süt alımı</NavLink>
          <NavLink to="/kooperatif/uyeler"><Users aria-hidden />Üyeler</NavLink>
        </nav>
        <div className="yonetim-sag"><Badge ton="earth">Kooperatif</Badge>
          <button className="icon-btn" aria-label="Çıkış yap" onClick={cikis}><LogOut aria-hidden /></button></div>
      </header>
      <main className="yonetim-icerik" id="main"><Outlet context={{ koop, uyeler, sut, setUyeler, setSut } satisfies Baglam} /></main>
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
  const { uyeler, sut } = useKoop();
  const nav = useNavigate();
  const T = today();
  const o = useMemo(() => koopOzet(uyeler, sut, T), [uyeler, sut]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <div className="page-title"><h1 style={{ flex: 1 }}>Özet</h1><span className="muted">{fmtD(T)}</span></div>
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

function KoopSutAlimi() {
  const { uyeler, sut, setSut } = useKoop();
  const { toast } = useApp();
  const [tarih, setTarih] = useState(today());
  const [ara, setAra] = useState('');
  const t = isoD(tarih), dun = isoD(addDays(tarih, -1));
  const kayitli = useMemo(() => new Map(sut.filter((s) => s.tarih === t).map((s) => [s.uyeId, s.kg])), [sut, t]);
  const dunku = useMemo(() => new Map(sut.filter((s) => s.tarih === dun).map((s) => [s.uyeId, s.kg])), [sut, dun]);
  const [taslak, setTaslak] = useState<Record<string, string>>({});
  const deger = (id: string) => taslak[t + id] ?? (kayitli.has(id) ? String(kayitli.get(id)) : '');
  const aktif = uyeler.filter((u) => u.aktif);
  const L = aktif.filter((u) => !ara.trim() || (u.ad + ' ' + u.no + ' ' + (u.koy ?? '')).toLocaleLowerCase('tr-TR').includes(ara.trim().toLocaleLowerCase('tr-TR')));
  const sayi = (s: string) => Number(s.replace(',', '.'));
  const toplam = aktif.reduce((a, u) => a + (sayi(deger(u.id)) || 0), 0);
  const giren = aktif.filter((u) => sayi(deger(u.id)) > 0).length;
  const degisen = Object.keys(taslak).filter((k) => k.startsWith(t)).length;
  const kaydet = () => {
    setSut((s) => [...s.filter((x) => x.tarih !== t), ...aktif.filter((u) => sayi(deger(u.id)) > 0).map((u) => ({ uyeId: u.id, tarih: t, kg: sayi(deger(u.id)) }))]);
    setTaslak((x) => Object.fromEntries(Object.entries(x).filter(([k]) => !k.startsWith(t))));
    toast(`${fmtD(tarih)} süt alımı kaydedildi: ${nf(toplam)} kg`);
  };
  return (
    <>
      <div className="page-title"><h1 style={{ flex: 1 }}>Süt alımı</h1></div>
      <div className="koop-sut-ust">
        <TarihAlani etiket="Tarih" deger={tarih} onChange={setTarih} />
        <div className="field"><label htmlFor="k_ara">Üye ara</label><div className="koop-ara"><Search aria-hidden /><input id="k_ara" className="inp" value={ara} onChange={(e) => setAra(e.target.value)} placeholder="Ad, üye no veya köy" /></div></div>
      </div>
      <Card className="koop-cizelge">
        <table className="sut-gecmis koop-tablo">
          <thead><tr><th>No</th><th>Üye</th><th className="gizle-dar">Dün</th><th>Bugün (kg)</th></tr></thead>
          <tbody>{L.map((u) => (
            <tr key={u.id} className={taslak[t + u.id] != null ? 'degisti' : ''}>
              <td className="num">{u.no}</td>
              <td><b>{u.ad}</b><small className="muted"> {u.koy}</small></td>
              <td className="num gizle-dar muted">{dunku.has(u.id) ? nf(dunku.get(u.id)!) : '–'}</td>
              <td><input className="inp num" inputMode="decimal" aria-label={`${u.ad} süt (kg)`} value={deger(u.id)} placeholder={dunku.has(u.id) ? nf(dunku.get(u.id)!) : ''}
                onChange={(e) => setTaslak((x) => ({ ...x, [t + u.id]: e.target.value.replace(/[^\d,.]/g, '') }))} /></td>
            </tr>))}</tbody>
        </table>
      </Card>
      <div className="koop-alt">
        <span><b className="num">{nf(toplam)} kg</b> <span className="muted">• {giren} / {aktif.length} üye</span></span>
        <button className="btn primary" onClick={kaydet} disabled={!degisen}><Check aria-hidden />{degisen ? `Kaydet (${degisen} değişiklik)` : 'Kaydedildi'}</button>
      </div>
      <p className="muted koop-ipucu">İpucu: Kutulardaki soluk sayı dünkü tutardır. Üye Agrovia'da kooperatife bağlıysa kaydettiğiniz süt onun "Kooperatif karnesi"ne kendiliğinden düşer.</p>
    </>
  );
}

function KoopUyeler() {
  const { uyeler, sut, setUyeler } = useKoop();
  const { toast } = useApp();
  const T = today();
  const [ara, setAra] = useState('');
  const [sec, setSec] = useState<KoopUye | null>(null);
  const [yeni, setYeni] = useState(false);
  const ay = useMemo(() => uyeToplam(sut, isoD(new Date(T.getFullYear(), T.getMonth(), 1)), isoD(T)), [sut]); // eslint-disable-line react-hooks/exhaustive-deps
  const L = uyeler.filter((u) => !ara.trim() || (u.ad + ' ' + u.no + ' ' + (u.koy ?? '')).toLocaleLowerCase('tr-TR').includes(ara.trim().toLocaleLowerCase('tr-TR')));
  const bagli = uyeler.filter((u) => u.bagli).length;
  return (
    <>
      <div className="page-title"><h1 style={{ flex: 1 }}>Üyeler</h1>
        <button className="btn sm" onClick={() => toast('Excel\'den üye yükleme: sütunlar Üye no, Ad soyad, Telefon, Köy')}><FileSpreadsheet aria-hidden />Excel'den yükle</button>
        <button className="btn sm primary" onClick={() => setYeni(true)}><UserPlus aria-hidden />Üye ekle</button></div>
      <Note icon={Link2}><b>{bagli} / {uyeler.length} üye Agrovia'da bağlı.</b> Bağlı üyenin süt teslimi kendi uygulamasına kendiliğinden düşer. Bağlanmak için üye, kendi davet kodunu Agrovia'da Ayarlar &gt; Kooperatifim'e yazar.</Note>
      <div className="koop-ara koop-ara-tam"><Search aria-hidden /><input className="inp" aria-label="Üye ara" value={ara} onChange={(e) => setAra(e.target.value)} placeholder="Ad, üye no veya köy" /></div>
      <div className="menu koop-uyeler">{L.map((u) => (
        <button key={u.id} onClick={() => setSec(u)}>
          <span className="koop-no">{u.no}</span>
          <span><span className="mt">{u.ad}</span><br /><span className="ms2">{u.koy}{u.telefon ? ' • ' + u.telefon : ''}</span></span>
          <span className="koop-sag"><b className="num">{nf(ay.get(u.id) ?? 0)} kg</b>{u.bagli ? <Badge ton="ok" icon={Link2}>Bağlı</Badge> : <Badge ton="neutral">Bağlı değil</Badge>}</span>
        </button>))}</div>
      <BottomSheet open={!!sec} title={sec?.ad ?? ''} onClose={() => setSec(null)}>
        {sec && <UyeDetay u={sec} sut={sut} />}
      </BottomSheet>
      <BottomSheet open={yeni} title="Üye ekle" onClose={() => setYeni(false)}>
        <UyeFormu sonNo={Math.max(100, ...uyeler.map((u) => Number(u.no) || 0))} kaydet={(u) => { setUyeler((x) => [...x, u]); setYeni(false); toast(`${u.ad} eklendi. Davet kodu: ${u.davetKodu}`); }} />
      </BottomSheet>
    </>
  );
}

function UyeDetay({ u, sut }: { u: KoopUye; sut: KoopSut[] }) {
  const T = today();
  const gun = Array.from({ length: 14 }, (_, i) => isoD(addDays(T, -i)));
  const m = new Map(sut.filter((s) => s.uyeId === u.id).map((s) => [s.tarih, s.kg]));
  return (
    <div className="form">
      <div className="koop-detay-ust"><Badge ton="earth">Üye {u.no}</Badge>{u.koy && <Badge>{u.koy}</Badge>}{u.bagli ? <Badge ton="ok" icon={Link2}>Agrovia'da bağlı</Badge> : <Badge>Bağlı değil</Badge>}</div>
      {!u.bagli && <Note icon={KeyRound}>Davet kodu: <b className="num koop-kod">{u.davetKodu}</b><br />Üye bu kodu Agrovia'da Ayarlar &gt; Kooperatifim'e yazınca bağlanır; süt teslimi kendi karnesine düşer.</Note>}
      <table className="sut-gecmis num"><thead><tr><th>Son 14 gün</th><th>Süt (kg)</th></tr></thead>
        <tbody>{gun.map((g) => <tr key={g}><td>{fmtD(new Date(g))}</td><td className={m.has(g) ? '' : 'eksik'}>{m.has(g) ? nf(m.get(g)!) : '–'}</td></tr>)}</tbody></table>
    </div>
  );
}

function UyeFormu({ sonNo, kaydet }: { sonNo: number; kaydet: (u: KoopUye) => void }) {
  const [no, setNo] = useState(String(sonNo + 1));
  const [ad, setAd] = useState('');
  const [tel, setTel] = useState('');
  const [koy, setKoy] = useState('');
  const [hata, setHata] = useState('');
  return (
    <form className="form" noValidate onSubmit={(e) => { e.preventDefault(); if (ad.trim().length < 3) return setHata('Ad soyad yazın.');
      kaydet({ id: 'y' + Date.now(), no: no.trim(), ad: ad.trim(), telefon: tel.trim() || undefined, koy: koy.trim() || undefined, aktif: true, bagli: false, davetKodu: davetKodu() }); }}>
      <MetinAlani etiket="Üye no" deger={no} onChange={setNo} />
      <MetinAlani etiket="Ad soyad" deger={ad} onChange={(v) => { setAd(v); setHata(''); }} hata={hata} otomatikOdak />
      <MetinAlani etiket="Telefon (isteğe bağlı)" deger={tel} onChange={setTel} />
      <MetinAlani etiket="Köy / mahalle (isteğe bağlı)" deger={koy} onChange={setKoy} />
      <button className="btn block primary" type="submit"><Plus aria-hidden />Üyeyi ekle</button>
      <p className="muted" style={{ margin: 0 }}><Building2 aria-hidden style={{ width: 14, height: 14, verticalAlign: -2 }} /> Eklenince üyeye bir davet kodu verilir.</p>
    </form>
  );
}
