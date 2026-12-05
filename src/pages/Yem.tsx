import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, ChevronRight, CircleAlert, ClipboardCheck, History, Info, Package, Pencil, Plus, ShoppingCart, Undo2, Utensils, Wheat } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import type { Veri } from '../data/kaynak';
import { yemGrubu, type YemGrubu } from '../domain/hayvan';
import { stokTahmini, type Seviye } from '../domain/stok';
import { fiyatTarihte } from '../domain/fiyat';
import { fmtD, fmtDs, nf, tl, today } from '../lib/format';
import { BottomSheet } from '../components/BottomSheet';
import { Alan, Anahtar, MetinAlani, SayiAlani, TarihAlani, sayi, yaz } from '../components/form';
import { Badge, Card, EmptyState, Note, Segmented, type Ton } from '../components/ui';
import { SayfaBanner } from '../components/Foto';
import type { FiyatKod, Yem as YemT, YemHareket } from '../domain/types';

export const GRUPLAR: YemGrubu[] = ['Sağmal İnek', 'Kuru İnek', 'Düve', 'Tosun', 'Dana', 'Buzağı'];
/** Yem türleri (Sürüm 3.39: kaba yem saman, silaj ve kuru ot olarak ayrıldı; eski "Kaba yem" kayıtları "Diğer kaba yem" olarak sürer) */
const YEM_GRUPLARI: { v: string; l: string; paket?: 'torba' | 'balya' | 'dokme' }[] = [
  { v: 'Süt yemi', l: 'Süt yemi' }, { v: 'Besi yemi', l: 'Besi yemi' }, { v: 'Buzağı yemi', l: 'Buzağı yemi' },
  { v: 'Saman', l: 'Saman (buğday, arpa…)', paket: 'balya' }, { v: 'Silaj', l: 'Silaj (mısır, ot…)', paket: 'dokme' },
  { v: 'Kuru ot / yonca', l: 'Kuru ot / yonca', paket: 'balya' }, { v: 'Kaba yem', l: 'Diğer kaba yem' },
  { v: 'Mineral / katkı', l: 'Mineral / katkı' }, { v: 'Diğer', l: 'Diğer' },
];
const FIYAT_KALEMI: { kod: FiyatKod; ad: string }[] = [{ kod: 'sutyem', ad: 'Süt yemi' }, { kod: 'besiyem', ad: 'Besi yemi' }, { kod: 'buzyem', ad: 'Buzağı yemi' }];
const SEVIYE_TON: Record<Seviye, Ton> = { Yeterli: 'ok', 'Sipariş planla': 'info', Kritik: 'warn', Acil: 'danger' };
const TUR_AD: Record<YemHareket['tur'], string> = { alim: 'Alım', duzeltme: 'Sayım düzeltmesi', fire: 'Fire', iade: 'İade', tuketim: 'Tüketim' };

/** kg, tam sayı değilse 1 ondalık */
const kgS = (n: number) => nf(n, Number.isInteger(Math.round(n * 10) / 10) ? 0 : 1);
/** "1.200 kg (24 torba)" */
const kgTorba = (kg: number, y: Pick<YemT, 'torbaKg' | 'balyaKg'>) =>
  `${kgS(kg)} kg` + (y.torbaKg ? ` (${nf(kg / y.torbaKg, kg / y.torbaKg < 10 && kg % y.torbaKg ? 1 : 0)} torba)` : y.balyaKg ? ` (${nf(kg / y.balyaKg)} balya)` : '');

/** Gruplardaki aktif hayvan sayısı ve her yemin günlük tüketimi (rasyon × hayvan sayısı) */
export function yemHesap(veri: Veri) {
  const sayi = Object.fromEntries(GRUPLAR.map((g) => [g, 0])) as Record<YemGrubu, number>;
  veri.hayvanlar.filter((a) => a.yasam === 'Aktif').forEach((a) => { sayi[yemGrubu(a)]++; });
  const gunluk: Record<string, number> = {};
  Object.entries(veri.rasyon).forEach(([g, kalem]) => {
    const n = sayi[g as YemGrubu] ?? 0;
    Object.entries(kalem).forEach(([id, kg]) => { gunluk[id] = (gunluk[id] ?? 0) + kg * n; });
  });
  return { sayi, gunluk };
}

export function Yem() {
  const { veri } = useVeri();
  const [sp, setSp] = useSearchParams();
  const yonetici = veri.isletme.rol !== 'personel';
  const [alim, setAlim] = useState<string | null>(null); // yem id ya da '' (seçilmemiş)
  const [detay, setDetay] = useState<string | null>(null);
  const [sayim, setSayim] = useState<string | null>(null);
  const [kart, setKart] = useState<YemT | 'yeni' | null>(null);
  const [rasyon, setRasyon] = useState<YemGrubu | null>(null);
  const [iptal, setIptal] = useState<YemHareket | null>(null);

  useEffect(() => {
    if (sp.get('ekle') === '1') { if (yonetici) setAlim(''); setSp({}, { replace: true }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp]);

  const { sayi: grupSayi, gunluk } = useMemo(() => yemHesap(veri), [veri]);
  const satirlar = veri.yemler.map((y) => ({ y, t: stokTahmini(Math.max(0, y.kg), gunluk[y.id] ?? 0) }));
  const uyarilar = satirlar.filter(({ t }) => !t.yok && (t.seviye === 'Acil' || t.seviye === 'Kritik'));
  const bitenler = satirlar.filter(({ y }) => y.kg < 0);
  const ad = (id: string) => veri.yemler.find((y) => y.id === id)?.ad ?? 'Silinmiş yem';
  const gunlukMaliyet = veri.yemler.reduce((t, y) => t + (gunluk[y.id] ?? 0) * y.ortKgFiyat, 0);

  return (
    <>
      <SayfaBanner foto="yem" baslik="Yem ve rasyon" alt="Stok, alım, rasyon ve günlük tüketim">
        {yonetici && <button className="btn primary sm" onClick={() => setAlim('')}><ShoppingCart aria-hidden />Yem alımı</button>}</SayfaBanner>

      {uyarilar.length > 0 && <Note ton={uyarilar.some(({ t }) => !t.yok && t.seviye === 'Acil') ? 'danger' : 'warn'} icon={CircleAlert}>
        <b>Yem azalıyor: </b>{uyarilar.map(({ y, t }) => `${y.ad} (${t.yok ? '' : nf(Math.floor(t.kalanGun))} gün)`).join(', ')}. Sipariş vermeyi unutmayın.</Note>}
      {bitenler.length > 0 && <Note ton="warn" icon={Info}>{bitenler.map(({ y }) => y.ad).join(', ')} stoğu hesapta eksiye düştü. Girilmemiş alım olabilir; stoğu sayıp düzeltin.</Note>}

      <div className="kolonlar">
      <div className="kolon">
      <Card title="Stok" icon={Package} right={yonetici ? <button className="linkbtn" onClick={() => setKart('yeni')}><Plus aria-hidden />Yem ekle</button> : undefined}>
        {veri.yemler.length ? (
          <div className="glist">
            {satirlar.map(({ y, t }) => (
              <button key={y.id} className="grow" onClick={() => setDetay(y.id)} aria-label={`${y.ad} ayrıntıları`}>
                <span className="g1"><b>{y.ad}</b><small>{t.yok ? 'Rasyonda yok' : `Günde ${kgS(t.gunluk)} kg`}</small></span>
                <span className="g2 num stok-kg"><b>{kgS(Math.max(0, y.kg))} kg</b><small>{y.torbaKg ? `${nf(Math.max(0, y.kg) / y.torbaKg, 1)} torba` : y.balyaKg ? `${nf(Math.max(0, y.kg) / y.balyaKg)} balya` : y.grup}</small></span>
                <span className="g3">{t.yok ? <Badge>—</Badge> : <Badge ton={SEVIYE_TON[t.seviye]}>{nf(Math.floor(t.kalanGun))} gün</Badge>}</span>
                <ChevronRight aria-hidden className="chev" />
              </button>
            ))}
          </div>
        ) : <EmptyState icon={Wheat} title="Henüz yem yok" text="Kullandığınız yemleri ekleyin; alım ve rasyonla stok kendiliğinden takip edilir."
            action={yonetici ? <button className="btn primary" onClick={() => setKart('yeni')}><Plus aria-hidden />Yem ekle</button> : undefined} />}
        <span className="muted" style={{ display: 'block', marginTop: 8 }}>Stok her gün rasyona göre kendiliğinden düşer. Kalan gün: stok ÷ günlük tüketim.</span>
      </Card>

      <Card title="Son yem hareketleri" icon={History} className="mob-2">
        {veri.yemHareket.length ? (
          <div className="glist">
            {veri.yemHareket.slice(0, 15).map((h) => (
              <div key={h.id} className={`grow statik ${h.iptal ? 'iptal' : ''}`}>
                <span className="g1"><b>{h.tersId ? 'İptal' : TUR_AD[h.tur]}</b><small className="num">{fmtDs(h.d)}</small></span>
                <span className="g2"><b>{ad(h.feedId)}</b><small className="num">{h.kg > 0 ? '+' : '−'}{kgS(Math.abs(h.kg))} kg{h.torba ? ` • ${nf(Math.abs(h.torba), 1)} torba` : ''}{h.tedarikci ? ` • ${h.tedarikci}` : ''}{h.iptal ? ' • iptal edildi' : ''}</small></span>
                <span className="g3 num">{yonetici && h.torba && h.torbaFiyat ? tl(h.torba * h.torbaFiyat, 0) : ''}</span>
                {yonetici && !h.isDemo && !h.iptal && !h.tersId && h.tur !== 'tuketim'
                  ? <button className="icon-btn kucuk" aria-label={`${fmtD(h.d)} ${ad(h.feedId)} kaydını iptal et`} onClick={() => setIptal(h)}><Undo2 aria-hidden /></button> : <span />}
              </div>
            ))}
          </div>
        ) : <EmptyState icon={History} title="Henüz alım yok" text="Yem aldığınızda ya da stok saydığınızda burada görünür." />}
      </Card>
      </div>

      <div className="kolon">
      <Card title="Rasyon (kg / baş / gün)" icon={Utensils} className="mob-1">
        <div className="glist">
          {GRUPLAR.map((g) => {
            const r = veri.rasyon[g] ?? {}, kalemler = Object.entries(r).filter(([, kg]) => kg > 0);
            const toplam = kalemler.reduce((t, [, kg]) => t + kg, 0);
            const Kap = yonetici ? 'button' : 'div';
            return (
              <Kap key={g} className={`grow ${yonetici ? '' : 'statik'}`} onClick={yonetici ? () => setRasyon(g) : undefined} aria-label={yonetici ? `${g} rasyonunu düzenle` : undefined}>
                <span className="g1"><b>{g}</b><small className="num">{grupSayi[g]} baş</small></span>
                <span className="g2">{kalemler.length
                  ? <><b className="num">{kgS(toplam)} kg/baş</b><small>{kalemler.map(([id, kg]) => `${ad(id)} ${kgS(kg)}`).join(' • ')}</small></>
                  : <span className="eksik">Rasyon yok{yonetici ? ' • Gir' : ''}</span>}</span>
                <span />
                {yonetici ? <ChevronRight aria-hidden className="chev" /> : <span />}
              </Kap>
            );
          })}
        </div>
        {yonetici && gunlukMaliyet > 0 && <div className="ozet num" style={{ marginTop: 10 }}><div><span>Günlük yem maliyeti (tahmini)</span><b>{tl(gunlukMaliyet, 0)}</b></div></div>}
      </Card>
      </div>
      </div>

      {alim !== null && <AlimFormu feedId0={alim} kapat={() => setAlim(null)} />}
      {detay && <YemDetay id={detay} gunluk={gunluk[detay] ?? 0} kapat={() => setDetay(null)}
        islem={(n) => { const id = detay; setDetay(null); if (n === 'alim') setAlim(id); else if (n === 'sayim') setSayim(id); else setKart(veri.yemler.find((y) => y.id === id) ?? null); }} />}
      {sayim && <SayimFormu id={sayim} kapat={() => setSayim(null)} />}
      {kart && <YemKartFormu y={kart === 'yeni' ? undefined : kart} kapat={() => setKart(null)} />}
      {rasyon && <RasyonFormu grup={rasyon} adet={grupSayi[rasyon]} kapat={() => setRasyon(null)} />}
      {iptal && <IptalOnay h={iptal} ad={ad(iptal.feedId)} kapat={() => setIptal(null)} />}
    </>
  );
}

/* ---------- Yem ayrıntısı ---------- */
function YemDetay({ id, gunluk, kapat, islem }: { id: string; gunluk: number; kapat: () => void; islem: (n: 'alim' | 'sayim' | 'duzenle') => void }) {
  const { veri } = useVeri();
  const y = veri.yemler.find((x) => x.id === id);
  if (!y) return null;
  const yonetici = veri.isletme.rol !== 'personel';
  const t = stokTahmini(Math.max(0, y.kg), gunluk);
  const fiyat = y.fiyatKod ? fiyatTarihte(veri.fiyatlar[y.fiyatKod], today()) : null;
  const hareket = veri.yemHareket.filter((h) => h.feedId === id).slice(0, 6);
  return (
    <BottomSheet open title={y.ad} onClose={kapat}>
      <div className="form">
        <div className="ozet num">
          <div><span>Stok</span><b>{kgTorba(Math.max(0, y.kg), y)}</b></div>
          {!t.yok && <>
            <div><span>Günlük tüketim</span><b>{kgS(t.gunluk)} kg</b></div>
            <div><span>Aylık tüketim</span><b>{kgTorba(t.aylik, y)}</b></div>
            <div><span>Kalan</span><b>{nf(Math.floor(t.kalanGun))} gün • {fmtD(t.bitis)}</b></div>
          </>}
          {yonetici && fiyat != null && <div><span>Liste fiyatı</span><b>{tl(fiyat, 0)} / torba</b></div>}
        </div>
        {t.yok ? <Note icon={Info}>Bu yem hiçbir grubun rasyonunda yok, stok kendiliğinden düşmez.</Note>
          : <Note ton={t.seviye === 'Yeterli' ? 'info' : t.seviye === 'Acil' ? 'danger' : 'warn'} icon={t.seviye === 'Yeterli' ? Check : CircleAlert}>
              <b>{t.seviye}.</b> {t.oneriKg > 0 ? <>30 günlük stok için yaklaşık <b className="num">{kgTorba(t.oneriKg, y)}</b> almanız önerilir.</> : 'Önümüzdeki 30 gün için yeterli.'}</Note>}
        {yonetici && <div className="grid2">
          <button className="btn primary" onClick={() => islem('alim')}><ShoppingCart aria-hidden />Alım gir</button>
          <button className="btn" onClick={() => islem('sayim')}><ClipboardCheck aria-hidden />Stok say</button>
        </div>}
        {yonetici && <button className="linkbtn" onClick={() => islem('duzenle')}><Pencil aria-hidden />Yem bilgilerini düzenle</button>}
        {hareket.length > 0 && <>
          <div className="lbl-ara">Son hareketler</div>
          <div className="glist">
            {hareket.map((h) => (
              <div key={h.id} className={`grow statik ${h.iptal ? 'iptal' : ''}`}>
                <span className="g1"><b>{h.tersId ? 'İptal' : TUR_AD[h.tur]}</b><small className="num">{fmtDs(h.d)}</small></span>
                <span className="g2 num"><b>{h.kg > 0 ? '+' : '−'}{kgS(Math.abs(h.kg))} kg</b><small>{h.tedarikci ?? h.not ?? ''}</small></span>
                <span /><span />
              </div>
            ))}
          </div>
        </>}
      </div>
    </BottomSheet>
  );
}

/* ---------- Yem alımı ---------- */
function AlimFormu({ feedId0, kapat }: { feedId0: string; kapat: () => void }) {
  const { veri, yaz: w } = useVeri();
  const { toast } = useApp();
  const [feedId, setFeedId] = useState(feedId0 || veri.yemler[0]?.id || '');
  const y = veri.yemler.find((x) => x.id === feedId);
  const [tarih, setTarih] = useState(today());
  const torbali = !!y?.torbaKg;
  const [birim, setBirim] = useState<'torba' | 'kg'>(torbali ? 'torba' : 'kg');
  const [miktar, setMiktar] = useState('');
  const listeFiyat = y?.fiyatKod ? fiyatTarihte(veri.fiyatlar[y.fiyatKod], tarih) : null;
  const fiyatOneri = (yy?: YemT, b = birim) => {
    if (!yy) return '';
    const lf = yy.fiyatKod ? fiyatTarihte(veri.fiyatlar[yy.fiyatKod], tarih) : null;
    if (b === 'torba') return lf ? yaz(lf, 2) : yy.ortKgFiyat && yy.torbaKg ? yaz(Math.round(yy.ortKgFiyat * yy.torbaKg), 2) : '';
    return yy.ortKgFiyat ? yaz(yy.ortKgFiyat, 2) : '';
  };
  const [fiyat, setFiyat] = useState(() => fiyatOneri(y));
  const [tedarikci, setTedarikci] = useState<'Kooperatif' | 'Diğer'>(y?.fiyatKod ? 'Kooperatif' : 'Diğer');
  const [listeyeYaz, setListeyeYaz] = useState(true);
  const [not, setNot] = useState('');
  const [hatalar, setHatalar] = useState<Record<string, string>>({});
  const [k, setK] = useState(false);

  const yemSec = (id: string) => {
    const yy = veri.yemler.find((x) => x.id === id);
    const b = yy?.torbaKg ? 'torba' : 'kg';
    setFeedId(id); setBirim(b); setFiyat(fiyatOneri(yy, b)); setTedarikci(yy?.fiyatKod ? 'Kooperatif' : 'Diğer'); setHatalar({});
  };
  const m = sayi(miktar, NaN), f = sayi(fiyat, NaN);
  const kg = birim === 'torba' && y?.torbaKg ? m * y.torbaKg : m;
  const tutar = !Number.isNaN(m) && !Number.isNaN(f) ? m * f : 0;
  const fiyatFarkli = birim === 'torba' && !!y?.fiyatKod && !Number.isNaN(f) && f > 0 && f !== listeFiyat;

  const kaydet = async () => {
    const h: Record<string, string> = {};
    if (!y) h.yem = 'Yem seçin.';
    if (Number.isNaN(m) || m <= 0) h.miktar = birim === 'torba' ? 'Kaç torba aldığınızı girin.' : 'Alınan miktarı kg olarak girin.';
    if (fiyat.trim() && (Number.isNaN(f) || f <= 0)) h.fiyat = 'Geçerli bir fiyat girin.';
    if (tedarikci === 'Kooperatif' && !(f > 0)) h.fiyat = 'Kooperatif alımında fiyat gerekli (cariye borç yazılacak).';
    if (birim === 'torba' && f > 20000) h.fiyat = 'Torba fiyatı çok yüksek görünüyor.';
    if (birim === 'kg' && f > 500) h.fiyat = 'Fiyat ₺/kg olarak girilmeli.';
    setHatalar(h);
    if (Object.keys(h).length || !y) return;
    setK(true);
    const e = await w.yemAlim({ feedId, tarih, kg, torba: birim === 'torba' ? m : undefined, torbaFiyat: birim === 'torba' && f > 0 ? f : undefined,
      kgFiyat: birim === 'kg' && f > 0 ? f : undefined, tedarikci, not, fiyatListesine: fiyatFarkli && listeyeYaz });
    setK(false);
    if (e) { setHatalar({ genel: e }); return; }
    toast(`${y.ad}: +${kgS(kg)} kg stoğa eklendi${tedarikci === 'Kooperatif' && veri.isletme.rol !== 'personel' ? `, cariye −${tl(tutar, 0)}` : ''}`);
    kapat();
  };

  if (!veri.yemler.length) return (
    <BottomSheet open title="Yem alımı" onClose={kapat}><Note icon={Info}>Önce Stok kartından "Yem ekle" ile yem tanımlayın.</Note></BottomSheet>
  );
  return (
    <BottomSheet open title="Yem alımı" onClose={kapat}>
      <div className="form">
        <Alan etiket="Yem" id="alim-yem" hata={hatalar.yem}>
          <select id="alim-yem" className="inp" value={feedId} onChange={(e) => yemSec(e.target.value)}>
            {veri.yemler.map((x) => <option key={x.id} value={x.id}>{x.ad}</option>)}
          </select>
        </Alan>
        <TarihAlani etiket="Alım tarihi" deger={tarih} onChange={setTarih} />
        {torbali && <Segmented big label="Birim" value={birim} onChange={(b) => { setBirim(b); setFiyat(fiyatOneri(y, b)); }} options={[{ v: 'torba', l: `Torba (${nf(y!.torbaKg!)} kg)` }, { v: 'kg', l: 'Kilogram' }]} />}
        <div className="grid2">
          <SayiAlani etiket={birim === 'torba' ? 'Torba sayısı' : 'Miktar'} birim={birim === 'torba' ? 'torba' : 'kg'} deger={miktar} onChange={setMiktar} hata={hatalar.miktar} otomatikOdak />
          <SayiAlani etiket={birim === 'torba' ? 'Torba fiyatı' : 'Kg fiyatı'} birim={birim === 'torba' ? '₺/torba' : '₺/kg'} deger={fiyat} onChange={setFiyat} hata={hatalar.fiyat}
            ipucu={birim === 'torba' && listeFiyat ? `Listede ₺${nf(listeFiyat, 0)}` : undefined} />
        </div>
        <Segmented big label="Nereden alındı" value={tedarikci} onChange={setTedarikci} options={[{ v: 'Kooperatif', l: 'Kooperatiften' }, { v: 'Diğer', l: 'Başka yerden' }]} />
        {fiyatFarkli && <Anahtar etiket="Fiyat listesini bu fiyatla güncelle" alt={`${y!.ad} torba fiyatı ${fmtDs(tarih)} itibarıyla ₺${nf(f, 0)} olur`} acik={listeyeYaz} onChange={setListeyeYaz} />}
        <div className="ozet num" aria-live="polite">
          <div><span>Stoğa girecek</span><b>{Number.isNaN(kg) ? '—' : `${kgS(kg)} kg`}</b></div>
          {tutar > 0 && <div><span>Tutar</span><b>{tl(tutar, 2)}</b></div>}
          {tedarikci === 'Kooperatif' && tutar > 0 && <div><span>Kooperatif carisi</span><b className="neg">−{tl(tutar, 0)}</b></div>}
        </div>
        {tedarikci === 'Kooperatif' && <span className="muted">Kaydedince tutar kooperatif carinize otomatik "yem borcu" olarak işlenir.</span>}
        <MetinAlani etiket="Not (isteğe bağlı)" deger={not} onChange={setNot} yerTutucu="Fatura no, satıcı…" />
        {hatalar.genel && <Note ton="danger" icon={CircleAlert}>{hatalar.genel}</Note>}
        <button className="btn primary block" onClick={kaydet} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : 'Alımı kaydet'}</button>
      </div>
    </BottomSheet>
  );
}

/* ---------- Stok sayımı ---------- */
function SayimFormu({ id, kapat }: { id: string; kapat: () => void }) {
  const { veri, yaz: w } = useVeri();
  const { toast } = useApp();
  const y = veri.yemler.find((x) => x.id === id)!;
  const [birim, setBirim] = useState<'torba' | 'kg'>(y.torbaKg ? 'torba' : 'kg');
  const [v, setV] = useState('');
  const [hata, setHata] = useState('');
  const [k, setK] = useState(false);
  const n = sayi(v, NaN), kg = birim === 'torba' && y.torbaKg ? n * y.torbaKg : n;
  const kaydet = async () => {
    if (Number.isNaN(n) || n < 0) { setHata('Depodaki miktarı girin.'); return; }
    setK(true);
    const e = await w.yemSayim(id, kg);
    setK(false);
    if (e) { setHata(e); return; }
    toast(`${y.ad} stoğu ${kgS(kg)} kg olarak düzeltildi`);
    kapat();
  };
  return (
    <BottomSheet open title={`${y.ad} – stok sayımı`} onClose={kapat}>
      <div className="form">
        <div className="ozet num"><div><span>Kayıttaki stok</span><b>{kgTorba(y.kg, y)}</b></div></div>
        {y.torbaKg && <Segmented label="Birim" value={birim} onChange={setBirim} options={[{ v: 'torba', l: 'Torba' }, { v: 'kg', l: 'Kilogram' }]} />}
        <SayiAlani etiket="Depoda şu an ne kadar var?" birim={birim === 'torba' ? 'torba' : 'kg'} deger={v} onChange={(x) => { setV(x); setHata(''); }} hata={hata} otomatikOdak
          ipucu="Saydığınız miktar. Aradaki fark düzeltme olarak kaydedilir; bundan sonraki tüketim bu rakamdan düşer." />
        {!Number.isNaN(kg) && v.trim() !== '' && <div className="ozet num"><div><span>Fark</span><b className={kg - y.kg < 0 ? 'neg' : 'pos'}>{kg - y.kg >= 0 ? '+' : '−'}{kgS(Math.abs(kg - y.kg))} kg</b></div></div>}
        <button className="btn primary block" onClick={kaydet} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </div>
    </BottomSheet>
  );
}

/* ---------- Yem ekle / düzenle ---------- */
function YemKartFormu({ y, kapat }: { y?: YemT; kapat: () => void }) {
  const { yaz: w } = useVeri();
  const { toast } = useApp();
  const [f, setF] = useState({ ad: y?.ad ?? '', grup: y?.grup ?? 'Süt yemi', torba: yaz(y?.torbaKg ?? (y ? null : 50)), balya: yaz(y?.balyaKg ?? null),
    fiyatKod: (y ? y.fiyatKod ?? '' : 'sutyem') as FiyatKod | '', min: yaz(y?.minStokKg ?? null), paket: y ? (y.torbaKg ? 'torba' : y.balyaKg ? 'balya' : 'dokme') : 'torba' });
  const [hatalar, setHatalar] = useState<Record<string, string>>({});
  const [k, setK] = useState(false);
  const set = (key: keyof typeof f) => (v: string) => setF({ ...f, [key]: v });
  const grupSec = (g: string) => {
    const kod = g === 'Süt yemi' ? 'sutyem' : g === 'Besi yemi' ? 'besiyem' : g === 'Buzağı yemi' ? 'buzyem' : '';
    const paket = kod ? 'torba' : YEM_GRUPLARI.find((x) => x.v === g)?.paket ?? f.paket;
    setF({ ...f, grup: g, fiyatKod: kod as FiyatKod | '', paket, torba: paket === 'torba' && !f.torba ? '50' : f.torba, balya: paket === 'balya' && !f.balya ? (g === 'Saman' ? '20' : '25') : f.balya });
  };
  const kaydet = async () => {
    const h: Record<string, string> = {};
    const torba = sayi(f.torba, NaN), balya = sayi(f.balya, NaN), min = sayi(f.min, NaN);
    if (!f.ad.trim()) h.ad = 'Yemin adını girin.';
    if (f.paket === 'torba' && !(torba > 0 && torba <= 1000)) h.torba = 'Bir torbanın kaç kg olduğunu girin.';
    if (f.paket === 'balya' && !(balya > 0 && balya <= 2000)) h.balya = 'Bir balyanın kaç kg olduğunu girin.';
    if (f.min.trim() && !(min >= 0)) h.min = 'Geçerli bir sayı girin.';
    setHatalar(h);
    if (Object.keys(h).length) return;
    setK(true);
    const e = await w.yemKartKaydet({ ad: f.ad, grup: f.grup, torbaKg: f.paket === 'torba' ? torba : undefined, balyaKg: f.paket === 'balya' ? balya : undefined,
      fiyatKod: f.fiyatKod || undefined, minStokKg: f.min.trim() ? min : undefined }, y?.id);
    setK(false);
    if (e) { setHatalar({ genel: e }); return; }
    toast(y ? 'Yem bilgileri güncellendi' : `${f.ad.trim()} eklendi. Şimdi alım veya stok sayımı girebilirsiniz.`);
    kapat();
  };
  return (
    <BottomSheet open title={y ? 'Yemi düzenle' : 'Yem ekle'} onClose={kapat}>
      <div className="form">
        <MetinAlani etiket="Yemin adı" deger={f.ad} onChange={set('ad')} hata={hatalar.ad} yerTutucu="Ör. Süt yemi 19 HP, Mısır silajı" otomatikOdak />
        <Alan etiket="Türü" id="yem-grup">
          <select id="yem-grup" className="inp" value={f.grup} onChange={(e) => grupSec(e.target.value)}>
            {YEM_GRUPLARI.map((g) => <option key={g.v} value={g.v}>{g.l}</option>)}
            {!YEM_GRUPLARI.some((g) => g.v === f.grup) && <option value={f.grup}>{f.grup}</option>}
          </select>
        </Alan>
        <Segmented big label="Nasıl alınıyor" value={f.paket} onChange={set('paket')} options={[{ v: 'torba', l: 'Torba' }, { v: 'balya', l: 'Balya' }, { v: 'dokme', l: 'Dökme (kg)' }]} />
        {f.paket === 'torba' && <SayiAlani etiket="Bir torba" birim="kg" deger={f.torba} onChange={set('torba')} hata={hatalar.torba} />}
        {f.paket === 'balya' && <SayiAlani etiket="Bir balya (ortalama)" birim="kg" deger={f.balya} onChange={set('balya')} hata={hatalar.balya} />}
        <Alan etiket="Fiyat listesindeki karşılığı" id="yem-fiyat" ipucu="Alımda torba fiyatı buradan gelir; ana paneldeki süt/yem paritesinde kullanılır.">
          <select id="yem-fiyat" className="inp" value={f.fiyatKod} onChange={(e) => set('fiyatKod')(e.target.value)}>
            <option value="">Yok</option>
            {FIYAT_KALEMI.map((x) => <option key={x.kod} value={x.kod}>{x.ad}</option>)}
          </select>
        </Alan>
        <SayiAlani etiket="En az stok (isteğe bağlı)" birim="kg" deger={f.min} onChange={set('min')} hata={hatalar.min} yerTutucu="" />
        {hatalar.genel && <Note ton="danger" icon={CircleAlert}>{hatalar.genel}</Note>}
        <button className="btn primary block" onClick={kaydet} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </div>
    </BottomSheet>
  );
}

/* ---------- Rasyon düzenle ---------- */
function RasyonFormu({ grup, adet, kapat }: { grup: YemGrubu; adet: number; kapat: () => void }) {
  const { veri, yaz: w } = useVeri();
  const { toast } = useApp();
  const r = veri.rasyon[grup] ?? {};
  const [d, setD] = useState<Record<string, string>>(() => Object.fromEntries(veri.yemler.map((y) => [y.id, yaz(r[y.id] ?? null, 2)])));
  const [hata, setHata] = useState('');
  const [k, setK] = useState(false);
  const kalem = Object.fromEntries(Object.entries(d).map(([id, v]) => [id, sayi(v, 0)]));
  const basToplam = Object.values(kalem).reduce((t, x) => t + (Number.isNaN(x) ? 0 : x), 0);
  const maliyet = veri.yemler.reduce((t, y) => t + (kalem[y.id] || 0) * y.ortKgFiyat, 0);
  const kaydet = async () => {
    if (Object.values(kalem).some((x) => Number.isNaN(x) || x < 0)) { setHata('Miktarları geçerli sayı olarak girin.'); return; }
    if (Object.values(kalem).some((x) => x > 80)) { setHata('Bir yem için günlük 80 kg/baş üzeri girilemez.'); return; }
    setK(true);
    const e = await w.rasyonKaydet(grup, kalem);
    setK(false);
    if (e) { setHata(e); return; }
    toast(`${grup} rasyonu kaydedildi (bugünden geçerli)`);
    kapat();
  };
  return (
    <BottomSheet open title={`${grup} rasyonu`} onClose={kapat}>
      <div className="form">
        <span className="muted">Bir hayvanın günde yediği miktarı girin (kg). Kullanılmayan yemleri boş bırakın. Bu grupta şu an <b className="num">{adet}</b> hayvan var.</span>
        {veri.yemler.map((y, i) => (
          <SayiAlani key={y.id} etiket={y.ad} birim="kg/baş" deger={d[y.id] ?? ''} onChange={(v) => { setD({ ...d, [y.id]: v }); setHata(''); }} otomatikOdak={i === 0} yerTutucu="" />
        ))}
        <div className="ozet num" aria-live="polite">
          <div><span>Baş başına günlük</span><b>{kgS(basToplam)} kg</b></div>
          <div><span>Grubun günlük tüketimi</span><b>{kgS(basToplam * adet)} kg</b></div>
          {veri.isletme.rol !== 'personel' && maliyet > 0 && <div><span>Baş başına maliyet</span><b>{tl(maliyet, 2)} / gün</b></div>}
        </div>
        <span className="muted">Yeni rasyon bugünden itibaren geçerli olur; geçmiş günlerin tüketimi değişmez.</span>
        {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
        <button className="btn primary block" onClick={kaydet} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : 'Rasyonu kaydet'}</button>
      </div>
    </BottomSheet>
  );
}

/* ---------- Hareket iptali ---------- */
function IptalOnay({ h, ad, kapat }: { h: YemHareket; ad: string; kapat: () => void }) {
  const { yaz: w } = useVeri();
  const { toast } = useApp();
  const [hata, setHata] = useState('');
  const [k, setK] = useState(false);
  const koop = h.tur === 'alim' && h.tedarikci === 'Kooperatif';
  const iptalEt = async () => {
    setK(true);
    const e = await w.yemIptal(h);
    setK(false);
    if (e) { setHata(e); return; }
    toast('Kayıt iptal edildi');
    kapat();
  };
  return (
    <BottomSheet open title="Kaydı iptal et" onClose={kapat}>
      <div className="form">
        <div className="ozet num">
          <div><span>{TUR_AD[h.tur]} • {fmtD(h.d)}</span><b>{ad}</b></div>
          <div><span>Miktar</span><b>{h.kg > 0 ? '+' : '−'}{kgS(Math.abs(h.kg))} kg</b></div>
        </div>
        <span className="muted">Kayıt silinmez; tersine bir kayıt atılır ve stok {h.kg > 0 ? 'azalır' : 'artar'}.{koop ? ' Kooperatif carisindeki yem borcu da geri alınır.' : ''}</span>
        {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
        <div className="grid2">
          <button className="btn" onClick={kapat}>Vazgeç</button>
          <button className="btn danger" onClick={iptalEt} disabled={k}><Undo2 aria-hidden />{k ? 'İptal ediliyor…' : 'İptal et'}</button>
        </div>
      </div>
    </BottomSheet>
  );
}
