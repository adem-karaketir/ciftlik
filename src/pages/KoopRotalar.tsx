/**
 * Kooperatif paneli > Rotalar (Sürüm 3.99, Bölüm 43.5.13 adım 5): yönetici süt toplama rotalarını kurar ve izler.
 * Her rotanın adı, toplayıcısı, vakti (sabah / akşam / gün içinde), sıklığı (her gün / 2 günde bir / seçili günler /
 * serbest) ve uğrama sırasıyla durakları (üyeler) vardır. Bir üye yalnız bir rotada olur. Yönetici rotanın bugünkü
 * ilerlemesini (uğranan durak, toplanan kg), planlanan km'yi ve son günlerde toplanan sütü görür; rotayı istediği
 * zaman değiştirir.
 */
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Aciklama } from '../components/Kisalt';
import { aramaEslesir } from '../domain/hayvan';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowDown, ArrowLeft, ArrowUp, CalendarDays, Check, CircleAlert, MapPin, Pencil, Plus, Route as RotaIkon, Search, ShieldAlert, Trash2, Truck, Users, X } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { addDays, fmtD, fmtDs, isoD, nf, sutYaz, today } from '../lib/format';
import { calisanAdi, type KoopCalisan, type KoopUye } from '../domain/kooperatif';
import { KONUM_RENK, konumOzet } from '../domain/konum';
import { GUN_AD, GUN_KISA } from '../domain/konum';
import { kaydir, planliKm, rotaDurumu, rotaGecmisi, rotaGunuMu, rotaPlanMetni, SIKLIK_AD, vakitAdi, type Rota, type RotaGirdi, type RotaSefer, type RotaSiklik, type RotaVakit } from '../domain/rota';
import { ROTA_EK, rotaDuraklar, rotaKaydet, rotaSil, useRotalar, useToplayiciRengi, type UyeYeri } from '../data/koopRota';
import { konumlarGetir } from '../data/koopKonum';
import { sureMetni, useYol } from '../data/yolKm';
import { Badge, Card, EmptyState, Note, Segmented } from '../components/ui';
import { Anahtar, MetinAlani, TarihAlani } from '../components/form';
import { BottomSheet } from '../components/BottomSheet';
import { rotaYolTarifi } from '../domain/haritaLink';
import { HaritaDugme } from '../components/HaritaDugme';
import type { RotaHaritaDurak } from '../components/RotaHaritasi';
import type { HaritaRota } from '../components/RotalarHaritasi';
import { useKoop } from './koopBaglam';
import { rotaBugunu, VARDIYA_AD } from '../data/koopSagim';

const RotaHaritasi = lazy(() => import('../components/RotaHaritasi'));
const RotalarHaritasi = lazy(() => import('../components/RotalarHaritasi'));
const saat = (d: Date) => d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
const kgM = sutYaz;
const DURUM_AD: Record<string, string> = { bitti: 'Bitti', yolda: 'Yolda', baslamadi: 'Başlamadı' };

/** Rota durum rozeti */
export function RotaRozeti({ r, sefer, ilerleme, t }: { r: Rota; sefer?: RotaSefer; ilerleme: { ugranan: number; toplam: number }; t: string }) {
  if (!r.aktif) return <Badge>Pasif</Badge>;
  const d = rotaDurumu(r, sefer, ilerleme, t);
  // Sürüm 4.02 (simülasyon): bütün duraklara uğranmadan bitirilen rota "eksik" görünür
  if (d === 'bitti' && sefer?.bitis && ilerleme.ugranan < ilerleme.toplam) return <Badge ton="warn">{`Bitti ${saat(sefer.bitis)} • ${ilerleme.toplam - ilerleme.ugranan} durak eksik`}</Badge>;
  if (d === 'bitti') return <Badge ton="ok">{sefer?.bitis ? `Bitti ${saat(sefer.bitis)}` : 'Tamamlandı'}</Badge>;
  if (d === 'yolda') return <Badge ton="info">{sefer ? `Yolda • ${saat(sefer.basla)}'de başladı` : 'Yolda'}</Badge>;
  if (d === 'baslamadi') return <Badge ton="warn">Başlamadı</Badge>;
  return <Badge>{r.siklik === 'serbest' ? 'Gerektiğinde' : 'Bugün plan dışı'}</Badge>;
}

export function Ilerleme({ ugranan, toplam, kg }: { ugranan: number; toplam: number; kg: number }) {
  const oran = toplam ? ugranan / toplam : 0;
  return (
    <div className="rota-ilerleme">
      <div className="rota-cubuk" role="progressbar" aria-valuemin={0} aria-valuemax={toplam} aria-valuenow={ugranan} aria-label={`${toplam} duraktan ${ugranan} durak tamam`}>
        <span style={{ width: `${Math.round(oran * 100)}%` }} /></div>
      <small><b className="num">{ugranan}/{toplam}</b> durak • <b className="num">{kgM(kg)}</b>{toplam ? ` • %${Math.round(oran * 100)}` : ''}</small>
    </div>
  );
}

export function KoopRotalar() {
  const { yonetici, calisanEki, koop, demo, calisanlar, tumUyeler, sut, sutYukle } = useKoop();
  const { id } = useParams();
  const { veri, yerler, hata, yenile } = useRotalar(koop.id, demo, yonetici);
  useEffect(() => { void sutYukle(isoD(addDays(today(), -14))); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!yonetici || !calisanEki) return <Navigate to="/kooperatif" replace />;
  if (veri === undefined) return hata ? <Note ton="warn" icon={ShieldAlert}>{hata}</Note> : <p className="muted">Yükleniyor…</p>;
  if (veri === null) return <><div className="page-title"><h1>Rotalar</h1></div><Note ton="warn" icon={ShieldAlert}>{ROTA_EK}</Note></>;
  if (id) {
    const r = veri.rotalar.find((x) => x.id === id);
    if (!r) return <RotaBekle yenile={yenile} />;
    return <RotaDetay r={r} rotalar={veri.rotalar} seferler={veri.seferler} yerler={yerler} />;
  }
  return <RotaListesi rotalar={veri.rotalar} seferler={veri.seferler} yerler={yerler} calisanlar={calisanlar} uyeler={tumUyeler} sut={sut} />;
}

/** Yeni eklenen rota liste yenilenmeden açılırsa kısa süre bekler; bulunamazsa listeye döner */
function RotaBekle({ yenile }: { yenile: () => void }) {
  const nav = useNavigate();
  useEffect(() => {
    yenile();
    const z = window.setTimeout(() => nav('/kooperatif/rotalar', { replace: true }), 4000);
    return () => window.clearTimeout(z);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <p className="muted">Yükleniyor…</p>;
}

function RotaListesi({ rotalar, seferler, yerler, calisanlar, uyeler, sut }: {
  rotalar: Rota[]; seferler: RotaSefer[]; yerler: Map<string, UyeYeri>; calisanlar: KoopCalisan[] | null; uyeler: KoopUye[]; sut: { uyeId: string; tarih: string; kg: number }[];
}) {
  const nav = useNavigate();
  const { sagim, toplama, toplamaEki, sutYok } = useKoop();
  const ikiSagim = toplamaEki && toplama === 'sabah_aksam';
  const [sec, setSec] = useState('');
  const [yeni, setYeni] = useState(false);
  const [rotasizAc, setRotasizAc] = useState(false);
  const renk = useToplayiciRengi(calisanlar);
  const t = isoD(today());
  const gunler = useMemo(() => Array.from({ length: 7 }, (_, i) => isoD(addDays(today(), -i - 1))).reverse(), []);
  const aktifUye = uyeler.filter((u) => u.aktif);
  const rotada = new Set(rotalar.flatMap((r) => r.duraklar));
  const rotasiz = aktifUye.filter((u) => !rotada.has(u.id));
  const toplayicilar = (calisanlar ?? []).filter((c) => c.rol === 'personel');
  const L = rotalar.filter((r) => !sec || (sec === '-' ? !r.calisanId : r.calisanId === sec));
  const bugunPlan = rotalar.filter((r) => rotaGunuMu(r, t)).length;
  const sefer = (r: Rota) => seferler.find((s) => s.rotaId === r.id && s.tarih === t);
  const uyeAd = new Map(uyeler.map((u) => [u.id, u]));
  // Sürüm 4.05: bütün rotaların tek haritası – rotanın bugünkü durumu bir kez hesaplanır, kartlar ve harita aynısını kullanır
  const bugunler = new Map(L.map((r) => [r.id, rotaBugunu(r, { toplama, toplamaEki, sagim, sut, sutYok }, t, sefer(r))]));
  const haritaRotalar = haritaRotalariKur(L, rotalar, bugunler, renk, yerler, uyeAd, t);
  const haritasiz = L.filter((r) => r.aktif).reduce((a, r) => a + r.duraklar.filter((u) => !yerler.has(u)).length, 0);
  return (
    <>
      <div className="page-title"><h1 style={{ flex: 1 }}>Rotalar</h1><button className="btn primary sm" onClick={() => setYeni(true)}><Plus aria-hidden />Rota ekle</button></div>
      <div className="yonetim-kutular">
        <div className="stat"><span className="lbl"><Users aria-hidden />Üye (çiftçi)</span><span className="val num">{aktifUye.length}</span><span className="muted">{aktifUye.filter((u) => u.bagli).length} üye Agrovia'da bağlı</span></div>
        <div className="stat"><span className="lbl"><RotaIkon aria-hidden />Rotalarda</span><span className="val num">{aktifUye.length - rotasiz.length}</span><span className="muted">{rotalar.length} rota</span></div>
        <button className="stat koop-bugun" onClick={() => setRotasizAc(true)} disabled={!rotasiz.length}><span className="lbl"><CircleAlert aria-hidden />Rotasız üye</span><span className="val num">{rotasiz.length}</span>
          <span className="muted">{rotasiz.length ? 'Rotaya eklemek için dokunun →' : 'Bütün üyeler bir rotada'}</span></button>
        <div className="stat"><span className="lbl"><CalendarDays aria-hidden />Bugün planlı</span><span className="val num">{bugunPlan}</span><span className="muted">rota</span></div>
      </div>
      {toplayicilar.length > 0 && (
        <div className="chips" role="group" aria-label="Toplayıcıya göre">
          <button className="chip" aria-pressed={!sec} onClick={() => setSec('')}>Bütün rotalar</button>
          {toplayicilar.map((c) => <button key={c.id} className="chip" aria-pressed={sec === c.id} onClick={() => setSec(c.id)}><span className="konum-nokta" style={{ background: renk(c.id) }} aria-hidden />{calisanAdi(c)} ({rotalar.filter((r) => r.calisanId === c.id).length})</button>)}
          {rotalar.some((r) => !r.calisanId) && <button className="chip" aria-pressed={sec === '-'} onClick={() => setSec('-')}>Toplayıcısız</button>}
        </div>
      )}
      {haritaRotalar.length > 0 && <RotalarHaritaKarti haritaRotalar={haritaRotalar} haritasiz={haritasiz} />}
      {!rotalar.length && <EmptyState icon={RotaIkon} title="Henüz rota yok" text="Rota ekleyip toplayıcısını ve uğrayacağı üyeleri sırasıyla seçin. Toplayıcı o gün rotasını sırasıyla görür; siz ilerlemeyi buradan izlersiniz." />}
      <div className="rota-liste">
        {L.map((r) => {
          const { il, sefer: sf, v } = bugunler.get(r.id)!;
          const km = planliKm(r.duraklar.map((u) => yerler.get(u)));
          const gec = rotaGecmisi(r, sut, gunler);
          const enCok = Math.max(1, ...gec.map((g) => g.kg));
          const c = toplayicilar.find((x) => x.id === r.calisanId) ?? calisanlar?.find((x) => x.id === r.calisanId);
          const sira = il.siradaki ? uyeAd.get(il.siradaki) : undefined;
          return (
            <button key={r.id} className="card rota-kart" onClick={() => nav('/kooperatif/rotalar/' + r.id)} aria-label={`${r.ad} rotasını aç`}>
              <div className="rota-kart-ust">
                <span className="konum-nokta" style={{ background: renk(r.calisanId) }} aria-hidden />
                <span className="rota-kart-ad"><b>{r.ad}</b><small className="muted">{c ? calisanAdi(c) : 'Toplayıcı seçilmedi'} • {rotaPlanMetni(r, ikiSagim)}{v ? ` • şimdi ${VARDIYA_AD[v].toLocaleLowerCase('tr-TR')}` : ''}</small></span>
                <RotaRozeti r={r} sefer={sf} ilerleme={il} t={t} />
              </div>
              <small className="muted">{r.duraklar.length} durak{km.noktali > 1 && <PlanKm noktalar={r.duraklar.map((u) => yerler.get(u))} duz={km.km} />}{sira && il.ugranan > 0 && il.ugranan < il.toplam ? ` • sıradaki: ${sira.ad}` : ''}</small>
              <Ilerleme {...il} />
              <div className="rota-mini" aria-label="Son 7 günde toplanan süt">
                {gec.map((g) => <span key={g.tarih} title={`${fmtD(new Date(g.tarih))}: ${kgM(g.kg)}`}><i style={{ height: `${Math.max(4, (g.kg / enCok) * 100)}%`, background: renk(r.calisanId) }} /><small>{fmtDs(new Date(g.tarih)).split(' ')[0]}</small></span>)}
              </div>
              <small className="muted rota-mini-top">Son 7 günde toplanan: <b className="num">{kgM(gec.reduce((a, g) => a + g.kg, 0))}</b></small>
            </button>
          );
        })}
      </div>
      {yeni && <RotaFormu kapat={() => setYeni(false)} kaydedildi={(id) => { setYeni(false); nav('/kooperatif/rotalar/' + id); }} />}
      <BottomSheet open={rotasizAc} title={`Rotasız üyeler (${rotasiz.length})`} onClose={() => setRotasizAc(false)}>
        <div className="form">
          <p className="muted" style={{ margin: 0 }}>Bu üyeler hiçbir rotada değil. Bir rotayı açıp "Durak ekle" ile ekleyebilirsiniz.</p>
          <ul className="koop-atama duz">{rotasiz.map((u) => {
            const tc = calisanlar?.find((x) => x.id === u.toplayiciId);
            return <li key={u.id}><span className="koop-no">{u.no}</span><span className="ad"><b>{u.ad}</b><small>{[u.koy, tc ? `${calisanAdi(tc)} topluyor` : 'atanmamış'].filter(Boolean).join(' • ')}</small></span></li>;
          })}</ul>
        </div>
      </BottomSheet>
    </>
  );
}

function RotaDetay({ r, rotalar, seferler, yerler }: { r: Rota; rotalar: Rota[]; seferler: RotaSefer[]; yerler: Map<string, UyeYeri> }) {
  const { koop, demo, calisanlar, tumUyeler, sut, sagim, toplama, toplamaEki, sutYok } = useKoop();
  const { toast } = useApp();
  const nav = useNavigate();
  const renk = useToplayiciRengi(calisanlar);
  const ikiSagim = toplamaEki && toplama === 'sabah_aksam';
  const [duzenle, setDuzenle] = useState(false);
  const [ekle, setEkle] = useState(false);
  const [bekle, setBekle] = useState(false);
  const [yol, setYol] = useState<number | null>(null);
  const t = isoD(today());
  const U = useMemo(() => new Map(tumUyeler.map((u) => [u.id, u])), [tumUyeler]);
  const { il, sefer, v, harita: bugun } = rotaBugunu(r, { toplama, toplamaEki, sagim, sut, sutYok }, t, seferler.find((s) => s.rotaId === r.id && s.tarih === t));
  const km = planliKm(r.duraklar.map((u) => yerler.get(u)));
  const yolV = useYol(r.duraklar.map((u) => yerler.get(u)));
  const c = calisanlar?.find((x) => x.id === r.calisanId);
  // Sürüm 4.02 (simülasyonda bulundu): kooperatifin ilk süt kaydından önceki boş günler listelenmez
  const ilkKayit = useMemo(() => sut.reduce((a, s) => (s.kg > 0 && s.tarih < a ? s.tarih : a), t), [sut, t]);
  const gunler = useMemo(() => Array.from({ length: 14 }, (_, i) => isoD(addDays(today(), -i))).filter((g) => g >= ilkKayit), [ilkKayit]);
  const gec = rotaGecmisi(r, sut, gunler);
  const noktasiz = r.duraklar.filter((u) => !yerler.has(u)).length;
  // bugün toplayıcının gerçekte gittiği yol (konum açıksa)
  useEffect(() => {
    if (!r.calisanId) { setYol(null); return; }
    let iptal = false;
    void konumlarGetir(koop.id, today(), demo).then((v) => { if (!iptal) setYol(v ? konumOzet(v.noktalar, r.calisanId!).km : null); }).catch(() => undefined);
    return () => { iptal = true; };
  }, [koop.id, demo, r.calisanId]);
  const haritaDuraklar: RotaHaritaDurak[] = useMemo(() => r.duraklar.flatMap((id, i) => {
    const y = yerler.get(id), u = U.get(id);
    return y ? [{ id, sira: i + 1, ad: u ? `${u.ad}` : 'Üye', lat: y.lat, lng: y.lng, alindi: (bugun.get(id) ?? 0) > 0, siradaki: id === il.siradaki && il.ugranan > 0, kg: bugun.get(id) }] : [];
  }), [r.duraklar, yerler, U, bugun, il.siradaki, il.ugranan]);
  const sirala = async (L: string[], mesaj: string) => {
    setBekle(true);
    const h = await rotaDuraklar(koop.id, r.id, L, demo);
    setBekle(false);
    toast(h ?? mesaj);
  };
  return (
    <>
      <button className="linkbtn" onClick={() => nav('/kooperatif/rotalar')}><ArrowLeft aria-hidden />Rotalar</button>
      <div className="page-title"><h1 style={{ flex: 1 }}><span className="konum-nokta" style={{ background: renk(r.calisanId), display: 'inline-block', marginRight: 8 }} aria-hidden />{r.ad}</h1>
        <button className="btn sm" onClick={() => setDuzenle(true)}><Pencil aria-hidden />Düzenle</button></div>
      <p className="muted" style={{ margin: '0 0 12px' }}>{c ? calisanAdi(c) : 'Toplayıcı seçilmedi'} • {rotaPlanMetni(r, ikiSagim)}{r.siklik === 'iki_gunde' ? ` (sayım ${fmtD(new Date(r.baslangic))}'den)` : ''}{!r.aktif ? ' • Pasif' : ''}</p>
      <Card title={v ? `Bugün – ${VARDIYA_AD[v].toLocaleLowerCase('tr-TR')}` : 'Bugün'} icon={Truck} right={<RotaRozeti r={r} sefer={sefer} ilerleme={il} t={t} />}>
        <Ilerleme {...il} />
        <p className="muted" style={{ margin: '6px 0 0' }}>
          {sefer ? `Toplamaya ${saat(sefer.basla)}'de başladı${sefer.bitis ? `, ${saat(sefer.bitis)}'de bitirdi` : ''}.` : il.ugranan ? 'Toplayıcı "Toplamaya başla" demeden süt girmeye başladı.' : rotaGunuMu(r, t) ? 'Toplayıcı henüz başlamadı.' : 'Bugün bu rotanın planlı günü değil.'}
          {il.siradaki && il.ugranan > 0 && il.ugranan < il.toplam ? ` Sıradaki durak: ${U.get(il.siradaki)?.ad ?? ''}.` : ''}
          {yol != null && yol >= 0.1 ? ` Toplayıcının bugün gittiği yol (konumdan): ~${nf(yol, 1)} km.` : ''}
        </p>
      </Card>
      <Card title="Duraklar" icon={MapPin} right={<button className="linkbtn" onClick={() => setEkle(true)}><Plus aria-hidden />Durak ekle</button>}>
        {!r.duraklar.length ? <p className="muted" style={{ margin: 0 }}>Bu rotada durak yok. "Durak ekle" ile üyeleri uğrama sırasıyla ekleyin.</p> : (
          <ol className="rota-duraklar">{r.duraklar.map((id, i) => {
            const u = U.get(id), kg = bugun.get(id);
            return (
              <li key={id} className={(kg ? 'alindi' : '') + (id === il.siradaki && il.ugranan > 0 ? ' siradaki' : '')}>
                <span className="rota-sira num">{i + 1}</span>
                <span className="ad"><b>{u?.ad ?? 'Üye'}</b><small className="muted">{[u ? `Üye ${u.no}` : '', u?.koy, !yerler.has(id) ? 'toplama noktası yok' : ''].filter(Boolean).join(' • ')}</small></span>
                <span className="rota-durak-kg num">{kg ? kgM(kg) : <span className="muted">bekliyor</span>}</span>
                <span className="rota-durak-dug">
                  <button className="ikon-dug" aria-label={`${u?.ad} yukarı`} disabled={bekle || i === 0} onClick={() => void sirala(kaydir(r.duraklar, i, -1), 'Sıra değişti')}><ArrowUp aria-hidden /></button>
                  <button className="ikon-dug" aria-label={`${u?.ad} aşağı`} disabled={bekle || i === r.duraklar.length - 1} onClick={() => void sirala(kaydir(r.duraklar, i, 1), 'Sıra değişti')}><ArrowDown aria-hidden /></button>
                  <button className="ikon-dug" aria-label={`${u?.ad} rotadan çıkar`} disabled={bekle} onClick={() => void sirala(r.duraklar.filter((x) => x !== id), `${u?.ad ?? 'Üye'} rotadan çıkarıldı`)}><X aria-hidden /></button>
                </span>
              </li>
            );
          })}</ol>
        )}
      </Card>
      <Card title="Harita" icon={RotaIkon} className="koop-konum">
        <p className="muted" style={{ margin: '0 0 8px' }}>
          {km.noktali > 1 ? (yolV ? <>Planlanan yol (karayolu): <b className="num">~{nf(yolV.km, 1)} km</b> • araçla ~{sureMetni(yolV.dk)} <small>(OpenStreetMap yol verisi, OSRM)</small>.</>
            : <>Planlanan yol: <b className="num">~{nf(km.km, 1)} km</b> {yolV === undefined ? '(düz mesafe; karayolu hesaplanıyor…)' : '(duraklar arası düz mesafe; karayolu hesaplanamadı, internet bağlantısını kontrol edin).'}</>) : 'Haritada yol çizmek için en az iki durağın toplama noktası olmalı.'}
          {noktasiz > 0 && ` ${noktasiz} durağın toplama noktası yok: toplayıcı o üyenin sütünü ilk kaydettiğinde öneri gelir (Çalışanlar › Konumlar).`}
        </p>
        {/* Sürüm 4.27: bütün rotayı (bugün kalan durakları) Google Haritalar'da aç; gerçek karayolu km orada görünür */}
        {haritaDuraklar.length > 1 && (() => { const g = rotaYolTarifi(haritaDuraklar.filter((d) => !d.alindi).map((d) => ({ lat: d.lat, lng: d.lng }))) ?? rotaYolTarifi(haritaDuraklar); return g && <p style={{ margin: '0 0 8px' }}><HaritaDugme url={g.url} etiket="Google Haritalar'da aç" aciklama="Rotayı Google Haritalar'da aç" />{g.kalan ? <small className="muted" style={{ display: 'block', marginTop: 4 }}>İlk {g.durak} durak açılır (Google en çok 10 durak alır).</small> : <small className="muted" style={{ display: 'block', marginTop: 4 }}>Bugün kalan duraklar sırasıyla açılır; yol tarifi bulunduğunuz yerden başlar.</small>}</p>; })()}
        {haritaDuraklar.length > 0 && <Suspense fallback={<div className="konum-harita yukleniyor" aria-busy="true" />}><RotaHaritasi duraklar={haritaDuraklar} renk={renk(r.calisanId)} yolCizgi={yolV?.cizgi} /></Suspense>}
        {haritaDuraklar.length > 1 && <p className="rota-lejant muted"><span><i className="yesil" aria-hidden />Sütü alındı, gidilen yol</span><span><i style={{ background: renk(r.calisanId) }} aria-hidden />Kalan yol</span><span><i className="sari" aria-hidden />Sıradaki durak</span></p>}
      </Card>
      <Card title="Son 14 gün" icon={CalendarDays}>
        <table className="sut-gecmis rota-gecmis">
          <thead><tr><th>Gün</th><th>Uğranan</th><th>Toplanan</th></tr></thead>
          <tbody>{gec.map((g) => <tr key={g.tarih}><td>{g.tarih === t ? 'Bugün' : fmtD(new Date(g.tarih))}{!rotaGunuMu(r, g.tarih) && r.siklik !== 'her_gun' ? <small className="muted"> (plan dışı)</small> : null}</td>
            <td className="num">{g.ugranan}/{r.duraklar.length}</td><td className="num"><b>{kgM(g.kg)}</b></td></tr>)}</tbody>
        </table>
        <small className="muted">Rotanın şu anki üyelerinin o gün girilen sütü.</small>
      </Card>
      {duzenle && <RotaFormu r={r} kapat={() => setDuzenle(false)} kaydedildi={() => setDuzenle(false)} silindi={() => nav('/kooperatif/rotalar')} />}
      {ekle && <DurakEkle r={r} rotalar={rotalar} kapat={() => setEkle(false)} />}
    </>
  );
}

function RotaFormu({ r, kapat, kaydedildi, silindi }: { r?: Rota; kapat: () => void; kaydedildi: (id: string) => void; silindi?: () => void }) {
  const { koop, demo, calisanlar, toplama, toplamaEki } = useKoop();
  const ikiSagim = toplamaEki && toplama === 'sabah_aksam';
  const { toast } = useApp();
  const toplayicilar = (calisanlar ?? []).filter((c) => c.rol === 'personel' && (c.aktif || c.id === r?.calisanId));
  const [ad, setAd] = useState(r?.ad ?? '');
  const [cal, setCal] = useState(r?.calisanId ?? (toplayicilar.length === 1 ? toplayicilar[0].id : ''));
  const [vakit, setVakit] = useState<RotaVakit>(r?.vakit ?? (ikiSagim ? 'gun' : 'sabah'));
  const [siklik, setSiklik] = useState<RotaSiklik>(r?.siklik ?? 'her_gun');
  const [gunler, setGunler] = useState<number[]>(r?.gunler ?? [1, 2, 3, 4, 5, 6, 7]);
  const [bas, setBas] = useState(() => (r ? new Date(r.baslangic + 'T00:00:00') : today()));
  const [aktif, setAktif] = useState(r?.aktif ?? true);
  const [h, setH] = useState('');
  const [bekle, setBekle] = useState(false);
  const [silSor, setSilSor] = useState(false);
  const gun = (g: number) => setGunler((x) => (x.includes(g) ? x.filter((y) => y !== g) : [...x, g].sort((a, b) => a - b)));
  const kaydet = async () => {
    if (!ad.trim()) return setH('Rotaya bir ad verin.');
    if (siklik === 'gunler' && !gunler.length) return setH('En az bir gün seçin.');
    setBekle(true); setH('');
    const g: RotaGirdi = { id: r?.id, ad: ad.trim(), calisanId: cal || undefined, vakit, siklik, gunler, baslangic: isoD(bas), aktif };
    const s = await rotaKaydet(koop.id, g, demo);
    setBekle(false);
    if (s.hata || !s.id) return setH(s.hata ?? 'Kaydedilemedi.');
    toast(r ? 'Rota kaydedildi' : 'Rota eklendi');
    kaydedildi(s.id);
  };
  const sil = async () => {
    if (!r) return;
    setBekle(true);
    const e = await rotaSil(koop.id, r.id, demo);
    setBekle(false);
    if (e) return setH(e);
    toast('Rota silindi');
    silindi?.();
  };
  return (
    <BottomSheet open title={r ? 'Rotayı düzenle' : 'Yeni rota'} onClose={kapat}>
      <div className="form">
        <MetinAlani etiket="Rota adı" deger={ad} onChange={setAd} yerTutucu="Ör. Yeşilova sabah" otomatikOdak={!r} />
        <div className="field"><label htmlFor="r_top">Süt toplayıcı</label>
          <select id="r_top" className="inp" value={cal} onChange={(e) => setCal(e.target.value)}>
            <option value="">Seçilmedi</option>
            {toplayicilar.map((c) => <option key={c.id} value={c.id}>{calisanAdi(c)}{c.aktif ? '' : ' (pasif)'}</option>)}
          </select></div>
        {r && cal !== (r.calisanId ?? '') && r.duraklar.length > 0 && <Note ton="warn" icon={CircleAlert}>Rotadaki {r.duraklar.length} üyenin sütünü bundan sonra {cal ? calisanAdi(toplayicilar.find((c) => c.id === cal)!) : 'kimse'} toplar.</Note>}
        <div className="field"><span className="lbl">Vakit</span><Segmented label="Vakit" value={vakit} onChange={setVakit} options={((ikiSagim ? ['gun', 'sabah', 'aksam'] : ['sabah', 'aksam', 'gun']) as RotaVakit[]).map((v) => ({ v, l: vakitAdi(v, ikiSagim) }))} /></div>
        {ikiSagim && vakit !== 'gun' && <p className="muted" style={{ margin: 0, fontSize: 14 }}>Kooperatifiniz sabah ve akşam topluyor. Bir üye tek rotada olabildiği için aynı üyelere iki sağımda da gidiliyorsa "Sabah ve akşam"ı seçin.</p>}
        <div className="field"><label htmlFor="r_sik">Ne sıklıkla</label>
          <select id="r_sik" className="inp" value={siklik} onChange={(e) => setSiklik(e.target.value as RotaSiklik)}>
            {(Object.keys(SIKLIK_AD) as RotaSiklik[]).map((k) => <option key={k} value={k}>{SIKLIK_AD[k]}</option>)}
          </select></div>
        {siklik === 'gunler' && <div className="chips sar" role="group" aria-label="Toplama günleri">
          {GUN_KISA.map((g, i) => <button key={g} type="button" className="chip" aria-pressed={gunler.includes(i + 1)} aria-label={GUN_AD[i]} onClick={() => gun(i + 1)}>{g}</button>)}</div>}
        {siklik === 'iki_gunde' && <TarihAlani etiket="İlk toplama günü" deger={bas} onChange={setBas} max={addDays(today(), 30)} ipucu="Bu günden başlayarak 2 günde bir toplanır." />}
        {siklik === 'serbest' && <p className="muted" style={{ margin: 0 }}>Belli bir günü yoktur; toplayıcı çıktığında "Toplamaya başla" der, rota sırasıyla devam eder.</p>}
        {r && <Anahtar etiket="Rota kullanımda" acik={aktif} onChange={setAktif} alt="Kapatılırsa toplayıcının günlük listesinde görünmez; durakları silinmez." />}
        {h && <Note ton="danger" icon={CircleAlert}>{h}</Note>}
        <button className="btn primary block" disabled={bekle} onClick={() => void kaydet()}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : r ? 'Kaydet' : 'Rotayı ekle'}</button>
        {r && !silSor && <button className="btn block" onClick={() => setSilSor(true)}><Trash2 aria-hidden />Rotayı sil</button>}
        {r && silSor && <Note ton="warn" icon={CircleAlert}>
          Rota silinsin mi? Üyelerin toplayıcısı değişmez, yalnız rotasız kalırlar.
          <span className="konum-oneri-dug" style={{ marginTop: 8 }}><button className="btn sm" onClick={() => setSilSor(false)}>Vazgeç</button><button className="btn sm danger" disabled={bekle} onClick={() => void sil()}><Trash2 aria-hidden />Evet, sil</button></span>
        </Note>}
      </div>
    </BottomSheet>
  );
}

function DurakEkle({ r, rotalar, kapat }: { r: Rota; rotalar: Rota[]; kapat: () => void }) {
  const { koop, demo, tumUyeler, calisanlar } = useKoop();
  const { toast } = useApp();
  const [secili, setSecili] = useState<string[]>([]);
  const [ara, setAra] = useState('');
  const [bekle, setBekle] = useState(false);
  const [h, setH] = useState('');
  const rotasi = useMemo(() => { const m = new Map<string, Rota>(); for (const x of rotalar) for (const u of x.duraklar) m.set(u, x); return m; }, [rotalar]);
  const aday = tumUyeler.filter((u) => u.aktif && !r.duraklar.includes(u.id))
    .sort((a, b) => Number(rotasi.has(a.id)) - Number(rotasi.has(b.id)) || (a.koy ?? '').localeCompare(b.koy ?? '', 'tr') || a.no.localeCompare(b.no, 'tr', { numeric: true }));
  const L = aday.filter((u) => aramaEslesir(ara, u.ad, u.no, u.koy));
  const koyler = useMemo(() => [...new Set(aday.filter((u) => !rotasi.has(u.id)).map((u) => u.koy || 'Köy yazılmamış'))].sort((a, b) => a.localeCompare(b, 'tr')), [aday, rotasi]);
  const degis = (id: string) => setSecili((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const tasinan = secili.filter((id) => rotasi.has(id)).length;
  const baskaTop = secili.filter((id) => { const u = tumUyeler.find((x) => x.id === id); return u?.toplayiciId && r.calisanId && u.toplayiciId !== r.calisanId; }).length;
  const kaydet = async () => {
    setBekle(true); setH('');
    const e = await rotaDuraklar(koop.id, r.id, [...r.duraklar, ...secili], demo);
    setBekle(false);
    if (e) return setH(e);
    toast(`${secili.length} durak eklendi`);
    kapat();
  };
  return (
    <BottomSheet open title={`${r.ad} – durak ekle`} onClose={kapat}>
      <div className="form">
        <p className="muted" style={{ margin: 0 }}>Seçtiğiniz sırayla rotanın sonuna eklenir; sırayı sonra oklarla değiştirebilirsiniz. Önce rotasız üyeler listelenir.</p>
        {koyler.length > 0 && <div className="koop-koy-cips" role="group" aria-label="Köyün rotasız üyelerini seç">{koyler.map((k) => {
          const K = aday.filter((u) => !rotasi.has(u.id) && (u.koy || 'Köy yazılmamış') === k).map((u) => u.id);
          const hepsi = K.every((id) => secili.includes(id));
          return <button key={k} type="button" aria-pressed={hepsi} onClick={() => setSecili((s) => (hepsi ? s.filter((x) => !K.includes(x)) : [...s, ...K.filter((x) => !s.includes(x))]))}>{k} <small>{K.length}</small></button>;
        })}</div>}
        <div className="koop-ara koop-ara-tam"><Search aria-hidden /><input className="inp" aria-label="Üye ara" value={ara} onChange={(e) => setAra(e.target.value)} placeholder="Ad, üye no veya köy" /></div>
        <ul className="koop-atama">{L.map((u) => {
          const x = rotasi.get(u.id), tc = calisanlar?.find((c) => c.id === u.toplayiciId);
          const n = secili.indexOf(u.id);
          return (
            <li key={u.id}><label>
              <input type="checkbox" checked={n >= 0} onChange={() => degis(u.id)} />
              <span className="koop-no">{n >= 0 ? `+${n + 1}` : u.no}</span>
              <span className="ad"><b>{u.ad}</b><small>{[u.koy, x ? `"${x.ad}" rotasında` : 'rotasız', tc ? `${calisanAdi(tc)} topluyor` : ''].filter(Boolean).join(' • ')}</small></span>
            </label></li>
          );
        })}</ul>
        {tasinan > 0 && <Note ton="warn" icon={CircleAlert}>Seçtiğiniz {tasinan} üye başka bir rotada; eklenince o rotadan çıkar (bir üye yalnız bir rotada olur).</Note>}
        {baskaTop > 0 && <Note ton="warn" icon={CircleAlert}>{baskaTop} üyenin sütünü şu an başka toplayıcı topluyor; eklenince bu rotanın toplayıcısına geçer.</Note>}
        {h && <Note ton="danger" icon={CircleAlert}>{h}</Note>}
        <button className="btn primary block" disabled={bekle || !secili.length} onClick={() => void kaydet()}><Plus aria-hidden />{bekle ? 'Kaydediliyor…' : `Ekle (${secili.length})`}</button>
      </div>
    </BottomSheet>
  );
}

/** Sürüm 4.28: rota kartında planlı km – karayolundan; alınamazsa düz mesafe */
/** Sürüm 4.41: rotaların bugünkü durumuyla harita verisi (Rotalar sayfası ve yöneticinin Özet'i aynısını kullanır).
 * Her rota kendi renginde: toplayıcının ilk rotası toplayıcının rengini alır, aynı toplayıcının öteki rotaları boştaki renkleri. */
export function haritaRotalariKur(L: Rota[], tum: Rota[], bugunler: Map<string, ReturnType<typeof rotaBugunu>>, renk: (id?: string) => string,
  yerler: Map<string, UyeYeri>, uyeAd: Map<string, { ad: string }>, t: string): HaritaRota[] {
  const rotaRengi = new Map<string, string>();
  const kullanilan = new Set<string>();
  for (const r of tum) { const k = renk(r.calisanId); if (r.calisanId && !kullanilan.has(k)) { rotaRengi.set(r.id, k); kullanilan.add(k); } }
  for (const r of tum) if (!rotaRengi.has(r.id)) { const k = KONUM_RENK.find((x) => !kullanilan.has(x)) ?? renk(r.calisanId); rotaRengi.set(r.id, k); kullanilan.add(k); }
  return L.filter((r) => r.aktif && bugunler.has(r.id)).map((r) => {
    const b = bugunler.get(r.id)!;
    const d = rotaDurumu(r, b.sefer, b.il, t);
    return {
      id: r.id, ad: r.ad, renk: rotaRengi.get(r.id)!,
      durum: `${DURUM_AD[d] ?? 'Bugün plan dışı'} • ${b.il.ugranan}/${b.il.toplam} durak`,
      duraklar: r.duraklar.flatMap((id, i) => {
        const y = yerler.get(id);
        return y ? [{ id, sira: i + 1, ad: uyeAd.get(id)?.ad ?? 'Üye', lat: y.lat, lng: y.lng, alindi: (b.harita.get(id) ?? 0) > 0, siradaki: id === b.il.siradaki && b.il.ugranan > 0, kg: b.harita.get(id) }] : [];
      }),
    };
  }).filter((r) => r.duraklar.length > 0);
}

/** Bir rotanın karayolu uzunluğu (OSRM); alınamazsa düz mesafe */
function RotaYolKm({ r }: { r: HaritaRota }) {
  const y = useYol(r.duraklar);
  const duz = planliKm(r.duraklar).km;
  if (r.duraklar.length < 2) return <>tek durak</>;
  return <>{y ? `~${nf(y.km, 1)} km • ~${sureMetni(y.dk)}` : `~${nf(duz, 1)} km${y === undefined ? '' : ' (düz)'}`}</>;
}

/** Bütün rotaların tek haritası: renkli rotalar, numaralı duraklar, bugün sütü alınan duraklar yeşil */
export function RotalarHaritaKarti({ haritaRotalar, haritasiz, baslik = 'Harita', kmListe = false }: { haritaRotalar: HaritaRota[]; haritasiz: number; baslik?: string; kmListe?: boolean }) {
  const nav = useNavigate();
  const [haritaSec, setHaritaSec] = useState('');
  const secRota = haritaRotalar.find((x) => x.id === haritaSec);
  return (
    <Card title={baslik} icon={MapPin} className="koop-konum rotalar-harita-kart" right={kmListe ? <button className="linkbtn" onClick={() => nav('/kooperatif/rotalar')}>Rotalar →</button> : undefined}>
      <Suspense fallback={<div className="konum-harita rotalar-harita yukleniyor" aria-busy="true" />}>
        <RotalarHaritasi rotalar={haritaRotalar} secili={haritaSec} sec={(id) => setHaritaSec((x) => (x === id ? '' : id))} />
      </Suspense>
      {!kmListe && <div className="chips sar rotalar-harita-cips" role="group" aria-label="Haritada öne çıkarılacak rota">
        {haritaRotalar.map((x) => <button key={x.id} className="chip" aria-pressed={haritaSec === x.id} onClick={() => setHaritaSec((s) => (s === x.id ? '' : x.id))}>
          <span className="konum-nokta" style={{ background: x.renk }} aria-hidden />{x.ad} <small className="num">{x.durum.split(' • ')[1]}</small></button>)}
      </div>}
      {kmListe && <ul className="rotalar-km-liste" aria-label="Rotaların yol uzunluğu">{haritaRotalar.map((x) => (
        <li key={x.id}><button type="button" aria-pressed={haritaSec === x.id} onClick={() => setHaritaSec((s) => (s === x.id ? '' : x.id))}><span className="konum-nokta" style={{ background: x.renk }} aria-hidden />
          <span className="ad"><b>{x.ad}</b><small className="muted"><span>{x.durum.split(' • ')[0]}</span> • {x.durum.split(' • ')[1]}</small></span><span className="num"><RotaYolKm r={x} /></span></button></li>))}</ul>}
      {secRota ? <p className="rotalar-harita-secili"><span><b>{secRota.ad}</b> • {secRota.durum}</span><button className="linkbtn" onClick={() => nav('/kooperatif/rotalar/' + secRota.id)}>Rotayı aç →</button></p>
        : <>{haritasiz ? <small className="muted">{haritasiz} üyenin toplama noktası yok, haritada görünmez.</small> : null}
          <Aciklama baslik="Harita nasıl okunur?">Yeşil daire: bugün sütü alındı. Bir rotaya dokunun, öne çıksın.{kmListe ? ' Yol uzunluğu OpenStreetMap yol verisinden (OSRM) hesaplanır.' : ''}</Aciklama></>}
    </Card>
  );
}

/** Sürüm 4.41: yöneticinin Özet'inde "Bugünkü toplama" haritası (rotalar ve km) */
export function OzetRotaHaritasi() {
  const { koop, demo, calisanlar, tumUyeler, sut, sagim, toplama, toplamaEki, sutYok } = useKoop();
  const { veri, yerler } = useRotalar(koop.id, demo, true);
  const renk = useToplayiciRengi(calisanlar);
  const t = isoD(today());
  const uyeAd = useMemo(() => new Map(tumUyeler.map((u) => [u.id, u])), [tumUyeler]);
  if (!veri) return null;
  const L = veri.rotalar.filter((r) => r.aktif);
  const bugunler = new Map(L.map((r) => [r.id, rotaBugunu(r, { toplama, toplamaEki, sagim, sut, sutYok }, t, veri.seferler.find((s) => s.rotaId === r.id && s.tarih === t))]));
  const H = haritaRotalariKur(L, veri.rotalar, bugunler, renk, yerler, uyeAd, t);
  if (!H.length) return null;
  const haritasiz = L.reduce((a, r) => a + r.duraklar.filter((u) => !yerler.has(u)).length, 0);
  return <RotalarHaritaKarti haritaRotalar={H} haritasiz={haritasiz} baslik="Bugünkü toplama – rotalar ve yol" kmListe />;
}

function PlanKm({ noktalar, duz }: { noktalar: (UyeYeri | undefined)[]; duz: number }) {
  const y = useYol(noktalar);
  return <>{y ? ` • ~${nf(y.km, 1)} km yol (~${sureMetni(y.dk)})` : ` • ~${nf(duz, 1)} km planlı`}</>;
}
