/**
 * Kooperatif finansı (Sürüm 3.94; 20270106000001_kooperatif_para.sql): üye cari hesapları, ay sonu ödeme listesi ve
 * Aylık hesap (süt × fiyat). Bakiye = fiyatı girilmiş ayların süt bedeli + cari kayıtlar (yem, ödeme, avans, kesinti,
 * tahsilat, devreden, düzeltme). Kayıt silinmez, gerekçeyle iptal edilir. Yalnız kooperatif yöneticisi görür.
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { aramaEslesir } from '../domain/hayvan';
import { Navigate, NavLink, useNavigate, useSearchParams } from 'react-router-dom';
import { Ban, CalendarClock, Check, CircleAlert, Download, Gauge, HandCoins, Landmark, Plus, Printer, Search, Wallet } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { addDays, ayAd, fmtD, isoD, neZaman, nf, tl, today } from '../lib/format';
import { Badge, EmptyState, Note, Segmented } from '../components/ui';
import { MetinAlani, SayiAlani, TarihAlani, sayi, yaz } from '../components/form';
import { BottomSheet } from '../components/BottomSheet';
import { xlsxIndir } from '../lib/xlsx';
import { ayAnahtar } from '../domain/kooperatif';
import { bakiyeSoz, baslangicEtkisi, CARI_TUR_AD, cariEkstre, cariOzetleri, limitKontrol, odemeListesi, type CariGirisTur, type CariSatir, type FinansVeri, type KrediLimit, type UyeCari } from '../domain/koopPara';
import { LIMIT_EK, PARA_EK, paraHata } from '../data/koopPara';
import { sonucBelirsizMi } from '../data/tekSefer';
import { useKoop } from './koopBaglam';
import { cariGonder, YAZILMADI } from '../components/cariGonder';
import { KoopMustahsilNot } from '../components/KoopMustahsilNot';

const gun = (t: string) => fmtD(new Date(t + 'T00:00:00'));
const ayAdi = (a: string) => ayAd(new Date(Number(a.slice(0, 4)), Number(a.slice(5, 7)) - 1, 1));
const isaretli = (n: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + tl(Math.abs(n));
const bakiyeSinif = (b: number) => (b > 0.004 ? 'arti' : b < -0.004 ? 'eksi' : '');

/** Finans alt sekmeleri (Aylık hesap sayfası da kullanır) */
export function FinansSekme() {
  return (
    <nav className="koop-alt-sekme koop-yazdirma" aria-label="Finans bölümleri">
      <NavLink to="/kooperatif/finans" end>Cari hesaplar</NavLink>
      <NavLink to="/kooperatif/finans/odeme">Ödeme listesi</NavLink>
      <NavLink to="/kooperatif/hesap">Aylık hesap</NavLink>
      <NavLink to="/kooperatif/finans/mustahsil">Müstahsil dökümü</NavLink>
      <NavLink to="/kooperatif/kalite">Süt kalitesi</NavLink>
      <NavLink to="/kooperatif/bsks">BSKS icmal</NavLink>
    </nav>
  );
}

/** acik: yalnız yönetici için sunucudan istenir (toplayıcı bu adrese gelirse istek gitmeden özete döner) */
function useFinans(acik: boolean) {
  const { para, paraSurum } = useKoop();
  const [f, setF] = useState<FinansVeri | null | undefined>(undefined);
  const [hata, setHata] = useState('');
  useEffect(() => {
    if (!acik) return;
    let iptal = false;
    para.finans().then((x) => { if (!iptal) { setF(x); setHata(''); } }).catch((e) => { if (!iptal) setHata(paraHata(e)); });
    return () => { iptal = true; };
  }, [para, paraSurum, acik]);
  return { f, hata };
}

export function Kapi({ children, baslik }: { children: (f: FinansVeri) => ReactNode; baslik: string }) {
  const { yonetici, paraEki } = useKoop();
  const { f, hata } = useFinans(yonetici);
  const nav = useNavigate();
  if (!yonetici) return <Navigate to="/kooperatif" replace />;
  const ust = <><FinansSekme /><div className="page-title"><h1>{baslik}</h1></div></>;
  if (paraEki === false || f === null) return <>{ust}<Note ton="warn" icon={CircleAlert}><b>Cari hesaplar henüz açılmadı.</b> {PARA_EK} Çalıştırınca üyelerin süt bedeli, yem borcu, avans, kesinti ve ödemeleri tek hesapta tutulur; ay sonu ödeme listesi kendiliğinden çıkar.</Note>
    <button className="btn" onClick={() => nav('/kooperatif/hesap')}>Aylık hesaba git</button></>;
  if (hata) return <>{ust}<Note ton="warn" icon={CircleAlert}>{hata}</Note></>;
  if (f === undefined) return <>{ust}<p className="muted">Yükleniyor…</p></>;
  return <>{children(f)}</>;
}

export function KoopFinans() { return <Kapi baslik="Cari hesaplar">{(f) => <CariHesaplar f={f} />}</Kapi>; }
export function KoopOdemeListesi() { return <Kapi baslik="Ödeme listesi">{(f) => <OdemeListesi f={f} />}</Kapi>; }

function CariHesaplar({ f }: { f: FinansVeri }) {
  const { uyeler, fiyat, koop, para } = useKoop();
  const [sp, setSp] = useSearchParams();
  // Sürüm 4.56: kredi limitleri (undefined: yükleniyor, null: SQL eki yok)
  const [limitler, setLimitler] = useState<KrediLimit | null | undefined>(undefined);
  const [limSurum, setLimSurum] = useState(0);
  const [limitForm, setLimitForm] = useState<{ uyeId: string | null } | null>(null);
  useEffect(() => { let iptal = false; para.limitler().then((x) => { if (!iptal) setLimitler(x); }, () => { if (!iptal) setLimitler(null); }); return () => { iptal = true; }; }, [para, limSurum]);
  const asik = (x: UyeCari) => !!limitler && !!limitKontrol(limitler, x.uye.id, x.bakiye)?.zatenAsik;
  const [ara, setAra] = useState('');
  const [suz, setSuz] = useState<'hepsi' | 'borclu' | 'alacakli'>('hepsi');
  const [form, setForm] = useState<{ tur?: CariGirisTur; uyeId?: string; oneri?: number } | null>(null);
  const [basAc, setBasAc] = useState(false);
  const T = today();
  const ozet = useMemo(() => cariOzetleri(uyeler, f, fiyat, T), [uyeler, f, fiyat]); // eslint-disable-line react-hooks/exhaustive-deps
  const uyeSec = ozet.find((x) => x.uye.id === sp.get('uye'));
  const L = ozet.filter((x) => aramaEslesir(ara, x.uye.ad, x.uye.no, x.uye.koy)
    && (suz === 'hepsi' || (suz === 'borclu' ? x.bakiye < -0.004 : x.bakiye > 0.004)));
  const alacak = ozet.filter((x) => x.bakiye > 0.004), borc = ozet.filter((x) => x.bakiye < -0.004);
  const top = (l: UyeCari[]) => l.reduce((t, x) => t + x.bakiye, 0);
  const fiyatsiz = [...new Set(ozet.flatMap((x) => x.fiyatsizAylar))].sort();
  const diger = (x: UyeCari) => Object.entries(x.tur).filter(([k]) => k !== 'yem').reduce((t, [, v]) => t + (v ?? 0), 0);
  const excel = () => xlsxIndir(`kooperatif-cari-${isoD(T)}`, 'Cari hesaplar', ['Üye no', 'Ad soyad', 'Köy', 'Süt bedeli (₺)', 'Yem (₺)', 'Ödeme (₺)', 'Avans (₺)', 'Kesinti (₺)', 'Tahsilat (₺)', 'Devreden (₺)', 'Düzeltme (₺)', 'Bakiye (₺)', 'Durum'],
    ozet.map((x) => [x.uye.no, x.uye.ad, x.uye.koy ?? '', x.sut, x.tur.yem ?? 0, x.tur.odeme ?? 0, x.tur.avans ?? 0, x.tur.kesinti ?? 0, x.tur.tahsilat ?? 0, x.tur.acilis ?? 0, x.tur.duzeltme ?? 0, x.bakiye, bakiyeSoz(x.bakiye)]));
  return (
    <>
      <FinansSekme />
      <div className="page-title koop-yazdirma"><h1 style={{ flex: 1 }}>Cari hesaplar</h1>
        <button className="btn sm" onClick={excel}><Download aria-hidden />Excel'e indir</button>
        <button className="btn sm" onClick={() => window.print()}><Printer aria-hidden />Yazdır</button>
        <button className="btn sm primary" onClick={() => setForm({})}><Plus aria-hidden />Kayıt ekle</button></div>
      <h2 className="koop-baski-baslik">{koop.ad} – cari hesaplar ({fmtD(T)})</h2>
      <div className="yonetim-kutular">
        <div className="stat"><span className="lbl"><Wallet aria-hidden />Üyelere ödenecek</span><span className="val num">{tl(top(alacak), 0)}</span><span className="muted">{alacak.length} üye alacaklı</span></div>
        <div className="stat"><span className="lbl"><HandCoins aria-hidden />Üyelerin borcu</span><span className="val num">{tl(-top(borc), 0)}</span><span className="muted">{borc.length} üye borçlu</span></div>
      </div>
      <Note icon={CalendarClock}>Cari <b>{gun(f.baslangic)}</b> tarihinde başlıyor. Süt bedeli her ayın fiyatıyla (Aylık hesap) kendiliğinden hesaplanır; yem satışı Depo'dan, ödeme, tahsilat, avans ve kesinti buradan girilir. <button className="linkbtn koop-yazdirma" onClick={() => setBasAc(true)}>Başlangıcı değiştir</button> <NavLink className="koop-yazdirma" to="/kooperatif/uyeler?yukle=1">Eski borç ve alacakları Excel'den yükle</NavLink></Note>
      {limitler === null ? <Note icon={Gauge}>{LIMIT_EK}</Note> : limitler && (() => { const ozelN = Object.keys(limitler.uyeler).length, asikN = ozet.filter(asik).length; return (
        <Note icon={Gauge} ton={asikN ? 'warn' : undefined}>Kredi limiti (cariye yem satışında): <b>{limitler.genel != null ? tl(limitler.genel, 0) : 'genel limit yok'}</b>{ozelN ? `, ${ozelN} üyeye özel limit` : ''}.{asikN ? <> <b>{asikN} üye limitin üstünde.</b></> : ''} <button className="linkbtn koop-yazdirma" onClick={() => setLimitForm({ uyeId: null })}>Genel limiti değiştir</button></Note>); })()}
      {fiyatsiz.length > 0 && <Note ton="warn" icon={CircleAlert}><b>{fiyatsiz.map(ayAdi).join(', ')}</b> süt fiyatı girilmemiş; o ayların sütü bakiyelere eklenmedi. <NavLink to={`/kooperatif/hesap?ay=${fiyatsiz[0]}`}>Aylık hesap'tan fiyatı girin.</NavLink></Note>}
      <div className="koop-sut-ust koop-yazdirma">
        <div className="field"><label htmlFor="c_ara">Üye ara</label><div className="koop-ara"><Search aria-hidden /><input id="c_ara" className="inp" value={ara} onChange={(e) => setAra(e.target.value)} placeholder="Ad, üye no veya köy" /></div></div>
        <div className="field"><span className="lbl">Göster</span><Segmented label="Bakiye süzgeci" value={suz} onChange={setSuz} options={[{ v: 'hepsi', l: 'Hepsi' }, { v: 'borclu', l: 'Borçlu' }, { v: 'alacakli', l: 'Alacaklı' }]} /></div>
      </div>
      {!ozet.length ? <EmptyState icon={Landmark} title="Henüz üye yok" text="Üyeler bölümünden üye ekleyince cari hesapları burada görünür." /> :
      <div className="card koop-cizelge">
        <table className="sut-gecmis koop-tablo koop-cari">
          <thead><tr><th>No</th><th>Üye</th><th className="gizle-dar">Süt bedeli</th><th className="gizle-dar">Yem</th><th className="gizle-dar">Diğer</th><th>Bakiye</th></tr></thead>
          <tbody>{L.map((x) => (
            <tr key={x.uye.id} onClick={() => setSp({ uye: x.uye.id })} className="tikla">
              <td className="num">{x.uye.no}</td>
              <td><button type="button" className="satir-btn" onClick={(e) => { e.stopPropagation(); setSp({ uye: x.uye.id }); }}><b>{x.uye.ad}</b></button><small className="muted"> {x.uye.koy}</small>{!x.uye.aktif && <> <Badge ton="warn">Ayrıldı</Badge></>}</td>
              <td className="num gizle-dar">{tl(x.sut, 0)}</td>
              <td className="num gizle-dar">{x.tur.yem ? tl(x.tur.yem, 0) : '–'}</td>
              <td className="num gizle-dar">{diger(x) ? isaretli(diger(x)) : '–'}</td>
              <td className={'num bakiye ' + bakiyeSinif(x.bakiye)}><b>{tl(x.bakiye)}</b><small>{bakiyeSoz(x.bakiye)}</small>{asik(x) && <Badge ton="danger">Limit aşıldı</Badge>}</td>
            </tr>))}</tbody>
        </table>
      </div>}
      <p className="muted koop-ipucu">Bakiye artıysa kooperatif üyeye borçlu (üye alacaklı), eksiyse üye kooperatife borçlu. Üyeye dokunun: hesap ekstresi, ödeme, tahsilat, avans ve kesinti.</p>
      <BottomSheet open={!!uyeSec} title={uyeSec ? `${uyeSec.uye.ad} – hesap` : ''} onClose={() => setSp({})}>
        {uyeSec && <UyeEkstre x={uyeSec} f={f} limitler={limitler} limitDegistir={() => setLimitForm({ uyeId: uyeSec.uye.id })} islem={(tur, oneri) => setForm({ tur, uyeId: uyeSec.uye.id, oneri })} />}
      </BottomSheet>
      <BottomSheet open={!!form} title={form?.tur ? CARI_FORM_BASLIK[form.tur] : 'Cari kayıt ekle'} onClose={() => setForm(null)}>
        {form && <CariFormu key={(form.tur ?? '') + (form.uyeId ?? '')} tur={form.tur} uyeId={form.uyeId} oneri={form.oneri} ozet={ozet} f={f} kapat={() => setForm(null)} />}
      </BottomSheet>
      <BottomSheet open={!!limitForm} title={limitForm?.uyeId ? `${uyeler.find((u) => u.id === limitForm.uyeId)?.ad ?? 'Üye'} – kredi limiti` : 'Genel kredi limiti'} onClose={() => setLimitForm(null)}>
        {limitForm && limitler && <LimitFormu key={limitForm.uyeId ?? ''} uyeId={limitForm.uyeId} limitler={limitler} kapat={() => { setLimitForm(null); setLimSurum((n) => n + 1); }} />}
      </BottomSheet>
      <BottomSheet open={basAc} title="Cari başlangıç tarihi" onClose={() => setBasAc(false)}>
        {basAc && <BaslangicFormu f={f} kapat={() => setBasAc(false)} />}
      </BottomSheet>
    </>
  );
}

const CARI_FORM_BASLIK: Record<CariGirisTur, string> = { odeme: 'Üyeye ödeme', tahsilat: 'Üyeden tahsilat', avans: 'Avans', kesinti: 'Kesinti', acilis: 'Devreden bakiye', duzeltme: 'Düzeltme' };
const CARI_FORM_ACIKLAMA: Record<CariGirisTur, string> = {
  odeme: 'Kooperatif üyeye ödedi (süt parası, banka havalesi). Üyenin alacağı azalır.',
  tahsilat: 'Üye kooperatife ödedi (yem borcu vb.). Üyenin borcu azalır.',
  avans: 'Süt parasından önce verilen ödeme. Ay sonu ödemesinden düşülür.',
  kesinti: 'Aidat, analiz, nakliye gibi kesintiler. Üyenin alacağından düşülür.',
  acilis: "Agrovia'ya geçmeden önceki dönemden kalan bakiye. Her üyenin tek devreden bakiyesi olur.",
  duzeltme: 'Hatalı bir tutarı düzeltmek için. Nedenini mutlaka yazın.',
};

function UyeEkstre({ x, f, islem, limitler, limitDegistir }: { x: UyeCari; f: FinansVeri; islem: (tur: CariGirisTur, oneri?: number) => void; limitler?: KrediLimit | null; limitDegistir: () => void }) {
  const { para, paraSurum, paraYenile, fiyat } = useKoop();
  const { toast } = useApp();
  const [S, setS] = useState<CariSatir[] | null>(null);
  const [iptalSec, setIptalSec] = useState<string | null>(null);
  const [gerekce, setGerekce] = useState('');
  const [bekle, setBekle] = useState(false);
  const T = today(), buAy = ayAnahtar(T);
  useEffect(() => { let iptal = false; para.cari(x.uye.id).then((s) => { if (!iptal) setS(s); }).catch((e) => { if (!iptal) { setS([]); toast(paraHata(e)); } }); return () => { iptal = true; }; }, [para, x.uye.id, paraSurum]); // eslint-disable-line react-hooks/exhaustive-deps
  const E = useMemo(() => (S ? cariEkstre(x.uye.id, f, S, fiyat, T, nf).reverse() : []), [S, f, fiyat, x.uye.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // Bu ayın sütü henüz ödenmez: ödeme önerisi = bakiye − bu ayın süt bedeli
  const buAySut = f.sut.filter((s) => s.uyeId === x.uye.id && s.ay >= buAy).reduce((t, s) => t + (fiyat[s.ay] ? Math.round(Math.round(s.kg * 10) / 10 * fiyat[s.ay] * 100) / 100 : 0), 0);
  const odenecek = Math.max(0, Math.round((x.bakiye - buAySut) * 100) / 100);
  const acilisVar = (S ?? []).some((c) => c.tur === 'acilis' && !c.iptal);
  const iptalEt = async (c: CariSatir) => {
    if (gerekce.trim().length < 3) return toast('İptal gerekçesini yazın.');
    setBekle(true);
    try { await para.cariIptal(c.id, gerekce.trim()); setIptalSec(null); toast(`${CARI_TUR_AD[c.tur]} kaydı iptal edildi`); paraYenile(); } catch (e) { toast(paraHata(e)); }
    setBekle(false);
  };
  const excel = () => xlsxIndir(`cari-ekstre-${x.uye.no}-${isoD(T)}`, 'Hesap ekstresi', ['Tarih', 'Tür', 'Açıklama', 'Tutar (₺)', 'Bakiye (₺)', 'Durum'],
    [...E].reverse().map((e) => [new Date(e.tarih + 'T00:00:00'), e.tur === 'sut' ? 'Süt' : CARI_TUR_AD[e.tur], e.aciklama, e.tutar, e.bakiye, e.iptal ? 'İptal: ' + (e.satir?.iptalGerekce ?? '') : '']));
  return (
    <div className="form">
      <div className="koop-detay-ust"><Badge ton="earth">Üye {x.uye.no}</Badge>{x.uye.koy && <Badge>{x.uye.koy}</Badge>}{x.uye.telefon && <Badge>{x.uye.telefon}</Badge>}</div>
      <div className={'koop-bakiye ' + bakiyeSinif(x.bakiye)}><span>Bakiye</span><b className="num">{tl(x.bakiye)}</b>
        <small>{x.bakiye > 0.004 ? 'Kooperatif üyeye borçlu' : x.bakiye < -0.004 ? 'Üye kooperatife borçlu' : 'Hesap kapalı'}{odenecek > 0 && odenecek !== x.bakiye ? ` • şimdi ödenecek ${tl(odenecek)} (bu ayın sütü ay sonunda)` : ''}</small></div>
      <div className="ozet num koop-uye-ozet koop-cari-ozet">
        <div><span>Süt bedeli</span><b>{tl(x.sut)}</b><small className="muted">{nf(x.sutKg, 1)} L</small></div>
        <div><span>Yem</span><b>{tl(x.tur.yem ?? 0)}</b><small className="muted">cariye yazılan satışlar</small></div>
        <div><span>Ödeme ve avans</span><b>{tl((x.tur.odeme ?? 0) + (x.tur.avans ?? 0))}</b><small className="muted">tahsilat {tl(x.tur.tahsilat ?? 0)}</small></div>
        <div><span>Kesinti ve diğer</span><b>{tl((x.tur.kesinti ?? 0) + (x.tur.acilis ?? 0) + (x.tur.duzeltme ?? 0))}</b><small className="muted">devreden dahil</small></div>
      </div>
      <div className="koop-dugmeler">
        <button className="btn sm primary" onClick={() => islem('odeme', odenecek || undefined)} disabled={!x.uye.aktif && x.bakiye <= 0}><Wallet aria-hidden />Ödeme yap</button>
        <button className="btn sm" onClick={() => islem('tahsilat', x.bakiye < 0 ? -x.bakiye : undefined)}><HandCoins aria-hidden />Tahsilat al</button>
        <button className="btn sm" onClick={() => islem('avans')}>Avans ver</button>
        <button className="btn sm" onClick={() => islem('kesinti')}>Kesinti</button>
        {!acilisVar && <button className="btn sm" onClick={() => islem('acilis')}>Devreden bakiye</button>}
        <button className="btn sm ghost" onClick={() => islem('duzeltme')}>Düzeltme</button>
      </div>
      {limitler && (() => { const lk = limitKontrol(limitler, x.uye.id, x.bakiye); return (
        <div className="koop-limit muted"><Gauge aria-hidden /><span>{lk ? <>Kredi limiti <b>{tl(lk.limit)}</b> ({lk.ozel ? 'üyeye özel' : 'genel'}) • {lk.zatenAsik ? <b className="eksi">{tl(-lk.asim)} aşıldı</b> : <>kullanılabilir <b>{tl(lk.limit - lk.borc)}</b></>}</> : 'Kredi limiti yok'}</span>
          <button className="linkbtn" onClick={limitDegistir}>Limiti değiştir</button></div>); })()}
      {x.fiyatsizAylar.length > 0 && <Note ton="warn" icon={CircleAlert}>{x.fiyatsizAylar.map(ayAdi).join(', ')} süt fiyatı girilmediği için o ayların sütü bakiyeye eklenmedi.</Note>}
      <h3 className="koop-alt-baslik">Hesap ekstresi <button className="btn sm ghost" onClick={excel} disabled={!E.length}><Download aria-hidden />İndir</button></h3>
      {S == null ? <p className="muted">Yükleniyor…</p> : !E.length ? <p className="muted" style={{ margin: 0 }}>Bu üyenin henüz hesap hareketi yok.</p> :
        <ul className="koop-ekstre">{E.map((e) => (
          <li key={e.anahtar} className={e.iptal ? 'iptal' : ''}>
            <div className="ust"><span className="tarih num">{e.tarih.slice(8, 10)}.{e.tarih.slice(5, 7)}.{e.tarih.slice(0, 4)}</span>
              <span className="acik"><b>{e.tur === 'sut' ? 'Süt' : CARI_TUR_AD[e.tur]}</b> <span className="muted">{e.aciklama !== CARI_TUR_AD[e.tur as CariGirisTur] ? e.aciklama : ''}</span></span>
              <span className={'tutar num ' + (e.tutar == null ? '' : e.tutar > 0 ? 'arti' : 'eksi')}>{e.tutar == null ? '–' : isaretli(e.tutar)}</span></div>
            <div className="alt muted">{!e.iptal && <span className="num">Bakiye {tl(e.bakiye)}</span>}{e.satir?.olusturanAd ? ` • ${e.satir.olusturanAd}` : ''}</div>
            {e.iptal && e.satir && <div className="alt iptal-not"><Ban aria-hidden />İptal: {e.satir.iptalGerekce}{e.satir.iptalEdenAd ? ` (${e.satir.iptalEdenAd}${e.satir.iptalZaman ? ', ' + neZaman(e.satir.iptalZaman) : ''})` : ''}</div>}
            {e.satir && !e.iptal && (e.satir.tur === 'yem' ? <small className="muted">Yem satışını Depo › Satışlar'dan iptal edin.</small>
              : iptalSec === e.satir.id ? <div className="iptal-form">
                  <input className="inp" aria-label="İptal gerekçesi" value={gerekce} onChange={(v) => setGerekce(v.target.value)} placeholder="Gerekçe (ör. yanlış tutar)" autoFocus />
                  <button className="btn sm danger" disabled={bekle} onClick={() => void iptalEt(e.satir!)}>İptal et</button><button className="btn sm ghost" onClick={() => setIptalSec(null)}>Vazgeç</button></div>
              : <button className="linkbtn" onClick={() => { setIptalSec(e.satir!.id); setGerekce(''); }}>Kaydı iptal et</button>)}
          </li>))}</ul>}
    </div>
  );
}

/** Sürüm 4.56: genel (uyeId null) veya üyeye özel kredi limiti */
function LimitFormu({ uyeId, limitler, kapat }: { uyeId: string | null; limitler: KrediLimit; kapat: () => void }) {
  const { para } = useKoop();
  const { toast } = useApp();
  const ozelVar = uyeId ? limitler.uyeler[uyeId] != null : false;
  const [tur, setTur] = useState<'genel' | 'ozel'>(ozelVar ? 'ozel' : 'genel');
  const ilk = uyeId ? (ozelVar ? limitler.uyeler[uyeId] : null) : limitler.genel;
  const [tutar, setTutar] = useState(ilk != null ? yaz(ilk, 2) : '');
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const genelSoz = limitler.genel != null ? tl(limitler.genel, 0) : 'limit yok';
  const kaydet = async () => {
    const t = tutar.trim() ? sayi(tutar, NaN) : null;
    const ozelSec = !uyeId || tur === 'ozel';
    if (ozelSec && uyeId && t == null) return setHata('Üyeye özel limiti yazın ya da "Genel limit" seçin.');
    if (ozelSec && t != null && !(t > 0)) return setHata('Limit sıfırdan büyük olmalı (boş bırakılırsa limit yok).');
    setBekle(true);
    try {
      await para.limitAyarla(uyeId, ozelSec ? t : null);
      toast(!uyeId ? (t == null ? 'Genel kredi limiti kaldırıldı' : `Genel kredi limiti ${tl(t, 0)}`) : ozelSec ? `Üyeye özel limit ${tl(t ?? 0, 0)}` : 'Üye genel limite döndü');
      kapat();
    } catch (e) { setHata(paraHata(e)); }
    setBekle(false);
  };
  return (
    <div className="form">
      <p className="muted" style={{ margin: 0 }}>Limit, üyenin kooperatife olan borcu içindir. Cariye yem satışı bu borcu limitin üstüne çıkarırsa kırmızı uyarı çıkar; satış yalnız yönetici "Yine de kaydet" derse kaydedilir ve kayda not düşülür.</p>
      {uyeId && <div className="field"><span className="lbl">Limit</span><Segmented label="Limit türü" value={tur} onChange={(v) => { setTur(v); setHata(''); }} options={[{ v: 'genel', l: `Genel limit (${genelSoz})` }, { v: 'ozel', l: 'Üyeye özel' }]} /></div>}
      {(!uyeId || tur === 'ozel') && <SayiAlani etiket={uyeId ? 'Üyeye özel kredi limiti' : 'Genel kredi limiti (bütün üyeler)'} birim="₺" deger={tutar} onChange={(v) => { setTutar(v); setHata(''); }} hata={hata || undefined}
        ipucu={uyeId ? 'Bu üye için genel limitin yerine geçer.' : 'Boş bırakırsanız genel limit olmaz.'} />}
      {hata && uyeId && tur === 'genel' && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
      <button className="btn primary block" disabled={bekle} onClick={kaydet}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : 'Kaydet'}</button>
    </div>
  );
}

function CariFormu({ tur: ilkTur, uyeId: sabitUye, oneri, ozet, f, kapat }: { tur?: CariGirisTur; uyeId?: string; oneri?: number; ozet: UyeCari[]; f: FinansVeri; kapat: () => void }) {
  const { para, paraYenile, uyeler } = useKoop();
  const { toast } = useApp();
  const [tur, setTur] = useState<CariGirisTur>(ilkTur ?? 'odeme');
  const [uye, setUye] = useState(sabitUye ?? '');
  const [yon, setYon] = useState<'arti' | 'eksi'>('arti');
  const [tutar, setTutar] = useState(oneri ? yaz(oneri, 2) : '');
  const [tarih, setTarih] = useState(today());
  const [aciklama, setAciklama] = useState('');
  const [hata, setHata] = useState<Record<string, string>>({});
  const [bekle, setBekle] = useState(false);
  const aktif = uyeler.filter((u) => u.aktif);
  const toplu = uye === '*';
  const t = sayi(tutar, NaN);
  const isaretliMi = tur === 'acilis' || tur === 'duzeltme';
  const deger = isaretliMi && yon === 'eksi' ? -t : t;
  const x = ozet.find((o) => o.uye.id === uye);
  const etki = tur === 'odeme' || tur === 'avans' || tur === 'kesinti' ? -t : tur === 'tahsilat' ? t : deger;
  const yil = new Date().getFullYear();
  const gonder = async () => {
    const h: Record<string, string> = {};
    if (!uye) h.uye = 'Üyeyi seçin.';
    if (!(t > 0)) h.tutar = 'Tutarı yazın.';
    if ((tur === 'kesinti' || tur === 'duzeltme') && aciklama.trim().length < 3) h.aciklama = 'Açıklama yazın.';
    setHata(h); if (Object.keys(h).length) return;
    const L = toplu ? aktif.map((u) => ({ uyeId: u.id, tutar: t })) : [{ uyeId: uye, tutar: deger }];
    setBekle(true);
    try {
      const n = await cariGonder(para, tur, isoD(tarih), aciklama.trim(), L);
      if (n == null) { toast(YAZILMADI); paraYenile(); kapat(); return; }
      toast(toplu ? `${n} üyeye ${CARI_TUR_AD[tur].toLocaleLowerCase('tr-TR')} yazıldı (${tl(t)})` : `${uyeler.find((u) => u.id === uye)?.ad ?? 'Üye'}: ${CARI_TUR_AD[tur].toLocaleLowerCase('tr-TR')} kaydedildi (${tl(Math.abs(t))})`);
      paraYenile(); kapat();
    } catch (e) { setHata({ genel: paraHata(e) }); if (sonucBelirsizMi(e)) paraYenile(); }
    setBekle(false);
  };
  return (
    <div className="form">
      {!ilkTur && <div className="field"><label htmlFor="c_tur">Kayıt türü</label>
        <select id="c_tur" className="inp" value={tur} onChange={(e) => { setTur(e.target.value as CariGirisTur); setHata({}); if (e.target.value !== 'kesinti' && uye === '*') setUye(''); }}>
          {(['odeme', 'tahsilat', 'avans', 'kesinti', 'acilis', 'duzeltme'] as CariGirisTur[]).map((k) => <option key={k} value={k}>{CARI_FORM_BASLIK[k]}</option>)}</select></div>}
      <p className="muted" style={{ margin: 0 }}>{CARI_FORM_ACIKLAMA[tur]}</p>
      {!sabitUye && <div className="field"><label htmlFor="c_uye">Üye</label>
        <select id="c_uye" className={'inp' + (hata.uye ? ' invalid' : '')} value={uye} onChange={(e) => { setUye(e.target.value); setHata({}); }}>
          <option value="">Üye seçin</option>{tur === 'kesinti' && <option value="*">Bütün aktif üyeler ({aktif.length})</option>}
          {aktif.map((u) => <option key={u.id} value={u.id}>{u.no} – {u.ad}</option>)}</select>
        {hata.uye && <span className="err" role="alert"><CircleAlert aria-hidden />{hata.uye}</span>}</div>}
      {isaretliMi && <div className="field"><span className="lbl">{tur === 'acilis' ? 'Önceki dönemde' : 'Yön'}</span>
        <Segmented label="Bakiye yönü" value={yon} onChange={setYon} options={tur === 'acilis' ? [{ v: 'arti', l: 'Üye alacaklıydı' }, { v: 'eksi', l: 'Üye borçluydu' }] : [{ v: 'arti', l: 'Üyenin lehine (+)' }, { v: 'eksi', l: 'Üyenin aleyhine (−)' }]} /></div>}
      <SayiAlani etiket={toplu ? 'Üye başı tutar' : 'Tutar'} birim="₺" deger={tutar} onChange={(v) => { setTutar(v); setHata({}); }} hata={hata.tutar} otomatikOdak={!!sabitUye}
        ipucu={tur === 'odeme' && oneri ? `Şimdi ödenecek: ${tl(oneri)}` : tur === 'tahsilat' && oneri ? `Üyenin borcu: ${tl(oneri)}` : undefined} />
      {tur === 'acilis' ? <small className="muted">Tarih: cari başlangıcı ({gun(f.baslangic)}).</small> : <TarihAlani etiket="Tarih" deger={tarih} onChange={setTarih} min={new Date(f.baslangic + 'T00:00:00') > addDays(today(), -366) ? new Date(f.baslangic + 'T00:00:00') : addDays(today(), -366)} />}
      <MetinAlani etiket={tur === 'kesinti' || tur === 'duzeltme' ? 'Açıklama' : 'Açıklama (isteğe bağlı)'} deger={aciklama} onChange={(v) => { setAciklama(v); setHata({}); }} hata={hata.aciklama}
        liste={tur === 'kesinti' ? [`${yil} yılı aidatı`, 'Süt analiz kesintisi', 'Nakliye kesintisi', 'Sigorta kesintisi'] : tur === 'odeme' ? [`${ayAdi(ayAnahtar(new Date(yil, new Date().getMonth() - 1, 1)))} süt ödemesi`, 'Banka havalesi', 'Elden ödeme'] : undefined}
        yerTutucu={tur === 'kesinti' ? 'ör. 2027 yılı aidatı' : undefined} />
      {x && t > 0 && <Note icon={Landmark}>Yeni bakiye: <b className="num">{tl(Math.round((x.bakiye + etki) * 100) / 100)}</b> ({bakiyeSoz(x.bakiye + etki)})</Note>}
      {toplu && t > 0 && <Note icon={Landmark}>{aktif.length} üyenin her birine {tl(t)} kesinti yazılır (toplam {tl(t * aktif.length)}).</Note>}
      {hata.genel && <Note ton="danger" icon={CircleAlert}>{hata.genel}</Note>}
      <button className="btn primary block" disabled={bekle} onClick={gonder}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : 'Kaydet'}</button>
    </div>
  );
}

function BaslangicFormu({ f, kapat }: { f: FinansVeri; kapat: () => void }) {
  const { para, paraYenile, uyeler, fiyat, sut, devir, sutYukle } = useKoop();
  const { toast } = useApp();
  const [tarih, setTarih] = useState(new Date(f.baslangic + 'T00:00:00'));
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  // Sürüm 4.33 (R-03): tarih değişirse önce bakiyelere etkisi gösterilir, "Evet, değiştir" ile kaydedilir
  const [onay, setOnay] = useState<ReturnType<typeof baslangicEtkisi> | null>(null);
  const yeni = isoD(tarih), degisti = yeni !== f.baslangic;
  const onizle = async () => {
    setBekle(true);
    await sutYukle(yeni < f.baslangic ? yeni : f.baslangic);
    setBekle(false);
  };
  // yüklenen eski süt bir sonraki çizimde bağlama gelir; etki o zaman hesaplanır
  const [onizleIste, setOnizleIste] = useState(false);
  useEffect(() => { setOnay(null); setOnizleIste(false); }, [yeni]);
  useEffect(() => { if (onizleIste && !bekle) { setOnizleIste(false); setOnay(baslangicEtkisi(uyeler, f, fiyat, today(), sut, devir, yeni)); } }, [onizleIste, bekle, sut]); // eslint-disable-line react-hooks/exhaustive-deps
  const kaydet = async () => {
    setBekle(true);
    try { await para.baslangic(yeni); toast(`Cari başlangıcı: ${fmtD(tarih)}`); paraYenile(); kapat(); } catch (e) { setHata(paraHata(e)); setOnay(null); }
    setBekle(false);
  };
  return (
    <div className="form">
      <p style={{ margin: 0 }}>Cari hesaplar bu tarihten itibaren tutulur: bu tarihten önceki süt bedeli bakiyeye girmez; önceki dönemden kalan borç ve alacakları üyenin hesabına <b>Devreden bakiye</b> olarak yazın.</p>
      {!f.baslangicAyarli && <Note icon={CalendarClock}>Şu anki başlangıç ilk süt kaydınızın ayından kendiliğinden seçildi.</Note>}
      <TarihAlani etiket="Başlangıç tarihi" deger={tarih} onChange={(d) => { setTarih(d); setHata(''); }} min={addDays(today(), -3650)} />
      <small className="muted">Genellikle bir ayın 1'i seçilir (ör. Agrovia'ya geçtiğiniz ay). Öncesinde kayıt varsa değiştirilemez.</small>
      {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
      {onay ? <div className="koop-onay" role="alertdialog" aria-label="Başlangıç değişikliği onayı">
        <b>Başlangıç {fmtD(new Date(f.baslangic + 'T00:00:00'))} → {fmtD(tarih)} olsun mu?</b>
        {onay.uyeSay ? <>
          <p><b>{onay.uyeSay} üyenin</b> bakiyesi değişir. Bakiyeler toplamı: <b>{tl(onay.eskiToplam)}</b> → <b>{tl(onay.yeniToplam)}</b>
            {' '}(<span className={onay.fark < 0 ? 'eksi' : 'arti'}>{onay.fark > 0 ? '+' : ''}{tl(onay.fark)}</span>).</p>
          <ul>{onay.enBuyuk.map((x) => <li key={x.uye.id}>{x.uye.no} {x.uye.ad}: {tl(x.eski)} → {tl(x.yeni)}</li>)}</ul>
        </> : <p>Üye bakiyelerinde değişiklik olmaz.</p>}
        {onay.fiyatsizAylar.length > 0 && <small className="muted">Fiyatı girilmemiş ay hesaba girecek: {onay.fiyatsizAylar.map((a) => ayAd(new Date(a + '-01T00:00:00'))).join(', ')}. Aylık hesaptan fiyatını yazın.</small>}
        <div className="koop-onay-dugme"><button className="btn" onClick={() => setOnay(null)}>Vazgeç</button>
          <button className="btn primary" disabled={bekle} onClick={kaydet}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : 'Evet, değiştir'}</button></div>
      </div>
      : <button className="btn primary block" disabled={bekle || !degisti} onClick={async () => { await onizle(); setOnizleIste(true); }}><Check aria-hidden />{bekle ? 'Hesaplanıyor…' : 'Devam'}</button>}
    </div>
  );
}

function OdemeListesi({ f }: { f: FinansVeri }) {
  const { uyeler, fiyat, para, paraYenile, koop } = useKoop();
  const { toast } = useApp();
  const T = today(), buAy = ayAnahtar(T), basAy = f.baslangic.slice(0, 7);
  const aylar = useMemo(() => { const L: string[] = []; for (let d = new Date(T.getFullYear(), T.getMonth(), 1); ayAnahtar(d) >= basAy && L.length < 24; d = new Date(d.getFullYear(), d.getMonth() - 1, 1)) L.push(ayAnahtar(d)); return L; }, [basAy]); // eslint-disable-line react-hooks/exhaustive-deps
  const [ay, setAy] = useState(aylar[1] ?? aylar[0] ?? buAy);
  const [haric, setHaric] = useState<Set<string>>(() => new Set());
  const [onay, setOnay] = useState(false);
  const [tarih, setTarih] = useState(today());
  const [aciklama, setAciklama] = useState('');
  const [bekle, setBekle] = useState(false);
  const ozet = useMemo(() => cariOzetleri(uyeler, f, fiyat, T), [uyeler, f, fiyat]); // eslint-disable-line react-hooks/exhaustive-deps
  const L = useMemo(() => odemeListesi(ozet, f, fiyat, ay), [ozet, f, fiyat, ay]);
  useEffect(() => { setHaric(new Set()); setAciklama(`${ayAdi(ay)} süt ödemesi`); }, [ay]);
  const secili = L.satirlar.filter((s) => s.odenecek > 0 && !haric.has(s.uye.id));
  const secTop = secili.reduce((t, s) => t + s.odenecek, 0);
  const fAy = fiyat[ay];
  const excel = () => xlsxIndir(`kooperatif-odeme-listesi-${ay}`, 'Ödeme listesi', ['Üye no', 'Ad soyad', 'Köy', 'Telefon', `${ayAdi(ay)} süt (L)`, 'Fiyat (₺/L)', 'Süt bedeli (₺)', 'Devreden ve kesintiler (₺)', 'Ödenecek (₺)', 'Borç (₺)'],
    [...L.satirlar.map((s) => [s.uye.no, s.uye.ad, s.uye.koy ?? '', s.uye.telefon ?? '', s.ayKg, fAy ?? null, s.aySut, s.devreden, s.odenecek, s.borc || null]),
      ['', 'TOPLAM', '', '', L.kg, null, L.sut, null, L.odenecek, L.borc || null]]);
  const kaydet = async () => {
    setBekle(true);
    try {
      const n = await cariGonder(para, 'odeme', isoD(tarih), aciklama.trim() || `${ayAdi(ay)} süt ödemesi`, secili.map((s) => ({ uyeId: s.uye.id, tutar: s.odenecek })));
      if (n == null) { toast(YAZILMADI); setOnay(false); setBekle(false); paraYenile(); return; }
      toast(`${n} üyenin ödemesi kaydedildi (${tl(secTop)})`); setOnay(false); paraYenile();
    } catch (e) { toast(paraHata(e)); if (sonucBelirsizMi(e)) paraYenile(); }
    setBekle(false);
  };
  return (
    <>
      <FinansSekme />
      <div className="page-title koop-yazdirma"><h1 style={{ flex: 1 }}>Ödeme listesi</h1>
        <button className="btn sm" onClick={excel} disabled={!L.satirlar.length}><Download aria-hidden />Excel'e indir</button>
        <button className="btn sm" onClick={() => window.print()} disabled={!L.satirlar.length}><Printer aria-hidden />Yazdır</button></div>
      <h2 className="koop-baski-baslik">{koop.ad} – {ayAdi(ay)} süt ödeme listesi</h2>
      <div className="koop-sut-ust koop-yazdirma">
        <div className="field"><label htmlFor="o_ay">Ay</label><select id="o_ay" className="inp" value={ay} onChange={(e) => setAy(e.target.value)}>{aylar.map((a) => <option key={a} value={a}>{ayAdi(a)}{a === buAy ? ' (bu ay, şimdiye kadar)' : ''}</option>)}</select></div>
      </div>
      {L.fiyatYok ? <Note ton="warn" icon={CircleAlert}><b>{ayAdi(ay)} süt fiyatı girilmemiş.</b> Ödenecek tutarlar fiyat girilince hesaplanır. <NavLink to={`/kooperatif/hesap?ay=${ay}`}>Aylık hesap'tan fiyatı girin.</NavLink></Note>
        : L.oncekiFiyatsiz.length > 0 && <Note ton="warn" icon={CircleAlert}>{L.oncekiFiyatsiz.map(ayAdi).join(', ')} süt fiyatı girilmemiş; o ayların sütü listeye eklenmedi.</Note>}
      <KoopMustahsilNot koopId={koop.id} f={f} fiyat={fAy} ay={ay} />
      <div className="yonetim-kutular">
        <div className="stat"><span className="lbl"><Wallet aria-hidden />Ödenecek toplam</span><span className="val num">{tl(L.odenecek)}</span><span className="muted">{L.satirlar.filter((s) => s.odenecek > 0).length} üye{fAy ? ` • ${ayAdi(ay)} ₺${nf(fAy, 2)} / L` : ''}</span></div>
        <div className="stat"><span className="lbl"><HandCoins aria-hidden />Borçlu üyeler</span><span className="val num">{tl(L.borc)}</span><span className="muted">{L.satirlar.filter((s) => s.borc > 0).length} üyenin borcu sütünden fazla</span></div>
      </div>
      {!L.satirlar.length ? <EmptyState icon={Wallet} title="Bu ay için ödenecek yok" text="Seçilen ayda süt veya açık bakiye bulunmuyor." /> : <>
        <div className="card koop-cizelge">
          <table className="sut-gecmis koop-tablo koop-odeme">
            <thead><tr><th className="koop-yazdirma"><span className="sr-only">Seç</span></th><th>No</th><th>Üye</th><th className="gizle-dar">Süt (L)</th><th className="gizle-dar">Süt bedeli</th><th className="gizle-dar">Devreden, kesinti</th><th>Ödenecek</th></tr></thead>
            <tbody>{L.satirlar.map((s) => (
              <tr key={s.uye.id} className={s.odenecek > 0 ? '' : 'bos'}>
                <td className="koop-yazdirma">{s.odenecek > 0 && <input type="checkbox" aria-label={`${s.uye.ad} ödenecekler listesinde`} checked={!haric.has(s.uye.id)}
                  onChange={(e) => setHaric((h) => { const y = new Set(h); if (e.target.checked) y.delete(s.uye.id); else y.add(s.uye.id); return y; })} />}</td>
                <td className="num">{s.uye.no}</td><td><b>{s.uye.ad}</b><small className="muted"> {s.uye.koy}</small></td>
                <td className="num gizle-dar">{s.ayKg ? nf(s.ayKg, 1) : '–'}</td><td className="num gizle-dar">{s.aySut == null ? '–' : tl(s.aySut)}</td>
                <td className="num gizle-dar">{s.devreden ? isaretli(s.devreden) : '–'}</td>
                <td className={'num bakiye ' + (s.borc > 0 ? 'eksi' : '')}>{s.odenecek > 0 ? <b>{tl(s.odenecek)}</b> : s.borc > 0 ? <><b>{tl(-s.borc)}</b><small>Borçlu</small></> : L.fiyatYok && s.ayKg > 0 ? <small>Fiyat bekleniyor</small> : <small>Hesap kapalı</small>}</td>
              </tr>))}</tbody>
            <tfoot><tr><td className="koop-yazdirma"></td><td></td><td><b>Toplam</b></td><td className="num gizle-dar"><b>{nf(L.kg, 1)}</b></td><td className="num gizle-dar"><b>{tl(L.sut)}</b></td><td className="gizle-dar"></td><td className="num"><b>{tl(L.odenecek)}</b></td></tr></tfoot>
          </table>
        </div>
        {secili.length > 0 && !L.fiyatYok && <div className="koop-alt koop-yazdirma"><span><b className="num">{tl(secTop)}</b> <span className="muted">• {secili.length} üye</span></span>
          <button className="btn primary" onClick={() => setOnay(true)}><Check aria-hidden />Ödendi işaretle</button></div>}
      </>}
      <p className="muted koop-ipucu">Ödenecek = {ayAdi(ay)} sonuna kadarki süt bedeli − yem, avans, kesinti ve yapılmış ödemeler (sonraki ayın sütü henüz ödenmez). Ödemeyi yapınca "Ödendi işaretle" deyin: her üyenin carisine ödeme yazılır ve liste sıfırlanır. Borcu sütünden fazla olan üye ödeme almaz; borcu bir sonraki aya devreder.</p>
      <BottomSheet open={onay} title="Ödemeleri kaydet" onClose={() => setOnay(false)}>
        {onay && <div className="form">
          <p style={{ margin: 0 }}><b>{secili.length} üyeye toplam {tl(secTop)}</b> ödendi olarak her üyenin carisine yazılacak.</p>
          <TarihAlani etiket="Ödeme tarihi" deger={tarih} onChange={setTarih} min={new Date(f.baslangic + 'T00:00:00') > addDays(today(), -366) ? new Date(f.baslangic + 'T00:00:00') : addDays(today(), -366)} />
          <MetinAlani etiket="Açıklama" deger={aciklama} onChange={setAciklama} />
          <button className="btn primary block" disabled={bekle} onClick={() => void kaydet()}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : 'Ödendi olarak kaydet'}</button>
          <small className="muted">Yanlış kaydı üyenin hesap ekstresinden gerekçeyle iptal edebilirsiniz.</small>
        </div>}
      </BottomSheet>
    </>
  );
}

