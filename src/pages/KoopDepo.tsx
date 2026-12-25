/**
 * Kooperatif deposu ve yem satışı (Sürüm 3.94; 20270106000001_kooperatif_para.sql): yemlerin stoğu, fabrikadan alış,
 * sayım, fire, düzeltme ve üyelere satış. Satış depodan düşer; "Cariye yaz" seçilirse üyenin carisine borç yazılır
 * (Finans › Cari hesaplar). Kayıtlar silinmez, gerekçeyle iptal edilir. Yalnız kooperatif yöneticisi görür.
 * Sürüm 4.00: "Götürülecek" – yönetici üyeye götürülecek yemi yazar ve bir çalışana atar; çalışan "Teslim ettim" deyince
 * (veya yönetici "Teslim edildi" deyince) depodan düşer ve cariye yazılır.
 */
import { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Ban, Bell, Check, CircleAlert, ClipboardCheck, Download, PackageMinus, PackagePlus, Pencil, ShoppingCart, Truck, Wheat } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { addDays, ayAd, isoD, neZaman, nf, tl, today } from '../lib/format';
import { Badge, EmptyState, Note, Segmented } from '../components/ui';
import { MetinAlani, SayiAlani, TarihAlani, sayi, yaz } from '../components/form';
import { BottomSheet } from '../components/BottomSheet';
import { xlsxIndir } from '../lib/xlsx';
import { type KoopYem } from '../domain/kooperatif';
import { DEPO_RAHAT_GUN } from '../domain/koopPara';
import { DEPO_DURUM_AD, DEPO_TUR_AD, depoDurum, depoSeyri, kacGunYeter, satisGecerli, type DepoGirisTur, type DepoHareket, type DepoKalem, type YemSatis } from '../domain/koopPara';
import { PARA_EK, paraHata } from '../data/koopPara';
import { useKoop } from './koopBaglam';
import { DURUM_TON, gun, mk } from './koopDepoOrtak';
import { SatisListesi, SatisFormu, SatisDetay } from './KoopDepoSatis';
import { GoturListesi, GonderFormu, GonderiDetay } from './KoopDepoGonderi';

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
            <span className="ad"><b>{y.ad}</b><small>{[y.birim === 'torba' && y.torbaKg ? `${nf(y.torbaKg)} kg torba` : '', y.aktif ? '' : 'satışta değil', k.sayimTarih ? `sayım ${gun(k.sayimTarih)}` : ''].filter(Boolean).join(' • ')}</small></span>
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
