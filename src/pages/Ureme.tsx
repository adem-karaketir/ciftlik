/**
 * Üreme ve doğum sayfası (Bölüm 15; Sürüm 3.25): bugün yapılacaklar (gebelik kontrolü, kızgınlık izleme, doğum ve kuruya çıkarma),
 * gebelik takibi (seviye çubuğu), boş/tohumlanmış hayvanlar, buzağılar; toplu kızgınlık ve toplu tohumlama.
 * Uygulama veteriner ve tohumlama teknisyeninin değerlendirmesinin yerine geçmez.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Baby, CalendarHeart, Check, ChevronRight, CircleAlert, Eye, Heart, HeartPulse, Info, Milk, Stethoscope, X } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import { UREME_AYAR, kategori } from '../domain/hayvan';
import { ertelemeBitisi } from '../domain/dogum';
import { ayGun, buzagiDurumu, gebelikIlerleme, SUTTEN, uremeListeleri } from '../domain/ureme';
import { addDays, diffDays, fmtD, fmtDs, today } from '../lib/format';
import { BottomSheet } from '../components/BottomSheet';
import { MetinAlani, SayiAlani, TarihAlani, sayi } from '../components/form';
import { HayvanSecici } from '../components/HayvanSecici';
import { Badge, Card, EmptyState, Note, Segmented } from '../components/ui';
import { SayfaBanner } from '../components/Foto';
import type { Hayvan } from '../domain/types';

const etiket = (a: Hayvan) => a.kupe + (a.isim ? ` • ${a.isim}` : '');
type Sekme = 'bugun' | 'gebe' | 'bos' | 'buzagi';
const BELIRTILER = ['Binmeye izin veriyor', 'Diğerlerine biniyor', 'Berrak akıntı', 'Huzursuzluk', 'Böğürme', 'Süt düşüşü'];

export function Ureme() {
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const nav = useNavigate();
  const T = today();
  const S = UREME_AYAR;
  const [sp, setSp] = useSearchParams();
  const sekme = (['bugun', 'gebe', 'bos', 'buzagi'].includes(sp.get('s') ?? '') ? sp.get('s') : 'bugun') as Sekme;
  const setSekme = (s: Sekme) => setSp(s === 'bugun' ? {} : { s }, { replace: true });
  const [form, setForm] = useState<{ olay: 'kizginlik' | 'tohumlama'; ids?: string[] } | null>(null);
  const [isleniyor, setIsleniyor] = useState<string | null>(null);
  const L = useMemo(() => uremeListeleri(veri.hayvanlar, T, S), [veri.hayvanlar, T, S]);
  const dogumYakin = L.gebe.filter((x) => x.u.kalan <= 14);
  const kuruyaCik = L.gebe.filter((x) => x.a.lakt === 'Sağmal' && kategori(x.a, T) === 'İnek' && diffDays(T, x.u.kuru) <= 7);
  const buzagiIs = L.buzagilar.filter((a) => { const b = buzagiDurumu(a, T); return b.durum === 'zamani' || b.durum === 'gec' || b.durum === 'azalt' || b.kupeEksik; });
  const bugunSay = L.kontrol.length + L.izlenecek.length + dogumYakin.length + kuruyaCik.length + L.sorunlu.length;

  /** Tek dokunuşla olay (gebelik kontrolü sonucu, kuruya çıkardım) */
  const hizli = async (a: Hayvan, olay: 'gebelik_kontrol' | 'kuruya_cikarma', sonuc?: 'gebe' | 'gebe_degil') => {
    setIsleniyor(a.id + olay + (sonuc ?? ''));
    const e = await y.uremeEkle(a.id, { olay, tarih: T, sonuc });
    setIsleniyor(null);
    toast(e ?? (olay === 'kuruya_cikarma' ? `${a.isim || a.kupe} kuruya çıkarıldı` : sonuc === 'gebe' ? `${a.isim || a.kupe}: gebe kaydedildi` : `${a.isim || a.kupe}: gebe değil – ${S.dongu} gün sonra kızgınlık beklenir`));
  };
  const satir = (a: Hayvan, g1: ReactNode, sag?: ReactNode) => (
    <div key={a.id} className="ur-satir">
      <Link to={'/hayvanlar/' + a.id} className="ur-hayvan"><img src={a.foto} alt="" /><span className="g1"><b>{etiket(a)}</b>{g1}</span></Link>
      {sag && <span className="ur-dug">{sag}</span>}
    </div>
  );
  const sayilar = [
    { ad: 'Gebe', n: L.gebe.length, s: 'gebe' as Sekme }, { ad: 'Tohumlandı', n: L.tohum.length, s: 'bos' as Sekme }, { ad: 'Boş', n: L.bos.length, s: 'bos' as Sekme },
    { ad: 'Dinlenmede', n: L.dinlen.length, s: 'bos' as Sekme }, { ad: 'Genç düve', n: L.genc.length, s: 'bos' as Sekme }, { ad: 'Buzağı', n: L.buzagilar.length, s: 'buzagi' as Sekme },
  ];

  return (
    <>
      <SayfaBanner foto="hayvanlar" baslik="Üreme ve doğum" alt="Kızgınlık, tohumlama, gebelik, doğum ve buzağılar">
        <button className="btn primary sm" onClick={() => setForm({ olay: 'tohumlama', ids: L.izlenecek.filter((x) => x.u.durum === 'Boş').map((x) => x.a.id) })}><Heart aria-hidden />Tohumlama gir</button>
        <button className="btn sm" onClick={() => setForm({ olay: 'kizginlik' })}><Eye aria-hidden />Kızgınlık gir</button>
      </SayfaBanner>

      <div className="ur-sayilar" aria-label="Üreme durumu özeti">
        {sayilar.map((x) => <button key={x.ad} type="button" onClick={() => setSekme(x.s)}><b className="num">{x.n}</b><small>{x.ad}</small></button>)}
      </div>

      <div className="ur-sekme"><Segmented label="Üreme bölümleri" value={sekme} onChange={setSekme}
        options={[{ v: 'bugun', l: `Bugün${bugunSay ? ` (${bugunSay})` : ''}` }, { v: 'gebe', l: 'Gebeler' }, { v: 'bos', l: 'Boş / tohum' }, { v: 'buzagi', l: 'Buzağılar' }]} /></div>

      {sekme === 'bugun' && <div className="kolonlar">
        <div className="kolon">
          <Card title="Gebelik kontrolü" icon={Stethoscope}>
            {L.kontrol.length ? <div className="ur-liste">{L.kontrol.map(({ a, u }) => satir(a,
              <small>Tohumlamanın {u.gun}. günü{u.kontrol < 0 ? ` • kontrol ${-u.kontrol} gün gecikti` : u.kontrol > 0 ? ` • ${u.kontrol} gün sonra` : ' • bugün'}</small>,
              <>
                <button className="btn sm primary" disabled={!!isleniyor} onClick={() => hizli(a, 'gebelik_kontrol', 'gebe')} aria-label={`${etiket(a)}: gebe`}><Check aria-hidden />Gebe</button>
                <button className="btn sm" disabled={!!isleniyor} onClick={() => hizli(a, 'gebelik_kontrol', 'gebe_degil')} aria-label={`${etiket(a)}: gebe değil`}><X aria-hidden />Gebe değil</button>
              </>))}</div>
              : <p className="muted ur-bos">Kontrol zamanı gelen hayvan yok.</p>}
            <small className="muted">Tohumlamadan {S.kontrolGun} gün sonra veteriner muayenesi veya ultrasonla. "Gebe değil" seçilirse hayvan boşa döner ve kızgınlık takibi başlar.</small>
          </Card>

          <Card title="Bugün kızgınlık izlenecekler" icon={Eye}>
            {L.izlenecek.length ? <div className="ur-liste">{L.izlenecek.map(({ a, u }) => satir(a,
              <small>{u.durum === 'Tohumlandı' ? `Tohumlamanın ${u.gun}. günü – kızgınlık görülürse tohumlama tutmamış olabilir` : `Beklenen kızgınlık dönemi • ${u.n ? `${u.n + 1}. tohumlama olur` : 'ilk tohumlama'}`}</small>,
              <>
                <button className="btn sm" onClick={() => setForm({ olay: 'kizginlik', ids: [a.id] })} aria-label={`${etiket(a)}: kızgınlık gördüm`}><Eye aria-hidden />Gördüm</button>
                <button className="btn sm primary" onClick={() => setForm({ olay: 'tohumlama', ids: [a.id] })} aria-label={`${etiket(a)}: tohumla`}><Heart aria-hidden />Tohumla</button>
              </>))}</div>
              : <p className="muted ur-bos">Bugün kızgınlık penceresinde hayvan yok.</p>}
            <small className="muted">Döngü {S.dongu} gün; son kızgınlık veya tohumlamanın 18–24. günleri izlenir.</small>
          </Card>

          {L.sorunlu.length > 0 && <Card title="Veterinere gösterilecekler" icon={CircleAlert}>
            <div className="ur-liste">{L.sorunlu.map(({ a, u }) => satir(a, <small>{u.n} tohumlamada gebe kalmadı • {u.bos} gündür boş</small>, <Badge ton="danger">Sorunlu</Badge>))}</div>
            <small className="muted">Veteriner muayenesi hayvanın sayfasından "Veteriner muayenesi" olarak kaydedilince rozet kalkar.</small>
          </Card>}
        </div>

        <div className="kolon">
          <Card title="Doğumu yaklaşanlar" icon={Baby}>
            {dogumYakin.length ? <div className="ur-liste">{dogumYakin.map(({ a, u }) => satir(a,
              <small className={u.kalan < 0 ? 'ur-kirmizi' : ''}>{u.kalan < 0 ? `Doğum ${-u.kalan} gün gecikti` : u.kalan === 0 ? 'Doğum bugün bekleniyor' : `Doğuma ${u.kalan} gün • ${fmtDs(u.dogum)}`}{(() => { const e = ertelemeBitisi(a, T); return e ? ` • henüz doğmadı, ${fmtDs(e)} tarihine ertelendi` : ''; })()}</small>,
              <button className="btn sm primary" onClick={() => nav(`/hayvanlar/${a.id}?islem=dogum`)} aria-label={`${etiket(a)}: doğum kaydet`}><Baby aria-hidden />Doğum kaydet</button>))}</div>
              : <p className="muted ur-bos">Önümüzdeki 14 günde beklenen doğum yok.</p>}
          </Card>

          <Card title="Kuruya çıkarılacaklar" icon={Milk}>
            {kuruyaCik.length ? <div className="ur-liste">{kuruyaCik.map(({ a, u }) => { const g = diffDays(T, u.kuru); return satir(a,
              <small className={g < 0 ? 'ur-kirmizi' : ''}>{g < 0 ? `Kuruya çıkarma ${-g} gün geçti` : g === 0 ? 'Bugün kuruya çıkar' : `${g} gün sonra (${fmtDs(u.kuru)})`} • doğum {fmtDs(u.dogum)}</small>,
              <button className="btn sm" disabled={!!isleniyor} onClick={() => hizli(a, 'kuruya_cikarma')} aria-label={`${etiket(a)}: kuruya çıkardım`}><Check aria-hidden />Kuruya çıkardım</button>); })}</div>
              : <p className="muted ur-bos">Bu hafta kuruya çıkarılacak inek yok.</p>}
            <small className="muted">Doğumdan {S.kuruOnce} gün önce. Kuruya çıkan inek sağmal sayısından düşer.</small>
          </Card>

          {buzagiIs.length > 0 && <Card title="Buzağı işleri" icon={Baby} right={<button className="btn sm ghost" onClick={() => setSekme('buzagi')}>Tümü<ChevronRight aria-hidden /></button>}>
            <div className="ur-liste">{buzagiIs.map((a) => { const b = buzagiDurumu(a, T); return satir(a, <small>{b.gun} günlük • {BUZ_AD[b.durum]}{b.kupeEksik ? ' • küpe eksik' : ''}</small>); })}</div>
          </Card>}
        </div>
      </div>}

      {sekme === 'gebe' && <Card title={`Gebeler (${L.gebe.length})`} icon={HeartPulse}>
        {L.gebe.length ? <div className="ur-liste">{L.gebe.map(({ a }) => { const t = a.ureme && a.ureme.d === 'gebe' ? a.ureme : null; if (!t) return null; return <GebelikSatiri key={a.id} a={a} tohum={t.t} baba={t.baba} />; })}</div>
          : <EmptyState icon={HeartPulse} title="Gebe hayvan yok" text="Gebelik kontrolünde 'Gebe' kaydedilen hayvanlar burada, doğum tarihine göre sıralanır." />}
      </Card>}

      {sekme === 'bos' && <div className="kolonlar">
        <div className="kolon">
          <Card title={`Boş – tohumlamaya hazır (${L.bos.length})`} icon={Heart} right={L.bos.length ? <button className="btn sm" onClick={() => setForm({ olay: 'tohumlama', ids: L.bos.filter((x) => x.u.pencereAcik && !x.u.sorunlu).map((x) => x.a.id) })}>Toplu tohumla</button> : undefined}>
            {L.bos.length ? <div className="ur-liste">{L.bos.map(({ a, u }) => satir(a,
              <small>{u.bos} gündür boş{u.n ? ` • ${u.n} tohumlama tutmadı` : ''}{u.pencereKalan != null && !u.pencereAcik ? ` • kızgınlık ${u.pencereKalan} gün sonra` : ''}</small>,
              u.sorunlu ? <Badge ton="danger">Sorunlu</Badge> : u.pencereAcik ? <Badge ton="warn">Kızgınlık dönemi</Badge> : u.bos > 120 ? <Badge ton="warn">Uzun boş</Badge> : undefined))}</div>
              : <p className="muted ur-bos">Boş hayvan yok.</p>}
          </Card>
          <Card title={`Tohumlananlar (${L.tohum.length})`} icon={CalendarHeart}>
            {L.tohum.length ? <div className="ur-liste">{L.tohum.map(({ a, u }) => satir(a,
              <small>{fmtDs(addDays(T, -u.gun))} • {u.gun}. gün • {u.kontrol > 0 ? `kontrole ${u.kontrol} gün` : 'kontrol zamanı'}</small>,
              u.tekrar ? <Badge ton="warn">Kızgınlık kontrolü</Badge> : undefined))}</div>
              : <p className="muted ur-bos">Kontrol bekleyen tohumlama yok.</p>}
          </Card>
        </div>
        <div className="kolon">
          <Card title={`Dinlenmede (${L.dinlen.length})`} icon={Info}>
            {L.dinlen.length ? <div className="ur-liste">{L.dinlen.map(({ a, u }) => satir(a, <small>Doğum sonrası • {u.kalan} gün kaldı</small>))}</div>
              : <p className="muted ur-bos">Doğum sonrası dinlenmede hayvan yok.</p>}
            <small className="muted">Doğumdan sonra {S.dinlenme} gün beklenir; süre dolunca kızgınlık takibine geçer.</small>
          </Card>
          <Card title={`Genç düveler (${L.genc.length})`} icon={Info}>
            {L.genc.length ? <div className="ur-liste">{L.genc.map(({ a, u }) => satir(a, <small>Tohumlama yaşına ({S.tohumYasAy} ay) {u.kalan} gün</small>))}</div>
              : <p className="muted ur-bos">Tohumlama yaşına gelmemiş düve yok.</p>}
          </Card>
        </div>
      </div>}

      {sekme === 'buzagi' && <Card title={`Buzağılar (${L.buzagilar.length})`} icon={Baby}>
        {L.buzagilar.length ? <div className="ur-liste">{L.buzagilar.map((a) => { const b = buzagiDurumu(a, T); return (
          <div key={a.id} className="ur-satir ur-gebe">
            <Link to={'/hayvanlar/' + a.id} className="ur-hayvan"><img src={a.foto} alt="" /><span className="g1"><b>{etiket(a)}</b>
              <small>{fmtD(a.dob)} • {b.gun} günlük • {a.cins === 'D' ? 'Dişi' : 'Erkek'}{a.sutKesildi ? ` • sütten kesildi ${fmtDs(a.sutKesildi)}` : b.hedefKalan > 0 ? ` • sütten kesmeye ${b.hedefKalan} gün` : ''}</small></span></Link>
            <span className="ur-dug"><Badge ton={BUZ_TON[b.durum]}>{BUZ_AD[b.durum]}</Badge>{b.kupeEksik && <Badge ton="warn">Küpe eksik</Badge>}</span>
            {!a.sutKesildi && <Cubuk oran={b.gun / SUTTEN.gec} ton={b.durum === 'gec' ? 'danger' : b.durum === 'zamani' ? 'warn' : 'ok'}
              taslar={[{ gun: SUTTEN.enErken, ad: 'En erken' }, { gun: SUTTEN.azalt, ad: 'Sütü azalt' }, { gun: SUTTEN.hedef, ad: 'Hedef' }]} toplam={SUTTEN.gec} />}
          </div>); })}</div>
          : <EmptyState icon={Baby} title="Buzağı yok" text="Doğum kaydıyla eklenen buzağılar burada görünür." />}
        <small className="muted">Sütten kesme kararı yaştan çok yem tüketimine göre verilir: en az 6 haftalık ve 3 gün üst üste günde yaklaşık 1 kg buzağı başlangıç yemi. Uygulama yalnız hatırlatır.</small>
      </Card>}

      {form && <TopluUremeFormu olay0={form.olay} ids0={form.ids} kapat={() => setForm(null)} />}
    </>
  );
}

const BUZ_AD = { emziriliyor: 'Süt içiyor', azalt: 'Sütü azalt', zamani: 'Sütten kesme zamanı', gec: 'Sütten kesme gecikti', kesildi: 'Sütten kesildi' } as const;
const BUZ_TON = { emziriliyor: 'neutral', azalt: 'info', zamani: 'warn', gec: 'danger', kesildi: 'ok' } as const;

/** Süre çubuğu: kilometre taşları işaretli */
function Cubuk({ oran, ton, taslar, toplam }: { oran: number; ton: 'ok' | 'warn' | 'danger'; taslar: { gun: number; ad: string }[]; toplam: number }) {
  return (
    <div className={`ur-cubuk ton-${ton}`} role="img" aria-label={`%${Math.round(Math.min(1, oran) * 100)} doldu`}>
      <span className="ur-dolan" style={{ width: `${Math.min(100, Math.max(0, oran * 100))}%` }} />
      {taslar.map((t) => <i key={t.ad} title={`${t.gun}. gün: ${t.ad}`} style={{ left: `${(t.gun / toplam) * 100}%` }} />)}
    </div>
  );
}

function GebelikSatiri({ a, tohum, baba }: { a: Hayvan; tohum: Date; baba?: string }) {
  const g = gebelikIlerleme(tohum);
  return (
    <div className="ur-satir ur-gebe">
      <Link to={'/hayvanlar/' + a.id} className="ur-hayvan"><img src={a.foto} alt="" /><span className="g1"><b>{etiket(a)}</b>
        <small>Tohumlama {fmtDs(tohum)}{baba ? ` • ${baba}` : ''} • doğum <b>{fmtD(g.dogum)}</b></small></span></Link>
      <span className="ur-dug">{g.kalanGun < 0 ? <Badge ton="danger">Doğum {-g.kalanGun} gün gecikti</Badge> : <Badge ton={g.ton === 'warn' ? 'warn' : 'ok'}>{g.gun}. gün</Badge>}</span>
      <Cubuk oran={g.oran} ton={g.ton} taslar={g.taslar} toplam={g.toplam} />
      <small className="ur-sure"><span>Dolan: <b>{ayGun(g.dolan)}</b> ({g.gun} gün)</span><span>Kalan: <b>{g.kalanGun < 0 ? '—' : ayGun(g.kalan)}</b> ({Math.max(0, g.kalanGun)} gün)</span></small>
    </div>
  );
}

/* ---------- Toplu kızgınlık / tohumlama (Bölüm 15.3–15.4) ---------- */
function TopluUremeFormu({ olay0, ids0, kapat }: { olay0: 'kizginlik' | 'tohumlama'; ids0?: string[]; kapat: () => void }) {
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const T = today();
  const [olay, setOlay] = useState(olay0);
  const [tarih, setTarih] = useState(T);
  const [yontem, setYontem] = useState<'suni' | 'dogal'>('suni');
  const [boga, setBoga] = useState('');
  const [uygulayan, setUygulayan] = useState('');
  const [belirti, setBelirti] = useState<string[]>([]);
  const [not, setNot] = useState('');
  const [secili, setSecili] = useState<string[]>(ids0 ?? []);
  const [hata, setHata] = useState('');
  const [k, setK] = useState(false);
  const [kizginlikTamam, setKizginlikTamam] = useState(false);
  const [maliyet, setMaliyet] = useState('');
  const L = useMemo(() => uremeListeleri(veri.hayvanlar, T), [veri.hayvanlar, T]);
  // Gebe hayvanlar listede yok; genç düveler tohumlanmaz
  const aday = L.tumu.filter((x) => x.u.durum !== 'Gebe' && (olay === 'kizginlik' || x.u.durum !== 'Genç')).map((x) => x.a);
  const durum = new Map(L.tumu.map((x) => [x.a.id, x.u]));
  const bogalar = useMemo(() => {
    const S = new Set<string>();
    for (const a of veri.hayvanlar) { for (const o of a.olaylar ?? []) if (o.boga) S.add(o.boga); if (a.ureme && 'baba' in a.ureme && a.ureme.baba) S.add(a.ureme.baba); }
    for (const a of veri.hayvanlar) if (a.cins === 'E' && a.yasam === 'Aktif' && kategori(a, T) === 'Tosun') S.add(`${a.kupe}${a.isim ? ' ' + a.isim : ''} (işletme)`);
    return [...S];
  }, [veri.hayvanlar, T]);
  const izlenecek = L.izlenecek.filter((x) => x.u.durum === 'Boş').map((x) => x.a.id);
  const kaydet = async () => {
    setHata('');
    if (!secili.length) { setHata('En az bir hayvan seçin.'); return; }
    if (tarih > T) { setHata('İleri bir tarihe kayıt girilemez.'); return; }
    const m = olay === 'tohumlama' && maliyet.trim() ? sayi(maliyet) : undefined;
    if (m !== undefined && (Number.isNaN(m) || m <= 0)) { setHata('Masrafı TL olarak girin (ör. 850).'); return; }
    setK(true);
    const notlar = [olay === 'kizginlik' && belirti.length ? 'Belirtiler: ' + belirti.join(', ') : '', olay === 'tohumlama' && uygulayan.trim() ? 'Uygulayan: ' + uygulayan.trim() : '', not.trim()].filter(Boolean).join(' • ');
    const e = await y.uremeTopluEkle(secili, { olay, tarih, boga: olay === 'tohumlama' ? boga : undefined, yontem: olay === 'tohumlama' ? yontem : undefined, notlar, maliyet: m });
    setK(false);
    if (e) { setHata(e); return; }
    if (olay === 'kizginlik') {
      toast(`${secili.length} hayvana kızgınlık kaydedildi`);
      setKizginlikTamam(true); setOlay('tohumlama'); setNot(''); setBelirti([]);
      return;
    }
    toast(`${secili.length} tohumlama kaydedildi; gebelik kontrolü ${UREME_AYAR.kontrolGun} gün sonra hatırlatılacak`);
    kapat();
  };
  return (
    <BottomSheet open title={olay === 'kizginlik' ? 'Kızgınlık kaydı' : 'Tohumlama kaydı'} onClose={kapat}>
      <div className="form">
        {kizginlikTamam && <Note icon={Check}>Kızgınlık kaydedildi. Bu hayvanları tohumladıysanız aynı formdan tohumlamayı da girin; tohumlamadıysanız kapatın.</Note>}
        {!kizginlikTamam && <Segmented big label="Kayıt türü" value={olay} onChange={(v) => { setOlay(v); setHata(''); }} options={[{ v: 'tohumlama', l: 'Tohumlama' }, { v: 'kizginlik', l: 'Kızgınlık' }]} />}
        <TarihAlani etiket="Tarih" deger={tarih} onChange={setTarih} />
        {olay === 'kizginlik' ? (
          <div className="field"><span className="lbl">Görülen belirtiler (isteğe bağlı)</span>
            <div className="chips sar">{BELIRTILER.map((b) => <button key={b} type="button" className="chip" aria-pressed={belirti.includes(b)} onClick={() => setBelirti((x) => (x.includes(b) ? x.filter((z) => z !== b) : [...x, b]))}>{b}</button>)}</div></div>
        ) : <>
          <div className="field"><span className="lbl">Yöntem</span><Segmented big label="Tohumlama yöntemi" value={yontem} onChange={setYontem} options={[{ v: 'suni', l: 'Suni tohumlama' }, { v: 'dogal', l: 'Boğa (doğal aşım)' }]} /></div>
          <MetinAlani etiket={yontem === 'suni' ? 'Boğa / sperma kodu (isteğe bağlı)' : 'Boğa (isteğe bağlı)'} deger={boga} onChange={setBoga} liste={bogalar} yerTutucu={yontem === 'suni' ? 'Mogul (7HO2211)' : 'Küpe no veya ad'} />
          {yontem === 'suni' && <MetinAlani etiket="Uygulayan (teknisyen / veteriner)" deger={uygulayan} onChange={setUygulayan} />}
          {veri.isletme.rol !== 'personel' && <SayiAlani etiket="Hayvan başına masraf (isteğe bağlı)" birim="₺" deger={maliyet} onChange={setMaliyet} yerTutucu="850" ipucu="Her seçili hayvana ayrı tohumlama gideri yazılır." />}
          <Note icon={Info}>Gebelik kontrolü {fmtD(addDays(tarih, UREME_AYAR.kontrolGun))} civarı hatırlatılır; {UREME_AYAR.dongu - 3}–{UREME_AYAR.dongu + 3}. günlerde tekrar kızgınlık izlenir.</Note>
        </>}
        <HayvanSecici hayvanlar={aday} secili={secili} onChange={setSecili} etiket="Hayvanlar"
          hizli={[{ ad: 'Kızgınlık döneminde', ids: izlenecek }, ...(olay === 'tohumlama' ? [{ ad: 'Tüm boşlar', ids: L.bos.map((x) => x.a.id) }] : [])]}
          ek={(a) => { const u = durum.get(a.id); if (!u) return null;
            return u.durum === 'Boş' ? <Badge ton={u.sorunlu ? 'danger' : u.pencereAcik ? 'warn' : 'neutral'}>{u.sorunlu ? 'Sorunlu' : olay === 'tohumlama' ? `${u.n + 1}. tohumlama` : u.pencereAcik ? 'Dönemde' : 'Boş'}</Badge>
              : u.durum === 'Tohumlandı' ? <Badge ton="info">{u.gun}. gün</Badge> : <Badge>{u.durum}</Badge>; }} />
        <MetinAlani etiket="Not (isteğe bağlı)" deger={not} onChange={setNot} />
        {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
        <button className="btn primary block" onClick={kaydet} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : `${secili.length} ${olay === 'kizginlik' ? 'kızgınlık' : 'tohumlama'} kaydet`}</button>
        {kizginlikTamam && <button className="btn block" onClick={kapat}>Tohumlamadım, kapat</button>}
      </div>
    </BottomSheet>
  );
}
