/**
 * Kooperatif paneli › Süt alımı (Sürüm 4.59'da Kooperatif.tsx'ten ayrıldı): günlük / sabah-akşam süt girişi, rota kipi,
 * süt yok, gerekçe ve kayıt geçmişi, toplamada kalite (4.58), antibiyotik hızlı testi (4.62).
 */
import { aramaEslesir } from '../domain/hayvan';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Lock, Check, Search, Users, Trash2, Truck } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { addDays, fmtD, isoD, nf, parseTL, sutYaz, today } from '../lib/format';
import { Card, EmptyState, Segmented } from '../components/ui';
import { Anahtar, MetinAlani, TarihAlani } from '../components/form';
import { BottomSheet } from '../components/BottomSheet';
import { sutSapmalari } from '../domain/sutSapma';
import { onayla } from '../components/Onay';
import { duzeltilenler, GEREKCELER, gerekceGerekenler, gunAnahtar, type KoopUye, calisanAdi } from '../domain/kooperatif';
import { GecmisDugmesi, GecmisListesi, SecimListesi } from '../components/KoopGecmis';
import { ToplamaFormu } from '../components/KoopToplama';
import { oncekiKayit, sagimHaritasi, simdikiVardiya, TOPLAMA_AD, VARDIYA_AD, yokUyeler, type Vardiya } from '../data/koopSagim';
import { useKoop } from './koopBaglam';
import { Ilerleme } from './KoopRotalar';
import { kalanDuraklar, RotaYolDugmeleri, SeferDugmeleri } from '../components/KoopRotaToplayici';
import { TeslimOnay } from '../components/KoopYemGorev';
import { KaliteAyarFormu, KaliteGirisFormu, KaliteRozeti } from '../components/KoopToplamaKalite';
import { useToplamaKalite } from '../components/koopToplamaKaliteKanca';
import { kaliteAnahtar, reddedildi, sinirYaz, type ToplamaKalite } from '../domain/toplamaKalite';
import { useBenimGorevlerim } from '../components/koopYemGorevKanca';
import type { YemGorev } from '../domain/koopPara';
import { seferYaz, useRotalar } from '../data/koopRota';
import { konumSutKaydi } from '../data/koopKonum';
import { benimRotalarim, bugunSefer, rotaIlerleme } from '../domain/rota';
import { TankRozeti } from '../components/KoopTank';
import { KoopGonderilemeyenler } from '../components/KoopBekleyenKarti';
import { kayitNo, koopTaslakAyikla, type Taslak } from '../data/koopBekleyen';
import { useBaglanti } from '../lib/baglanti';

export function KoopSutAlimi() {
  const { uyeler, sut, sutKaydet, gecmis, itirazlar, ayriSut, yonetici, calisanlar, calisanEki, tanklar, koop, demo, onizleme, toplama, toplamaEki, toplamaAyarla, sagim, sagimKaydet, sutYok, sutYokIsaretle, kuyruk } = useKoop();
  const { toast } = useApp();
  const { cevrimici } = useBaglanti();
  const [sp] = useSearchParams();
  // Sürüm 4.02: sabah ve akşam ayrı toplanıyorsa sağım seçilir (saat 14'ten önce sabah); günün toplamı kendiliğinden yazılır
  const vardiyali = toplama === 'sabah_aksam' && toplamaEki;
  const [vardiya, setVardiya] = useState<Vardiya>(() => { const q = sp.get('vardiya'); return q === 'sabah' || q === 'aksam' ? q : simdikiVardiya(); });
  const [toplamaAc, setToplamaAc] = useState(false);
  // Sürüm 4.58: toplamada kalite (gelişmiş ayar, varsayılan kapalı)
  const kalite = useToplamaKalite(koop.id, demo);
  const [kaliteAyarAc, setKaliteAyarAc] = useState(false);
  const [kaliteSec, setKaliteSec] = useState<KoopUye | null>(null);
  const sh = useMemo(() => sagimHaritasi(sagim), [sagim]);
  // Sürüm 3.99: rota kipi – üyeler rotanın uğrama sırasıyla, sıradaki durak vurgulu ('' hepsi, '-' rotasız)
  const { veri: rotaVeri, yerler: rotaYerler } = useRotalar(koop.id, demo, yonetici ? !!calisanEki : true);
  const [rotaSec, setRotaSec] = useState(() => sp.get('rota') ?? '');
  const benim = onizleme?.id ?? koop.calisanId;
  // Sürüm 4.00: bu üyeye götürülecek yem varsa satırda rozet; dokununca "Teslim ettim" onayı
  const { liste: gorevler } = useBenimGorevlerim();
  const [teslimSec, setTeslimSec] = useState<YemGorev | null>(null);
  const yemGorev = useMemo(() => { const m = new Map<string, YemGorev>(); for (const g of gorevler ?? []) if (g.durum === 'bekliyor' && g.tarih <= isoD(addDays(today(), 1)) && !m.has(g.uyeId)) m.set(g.uyeId, g); return m; }, [gorevler]);
  // Sürüm 3.91: süt toplayıcı yalnız bugünü ve önceki iki günü girer; kaydettiği miktar kilitlenir (düzeltmeyi yönetici yapar)
  const enEski = yonetici ? undefined : addDays(today(), -2);
  const [tarih, setTarih] = useState(() => { const q = sp.get('tarih'); const d = q && /^\d{4}-\d{2}-\d{2}$/.test(q) ? new Date(q + 'T00:00:00') : today(); return enEski && d < enEski ? today() : d; });
  const [topSec, setTopSec] = useState('');
  const [ara, setAra] = useState(() => uyeler.find((u) => u.id === sp.get('uye'))?.ad ?? '');
  const duz = useMemo(() => duzeltilenler(gecmis ?? []), [gecmis]);
  const [gSec, setGSec] = useState<KoopUye | null>(null);
  const [sor, setSor] = useState<{ uye: KoopUye; eski: number; yeni: number }[] | null>(null);
  const [silOnay, setSilOnay] = useState<KoopUye[] | null>(null);
  // Sürüm 5.22: yönetici kutuya dokununca o üyenin kaydını silme düğmesi çıkar
  const [odak, setOdak] = useState('');
  const [silTek, setSilTek] = useState<{ uye: KoopUye; kg: number; sor: boolean } | null>(null);
  const [eksikler, setEksikler] = useState(() => sp.get('eksik') === '1');
  const [bekle, setBekle] = useState(false);
  const t = isoD(tarih), dun = isoD(addDays(tarih, -1));
  const v = vardiyali ? vardiya : null;
  const diger: Vardiya = vardiya === 'sabah' ? 'aksam' : 'sabah';
  /** Taslak anahtarı: gün | sağım | üye */
  const on = t + '|' + (v ?? '') + '|';
  const gunluk = useMemo(() => new Map(sut.filter((s) => s.tarih === t).map((s) => [s.uyeId, s.kg])), [sut, t]);
  const kayitli = useMemo(() => (v ? new Map(sagim.filter((s) => s.tarih === t && s.vardiya === v).map((s) => [s.uyeId, s.kg])) : gunluk), [v, sagim, t, gunluk]);
  const dunku = useMemo(() => (v ? new Map(sagim.filter((s) => s.tarih === dun && s.vardiya === v).map((s) => [s.uyeId, s.kg]))
    : toplama === 'iki_gunde' ? new Map([...oncekiKayit(sut, t)].map(([id, x]) => [id, x.kg])) : new Map(sut.filter((s) => s.tarih === dun).map((s) => [s.uyeId, s.kg]))), [v, sagim, sut, dun, t, toplama]);
  // Karışık gün: sabah/akşam düzeninde günlük toplam girilmiş gün, günlük düzende sabah/akşam girilmiş gün değiştirilemez
  const karisik = (id: string) => (v ? gunluk.has(id) && !sh.has(id + '|' + t) : sh.has(id + '|' + t));
  // Sürüm 4.02 (simülasyon): "süt yok" işaretli üyeler (sütü girilmediyse) uğranmış sayılır
  // Sürüm 5.21: toplayıcının telefonda duran kayıtları (bu gün ve sağım); gönderilene kadar düzeltilebilir
  const telefonda = useMemo(() => new Map((kuyruk?.liste ?? []).filter((x) => x.tarih === t && x.v === v && !x.bozuk).map((x) => [x.uyeId, x])), [kuyruk?.liste, t, v]);
  const yokSet = useMemo(() => new Set([...yokUyeler(sutYok, t, v), ...[...telefonda.values()].filter((x) => x.tur === 'yok').map((x) => x.uyeId)].filter((id) => !kayitli.has(id) && telefonda.get(id)?.tur !== 'sut')), [sutYok, t, v, kayitli, telefonda]);
  // Sürüm 4.62: antibiyotik testi pozitif çıkan üyenin sütü reddedildi (girilmez); rotada uğranmış sayılır
  const redSet = new Set(uyeler.filter((u) => !kayitli.has(u.id) && reddedildi(kalite.harita.get(kaliteAnahtar(u.id, t, v ?? 'gun')))).map((u) => u.id));
  const ugranan = new Set([...yokSet, ...redSet, ...[...telefonda.values()].filter((x) => x.tur === 'sut').map((x) => x.uyeId)]);
  const yokIsaretle = async (u: KoopUye, varMi: boolean) => {
    const bek = telefonda.get(u.id);
    if (kuyruk && varMi) {
      const r = await kuyruk.kaydet([{ tur: 'yok', uyeId: u.id, ad: u.ad, tarih: t, v, kg: 0 }]);
      if (r) return toast(r.reddedilen ? `${u.ad}: işaret gönderilemedi. Nedeni sayfanın en üstünde yazıyor` : r.alinmayan.length ? 'Telefonda yer yok: işaret saklanamadı' : r.telefonda ? `${u.ad}: süt yok. Telefonda saklandı, internet gelince gönderilir` : `${u.ad}: süt yok olarak işaretlendi`);
    }
    if (kuyruk && !varMi && bek?.tur === 'yok') { const h = await kuyruk.sil(bek); return toast(h ?? `${u.ad}: "süt yok" kaldırıldı`); }
    const h = await sutYokIsaretle(u.id, t, v, varMi);
    toast(h ?? (varMi ? `${u.ad}: süt yok olarak işaretlendi` : `${u.ad}: "süt yok" kaldırıldı`));
  };
  const [yerelTaslak, setYerelTaslak] = useState<Taslak>({});
  // Sürüm 5.21: toplayıcının yazdığı sayı Kaydet'ten önce de telefonda durur (uygulama kapanınca kaybolmasın)
  const taslak = kuyruk?.taslak ?? yerelTaslak, setTaslak = kuyruk?.taslakYaz ?? setYerelTaslak;
  const litreYaz = (n?: number) => (n == null ? '' : String(n).replace('.', ','));
  const deger = (id: string) => taslak[on + id] ?? (kayitli.has(id) ? litreYaz(kayitli.get(id)) : telefonda.get(id)?.tur === 'sut' ? litreYaz(telefonda.get(id)!.kg) : '');
  const kilit = (id: string) => (!yonetici && kayitli.has(id)) || karisik(id) || redSet.has(id);
  // Yönetici toplayıcıya göre süzebilir ('' hepsi, '-' atanmamış)
  const toplayicilar = yonetici && calisanEki ? (calisanlar ?? []).filter((c) => uyeler.some((u) => u.aktif && u.toplayiciId === c.id)) : [];
  const rotaListesi = rotaVeri ? (yonetici ? rotaVeri.rotalar.filter((r) => r.aktif) : benimRotalarim(rotaVeri, benim, t)) : [];
  const rota = rotaListesi.find((r) => r.id === rotaSec);
  // Sabah veya akşam rotası seçilince sağım da ona geçer
  useEffect(() => { if (vardiyali && (rota?.vakit === 'sabah' || rota?.vakit === 'aksam')) setVardiya(rota.vakit); }, [rota?.id, vardiyali]); // eslint-disable-line react-hooks/exhaustive-deps
  const rotadaki = new Set(rotaListesi.flatMap((r) => r.duraklar));
  const uyeMap = new Map(uyeler.map((u) => [u.id, u]));
  const temel = uyeler.filter((u) => u.aktif && (rota || !topSec || (topSec === '-' ? !u.toplayiciId : u.toplayiciId === topSec)));
  const aktif = rota ? rota.duraklar.flatMap((id) => { const u = uyeMap.get(id); return u?.aktif ? [u] : []; })
    : rotaSec === '-' && rotaListesi.length ? temel.filter((u) => !rotadaki.has(u.id)) : temel;
  const rotaIl = rota ? rotaIlerleme({ duraklar: aktif.map((u) => u.id) }, kayitli, ugranan) : undefined;
  const bugunMu = t === isoD(today());
  const rotaSefer = rota ? bugunSefer(rotaVeri, rota.id, t) : undefined;
  const L = aktif.filter((u) => aramaEslesir(ara, u.ad, u.no, u.koy)
    && (!eksikler || (!kayitli.has(u.id) && !redSet.has(u.id) && !telefonda.has(u.id)) || taslak[on + u.id] != null));
  const sayi = (s: string) => { const n = s.trim() === '' ? 0 : parseTL(s); return Number.isFinite(n) ? Math.round(n * 10) / 10 : NaN; };
  // Günü geçen ya da bu arada başkasınca kaydedilen üyenin taslağı kutuda kalamaz: farklıysa "Gönderilemeyenler"e ayrılır
  useEffect(() => {
    if (!kuyruk?.taze) return;
    const { biten, ayrilan } = koopTaslakAyikla(kuyruk.taslak, { sut, sagim, sutYok }, isoD(addDays(today(), -2)), sayi, (id) => uyeMap.get(id)?.ad ?? '');
    if (biten.length && (!ayrilan.length || kuyruk.ayir(ayrilan))) kuyruk.taslakYaz((x) => Object.fromEntries(Object.entries(x).filter(([k]) => !biten.includes(k))));
  }, [kuyruk, sut, sagim, sutYok]); // eslint-disable-line react-hooks/exhaustive-deps
  const toplam = aktif.reduce((a, u) => a + (sayi(deger(u.id)) || 0), 0);
  const giren = aktif.filter((u) => sayi(deger(u.id)) > 0).length;
  const degisen = Object.keys(taslak).filter((k) => k.startsWith(on));
  const yeniDegerler = () => new Map(degisen.map((k) => { const id = k.slice(on.length); return [id, sayi(deger(id)) || 0]; }));
  // Sabah/akşamda günün toplamı: diğer sağım + bu sağım
  const oncekiAd = v ? `dünkü ${VARDIYA_AD[v].toLocaleLowerCase('tr-TR')} sütüdür; günün toplamı (sabah + akşam) karnesine kendiliğinden yazılır` : toplama === 'iki_gunde' ? 'bir önceki toplamadaki sütüdür' : 'önceki günkü sütüdür';
  const gunToplam = v ? aktif.reduce((a, u) => a + (sh.get(u.id + '|' + t)?.[diger] ?? 0) + (sayi(deger(u.id)) || 0), 0) : toplam;
  const kaydet = async () => {
    const hatali = degisen.map((k) => k.slice(on.length)).filter((id) => { const v = deger(id); return v.trim() !== '' && !(sayi(v) >= 0 && sayi(v) < 100000); });
    if (hatali.length) return toast(`Süt miktarı hatalı: ${hatali.map((id) => uyeler.find((u) => u.id === id)?.ad).join(', ')}`);
    // Sürüm 4.13: kayıtlı sütü boşaltmak kaydı siler; bir kez sorulur
    const silinecek = [...yeniDegerler()].filter(([id, kg]) => !(kg > 0) && (kayitli.get(id) ?? 0) > 0).map(([id]) => uyeler.find((u) => u.id === id)).filter((u): u is KoopUye => !!u);
    if (silinecek.length && !silOnay) return setSilOnay(silinecek);
    setSilOnay(null);
    // Sürüm 5.29: fazladan sıfır (157 yerine 1.570) kaydetmeden önce sorulur; toplayıcının kaydı kilitlendiği için sonradan düzeltemez
    const sap = sutSapmalari([...yeniDegerler()].filter(([id, kg]) => kayitli.get(id) !== kg && telefonda.get(id)?.kg !== kg), v ? sagim.filter((s) => s.vardiya === v) : sut, t);
    if (sap.length && !(await onayla(sap.map((x) => `${uyeMap.get(x.uyeId)?.ad ?? 'Üye'}: siz ${sutYaz(x.yeni)} yazdınız${x.genelde == null ? '' : `, genelde ${sutYaz(Math.round(x.genelde * 10) / 10)}`}.`).join('\n') + (yonetici ? '' : '\nKaydedince kilitlenir, sonra yalnız yönetici düzeltir.'), 'Evet, doğru', true, 'Düzelteyim'))) return;
    // Agrovia'ya bağlı üyenin kaydı değişiyorsa önce gerekçe sorulur (geçmiş tutuluyorsa)
    const gg = gecmis ? gerekceGerekenler(yeniDegerler(), kayitli, uyeler) : [];
    if (gg.length) return setSor(gg);
    await yaz();
  };
  const kayitSozu = () => `${fmtD(tarih)} ${v ? VARDIYA_AD[v].toLocaleLowerCase('tr-TR') + ' sütü' : 'süt alımı'} kaydedildi: ${nf(toplam, 1)} L`;
  /** Toplayıcı: her üyenin sütü önce telefona yazılır, sonra gönderilir. false: telefona yazılamadı, doğrudan gönderilir */
  const siraylaKaydet = async (): Promise<boolean> => {
    if (!kuyruk) return false;
    const D = [...yeniDegerler()].filter(([id]) => !kayitli.has(id)), L = D.filter(([, kg]) => kg > 0).map(([uyeId, kg]) => ({ tur: 'sut' as const, uyeId, ad: uyeMap.get(uyeId)?.ad ?? '', tarih: t, v, kg }));
    setBekle(true);
    try {
      for (const [id, kg] of D) { const b = telefonda.get(id); if (!(kg > 0) && b?.tur === 'sut') { const h = await kuyruk.sil(b); if (h) { toast(h); return true; } } }
      const r = L.length ? await kuyruk.kaydet(L) : { yazilan: [], telefonda: 0, reddedilen: 0, alinmayan: [] };
      if (!r && !cevrimici) { toast('Telefonda yer yok: süt saklanamadı, sayılar kutuda duruyor. Telefonda yer açıp yeniden kaydedin.'); return true; }
      if (!r) return false;
      const kalan = new Set(r.alinmayan.map(kayitNo));
      setTaslak((x) => Object.fromEntries(Object.entries(x).filter(([k]) => !k.startsWith(on) || kalan.has(k))));
      toast(kalan.size ? `Telefonda yer yok: ${kalan.size} üyenin sütü saklanamadı, kutuda duruyor` : !L.length ? 'Telefondaki kayıt silindi' : r.reddedilen ? `${r.reddedilen} üyenin sütü gönderilemedi. Nedeni sayfanın en üstünde yazıyor` : r.telefonda ? `Telefonda saklandı: ${r.telefonda} üye. İnternet gelince gönderilir` : kayitSozu());
      if (r.yazilan.length) {
        konumSutKaydi(r.yazilan.map((x) => x.uyeId));
        if (rota && bugunMu && !rotaSefer) void seferYaz(koop.id, rota.id, true, demo, benim);
      }
      return true;
    } finally { setBekle(false); }
  };
  const tekSil = async (gerekce?: string) => {
    if (!silTek) return;
    const m = new Map([[silTek.uye.id, 0]]);
    if (!gerekce && gecmis && gerekceGerekenler(m, kayitli, uyeler).length) return setSilTek({ ...silTek, sor: true });
    setBekle(true);
    const h = v ? await sagimKaydet(t, v, m, gerekce) : await sutKaydet(t, m, gerekce);
    setBekle(false);
    if (h) return toast(h);
    setTaslak((x) => Object.fromEntries(Object.entries(x).filter(([k]) => k !== on + silTek.uye.id)));
    toast(`${silTek.uye.ad}: ${sutYaz(silTek.kg)} süt kaydı silindi`);
    setSilTek(null); setOdak('');
  };
  const yaz = async (gerekce?: string) => {
    if (await siraylaKaydet()) return;
    setBekle(true);
    const h = v ? await sagimKaydet(t, v, yeniDegerler(), gerekce) : await sutKaydet(t, yeniDegerler(), gerekce);
    setBekle(false);
    if (h) return toast(h);
    setSor(null);
    setTaslak((x) => Object.fromEntries(Object.entries(x).filter(([k]) => !k.startsWith(on))));
    toast(kayitSozu());
    // Toplayıcı "Toplamaya başla" demeden rotadan süt girdiyse rota bugün başlamış sayılır
    if (rota && !yonetici && bugunMu && !rotaSefer) void seferYaz(koop.id, rota.id, true, demo, benim);
  };
  // Sürüm 4.62: antibiyotik pozitifse süt reddedilir. Kayıtlı süt varsa önce yönetici adına silinir (gerekçeyle), sonra kalite yazılır.
  const kaliteKaydet = async (u: KoopUye, k: ToplamaKalite): Promise<string | null> => {
    const once = kalite.harita.get(kaliteAnahtar(u.id, t, v ?? 'gun'));
    const red = k.antibiyotik === 'pozitif' && !reddedildi(once);
    if (red && kayitli.has(u.id)) {
      if (!yonetici) return 'Bu üyenin sütü kaydedilmiş. Reddetmek için kooperatif yöneticisi kaydı silmeli.';
      const g = 'Antibiyotik testi pozitif – süt reddedildi';
      const h0 = v ? await sagimKaydet(t, v, new Map([[u.id, 0]]), g) : await sutKaydet(t, new Map([[u.id, 0]]), g);
      if (h0) return h0;
    }
    // Telefonda bekleyen süt reddedilen üyeye sonradan yazılmasın
    const bek = telefonda.get(u.id);
    if (red && kuyruk && bek?.tur === 'sut') { const h0 = await kuyruk.sil(bek); if (h0) return h0; }
    const h = await kalite.yaz(k, onizleme ? calisanAdi(onizleme) : koop.calisanAd ?? 'Yönetici');
    if (h) return h;
    if (red) setTaslak((x) => { const y = { ...x }; delete y[on + u.id]; return y; });
    toast(red ? `${u.ad}: antibiyotik testi pozitif – süt reddedildi` : `${u.ad}: kalite kaydedildi`);
    return null;
  };
  if (!uyeler.some((u) => u.aktif)) return <><div className="page-title"><h1>Süt alımı</h1></div>
    {yonetici ? <EmptyState icon={Users} title="Henüz üye yok" text="Süt alımı girmek için önce Üyeler bölümünden üyelerinizi ekleyin (tek tek veya Excel'den)." />
      : kuyruk && !kuyruk.taze ? <><EmptyState icon={Users} title={kuyruk.listeYok ? 'Üye listeniz bu telefonda yok' : 'Üye listeniz yükleniyor'} text={kuyruk.listeYok ? 'Listenin gelmesi için bir kez internete bağlanın. Sonra internetsiz de açılır.' : 'Birkaç saniye sürebilir.'} /><KoopGonderilemeyenler kuyruk={kuyruk} sunucu={{ sut, sagim, sutYok }} /></>
      : <EmptyState icon={Users} title="Size atanmış üye yok" text="Kooperatif yöneticiniz Çalışanlar bölümünden size üye atayınca sütünü toplayacağınız üyeler burada görünür." />}</>;
  return (
    <>
      <div className="page-title"><h1 style={{ flex: 1 }}>Süt alımı</h1></div>
      {kuyruk && <KoopGonderilemeyenler kuyruk={kuyruk} sunucu={{ sut, sagim, sutYok }} />}
      <div className="koop-sut-ust">
        <TarihAlani etiket="Tarih" deger={tarih} onChange={(d) => setTarih(enEski && d < enEski ? enEski : d)} min={enEski} />
        {v && <div className="field"><span className="lbl">Sağım</span><Segmented label="Sağım" value={vardiya} onChange={setVardiya} options={[{ v: 'sabah', l: 'Sabah' }, { v: 'aksam', l: 'Akşam' }]} /></div>}
        <div className="field"><label htmlFor="k_ara">Üye ara</label><div className="koop-ara"><Search aria-hidden /><input id="k_ara" className="inp" value={ara} onChange={(e) => setAra(e.target.value)} placeholder="Ad, üye no veya köy" /></div></div>
        {rotaListesi.length > 0 && <div className="field"><label htmlFor="k_rota">Rota</label>
          <select id="k_rota" className="inp" value={rota ? rota.id : rotaSec === '-' ? '-' : ''} onChange={(e) => setRotaSec(e.target.value)}>
            <option value="">Bütün üyeler</option>
            {rotaListesi.map((r) => { const c = yonetici ? calisanlar?.find((x) => x.id === r.calisanId) : undefined; return <option key={r.id} value={r.id}>{r.ad}{c ? ` – ${calisanAdi(c)}` : ''}</option>; })}
            <option value="-">Rotasız üyeler</option>
          </select></div>}
        {toplayicilar.length > 0 && !rota && <div className="field"><label htmlFor="k_top">Toplayıcı</label>
          <select id="k_top" className="inp" value={topSec} onChange={(e) => setTopSec(e.target.value)}>
            <option value="">Bütün üyeler</option>
            {toplayicilar.map((c) => <option key={c.id} value={c.id}>{calisanAdi(c)}</option>)}
            <option value="-">Atanmamış üyeler</option>
          </select></div>}
      </div>
      {rota && rotaIl && <div className="rota-sut-cubuk">
        <span className="rota-kart-ad"><b>{rota.ad}</b><small className="muted">{rotaIl.siradaki && rotaIl.ugranan < rotaIl.toplam ? <>Sıradaki durak: <b>{uyeMap.get(rotaIl.siradaki)?.ad}</b></> : rotaIl.toplam ? 'Bütün duraklar tamam' : 'Bu rotada durak yok'}</small></span>
        <Ilerleme {...rotaIl} />
        {bugunMu && rotaIl.siradaki && rotaIl.ugranan < rotaIl.toplam && <RotaYolDugmeleri siradaki={rotaIl.siradaki} kalan={kalanDuraklar(aktif.map((u) => u.id).filter((id) => !kayitli.has(id) && !ugranan.has(id)), rotaIl.siradaki)} yerler={rotaYerler} />}
        {bugunMu && !yonetici && <SeferDugmeleri r={rota} sefer={rotaSefer} ilerleme={rotaIl} />}
      </div>}
      <Anahtar etiket={`Yalnız sütü girilmeyenleri göster (${aktif.filter((u) => !kayitli.has(u.id) && !ugranan.has(u.id)).length})`} acik={eksikler} onChange={setEksikler} />
      <Card className="koop-cizelge">
        <table className="sut-gecmis koop-tablo">
          <thead><tr><th>{rota ? 'Sıra' : 'No'}</th><th>Üye</th><th className="gizle-dar">{v ? `Dün ${VARDIYA_AD[v].toLocaleLowerCase('tr-TR')}` : toplama === 'iki_gunde' ? 'Önceki toplama' : 'Önceki gün'}</th><th>{v ? `${VARDIYA_AD[v]} (L)` : 'Süt (L)'}</th></tr></thead>
          <tbody>{L.map((u) => (
            <tr key={u.id} className={(taslak[on + u.id] != null ? 'degisti' : '') + (rotaIl && rotaIl.siradaki === u.id ? ' rota-siradaki' : '')}>
              <td className="num">{rota ? <span className={'rota-sira' + (kayitli.has(u.id) ? ' alindi' : '')}>{aktif.indexOf(u) + 1}</span> : u.no}</td>
              <td><b>{u.ad}</b><small className="muted"> {rota ? `Üye ${u.no}${u.koy ? ' • ' + u.koy : ''}` : u.koy}</small>{rotaIl?.siradaki === u.id && rotaIl.ugranan < rotaIl.toplam && <span className="rota-sira-etiket">Sıradaki</span>}{yokSet.has(u.id)
                ? <button type="button" className="sut-yok-etiket" disabled={!cevrimici && telefonda.get(u.id)?.tur !== 'yok'} onClick={() => void yokIsaretle(u, false)} aria-label={`${u.ad}: "süt yok" işaretini kaldır`}>Süt yok ✕</button>
                : toplamaEki && rotaIl?.siradaki === u.id && !kayitli.has(u.id) && !deger(u.id).trim() && <button type="button" className="sut-yok-dug" onClick={() => void yokIsaretle(u, true)}>Süt yok</button>}{tanklar.has(u.id) && <TankRozeti t={tanklar.get(u.id)!} />}{yemGorev.has(u.id) && <button type="button" className="yem-rozet" onClick={() => setTeslimSec(yemGorev.get(u.id)!)} aria-label={`${u.ad}: götürülecek yem`}><Truck aria-hidden />{nf(yemGorev.get(u.id)!.miktar)} {yemGorev.get(u.id)!.birim} yem</button>}{ayriSut.has(gunAnahtar(u.id, t)) && <span className="koop-ayri" title="Üye, ilaç beklemesindeki ineklerin sütünü ayrı tuttuğunu bildirdi">Ayrı tutulan süt var – o sütü almayın</span>}<SagimNotu v={v} diger={diger} s={sh.get(u.id + '|' + t)} gunluk={gunluk.get(u.id)} karisik={karisik(u.id)} />{kalite.ayar?.acik && <KaliteRozeti k={kalite.harita.get(kaliteAnahtar(u.id, t, v ?? 'gun'))} sinir={kalite.ayar.sinir} ad={u.ad} onClick={() => setKaliteSec(u)} />}</td>
              <td className="num gizle-dar muted">{dunku.has(u.id) ? nf(dunku.get(u.id)!, 1) : '–'}</td>
              <td><div className="koop-kg-hucre">{duz.has(gunAnahtar(u.id, t)) && <GecmisDugmesi etiket={`${u.ad} kaydının geçmişi`} onClick={() => setGSec(u)} />}{kilit(u.id) && <Lock aria-hidden className="koop-kilit" />}<input className="inp num" inputMode="decimal" aria-label={`${u.ad} süt (L)`} value={redSet.has(u.id) ? '' : deger(u.id)} placeholder={redSet.has(u.id) ? 'Red' : undefined}
                disabled={kilit(u.id)} title={redSet.has(u.id) ? 'Antibiyotik testi pozitif: süt reddedildi. Girmek için kalite kaydındaki antibiyotik sonucunu değiştirin.' : karisik(u.id) ? (v ? 'Bu günün sütü günlük toplam olarak girilmiş.' : 'Bu günün sütü sabah ve akşam ayrı girilmiş.') : kilit(u.id) ? 'Kaydedildi. Düzeltmeyi kooperatif yöneticisi yapar.' : undefined}
                onFocus={() => setOdak(u.id)} onKeyDown={(e) => { if (e.key === 'Enter') { const g = [...document.querySelectorAll<HTMLInputElement>('.koop-tablo input')]; g[g.indexOf(e.currentTarget) + 1]?.focus(); } }}
                onChange={(e) => setTaslak((x) => ({ ...x, [on + u.id]: e.target.value.replace(/[^\d,.]/g, '') }))} /></div>{redSet.has(u.id) && <small className="koop-red" data-test="red-etiket">Reddedildi</small>}{telefonda.has(u.id) && !kayitli.has(u.id) && <small className={'koop-telefonda' + (telefonda.get(u.id)!.neden ? ' ret' : '')}>{telefonda.get(u.id)!.neden ? 'Gönderilemedi' : 'Telefonda bekliyor'}</small>}{dunku.has(u.id) && <small className="koop-dun muted">{toplama === 'iki_gunde' && !v ? 'Önceki' : 'Dün'}: {nf(dunku.get(u.id)!, 1)} L</small>}
                {yonetici && odak === u.id && (kayitli.get(u.id) ?? 0) > 0 && !kilit(u.id) && <button type="button" className="linkbtn sut-sil" onMouseDown={(e) => e.preventDefault()} onClick={() => setSilTek({ uye: u, kg: kayitli.get(u.id)!, sor: false })} aria-label={`${u.ad}: kaydı sil`}><Trash2 aria-hidden />Kaydı sil</button>}</td>
            </tr>))}</tbody>
        </table>
        {eksikler && !L.length && !ara && <p className="koop-is-yok koop-eksik-yok"><Check aria-hidden />Sütü girilmeyen üye kalmadı</p>}
      </Card>
      <TeslimOnay g={teslimSec} kapat={() => setTeslimSec(null)} />
      <div className="koop-alt">
        <span><b className="num">{nf(toplam, 1)} L</b> <span className="muted">• {giren} / {aktif.length} üye</span>{v && <small className="muted koop-alt-gun">{VARDIYA_AD[v]} • gün toplamı {nf(gunToplam, 1)} L</small>}</span>
        <button className="btn primary" onClick={() => void kaydet()} disabled={!degisen.length || bekle}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : degisen.length ? `Kaydet (${degisen.length})` : 'Kaydedildi'}</button>
      </div>
      {yonetici ? <p className="muted koop-ipucu">İpucu: Kutunun altındaki "Dün" yazısı üyenin {oncekiAd}. Enter ile alttaki üyeye geçilir. Yanlış girilen sütü silmek için üyenin kutusuna dokunup "Kaydı sil"e basın.{gecmis && <> Agrovia'ya bağlı üyenin kaydını değiştirirken gerekçe sorulur; değişiklik üyenin uygulamasında da görünür. Düzeltilmiş kaydın yanında ↺ simgesi çıkar.</>}</p>
        : <p className="muted koop-ipucu">İpucu: Kutunun altındaki "Dün" yazısı üyenin {oncekiAd}. Enter ile alttaki üyeye geçilir. {kuyruk && <>İnternet yoksa yine kaydedin: süt telefonda bekler, internet gelince gönderilir. </>}Kaydettiğiniz miktar kilitlenir (🔒); yanlış girdiyseniz kooperatif yöneticinize haber verin, o düzeltir. Bugün ve önceki iki günün sütünü girebilirsiniz.</p>}
      {/* Sürüm 5.13: seyrek değişen ayarlar listenin altında; üstte yalnız tarih, sağım ve arama */}
      {toplamaEki && <p className="koop-toplama-satir muted">Süt toplama: <b>{TOPLAMA_AD[toplama]}</b>{yonetici && <> • <button className="linkbtn" onClick={() => setToplamaAc(true)}>Değiştir</button></>}</p>}
      {yonetici && kalite.ayar && <p className="koop-kalite-satir muted">Gelişmiş ayar – toplamada kalite: <b>{kalite.ayar.acik ? `Açık (sınır ${sinirYaz(kalite.ayar.sinir)} °C)` : 'Kapalı'}</b> • <button className="linkbtn" onClick={() => setKaliteAyarAc(true)} data-test="kalite-ayar-ac">{kalite.ayar.acik ? 'Değiştir' : 'Aç'}</button></p>}
      {toplamaAc && <ToplamaFormu deger={toplama} kaydet={toplamaAyarla} kapat={() => setToplamaAc(false)} />}
      {kaliteAyarAc && kalite.ayar && <KaliteAyarFormu ayar={kalite.ayar} kaydet={kalite.ayarKaydet} kapat={() => setKaliteAyarAc(false)} deneme={demo} />}
      {kaliteSec && kalite.ayar && <KaliteGirisFormu uye={kaliteSec} tarih={t} vardiya={v ?? 'gun'} k={kalite.harita.get(kaliteAnahtar(kaliteSec.id, t, v ?? 'gun'))} sinir={kalite.ayar.sinir}
        antibiyotikAcik={!!kalite.ayar.antibiyotik} sutLitre={(sayi(deger(kaliteSec.id)) || kayitli.get(kaliteSec.id)) || undefined} sutKayitli={kayitli.has(kaliteSec.id)} yonetici={yonetici}
        kaydet={(k) => kaliteKaydet(kaliteSec, k)} kapat={() => setKaliteSec(null)} />}
      <BottomSheet open={!!gSec} title={gSec ? `${gSec.ad} – ${fmtD(tarih)}` : ''} onClose={() => setGSec(null)}>
        {gSec && <GecmisListesi kooperatif gecmis={duz.get(gunAnahtar(gSec.id, t)) ?? []} itirazlar={(itirazlar ?? []).filter((i) => i.uyeId === gSec.id && i.tarih === t)} />}
      </BottomSheet>
      <BottomSheet open={!!silOnay} title="Kayıt silinsin mi?" onClose={() => setSilOnay(null)}>
        {silOnay && <div className="form">
          <p style={{ margin: 0 }}>Şu üyelerin kutusunu boşalttınız: <b>{silOnay.map((u) => u.ad).join(', ')}</b>. Kaydederseniz bu {v ? 'sağımın' : 'günün'} sütü <b>silinir</b>.</p>
          <button className="btn danger block" onClick={() => void kaydet()} disabled={bekle}><Check aria-hidden />Evet, sil ve kaydet</button>
          <button className="btn ghost block" onClick={() => setSilOnay(null)}>Vazgeç</button>
        </div>}
      </BottomSheet>
      <BottomSheet open={!!silTek} title="Kayıt silinsin mi?" onClose={() => setSilTek(null)}>
        {silTek && (silTek.sor ? <GerekceSor satirlar={[{ uye: silTek.uye, eski: silTek.kg, yeni: 0 }]} bekle={bekle} kaydet={(g) => void tekSil(g)} /> : <div className="form">
          <p style={{ margin: 0 }}><b>{silTek.uye.ad}</b> – {fmtD(tarih)}{v && ` ${VARDIYA_AD[v].toLocaleLowerCase('tr-TR')}`}: <b className="num">{sutYaz(silTek.kg)}</b> süt kaydı silinecek. Emin misiniz?</p>
          <button className="btn danger block" onClick={() => void tekSil()} disabled={bekle}><Trash2 aria-hidden />{bekle ? 'Siliniyor…' : 'Evet, sil'}</button>
          <button className="btn ghost block" onClick={() => setSilTek(null)}>Vazgeç</button>
        </div>)}
      </BottomSheet>
      <BottomSheet open={!!sor} title="Düzeltme gerekçesi" onClose={() => setSor(null)}>
        {sor && <GerekceSor satirlar={sor} bekle={bekle} kaydet={(g) => void yaz(g)} />}
      </BottomSheet>
    </>
  );
}

const kgYaz = sutYaz;
/** Sürüm 4.02: satırda diğer sağım ("Sabah: 80 kg") veya karışık günün açıklaması */
function SagimNotu({ v, diger, s, gunluk, karisik }: { v: Vardiya | null; diger: Vardiya; s?: Partial<Record<Vardiya, number>>; gunluk?: number; karisik: boolean }) {
  if (v && karisik && gunluk != null) return <small className="sagim-not muted">Günlük toplam girilmiş: {kgYaz(gunluk)}</small>;
  if (v && s?.[diger] != null) return <small className="sagim-not muted">{VARDIYA_AD[diger]}: {kgYaz(s[diger]!)}</small>;
  if (!v && karisik && s) return <small className="sagim-not muted">Sabah {s.sabah != null ? kgYaz(s.sabah) : '–'} + akşam {s.aksam != null ? kgYaz(s.aksam) : '–'}</small>;
  return null;
}
function GerekceSor({ satirlar, bekle, kaydet }: { satirlar: { uye: KoopUye; eski: number; yeni: number }[]; bekle: boolean; kaydet: (gerekce: string) => void }) {
  const [sec, setSec] = useState<string>('');
  const [diger, setDiger] = useState('');
  const g = sec === 'Diğer' ? diger.trim() : sec;
  return (
    <div className="form">
      <p style={{ margin: 0 }}>Bu üyeler Agrovia kullanıyor. Kayıtlarını değiştirdiğinizde değişiklik ve gerekçesi <b>üyenin uygulamasında da görünür</b>.</p>
      <ul className="koop-gerekce-liste">{satirlar.map((x) => <li key={x.uye.id}><b>{x.uye.ad}</b><span className="num">{kgYaz(x.eski)} → {x.yeni > 0 ? kgYaz(x.yeni) : 'silinecek'}</span></li>)}</ul>
      <SecimListesi etiket="Gerekçe" deger={sec} onChange={setSec} secenekler={[...GEREKCELER, 'Diğer'].map((v) => ({ v, l: v }))} />
      {sec === 'Diğer' && <MetinAlani etiket="Gerekçeyi yazın" deger={diger} onChange={setDiger} otomatikOdak />}
      <button className="btn block primary" disabled={bekle || g.length < 3} onClick={() => kaydet(g.slice(0, 200))}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : 'Gerekçeyle kaydet'}</button>
    </div>
  );
}
