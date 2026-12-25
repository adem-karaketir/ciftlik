import { useEffect, useMemo, useState } from 'react';
import { kisaAdet, TumunuGoster } from '../components/Kisalt';
import { useSearchParams } from 'react-router-dom';
import { Check, ChevronRight, Settings2, CircleAlert, Gauge, History, Info, Milk, Plus, Syringe, Trash2, Truck } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import { beklemeAktif, beklemeKalanYazi } from '../domain/hayvan';
import { SagimSirasiFormu } from '../components/SagimSirasi';
import { SagmalKuru } from '../components/SagmalKuru';
import { SutDususNotu } from '../components/SutDususNotu';
import { laktasyonOzet } from '../domain/laktasyon';
import { olcumTankFarki, olcumGunuMu, HAFTA_GUNLERI } from '../domain/inekSut';
import { fiyatTarihte } from '../domain/fiyat';
import { addDays, cap, diffDays, fmtD, fmtDs, isoD, L1, nf, tl, today } from '../lib/format';
import { BottomSheet } from '../components/BottomSheet';
import { SayiAlani, TarihAlani, sayi, yaz } from '../components/form';

import { Card, EmptyState, Note } from '../components/ui';
import { XYChart } from '../components/charts/XYChart';
import { SayfaBanner } from '../components/Foto';
import type { Teslimat } from '../domain/types';
import { KoopAyriSutKart, KoopGelenSutKart } from '../components/Kooperatifim';
import { KoopKaliteKart } from '../components/KoopKaliteKart';
import { useKoopUyelik } from '../data/koopCiftci';
import { hayvanAdi } from '../domain/kupeOku';
import { HayvanSutFormu, SutFormu } from './SutFormlari';
import { SutTanki } from '../components/SutTanki';
import { SorunluSutler } from '../components/SorunluSutler';
import { ilkSutGunu } from '../domain/ilkAdim';
const gunAd = (d: Date) => {
  const n = diffDays(d, today());
  return n === 0 ? 'Bugün' : n === 1 ? 'Dün' : cap(d.toLocaleDateString('tr-TR', { weekday: 'long' }));
};

export function Sut() {
  const { veri } = useVeri();
  const [sp, setSp] = useSearchParams();
  const T = today();
  const [sutTarih, setSutTarih] = useState<Date | null>(null);
  /** hayvan bazlı modda "Günlük toplam gir" seçildi mi */
  const [toplu, setToplu] = useState(false);
  /** ölçüm günü olmayan bir günde yine de inek inek girmek istendi (Sürüm 4.35) */
  const [hayvanZorla, setHayvanZorla] = useState(false);
  const hayvanModu = veri.isletme.ayar.sutTakip === 'hayvan';
  const olcumGunu = hayvanModu ? veri.isletme.ayar.olcumGunu : null;
  const [teslimAcik, setTeslimAcik] = useState(false);
  const [sayimAcik, setSayimAcik] = useState(false);
  const [siraAcik, setSiraAcik] = useState(false);
  const [lkAcik, setLkAcik] = useState(false);
  const [ayarAcik, setAyarAcik] = useState(false);
  const [silinecek, setSilinecek] = useState<Teslimat | null>(null);
  const [gunSay, setGunSay] = useState(7);
  const yonetici = veri.isletme.rol !== 'personel';
  // Sürüm 4.40 (sahibin isteği): kooperatife bağlı çiftçi sütü kendisi "teslim etti" diye giremez;
  // teslimi kooperatifin toplayıcısı / çalışanı "teslim aldım" diye kaydeder, karneye oradan yazılır
  const ku = useKoopUyelik(veri.isletme.id, veri.kaynak !== 'supabase');
  const koopBagli = ku.durum === 'tamam' && ku.uyelikler.length > 0;

  // Ana sayfadaki "Süt gir" kısayolu formu doğrudan açar
  useEffect(() => {
    if (sp.get('ekle') === '1') { setSutTarih(T); setSp({}, { replace: true }); }
    if (sp.get('teslim') === '1') { if (!koopBagli) setTeslimAcik(true); setSp({}, { replace: true }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp]);

  const tankL = Math.max(0, veri.tank.litre);
  const yuzdeGercek = veri.tank.kapasite > 0 ? (tankL / veri.tank.kapasite) * 100 : 0;
  const doluluk = Math.min(100, yuzdeGercek), tasti = yuzdeGercek > 100.5;
  const bugun = veri.sut[isoD(T)];
  const sonTeslim = veri.teslimatlar[0];
  const lk = useMemo(() => laktasyonOzet(veri.hayvanlar), [veri.hayvanlar]);
  const bekleyenler = veri.hayvanlar.filter((a) => a.yasam === 'Aktif' && beklemeAktif(a, T));

  const grafik = useMemo(() => {
    const lab: string[] = [], tot: (number | null)[] = [], sold: (number | null)[] = [];
    for (let i = 29; i >= 0; i--) { const d = addDays(T, -i), g = veri.sut[isoD(d)]; lab.push(fmtDs(d)); tot.push(g?.total ?? null); sold.push(g?.sold ?? null); }
    return { lab, tot, sold };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [veri.sut]);
  // Sürüm 5.2: ilaçlı sütü inek ölçümlerinden az yazılmış eski günler; düzeltilene kadar fazlası satılabilir sayılmaz
  const farkli = Object.entries(veri.sut).filter(([, g]) => g?.fark).sort(([a], [b]) => (a < b ? 1 : -1));
  // Sürüm 5.28: ilk süt kaydından önceki günler "eksik" sayılmaz (yeni çiftlik kırmızı satırlarla karşılaşmasın)
  const ilkGun = useMemo(() => ilkSutGunu(veri.sut), [veri.sut]);
  const eksikGun = (d: Date) => !veri.sut[isoD(d)] && (isoD(d) === isoD(T) || (ilkGun != null && isoD(d) >= ilkGun));
  const gunler = Array.from({ length: gunSay }, (_, i) => addDays(T, -i));
  // Sürüm 5.13: liste 7 günle açılır; eskiden görünen ilk 14 gündeki eksik kayıt düğmede yazar, gözden kaçmaz
  const gizliEksik = Array.from({ length: Math.max(0, 14 - gunSay) }, (_, i) => addDays(T, -(gunSay + i))).filter((d) => eksikGun(d)).length;

  return (
    <>
      <SayfaBanner foto="sut" baslik="Süt" alt="Günlük üretim, tank ve kooperatife teslim"><button className="btn primary sm" onClick={() => setSutTarih(T)}><Plus aria-hidden />Süt ekle</button>
        {yonetici && <button className="btn sm" onClick={() => setLkAcik(true)}><Milk aria-hidden />Sağmal / Kuru</button>}</SayfaBanner>
      {yonetici && (lk.eksik > 0 || lk.kuruyaCik > 0) && <Note ton="warn" icon={CircleAlert}>
        {[lk.kuruyaCik ? `${lk.kuruyaCik} inek kuruya çıkarılmalı` : '', lk.eksik ? `${lk.eksik} ineğin sağmal/kuru bilgisi eksik` : ''].filter(Boolean).join(', ')}.
        <button type="button" className="btn primary sm" style={{ display: 'flex', marginTop: 8 }} onClick={() => setLkAcik(true)}>Seç</button></Note>}
      <SorunluSutler gunAc={setSutTarih} />
      {farkli.length > 0 && <Note ton="warn" icon={CircleAlert}><b>İlaçlı süt eksik yazılmış {farkli.length} gün var.</b> İneklerin ölçümünde ilaçlı süt daha fazla; aradaki fark tanka ve satılabilir süte katılmadı. Günü açıp "İlaçlı süt" alanını düzeltin.
        {farkli.slice(0, 3).map(([k, g]) => <button key={k} type="button" className="btn sm" style={{ display: 'flex', marginTop: 8 }} onClick={() => setSutTarih(new Date(k + 'T00:00:00'))}>{fmtDs(new Date(k + 'T00:00:00'))}: en az {L1(g!.ilacli + g!.fark!)} L yazın</button>)}</Note>}
      {lkAcik && <SagmalKuru kapat={() => setLkAcik(false)} />}
      {olcumGunu != null && <p className="muted" style={{ margin: '0 0 10px' }}>{olcumGunuMu(olcumGunu, T) ? <><b>Bugün ölçüm günü:</b> "Süt ekle" ile her ineğin sütünü girin.</> : <>İnek inek ölçüm günü: <b>{HAFTA_GUNLERI[olcumGunu]}</b>. Diğer günler günün toplamı girilir.</>}</p>}

      <div className="kolonlar">
      <div className="kolon">
      <Card title="Tank" icon={Milk}>
        <div className="tank-row">
          <div>
            <div className="tank-buyuk num">{nf(tankL)} L</div>
            <div className="muted num">Doluluk: %{nf(yuzdeGercek)}</div>
            <div className="muted" style={{ marginTop: 6 }}>{sonTeslim ? <>Son teslimat: <b>{gunAd(sonTeslim.d).toLocaleLowerCase('tr-TR')}</b>, <span className="num">{`${nf(sonTeslim.teslimKg)}\u00A0L`}</span></> : 'Henüz teslimat kaydı yok'}</div>
          </div>
          <SutTanki yuzde={doluluk} tasti={tasti} />
        </div>
        {tasti && <Note ton="warn" icon={CircleAlert}>Hesaplanan süt tank kapasitesini aşıyor ({nf(tankL - veri.tank.kapasite)} L fazla). Teslimat girilmemiş olabilir ya da kapasite yanlış yazılmış; teslimatı girin veya tankı sayarak düzeltin.</Note>}
        {/* Sürüm 4.02 (simülasyon): kendi sütünü hiç girmeyen (yalnız kooperatifin ölçtüğü) çiftçiye "eksiye düştü" uyarısı verilmez */}
        {/* Sürüm 4.48: tank tarih sırasıyla hesaplanır ve sıfırın altına inmez; teslimatın girilen sütü aştığı litre "eksik" olarak gelir */}
        {(veri.tank.litre < -5 || (veri.tank.eksik ?? 0) > 5) && (Object.values(veri.sut).some((x) => (x?.total ?? 0) > 0)
          ? <Note ton="warn" icon={CircleAlert}>{veri.tank.litre < -5 ? <>Hesaplanan tank eksiye düştü ({nf(veri.tank.litre)} L).</> : <>Teslimatlar girilen sütten {nf(veri.tank.eksik!)} L fazla.</>} Bazı günlerin sütü girilmemiş olabilir; eksik günleri girin ya da tankı sayarak düzeltin.</Note>
          : <small className="muted">Kendi sağım sütünüzü girmediğiniz için tank hesaplanamıyor. Kooperatifin ölçtüğü süt yine karnenize yazılır.</small>)}
        {/* Sürüm 5.9: "Süt ekle" yalnız sayfa başında; aynı iş için üç düğme kafa karıştırıyordu */}
        <div style={{ marginTop: 12 }}>
          <button className="btn earth block" onClick={() => setTeslimAcik(true)} disabled={koopBagli || (tankL <= 0 && !veri.teslimatlar.length)} aria-describedby={koopBagli ? 'teslim-koop' : undefined}><Truck aria-hidden />Teslim et</button>
        </div>
        {koopBagli && <small id="teslim-koop" className="muted" style={{ display: 'block', marginTop: 6 }}>Kooperatife bağlısınız: sütünüzü kooperatifin toplayıcısı teslim alınca kaydeder, karnenize oradan yazılır.</small>}
        {yonetici && <div className="row-between" style={{ marginTop: 4 }}>
          <button className="linkbtn" onClick={() => setSayimAcik(true)}><Gauge aria-hidden />Tankı say / düzelt</button>
          <button className="linkbtn" onClick={() => setAyarAcik(true)}><Settings2 aria-hidden />Kapasite: {nf(veri.tank.kapasite)} L</button>
        </div>}
      </Card>

      {!bugun && <Note icon={Info}>Bugünün sütü henüz girilmedi. Yukarıdaki <b>Süt ekle</b> düğmesine dokunun.</Note>}
      <SutDususNotu />
      {bekleyenler.length > 0 && (
        <Note ton="warn" icon={Syringe}>
          <b>İlaç bekleme süresinde: </b>{bekleyenler.map((a) => `${hayvanAdi(a)} (${beklemeKalanYazi(a.bekleme!.sut, T)})`).join(', ')}. Bu ineklerin sütü tanka katılmaz; süt girerken "İlaçlı süt" alanına yazın.
        </Note>
      )}

      <Card title="Son 30 gün" icon={History}>
        <XYChart etiket="Son 30 günün süt grafiği" xEtiketleri={grafik.lab} yBicim={(v) => nf(v) + ' L'} yukseklik={200}
          seriler={[{ ad: 'Toplam', renk: '--s-total', veri: grafik.tot, kalinlik: 3 }, { ad: 'Tanka giden', renk: '--s-sold', veri: grafik.sold }]}
          ipucu={(i) => <><b>{grafik.lab[i]}</b>{grafik.tot[i] == null ? <><br />Kayıt yok</> : <><br />Toplam: {nf(grafik.tot[i]!)} L<br />Tanka giden: {nf(grafik.sold[i]!)} L</>}</>} />
        <div className="legend"><span className="lg"><span className="sw" style={{ background: 'var(--s-total)' }} />Toplam süt</span><span className="lg"><span className="sw" style={{ background: 'var(--s-sold)' }} />Tanka giden (satışa ayrılan)</span></div>
      </Card>

      <Card title="Teslimatlar" icon={Truck} className="mob-2">
        <TeslimatListesi setSilinecek={setSilinecek} />
      </Card>
      <KoopGelenSutKart />
      <KoopKaliteKart />
      <KoopAyriSutKart />
      </div>

      <div className="kolon">
      <Card title="Günlük kayıtlar" icon={Milk} className="mob-1">
        <div className="glist">
          {gunler.map((d) => {
            const g = veri.sut[isoD(d)];
            return (
              <button key={isoD(d)} className="grow" onClick={() => setSutTarih(d)} aria-label={`${fmtD(d)} süt kaydı ${g ? 'düzenle' : 'gir'}`}>
                <span className="g1"><b>{gunAd(d)}</b><small className="num">{fmtDs(d)}</small></span>
                {g ? <span className="g2 num"><b>{L1(g.total)} L</b><small>tanka {L1(g.sold)} L{g.calf ? ` • buzağı ${nf(g.calf)}` : ''}{g.ilacli ? ` • ilaçlı ${nf(g.ilacli)}` : ''}</small></span>
                  : <span className={'g2' + (eksikGun(d) ? ' eksik' : ' muted')}>{eksikGun(d) ? 'Kayıt yok • Gir' : 'Yaz'}</span>}
                <ChevronRight aria-hidden className="chev" />
              </button>
            );
          })}
        </div>
        {gunSay < 60 && <button className="btn block" style={{ marginTop: 10, minHeight: 48, fontSize: 16 }} onClick={() => setGunSay(gunSay + 14)}>Daha eski günler{gizliEksik > 0 ? ` (${gizliEksik} eksik gün)` : ''}</button>}
      </Card>

      </div>
      </div>

      {sutTarih && (hayvanModu && !toplu && (hayvanZorla || olcumGunuMu(olcumGunu, sutTarih))
        ? <HayvanSutFormu tarih0={sutTarih} kapat={() => { setSutTarih(null); setHayvanZorla(false); }} topluyaGec={(d) => { setToplu(true); setHayvanZorla(false); setSutTarih(d); }} siraAc={veri.isletme.rol !== 'personel' ? () => { setSutTarih(null); setSiraAcik(true); } : undefined} />
        : <SutFormu tarih0={sutTarih} kapat={() => { setSutTarih(null); setToplu(false); setHayvanZorla(false); }}
            olcumNotu={hayvanModu && !toplu && olcumGunu != null ? { gun: HAFTA_GUNLERI[olcumGunu], hayvanaGec: () => setHayvanZorla(true) } : undefined} />)}
      {teslimAcik && !koopBagli && <TeslimFormu kapat={() => setTeslimAcik(false)} />}
      {sayimAcik && <SayimFormu kapat={() => setSayimAcik(false)} />}
      {siraAcik && <SagimSirasiFormu kapat={() => setSiraAcik(false)} />}
      {ayarAcik && <TankAyarFormu kapat={() => setAyarAcik(false)} />}
      {silinecek && <TeslimSil t={silinecek} kapat={() => setSilinecek(null)} />}
    </>
  );
}

function TeslimatListesi({ setSilinecek }: { setSilinecek: (t: Teslimat) => void }) {
  const { veri } = useVeri();
  const finans = veri.isletme.rol !== 'personel';
  const ku = useKoopUyelik(veri.isletme.id, veri.kaynak !== 'supabase');
  const bagliSut = ku.durum === 'tamam' && !!ku.uyelikler[0]?.bagliSut;
  const [hepsi, setHepsi] = useState(false);
  const L = veri.teslimatlar.slice(0, 12);
  return (<>
        {veri.teslimatlar.length ? (
          <div className="glist">
            {L.slice(0, hepsi ? L.length : kisaAdet(L.length, 5)).map((t) => (
              <div key={t.id} className="grow statik">
                <span className="g1"><b>{gunAd(t.d)}</b><small className="num">{fmtDs(t.d)}</small>{t.koop && <small className="koop-olcum" title="Kooperatifin girdiği süt kaydından kendiliğinden yazıldı">Kooperatif ölçümü</small>}</span>
                <span className="g2 num"><b>{nf(t.teslimKg)} L</b><small>kabul {nf(t.kabulKg)} L{finans && t.bf > 0 ? ` • ₺${nf(t.bf, 2)}/L` : ''}</small></span>
                {finans ? (t.bf > 0 ? <span className="g3 num">{tl(t.tutar, 0)}</span> : <span className="g3 muted"><small>Fiyat bekleniyor</small></span>) : <span />}
                {veri.isletme.rol === 'sahip' && !t.isDemo && !(t.koop && bagliSut)
                  ? <button className="icon-btn kucuk" aria-label={`${fmtD(t.d)} teslimatını iptal et`} onClick={() => setSilinecek(t)}><Trash2 aria-hidden /></button> : <span />}
              </div>
            ))}
          </div>
        ) : <EmptyState icon={Truck} title="Henüz teslimat yok" text="Tanktaki sütü kooperatife verdiğinizde buradan kaydedin." />}
        <TumunuGoster toplam={L.length} ilk={5} acik={hepsi} onChange={setHepsi} ad={`Son ${L.length} teslimatı göster`} />
  </>);
}

/* ---------- Tanktaki sütü teslim et ---------- */
function TeslimFormu({ kapat }: { kapat: () => void }) {
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const ku = useKoopUyelik(veri.isletme.id, veri.kaynak !== 'supabase');
  const bagliSut = ku.durum === 'tamam' && !!ku.uyelikler[0]?.bagliSut;
  const [tarih, setTarih] = useState(today());
  const tankKg = Math.max(0, veri.tank.litre);
  const [teslim, setTeslim] = useState(tankKg > 0 ? yaz(Math.round(tankKg)) : '');
  const [kabul, setKabul] = useState<string | null>(null); // null = teslimle aynı
  const fiyat0 = fiyatTarihte(veri.fiyatlar.sut, tarih);
  const [fiyat, setFiyat] = useState(fiyat0 ? yaz(fiyat0, 2) : '');
  const [hatalar, setHatalar] = useState<Record<string, string>>({});
  const [k, setK] = useState(false);
  const tKg = sayi(teslim, NaN), kKg = kabul == null ? tKg : sayi(kabul, NaN), bf = sayi(fiyat, NaN);
  const tutar = !Number.isNaN(kKg) && !Number.isNaN(bf) ? kKg * bf : 0;
  const fazla = !Number.isNaN(tKg) && tKg > tankKg * 1.05 + 5;
  /** teslim edilen − tankta hesaplanan (kg); hayvan bazlı modda "ölçüm/tank farkı" */
  // Sürüm 4.15: önerilen değer tam kiloya yuvarlandığı için 1 kg'dan küçük fark "fark yok" sayılır
  const tf0 = !Number.isNaN(tKg) && tKg > 0 && tankKg > 0 ? olcumTankFarki(tankKg, tKg) : null;
  const tf = tf0 && Math.abs(tf0.fark) < 1 ? { ...tf0, fark: 0, oran: 0 } : tf0;

  const kaydet = async () => {
    const h: Record<string, string> = {};
    if (Number.isNaN(tKg) || tKg <= 0) h.teslim = 'Teslim edilen litreyi girin.';
    if (Number.isNaN(kKg) || kKg <= 0) h.kabul = 'Kooperatifin kabul ettiği litreyi girin.';
    else if (!h.teslim && kKg > tKg) h.kabul = 'Kabul edilen miktar teslim edilenden fazla olamaz.';
    if (Number.isNaN(bf) || bf <= 0) h.fiyat = 'Süt fiyatını (₺/L) girin.';
    else if (bf > 200) h.fiyat = 'Fiyat çok yüksek görünüyor; litre fiyatını (₺/L) girin.';
    setHatalar(h);
    if (Object.keys(h).length) return;
    setK(true);
    const hata = await y.teslimEt({ tarih, teslimKg: tKg, kabulKg: kKg, bf });
    setK(false);
    if (hata) { setHatalar({ genel: hata }); return; }
    toast(`Teslimat kaydedildi: ${nf(kKg)} L${veri.isletme.rol !== 'personel' ? `, cariye +${tl(tutar, 0)}` : ''}`);
    kapat();
  };

  return (
    <BottomSheet open title="Tanktaki sütü teslim et" onClose={kapat}>
      <div className="form">
        {bagliSut && <Note icon={Info}>Kooperatif sütünüzü kendisi girer ve karnenize kendiliğinden yazılır. Buraya yalnız başka bir alıcıya verdiğiniz sütü girin.</Note>}
        <div className="ozet num"><div><span>Tankta (hesaplanan)</span><b>{nf(Math.max(0, veri.tank.litre))} L</b></div></div>
        <TarihAlani etiket="Teslim tarihi" deger={tarih} onChange={(d) => { setTarih(d); const p = fiyatTarihte(veri.fiyatlar.sut, d); if (p) setFiyat(yaz(p, 2)); }} />
        <SayiAlani etiket="Teslim edilen" birim="L" deger={teslim} onChange={setTeslim} hata={hatalar.teslim} ipucu="Kooperatifin fişindeki litre" otomatikOdak />
        <SayiAlani etiket="Kooperatifin kabul ettiği" birim="L" deger={kabul ?? teslim} onChange={setKabul} hata={hatalar.kabul} ipucu="Ret / fire yoksa teslimle aynı kalır" />
        <SayiAlani etiket="Süt fiyatı" birim="₺/L" deger={fiyat} onChange={setFiyat} hata={hatalar.fiyat} ipucu={fiyat0 ? `Fiyat listesindeki güncel fiyat: ₺${nf(fiyat0, 2)}` : 'Fiyat listesinde süt fiyatı yok; elle girin'} />
        {tf && <div className="ozet num" aria-live="polite"><div><span>{veri.isletme.ayar.sutTakip === 'hayvan' ? 'Ölçüm/tank farkı' : 'Tanka göre fark'}</span>
          <b className={`fark ${tf.fark < 0 ? 'eksi' : tf.fark > 0 ? 'arti' : ''}`}>{tf.fark > 0 ? '+' : tf.fark < 0 ? '−' : ''}{nf(Math.abs(tf.fark), 1)} L{tf.oran != null && tf.fark ? ` (%${nf(Math.abs(tf.oran), 1)})` : ''}</b></div></div>}
        {fazla && <Note ton="warn" icon={CircleAlert}>Teslim edilen miktar tanktaki hesaplanan sütten fazla. Girilmemiş süt günü olabilir; kontrol edin.</Note>}
        <div className="ozet num" aria-live="polite">
          <div><span>Kooperatif alacağı</span><b className="pos">+{tl(tutar, 2)}</b></div>
        </div>
        <span className="muted">Kaydedince bu tutar kooperatif carinize otomatik "süt alacağı" olarak işlenir ve tanktan düşülür.</span>
        {hatalar.genel && <Note ton="danger" icon={CircleAlert}>{hatalar.genel}</Note>}
        <button className="btn earth block" onClick={kaydet} disabled={k}><Truck aria-hidden />{k ? 'Kaydediliyor…' : 'Teslimatı kaydet'}</button>
      </div>
    </BottomSheet>
  );
}

/* ---------- Tank sayımı ---------- */
function SayimFormu({ kapat }: { kapat: () => void }) {
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const [v, setV] = useState('');
  const [hata, setHata] = useState('');
  const [k, setK] = useState(false);
  const vn = sayi(v, NaN);
  const fk = v.trim() && !Number.isNaN(vn) && vn >= 0 ? olcumTankFarki(veri.tank.litre, vn) : null;
  const kaydet = async () => {
    const n = sayi(v, NaN);
    if (Number.isNaN(n) || n < 0) { setHata('Tanktaki süt miktarını litre olarak girin.'); return; }
    if (n > veri.tank.kapasite * 1.1) { setHata(`Tank kapasitesinden (${nf(veri.tank.kapasite)} L) fazla olamaz.`); return; }
    setK(true);
    const e = await y.tankSay(n);
    setK(false);
    if (e) { setHata(e); return; }
    toast(`Tank ${nf(n)} L olarak ayarlandı`);
    kapat();
  };
  return (
    <BottomSheet open title="Tankı say / düzelt" onClose={kapat}>
      <div className="form">
        <div className="ozet num"><div><span>Hesaplanan</span><b>{nf(veri.tank.litre)} L</b></div></div>
        <SayiAlani etiket="Tankta şu an kaç litre süt var?" birim="L" deger={v} onChange={(x) => { setV(x); setHata(''); }} hata={hata} otomatikOdak
          ipucu="Tank göstergesinden ya da çubukla ölçtüğünüz miktar. Bundan sonra girilen süt ve teslimatlar bu rakama eklenip çıkarılır." />
        {fk && <div className="ozet num" aria-live="polite"><div><span>{veri.isletme.ayar.sutTakip === 'hayvan' ? 'Ölçüm/tank farkı' : 'Fark'}</span>
          <b className={`fark ${fk.fark < 0 ? 'eksi' : fk.fark > 0 ? 'arti' : ''}`}>{fk.fark > 0 ? '+' : fk.fark < 0 ? '−' : ''}{nf(Math.abs(fk.fark), 1)} L{fk.oran != null && fk.fark ? ` (%${nf(Math.abs(fk.oran), 1)})` : ''}</b></div></div>}
        {fk?.onemli && <Note ton="warn" icon={CircleAlert}>{veri.isletme.ayar.sutTakip === 'hayvan'
          ? `Tanktaki süt, ineklerin ölçümlerinden ${fk.fark < 0 ? 'az' : 'fazla'}. Fark hiçbir ineğe dağıtılmaz; ölçülmeyen inek, dökülen/buzağıya verilen süt veya ölçüm hatası olabilir.`
          : `Tanktaki süt hesaplanandan ${fk.fark < 0 ? 'az' : 'fazla'}. Girilmeyen gün, dökülen veya buzağıya verilen süt olabilir.`}</Note>}
        {veri.tank.sayim && <span className="muted">Son sayım: {fmtD(veri.tank.sayim)}</span>}
        <button className="btn primary block" onClick={kaydet} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </div>
    </BottomSheet>
  );
}

/* ---------- Teslimat iptali (yalnız sahip) ---------- */
function TeslimSil({ t, kapat }: { t: Teslimat; kapat: () => void }) {
  const { yaz: y } = useVeri();
  const { toast } = useApp();
  const [hata, setHata] = useState('');
  const [k, setK] = useState(false);
  return (
    <BottomSheet open title="Teslimatı iptal et" onClose={kapat}>
      <div className="form">
        <p>{fmtD(t.d)} tarihli <b className="num">{nf(t.teslimKg)} L</b> teslimat silinecek. Kooperatif carisine <b className="num">−{tl(t.tutar, 2)}</b> ters kayıt atılır; süt tanka geri eklenir.</p>
        <Note icon={Info}>Kayıt silinmez gibi düşünün: cari geçmişinde hem teslimat hem iptali görünür. Kapatılmış bir aydaki teslimat iptal edilemez.</Note>
        {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
        <div className="grid2">
          <button className="btn" onClick={kapat}>Vazgeç</button>
          <button className="btn danger" disabled={k} onClick={async () => { setK(true); const e = await y.teslimatSil(t.id); setK(false); if (e) setHata(e); else { toast('Teslimat iptal edildi'); kapat(); } }}><Trash2 aria-hidden />İptal et</button>
        </div>
      </div>
    </BottomSheet>
  );
}

/* ---------- Tank kapasitesi (Ayarlar'dan da açılır; Sürüm 4.46: süt yalnız litre, yoğunluk ayarı kalktı) ---------- */
export function TankAyarFormu({ kapat }: { kapat: () => void }) {
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const [kap, setKap] = useState(yaz(veri.tank.kapasite));
  const [hatalar, setHatalar] = useState<Record<string, string>>({});
  const [k, setK] = useState(false);
  const kaydet = async () => {
    const c = sayi(kap, NaN), h: Record<string, string> = {};
    if (Number.isNaN(c) || c < 50 || c > 100000) h.kap = 'Tank kapasitesini litre olarak girin (ör. 1500).';
    setHatalar(h);
    if (Object.keys(h).length) return;
    setK(true);
    const e = await y.tankAyarKaydet(c, 1);
    setK(false);
    if (e) { setHatalar({ genel: e }); return; }
    toast('Tank ayarları kaydedildi');
    kapat();
  };
  return (
    <BottomSheet open title="Süt tankı" onClose={kapat}>
      <div className="form">
        <SayiAlani etiket="Tank kapasitesi" birim="L" deger={kap} onChange={setKap} hata={hatalar.kap} otomatikOdak ipucu="Tankın etiketinde yazan hacim. Doluluk yüzdesi buna göre hesaplanır." />
        {hatalar.genel && <Note ton="danger" icon={CircleAlert}>{hatalar.genel}</Note>}
        <button className="btn primary block" onClick={kaydet} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </div>
    </BottomSheet>
  );
}
