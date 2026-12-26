import { useEffect, useMemo, useState } from 'react';
import { Aciklama, kisaAdet, TumunuGoster } from '../components/Kisalt';
import { useSearchParams } from 'react-router-dom';
import { ChartColumn, Check, ChevronLeft, ChevronRight, CircleAlert, FileText, Handshake, Lock, LockOpen, Plus, ReceiptText, ShieldAlert, Undo2 } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import { ayKapaliMi } from '../data/yaz';
import { bakiye, devirZinciri, koopAy } from '../domain/koop';
import { ayAd, cap, fmtD, fmtDs, isoD, nf, tl, tlSigned, today } from '../lib/format';
import { ciftciSorusu } from '../domain/odemeSorusu';
import { onayla } from '../components/Onay';
import { BottomSheet } from '../components/BottomSheet';
import { MetinAlani, SayiAlani, TarihAlani, sayi } from '../components/form';
import { Badge, Card, EmptyState, Note, Segmented } from '../components/ui';
import { KoopYemKarneUyari } from '../components/KoopGelenYem';
import { XYChart } from '../components/charts/XYChart';
import { SayfaBanner } from '../components/Foto';
import { GelirGiderBolumu } from './GelirGider';
import type { KoopHareket, KoopTur } from '../domain/types';

const ayBasi = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
const TUR_AD: Record<KoopTur, string> = { acilis: 'Açılış', sut: 'Süt', yem: 'Yem', tahsil: 'Tahsilat', odeme: 'Ödeme', kesinti: 'Kesinti', mahsup: 'Mahsup' };
const renk = (v: number) => (v > 0 ? 'var(--ok)' : v < 0 ? 'var(--danger)' : 'var(--text-2)');

export function Finans() {
  const { veri } = useVeri();
  const [sp, setSp] = useSearchParams();
  const T = today();
  const [ay, setAy] = useState(() => ayBasi(T));
  const [ekle, setEkle] = useState(false);
  const [tumEkstre, setTumEkstre] = useState(false);
  const [iptal, setIptal] = useState<KoopHareket | null>(null);
  const [kapat, setKapat] = useState(false);
  const [ac, setAc] = useState(false);
  const rol = veri.isletme.rol;

  const gorunum = sp.get('g') === 'gg' ? 'gg' : 'cari';
  const [ggEkle, setGgEkle] = useState(false);
  useEffect(() => {
    if (sp.get('ekle') === '1') { setEkle(true); setSp({}, { replace: true }); }
    if (sp.get('ekle') === 'gg') { setGgEkle(true); setSp({ g: 'gg' }, { replace: true }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp]);

  const koop = veri.koop;
  const bal = bakiye(koop);
  const k = useMemo(() => koopAy(koop, ay), [koop, ay]);
  const zincir = useMemo(() => devirZinciri(koop, ayBasi(T), 6), [koop]); // eslint-disable-line react-hooks/exhaustive-deps
  const kapanis = veri.kapanislar.find((x) => isoD(x.ay) === isoD(ay));
  const kapali = kapanis?.durum === 'kapali';
  const buAy = isoD(ay) === isoD(ayBasi(T));
  const ilkAy = koop.length ? ayBasi(koop.reduce((m, h) => (h.d < m ? h.d : m), koop[0].d)) : ayBasi(T);

  if (rol === 'personel') return (
    <>
      <SayfaBanner foto="finans" baslik="Finans" />
      <EmptyState icon={ShieldAlert} title="Bu sayfayı göremezsiniz" text="Kooperatif carisi ve finans bilgileri yalnız işletme sahibi ve yöneticiye açıktır." />
    </>
  );
  const secici = <div style={{ margin: '0 0 12px' }}><Segmented big label="Finans görünümü" value={gorunum} onChange={(v) => setSp(v === 'gg' ? { g: 'gg' } : {}, { replace: true })}
    options={[{ v: 'cari', l: 'Kooperatif carisi' }, { v: 'gg', l: 'Gelir-gider' }]} /></div>;
  if (gorunum === 'gg') return (
    <>
      <SayfaBanner foto="finans" baslik="Finans" alt="Gelir, gider ve net sonuç"><button className="btn primary sm" onClick={() => setGgEkle(true)} disabled={veri.kaynak === 'supabase' && !veri.ggEki}><Plus aria-hidden />Gelir / gider</button></SayfaBanner>
      {secici}
      <GelirGiderBolumu ekleAcik={ggEkle} setEkleAcik={setGgEkle} />
    </>
  );

  // Ekstre: ay başındaki devredenden başlayıp her hareketten sonraki bakiye
  let yuruyen = k.dev;
  const ekstre = k.hareketler.map((h) => { yuruyen += h.tutar; return { h, b: yuruyen }; });
  const satir = (l: string, v: number, alt?: string) => (
    <div className="krow"><span>{l}{alt && <small>{alt}</small>}</span><b className="num" style={{ color: renk(v) }}>{tlSigned(v, 2)}</b></div>
  );

  return (
    <>
      <SayfaBanner foto="finans" baslik="Finans" alt="Kooperatif carisi, karne ve ekstre"><button className="btn primary sm" onClick={() => setEkle(true)}><Plus aria-hidden />Tahsilat / ödeme</button></SayfaBanner>
      {secici}

      <section className="hero fin-hero">
        <div className="hero-top"><div><div className="hero-gr">Kooperatif cari bakiye</div><div className="hero-date">{fmtD(T)} itibarıyla</div></div><span className="hero-pill"><Handshake aria-hidden />Kooperatif</span></div>
        <div className="hero-bal num">{bal > 0 ? '+' : bal < 0 ? '−' : ''}₺{nf(Math.abs(bal), 2)}</div>
        <div className="hero-lbl">{bal > 0 ? 'Kooperatiften alacaklısınız' : bal < 0 ? 'Kooperatife borçlusunuz' : 'Hesap kapalı (sıfır)'}</div>
      </section>

      <KoopYemKarneUyari />
      <div className="ay-sec" role="group" aria-label="Ay seçimi">
        <button className="icon-btn" aria-label="Önceki ay" disabled={ay <= ilkAy} onClick={() => setAy(new Date(ay.getFullYear(), ay.getMonth() - 1, 1))}><ChevronLeft aria-hidden /></button>
        <div><b>{ayAd(ay)}</b>{kapali ? <Badge ton="neutral" icon={Lock}>Kapalı</Badge> : buAy ? <Badge ton="info">Bu ay</Badge> : <Badge ton="warn" icon={LockOpen}>Açık</Badge>}</div>
        <button className="icon-btn" aria-label="Sonraki ay" disabled={buAy} onClick={() => setAy(new Date(ay.getFullYear(), ay.getMonth() + 1, 1))}><ChevronRight aria-hidden /></button>
      </div>

      <div className="kolonlar">
      <div className="kolon">
      <Card title={`${cap(ay.toLocaleDateString('tr-TR', { month: 'long' }))} karnesi`} icon={FileText}>
        {satir('Önceki aydan devreden', k.dev + k.acilis, k.acilis ? 'açılış bakiyesi dahil' : undefined)}
        {satir('Teslim edilen süt', k.sut, nf(k.sutKg) + ' L')}
        {satir('Alınan yem', k.yem, nf(k.yemTorba) + ' torba')}
        {satir('Kesintiler', k.kesinti, 'aidat, stopaj vb.')}
        {satir('Ayın net sonucu', k.ayNet, 'süt − yem − kesinti')}
        {satir('Tahsilat ve ödemeler', k.para, 'elinize geçen para (−) / yatırdığınız (+)')}
        <div className="krow total"><span>{buAy ? 'Şu anki bakiye' : `${cap(new Date(ay.getFullYear(), ay.getMonth() + 1, 1).toLocaleDateString('tr-TR', { month: 'long' }))} ayına devreden`}</span>
          <b className="num" style={{ color: renk(k.son) }}>{tlSigned(k.son, 2)}</b></div>
        {kapali && kapanis && Math.abs(kapanis.kapanis - k.son) > 0.005 && <Note ton="warn" icon={CircleAlert}>Kapatılırken ay sonu {tlSigned(kapanis.kapanis, 2)} idi; şimdiki hesap farklı. Önceki aylarda değişiklik olmuş olabilir.</Note>}
        {kapanis?.durum === 'yeniden_acik' && kapanis.gerekce && <Note icon={LockOpen}>Bu ay yeniden açıldı. Gerekçe: {kapanis.gerekce}</Note>}
        {!buAy && !kapali && <button className="btn block" style={{ marginTop: 10 }} onClick={() => setKapat(true)}><Lock aria-hidden />Ayı kapat</button>}
        {kapali && rol === 'sahip' && <button className="linkbtn" style={{ marginTop: 8 }} onClick={() => setAc(true)}><LockOpen aria-hidden />Ayı yeniden aç</button>}
      </Card>

      <Card title="Son 6 ay" icon={ChartColumn} className="mob-2">
        <XYChart etiket="Son 6 ayın süt geliri, yem ve kesinti gideri" xEtiketleri={zincir.map((z) => cap(z.s.toLocaleDateString('tr-TR', { month: 'short' })))} yBicim={(v) => (Math.abs(v) < 0.5 ? '0' : (v < 0 ? '−' : '') + '₺' + nf(Math.abs(v) / 1000) + ' bin')}
          seriler={[
            { ad: 'Süt', renk: '--s-total', veri: zincir.map((z) => z.sut), tip: 'sutun' },
            { ad: 'Yem + kesinti', renk: '--s-calf', veri: zincir.map((z) => -(z.yem + z.kesinti)), tip: 'sutun' },
            { ad: 'Ay net', renk: '--s-sold', veri: zincir.map((z) => z.ayNet), kalinlik: 3 },
          ]}
          ipucu={(i) => <><b>{ayAd(zincir[i].s)}</b><br />Süt: {tl(zincir[i].sut, 0)}<br />Yem + kesinti: {tl(-(zincir[i].yem + zincir[i].kesinti), 0)}<br />Ay net: {tlSigned(zincir[i].ayNet)}</>} />
        <div className="legend">
          <span className="lg"><span className="sw" style={{ background: 'var(--s-total)' }} />Süt geliri</span>
          <span className="lg"><span className="sw" style={{ background: 'var(--s-calf)' }} />Yem + kesinti</span>
          <span className="lg"><span className="sw" style={{ background: 'var(--s-sold)' }} />Ay net</span>
        </div>
        <div className="glist" style={{ marginTop: 6 }}>
          {[...zincir].reverse().map((z) => (
            <button key={isoD(z.s)} className="grow" onClick={() => setAy(z.s)} aria-label={`${ayAd(z.s)} ekstresi`}>
              <span className="g1"><b>{ayAd(z.s)}</b><small>{veri.kapanislar.some((x) => isoD(x.ay) === isoD(z.s) && x.durum === 'kapali') ? 'Kapandı' : (isoD(z.s) === isoD(ayBasi(T)) ? 'Açık' : 'Kapanış bekliyor')}</small></span>
              <span className="g2 num"><b style={{ color: renk(z.ayNet) }}>{tlSigned(z.ayNet)}</b><small>ay net</small></span>
              <span className="g3 num" style={{ color: renk(z.son) }}>{tlSigned(z.son)}</span>
              <ChevronRight aria-hidden className="chev" />
            </button>
          ))}
        </div>
      </Card>
      </div>

      <div className="kolon">
      <Card title={`${ayAd(ay)} ekstresi`} icon={ReceiptText} className="mob-1">
        <div className="krow"><span>Ay başı devreden</span><b className="num" style={{ color: renk(k.dev) }}>{tlSigned(k.dev, 2)}</b></div>
        <TumunuGoster toplam={ekstre.length} ilk={6} acik={tumEkstre} onChange={setTumEkstre} ad={`Önceki ${ekstre.length - 6} hareketi göster`} />
        {ekstre.length ? (
          <div className="glist ekstre">
            {(tumEkstre ? ekstre : ekstre.slice(-kisaAdet(ekstre.length, 6))).map(({ h, b }) => (
              <div key={h.uid ?? h.id} className={`grow statik ${h.iptal ? 'iptal' : ''}`}>
                <span className="g1"><b className="num">{fmtDs(h.d)}</b><small>{TUR_AD[h.tur]}</small></span>
                <span className="g2"><b>{h.ac}</b><small className="num">{h.mik ? `${nf(h.mik, h.birim === 'torba' ? 0 : 0)} ${h.birim ?? ''}${h.bf ? ` × ₺${nf(h.bf, 2)}` : ''}` : ''}</small><small className="num">Bakiye {tlSigned(b, 2)}</small></span>
                <span className="g3 num" style={{ color: renk(h.tutar) }}>{tlSigned(h.tutar, 2)}</span>
                {!h.otomatik && !h.tersId && !h.iptal && !h.isDemo
                  ? <button className="icon-btn kucuk" aria-label={`${fmtD(h.d)} ${h.ac} iptal et`} onClick={() => setIptal(h)}><Undo2 aria-hidden /></button> : <span />}
              </div>
            ))}
          </div>
        ) : <EmptyState icon={ReceiptText} title="Bu ay hareket yok" text="Süt teslimatı, yem alımı veya tahsilat girdikçe burada görünür." />}
        <div className="krow total"><span>Ay sonu bakiye</span><b className="num" style={{ color: renk(k.son) }}>{tlSigned(k.son, 2)}</b></div>
        <Aciklama baslik="Süt ve yem satırını nasıl iptal ederim?">Süt ve yem satırları teslimat ve yem alımından kendiliğinden gelir; onları kendi sayfalarından iptal edin.</Aciklama>
      </Card>
      </div>
      </div>

      {ekle && <HareketFormu kapat={() => setEkle(false)} />}
      {iptal && <IptalOnay h={iptal} kapat={() => setIptal(null)} />}
      {kapat && <AyKapatOnay ay={ay} son={k.son} kapat={() => setKapat(false)} />}
      {ac && <AyAcFormu ay={ay} kapat={() => setAc(false)} />}
    </>
  );
}

/* ---------- Tahsilat / ödeme / kesinti / mahsup ---------- */
type ElleTur = 'tahsil' | 'odeme' | 'kesinti' | 'mahsup' | 'acilis';
const TURLER: { v: ElleTur; ad: string; acik: string; isaret: -1 | 1 | 0; ornek: string }[] = [
  { v: 'tahsil', ad: 'Tahsilat', acik: 'Kooperatiften para aldım (hesabıma yatan, elden aldığım)', isaret: -1, ornek: 'Süt parası ödemesi' },
  { v: 'odeme', ad: 'Ödeme', acik: 'Kooperatife para ödedim (yem borcu vb.)', isaret: 1, ornek: 'Yem borcu ödemesi' },
  { v: 'kesinti', ad: 'Kesinti', acik: 'Aidat, stopaj, prim veya diğer kesinti', isaret: -1, ornek: 'Aylık aidat' },
  { v: 'mahsup', ad: 'Mahsup / düzeltme', acik: 'Kooperatifin yaptığı düzeltme', isaret: 0, ornek: 'Fiyat farkı düzeltmesi' },
  { v: 'acilis', ad: 'Açılış bakiyesi', acik: 'Uygulamaya başlarken kooperatifle aranızdaki bakiye', isaret: 0, ornek: 'Açılış bakiyesi' },
];

function HareketFormu({ kapat }: { kapat: () => void }) {
  const { veri, yaz: w } = useVeri();
  const { toast } = useApp();
  const acilisVar = veri.koop.some((h) => h.tur === 'acilis' && !h.iptal && !h.tersId);
  const turler = TURLER.filter((t) => t.v !== 'acilis' || !acilisVar);
  const [tur, setTur] = useState<ElleTur>('tahsil');
  const t = TURLER.find((x) => x.v === tur)!;
  const [yon, setYon] = useState<'arti' | 'eksi'>('arti');
  const [tarih, setTarih] = useState(today());
  const [tutar, setTutar] = useState('');
  const [ac, setAc] = useState('');
  const [hatalar, setHatalar] = useState<Record<string, string>>({});
  const [k, setK] = useState(false);
  const n = sayi(tutar, NaN);
  const isaret = t.isaret || (yon === 'arti' ? 1 : -1);
  const yeniBakiye = bakiye(veri.koop) + (Number.isNaN(n) ? 0 : isaret * n);

  const kaydet = async () => {
    const h: Record<string, string> = {};
    if (Number.isNaN(n) || n <= 0) h.tutar = 'Tutarı girin.';
    else if (n > 10_000_000) h.tutar = 'Tutar çok yüksek görünüyor.';
    const kp = ayKapaliMi(veri, tarih);
    if (kp) h.tarih = kp;
    setHatalar(h);
    if (Object.keys(h).length) return;
    const soru = ciftciSorusu(tur, bakiye(veri.koop), n);
    if (soru && !(await onayla(soru, 'Evet, kaydet', true, 'Düzelteyim'))) return;
    setK(true);
    const e = await w.koopEkle({ tur, tarih, tutar: isaret * n, aciklama: ac.trim() || t.ornek });
    setK(false);
    if (e) { setHatalar({ genel: e }); return; }
    toast(`${t.ad} kaydedildi: ${tlSigned(isaret * n, 2)}`);
    kapat();
  };
  return (
    <BottomSheet open title="Cari hareket ekle" onClose={kapat}>
      <div className="form">
        <div className="tur-sec" role="radiogroup" aria-label="Hareket türü">
          {turler.map((x) => (
            <button key={x.v} type="button" role="radio" aria-checked={tur === x.v} className={`tur-btn ${tur === x.v ? 'secili' : ''}`} onClick={() => { setTur(x.v); setHatalar({}); }}>
              <b>{x.ad}</b><small>{x.acik}</small>
            </button>
          ))}
        </div>
        {t.isaret === 0 && <Segmented big label="Yönü" value={yon} onChange={setYon}
          options={tur === 'acilis' ? [{ v: 'arti', l: 'Alacaklıyım' }, { v: 'eksi', l: 'Borçluyum' }] : [{ v: 'arti', l: 'Alacağımı artırır' }, { v: 'eksi', l: 'Alacağımı azaltır' }]} />}
        <SayiAlani etiket="Tutar" birim="₺" deger={tutar} onChange={(v) => { setTutar(v); setHatalar({}); }} hata={hatalar.tutar} otomatikOdak />
        <TarihAlani etiket="Tarih" deger={tarih} onChange={(d) => { setTarih(d); setHatalar({}); }} hata={hatalar.tarih} />
        <MetinAlani etiket="Açıklama (isteğe bağlı)" deger={ac} onChange={setAc} yerTutucu={t.ornek} />
        <div className="ozet num" aria-live="polite">
          <div><span>Cariye etkisi</span><b className={isaret > 0 ? 'pos' : 'neg'}>{Number.isNaN(n) ? '—' : tlSigned(isaret * n, 2)}</b></div>
          <div><span>Yeni bakiye</span><b>{tlSigned(yeniBakiye, 2)}</b></div>
        </div>
        {hatalar.genel && <Note ton="danger" icon={CircleAlert}>{hatalar.genel}</Note>}
        <button className="btn primary block" onClick={kaydet} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </div>
    </BottomSheet>
  );
}

function IptalOnay({ h, kapat }: { h: KoopHareket; kapat: () => void }) {
  const { yaz: w } = useVeri();
  const { toast } = useApp();
  const [hata, setHata] = useState('');
  const [k, setK] = useState(false);
  const iptalEt = async () => {
    setK(true);
    const e = await w.koopIptal(h);
    setK(false);
    if (e) { setHata(e); return; }
    toast('Hareket iptal edildi');
    kapat();
  };
  return (
    <BottomSheet open title="Hareketi iptal et" onClose={kapat}>
      <div className="form">
        <div className="ozet num">
          <div><span>{TUR_AD[h.tur]} • {fmtD(h.d)}</span><b>{h.ac}</b></div>
          <div><span>Tutar</span><b>{tlSigned(h.tutar, 2)}</b></div>
        </div>
        <span className="muted">Hareket silinmez; bugünün tarihiyle tersine bir kayıt atılır ve bakiye eski hâline döner.</span>
        {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
        <div className="grid2">
          <button className="btn" onClick={kapat}>Vazgeç</button>
          <button className="btn danger" onClick={iptalEt} disabled={k}><Undo2 aria-hidden />{k ? 'İptal ediliyor…' : 'İptal et'}</button>
        </div>
      </div>
    </BottomSheet>
  );
}

function AyKapatOnay({ ay, son, kapat }: { ay: Date; son: number; kapat: () => void }) {
  const { yaz: w } = useVeri();
  const { toast } = useApp();
  const [hata, setHata] = useState('');
  const [k, setK] = useState(false);
  const tamam = async () => {
    setK(true);
    const e = await w.ayKapat(ay, son);
    setK(false);
    if (e) { setHata(e); return; }
    toast(`${ayAd(ay)} kapatıldı`);
    kapat();
  };
  return (
    <BottomSheet open title={`${ayAd(ay)} kapatılsın mı?`} onClose={kapat}>
      <div className="form">
        <div className="ozet num"><div><span>Ay sonu bakiye</span><b style={{ color: renk(son) }}>{tlSigned(son, 2)}</b></div></div>
        <span className="muted">Kooperatifin karnesiyle karşılaştırın; rakamlar aynıysa kapatın. Kapanan aya yeni hareket eklenemez. Gerekirse işletme sahibi gerekçe yazarak ayı yeniden açabilir.</span>
        {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
        <div className="grid2">
          <button className="btn" onClick={kapat}>Vazgeç</button>
          <button className="btn primary" onClick={tamam} disabled={k}><Lock aria-hidden />{k ? 'Kapatılıyor…' : 'Ayı kapat'}</button>
        </div>
      </div>
    </BottomSheet>
  );
}

function AyAcFormu({ ay, kapat }: { ay: Date; kapat: () => void }) {
  const { yaz: w } = useVeri();
  const { toast } = useApp();
  const [g, setG] = useState('');
  const [hata, setHata] = useState('');
  const [k, setK] = useState(false);
  const tamam = async () => {
    if (g.trim().length < 3) { setHata('Ayı neden açtığınızı kısaca yazın.'); return; }
    setK(true);
    const e = await w.ayAc(ay, g.trim());
    setK(false);
    if (e) { setHata(e); return; }
    toast(`${ayAd(ay)} yeniden açıldı`);
    kapat();
  };
  return (
    <BottomSheet open title={`${ayAd(ay)} yeniden açılsın mı?`} onClose={kapat}>
      <div className="form">
        <MetinAlani etiket="Gerekçe" deger={g} onChange={(v) => { setG(v); setHata(''); }} hata={hata} otomatikOdak yerTutucu="Ör. kooperatif aidatı eksik girilmiş" />
        <span className="muted">Gerekçe kayda geçer. Düzeltmeyi yaptıktan sonra ayı tekrar kapatın.</span>
        <button className="btn primary block" onClick={tamam} disabled={k}><LockOpen aria-hidden />{k ? 'Açılıyor…' : 'Ayı aç'}</button>
      </div>
    </BottomSheet>
  );
}
