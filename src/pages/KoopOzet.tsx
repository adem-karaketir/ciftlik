/**
 * Kooperatif paneli › Özet (Sürüm 4.59'da Kooperatif.tsx'ten ayrıldı): bugünkü durum, itirazlar, ayrı tutulan süt,
 * toplamada kalite uyarısı, kooperatifin yem fiyat kartı.
 */
import { useEffect, useMemo, useState } from 'react';
import { Aciklama, kisaAdet, TumunuGoster } from '../components/Kisalt';
import { useNavigate } from 'react-router-dom';
import { BarChart3, Check, CircleAlert, FileSpreadsheet, MessageSquareWarning, Milk, Pencil, Plus, Trophy, Users, Wheat, Trash2 } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { ayAd, fmtD, fmtDs, isoD, neZaman, nf, tl as tlB, today } from '../lib/format';
import { Card, Note, Segmented } from '../components/ui';
import { Anahtar, MetinAlani, SayiAlani, sayi as sayiOku, yaz as yazSayi } from '../components/form';
import { BottomSheet } from '../components/BottomSheet';
import { XYChart } from '../components/charts/XYChart';
import { ayAnahtar, gunAnahtar, ITIRAZ_SEBEP, koopOzet, type KoopItiraz, type KoopUye, type KoopYem, type KoopYemTur, YEM_BIRIM_AD, YEM_TUR_AD, yemDegisim, calisanAdi } from '../domain/kooperatif';
import { simdikiVardiya, VARDIYA_AD, yokUyeler } from '../data/koopSagim';
import { type YemGirdi, useKoop } from './koopBaglam';
import { OzetRotaHaritasi } from './KoopRotalar';
import { BugunkuRotalarim } from '../components/KoopRotaToplayici';
import { YemGorevKarti } from '../components/KoopYemGorev';
import { KaliteUyariKarti } from '../components/KoopToplamaKalite';
import { useToplamaKalite } from '../components/koopToplamaKaliteKanca';
import { useRotalar } from '../data/koopRota';
import { benimRotalarim } from '../domain/rota';
import { TankKarti } from '../components/KoopTank';

const yuzde = (a: number, b: number) => (b > 0 ? ((a - b) / b) * 100 : null);
function Degisim({ a, b, metin }: { a: number; b: number; metin: string }) {
  const y = yuzde(a, b);
  if (y == null) return <span className="muted">{metin}</span>;
  return <span className={'koop-deg ' + (y >= 0 ? 'art' : 'az')}>{y >= 0 ? '▲' : '▼'} %{nf(Math.abs(y), 1)} <span className="muted">{metin}</span></span>;
}

export function KoopOzetSayfa() {
  const { uyeler, ayriSut, yonetici, koop, onizleme, tanklar, paraEki, demo, toplama, toplamaEki, fiyat, devir, calisanEki, kuyruk, sut: s0, sagim: g0, sutYok: y0 } = useKoop();
  // Sürüm 5.21: toplayıcının telefonda bekleyen sütleri de sayılır
  const { sut, sagim, sutYok } = useMemo(() => { const h = { sut: s0, sagim: g0, sutYok: y0 }; return kuyruk ? kuyruk.kat(h) : h; }, [kuyruk, s0, g0, y0]);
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
      {!uyeler.length && (yonetici ? <Note icon={Users}><b>Hoş geldiniz!</b> Önce üyelerinizi, borç ve alacaklarıyla birlikte ekleyin. Sonra her gün Süt alımı'ndan sütü girin.
        <span className="koop-basla"><button className="btn primary" onClick={() => nav('/kooperatif/uyeler?yukle=1')}><FileSpreadsheet aria-hidden />Excel'den üye ve bakiye yükle</button><button className="btn" onClick={() => nav('/kooperatif/uyeler')}>Tek tek ekle</button></span></Note>
        : kuyruk && !kuyruk.taze ? <Note icon={Users}>{kuyruk.listeYok ? <><b>Üye listeniz bu telefonda yok.</b> Listenin gelmesi için bir kez internete bağlanın; sonra internetsiz de açılır.</> : 'Üye listeniz yükleniyor…'}</Note>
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
  const [hepsi, setHepsi] = useState(false);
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
        <ul className="koop-yem-liste">{(hepsi ? yem : yem.slice(0, kisaAdet(yem.length, 3))).map((y) => { const dg = yemDegisim(y); return (
          <li key={y.id} className={y.aktif ? '' : 'pasif'}>
            <button type="button" onClick={() => setSec(y)} aria-label={`${y.ad} fiyatını değiştir`}>
              <span className="ad"><b>{y.ad}</b><small>{YEM_BIRIM_AD[y.birim]}{y.birim === 'torba' && y.torbaKg ? ` • ${nf(y.torbaKg)} kg` : ''}{y.urun ? ` • ${YEM_TUR_AD[y.urun]}` : ''}{!y.aktif ? ' • satışta değil' : ''} • {neZaman(y.guncelleme)}</small></span>
              <span className="fy num"><b>{tlB(y.fiyat, y.fiyat < 100 ? 2 : 0)}</b>{dg != null && Math.abs(dg) >= 0.05 && <small className={dg > 0 ? 'art' : 'az'}>{dg > 0 ? '▲' : '▼'} %{nf(Math.abs(dg), 1)}</small>}</span>
              <Pencil aria-hidden className="kalem" />
            </button>
          </li>); })}</ul>
        <TumunuGoster toplam={yem.length} ilk={3} acik={hepsi} onChange={setHepsi} />
        <Aciklama baslik="Üyelerim bu fiyatları görür mü?">{bagli ? `Değişiklikler Agrovia'ya bağlı ${bagli} üyenizin ana sayfasında anında görünür.` : "Üyeleriniz Agrovia'ya bağlanınca bu fiyatları ana sayfalarında canlı görür."} Süt, besi ve buzağı yemi torba fiyatı üyenin fiyat listesine de yazılır.</Aciklama>
      </>}
      <BottomSheet open={sec != null} title={sec === 'yeni' ? 'Yem ekle' : sec ? sec.ad : ''} onClose={() => setSec(null)}>
        {sec != null && <YemFormu y={sec === 'yeni' ? null : sec} kapat={() => setSec(null)}
          kaydet={async (g) => { const h = await yemKaydet(g); if (!h) { if (sec === 'yeni') setHepsi(true); toast(sec === 'yeni' ? `${g.ad} eklendi` : `${g.ad} fiyatı güncellendi`); setSec(null); } return h; }}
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
