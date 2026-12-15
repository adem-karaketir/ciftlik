import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, ChevronRight, Copy, ListOrdered, Settings2, CircleAlert, Gauge, History, Info, Milk, Plus, Syringe, Trash2, Truck } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import { sutOrtalama } from '../data/yaz';
import { beklemeAktif, beklemeKalanYazi } from '../domain/hayvan';
import { SagimSirasiFormu } from '../components/SagimSirasi';
import { SagmalKuru } from '../components/SagmalKuru';
import { laktasyonOzet } from '../domain/laktasyon';
import { olcumTankFarki, gunToplami, ilacliMi, kayitlariBirlestir, sagimOlcumleri, sagimOzeti, sagmallar, olcumGunuMu, varsayilanSagim, sagimAdi, HAFTA_GUNLERI, type Sagim } from '../domain/inekSut';
import { fiyatTarihte } from '../domain/fiyat';
import { addDays, cap, diffDays, fmtD, fmtDs, isoD, nf, tl, today } from '../lib/format';
import { BottomSheet } from '../components/BottomSheet';
import { Anahtar, MetinAlani, SayacSatiri, SayiAlani, TarihAlani, sayi, yaz } from '../components/form';
import { useGorunum } from '../lib/gorunum';

const yaz0 = (n: number | null | undefined) => (n ? yaz(n) : '');
import { Card, EmptyState, Note, Segmented } from '../components/ui';
import { XYChart } from '../components/charts/XYChart';
import { SayfaBanner } from '../components/Foto';
import type { Teslimat } from '../domain/types';
import { KoopAyriSutKart, KoopGelenSutKart } from '../components/Kooperatifim';
import { KoopKaliteKart } from '../components/KoopKaliteKart';
import { useKoopUyelik } from '../data/koopCiftci';
import { kupeKisa, hayvanAdi } from '../domain/kupeOku';

/** Litre: tamsa ondalıksız, değilse 1 ondalık (242,5 L) */
const L1 = (n: number) => nf(n, Number.isInteger(Math.round(n * 10) / 10) ? 0 : 1);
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
  const [gunSay, setGunSay] = useState(14);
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

  const tankL = Math.max(0, veri.tank.litre), tankKg = tankL * veri.kgL;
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
  const gunler = Array.from({ length: gunSay }, (_, i) => addDays(T, -i));

  return (
    <>
      <SayfaBanner foto="sut" baslik="Süt" alt="Günlük üretim, tank ve kooperatife teslim"><button className="btn primary sm" onClick={() => setSutTarih(T)}><Plus aria-hidden />Süt ekle</button>
        {yonetici && <button className="btn sm" onClick={() => setLkAcik(true)}><Milk aria-hidden />Sağmal / Kuru</button>}</SayfaBanner>
      {yonetici && (lk.eksik > 0 || lk.kuruyaCik > 0) && <Note ton="warn" icon={CircleAlert}>
        {[lk.kuruyaCik ? `${lk.kuruyaCik} inek kuruya çıkarılmalı` : '', lk.eksik ? `${lk.eksik} ineğin sağmal/kuru bilgisi eksik` : ''].filter(Boolean).join(', ')}.
        <button type="button" className="btn primary sm" style={{ display: 'flex', marginTop: 8 }} onClick={() => setLkAcik(true)}>Seç</button></Note>}
      {lkAcik && <SagmalKuru kapat={() => setLkAcik(false)} />}
      {olcumGunu != null && <p className="muted" style={{ margin: '0 0 10px' }}>{olcumGunuMu(olcumGunu, T) ? <><b>Bugün ölçüm günü:</b> "Süt ekle" ile her ineğin sütünü girin.</> : <>İnek inek ölçüm günü: <b>{HAFTA_GUNLERI[olcumGunu]}</b>. Diğer günler günün toplamı girilir.</>}</p>}

      <div className="kolonlar">
      <div className="kolon">
      <Card title="Tank" icon={Milk}>
        <div className="tank-row">
          <div>
            <div className="tank-buyuk num">{nf(tankL)} L</div>
            <div className="muted num">≈ {nf(tankKg)} kg • kapasitenin %{nf(yuzdeGercek)}'i</div>
            <div className="muted" style={{ marginTop: 6 }}>{sonTeslim ? <>Son teslimat: <b>{gunAd(sonTeslim.d).toLocaleLowerCase('tr-TR')}</b>, <span className="num">{nf(sonTeslim.teslimKg)} kg</span></> : 'Henüz teslimat kaydı yok'}</div>
          </div>
          <div className={'tank-vis' + (tasti ? ' tasti' : '')} aria-hidden><span style={{ height: doluluk + '%' }} /><b className="num">%{nf(yuzdeGercek)}</b></div>
        </div>
        {tasti && <Note ton="warn" icon={CircleAlert}>Hesaplanan süt tank kapasitesini aşıyor ({nf(tankL - veri.tank.kapasite)} L fazla). Teslimat girilmemiş olabilir ya da kapasite yanlış yazılmış; teslimatı girin veya tankı sayarak düzeltin.</Note>}
        {/* Sürüm 4.02 (simülasyon): kendi sütünü hiç girmeyen (yalnız kooperatifin ölçtüğü) çiftçiye "eksiye düştü" uyarısı verilmez */}
        {veri.tank.litre < -5 && (Object.values(veri.sut).some((x) => (x?.total ?? 0) > 0)
          ? <Note ton="warn" icon={CircleAlert}>Hesaplanan tank eksiye düştü ({nf(veri.tank.litre)} L). Eksik süt girişi olabilir; tankı sayarak düzeltin.</Note>
          : <small className="muted">Kendi sağım sütünüzü girmediğiniz için tank hesaplanamıyor. Kooperatifin ölçtüğü süt yine karnenize yazılır.</small>)}
        <div className="grid2" style={{ marginTop: 12 }}>
          <button className="btn primary" onClick={() => setSutTarih(T)}><Plus aria-hidden />Süt ekle</button>
          <button className="btn earth" onClick={() => setTeslimAcik(true)} disabled={koopBagli || (tankL <= 0 && !veri.teslimatlar.length)} aria-describedby={koopBagli ? 'teslim-koop' : undefined}><Truck aria-hidden />Teslim et</button>
        </div>
        {koopBagli && <small id="teslim-koop" className="muted" style={{ display: 'block', marginTop: 6 }}>Kooperatife bağlısınız: sütünüzü kooperatifin toplayıcısı teslim alınca kaydeder, karnenize oradan yazılır.</small>}
        {yonetici && <div className="row-between" style={{ marginTop: 4 }}>
          <button className="linkbtn" onClick={() => setSayimAcik(true)}><Gauge aria-hidden />Tankı say / düzelt</button>
          <button className="linkbtn" onClick={() => setAyarAcik(true)}><Settings2 aria-hidden />Kapasite: {nf(veri.tank.kapasite)} L</button>
        </div>}
      </Card>

      {!bugun && <Note icon={Info}>Bugünün sütü henüz girilmedi. <button className="linkbtn" onClick={() => setSutTarih(T)}>Şimdi gir</button></Note>}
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
                  : <span className="g2 eksik">Kayıt yok • Gir</span>}
                <ChevronRight aria-hidden className="chev" />
              </button>
            );
          })}
        </div>
        {gunSay < 60 && <button className="btn block" style={{ marginTop: 10, minHeight: 48, fontSize: 16 }} onClick={() => setGunSay(gunSay + 14)}>Daha eski günler</button>}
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
  return (<>
        {veri.teslimatlar.length ? (
          <div className="glist">
            {veri.teslimatlar.slice(0, 12).map((t) => (
              <div key={t.id} className="grow statik">
                <span className="g1"><b>{gunAd(t.d)}</b><small className="num">{fmtDs(t.d)}</small>{t.koop && <small className="koop-olcum" title="Kooperatifin girdiği süt kaydından kendiliğinden yazıldı">Kooperatif ölçümü</small>}</span>
                <span className="g2 num"><b>{nf(t.teslimKg)} kg</b><small>kabul {nf(t.kabulKg)} kg{finans && t.bf > 0 ? ` • ₺${nf(t.bf, 2)}/kg` : ''}</small></span>
                {finans ? (t.bf > 0 ? <span className="g3 num">{tl(t.tutar, 0)}</span> : <span className="g3 muted"><small>Fiyat bekleniyor</small></span>) : <span />}
                {veri.isletme.rol === 'sahip' && !t.isDemo && !(t.koop && bagliSut)
                  ? <button className="icon-btn kucuk" aria-label={`${fmtD(t.d)} teslimatını iptal et`} onClick={() => setSilinecek(t)}><Trash2 aria-hidden /></button> : <span />}
              </div>
            ))}
          </div>
        ) : <EmptyState icon={Truck} title="Henüz teslimat yok" text="Tanktaki sütü kooperatife verdiğinizde buradan kaydedin." />}
  </>);
}

/* ---------- Süt ekle / düzenle ---------- */
function SutFormu({ tarih0, kapat, olcumNotu }: { tarih0: Date; kapat: () => void; olcumNotu?: { gun: string; hayvanaGec: () => void } }) {
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const T = today();
  const [tarih, setTarih] = useState(tarih0);
  const kayit = veri.sut[isoD(tarih)];
  const sonKayit = useMemo(() => { for (let i = 1; i <= 7; i++) { const g = veri.sut[isoD(addDays(tarih, -i))]; if (g) return g; } return null; }, [veri.sut, tarih]);
  const ilk = () => ({
    tek: kayit ? !!kayit.tek || kayit.sabah == null : veri.isletme.ayar.sutTakip === 'hayvan' && veri.isletme.ayar.sagimSayisi === 1,
    sabah: yaz(kayit?.sabah), aksam: yaz(kayit?.aksam), toplam: yaz(kayit?.total),
    // Sürüm 4.15: 0 olan ayrım alanları boş gelir (önce 0'ı silmek gerekmesin); boş = 0
    buzagi: yaz0(kayit ? kayit.calf : sonKayit?.calf), harici: yaz0(kayit?.ext), dokulen: yaz0(kayit?.dokulen), ilacli: yaz0(kayit?.ilacli),
    onay: !!kayit?.ilacliOnay, not: kayit?.not ?? '',
  });
  const [f, setF] = useState(ilk);
  // Tarih değişince o günün kaydı (varsa) forma gelir
  const tarihKey = isoD(tarih);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setF(ilk()); setHatalar({}); }, [tarihKey]);
  const [hatalar, setHatalar] = useState<Record<string, string>>({});
  const [kaydediliyor, setK] = useState(false);
  const set = (k: keyof typeof f) => (v: string | boolean) => setF({ ...f, [k]: v });

  const sabah = sayi(f.sabah), aksam = sayi(f.aksam);
  const toplam = f.tek ? sayi(f.toplam) : sabah + aksam;
  const ayr = { buzagi: sayi(f.buzagi), harici: sayi(f.harici), dokulen: sayi(f.dokulen), ilacli: sayi(f.ilacli) };
  const ayrToplam = ayr.buzagi + ayr.harici + ayr.dokulen + ayr.ilacli;
  const tanka = toplam - ayrToplam;
  const ort = sutOrtalama(veri.sut, tarih);
  const bekleyenler = veri.hayvanlar.filter((a) => a.yasam === 'Aktif' && beklemeAktif(a, tarih));
  const tuhaf = ort > 0 && toplam > 0 && (toplam > ort * 1.5 || toplam < ort * 0.5);
  // Sürüm 4.13: kayıttan sonra tank kapasiteyi aşacaksa bir kez onay istenir
  const tankSonra = Math.max(0, veri.tank.litre) + (Number.isFinite(tanka) ? tanka : 0) - (kayit?.sold ?? 0);
  const kapasiteAsar = veri.tank.kapasite > 0 && tankSonra > veri.tank.kapasite + 0.5;
  const sakin = useGorunum().gorunum !== 'klasik';
  const dunK = veri.sut[isoD(addDays(tarih, -1))];
  /** Kayıtlı bir sağım boşaltılırsa kayıt silinmez; kullanıcı uyarılır */
  const bosUyari = (onceki: number | null | undefined, v: string) => (onceki != null && onceki > 0 && v.trim() === '' ? 'Boş bırakılırsa bu sağım kaydedilmez.' : undefined);

  const kaydet = async (kapasiteOnay = false) => {
    const h: Record<string, string> = {};
    const gecersiz = (v: number) => Number.isNaN(v) || v < 0;
    if (f.tek) { if (gecersiz(toplam) || toplam <= 0) h.toplam = 'Günün toplam sütünü girin.'; }
    else {
      if (gecersiz(sabah)) h.sabah = 'Geçerli bir sayı girin.';
      if (gecersiz(aksam)) h.aksam = 'Geçerli bir sayı girin.';
      if (!h.sabah && !h.aksam && toplam <= 0) h.sabah = 'Sabah veya akşam sütünü girin.';
    }
    (['buzagi', 'harici', 'dokulen', 'ilacli'] as const).forEach((k) => { if (gecersiz(ayr[k])) h[k] = 'Geçerli bir sayı girin.'; });
    if (!Object.keys(h).length && ayrToplam > toplam) h.buzagi = `Ayrılan süt toplamı (${nf(ayrToplam)} L) günün sütünden (${nf(toplam)} L) fazla olamaz.`;
    if (!Object.keys(h).length && bekleyenler.length && ayr.ilacli === 0 && !f.onay) h.onay = 'İlaçlı sütü girin ya da ayrı sağdığınızı onaylayın.';
    if (tarih > T) h.tarih = 'İleri bir tarihe süt girilemez.';
    // Sürüm 4.40: kapasite uyarısı ayrı "Yine de kaydet" düğmesiyle onaylanır (Kaydet'e ikinci kez basmak onay sayılmaz)
    if (!Object.keys(h).length && kapasiteAsar && !kapasiteOnay)
      h.kapasite = `Bu kayıtla tankta ${nf(tankSonra)} L süt görünecek; tank kapasiteniz ${nf(veri.tank.kapasite)} L. Teslimat girmeyi unutmuş olabilirsiniz.`;
    setHatalar(h);
    if (Object.keys(h).length) return;
    setK(true);
    const hata = await y.sutKaydet({ tarih, sabah: f.tek ? null : sabah, aksam: f.tek ? null : aksam, toplam, ...ayr, tek: f.tek, ilacliOnay: f.onay, not: f.not });
    setK(false);
    if (hata) { setHatalar({ genel: hata }); return; }
    toast(`${fmtDs(tarih)} sütü kaydedildi: ${L1(toplam)} L, tanka ${L1(tanka)} L`);
    kapat();
  };

  return (
    <BottomSheet open title={kayit ? 'Süt kaydını düzenle' : 'Süt ekle'} onClose={kapat}>
      <div className="form">
        <TarihAlani etiket="Tarih" deger={tarih} onChange={setTarih} hata={hatalar.tarih} ipucu={kayit ? 'Bu günün kaydı var; değişiklikleri kaydedince güncellenir.' : undefined} />
        {olcumNotu && <Note icon={Info}>İnek inek ölçüm günü <b>{olcumNotu.gun}</b>. Bugün yalnız günün toplamını girmeniz yeterli.
          <button type="button" className="linkbtn" style={{ display: 'flex', marginTop: 6 }} onClick={olcumNotu.hayvanaGec}>Yine de inek inek gir</button></Note>}
        {veri.inekSut.some((k) => k.tarih === tarihKey && k.litre != null) && <Note ton="warn" icon={Info}>Bu günün hayvan bazlı ölçümleri var. Buradan girilen toplam günün toplamının yerine geçer; ineklerin ölçümleri silinmez.</Note>}
        <Segmented big label="Giriş şekli" value={f.tek ? 'tek' : 'iki'} onChange={(v) => set('tek')(v === 'tek')} options={[{ v: 'iki', l: 'Sabah + akşam' }, { v: 'tek', l: 'Günlük toplam' }]} />
        {/* Satır sayaçları (− / rakam / +) her görünümde (sahibin isteği, 15.12.2026); hesap ve kayıt yukarıdaki tek mantıktan */}
        <div className="v2-grup-kutu sayaclar">
          {f.tek
            ? <SayacSatiri etiket="Günün toplam sütü" deger={f.toplam} onChange={set('toplam')} hata={hatalar.toplam} otomatikOdak ipucu={dunK ? `Dün: ${L1(dunK.total)} L` : undefined} uyari={bosUyari(kayit?.total, f.toplam)} />
            : <>
              <SayacSatiri etiket="Sabah" deger={f.sabah} onChange={set('sabah')} hata={hatalar.sabah} otomatikOdak ipucu={dunK?.sabah != null ? `Dün: ${L1(dunK.sabah)} L` : undefined} uyari={bosUyari(kayit?.sabah, f.sabah)} />
              <SayacSatiri etiket="Akşam" deger={f.aksam} onChange={set('aksam')} hata={hatalar.aksam} ipucu={dunK?.aksam != null ? `Dün: ${L1(dunK.aksam)} L` : undefined} uyari={bosUyari(kayit?.aksam, f.aksam)} />
            </>}
        </div>
        <div className="lbl-ara">Tanka gitmeyen süt</div>
        <div className="v2-grup-kutu sayaclar">
          <SayacSatiri etiket="Buzağılara" deger={f.buzagi} onChange={set('buzagi')} hata={hatalar.buzagi} ipucu={dunK?.calf ? `Dün: ${L1(dunK.calf)} L` : undefined} />
          <SayacSatiri etiket="Ev / harici" deger={f.harici} onChange={set('harici')} hata={hatalar.harici} />
          <SayacSatiri etiket="Dökülen" deger={f.dokulen} onChange={set('dokulen')} hata={hatalar.dokulen} />
          <SayacSatiri etiket="İlaçlı süt" deger={f.ilacli} onChange={set('ilacli')} hata={hatalar.ilacli} ipucu="Tanka katılmaz" />
          </div>
        {bekleyenler.length > 0 && <>
          <Note ton="warn" icon={Syringe}><b>Bekleme süresindeki inekler: </b>{bekleyenler.map((a) => hayvanAdi(a)).join(', ')}. Sütleri tanka katılmamalı.</Note>
          {ayr.ilacli === 0 && <Anahtar etiket="Bu ineklerin sütünü ayrı sağdım, yukarıdaki toplama katmadım" acik={f.onay} onChange={(v) => setF({ ...f, onay: v })} />}
          {hatalar.onay && <span className="err" role="alert"><CircleAlert aria-hidden />{hatalar.onay}</span>}
        </>}
        {sakin ? <div className="sut-tanka num" aria-live="polite">
            <span>Tanka giden</span><b className={toplam > 0 && tanka < 0 ? 'neg' : ''}>{toplam > 0 ? `${L1(tanka)} L` : '—'}</b>
            {ayrToplam > 0 && <small>{[`${L1(toplam)} toplam`, ayr.buzagi && `${L1(ayr.buzagi)} buzağı`, ayr.harici && `${L1(ayr.harici)} ev`, ayr.dokulen && `${L1(ayr.dokulen)} dökülen`, ayr.ilacli && `${L1(ayr.ilacli)} ilaçlı`].filter(Boolean).join(' − ')}</small>}
          </div>
          : <div className="ozet num" aria-live="polite">
          <div><span>Toplam süt</span><b>{L1(toplam)} L</b></div>
          {/* Sürüm 4.40: süt girilmeden "−11 L" kırmızı görünmez */}
          <div><span>Tanka giden</span><b className={toplam > 0 && tanka < 0 ? 'neg' : ''}>{toplam > 0 ? `${L1(tanka)} L` : '—'}</b></div>
        </div>}
        {tuhaf && <Note ton="warn" icon={CircleAlert}>Bu miktar son 7 günün ortalamasından ({nf(ort)} L) çok farklı. Doğru girdiğinizden emin olun.</Note>}
        <MetinAlani etiket="Not (isteğe bağlı)" deger={f.not} onChange={set('not')} cokSatir />
        {hatalar.genel && <Note ton="danger" icon={CircleAlert}>{hatalar.genel}</Note>}
        {hatalar.kapasite && <div className="kapasite-onay" role="alert">
          <Note ton="warn" icon={CircleAlert}>{hatalar.kapasite}</Note>
          <div className="grid2">
            <button type="button" className="btn block" onClick={() => setHatalar({})}>Vazgeç, düzelteyim</button>
            <button type="button" className="btn block" onClick={() => void kaydet(true)} disabled={kaydediliyor}>Yine de kaydet</button>
          </div>
        </div>}
        <button className="btn primary block" onClick={() => void kaydet()} disabled={kaydediliyor}><Check aria-hidden />{kaydediliyor ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </div>
    </BottomSheet>
  );
}

/* ---------- Hayvan bazlı sağım girişi (Bölüm 25.2) ---------- */
function HayvanSutFormu({ tarih0, kapat, topluyaGec, siraAc }: { tarih0: Date; kapat: () => void; topluyaGec: (d: Date) => void; siraAc?: () => void }) {
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const T = today();
  const [tarih, setTarih] = useState(tarih0);
  const tekSagim = veri.isletme.ayar.sagimSayisi === 1;
  const [sagim, setSagim] = useState<Sagim>(() => varsayilanSagim(veri.isletme.ayar.sagimSayisi));
  const tKey = isoD(tarih);
  const sira = veri.isletme.ayar.sagimSirasi;
  const inekler = useMemo(() => sagmallar(veri.hayvanlar, tarih, sira), [veri.hayvanlar, tarih, sira]);
  const mevcut = veri.sut[tKey];
  // Dünkü aynı sağım: alanın içinde gri öneri
  const dun = useMemo(() => sagimOlcumleri(veri.inekSut, addDays(tarih, -1), sagim), [veri.inekSut, tarih, sagim]);
  const ilk = (t: Date, sg: Sagim) => {
    const m = sagimOlcumleri(veri.inekSut, t, sg);
    const d: Record<string, string> = {};
    sagmallar(veri.hayvanlar, t, sira).forEach((a) => { d[a.id] = m.has(a.id) ? yaz(m.get(a.id)!) : ''; });
    return d;
  };
  const [deg, setDeg] = useState<Record<string, string>>(() => ilk(tarih0, sagim));
  const ayrIlk = (t: Date) => { const g = veri.sut[isoD(t)]; return { buzagi: yaz(g?.calf ?? null), harici: yaz(g?.ext ?? null), dokulen: yaz(g?.dokulen ?? null), onay: !!g?.ilacliOnay, not: g?.not ?? '' }; };
  const [ayr, setAyr] = useState(() => ayrIlk(tarih0));
  const [hatalar, setHatalar] = useState<Record<string, string>>({});
  const [k, setK] = useState(false);
  // Tarih veya sağım değişince o güne/sağıma ait kayıtlar aynı anda forma gelir (eski değer bir an bile görünmez)
  const sec = (t: Date, sg: Sagim) => {
    if (isoD(t) !== tKey) setAyr(ayrIlk(t));
    setTarih(t); setSagim(sg); setDeg(ilk(t, sg)); setHatalar({});
  };
  const alanlar = useRef<(HTMLInputElement | null)[]>([]);

  const litre: Record<string, number | null> = {};
  inekler.forEach((a) => { const v = (deg[a.id] ?? '').trim(); litre[a.id] = v === '' ? null : sayi(v, NaN); });
  const oz = sagimOzeti(inekler, Object.fromEntries(Object.entries(litre).map(([i, v]) => [i, v != null && Number.isNaN(v) ? null : v])), tarih);
  const olcumler = inekler.map((a) => ({ hayvanId: a.id, litre: litre[a.id] != null && !Number.isNaN(litre[a.id]!) ? litre[a.id] : null, ilacli: ilacliMi(a, tarih) }));
  const gt = gunToplami(kayitlariBirlestir(veri.inekSut, tarih, sagim, olcumler), tarih, mevcut);
  const ay = { buzagi: sayi(ayr.buzagi), harici: sayi(ayr.harici), dokulen: sayi(ayr.dokulen) };
  const tankaGun = gt.toplam - ay.buzagi - ay.harici - ay.dokulen - gt.ilacli;
  const ilacliInekler = inekler.filter((a) => ilacliMi(a, tarih));
  const bosDun = inekler.filter((a) => !deg[a.id] && dun.has(a.id)).length;

  const ileri = (i: number) => { const n = alanlar.current[i + 1]; if (n) { n.focus(); n.select(); } else alanlar.current[i]?.blur(); };
  const kaydet = async () => {
    const h: Record<string, string> = {};
    inekler.forEach((a) => { const v = litre[a.id]; if (v != null && (Number.isNaN(v) || v < 0)) h[a.id] = 'Geçerli bir sayı girin.'; else if (v != null && v > 60) h[a.id] = 'Bir sağımda 60 L\'den fazla olamaz; kontrol edin.'; });
    (['buzagi', 'harici', 'dokulen'] as const).forEach((x) => { if (Number.isNaN(ay[x]) || ay[x] < 0) h[x] = 'Geçerli bir sayı girin.'; });
    if (!Object.keys(h).length && oz.olculen === 0 && !veri.inekSut.some((r) => r.tarih === tKey && r.sagim === sagim)) h.genel = 'En az bir ineğin sütünü girin.';
    if (!Object.keys(h).length && ay.buzagi + ay.harici + ay.dokulen + gt.ilacli > gt.toplam) h.buzagi = `Ayrılan süt (${nf(ay.buzagi + ay.harici + ay.dokulen + gt.ilacli)} L) günün sütünden (${nf(gt.toplam)} L) fazla olamaz.`;
    if (!Object.keys(h).length && ilacliInekler.length && !ayr.onay) h.onay = 'İlaçlı ineklerin sütünü ayrı tuttuğunuzu onaylayın.';
    if (tarih > T) h.tarih = 'İleri bir tarihe süt girilemez.';
    setHatalar(h);
    if (Object.keys(h).length) return;
    setK(true);
    const e = await y.inekSutKaydet({ tarih, sagim, olcumler, ...ay, ilacliOnay: ayr.onay, not: ayr.not });
    setK(false);
    if (e) { setHatalar({ genel: e }); return; }
    toast(`${fmtDs(tarih)} ${sagimAdi(sagim)} sütü kaydedildi: ${oz.olculen} inek, ${L1(oz.toplam)} L`);
    kapat();
  };

  return (
    <BottomSheet open title="Süt ekle – hayvan bazlı" onClose={kapat}>
      <div className="form">
        <TarihAlani etiket="Tarih" deger={tarih} onChange={(t) => sec(t, sagim)} hata={hatalar.tarih} />
        {!tekSagim && <Segmented big label="Sağım" value={sagim} onChange={(v) => sec(tarih, v)} options={[{ v: 'sabah', l: 'Sabah' }, { v: 'aksam', l: 'Akşam' }]} />}
        {gt.topluSiliniyor && <Note ton="warn" icon={Info}>Bu gün için daha önce günlük toplam ({L1(mevcut!.total)} L) girilmiş. Hayvan ölçümünü kaydedince günün toplamı ölçümlerden yeniden hesaplanır.</Note>}
        {!inekler.length ? <EmptyState icon={Milk} title="Sağmal inek yok" text="Süt durumu Sağmal olan aktif inek bulunamadı. Günün toplamını girebilirsiniz." /> : <>
          <div className="row-between">
            <span className="lbl-ara" style={{ margin: 0 }}><ListOrdered aria-hidden />Sağmal inekler ({inekler.length}){siraAc && <button type="button" className="linkbtn" style={{ marginLeft: 8 }} onClick={siraAc}>Sırayı değiştir</button>}</span>
            {bosDun > 0 && <button className="linkbtn" onClick={() => setDeg((d) => { const n = { ...d }; inekler.forEach((a) => { if (!n[a.id] && dun.has(a.id)) n[a.id] = yaz(dun.get(a.id)!); }); return n; })}><Copy aria-hidden />Boşları dünküyle doldur ({bosDun})</button>}
          </div>
          <ul className="isut" aria-label="İneklerin sütü">
            {inekler.map((a, i) => {
              const ilac = ilacliMi(a, tarih);
              const id = 'isut-' + a.id;
              return (
                <li key={a.id} className={`isut-satir${ilac ? ' ilacli' : ''}${hatalar[a.id] ? ' hatali' : ''}`}>
                  <img src={a.foto} alt="" className="isut-foto" />
                  <label htmlFor={id} className="isut-ad"><b className="num">{kupeKisa(a.kupe)}</b><small>{a.isim || '—'}{ilac ? ' • İlaçlı, tanka katılmaz' : ''}</small>{hatalar[a.id] && <small className="err" role="alert">{hatalar[a.id]}</small>}</label>
                  <div className="inp-birim isut-inp">
                    <input id={id} ref={(el) => { alanlar.current[i] = el; }} className={`inp num ${hatalar[a.id] ? 'invalid' : ''}`} inputMode="decimal" enterKeyHint={i === inekler.length - 1 ? 'done' : 'next'} autoComplete="off"
                      value={deg[a.id] ?? ''} placeholder={dun.has(a.id) ? nf(dun.get(a.id)!, 1) : '—'} aria-label={`${a.kupe} ${a.isim} ${sagimAdi(sagim)} sütü, litre${dun.has(a.id) ? `, dün ${nf(dun.get(a.id)!, 1)}` : ''}`}
                      onChange={(e) => { const v = e.target.value.replace(/[^0-9.,]/g, ''); setDeg((d) => ({ ...d, [a.id]: v })); }}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); ileri(i); } }} />
                    <span className="birim">L</span>
                  </div>
                </li>
              );
            })}
          </ul>
          <span className="muted">Gri sayı dünkü {sagimAdi(sagim)} ölçümüdür. Boş bırakılan inek "ölçülmedi" sayılır; sıfır yazılmaz.</span>
        </>}
        <div className="ozet num" aria-live="polite">
          <div><span>Ölçülen</span><b>{oz.olculen}/{oz.sayi} inek</b></div>
          <div><span>{tekSagim ? 'Bugünkü sağım' : 'Bu sağım'}</span><b>{L1(oz.toplam)} L</b></div>
          {oz.ilacli > 0 && <div><span>İlaçlı (ayrı)</span><b className="neg">{L1(oz.ilacli)} L</b></div>}
          <div><span>Tanka eklenecek</span><b>{L1(oz.tanka)} L</b></div>
        </div>
        {ilacliInekler.length > 0 && <>
          <Note ton="warn" icon={Syringe}><b>Bekleme süresindeki inekler: </b>{ilacliInekler.map((a) => hayvanAdi(a)).join(', ')}. Ölçülen sütleri otomatik olarak "ilaçlı süt" sayılır, tanka katılmaz.</Note>
          <Anahtar etiket="Bu ineklerin sütünü ayrı tuttum" acik={ayr.onay} onChange={(v) => setAyr({ ...ayr, onay: v })} />
          {hatalar.onay && <span className="err" role="alert"><CircleAlert aria-hidden />{hatalar.onay}</span>}
        </>}
        <div className="lbl-ara">Tanka gitmeyen süt (günün tamamı için)</div>
        <div className="grid2">
          <SayiAlani etiket="Buzağılara" birim="L" deger={ayr.buzagi} onChange={(v) => setAyr({ ...ayr, buzagi: v })} hata={hatalar.buzagi} />
          <SayiAlani etiket="Ev / harici" birim="L" deger={ayr.harici} onChange={(v) => setAyr({ ...ayr, harici: v })} hata={hatalar.harici} />
          <SayiAlani etiket="Dökülen" birim="L" deger={ayr.dokulen} onChange={(v) => setAyr({ ...ayr, dokulen: v })} hata={hatalar.dokulen} />
        </div>
        <div className="ozet num">
          <div><span>Günün toplamı</span><b>{L1(gt.toplam)} L</b></div>
          {(!tekSagim || gt.sabah != null || gt.aksam != null) && <div><span>Sabah / akşam</span><b>{gt.sabah == null ? '—' : L1(gt.sabah)} / {gt.aksam == null ? '—' : L1(gt.aksam)}</b></div>}
          <div><span>Günün tanka gideni</span><b className={tankaGun < 0 ? 'neg' : ''}>{L1(tankaGun)} L</b></div>
        </div>
        <MetinAlani etiket="Not (isteğe bağlı)" deger={ayr.not} onChange={(v) => setAyr({ ...ayr, not: v })} cokSatir />
        {hatalar.genel && <Note ton="danger" icon={CircleAlert}>{hatalar.genel}</Note>}
        <button className="btn primary block" onClick={kaydet} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : 'Kaydet'}</button>
        <button className="linkbtn" style={{ alignSelf: 'center' }} onClick={() => topluyaGec(tarih)}>Bunun yerine günün toplamını gir</button>
      </div>
    </BottomSheet>
  );
}

/* ---------- Tanktaki sütü teslim et ---------- */
function TeslimFormu({ kapat }: { kapat: () => void }) {
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const ku = useKoopUyelik(veri.isletme.id, veri.kaynak !== 'supabase');
  const bagliSut = ku.durum === 'tamam' && !!ku.uyelikler[0]?.bagliSut;
  const [tarih, setTarih] = useState(today());
  const tankKg = Math.max(0, veri.tank.litre) * veri.kgL;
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
    if (Number.isNaN(tKg) || tKg <= 0) h.teslim = 'Teslim edilen kg miktarını girin.';
    if (Number.isNaN(kKg) || kKg <= 0) h.kabul = 'Kooperatifin kabul ettiği kg miktarını girin.';
    else if (!h.teslim && kKg > tKg) h.kabul = 'Kabul edilen miktar teslim edilenden fazla olamaz.';
    if (Number.isNaN(bf) || bf <= 0) h.fiyat = 'Süt fiyatını (₺/kg) girin.';
    else if (bf > 200) h.fiyat = 'Fiyat çok yüksek görünüyor; ₺/kg olarak girin.';
    setHatalar(h);
    if (Object.keys(h).length) return;
    setK(true);
    const hata = await y.teslimEt({ tarih, teslimKg: tKg, kabulKg: kKg, bf });
    setK(false);
    if (hata) { setHatalar({ genel: hata }); return; }
    toast(`Teslimat kaydedildi: ${nf(kKg)} kg${veri.isletme.rol !== 'personel' ? `, cariye +${tl(tutar, 0)}` : ''}`);
    kapat();
  };

  return (
    <BottomSheet open title="Tanktaki sütü teslim et" onClose={kapat}>
      <div className="form">
        {bagliSut && <Note icon={Info}>Kooperatif sütünüzü kendisi girer ve karnenize kendiliğinden yazılır. Buraya yalnız başka bir alıcıya verdiğiniz sütü girin.</Note>}
        <div className="ozet num"><div><span>Tankta (hesaplanan)</span><b>{nf(Math.max(0, veri.tank.litre))} L ≈ {nf(tankKg)} kg</b></div></div>
        <TarihAlani etiket="Teslim tarihi" deger={tarih} onChange={(d) => { setTarih(d); const p = fiyatTarihte(veri.fiyatlar.sut, d); if (p) setFiyat(yaz(p, 2)); }} />
        <SayiAlani etiket="Teslim edilen" birim="kg" deger={teslim} onChange={setTeslim} hata={hatalar.teslim} ipucu="Kooperatifin tartısındaki ya da fişteki miktar" otomatikOdak />
        <SayiAlani etiket="Kooperatifin kabul ettiği" birim="kg" deger={kabul ?? teslim} onChange={setKabul} hata={hatalar.kabul} ipucu="Ret / fire yoksa teslimle aynı kalır" />
        <SayiAlani etiket="Süt fiyatı" birim="₺/kg" deger={fiyat} onChange={setFiyat} hata={hatalar.fiyat} ipucu={fiyat0 ? `Fiyat listesindeki güncel fiyat: ₺${nf(fiyat0, 2)}` : 'Fiyat listesinde süt fiyatı yok; elle girin'} />
        {tf && <div className="ozet num" aria-live="polite"><div><span>{veri.isletme.ayar.sutTakip === 'hayvan' ? 'Ölçüm/tank farkı' : 'Tanka göre fark'}</span>
          <b className={`fark ${tf.fark < 0 ? 'eksi' : tf.fark > 0 ? 'arti' : ''}`}>{tf.fark > 0 ? '+' : tf.fark < 0 ? '−' : ''}{nf(Math.abs(tf.fark), 1)} kg{tf.oran != null && tf.fark ? ` (%${nf(Math.abs(tf.oran), 1)})` : ''}</b></div></div>}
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
        <p>{fmtD(t.d)} tarihli <b className="num">{nf(t.teslimKg)} kg</b> teslimat silinecek. Kooperatif carisine <b className="num">−{tl(t.tutar, 2)}</b> ters kayıt atılır; süt tanka geri eklenir.</p>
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

/* ---------- Tank kapasitesi ve süt yoğunluğu (Ayarlar'dan da açılır) ---------- */
export function TankAyarFormu({ kapat }: { kapat: () => void }) {
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const [kap, setKap] = useState(yaz(veri.tank.kapasite));
  const [kgl, setKgl] = useState(yaz(veri.kgL, 3));
  const [hatalar, setHatalar] = useState<Record<string, string>>({});
  const [k, setK] = useState(false);
  const kaydet = async () => {
    const c = sayi(kap, NaN), g = sayi(kgl, NaN), h: Record<string, string> = {};
    if (Number.isNaN(c) || c < 50 || c > 100000) h.kap = 'Tank kapasitesini litre olarak girin (ör. 1500).';
    if (Number.isNaN(g) || g < 0.98 || g > 1.06) h.kgl = '0,980 ile 1,060 arasında olmalı. Bilmiyorsanız 1,030 bırakın.';
    setHatalar(h);
    if (Object.keys(h).length) return;
    setK(true);
    const e = await y.tankAyarKaydet(c, Math.round(g * 1000) / 1000);
    setK(false);
    if (e) { setHatalar({ genel: e }); return; }
    toast('Tank ayarları kaydedildi');
    kapat();
  };
  return (
    <BottomSheet open title="Süt tankı" onClose={kapat}>
      <div className="form">
        <SayiAlani etiket="Tank kapasitesi" birim="L" deger={kap} onChange={setKap} hata={hatalar.kap} otomatikOdak ipucu="Tankın etiketinde yazan hacim. Doluluk yüzdesi buna göre hesaplanır." />
        <SayiAlani etiket="Süt yoğunluğu" birim="kg/L" deger={kgl} onChange={setKgl} hata={hatalar.kgl} ipucu="Litreyi kilograma çevirmek için. Kooperatif farklı bir katsayı kullanmıyorsa 1,030 kalsın." />
        {hatalar.genel && <Note ton="danger" icon={CircleAlert}>{hatalar.genel}</Note>}
        <button className="btn primary block" onClick={kaydet} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </div>
    </BottomSheet>
  );
}
