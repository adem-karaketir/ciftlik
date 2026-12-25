/**
 * Aşı ve ilaç sayfası (Bölüm 12; Sürüm 3.24): bekleme süresindekiler, aşı takvimi (tür bazında durum),
 * toplu aşı kaydı, son aşılar, tedaviler. Uygulama veteriner programının yerine geçmez.
 */
import { useMemo, useState } from 'react';
import { aramaEslesir } from '../domain/hayvan';
import { onayla } from '../components/Onay';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CalendarClock, Check, ChevronDown, ChevronRight, CircleAlert, Info, ListPlus, Pencil, Plus, ShieldCheck, Syringe, Trash2 } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import { ASI_EK } from '../data/yaz';
import { asiDurumu, DURUM_AD, KIMLERE_AD, ONERILEN_ASILAR, sonrakiTarih, turOzeti, uygunMu, type AsiDurum, type AsiKimlere, type AsiTuru } from '../domain/asi';
import { beklemeAktif, beklemeKalanYazi, etBeklemeAktif, kategori } from '../domain/hayvan';
import { addDays, fmtD, fmtDs, isoD, today } from '../lib/format';
import { BottomSheet } from '../components/BottomSheet';
import { Alan, Anahtar, MetinAlani, SayiAlani, TarihAlani, sayi } from '../components/form';
import { HayvanSecici } from '../components/HayvanSecici';
import { Badge, Card, EmptyState, Note } from '../components/ui';
import { SayfaBanner } from '../components/Foto';
import { TedaviFormu } from './HayvanIslemFormlari';
import type { Hayvan } from '../domain/types';
import { kupeKisa } from '../domain/kupeOku';

const TON: Record<AsiDurum, 'danger' | 'warn' | 'neutral' | 'ok'> = { gecikti: 'danger', yaklasiyor: 'warn', yok: 'neutral', tamam: 'ok' };
const etiket = (a: Hayvan) => kupeKisa(a.kupe) + (a.isim ? ` • ${a.isim}` : '');
const tekrarMetni = (t: Pick<AsiTuru, 'tekrarGun'>) => (!t.tekrarGun ? 'Tek sefer' : t.tekrarGun % 30 === 0 ? `${t.tekrarGun / 30} ayda bir` : `${t.tekrarGun} günde bir`);

export function Saglik() {
  const { veri } = useVeri();
  const nav = useNavigate();
  const T = today();
  const [sp, setSp] = useSearchParams();
  const yonetici = veri.isletme.rol !== 'personel';
  const [asiForm, setAsiForm] = useState<{ turId?: string; ids?: string[] } | null>(() => (sp.get('asi') === '1' ? {} : null));
  const [turForm, setTurForm] = useState<AsiTuru | 'yeni' | 'oner' | null>(null);
  const [tedaviSec, setTedaviSec] = useState(false);
  const [tedaviHayvan, setTedaviHayvan] = useState<Hayvan | null>(null);
  const [acikTur, setAcikTur] = useState<string | null>(null);
  const [gunSay, setGunSay] = useState(20);
  const aktif = veri.hayvanlar.filter((a) => a.yasam === 'Aktif');
  const bekleyen = aktif.filter((a) => beklemeAktif(a, T) || etBeklemeAktif(a, T));
  const turler = veri.asiTurleri.filter((t) => t.aktif);
  const ozetler = useMemo(() => turler.map((t) => ({ t, o: turOzeti(t, veri.hayvanlar, veri.asilar, T) })), [turler, veri.hayvanlar, veri.asilar, T]);
  const ekYok = veri.kaynak === 'supabase' && !veri.asiEki;
  const kupe = (id: string) => veri.hayvanlar.find((a) => a.id === id);

  // Son aşılar: aynı gün aynı aşı tek satır (toplu aşı)
  const sonAsilar = useMemo(() => {
    const G = new Map<string, { tarih: Date; ad: string; ids: string[]; uygulayan?: string }>();
    veri.asilar.forEach((x) => { const k = isoD(x.tarih) + '|' + x.ad; const g = G.get(k) ?? { tarih: x.tarih, ad: x.ad, ids: [], uygulayan: x.uygulayan }; g.ids.push(x.hayvanId); G.set(k, g); });
    return [...G.values()].sort((a, b) => b.tarih.getTime() - a.tarih.getTime());
  }, [veri.asilar]);
  const tedaviler = useMemo(() => veri.hayvanlar.flatMap((a) => (a.tedaviler ?? []).map((t) => ({ a, t }))).sort((x, y) => y.t.baslangic.getTime() - x.t.baslangic.getTime()), [veri.hayvanlar]);
  const suren = tedaviler.filter(({ t }) => (t.bitis ?? t.baslangic) >= T);

  return (
    <>
      <SayfaBanner foto="hayvanlar" baslik="Aşı ve ilaç" alt="Aşı takvimi, tedaviler ve bekleme süreleri">
        <button className="btn primary sm" onClick={() => setAsiForm({})}><ShieldCheck aria-hidden />Aşı kaydet</button>
        <button className="btn sm" onClick={() => setTedaviSec(true)}><Syringe aria-hidden />Tedavi gir</button>
      </SayfaBanner>
      {ekYok && <Note ton="warn" icon={Info}>{ASI_EK} O zamana kadar tedavi ve bekleme süreleri çalışır; aşı kaydı açılmaz.</Note>}

      <div className="kolonlar">
      <div className="kolon">
      <Card title="Bekleme süresindekiler" icon={CircleAlert}>
        {bekleyen.length ? <div className="glist">{bekleyen.map((a) => (
          <Link key={a.id} to={'/hayvanlar/' + a.id} className="grow bekleme">
            <span className="g1"><b>{etiket(a)}</b><small>{a.bekleme!.ilac}</small></span>
            <span className="g2"><small>{beklemeAktif(a, T) ? <>Süt: <b>{fmtDs(addDays(a.bekleme!.sut, 1))}</b>'den itibaren ({beklemeKalanYazi(a.bekleme!.sut, T)})</> : 'Süt serbest'}</small>
              <small>{etBeklemeAktif(a, T) ? <>Et (kesim/satış): <b>{fmtDs(addDays(a.bekleme!.et!, 1))}</b>'den itibaren</> : 'Et serbest'}</small></span>
            <ChevronRight aria-hidden className="chev" />
          </Link>
        ))}</div> : <p className="muted" style={{ margin: 0 }}>Şu an ilaç bekleme süresinde hayvan yok.</p>}
        <small className="muted">Bekleme süresi ilacın prospektüsüne ve veteriner talimatına göre girilir; uygulama hesaplanan tarihi yalnız hatırlatır.</small>
      </Card>

      <Card title="Aşı takvimi" icon={CalendarClock} right={yonetici && !ekYok ? <button className="btn sm" onClick={() => setTurForm('yeni')}><Plus aria-hidden />Aşı türü</button> : undefined}>
        {!turler.length ? (
          <EmptyState icon={ShieldCheck} title="Aşı listesi boş" text="İşletmenizin aşı listesini oluşturun. Önerilen listeyi ekleyip veterinerinizin programına göre düzenleyebilirsiniz."
            action={yonetici && !ekYok ? <button className="btn primary" onClick={() => setTurForm('oner')}><ListPlus aria-hidden />Önerilen aşıları ekle</button> : undefined} />
        ) : <div className="asi-liste">
          {ozetler.map(({ t, o }) => {
            const acik = acikTur === t.id;
            const zamani = o.liste.filter((x) => x.durum === 'gecikti' || x.durum === 'yaklasiyor').map((x) => x.a.id);
            return (
              <div key={t.id} className={`asi-tur${acik ? ' acik' : ''}`}>
                <button className="asi-tur-ust" aria-expanded={acik} onClick={() => setAcikTur(acik ? null : t.id)}>
                  <span className="g1"><b>{t.ad}</b><small>{tekrarMetni(t)} • {KIMLERE_AD[t.kimlere]} ({o.uygun})</small></span>
                  <span className="asi-rozet">
                    {o.gecikti > 0 && <Badge ton="danger">{o.gecikti} gecikti</Badge>}
                    {o.yaklasiyor > 0 && <Badge ton="warn">{o.yaklasiyor} yaklaşıyor</Badge>}
                    {o.yok > 0 && <Badge>{o.yok} yapılmadı</Badge>}
                    {!o.gecikti && !o.yaklasiyor && !o.yok && o.uygun > 0 && <Badge ton="ok">Tamam</Badge>}
                  </span>
                  <ChevronDown aria-hidden className="chev" />
                </button>
                {acik && <div className="asi-tur-ic">
                  {t.notlar && <small className="muted">{t.notlar}</small>}
                  <div className="row-between" style={{ flexWrap: 'wrap', gap: 8 }}>
                    <button className="btn sm primary" disabled={ekYok} onClick={() => setAsiForm({ turId: t.id, ids: zamani.length ? zamani : o.liste.filter((x) => x.durum === 'yok').map((x) => x.a.id) })}><ShieldCheck aria-hidden />{zamani.length ? `Zamanı gelen ${zamani.length} hayvana aşı kaydet` : 'Aşı kaydet'}</button>
                    {yonetici && <button className="btn sm ghost" onClick={() => setTurForm(t)}><Pencil aria-hidden />Düzenle</button>}
                  </div>
                  <ul className="asi-hayvan">
                    {[...o.liste].sort((x, y) => ['gecikti', 'yaklasiyor', 'yok', 'tamam'].indexOf(x.durum) - ['gecikti', 'yaklasiyor', 'yok', 'tamam'].indexOf(y.durum)).map((x) => (
                      <li key={x.a.id}><Link to={'/hayvanlar/' + x.a.id}>{etiket(x.a)}</Link>
                        <small>{x.son ? `Son: ${fmtDs(x.son.tarih)}` : ''}{x.sonraki ? ` • Sonraki: ${fmtDs(x.sonraki)}` : ''}</small>
                        <Badge ton={TON[x.durum]}>{x.durum === 'gecikti' ? `${-x.kalan!} gün gecikti` : x.durum === 'yaklasiyor' ? `${x.kalan} gün kaldı` : DURUM_AD[x.durum]}</Badge></li>
                    ))}
                  </ul>
                </div>}
              </div>
            );
          })}
        </div>}
        <small className="muted">Aşı takvimi veterinerinizin belirlediği programın yerine geçmez; yalnız kayıt ve hatırlatma içindir.</small>
      </Card>
      </div>

      <div className="kolon">
      <Card title="Süren tedaviler" icon={Syringe}>
        {suren.length ? <div className="glist">{suren.map(({ a, t }) => (
          <Link key={t.id} to={'/hayvanlar/' + a.id} className="grow"><span className="g1"><b>{etiket(a)}</b><small>{t.ilac}</small></span>
            <span className="g2"><small>{fmtDs(t.baslangic)}{t.bitis && t.bitis > t.baslangic ? ' – ' + fmtDs(t.bitis) : ''}</small></span><ChevronRight aria-hidden className="chev" /></Link>
        ))}</div> : <p className="muted" style={{ margin: 0 }}>Bugün süren tedavi yok.</p>}
      </Card>

      <Card title="Son aşılar" icon={ShieldCheck}>
        {sonAsilar.length ? <div className="glist">{sonAsilar.slice(0, gunSay).map((g) => (
          <div key={isoD(g.tarih) + g.ad} className="grow statik"><span className="g1"><b>{g.ad}</b><small className="num">{fmtD(g.tarih)}</small></span>
            <span className="g2"><small>{g.ids.length === 1 ? etiket(kupe(g.ids[0]) ?? ({ kupe: 'hayvan', isim: '' } as Hayvan)) : `${g.ids.length} hayvan`}{g.uygulayan ? ` • ${g.uygulayan}` : ''}</small></span></div>
        ))}</div> : <p className="muted" style={{ margin: 0 }}>Henüz aşı kaydı yok.</p>}
        {sonAsilar.length > gunSay && <button className="btn block" style={{ marginTop: 10 }} onClick={() => setGunSay(gunSay + 20)}>Daha eski aşılar</button>}
      </Card>

      <Card title="Tedavi geçmişi" icon={Syringe}>
        {tedaviler.length ? <div className="glist">{tedaviler.slice(0, 30).map(({ a, t }) => (
          <button key={t.id} className="grow" onClick={() => nav('/hayvanlar/' + a.id)}><span className="g1"><b>{t.ilac}</b><small className="num">{fmtDs(t.baslangic)}</small></span>
            <span className="g2"><small>{etiket(a)}{t.notlar ? ' • ' + t.notlar : ''}</small></span><ChevronRight aria-hidden className="chev" /></button>
        ))}</div> : <p className="muted" style={{ margin: 0 }}>Tedavi kaydı yok. Hayvanın sayfasından veya yukarıdaki "Tedavi gir" ile eklenir.</p>}
      </Card>
      </div>
      </div>

      {asiForm && <AsiFormu turId0={asiForm.turId} ids0={asiForm.ids} kapat={() => { setAsiForm(null); if (sp.get('asi')) setSp({}, { replace: true }); }} />}
      {turForm && <AsiTuruFormu t={turForm === 'yeni' || turForm === 'oner' ? null : turForm} oner={turForm === 'oner'} kapat={() => setTurForm(null)} />}
      {tedaviSec && <BottomSheet open title="Tedavi – hayvan seçin" onClose={() => setTedaviSec(false)}>
        <TekHayvanSec hayvanlar={aktif} sec={(a) => { setTedaviSec(false); setTedaviHayvan(a); }} />
      </BottomSheet>}
      {tedaviHayvan && <TedaviFormu a={tedaviHayvan} kapat={() => setTedaviHayvan(null)} />}
    </>
  );

}

/* ---------- Tek hayvan seçimi (tedavi için) ---------- */
function TekHayvanSec({ hayvanlar, sec }: { hayvanlar: Hayvan[]; sec: (a: Hayvan) => void }) {
  const [q, setQ] = useState('');
  const L = hayvanlar.filter((a) => aramaEslesir(q, a.kupe, a.isim));
  return (
    <div className="form">
      <input className="inp" type="search" placeholder="Küpe no veya isim" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Hayvan ara" data-autofocus />
      <div className="glist">{L.slice(0, 60).map((a) => (
        <button key={a.id} className="grow" onClick={() => sec(a)}><span className="g1"><b>{kupeKisa(a.kupe)}</b><small>{a.isim || '—'}</small></span><span className="g2"><small>{kategori(a)}</small></span><ChevronRight aria-hidden className="chev" /></button>
      ))}</div>
    </div>
  );
}

/* ---------- Toplu aşı kaydı ---------- */
export function AsiFormu({ turId0, ids0, kapat }: { turId0?: string; ids0?: string[]; kapat: () => void }) {
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const T = today();
  // Sürüm 4.48 (dış test raporu 6, H12): işletmenin listesinde olmayan yaygın aşılar (şap, brusella, LSD…) "Önerilen" olarak seçilebilir;
  // kaydedince aşı türü de işletmenin listesine eklenir, sonraki aşı tarihi önerilen aralıkla gelir.
  const kendi = veri.asiTurleri.filter((t) => t.aktif);
  const varAd = new Set(veri.asiTurleri.map((t) => t.ad.toLocaleLowerCase('tr-TR')));
  const oneriler: AsiTuru[] = ONERILEN_ASILAR.filter((o) => !varAd.has(o.ad.toLocaleLowerCase('tr-TR'))).map((o, i) => ({ ...o, id: 'oneri:' + i, aktif: true }));
  const turler = [...kendi, ...oneriler];
  const [turId, setTurId] = useState<string>(turId0 ?? turler[0]?.id ?? '');
  const tur = turler.find((t) => t.id === turId);
  const [ad, setAd] = useState('');
  const [tarih, setTarih] = useState(T);
  const [sonraki, setSonraki] = useState<Date | null>(() => (tur ? sonrakiTarih(tur, T) ?? null : null));
  const sonUygulayan = veri.asilar[0]?.uygulayan ?? '';
  const [doz, setDoz] = useState(''); const [lot, setLot] = useState(''); const [uyg, setUyg] = useState(sonUygulayan); const [not, setNot] = useState('');
  const aday = veri.hayvanlar.filter((a) => a.yasam === 'Aktif' && (!tur || uygunMu(tur, a, T)));
  const [secili, setSecili] = useState<string[]>(ids0 ?? []);
  const [hatalar, setHatalar] = useState<Record<string, string>>({});
  const [k, setK] = useState(false);
  const turSec = (id: string) => {
    setTurId(id);
    const t = turler.find((x) => x.id === id);
    setSonraki(t ? sonrakiTarih(t, tarih) ?? null : null);
    if (t) setSecili((s) => s.filter((h) => { const a = veri.hayvanlar.find((x) => x.id === h); return a && uygunMu(t, a, T); }));
  };
  const durum = (a: Hayvan) => (tur ? asiDurumu(veri.asilar, a, tur, T) : null);
  // Sürüm 5.20: "Zamanı gelenler" sayfadaki sayıyla aynıdır; hiç aşılanmamışlar ayrı düğmede (önce ikisi birlikte seçiliyordu)
  const zamani = tur ? aday.filter((a) => ['gecikti', 'yaklasiyor'].includes(durum(a)!.durum)).map((a) => a.id) : [];
  const hicYok = tur ? aday.filter((a) => durum(a)!.durum === 'yok').map((a) => a.id) : [];

  const kaydet = async () => {
    const h: Record<string, string> = {};
    const asiAdi = tur ? tur.ad : ad.trim();
    if (!asiAdi) h.ad = 'Aşının adını yazın.';
    if (!secili.length) h.secim = 'En az bir hayvan seçin.';
    if (tarih > T) h.tarih = 'İleri bir tarihe aşı girilemez.';
    if (sonraki && sonraki <= tarih) h.sonraki = 'Sonraki tarih, uygulama tarihinden sonra olmalı.';
    setHatalar(h);
    if (Object.keys(h).length) return;
    setK(true);
    const oneri = tur?.id.startsWith('oneri:');
    if (oneri && tur) { const { id: _id, ...o } = tur; void _id; const e0 = await y.onerilenAsilariEkle([o]); if (e0) { setK(false); setHatalar({ genel: e0 }); return; } }
    const e = await y.asiKaydet({ turId: oneri ? undefined : tur?.id, ad: asiAdi, tarih, hayvanIds: secili, doz, lot, uygulayan: uyg, sonraki: sonraki ?? undefined, notlar: not });
    setK(false);
    if (e) { setHatalar({ genel: e }); return; }
    toast(`${asiAdi}: ${secili.length} hayvana aşı kaydedildi`);
    kapat();
  };

  return (
    <BottomSheet open title="Aşı kaydet" onClose={kapat}>
      <div className="form">
        <Alan etiket="Aşı" id="asi-tur">
          <select id="asi-tur" className="inp" value={turId} onChange={(e) => turSec(e.target.value)}>
            {kendi.length > 0 && <optgroup label="Aşı listem">{kendi.map((t) => <option key={t.id} value={t.id}>{t.ad} ({tekrarMetni(t)})</option>)}</optgroup>}
            {oneriler.length > 0 && <optgroup label="Yaygın aşılar (seçince listenize eklenir)">{oneriler.map((t) => <option key={t.id} value={t.id}>{t.ad} ({tekrarMetni(t)})</option>)}</optgroup>}
            <option value="">Listede yok – adını yazacağım</option>
          </select>
        </Alan>
        {!tur && <MetinAlani etiket="Aşının adı" deger={ad} onChange={setAd} hata={hatalar.ad} yerTutucu="Ör. Clostridium (enterotoksemi)" />}
        <div className="grid2">
          <TarihAlani etiket="Uygulama tarihi" deger={tarih} onChange={(d) => { setTarih(d); if (tur) setSonraki(sonrakiTarih(tur, d) ?? null); }} hata={hatalar.tarih} />
          {sonraki ? <TarihAlani etiket="Sonraki aşı" deger={sonraki} onChange={setSonraki} max={null} hata={hatalar.sonraki} ipucu={tur?.tekrarGun ? `${tekrarMetni(tur)}; değiştirebilirsiniz` : undefined} />
            : <Alan etiket="Sonraki aşı"><button type="button" className="btn" onClick={() => setSonraki(addDays(tarih, 180))}><Plus aria-hidden />Tarih ekle</button></Alan>}
        </div>
        {sonraki && !tur?.tekrarGun && <button type="button" className="linkbtn" style={{ alignSelf: 'flex-start' }} onClick={() => setSonraki(null)}>Sonraki tarih yok (tek sefer)</button>}
        <div className="grid2">
          <MetinAlani etiket="Doz (isteğe bağlı)" deger={doz} onChange={setDoz} yerTutucu="2 ml" />
          <MetinAlani etiket="Seri / lot no (isteğe bağlı)" deger={lot} onChange={setLot} />
        </div>
        <MetinAlani etiket="Uygulayan (veteriner / kişi)" deger={uyg} onChange={setUyg} yerTutucu="Vet. hekim adı" />
        <HayvanSecici hayvanlar={aday} secili={secili} onChange={setSecili}
          hizli={tur ? [...(zamani.length ? [{ ad: 'Zamanı gelenler', ids: zamani }] : []), ...(hicYok.length ? [{ ad: 'Hiç yapılmayanlar', ids: hicYok }] : []), { ad: 'Uygun olanların hepsi', ids: aday.map((a) => a.id) }] : [{ ad: 'Tüm aktif hayvanlar', ids: aday.map((a) => a.id) }]}
          ek={tur ? (a) => { const d = durum(a)!; return <Badge ton={TON[d.durum]}>{d.durum === 'gecikti' ? 'Gecikti' : d.durum === 'yaklasiyor' ? `${d.kalan} gün` : d.durum === 'yok' ? 'Yapılmadı' : d.son ? fmtDs(d.son.tarih) : 'Tamam'}</Badge>; } : undefined} />
        {hatalar.secim && <span className="err" role="alert"><CircleAlert aria-hidden />{hatalar.secim}</span>}
        <MetinAlani etiket="Not (isteğe bağlı)" deger={not} onChange={setNot} cokSatir />
        {hatalar.genel && <Note ton="danger" icon={CircleAlert}>{hatalar.genel}</Note>}
        <button className="btn primary block" onClick={kaydet} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : `Kaydet (${secili.length} hayvan)`}</button>
      </div>
    </BottomSheet>
  );
}

/* ---------- Aşı türü ekle / düzenle; önerilen liste ---------- */
function AsiTuruFormu({ t, oner, kapat }: { t: AsiTuru | null; oner: boolean; kapat: () => void }) {
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const [ad, setAd] = useState(t ? t.ad : '');
  const [tekrar, setTekrar] = useState(t && t.tekrarGun ? String(t.tekrarGun) : '');
  const [hat, setHat] = useState(t ? String(t.hatirlatmaGun) : '7');
  const [kim, setKim] = useState<AsiKimlere>(t ? t.kimlere : 'hepsi');
  const [not, setNot] = useState(t ? t.notlar ?? '' : '');
  const [aktif, setAktif] = useState(t ? t.aktif : true);
  const [hatalar, setHatalar] = useState<Record<string, string>>({});
  const [k, setK] = useState(false);
  if (oner) {
    const varOlan = new Set(veri.asiTurleri.map((x) => x.ad.toLocaleLowerCase('tr-TR')));
    return (
      <BottomSheet open title="Önerilen aşı listesi" onClose={kapat}>
        <div className="form">
          <Note icon={Info}>Bu liste yalnız başlangıç içindir. Aralıkları veterinerinizin programına göre sonra düzenleyin.</Note>
          <ul className="asi-oneri">{ONERILEN_ASILAR.map((o) => <li key={o.ad}><b>{o.ad}</b> – {tekrarMetni(o)} • {KIMLERE_AD[o.kimlere]}{o.notlar ? ` • ${o.notlar}` : ''}{varOlan.has(o.ad.toLocaleLowerCase('tr-TR')) ? ' (zaten var)' : ''}</li>)}</ul>
          <button className="btn primary block" disabled={k} onClick={async () => { setK(true); const e = await y.onerilenAsilariEkle(ONERILEN_ASILAR.map((o) => ({ ...o, aktif: true }))); setK(false); if (e) { setHatalar({ genel: e }); return; } toast('Önerilen aşılar eklendi'); kapat(); }}><ListPlus aria-hidden />Listeyi ekle</button>
          {hatalar.genel && <Note ton="danger" icon={CircleAlert}>{hatalar.genel}</Note>}
        </div>
      </BottomSheet>
    );
  }
  const kaydet = async () => {
    const h: Record<string, string> = {};
    const tg = tekrar.trim() ? Math.round(sayi(tekrar)) : undefined, hg = Math.round(sayi(hat, 7));
    if (!ad.trim()) h.ad = 'Aşının adını yazın.';
    if (tg !== undefined && (Number.isNaN(tg) || tg < 1 || tg > 1825)) h.tekrar = '1 ile 1825 gün arasında olmalı (boş = tek sefer).';
    if (Number.isNaN(hg) || hg < 0 || hg > 60) h.hat = '0 ile 60 gün arasında olmalı.';
    setHatalar(h);
    if (Object.keys(h).length) return;
    setK(true);
    const e = await y.asiTuruKaydet({ id: t?.id, ad, tekrarGun: tg, hatirlatmaGun: hg, kimlere: kim, notlar: not, aktif });
    setK(false);
    if (e) { setHatalar({ genel: e }); return; }
    toast(t ? 'Aşı türü güncellendi' : 'Aşı türü eklendi');
    kapat();
  };
  return (
    <BottomSheet open title={t ? 'Aşı türünü düzenle' : 'Aşı türü ekle'} onClose={kapat}>
      <div className="form">
        <MetinAlani etiket="Aşının adı" deger={ad} onChange={setAd} hata={hatalar.ad} otomatikOdak liste={ONERILEN_ASILAR.map((o) => o.ad)} />
        <div className="grid2">
          <SayiAlani etiket="Tekrar aralığı" birim="gün" deger={tekrar} onChange={setTekrar} hata={hatalar.tekrar} yerTutucu="Tek sefer" ipucu="6 ay = 180, 1 yıl = 365" />
          <SayiAlani etiket="Kaç gün önce hatırlat" birim="gün" deger={hat} onChange={setHat} hata={hatalar.hat} />
        </div>
        <Alan etiket="Kimlere yapılır" id="asi-kim">
          <select id="asi-kim" className="inp" value={kim} onChange={(e) => setKim(e.target.value as AsiKimlere)}>
            {(Object.keys(KIMLERE_AD) as AsiKimlere[]).map((k2) => <option key={k2} value={k2}>{KIMLERE_AD[k2]}</option>)}
          </select>
        </Alan>
        <MetinAlani etiket="Not (isteğe bağlı)" deger={not} onChange={setNot} />
        {t && <Anahtar etiket="Takipte" acik={aktif} onChange={setAktif} alt="Kapatılırsa takvimde ve hatırlatmalarda görünmez; eski kayıtlar silinmez." />}
        {hatalar.genel && <Note ton="danger" icon={CircleAlert}>{hatalar.genel}</Note>}
        <button className="btn primary block" onClick={kaydet} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </div>
    </BottomSheet>
  );
}

/* ---------- Hayvan kartında aşılar ---------- */
export function HayvanAsilari({ a }: { a: Hayvan }) {
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const T = today();
  const [form, setForm] = useState(false);
  const L = veri.asilar.filter((x) => x.hayvanId === a.id).sort((p, q) => q.tarih.getTime() - p.tarih.getTime());
  const durumlar = veri.asiTurleri.filter((t) => t.aktif && uygunMu(t, a, T)).map((t) => ({ t, ...asiDurumu(veri.asilar, a, t, T) })).filter((x) => x.durum !== 'tamam');
  const sahip = veri.isletme.rol === 'sahip';
  const ekYok = veri.kaynak === 'supabase' && !veri.asiEki;
  return (
    <Card title="Aşılar" icon={ShieldCheck} right={a.yasam === 'Aktif' && !ekYok ? <button className="btn sm" onClick={() => setForm(true)}><Plus aria-hidden />Aşı ekle</button> : undefined}>
      {ekYok ? <p className="muted" style={{ margin: 0 }}>{ASI_EK}</p> : <>
        {durumlar.length > 0 && <div className="asi-durum">{durumlar.map((x) => (
          <Badge key={x.t.id} ton={TON[x.durum]}>{x.t.ad}: {x.durum === 'gecikti' ? `${-x.kalan!} gün gecikti` : x.durum === 'yaklasiyor' ? `${x.kalan} gün kaldı` : 'yapılmadı'}</Badge>
        ))}</div>}
        {L.length ? <div className="glist">{L.map((x) => (
          <div key={x.id} className="grow statik"><span className="g1"><b>{x.ad}</b><small className="num">{fmtDs(x.tarih)}</small></span>
            <span className="g2"><small>{[x.doz, x.lot ? 'Lot ' + x.lot : '', x.uygulayan, x.sonraki ? 'Sonraki ' + fmtDs(x.sonraki) : ''].filter(Boolean).join(' • ')}</small></span>
            {sahip && <button className="icon-btn" aria-label={`${x.ad} kaydını sil`} onClick={async () => { if (!(await onayla('Bu aşı kaydı silinsin mi?'))) return; const e = await y.asiSil(x.id); toast(e ?? 'Aşı kaydı silindi'); }}><Trash2 aria-hidden /></button>}
          </div>
        ))}</div> : <p className="muted" style={{ margin: 0 }}>Aşı kaydı yok.</p>}
      </>}
      {form && <AsiFormu ids0={[a.id]} kapat={() => setForm(false)} />}
    </Card>
  );
}
