/**
 * Çiftçinin kooperatif bağlantısı (Sürüm 3.77): Ayarlar > Kooperatifim kartı ve Süt sayfasındaki
 * "Kooperatifin kaydettiği süt" kartı. Kooperatifin girdiği süt kendiliğinden karneye yazılmaz;
 * çiftçi "karneye aktar" diyerek eksik günleri süt teslimatı olarak ekler (aynı gün iki kez yazılmaz).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Building2, Check, ChevronRight, CircleAlert, History, KeyRound, Link2, Lock, MessageSquareWarning, Unlink, Download, Pill, Wheat } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import { ayriSutBildir, ayriSutGunleri, ciftciYemleri, koopAyril, koopBaglan, koopBagliSut, koopCiftciHata, koopGecmisCiftci, koopGelenKalite, koopGelenSagim, koopGelenSut, koopItirazEt, koopItirazlarim, koopTankPaylas, koopYemGecmisi, useKoopUyelik } from '../data/koopCiftci';
import { KOOP_DEMO_OLAY } from '../data/koopDemo';
import { sagimHaritasi, type KoopSagim } from '../data/koopSagim';
import { kaliteOzet, kaliteSorun, reddedildi, sinirYaz, VARDIYA_KISA, type ToplamaKalite } from '../domain/toplamaKalite';
import { useFiyatKilidi } from '../data/fiyatKilidi';
import { GecmisDugmesi, GecmisListesi, SecimListesi } from './KoopGecmis';
import { duzeltilenler, gecmisAnahtar, gorulmemisDuzeltmeler, gunAnahtar, ITIRAZ_DURUM, ITIRAZ_SEBEP, karneyeEksikler, type ItirazSebep, type KoopGecmis, type KoopGelen, type KoopItiraz, type KoopYem, YEM_BIRIM_AD, yemDegisim, yemGrafikNoktalari, type YemFiyatNokta } from '../domain/kooperatif';
import { fiyatTarihte } from '../domain/fiyat';
import { beklemeAktif } from '../domain/hayvan';
import { useCanli } from '../data/canli';
import { fmtD, fmtDs, isoD, nf, sutYaz, tl, today } from '../lib/format';
import { Badge, Card, Note, Segmented } from './ui';
import { XYChart } from './charts/XYChart';
import { BottomSheet } from './BottomSheet';
import { Anahtar, MetinAlani } from './form';
import { hayvanAdi } from '../domain/kupeOku';

export function KooperatifimKart() {
  const { veri } = useVeri();
  const { kilitli } = useFiyatKilidi();
  const { toast } = useApp();
  const demo = veri.kaynak !== 'supabase';
  const d = useKoopUyelik(veri.isletme.id, demo);
  const sahip = veri.isletme.rol === 'sahip';
  const [kod, setKod] = useState('');
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const [ayril, setAyril] = useState<string | null>(null);
  const baglan = async () => {
    setBekle(true); const r = await koopBaglan(kod, demo); setBekle(false);
    if (r.hata) return setHata(r.hata);
    setKod(''); toast(r.bagliSut ? `Kooperatife bağlandınız: ${r.kooperatif ?? ''}. Kooperatifin girdiği süt karnenize kendiliğinden yazılacak.` : `Kooperatife bağlandınız: ${r.kooperatif ?? ''}. Kooperatifin girdiği süt Süt sayfasında görünür.`);
  };
  return (
    <Card title="Kooperatifim" icon={Building2}>
      {d.durum === 'bekle' ? <p className="muted" style={{ margin: 0 }}>Yükleniyor…</p>
        : d.durum === 'ek-yok' ? <p className="muted" style={{ margin: 0 }}>Kooperatifinize davet koduyla bağlanma yakında açılacak. Bağlanınca kooperatifin sizin için girdiği süt burada görünecek.</p>
        : d.durum === 'hata' ? <Note ton="warn" icon={CircleAlert}>{d.mesaj}</Note>
        : d.uyelikler.length ? <div className="form">
          {d.uyelikler.map((u) => (
            <div key={u.uyeId} className="koop-uyelik">
              <Link2 aria-hidden /><span><b>{u.kooperatif}</b><small className="muted">{[u.ilce, u.il].filter(Boolean).join(' / ')} • Üye no {u.uyeNo}</small></span>
              <Badge ton="ok">Bağlı</Badge>
              {sahip && <button className="btn sm ghost" onClick={() => setAyril(u.uyeId)}><Unlink aria-hidden />Kaldır</button>}
            </div>))}
          {d.uyelikler[0].bagliSut !== undefined && (sahip
            ? <Anahtar etiket="Kooperatifin girdiği süt karneme kendiliğinden yazılsın" alt="Süt teslimatı girmenize gerek kalmaz; kooperatif bir kaydı düzeltirse karneniz de kendiliğinden düzelir. Açınca son 60 gün de yazılır."
                acik={!!d.uyelikler[0].bagliSut} onChange={async (v) => { setBekle(true); const e = await koopBagliSut(d.uyelikler[0].uyeId, v, demo); setBekle(false); toast(e ?? (v ? 'Kooperatif sütü karnenize kendiliğinden yazılacak' : 'Kooperatif sütü artık karnenize kendiliğinden yazılmayacak')); }} />
            : <small className="muted">{d.uyelikler[0].bagliSut ? 'Kooperatifin girdiği süt karnenize kendiliğinden yazılıyor.' : 'Kooperatifin girdiği süt karnenize kendiliğinden yazılmıyor (çiftlik sahibi açabilir).'}</small>)}
          {d.uyelikler[0].tankPaylas !== undefined && (sahip
            ? <Anahtar etiket="Tank doluluğumu kooperatif görsün" alt="Kooperatif yalnız süt tankınızdaki tahmini litreyi, tank kapasitesini ve son kayıt zamanını görür; toplamaya ne zaman geleceğini buna göre planlar. İstediğiniz an kapatabilirsiniz."
                acik={!!d.uyelikler[0].tankPaylas} onChange={async (v) => {
                  setBekle(true); const e = await koopTankPaylas(d.uyelikler[0].uyeId, v, demo, { litre: Math.max(0, veri.tank.litre), kapasite: veri.tank.kapasite }); setBekle(false);
                  toast(e ?? (v ? 'Kooperatif artık tank doluluğunuzu görüyor' : 'Tank doluluğunuz artık kooperatifle paylaşılmıyor'));
                }} />
            : <small className="muted">{d.uyelikler[0].tankPaylas ? 'Tank doluluğunuz kooperatifle paylaşılıyor.' : 'Tank doluluğunuz kooperatifle paylaşılmıyor (çiftlik sahibi açabilir).'}</small>)}
          {kilitli.size > 0 && <small className="muted koop-fiyat-not"><Lock aria-hidden />Süt ve yem fiyatlarınızı kooperatifiniz belirler; <Link to="/fiyat">fiyat listenizde</Link> kendiliğinden güncellenir ve değiştirilemez. Kooperatifin satmadığı yemlerin fiyatını yine siz girersiniz.</small>}
          <small className="muted">{d.uyelikler[0].bagliSut ? 'Kooperatifin sizin için girdiği süt Süt sayfasında görünür ve karnenize yazılır.' : 'Kooperatifin sizin için girdiği günlük süt Süt sayfasında görünür; "karneye aktar" ile teslimatlarınıza eklersiniz.'} Kooperatif sizin hayvan, süt veya para kayıtlarınızı göremez{d.uyelikler[0].tankPaylas ? ' (tank doluluğu dışında)' : ''}.</small>
        </div>
        : <div className="form">
          <p className="muted" style={{ margin: 0 }}>Kooperatifiniz Agrovia kullanıyorsa size bir <b>davet kodu</b> verir (ör. K7M-4PX). Kodu yazınca kooperatifin sizin için girdiği süt kendi uygulamanızda görünür.</p>
          {sahip ? <>
            <MetinAlani etiket="Davet kodu" deger={kod} onChange={(v) => { setKod(v.toUpperCase()); setHata(''); }} hata={hata} yerTutucu="K7M-4PX" />
            <button className="btn primary block" disabled={bekle || kod.replace(/[^A-Za-z0-9]/g, '').length < 6} onClick={baglan}><KeyRound aria-hidden />{bekle ? 'Bağlanıyor…' : 'Kooperatife bağlan'}</button>
          </> : <small className="muted">Kooperatife bağlanmayı çiftlik sahibi yapar.</small>}
        </div>}
      <BottomSheet open={!!ayril} title="Kooperatif bağlantısı kaldırılsın mı?" onClose={() => setAyril(null)}>
        <div className="form">
          <p style={{ margin: 0 }}>Kooperatifin girdiği süt artık uygulamanızda görünmez. Karneye daha önce aktardığınız teslimatlar silinmez. İsterseniz aynı kodla yeniden bağlanabilirsiniz.</p>
          <button className="btn block danger" onClick={async () => { const e = await koopAyril(ayril!, demo); setAyril(null); toast(e ?? 'Kooperatif bağlantısı kaldırıldı'); }}><Unlink aria-hidden />Evet, kaldır</button>
          <button className="btn block" onClick={() => setAyril(null)}>Vazgeç</button>
        </div>
      </BottomSheet>
    </Card>
  );
}

// Çiftçinin gördüğü düzeltmeler (bu cihazda; anahtar: uyeId|tarih|zaman)
const gorulenAnahtar = (farmId: string) => 'agrovia_koop_gorulen_' + farmId;
const gorulenOku = (farmId: string): Set<string> => { try { return new Set(JSON.parse(localStorage.getItem(gorulenAnahtar(farmId)) ?? '[]')); } catch { return new Set(); } };
const gorulenYaz = (farmId: string, s: Set<string>) => { try { localStorage.setItem(gorulenAnahtar(farmId), JSON.stringify([...s].slice(-500))); } catch { /* yok say */ } };

/** Deneme modunda kendiliğinden karneye yazılan günler (aynı gün iki kez yazılmasın) */
const demoOtoYazilan = new Set<string>();

interface GunSatiri { anahtar: string; uyeId?: string; tarih: string; kg?: number; silinen?: number; gecmis: KoopGecmis[]; itiraz: KoopItiraz[] }

/** Süt sayfası: kooperatifin bu çiftlik için girdiği son kayıtlar, düzeltme geçmişi, itiraz ve karneye aktarma */
export function KoopGelenSutKart() {
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const demo = veri.kaynak !== 'supabase';
  const farmId = veri.isletme.id;
  const d = useKoopUyelik(farmId, demo);
  const bagli = d.durum === 'tamam' && d.uyelikler.length > 0;
  const [gelen, setGelen] = useState<KoopGelen[] | null>(null);
  const [sagim, setSagim] = useState<KoopSagim[]>([]);
  const [kalite, setKalite] = useState<{ kayit: ToplamaKalite[]; sinir: number }>({ kayit: [], sinir: 8 });
  const [gecmis, setGecmis] = useState<KoopGecmis[] | null>(null);
  const [itiraz, setItiraz] = useState<KoopItiraz[] | null>(null);
  const [hata, setHata] = useState('');
  const [sor, setSor] = useState(false);
  const [bekle, setBekle] = useState(false);
  const [gun, setGun] = useState<string | null>(null);
  const [gorulen, setGorulen] = useState<Set<string>>(() => gorulenOku(farmId));
  const [yenile, setYenile] = useState(0);
  const bagliSut = d.durum === 'tamam' && !!d.uyelikler[0]?.bagliSut;
  const otoAktar = useRef(false);
  useEffect(() => {
    if (!bagli) { setGelen(null); return; }
    let iptal = false;
    koopGelenSut(farmId, demo).then((g) => { if (!iptal) { setGelen(g); setHata(''); } }, (e) => { if (!iptal) setHata(koopCiftciHata(e)); });
    koopGelenSagim(farmId, demo).then((g) => { if (!iptal) setSagim(g); }, () => { if (!iptal) setSagim([]); });
    koopGelenKalite(farmId, demo).then((g) => { if (!iptal) setKalite(g); }, () => { if (!iptal) setKalite({ kayit: [], sinir: 8 }); });
    koopGecmisCiftci(farmId, demo).then((g) => { if (!iptal) setGecmis(g); }, () => { if (!iptal) setGecmis(null); });
    koopItirazlarim(farmId, demo).then((g) => { if (!iptal) setItiraz(g); }, () => { if (!iptal) setItiraz(null); });
    return () => { iptal = true; };
    // teslimatlar değişince (canlı yenileme: kooperatif süt girdi) kooperatif kayıtları da yeniden okunur
  }, [bagli, farmId, demo, yenile, veri.teslimatlar]);
  useEffect(() => { if (!demo) return; const f = () => setYenile((x) => x + 1); window.addEventListener(KOOP_DEMO_OLAY, f); return () => window.removeEventListener(KOOP_DEMO_OLAY, f); }, [demo]);
  const teslimT = useMemo(() => veri.teslimatlar.map((t) => isoD(t.d)), [veri.teslimatlar]);
  const teslimKg = useMemo(() => { const m = new Map<string, number>(); for (const t of veri.teslimatlar) { const k = isoD(t.d); m.set(k, (m.get(k) ?? 0) + t.teslimKg); } return m; }, [veri.teslimatlar]);
  const eksik = useMemo(() => karneyeEksikler(gelen ?? [], teslimT), [gelen, teslimT]);
  const duz = useMemo(() => duzeltilenler(gecmis ?? []), [gecmis]);
  const yeniler = useMemo(() => gorulmemisDuzeltmeler(gecmis ?? [], gorulen), [gecmis, gorulen]);
  // Sürüm 4.02 (simülasyon): sabah ve akşam ayrı toplanan günlerde günün kilosunun altında iki sağım görünür
  const sh = useMemo(() => sagimHaritasi(sagim), [sagim]);
  // Sürüm 4.58: toplamada kalite (kooperatif açtıysa) – gün başına kayıtlar
  const kaliteGun = useMemo(() => { const m = new Map<string, ToplamaKalite[]>(); for (const k of kalite.kayit) m.set(k.tarih, [...(m.get(k.tarih) ?? []), k]); return m; }, [kalite]);
  const satirlar = useMemo((): GunSatiri[] => {
    const m = new Map<string, GunSatiri>();
    for (const g of gelen ?? []) { const k = gunAnahtar(g.uyeId ?? '', g.tarih); m.set(k, { anahtar: k, uyeId: g.uyeId, tarih: g.tarih, kg: g.kg, gecmis: [], itiraz: [] }); }
    for (const [k, l] of duz) {
      const x = m.get(k) ?? { anahtar: k, uyeId: l[0].uyeId, tarih: l[0].tarih, gecmis: [], itiraz: [] };
      x.gecmis = l; if (x.kg == null) x.silinen = [...l].reverse().find((g) => g.islem === 'sil')?.eskiKg;
      m.set(k, x);
    }
    for (const i of itiraz ?? []) { const x = m.get(gunAnahtar(i.uyeId, i.tarih)); if (x) x.itiraz.push(i); }
    return [...m.values()].sort((a, b) => b.tarih.localeCompare(a.tarih));
  }, [gelen, duz, itiraz]);
  const fiyatli = eksik.map((g) => ({ ...g, bf: g.fiyat ?? fiyatTarihte(veri.fiyatlar.sut, new Date(g.tarih)) ?? null }));
  const aktarilir = fiyatli.filter((g) => g.bf != null && g.bf > 0);
  // Demo: bağlı süt modunda eksik günler kendiliğinden karneye yazılır (gerçekte veritabanı yapar)
  useEffect(() => {
    if (!demo || !bagliSut || !aktarilir.length || otoAktar.current) return;
    otoAktar.current = true;
    void (async () => {
      for (const g of aktarilir) {
        if (demoOtoYazilan.has(g.tarih)) continue;
        demoOtoYazilan.add(g.tarih);
        await y.teslimEt({ tarih: new Date(g.tarih), teslimKg: g.kg, kabulKg: g.kg, bf: g.bf!, koop: true });
      }
      otoAktar.current = false;
    })();
  }, [demo, bagliSut, aktarilir, y, d]);
  if (!bagli) return null;
  const yeniVar = (x: GunSatiri) => x.gecmis.some((g) => g.islem !== 'ekle' && !gorulen.has(gecmisAnahtar(g)));
  // son 7 gün + görülmemiş düzeltmesi veya açık itirazı olan günler
  const son = satirlar.filter((x, i) => i < 7 || yeniVar(x) || x.itiraz.some((t) => t.durum === 'acik'));
  const yonetici = veri.isletme.rol !== 'personel';
  const secili = satirlar.find((x) => x.anahtar === gun) ?? null;
  const ac = (x: GunSatiri) => {
    setGun(x.anahtar);
    if (yeniVar(x)) { const s2 = new Set(gorulen); x.gecmis.forEach((g) => s2.add(gecmisAnahtar(g))); setGorulen(s2); gorulenYaz(farmId, s2); }
  };
  const aktar = async () => {
    setBekle(true);
    let n = 0;
    for (const g of aktarilir) {
      const e = await y.teslimEt({ tarih: new Date(g.tarih), teslimKg: g.kg, kabulKg: g.kg, bf: g.bf! });
      if (e) { setBekle(false); setSor(false); return toast(`${n} gün aktarıldı; sonra hata: ${e}`); }
      n++;
    }
    setBekle(false); setSor(false);
    toast(`${n} günlük kooperatif sütü karneye aktarıldı`);
  };
  const karne = (x: GunSatiri) => {
    if (!teslimT.includes(x.tarih)) return <span className="muted">Yok</span>;
    const t = teslimKg.get(x.tarih) ?? 0, k = x.kg ?? 0;
    if (Math.abs(t - k) > 0.05) return <span className="koop-fark" title={`Karnenizdeki teslimat (${nf(t, 1)} L) kooperatifin kaydından farklı`}>Farklı: {nf(t, Number.isInteger(t) ? 0 : 1)} L</span>;
    return <span className="ok"><Check aria-hidden /> Var</span>;
  };
  return (
    <Card title="Kooperatifin kaydettiği süt" icon={Building2}>
      {hata ? <Note ton="warn" icon={CircleAlert}>{hata}</Note> : gelen == null ? <p className="muted" style={{ margin: 0 }}>Yükleniyor…</p> : !satirlar.length
        ? <p className="muted" style={{ margin: 0 }}>{d.durum === 'tamam' ? d.uyelikler[0].kooperatif : 'Kooperatif'} henüz sizin için süt kaydı girmedi.</p> : <>
        {yeniler.length > 0 && <Note ton="warn" icon={History}><b>Kooperatif {new Set(yeniler.map((g) => g.tarih)).size} kaydınızı düzeltti.</b> Satırdaki <History aria-hidden style={{ width: 14, height: 14, verticalAlign: -2 }} /> simgesine dokunup ne değiştiğini görebilirsiniz.</Note>}
        <table className="sut-gecmis num koop-gelen"><thead><tr><th>Tarih</th><th>Süt (L)</th><th>Karnede</th><th><span className="sr-only">Ayrıntı</span></th></tr></thead>
          <tbody>{son.map((x) => <tr key={x.anahtar} className={x.kg == null ? 'silindi' : ''}>
            <td>{fmtDs(new Date(x.tarih))}</td>
            <td>{x.kg != null ? <>{nf(x.kg, 1)}{(() => { const v = sh.get(x.uyeId + '|' + x.tarih); return v ? <small className="koop-sagim muted">Sabah {v.sabah != null ? nf(v.sabah, 1) : '–'} • Akşam {v.aksam != null ? nf(v.aksam, 1) : '–'}</small> : null; })()}</> : <><s>{x.silinen != null ? nf(x.silinen, 1) : '–'}</s> <small className="muted">silindi</small></>}<KaliteNotu L={kaliteGun.get(x.tarih)} sinir={kalite.sinir} /></td>
            <td>{karne(x)}</td>
            <td className="koop-gelen-btn">{x.gecmis.length ? <GecmisDugmesi etiket={`${fmtD(new Date(x.tarih))} kaydının geçmişi`} yeni={yeniVar(x)} onClick={() => ac(x)} />
              : <button type="button" className="koop-gecmis-btn" aria-label={`${fmtD(new Date(x.tarih))} kaydının ayrıntısı`} onClick={() => ac(x)}><ChevronRight aria-hidden /></button>}
              {x.itiraz.some((t) => t.durum === 'acik') && <span className="koop-itiraz-rozet" title="İtirazınız cevap bekliyor"><MessageSquareWarning aria-hidden /></span>}</td></tr>)}</tbody></table>
        {bagliSut && <small className="muted">Kooperatifin girdiği süt karnenize kendiliğinden yazılır; kooperatif bir kaydı düzeltirse karneniz de düzelir.</small>}
        {eksik.length > 0 && yonetici ? <button className="btn earth block" onClick={() => setSor(true)}><Download aria-hidden />Eksik {eksik.length} günü karneye aktar</button>
          : !eksik.length ? <small className="muted">Kooperatifin kaydettiği bütün günler karnenizde var.</small> : null}
        {bagliSut && fiyatli.some((g) => g.bf == null) && <Note ton="warn" icon={CircleAlert}><b>{fiyatli.filter((g) => g.bf == null).length} gün süt fiyatı olmadığı için karnenize yazılamadı.</b> <Link to="/fiyat">Fiyat listesine</Link> süt fiyatı girin ya da kooperatifinizden o ayın fiyatını girmesini isteyin; fiyat girilince kendiliğinden yazılır.</Note>}
        {eksik.length > 0 && bagliSut && !fiyatli.some((g) => g.bf == null) && <small className="muted">Bu günler kapatılmış bir aya düştüğü ya da o gün kendiniz teslimat girdiğiniz için kendiliğinden yazılamadı. Sayfayı yenileyince yeni yazılanlar da görünür.</small>}
      </>}
      <RedListesi L={kalite.kayit} />
      <BottomSheet open={sor} title="Karneye aktar" onClose={() => setSor(false)}>
        <div className="form">
          <div className="ozet num">
            <div><span>Gün</span><b>{aktarilir.length}</b></div>
            <div><span>Toplam süt</span><b>{nf(aktarilir.reduce((t, g) => t + g.kg, 0), 1)} L</b></div>
            <div><span>Kooperatif alacağı</span><b className="pos">+{tl(aktarilir.reduce((t, g) => t + g.kg * g.bf!, 0), 2)}</b></div>
          </div>
          <span className="muted">Her gün, kooperatifin kaydettiği kilo ve o ayın kooperatif fiyatıyla (yoksa fiyat listenizdeki süt fiyatıyla) süt teslimatı olarak eklenir ve tanktan düşülür. Fiyat henüz girilmemişse süt yine tanktan düşülür, tutarı fiyat girilince yazılır. Kendi girdiğiniz teslimatların olduğu günler atlanır.</span>
          {fiyatli.length > aktarilir.length && <Note ton="warn" icon={CircleAlert}>{fiyatli.length - aktarilir.length} günün fiyatı yok ({fiyatli.filter((g) => g.bf == null).map((g) => fmtD(new Date(g.tarih))).join(', ')}). Fiyat listesine süt fiyatı ekleyince aktarılabilir.</Note>}
          <button className="btn earth block" disabled={bekle || !aktarilir.length} onClick={aktar}><Download aria-hidden />{bekle ? 'Aktarılıyor…' : `${aktarilir.length} günü aktar`}</button>
        </div>
      </BottomSheet>
      <BottomSheet open={!!secili} title={secili ? `Kooperatif kaydı – ${fmtD(new Date(secili.tarih))}` : ''} onClose={() => setGun(null)}>
        {secili && <GunDetay x={secili} yonetici={yonetici} itirazAcik={itiraz != null} sagim={sh.get(secili.uyeId + '|' + secili.tarih)} kalite={kaliteGun.get(secili.tarih)} sinir={kalite.sinir}
          gonder={async (sebep, aciklama) => {
            const h = await koopItirazEt(farmId, secili.uyeId ?? '', secili.tarih, sebep, aciklama, demo);
            if (h) return h;
            toast('İtirazınız kooperatife gönderildi'); setYenile((v) => v + 1); return null;
          }} />}
      </BottomSheet>
    </Card>
  );
}

/** Süt sayfası: ilaç beklemesindeki ineklerin sütü için kooperatife "ayrı tutulan süt var" bildirimi */
export function KoopAyriSutKart() {
  const { veri } = useVeri();
  const { toast } = useApp();
  const demo = veri.kaynak !== 'supabase';
  const farmId = veri.isletme.id;
  const d = useKoopUyelik(farmId, demo);
  const bagli = d.durum === 'tamam' && d.uyelikler.length > 0;
  const [gunler, setGunler] = useState<string[] | null>(null);
  const [bekle, setBekle] = useState(false);
  const [yenile, setYenile] = useState(0);
  const bugun = today();
  const bugunK = isoD(bugun);
  const ilacli = veri.hayvanlar.filter((a) => a.yasam === 'Aktif' && beklemeAktif(a, bugun));
  useEffect(() => {
    if (!bagli) return;
    let iptal = false;
    ayriSutGunleri(farmId, demo).then((g) => { if (!iptal) setGunler(g); }, () => { if (!iptal) setGunler(null); });
    return () => { iptal = true; };
  }, [bagli, farmId, demo, yenile]);
  if (!bagli || gunler == null || veri.isletme.rol === 'personel') return null;
  const bildirildi = gunler.includes(bugunK);
  if (!ilacli.length && !bildirildi) return null;
  const gonder = async (v: boolean) => {
    setBekle(true); const e = await ayriSutBildir(farmId, bugunK, v, demo); setBekle(false);
    if (e) return toast(e);
    toast(v ? 'Kooperatife "ayrı tutulan süt var" bilgisi gönderildi' : 'Ayrı tutulan süt bildirimi geri alındı');
    setYenile((x) => x + 1);
  };
  return (
    <Card title="Ayrı tutulan süt" icon={Pill}>
      <div className="form">
        {ilacli.length > 0 && <p style={{ margin: 0 }}>Bugün <b>{ilacli.length} ineğiniz</b> ilaç beklemesinde ({ilacli.slice(0, 4).map((a) => hayvanAdi(a)).join(', ')}{ilacli.length > 4 ? '…' : ''}). Bu ineklerin sütü kooperatife verilmemeli.</p>}
        {bildirildi
          ? <><Note icon={Check}>Kooperatife bugün "ayrı tutulan süt var" bilgisi gönderildi. Toplayıcı o sütü almayacak.</Note>
            <button className="btn ghost block" disabled={bekle} onClick={() => gonder(false)}>Bildirimi geri al</button></>
          : <button className="btn earth block" disabled={bekle} onClick={() => gonder(true)}><Pill aria-hidden />Kooperatife "ayrı tutulan süt var" bilgisi gönder</button>}
      </div>
    </Card>
  );
}

/** Sürüm 4.58: kooperatifin toplamada ölçtüğü kalite (sorunluysa kırmızı) */
function KaliteNotu({ L, sinir }: { L?: ToplamaKalite[]; sinir: number }) {
  if (!L?.length) return null;
  return <>{L.map((k) => { const s = kaliteSorun(k, sinir); return <small key={k.vardiya} className={'koop-kalite' + (s.alkol || s.sicak || s.antibiyotik ? ' sorun' : '')} data-test="ciftci-kalite">{VARDIYA_KISA[k.vardiya] ? VARDIYA_KISA[k.vardiya] + ': ' : ''}{kaliteOzet(k)}</small>; })}</>;
}

/** Sürüm 4.62: antibiyotik testi pozitif çıkıp reddedilen süt (o günün süt kaydı olmayabilir) */
function RedListesi({ L }: { L: ToplamaKalite[] }) {
  const R = L.filter(reddedildi).sort((a, b) => b.tarih.localeCompare(a.tarih));
  if (!R.length) return null;
  return (
    <Note ton="danger" icon={CircleAlert}>
      <b>Reddedilen süt (antibiyotik testi pozitif)</b>
      <ul className="kalite-uyari-liste" data-test="ciftci-red">{R.slice(0, 10).map((k) => <li key={k.tarih + k.vardiya}>{fmtD(new Date(k.tarih + 'T00:00:00'))}{VARDIYA_KISA[k.vardiya] ? ` ${VARDIYA_KISA[k.vardiya]}` : ''}: {k.redLitre != null ? sutYaz(k.redLitre) : 'süt'} reddedildi{k.numune ? ` • numune ${k.numune}` : ''}</li>)}</ul>
      <small>Bu süt kaydedilmedi ve ödenmez. İlaç verilen hayvanın sütünü arınma süresi bitene kadar ayrı tutun; Sağlık bölümündeki "süt beklemesi" uyarısına bakın.</small>
    </Note>
  );
}

function GunDetay({ x, yonetici, itirazAcik, gonder, sagim, kalite, sinir = 8 }: { x: GunSatiri; yonetici: boolean; itirazAcik: boolean; gonder: (s: ItirazSebep, a: string) => Promise<string | null>; sagim?: Partial<Record<'sabah' | 'aksam', number>>; kalite?: ToplamaKalite[]; sinir?: number }) {
  // Sürüm 4.02 (simülasyon): sabah ve akşam ayrı ölçülen günde itiraz hangi sağıma olduğunu söyler
  const [hangi, setHangi] = useState<'' | 'Sabah' | 'Akşam'>('');
  const [form, setForm] = useState(false);
  const [sebep, setSebep] = useState<ItirazSebep | ''>('');
  const [aciklama, setAciklama] = useState('');
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const acik = x.itiraz.find((i) => i.durum === 'acik');
  const son = [...x.itiraz].sort((a, b) => b.olusturma.localeCompare(a.olusturma))[0];
  return (
    <div className="form">
      <div className="ozet num"><div><span>Kooperatifin kaydı</span><b>{x.kg != null ? nf(x.kg, 1) + ' L' : 'Silindi'}</b></div>
        {sagim && <div><span>Sabah • Akşam</span><b>{sagim.sabah != null ? nf(sagim.sabah, 1) : '–'} • {sagim.aksam != null ? nf(sagim.aksam, 1) : '–'}</b></div>}
        {son && <div><span>İtiraz</span><b className="koop-itiraz-durum">{ITIRAZ_DURUM[son.durum]}</b></div>}</div>
      {kalite?.length ? <div className="koop-kalite-detay"><span className="lbl">Toplamada kalite (sıcaklık sınırı {sinirYaz(sinir)} °C)</span><KaliteNotu L={kalite} sinir={sinir} />
        {kalite.some((k) => { const s = kaliteSorun(k, sinir); return s.alkol || s.sicak; }) && <small className="muted">Kırmızı kayıt: alkol testi pozitif ya da süt sınırdan sıcak. Sütün kaydedildi; sağımdan sonra sütü hemen soğutmak ve kapları temiz tutmak bunu önler.</small>}
        {kalite.some(reddedildi) && <small className="muted">Antibiyotik testi pozitif çıkan süt reddedildi: kaydedilmedi ve ödenmez. İlaçlı hayvanın sütünü arınma süresi bitene kadar ayrı tutun.</small>}</div> : null}
      <GecmisListesi kooperatif={false} gecmis={x.gecmis} itirazlar={x.itiraz} />
      {son?.durum === 'duzeltildi' && <Note icon={Check}>Kooperatif itirazınızdan sonra kaydı düzeltti{son.cevap ? ` (gerekçe: ${son.cevap})` : ''}.</Note>}
      {itirazAcik && yonetici && !acik && !form && <button className="btn block" onClick={() => setForm(true)}><MessageSquareWarning aria-hidden />İtiraz et</button>}
      {acik && <Note icon={MessageSquareWarning}>İtirazınız kooperatife iletildi, cevap bekleniyor.</Note>}
      {form && <>
        {sagim && <div className="field"><span className="lbl">Hangi sağım?</span><Segmented label="Hangi sağım" value={hangi} onChange={setHangi} options={[{ v: 'Sabah', l: 'Sabah' }, { v: 'Akşam', l: 'Akşam' }]} /></div>}
        <SecimListesi etiket="İtiraz sebebi" deger={sebep} onChange={(v) => { setSebep(v); setHata(''); }} secenekler={(Object.keys(ITIRAZ_SEBEP) as ItirazSebep[]).map((v) => ({ v, l: ITIRAZ_SEBEP[v] }))} />
        <MetinAlani etiket={sebep === 'diger' ? 'Açıklama' : 'Açıklama (isteğe bağlı)'} deger={aciklama} onChange={(v) => { setAciklama(v.slice(0, 300)); setHata(''); }} yerTutucu="ör. O gün 120 L verdim." cokSatir />
        {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
        <button className="btn block primary" disabled={bekle || !sebep} onClick={async () => {
          if (!sebep) return; setBekle(true); const h = await gonder(sebep, hangi ? `${hangi} sütü: ${aciklama.trim()}`.replace(/: $/, '') : aciklama); setBekle(false);
          if (h) setHata(h); else { setForm(false); setSebep(''); setAciklama(''); }
        }}><MessageSquareWarning aria-hidden />{bekle ? 'Gönderiliyor…' : 'İtirazı gönder'}</button>
        <small className="muted">Kooperatif kaydı inceler; "Kayıt doğru" der ya da düzeltir. Sonuç burada görünür.</small>
      </>}
      {!yonetici && !acik && <small className="muted">İtirazı çiftlik sahibi veya yöneticisi yapabilir.</small>}
    </div>
  );
}

/**
 * Bağlı olunan kooperatifin yem fiyatları (Sürüm 3.90; 4.07'de kanca oldu). Kooperatif fiyatı değiştirdiği veya yeni ürün
 * eklediği anda sayfa yenilenmeden güncellenir (Supabase Realtime); değişen kalemler kısa süre "yeni" sayılır (vurgu).
 * gecmisAl: Fiyat sayfası için kalemlerin fiyat geçmişi de okunur (46. dosya).
 */
export interface KoopYemCanli { koop: string | null; liste: KoopYem[]; yeni: ReadonlySet<string>; gecmis: Record<string, YemFiyatNokta[]> }
export function useKoopYemCanli(gecmisAl = false): KoopYemCanli {
  const { veri } = useVeri();
  const demo = veri.kaynak !== 'supabase';
  const d = useKoopUyelik(veri.isletme.id, demo);
  const bagli = d.durum === 'tamam' && d.uyelikler.length > 0;
  const [liste, setListe] = useState<KoopYem[] | null>(null);
  const [gecmis, setGecmis] = useState<Record<string, YemFiyatNokta[]>>({});
  const [yeni, setYeni] = useState<Set<string>>(() => new Set());
  const onceki = useRef<Map<string, string> | null>(null);
  const [, setSaat] = useState(0);
  const al = useCallback(() => {
    ciftciYemleri(demo).then((l) => {
      setListe(l);
      if (!l) return;
      const m = new Map(l.map((y) => [y.id, y.guncelleme + '|' + y.fiyat]));
      if (onceki.current) {
        const deg = l.filter((y) => onceki.current!.get(y.id) !== m.get(y.id)).map((y) => y.id);
        if (deg.length) { setYeni(new Set(deg)); window.setTimeout(() => setYeni(new Set()), 6000); }
      }
      onceki.current = m;
    }, () => setListe(null));
    if (gecmisAl) koopYemGecmisi(demo).then(setGecmis, () => undefined);
  }, [demo, gecmisAl]);
  useEffect(() => { if (bagli) al(); else { setListe(null); setGecmis({}); onceki.current = null; } }, [bagli, al]);
  useEffect(() => { if (!demo) return; window.addEventListener(KOOP_DEMO_OLAY, al); return () => window.removeEventListener(KOOP_DEMO_OLAY, al); }, [demo, al]);
  useCanli(gecmisAl ? 'koop-yem-gecmis' : 'koop-yem', [{ tablo: 'kooperatif_yem_fiyatlari' }], al, bagli && !demo, 300);
  useEffect(() => { const t = window.setInterval(() => setSaat((x) => x + 1), 60_000); return () => window.clearInterval(t); }, []);
  return { koop: bagli ? d.uyelikler[0].kooperatif : null, liste: bagli ? liste ?? [] : [], yeni, gecmis };
}

/** "Canlı" işareti: kooperatif fiyatı değiştirince kendiliğinden güncellenen alanlarda */
export const CanliIsaret = () => <span className="canli" title="Kooperatif fiyatı değiştirince burası kendiliğinden güncellenir"><i aria-hidden />Canlı</span>;

/**
 * Fiyat sayfası (Sürüm 4.07): kooperatifin çiftlik fiyat listesine yazılmayan ürünü (yonca, saman, silaj…) diğer fiyat
 * kartları gibi gösterilir: güncel fiyat, değişim, basamaklı geçmiş grafiği ve son değişiklikler.
 */
export function KoopYemKarti({ y, koop, seri, yeni }: { y: KoopYem; koop: string; seri: YemFiyatNokta[]; yeni: boolean }) {
  const dg = yemDegisim(y);
  const g = yemGrafikNoktalari(seri);
  const son = [...seri].reverse().slice(0, 5);
  const birim = `₺/${YEM_BIRIM_AD[y.birim]}`;
  return (
    <section className={'card fiyat-koop koop-yem-fiyat' + (yeni ? ' yeni' : '')} id={'ky-' + y.id} aria-label={`${y.ad} (${koop})`}>
      <div className="card-h"><h2><Wheat aria-hidden />{y.ad}</h2><span className="koop-rozet" title={`Bu fiyatı ${koop} belirler`}><Lock aria-hidden />Kooperatif</span></div>
      <div className="tank-buyuk num">₺{nf(y.fiyat, 2)} <small className="muted" style={{ fontSize: 16 }}>{birim}{y.birim === 'torba' && y.torbaKg ? ` • ${nf(y.torbaKg)} kg torba` : ''}</small></div>
      <div className="muted">{fmtD(new Date(y.guncelleme))} tarihinden beri
        {dg != null && Math.abs(dg) >= 0.05 && <> • öncekine göre <b className={`num fiyat-deg ${dg > 0 ? 'down' : 'up'}`}>{dg > 0 ? '▲' : '▼'} %{nf(Math.abs(dg), 1)}</b></>}</div>
      <div className="muted">Fiyatı {koop} belirler • <CanliIsaret /></div>
      {g && <div style={{ marginTop: 8 }}><XYChart etiket={`${y.ad} fiyat geçmişi`} xEtiketleri={g.noktalar.map((d) => (g.haftalik ? fmtDs(d) : d.toLocaleDateString('tr-TR', { month: 'short' })))}
        yBicim={(v) => '₺' + nf(v)} yukseklik={150} seriler={[{ ad: 'Fiyat', renk: '--s-total', veri: g.deger, basamak: true }]}
        ipucu={(i) => <><b>{g.haftalik ? `${fmtDs(g.noktalar[i])} haftası` : g.noktalar[i].toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}</b><br />₺{nf(g.deger[i], 2)}</>} />
        <small className="muted">{g.haftalik ? 'Son 13 hafta' : 'Son 12 ay'}</small></div>}
      {son.length > 1 && <div className="glist" style={{ marginTop: 8 }}>
        {son.map((e, i) => { const d = new Date(e.t); const o = son[i + 1]; const f = o ? ((e.p - o.p) / o.p) * 100 : null; return (
          <div key={e.t} className="grow statik"><span className="g1"><b className="num">{fmtDs(d)}</b><small>{d.getFullYear()}</small></span>
            <span className="g2"><small className={f == null ? '' : `fiyat-deg ${f > 0 ? 'down' : 'up'}`}>{f == null ? (i === seri.length - 1 ? 'İlk fiyat' : '') : `${f > 0 ? '▲' : '▼'} %${nf(Math.abs(f), 1)}`}</small></span>
            <span className="g3 num" style={{ color: 'inherit' }}>₺{nf(e.p, 2)}</span><span /></div>); })}
      </div>}
    </section>
  );
}
