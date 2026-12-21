/**
 * Kooperatif deposu ve yem satışı (Sürüm 3.94; 20270106000001_kooperatif_para.sql): yemlerin stoğu, fabrikadan alış,
 * sayım, fire, düzeltme ve üyelere satış. Satış depodan düşer; "Cariye yaz" seçilirse üyenin carisine borç yazılır
 * (Finans › Cari hesaplar). Kayıtlar silinmez, gerekçeyle iptal edilir. Yalnız kooperatif yöneticisi görür.
 * Sürüm 4.00: "Götürülecek" – yönetici üyeye götürülecek yemi yazar ve bir çalışana atar; çalışan "Teslim ettim" deyince
 * (veya yönetici "Teslim edildi" deyince) depodan düşer ve cariye yazılır.
 */
import { useEffect, useMemo, useState } from 'react';
import { aramaEslesir } from '../domain/hayvan';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Ban, Bell, Check, CircleAlert, ClipboardCheck, Download, PackageCheck, PackageMinus, PackagePlus, Pencil, Search, ShoppingCart, Truck, UserRound, Warehouse, Wheat } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { addDays, ayAd, fmtD, isoD, neZaman, nf, tl, today } from '../lib/format';
import { Badge, EmptyState, Note, Segmented, type Ton } from '../components/ui';
import { MetinAlani, SayiAlani, TarihAlani, sayi, yaz } from '../components/form';
import { BottomSheet } from '../components/BottomSheet';
import { xlsxIndir } from '../lib/xlsx';
import { calisanAdi, type KoopCalisan, type KoopUye, type KoopYem } from '../domain/kooperatif';
import { cariOzetleri, DEPO_RAHAT_GUN, limitKontrol, limitNotu, type FinansVeri, type KrediLimit } from '../domain/koopPara';
import { onayla } from '../components/Onay';
import { DEPO_DURUM_AD, DEPO_TUR_AD, depoDurum, depoSeyri, kacGunYeter, satisGecerli, satisTutar, type DepoDurum, type DepoGirisTur, type DepoHareket, type DepoKalem, type Odeme, type Teslim, type YemSatis } from '../domain/koopPara';
import { PARA_EK, paraHata } from '../data/koopPara';
import { useKoop } from './koopBaglam';
import { TeslimFotoSec, TeslimFotosu } from '../components/KoopYemGorev';
import { teslimFotoHazirla } from '../data/koopYemTeslim';

const DURUM_TON: Record<DepoDurum, Ton> = { yok: 'neutral', eksi: 'danger', bitti: 'danger', kritik: 'warn', yeterli: 'ok' };
const gun = (t: string) => fmtD(new Date(t + 'T00:00:00'));
const mk = (n: number, b: string) => nf(n, Number.isInteger(n) ? 0 : 2) + ' ' + b;
const ayKey = (t: string) => t.slice(0, 7);
const ayAdi = (a: string) => ayAd(new Date(Number(a.slice(0, 4)), Number(a.slice(5, 7)) - 1, 1));

export function KoopDepo() {
  const { yonetici } = useKoop();
  // Depo ve satış yalnız yöneticinindir (Bölüm 43.5.10: toplayıcı fiyat ve tutar görmez)
  return yonetici ? <DepoIcerik /> : <Navigate to="/kooperatif" replace />;
}

function DepoIcerik() {
  const { yem, depo, paraEki, para, paraSurum, paraYenile, uyeler } = useKoop();
  const { toast } = useApp();
  const nav = useNavigate();
  const [sp, setSp] = useSearchParams();
  const gorunum = sp.get('g') === 'satis' ? 'satis' : sp.get('g') === 'gotur' ? 'gotur' : 'stok';
  const [satislar, setSatislar] = useState<YemSatis[] | null>(null);
  const [satisFormu, setSatisFormu] = useState<{ yemId?: string } | null>(null);
  const [gonderFormu, setGonderFormu] = useState(false);
  const [kalem, setKalem] = useState<string | null>(null);
  const [hareket, setHareket] = useState<{ yemId: string; tur: DepoGirisTur } | null>(null);
  const [satisSec, setSatisSec] = useState<YemSatis | null>(null);
  useEffect(() => {
    if (paraEki === false) return;
    let iptal = false;
    para.satislar().then((s) => { if (!iptal) setSatislar(s); }).catch((e) => { if (!iptal) { setSatislar([]); toast(paraHata(e)); } });
    return () => { iptal = true; };
  }, [para, paraSurum, paraEki]); // eslint-disable-line react-hooks/exhaustive-deps

  const kalemler = useMemo(() => new Map((depo ?? []).map((k) => [k.yemId, k])), [depo]);
  const L = (yem ?? []).filter((y) => y.aktif || (kalemler.get(y.id)?.hareket ?? 0) > 0);
  const T = isoD(today()), buAy = T.slice(0, 7);
  const ok = (satislar ?? []).filter(satisGecerli);
  const bekleyen = (satislar ?? []).filter((s) => s.durum === 'bekliyor');
  const aySat = ok.filter((s) => s.tarih.startsWith(buAy)), bugunSat = ok.filter((s) => s.tarih === T);
  const azalan = L.filter((y) => y.aktif && ['kritik', 'bitti', 'eksi', 'yok'].includes(depoDurum(kalemler.get(y.id) ?? { yemId: y.id, stok: 0, son30Satis: 0, hareket: 0 })));
  const topla = (l: YemSatis[]) => l.reduce((t, s) => t + s.tutar, 0);

  if (paraEki === false) return <><div className="page-title"><h1>Depo</h1></div>
    <Note ton="warn" icon={CircleAlert}><b>Depo ve yem satışı henüz açılmadı.</b> {PARA_EK} Çalıştırınca yem stoğunuzu, fabrikadan alışları, sayımı ve üyelere satışları buradan tutarsınız; cariye yazılan satış üyenin hesabına borç olarak düşer.</Note></>;
  if (yem == null || depo == null) return <><div className="page-title"><h1>Depo</h1></div><p className="muted">Yükleniyor…</p></>;
  if (!yem.length) return <><div className="page-title"><h1>Depo</h1></div>
    <EmptyState icon={Wheat} title="Önce sattığınız yemleri ekleyin" text="Özet sayfasındaki Yem fiyatları kartından yemlerinizi ve fiyatlarını ekleyin; stok, alış ve satışlar burada tutulur."
      action={<button className="btn primary" onClick={() => nav('/kooperatif')}>Yem fiyatlarına git</button>} /></>;

  const stokExcel = () => xlsxIndir(`kooperatif-depo-${T}`, 'Depo', ['Yem', 'Birim', 'Stok', 'Kritik seviye', 'Durum', 'Son sayım', 'Son alış', 'Son 30 gün satış', 'Kaç gün yeter'],
    L.map((y) => { const k = kalemler.get(y.id); return [y.ad, y.birim, k?.stok ?? 0, k?.kritik ?? null, k ? DEPO_DURUM_AD[depoDurum(k)] : '', k?.sayimTarih ? new Date(k.sayimTarih + 'T00:00:00') : null,
      k?.sonAlis ? new Date(k.sonAlis + 'T00:00:00') : null, k?.son30Satis ?? 0, k ? kacGunYeter(k) : null]; }));
  return (
    <>
      <div className="page-title koop-yazdirma"><h1 style={{ flex: 1 }}>Depo</h1>
        {gorunum === 'stok' && <button className="btn sm" onClick={() => setHareket({ yemId: L[0]?.id ?? yem[0].id, tur: 'alis' })}><PackagePlus aria-hidden />Fabrikadan alış</button>}
        {gorunum === 'gotur' ? <button className="btn sm primary" onClick={() => setGonderFormu(true)}><Truck aria-hidden />Yem gönder</button>
          : <button className="btn sm primary" onClick={() => setSatisFormu({})}><ShoppingCart aria-hidden />Yem sat</button>}</div>
      <div className="yonetim-kutular">
        <div className="stat"><span className="lbl"><ShoppingCart aria-hidden />{ayAd(today())} satış</span><span className="val num">{tl(topla(aySat), 0)}</span><span className="muted">{aySat.length} satış • cariye {tl(topla(aySat.filter((s) => s.odeme === 'cari')), 0)}</span></div>
        <div className="stat"><span className="lbl"><Check aria-hidden />Bugün satılan</span><span className="val num">{tl(topla(bugunSat), 0)}</span><span className="muted">{bugunSat.length} satış</span></div>
        <button className={'stat koop-bugun' + (azalan.length ? '' : ' sakin')} onClick={() => setSp({})}><span className="lbl"><Bell aria-hidden />Azalan yem</span><span className="val num">{azalan.length} <small>/ {L.filter((y) => y.aktif).length} kalem</small></span>
          <span className="muted">{azalan.length ? azalan.map((y) => y.ad).slice(0, 2).join(', ') + (azalan.length > 2 ? '…' : '') : 'Stoklar yeterli'}</span></button>
      </div>
      <Segmented label="Depo görünümü" value={gorunum} onChange={(v) => setSp(v === 'stok' ? {} : { g: v })}
        options={[{ v: 'stok', l: 'Stok' }, { v: 'gotur', l: bekleyen.length ? `Götürülecek (${bekleyen.length})` : 'Götürülecek' }, { v: 'satis', l: 'Satışlar' }]} />
      {gorunum === 'stok' ? <>
        <ul className="depo-liste">{L.map((y) => { const k = kalemler.get(y.id) ?? { yemId: y.id, stok: 0, son30Satis: 0, hareket: 0 }; const d = depoDurum(k), g = kacGunYeter(k); return (
          <li key={y.id} className={y.aktif ? '' : 'pasif'}><button type="button" onClick={() => setKalem(y.id)} aria-label={`${y.ad} stok ayrıntısı`}>
            <span className="ad"><b>{y.ad}</b><small>{y.birim === 'torba' && y.torbaKg ? `${nf(y.torbaKg)} kg torba` : y.birim}{!y.aktif ? ' • satışta değil' : ''}{k.sayimTarih ? ` • sayım ${gun(k.sayimTarih)}` : ''}</small></span>
            <span className="stok num"><b className={k.stok < 0 ? 'eksi' : ''}>{nf(k.stok, Number.isInteger(k.stok) ? 0 : 2)}</b><small>{y.birim}</small></span>
            <span className="durum"><Badge ton={DURUM_TON[d]}>{DEPO_DURUM_AD[d]}</Badge>{g != null && <small className="muted">{d === 'kritik' && g > DEPO_RAHAT_GUN ? `belirlediğiniz seviyenin altında; satış hızıyla ~${nf(g)} gün yeter` : `~${nf(g)} gün yeter`}</small>}</span>
          </button></li>); })}</ul>
        <div className="koop-dugmeler koop-yazdirma"><button className="btn sm" onClick={stokExcel}><Download aria-hidden />Stok listesini indir</button></div>
        <p className="muted koop-ipucu">Stok: son sayımda sayılan + sonraki alışlar − satışlar − fire. Bir yeme dokunun: alış, sayım, fire ve düzeltme girin, hareketleri görün. "~gün yeter" son 30 günün satış hızına göredir.</p>
      </> : gorunum === 'gotur' ? <GoturListesi satislar={satislar} uyeler={uyeler} sec={setSatisSec} yeni={() => setGonderFormu(true)} />
        : <SatisListesi satislar={satislar} uyeler={uyeler} sec={setSatisSec} />}

      <BottomSheet open={!!kalem} title={yem.find((y) => y.id === kalem)?.ad ?? ''} onClose={() => setKalem(null)}>
        {kalem && <KalemDetay y={yem.find((y) => y.id === kalem)!} k={kalemler.get(kalem)} hareketEkle={(tur) => setHareket({ yemId: kalem, tur })} sat={() => { setSatisFormu({ yemId: kalem }); setKalem(null); }} />}
      </BottomSheet>
      <BottomSheet open={!!hareket} title={hareket ? `${DEPO_TUR_AD[hareket.tur]}` : ''} onClose={() => setHareket(null)}>
        {hareket && <HareketFormu key={hareket.yemId + hareket.tur} ilk={hareket} yemler={L.length ? L : yem} kalemler={kalemler}
          bitti={(m) => { setHareket(null); toast(m); paraYenile(); }} />}
      </BottomSheet>
      <BottomSheet open={!!satisFormu} title="Yem sat" onClose={() => setSatisFormu(null)}>
        {satisFormu && <SatisFormu yemId={satisFormu.yemId} yemler={yem.filter((y) => y.aktif)} uyeler={uyeler.filter((u) => u.aktif)} kalemler={kalemler}
          bitti={(m) => { setSatisFormu(null); toast(m); paraYenile(); }} />}
      </BottomSheet>
      <BottomSheet open={gonderFormu} title="Yem gönder" onClose={() => setGonderFormu(false)}>
        {gonderFormu && <GonderFormu yemler={yem.filter((y) => y.aktif)} uyeler={uyeler.filter((u) => u.aktif)} kalemler={kalemler}
          bitti={(m) => { setGonderFormu(false); toast(m); paraYenile(); if (gorunum !== 'gotur') setSp({ g: 'gotur' }); }} />}
      </BottomSheet>
      <BottomSheet open={!!satisSec} title={satisSec?.durum === 'bekliyor' ? 'Götürülecek yem' : 'Satış'} onClose={() => setSatisSec(null)}>
        {satisSec?.durum === 'bekliyor' ? <GonderiDetay s={satisSec} uye={uyeler.find((u) => u.id === satisSec.uyeId)} bitti={(m) => { setSatisSec(null); toast(m); paraYenile(); }} />
          : satisSec && <SatisDetay s={satisSec} uye={uyeler.find((u) => u.id === satisSec.uyeId)} bitti={(m) => { setSatisSec(null); toast(m); paraYenile(); }} />}
      </BottomSheet>
    </>
  );
}

function SatisListesi({ satislar, uyeler, sec }: { satislar: YemSatis[] | null; uyeler: KoopUye[]; sec: (s: YemSatis) => void }) {
  const aylar = useMemo(() => { const s = new Set((satislar ?? []).map((x) => ayKey(x.tarih))); s.add(isoD(today()).slice(0, 7)); return [...s].sort().reverse(); }, [satislar]);
  const [ay, setAy] = useState(aylar[0]);
  const [ara, setAra] = useState('');
  const U = useMemo(() => new Map(uyeler.map((u) => [u.id, u])), [uyeler]);
  if (satislar == null) return <p className="muted">Yükleniyor…</p>;
  const L = satislar.filter((s) => s.durum !== 'bekliyor' && ayKey(s.tarih) === ay && aramaEslesir(ara, U.get(s.uyeId)?.ad, U.get(s.uyeId)?.no, s.yemAd));
  const ok = L.filter(satisGecerli), cari = ok.filter((s) => s.odeme === 'cari');
  const top = (l: YemSatis[]) => l.reduce((t, s) => t + s.tutar, 0);
  const excel = () => xlsxIndir(`kooperatif-yem-satislari-${ay}`, 'Yem satışları', ['Tarih', 'Üye no', 'Üye', 'Yem', 'Miktar', 'Birim', 'Birim fiyat (₺)', 'Tutar (₺)', 'Ödeme', 'Teslim', 'Not', 'Durum', 'Kaydeden'],
    L.map((s) => [new Date(s.tarih + 'T00:00:00'), U.get(s.uyeId)?.no ?? '', U.get(s.uyeId)?.ad ?? '', s.yemAd, s.miktar, s.birim, s.birimFiyat, s.tutar, s.odeme === 'cari' ? 'Cari' : 'Peşin',
      s.teslim === 'arac' ? 'Araçla' : 'Depodan', s.aciklama ?? '', s.durum === 'iptal' ? 'İptal: ' + (s.iptalGerekce ?? '') : 'Teslim edildi', s.olusturanAd ?? '']));
  return (
    <>
      <div className="koop-sut-ust">
        <div className="field"><label htmlFor="d_ay">Ay</label><select id="d_ay" className="inp" value={ay} onChange={(e) => setAy(e.target.value)}>{aylar.map((a) => <option key={a} value={a}>{ayAdi(a)}</option>)}</select></div>
        <div className="field"><label htmlFor="d_ara">Ara</label><div className="koop-ara"><Search aria-hidden /><input id="d_ara" className="inp" value={ara} onChange={(e) => setAra(e.target.value)} placeholder="Üye adı, no veya yem" /></div></div>
      </div>
      {!L.length ? <EmptyState icon={ShoppingCart} title="Bu ay satış yok" text={'Üyeye yem verdiğinizde "Yem sat" ile kaydedin: depodan düşer, isterseniz üyenin carisine borç yazılır.'} /> : <>
        <ul className="depo-satislar">{L.map((s) => { const u = U.get(s.uyeId); return (
          <li key={s.id} className={s.durum === 'iptal' ? 'iptal' : ''}><button type="button" onClick={() => sec(s)}>
            <span className="tarih num">{s.tarih.slice(8, 10)}.{s.tarih.slice(5, 7)}</span>
            <span className="ad"><b>{u?.ad ?? 'Üye'}</b><small>{s.yemAd} • {mk(s.miktar, s.birim)} × {tl(s.birimFiyat)}{s.teslim === 'arac' ? ' • araçla' : ''}</small></span>
            <span className="tutar"><b className="num">{tl(s.tutar)}</b>{s.durum === 'iptal' ? <Badge ton="danger">İptal</Badge> : <Badge ton={s.odeme === 'cari' ? 'earth' : 'neutral'}>{s.odeme === 'cari' ? 'Cari' : 'Peşin'}</Badge>}</span>
          </button></li>); })}</ul>
        <p className="koop-toplam"><b>{ok.length} satış • {tl(top(ok))}</b> <span className="muted">(cariye {tl(top(cari))}, peşin {tl(top(ok) - top(cari))})</span></p>
        <div className="koop-dugmeler"><button className="btn sm" onClick={excel}><Download aria-hidden />Excel'e indir</button></div>
      </>}
    </>
  );
}

function KalemDetay({ y, k, hareketEkle, sat }: { y: KoopYem; k?: DepoKalem; hareketEkle: (t: DepoGirisTur) => void; sat: () => void }) {
  const { para, paraSurum, paraYenile } = useKoop();
  const { toast } = useApp();
  const [H, setH] = useState<DepoHareket[] | null>(null);
  const [kritik, setKritik] = useState(k?.kritik != null ? yaz(k.kritik, 2) : '');
  const [iptalSec, setIptalSec] = useState<string | null>(null);
  const [gerekce, setGerekce] = useState('');
  const [bekle, setBekle] = useState(false);
  useEffect(() => { let iptal = false; para.hareketler(y.id).then((h) => { if (!iptal) setH(h); }).catch((e) => { if (!iptal) { setH([]); toast(paraHata(e)); } }); return () => { iptal = true; }; }, [para, y.id, paraSurum]); // eslint-disable-line react-hooks/exhaustive-deps
  const seyir = useMemo(() => depoSeyri(H ?? []).reverse(), [H]);
  const stok = k?.stok ?? 0;
  const kritikKaydet = async () => {
    const v = kritik.trim() ? sayi(kritik, NaN) : null;
    if (v != null && !(v >= 0)) return toast('Kritik seviyeyi doğru yazın.');
    try { await para.kritik(y.id, v); toast(v == null ? 'Kritik seviye kaldırıldı' : `Kritik seviye: ${mk(v, y.birim)}`); paraYenile(); } catch (e) { toast(paraHata(e)); }
  };
  const iptalEt = async (h: DepoHareket) => {
    if (gerekce.trim().length < 3) return toast('İptal gerekçesini yazın.');
    setBekle(true);
    try { await para.hareketIptal(h.id, gerekce.trim()); setIptalSec(null); setGerekce(''); toast(`${DEPO_TUR_AD[h.tur]} kaydı iptal edildi`); paraYenile(); } catch (e) { toast(paraHata(e)); }
    setBekle(false);
  };
  return (
    <div className="form">
      <div className="ozet num koop-uye-ozet">
        <div><span>Stok</span><b className={stok < 0 ? 'neg' : ''}>{mk(stok, y.birim)}</b><small className="muted">{k?.sayimTarih ? `Son sayım ${gun(k.sayimTarih)}` : 'Sayım yapılmadı'}</small></div>
        <div><span>Son 30 gün satış</span><b>{mk(k?.son30Satis ?? 0, y.birim)}</b><small className="muted">{k?.sonAlis ? `Son alış ${gun(k.sonAlis)}` : 'Alış girilmedi'}</small></div>
      </div>
      <div className="koop-dugmeler">
        <button className="btn sm primary" onClick={sat} disabled={!y.aktif}><ShoppingCart aria-hidden />Yem sat</button>
        <button className="btn sm" onClick={() => hareketEkle('alis')}><PackagePlus aria-hidden />Fabrikadan alış</button>
        <button className="btn sm" onClick={() => hareketEkle('sayim')}><ClipboardCheck aria-hidden />Sayım</button>
        <button className="btn sm" onClick={() => hareketEkle('fire')}><PackageMinus aria-hidden />Fire / kayıp</button>
        <button className="btn sm" onClick={() => hareketEkle('duzeltme')}><Pencil aria-hidden />Düzeltme</button>
      </div>
      <div className="field"><label htmlFor="d_kritik">Kritik seviye ({y.birim})</label>
        <div className="koop-fiyat"><input id="d_kritik" className="inp num" inputMode="decimal" value={kritik} placeholder="ör. 50" onChange={(e) => setKritik(e.target.value.replace(/[^\d,.]/g, ''))} />
          <button className="btn" onClick={kritikKaydet}><Check aria-hidden />Kaydet</button></div>
        <span className="hint">Stok bu seviyeye inince "Azaldı" uyarısı çıkar. Eşik yazmasanız da stok son 30 günün satışıyla 2 haftadan az yetecekse uyarı çıkar.</span></div>
      <h3 className="koop-alt-baslik">Hareketler</h3>
      {H == null ? <p className="muted">Yükleniyor…</p> : !seyir.length ? <p className="muted" style={{ margin: 0 }}>Henüz hareket yok. Depodaki miktarı girmek için önce <b>Sayım</b> yapın; sonra fabrikadan gelenleri <b>Fabrikadan alış</b> ile girin.</p> :
        <ul className="depo-hareketler">{seyir.map(({ h, kalan }) => (
          <li key={h.id} className={h.iptal ? 'iptal' : ''}>
            <div className="ust"><span><b>{DEPO_TUR_AD[h.tur]}</b> <span className="muted">• {gun(h.tarih)}</span></span>
              <b className={'num ' + (h.tur === 'sayim' ? '' : h.miktar < 0 ? 'eksi' : 'arti')}>{h.tur === 'sayim' ? `Sayılan ${mk(h.sayilan ?? 0, y.birim)}` : (h.miktar > 0 ? '+' : '−') + mk(Math.abs(h.miktar), y.birim)}</b></div>
            <div className="alt muted">{h.tur === 'sayim' && h.miktar !== 0 ? `Fark ${h.miktar > 0 ? '+' : '−'}${mk(Math.abs(h.miktar), y.birim)} • ` : ''}{h.birimMaliyet ? `Alış ${tl(h.birimMaliyet)} / ${y.birim} • ` : ''}{h.aciklama ? h.aciklama + ' • ' : ''}{h.olusturanAd ?? ''}{!h.iptal && ` • kalan ${mk(kalan, y.birim)}`}</div>
            {h.iptal && <div className="alt iptal-not"><Ban aria-hidden />İptal: {h.iptalGerekce}{h.iptalEdenAd ? ` (${h.iptalEdenAd}${h.iptalZaman ? ', ' + neZaman(h.iptalZaman) : ''})` : ''}</div>}
            {!h.iptal && h.tur !== 'satis' && h.tur !== 'iade' && (iptalSec === h.id ? <div className="iptal-form">
                <input className="inp" aria-label="İptal gerekçesi" value={gerekce} onChange={(e) => setGerekce(e.target.value)} placeholder="Gerekçe (ör. yanlış miktar girildi)" autoFocus />
                <button className="btn sm danger" disabled={bekle} onClick={() => void iptalEt(h)}>İptal et</button><button className="btn sm ghost" onClick={() => setIptalSec(null)}>Vazgeç</button></div>
              : <button className="linkbtn" onClick={() => { setIptalSec(h.id); setGerekce(''); }}>Kaydı iptal et</button>)}
          </li>))}</ul>}
      {seyir.some(({ h }) => h.tur === 'satis') && <small className="muted">Satış kayıtları Depo › Satışlar listesinden iptal edilir; stok ve cari birlikte geri alınır.</small>}
    </div>
  );
}

function HareketFormu({ ilk, yemler, kalemler, bitti }: { ilk: { yemId: string; tur: DepoGirisTur }; yemler: KoopYem[]; kalemler: Map<string, DepoKalem>; bitti: (m: string) => void }) {
  const { para } = useKoop();
  const [yemId, setYemId] = useState(ilk.yemId);
  const tur = ilk.tur;
  const [miktar, setMiktar] = useState('');
  const [maliyet, setMaliyet] = useState('');
  const [yon, setYon] = useState<'ekle' | 'dus'>('ekle');
  const [tarih, setTarih] = useState(today());
  const [aciklama, setAciklama] = useState('');
  const [hata, setHata] = useState<Record<string, string>>({});
  const [bekle, setBekle] = useState(false);
  const y = yemler.find((x) => x.id === yemId) ?? yemler[0];
  const stok = kalemler.get(y.id)?.stok ?? 0;
  const m = sayi(miktar, NaN);
  const gonder = async () => {
    const h: Record<string, string> = {};
    if (!(tur === 'sayim' ? m >= 0 : m > 0)) h.miktar = 'Miktarı yazın.';
    if (tur === 'duzeltme' && aciklama.trim().length < 3) h.aciklama = 'Düzeltmenin nedenini yazın.';
    const f = maliyet.trim() ? sayi(maliyet, NaN) : undefined;
    if (f !== undefined && !(f > 0)) h.maliyet = 'Fiyatı doğru yazın veya boş bırakın.';
    setHata(h); if (Object.keys(h).length) return;
    setBekle(true);
    try {
      await para.hareketEkle({ yemId: y.id, tur, miktar: tur === 'duzeltme' && yon === 'dus' ? -m : m, tarih: isoD(tarih), birimMaliyet: tur === 'alis' ? f : undefined, aciklama: aciklama.trim() || undefined });
      bitti(tur === 'alis' ? `${y.ad}: ${mk(m, y.birim)} alış girildi` : tur === 'sayim' ? `${y.ad} sayımı kaydedildi: ${mk(m, y.birim)}` : tur === 'fire' ? `${y.ad}: ${mk(m, y.birim)} fire düşüldü` : `${y.ad} stoğu düzeltildi`);
    } catch (e) { setHata({ genel: paraHata(e) }); }
    setBekle(false);
  };
  return (
    <div className="form">
      <div className="field"><label htmlFor="h_yem">Yem</label><select id="h_yem" className="inp" value={y.id} onChange={(e) => setYemId(e.target.value)}>
        {yemler.map((x) => <option key={x.id} value={x.id}>{x.ad} – stok {mk(kalemler.get(x.id)?.stok ?? 0, x.birim)}</option>)}</select></div>
      {tur === 'duzeltme' && <div className="field"><span className="lbl">Yön</span><Segmented label="Düzeltme yönü" value={yon} onChange={setYon} options={[{ v: 'ekle', l: 'Stoğa ekle' }, { v: 'dus', l: 'Stoktan düş' }]} /></div>}
      <SayiAlani etiket={tur === 'sayim' ? `Sayılan miktar (${y.birim})` : `Miktar (${y.birim})`} birim={y.birim} deger={miktar} onChange={(v) => { setMiktar(v); setHata({}); }} hata={hata.miktar} otomatikOdak
        ipucu={tur === 'sayim' ? <>Kayıtlı stok: <b>{mk(stok, y.birim)}</b>{miktar.trim() && m >= 0 ? <> • fark <b>{m - stok >= 0 ? '+' : '−'}{mk(Math.abs(Math.round((m - stok) * 100) / 100), y.birim)}</b></> : null}. Sayım stoğu bu sayıya eşitler.</>
          : tur === 'fire' ? 'Islanan, yırtılan, bozulan yem stoktan düşer.' : undefined} />
      {tur === 'alis' && <SayiAlani etiket={`Alış fiyatı (₺ / ${y.birim}, isteğe bağlı)`} birim="₺" deger={maliyet} onChange={setMaliyet} hata={hata.maliyet} ipucu={`Satış fiyatı ${tl(y.fiyat)}`} />}
      <TarihAlani etiket="Tarih" deger={tarih} onChange={setTarih} min={addDays(today(), -366)} />
      <MetinAlani etiket={tur === 'duzeltme' ? 'Neden' : tur === 'alis' ? 'Not (ör. fatura no, isteğe bağlı)' : 'Not (isteğe bağlı)'} deger={aciklama} onChange={(v) => { setAciklama(v); setHata({}); }} hata={hata.aciklama}
        yerTutucu={tur === 'duzeltme' ? 'ör. Yanlış girilen alış düzeltildi' : tur === 'fire' ? 'ör. Yağmurda ıslandı' : undefined} />
      {hata.genel && <Note ton="danger" icon={CircleAlert}>{hata.genel}</Note>}
      <button className="btn primary block" disabled={bekle} onClick={gonder}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : 'Kaydet'}</button>
    </div>
  );
}

function SatisFormu({ yemId, yemler, uyeler, kalemler, bitti }: { yemId?: string; yemler: KoopYem[]; uyeler: KoopUye[]; kalemler: Map<string, DepoKalem>; bitti: (m: string) => void }) {
  const { para, fiyat: sutFiyat, yonetici } = useKoop();
  // Sürüm 4.48 (dış test raporu 6, H14): cariye satışta üyenin bakiyesi gösterilir; borçlu üyeye satış uyarıyla yapılır (engellenmez)
  const [finans, setFinans] = useState<FinansVeri | null>(null);
  useEffect(() => { if (!yonetici) return; let iptal = false; para.finans().then((x) => { if (!iptal) setFinans(x); }, () => undefined); return () => { iptal = true; }; }, [para, yonetici]);
  // Sürüm 4.56: kredi limiti – cariye satış limiti aşarsa kırmızı uyarı; "Yine de kaydet" onayıyla kaydedilir, nota işlenir
  const [limitler, setLimitler] = useState<KrediLimit | null>(null);
  useEffect(() => { if (!yonetici) return; let iptal = false; para.limitler().then((x) => { if (!iptal) setLimitler(x); }, () => undefined); return () => { iptal = true; }; }, [para, yonetici]);
  const bakiyeler = useMemo(() => (finans ? new Map(cariOzetleri(uyeler, finans, sutFiyat, today()).map((x) => [x.uye.id, x.bakiye])) : null), [finans, uyeler, sutFiyat]);
  const [uyeId, setUyeId] = useState('');
  const [yId, setYId] = useState(yemId && yemler.some((y) => y.id === yemId) ? yemId : yemler[0]?.id ?? '');
  const y = yemler.find((x) => x.id === yId);
  const [miktar, setMiktar] = useState('');
  const [fiyat, setFiyat] = useState(y ? yaz(y.fiyat, 2) : '');
  const [tarih, setTarih] = useState(today());
  const [odeme, setOdeme] = useState<Odeme>('cari');
  const [teslim, setTeslim] = useState<Teslim>('depo');
  const [aciklama, setAciklama] = useState('');
  const [hata, setHata] = useState<Record<string, string>>({});
  const [bekle, setBekle] = useState(false);
  if (!yemler.length) return <Note ton="warn" icon={CircleAlert}>Satışta yem yok. Özet › Yem fiyatları'ndan bir yemin "Satışta" anahtarını açın.</Note>;
  if (!uyeler.length) return <Note ton="warn" icon={CircleAlert}>Aktif üye yok. Önce Üyeler bölümünden üye ekleyin.</Note>;
  const m = sayi(miktar, NaN), f = sayi(fiyat, NaN), stok = y ? kalemler.get(y.id)?.stok ?? 0 : 0;
  const tutar = m > 0 && f > 0 ? satisTutar(m, f) : null;
  const lim = uyeId && odeme === 'cari' && bakiyeler?.has(uyeId) ? limitKontrol(limitler, uyeId, bakiyeler.get(uyeId)!, tutar ?? 0) : null;
  const gonder = async () => {
    const h: Record<string, string> = {};
    if (!uyeId) h.uye = 'Üyeyi seçin.';
    if (!(m > 0)) h.miktar = 'Miktarı yazın.';
    if (!(f > 0)) h.fiyat = 'Birim fiyatı yazın.';
    setHata(h); if (Object.keys(h).length || !y) return;
    if (lim?.asar && !(await onayla(`Bu satışla üyenin borcu ${tl(lim.sonraBorc)} olur; kredi limiti ${tl(lim.limit)} (${tl(lim.asim)} fazla). Yönetici olarak yine de kaydetmek istiyor musunuz? Kayda "limit aşıldı" notu düşülür.`, 'Yine de kaydet'))) return;
    setBekle(true);
    try {
      await para.sat({ uyeId, yemId: y.id, miktar: m, birimFiyat: f, tarih: isoD(tarih), odeme, teslim, aciklama: lim?.asar ? limitNotu(lim, aciklama) : aciklama.trim() || undefined });
      const u = uyeler.find((x) => x.id === uyeId);
      bitti(`${u?.ad ?? 'Üye'}: ${mk(m, y.birim)} ${y.ad} satıldı (${tl(tutar ?? 0)}${odeme === 'cari' ? ', cariye yazıldı' : ', peşin'})`);
    } catch (e) { setHata({ genel: paraHata(e) }); }
    setBekle(false);
  };
  return (
    <div className="form">
      <div className="field"><label htmlFor="s_uye">Üye</label>
        <select id="s_uye" className={'inp' + (hata.uye ? ' invalid' : '')} value={uyeId} onChange={(e) => { setUyeId(e.target.value); setHata({}); }} data-autofocus>
          <option value="">Üye seçin</option>{uyeler.map((u) => <option key={u.id} value={u.id}>{u.no} – {u.ad}{u.koy ? ` (${u.koy})` : ''}</option>)}</select>
        {hata.uye && <span className="err" role="alert"><CircleAlert aria-hidden />{hata.uye}</span>}</div>
      {uyeId && bakiyeler?.has(uyeId) && (() => { const b = bakiyeler.get(uyeId)!; const sonra = b - (tutar ?? 0); return b < -0.004
        ? <Note ton="warn" icon={CircleAlert}><b>Bu üye borçlu: {tl(b)}.</b> Bu satış cariye yazılırsa borcu {tl(sonra)} olur. Peşin almayı ya da önce tahsilatı düşünün.</Note>
        : <small className="muted">Cari: {b > 0.004 ? `${tl(b)} alacaklı (kooperatif üyeye borçlu)` : 'borcu yok'}{tutar && odeme === 'cari' ? ` → satıştan sonra ${tl(sonra)}` : ''}</small>; })()}

      <div className="field"><label htmlFor="s_yem">Yem</label>
        <select id="s_yem" className="inp" value={yId} onChange={(e) => { setYId(e.target.value); const n = yemler.find((x) => x.id === e.target.value); if (n) setFiyat(yaz(n.fiyat, 2)); }}>
          {yemler.map((x) => <option key={x.id} value={x.id}>{x.ad} – {tl(x.fiyat)} / {x.birim} • stok {mk(kalemler.get(x.id)?.stok ?? 0, x.birim)}</option>)}</select></div>
      <SayiAlani etiket={`Miktar (${y?.birim ?? ''})`} birim={y?.birim} deger={miktar} onChange={(v) => { setMiktar(v); setHata({}); }} hata={hata.miktar} />
      {y && m > 0 && m > stok && <Note ton="warn" icon={Warehouse}>Depoda {mk(stok, y.birim)} görünüyor; bu satış stoğu eksiye düşürür. Fabrikadan gelen yemi girmediyseniz önce <b>Fabrikadan alış</b> girin ya da <b>Sayım</b> yapın.</Note>}
      <SayiAlani etiket={`Birim fiyat (₺ / ${y?.birim ?? ''})`} birim="₺" deger={fiyat} onChange={(v) => { setFiyat(v); setHata({}); }} hata={hata.fiyat} ipucu={y && f !== y.fiyat ? `Liste fiyatı ${tl(y.fiyat)}` : 'Liste fiyatı'} />
      <div className="field"><span className="lbl">Ödeme</span><Segmented label="Ödeme şekli" value={odeme} onChange={setOdeme} options={[{ v: 'cari', l: 'Cariye yaz' }, { v: 'pesin', l: 'Peşin' }]} />
        <small className="muted">{odeme === 'cari' ? 'Tutar üyenin carisine borç yazılır; ay sonunda süt ödemesinden düşülür.' : 'Üye şimdi ödedi; cariye yazılmaz.'}</small></div>
      <div className="field"><span className="lbl">Teslim</span><Segmented label="Teslim şekli" value={teslim} onChange={setTeslim} options={[{ v: 'depo', l: 'Depodan aldı' }, { v: 'arac', l: 'Araçla götürüldü' }]} /></div>
      <TarihAlani etiket="Tarih" deger={tarih} onChange={setTarih} min={addDays(today(), -366)} />
      <MetinAlani etiket="Not (isteğe bağlı)" deger={aciklama} onChange={setAciklama} />
      {lim && (lim.asar
        ? <Note ton="danger" icon={CircleAlert}><b>Kredi limiti aşılıyor.</b> Limit {tl(lim.limit)}{lim.ozel ? ' (üyeye özel)' : ''}, satıştan sonra borç {tl(lim.sonraBorc)} ({tl(lim.asim)} fazla). Kaydetmek için yönetici onayı istenir.</Note>
        : <small className="muted">Kredi limiti {tl(lim.limit)}{lim.ozel ? ' (üyeye özel)' : ''}: satıştan sonra {tl(lim.limit - lim.sonraBorc)} kullanılabilir.</small>)}
      <div className="koop-tutar"><span>Tutar</span><b className="num">{tutar == null ? '–' : tl(tutar)}</b></div>
      {hata.genel && <Note ton="danger" icon={CircleAlert}>{hata.genel}</Note>}
      <button className="btn primary block" disabled={bekle} onClick={gonder}>{teslim === 'arac' ? <Truck aria-hidden /> : <ShoppingCart aria-hidden />}{bekle ? 'Kaydediliyor…' : 'Satışı kaydet'}</button>
    </div>
  );
}

function SatisDetay({ s, uye, bitti }: { s: YemSatis; uye?: KoopUye; bitti: (m: string) => void }) {
  const { para, demo } = useKoop();
  const [gerekce, setGerekce] = useState('');
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  return (
    <div className="form">
      <div className="koop-detay-ust"><Badge ton="earth">{uye ? `${uye.no} – ${uye.ad}` : 'Üye'}</Badge><Badge>{gun(s.tarih)}</Badge>
        {s.durum === 'iptal' ? <Badge ton="danger">İptal edildi</Badge> : <Badge ton={s.odeme === 'cari' ? 'earth' : 'neutral'}>{s.odeme === 'cari' ? 'Cariye yazıldı' : 'Peşin'}</Badge>}</div>
      <div className="koop-satis-ozet"><span>{s.yemAd}</span><b className="num">{mk(s.miktar, s.birim)} × {tl(s.birimFiyat)}</b><span>Tutar</span><b className="num">{tl(s.tutar)}</b>
        <span>Teslim</span><b>{s.teslim === 'arac' ? 'Araçla götürüldü' : 'Depodan aldı'}</b>{s.aciklama && <><span>Not</span><b>{s.aciklama}</b></>}
        <span>Kaydeden</span><b>{s.olusturanAd ?? '–'} • {neZaman(s.zaman)}</b>
        {s.teslimEdenAd && s.teslimZaman && <><span>Teslim eden</span><b>{s.teslimEdenAd} • {neZaman(s.teslimZaman)}</b></>}</div>
      {s.teslimFoto && <div className="teslim-foto-kutu"><span className="lbl">Teslim yerinin fotoğrafı</span>
        <TeslimFotosu yol={s.teslimFoto} demo={demo} alt={`${uye?.ad ?? 'Üye'} – ${s.yemAd} teslim yeri`} /></div>}
      {s.teslim === 'arac' && s.teslimZaman && !s.teslimFoto && s.durum !== 'iptal' && <small className="muted">Bu teslimde fotoğraf yok.</small>}
      {s.durum === 'iptal' ? <Note ton="warn" icon={Ban}>İptal gerekçesi: {s.iptalGerekce}{s.iptalEdenAd ? ` (${s.iptalEdenAd})` : ''}. Stok ve cari geri alındı.</Note> : <>
        <MetinAlani etiket="İptal gerekçesi" deger={gerekce} onChange={(v) => { setGerekce(v); setHata(''); }} yerTutucu="ör. Yanlış üyeye yazıldı" hata={hata} />
        <button className="btn danger block" disabled={bekle} onClick={async () => {
          if (gerekce.trim().length < 3) return setHata('İptal gerekçesini yazın.');
          setBekle(true);
          try { await para.satisIptal(s.id, gerekce.trim()); bitti('Satış iptal edildi; stok' + (s.odeme === 'cari' ? ' ve cari' : '') + ' geri alındı'); } catch (e) { setHata(paraHata(e)); }
          setBekle(false);
        }}><Ban aria-hidden />Satışı iptal et</button>
        <small className="muted">Satış silinmez; iptal edilir ve gerekçesiyle birlikte görünür. Depodan düşülen miktar geri eklenir{s.odeme === 'cari' ? ', üyenin carisindeki borç kaldırılır' : ''}.</small>
      </>}
    </div>
  );
}

/** Planlanan gün: Bugün / Yarın / 15 Ara; geçmişse "gecikti" */
function planGun(t: string): { yazi: string; gec: boolean } {
  const T = isoD(today()), Y = isoD(addDays(today(), 1));
  if (t === T) return { yazi: 'Bugün', gec: false };
  if (t === Y) return { yazi: 'Yarın', gec: false };
  return { yazi: gun(t), gec: t < T };
}

/** Sürüm 4.00: götürülecek yemler (bekliyor) ve bugün teslim edilenler */
function GoturListesi({ satislar, uyeler, sec, yeni }: { satislar: YemSatis[] | null; uyeler: KoopUye[]; sec: (s: YemSatis) => void; yeni: () => void }) {
  const { calisanlar } = useKoop();
  const U = useMemo(() => new Map(uyeler.map((u) => [u.id, u])), [uyeler]);
  const C = useMemo(() => new Map((calisanlar ?? []).map((c) => [c.id, c])), [calisanlar]);
  if (satislar == null) return <p className="muted">Yükleniyor…</p>;
  const T = isoD(today());
  const B = satislar.filter((s) => s.durum === 'bekliyor').sort((a, b) => a.tarih.localeCompare(b.tarih) || (U.get(a.uyeId)?.ad ?? '').localeCompare(U.get(b.uyeId)?.ad ?? '', 'tr'));
  const bugun = satislar.filter((s) => s.durum !== 'bekliyor' && s.durum !== 'iptal' && !!s.teslimZaman && s.tarih === T);
  const atanmamis = B.filter((s) => !s.teslimCalisanId).length;
  const kim = (id?: string) => (id ? (C.get(id) ? calisanAdi(C.get(id)!) : 'Çalışan') : undefined);
  return (
    <>
      {!B.length ? <EmptyState icon={Truck} title="Götürülecek yem yok" text="Bir üyeye yem götürülecekse yazın ve götürecek kişiyi seçin. Teslim edilince depodan düşer, cariye ise üyenin hesabına yazılır; üye de uygulamasında görür."
        action={<button className="btn primary" onClick={yeni}><Truck aria-hidden />Yem gönder</button>} /> : <>
        {atanmamis > 0 && <Note ton="warn" icon={UserRound}>{atanmamis} gönderiye götürecek kişi seçilmedi.</Note>}
        <ul className="depo-satislar gotur-liste">{B.map((s) => { const u = U.get(s.uyeId), p = planGun(s.tarih), k = kim(s.teslimCalisanId); return (
          <li key={s.id}><button type="button" onClick={() => sec(s)}>
            <span className={'tarih gun' + (p.gec ? ' gec' : '')}>{p.yazi}</span>
            <span className="ad"><b>{u?.ad ?? 'Üye'}</b><small>{mk(s.miktar, s.birim)} {s.yemAd}{u?.koy ? ` • ${u.koy}` : ''}</small></span>
            <span className="tutar">{k ? <Badge ton="neutral">{k.split(' ')[0]}</Badge> : <Badge ton="warn">Kimse</Badge>}</span>
          </button></li>); })}</ul>
        <p className="koop-toplam"><b>{B.length} gönderi</b> <span className="muted">• {[...new Set(B.map((s) => s.birim))].map((b) => mk(B.filter((s) => s.birim === b).reduce((t, s) => t + s.miktar, 0), b)).join(', ')}</span></p>
      </>}
      {bugun.length > 0 && <>
        <h3 className="koop-alt-baslik">Bugün teslim edilenler</h3>
        <ul className="depo-satislar">{bugun.map((s) => (
          <li key={s.id}><button type="button" onClick={() => sec(s)}>
            <span className="tarih num">{new Date(s.teslimZaman!).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</span>
            <span className="ad"><b>{U.get(s.uyeId)?.ad ?? 'Üye'}</b><small>{mk(s.miktar, s.birim)} {s.yemAd}{s.teslimEdenAd ? ` • ${s.teslimEdenAd}` : ''}</small></span>
            <span className="tutar"><Badge ton="ok">Teslim</Badge></span>
          </button></li>))}</ul>
      </>}
    </>
  );
}

/** Götürecek kişi seçimi: aktif çalışanlar (önce süt toplayıcılar) */
function KimSec({ id, deger, onChange, calisanlar }: { id: string; deger: string; onChange: (v: string) => void; calisanlar: KoopCalisan[] }) {
  const L = [...calisanlar].filter((c) => c.aktif).sort((a, b) => Number(a.rol === 'yonetici') - Number(b.rol === 'yonetici') || calisanAdi(a).localeCompare(calisanAdi(b), 'tr'));
  return <select id={id} className="inp" value={deger} onChange={(e) => onChange(e.target.value)}>
    <option value="">Henüz seçmeyeceğim</option>{L.map((c) => <option key={c.id} value={c.id}>{calisanAdi(c)}{c.rol === 'yonetici' ? ' (yönetici)' : ''}</option>)}</select>;
}

/** Sürüm 4.00: götürülecek yem yaz (bekler; teslimde depodan düşer, cariye ise borç yazılır) */
function GonderFormu({ yemler, uyeler, kalemler, bitti }: { yemler: KoopYem[]; uyeler: KoopUye[]; kalemler: Map<string, DepoKalem>; bitti: (m: string) => void }) {
  const { para, calisanlar } = useKoop();
  const [uyeId, setUyeId] = useState('');
  // Sürüm 4.02 (simülasyon): birden çok yem varken ilk yem kendiliğinden seçilmez (yanlış yem gitmesin)
  const [yId, setYId] = useState(yemler.length === 1 ? yemler[0].id : '');
  const y = yemler.find((x) => x.id === yId);
  const [miktar, setMiktar] = useState('');
  const [fiyat, setFiyat] = useState(y ? yaz(y.fiyat, 2) : '');
  const [tarih, setTarih] = useState(today());
  const [odeme, setOdeme] = useState<Odeme>('cari');
  const [kim, setKim] = useState('');
  const [aciklama, setAciklama] = useState('');
  const [hata, setHata] = useState<Record<string, string>>({});
  const [bekle, setBekle] = useState(false);
  if (!yemler.length) return <Note ton="warn" icon={CircleAlert}>Satışta yem yok. Özet › Yem fiyatları'ndan bir yemin "Satışta" anahtarını açın.</Note>;
  if (!uyeler.length) return <Note ton="warn" icon={CircleAlert}>Aktif üye yok. Önce Üyeler bölümünden üye ekleyin.</Note>;
  const m = sayi(miktar, NaN), f = sayi(fiyat, NaN), stok = y ? kalemler.get(y.id)?.stok ?? 0 : 0;
  const tutar = m > 0 && f > 0 ? satisTutar(m, f) : null;
  const aktifCalisan = (calisanlar ?? []).filter((c) => c.aktif);
  const uyeSec = (id: string) => {
    setUyeId(id); setHata({});
    // Götürecek kişi önce üyenin süt toplayıcısı (değiştirilebilir)
    const t = uyeler.find((u) => u.id === id)?.toplayiciId;
    if (t && aktifCalisan.some((c) => c.id === t)) setKim(t);
  };
  const gonder = async () => {
    const h: Record<string, string> = {};
    if (!uyeId) h.uye = 'Üyeyi seçin.';
    if (!y) h.yem = 'Yemi seçin.';
    if (!(m > 0)) h.miktar = 'Miktarı yazın.';
    if (!(f > 0)) h.fiyat = 'Birim fiyatı yazın.';
    setHata(h); if (Object.keys(h).length || !y) return;
    setBekle(true);
    try {
      await para.gonder({ uyeId, yemId: y.id, miktar: m, birimFiyat: f, tarih: isoD(tarih), odeme, calisanId: kim || null, aciklama: aciklama.trim() || undefined });
      const u = uyeler.find((x) => x.id === uyeId), c = aktifCalisan.find((x) => x.id === kim);
      bitti(`${u?.ad ?? 'Üye'}: ${mk(m, y.birim)} ${y.ad} götürülecek${c ? ` (${calisanAdi(c)})` : ''}`);
    } catch (e) { setHata({ genel: paraHata(e) }); }
    setBekle(false);
  };
  return (
    <div className="form">
      <div className="field"><label htmlFor="g_uye">Üye</label>
        <select id="g_uye" className={'inp' + (hata.uye ? ' invalid' : '')} value={uyeId} onChange={(e) => uyeSec(e.target.value)} data-autofocus>
          <option value="">Üye seçin</option>{uyeler.map((u) => <option key={u.id} value={u.id}>{u.no} – {u.ad}{u.koy ? ` (${u.koy})` : ''}</option>)}</select>
        {hata.uye && <span className="err" role="alert"><CircleAlert aria-hidden />{hata.uye}</span>}</div>
      <div className="field"><label htmlFor="g_yem">Yem</label>
        <select id="g_yem" className={'inp' + (hata.yem ? ' invalid' : '')} value={yId} onChange={(e) => { setYId(e.target.value); setHata({}); const n = yemler.find((x) => x.id === e.target.value); if (n) setFiyat(yaz(n.fiyat, 2)); }}>
          {!y && <option value="">Yem seçin</option>}{yemler.map((x) => <option key={x.id} value={x.id}>{x.ad} – {tl(x.fiyat)} / {x.birim}</option>)}</select>
        {hata.yem && <span className="err" role="alert"><CircleAlert aria-hidden />{hata.yem}</span>}</div>
      <SayiAlani etiket={`Kaç ${y?.birim ?? ''}`} birim={y?.birim} deger={miktar} onChange={(v) => { setMiktar(v); setHata({}); }} hata={hata.miktar} />
      {y && m > 0 && m > stok && <Note ton="warn" icon={Warehouse}>Depoda {mk(stok, y.birim)} görünüyor. Teslim edilince stok eksiye düşer.</Note>}
      <div className="field"><label htmlFor="g_kim">Kim götürecek</label>
        {aktifCalisan.length ? <KimSec id="g_kim" deger={kim} onChange={setKim} calisanlar={aktifCalisan} /> : <p className="muted" style={{ margin: 0 }}>Çalışan yok; teslimi siz işaretlersiniz.</p>}
        <span className="hint">Seçilen kişi telefonunda görür ve teslim edince "Teslim ettim" der.</span></div>
      <TarihAlani etiket="Ne zaman" deger={tarih} onChange={setTarih} min={today()} max={addDays(today(), 60)} />
      <SayiAlani etiket={`Birim fiyat (₺ / ${y?.birim ?? ''})`} birim="₺" deger={fiyat} onChange={(v) => { setFiyat(v); setHata({}); }} hata={hata.fiyat} ipucu={y && f !== y.fiyat ? `Liste fiyatı ${tl(y.fiyat)}` : 'Liste fiyatı'} />
      <div className="field"><span className="lbl">Ödeme</span><Segmented label="Ödeme şekli" value={odeme} onChange={setOdeme} options={[{ v: 'cari', l: 'Cariye yaz' }, { v: 'pesin', l: 'Peşin' }]} />
        <small className="muted">{odeme === 'cari' ? 'Teslim edilince tutar üyenin carisine borç yazılır.' : 'Üye teslimde öder; cariye yazılmaz.'}</small></div>
      <MetinAlani etiket="Not (isteğe bağlı)" deger={aciklama} onChange={setAciklama} yerTutucu="ör. Ahır kapısına bırakılacak" />
      <div className="koop-tutar"><span>Tutar</span><b className="num">{tutar == null ? '–' : tl(tutar)}</b></div>
      {hata.genel && <Note ton="danger" icon={CircleAlert}>{hata.genel}</Note>}
      <button className="btn primary block" disabled={bekle} onClick={gonder}><Truck aria-hidden />{bekle ? 'Kaydediliyor…' : 'Götürülecek olarak kaydet'}</button>
      <small className="muted">Depodan ve cariden teslim edilince düşer. Üye, uygulamasında yemin yolda olduğunu görür.</small>
    </div>
  );
}

/** Bekleyen gönderi: götüreni değiştir, teslim edildi işaretle veya iptal et */
function GonderiDetay({ s, uye, bitti }: { s: YemSatis; uye?: KoopUye; bitti: (m: string) => void }) {
  const { para, calisanlar } = useKoop();
  const [kim, setKim] = useState(s.teslimCalisanId ?? '');
  const [foto, setFoto] = useState<File | null>(null);
  const [gerekce, setGerekce] = useState('');
  const [iptalAc, setIptalAc] = useState(false);
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const p = planGun(s.tarih);
  const aktif = (calisanlar ?? []).filter((c) => c.aktif || c.id === s.teslimCalisanId);
  const is = async (f: () => Promise<void>, m: string) => { setBekle(true); setHata(''); try { await f(); bitti(m); } catch (e) { setHata(paraHata(e)); } setBekle(false); };
  return (
    <div className="form">
      <div className="koop-detay-ust"><Badge ton="earth">{uye ? `${uye.no} – ${uye.ad}` : 'Üye'}</Badge><Badge ton={p.gec ? 'warn' : 'neutral'}>{p.yazi}{p.gec ? ' (gecikti)' : ''}</Badge>
        <Badge ton={s.odeme === 'cari' ? 'earth' : 'neutral'}>{s.odeme === 'cari' ? 'Cariye yazılacak' : 'Peşin'}</Badge></div>
      <div className="koop-satis-ozet"><span>{s.yemAd}</span><b className="num">{mk(s.miktar, s.birim)} × {tl(s.birimFiyat)}</b><span>Tutar</span><b className="num">{tl(s.tutar)}</b>
        {uye?.koy && <><span>Köy</span><b>{uye.koy}</b></>}{s.aciklama && <><span>Not</span><b>{s.aciklama}</b></>}
        <span>Yazan</span><b>{s.olusturanAd ?? '–'} • {neZaman(s.zaman)}</b></div>
      {aktif.length > 0 && <div className="field"><label htmlFor="g_ata">Kim götürecek</label>
        <div className="koop-fiyat"><KimSec id="g_ata" deger={kim} onChange={setKim} calisanlar={aktif} />
          <button className="btn" disabled={bekle || kim === (s.teslimCalisanId ?? '')} onClick={() => void is(() => para.gonderiAta(s.id, kim || null), kim ? `${calisanAdi(aktif.find((c) => c.id === kim)!)} götürecek` : 'Götürecek kişi kaldırıldı')}><Check aria-hidden />Kaydet</button></div></div>}
      <TeslimFotoSec foto={foto} sec={setFoto} />
      <button className="btn primary block" disabled={bekle} onClick={() => void is(async () => {
        const k = foto ? await teslimFotoHazirla(foto) : undefined;
        if (typeof k === 'string') throw Object.assign(new Error(k), { code: 'P0001' });
        await para.teslimEt(s.id, k);
      }, `${uye?.ad ?? 'Üye'}: ${mk(s.miktar, s.birim)} ${s.yemAd} teslim edildi`)}><PackageCheck aria-hidden />Teslim edildi</button>
      <small className="muted">Teslimde bugünün tarihiyle depodan düşer{s.odeme === 'cari' ? ' ve üyenin carisine borç yazılır' : ''}. Götüren çalışan bunu kendi telefonundan, bıraktığı yerin fotoğrafıyla yapar.</small>
      {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
      {!iptalAc ? <button className="linkbtn" onClick={() => setIptalAc(true)}>Gönderiyi iptal et</button> : <>
        <MetinAlani etiket="İptal gerekçesi" deger={gerekce} onChange={(v) => { setGerekce(v); setHata(''); }} yerTutucu="ör. Üye vazgeçti" />
        <button className="btn danger block" disabled={bekle} onClick={() => { if (gerekce.trim().length < 3) return setHata('İptal gerekçesini yazın.'); void is(() => para.satisIptal(s.id, gerekce.trim()), 'Gönderi iptal edildi'); }}><Ban aria-hidden />İptal et</button>
      </>}
    </div>
  );
}
