import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BadgePercent, BookOpenText, Calculator, Check, ChevronRight, CircleAlert, ClipboardCheck, Flame, History, Info, Package, Pencil, Plus, ShoppingCart, Undo2, Utensils, Wheat } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { besinDegeri, besinOnerileri, HEDEF, rasyonBesin, tabloAnahtari, BESIN_TABLO, type Durum, type RasyonBesin } from '../domain/besin';
import { enUcuzRasyon, IHTIYAC_AD, IHTIYAC_ONERI, type OptimSonuc } from '../domain/rasyonOptim';
import { sutYemMaliyeti, type SutYemMaliyet } from '../domain/yemMaliyet';
import { ORNEK_RASYON, ornegiEsle, type Eslesme } from '../domain/ornekRasyon';
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import type { Veri } from '../data/kaynak';
import type { YemGrubu } from '../domain/hayvan';
import { stokTahmini, type Seviye } from '../domain/stok';
import { GRUPLAR, grupTuketimi, hareketListesi, minStokDurumu, ozelRasyonOzeti, rasyonOzeti, SAYIM_NEDEN, tedarikciOnerileri, type HareketFiltre, type HareketSatiri, type MinDurum } from '../domain/yemOzet';
import { tercihYaz, useTercih } from '../lib/tercih';
import { GorunumSecici } from '../components/GorunumSecici';
import { fiyatTarihte, torbaKgTarihte } from '../domain/fiyat';
import { useFiyatKilidi } from '../data/fiyatKilidi';
import { addDays, fmtD, fmtDs, nf, tl, today } from '../lib/format';
import { BottomSheet } from '../components/BottomSheet';
import { Alan, Anahtar, MetinAlani, SayiAlani, TarihAlani, sayi, yaz } from '../components/form';
import { Badge, Card, EmptyState, Note, Segmented, type Ton } from '../components/ui';
import { SayfaBanner } from '../components/Foto';
import { KoopGelenYem, type AlimIlk } from '../components/KoopGelenYem';
import type { FiyatKod, Yem as YemT, YemHareket } from '../domain/types';
import { hayvanAdi, kupeKisa } from '../domain/kupeOku';

export { GRUPLAR };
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

/** Sürüm 4.49: hayvan bazlı yem açıksa hayvana özel rasyonlar (kapalıyken hiç kullanılmaz) */
const ozelRasyonlar = (veri: Pick<Veri, 'isletme' | 'hayvanRasyon'>) => (veri.isletme.ayar.yemTakip === 'hayvan' ? veri.hayvanRasyon : undefined);
/** Gruplardaki aktif hayvan sayısı ve her yemin günlük tüketimi (rasyon × hayvan sayısı; özel rasyonlu hayvan kendi rasyonuyla) */
export const yemHesap = (veri: Veri) => grupTuketimi(veri.hayvanlar, veri.rasyon, ozelRasyonlar(veri));

export function Yem() {
  const { veri } = useVeri();
  const [sp, setSp] = useSearchParams();
  const yonetici = veri.isletme.rol !== 'personel';
  const [alim, setAlim] = useState<string | null>(null); // yem id ya da '' (seçilmemiş)
  const [alimIlk, setAlimIlk] = useState<AlimIlk | undefined>(undefined); // Sürüm 4.00: kooperatif tesliminden doldurulan alım
  const [detay, setDetay] = useState<string | null>(null);
  const [sayim, setSayim] = useState<string | null>(null);
  const [kart, setKart] = useState<YemT | 'yeni' | null>(null);
  const [rasyon, setRasyon] = useState<YemGrubu | null>(null);
  const [iptal, setIptal] = useState<YemHareket | null>(null);
  const [hDetay, setHDetay] = useState<HareketSatiri | null>(null);
  const [besinG, setBesinG] = useState<YemGrubu | null>(null);
  // Sürüm 4.50: "Eldeki yemlerle rasyon öner" ve öneriden "Düzenleyerek kullan"
  const [oneri, setOneri] = useState<YemGrubu | null>(null);
  const [rasyonIlk, setRasyonIlk] = useState<Record<string, number> | undefined>(undefined);
  const [optimAc, setOptimAc] = useState(false);
  const [filtre, setFiltre] = useState<HareketFiltre>('hepsi');
  const [fYem, setFYem] = useState('');
  const [donem, setDonem] = useState('30');
  const [adet, setAdet] = useState(15);
  const rGor = useTercih<'oto' | 'kutu' | 'tablo'>('rasyonGorunum', 'oto', ['oto', 'kutu', 'tablo']);

  useEffect(() => {
    if (sp.get('ekle') === '1') { if (yonetici) setAlim(''); setSp({}, { replace: true }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp]);

  const { sayi: grupSayi, gunluk, ozel: ozelSayi } = useMemo(() => yemHesap(veri), [veri]);
  // Sürüm 4.49: grup rasyonunu yiyen hayvan sayısı (özel rasyonlular hariç) ve özel rasyonların özeti
  const hayvanMod = veri.isletme.ayar.yemTakip === 'hayvan';
  const grupYiyen = useMemo(() => Object.fromEntries(GRUPLAR.map((g) => [g, grupSayi[g] - ozelSayi[g]])) as Record<YemGrubu, number>, [grupSayi, ozelSayi]);
  const oz = useMemo(() => ozelRasyonOzeti(veri.hayvanlar, ozelRasyonlar(veri), veri.yemler), [veri]);
  const satirlar = veri.yemler.map((y) => ({ y, t: stokTahmini(Math.max(0, y.kg), gunluk[y.id] ?? 0) }));
  const uyarilar = satirlar.filter(({ t }) => !t.yok && (t.seviye === 'Acil' || t.seviye === 'Kritik'));
  const bitenler = satirlar.filter(({ y }) => y.kg < 0);
  const ad = (id: string) => veri.yemler.find((y) => y.id === id)?.ad ?? 'Silinmiş yem';
  const rasG = useMemo(() => rasyonOzeti(GRUPLAR, veri.rasyon, grupYiyen, veri.yemler), [veri.rasyon, grupYiyen, veri.yemler]);
  // Toplamlara hayvana özel rasyonlar da katılır
  const ras = useMemo(() => ({ ...rasG, kgGun: rasG.kgGun + oz.kgGun, tlGun: rasG.tlGun + oz.tlGun, tl30: (rasG.tlGun + oz.tlGun) * 30, bas: rasG.bas + oz.bas,
    fiyatsiz: [...new Set([...rasG.fiyatsiz, ...oz.satirlar.flatMap((x) => x.fiyatsiz)])] }), [rasG, oz]);
  // Otomatik tüketim satırları: veritabanından son 35 gün; örnek veride rasyondan üretilir
  const tuketim = useMemo<YemHareket[]>(() => {
    if (veri.yemTuketim) return veri.yemTuketim;
    const T = today(), L: YemHareket[] = [];
    for (let i = 1; i <= 14; i++) for (const [id, kg] of Object.entries(gunluk)) if (kg > 0) L.push({ id: `t${i}-${id}`, feedId: id, d: addDays(T, -i), tur: 'tuketim', kg: -kg, isDemo: true });
    return L;
  }, [veri.yemTuketim, gunluk]);
  // Süt başına yem maliyeti ve sürünün inek başı ortalama sütü (Sürüm 3.69)
  const sm = useMemo(() => sutYemMaliyeti({ sut: veri.sut, tuketim, yemler: veri.yemler, suruTlGun: ras.tlGun, sagmalTlGun: (ras.satirlar.find((r) => r.grup === 'Sağmal İnek')?.tlGun ?? 0) + oz.satirlar.filter((x) => x.grup === 'Sağmal İnek').reduce((t, x) => t + x.tlBas, 0),
    sutFiyat: fiyatTarihte(veri.fiyatlar.sut, today()) ?? undefined, bugun: today() }), [veri.sut, tuketim, veri.yemler, ras, veri.fiyatlar.sut]);
  const inekSut = grupSayi['Sağmal İnek'] > 0 && sm.gunlukSut > 0 ? sm.gunlukSut / grupSayi['Sağmal İnek'] : undefined;
  const sk = (g: string) => (g === 'Sağmal İnek' ? inekSut : undefined);
  const hareketler = useMemo(() => hareketListesi([...veri.yemHareket, ...tuketim], filtre, fYem || undefined, donem === 'hepsi' ? undefined : addDays(today(), -Number(donem))),
    [veri.yemHareket, tuketim, filtre, fYem, donem]);

  return (
    <>
      <SayfaBanner foto="yem" baslik="Yem ve rasyon" alt="Stok, alım, rasyon ve günlük tüketim">
        {yonetici && <button className="btn primary sm" onClick={() => setAlim('')}><ShoppingCart aria-hidden />Yem alımı</button>}</SayfaBanner>

      {uyarilar.length > 0 && <Note ton={uyarilar.some(({ t }) => !t.yok && t.seviye === 'Acil') ? 'danger' : 'warn'} icon={CircleAlert}>
        <b>Yem azalıyor: </b>{uyarilar.map(({ y, t }) => `${y.ad} (${t.yok ? 'bitti' : nf(Math.floor(t.kalanGun)) + ' gün'})`).join(', ')}. Sipariş vermeyi unutmayın.</Note>}
      {(() => { const alt = veri.yemler.filter((y) => { const m = minStokDurumu(y, gunluk[y.id] ?? 0); return m.tanimli && m.altinda; });
        return alt.length > 0 && <Note ton="danger" icon={CircleAlert}><b>En az stoğun altında: </b>{alt.map((y) => y.ad).join(', ')}.</Note>; })()}
      {bitenler.length > 0 && <Note ton="warn" icon={Info}>{bitenler.map(({ y }) => y.ad).join(', ')} stoğu hesapta eksiye düştü. Girilmemiş alım olabilir; stoğu sayıp düzeltin.</Note>}
      <KoopGelenYem stogaEkle={yonetici ? (ilk) => { setAlimIlk(ilk); setAlim(ilk.feedId ?? ''); } : undefined} />

      <div className="kolonlar">
      <div className="kolon">
      <Card title="Stok" icon={Package} right={yonetici ? <button className="linkbtn" onClick={() => setKart('yeni')}><Plus aria-hidden />Yem ekle</button> : undefined}>
        {veri.yemler.length ? (
          <div className="glist stok-liste">
            {satirlar.map(({ y, t }) => { const m = minStokDurumu(y, gunluk[y.id] ?? 0); return (
              <button key={y.id} className="grow" onClick={() => setDetay(y.id)} aria-label={`${y.ad} ayrıntıları`}>
                <span className="g1"><b>{y.ad}</b><small>{t.yok ? 'Rasyonda yok' : `Günde ${kgS(t.gunluk)} kg`}</small></span>
                <span className="g2 num stok-kg"><b>{kgS(Math.max(0, y.kg))} kg</b><small>{y.torbaKg ? `${nf(Math.max(0, y.kg) / y.torbaKg, 1)} torba` : y.balyaKg ? `${nf(Math.max(0, y.kg) / y.balyaKg)} balya` : y.grup}</small></span>
                <span className="g3">{t.yok ? <Badge ton={m.tanimli && m.altinda ? 'danger' : undefined}>—</Badge> : <Badge ton={m.tanimli && m.altinda ? 'danger' : SEVIYE_TON[t.seviye]}>{nf(Math.floor(t.kalanGun))} gün</Badge>}</span>
                <ChevronRight aria-hidden className="chev" />
                <MinSatiri m={m} />
              </button>
            ); })}
          </div>
        ) : <EmptyState icon={Wheat} title="Henüz yem yok" text="Kullandığınız yemleri ekleyin; alım ve rasyonla stok kendiliğinden takip edilir."
            action={yonetici ? <button className="btn primary" onClick={() => setKart('yeni')}><Plus aria-hidden />Yem ekle</button> : undefined} />}
        <span className="muted" style={{ display: 'block', marginTop: 8 }}>Stok her gün rasyona göre kendiliğinden düşer. Kalan gün: stok ÷ günlük tüketim.</span>
      </Card>

      <Card title="Yem hareketleri" icon={History} className="mob-2">
        <div className="yh-filtre">
          <Segmented label="Hareket türü" value={filtre} onChange={(v) => { setFiltre(v); setAdet(15); }}
            options={[{ v: 'hepsi', l: 'Tümü' }, { v: 'alim', l: 'Alım' }, { v: 'tuketim', l: 'Tüketim' }, { v: 'sayim', l: 'Sayım' }, { v: 'fire', l: 'Fire / iade' }]} />
          <div className="grid2">
            <select className="inp" aria-label="Yem" value={fYem} onChange={(e) => { setFYem(e.target.value); setAdet(15); }}>
              <option value="">Bütün yemler</option>{veri.yemler.map((y) => <option key={y.id} value={y.id}>{y.ad}</option>)}
            </select>
            <select className="inp" aria-label="Dönem" value={donem} onChange={(e) => { setDonem(e.target.value); setAdet(15); }}>
              <option value="7">Son 7 gün</option><option value="30">Son 30 gün</option><option value="90">Son 90 gün</option><option value="hepsi">Hepsi</option>
            </select>
          </div>
        </div>
        {hareketler.length ? (
          <div className="glist yh-liste">
            {hareketler.slice(0, adet).map((x) => x.tip === 'tuketim' ? (
              <button key={'t' + x.d.getTime()} className="grow" onClick={() => setHDetay(x)} aria-label={`${fmtD(x.d)} tüketim ayrıntısı`}>
                <span className="g1"><b>Tüketim</b><small className="num">{fmtDs(x.d)}</small></span>
                <span className="g2"><b>{x.kalemler.length === 1 ? ad(x.kalemler[0].feedId) : `${x.kalemler.length} yem`} • <span className="num">{kgS(x.kg)} kg</span></b><small>Otomatik (rasyona göre)</small></span>
                <span /><ChevronRight aria-hidden className="chev" />
              </button>
            ) : (() => { const h = x.h; return (
              <div key={h.id} className={`grow yh-tek ${h.iptal ? 'iptal' : ''}`}>
                <button className="yh-ac" onClick={() => setHDetay(x)} aria-label={`${fmtD(h.d)} ${ad(h.feedId)} ayrıntısı`}>
                  <span className={`g1 yh-${h.tur}`}><b>{h.tersId ? 'İptal' : TUR_AD[h.tur]}</b><small className="num">{fmtDs(h.d)}</small></span>
                  <span className="g2"><b>{ad(h.feedId)}</b><small className="num">{h.kg > 0 ? '+' : '−'}{kgS(Math.abs(h.kg))} kg{h.torba ? ` • ${nf(Math.abs(h.torba), 1)} torba` : ''}{h.tedarikci ? ` • ${h.tedarikci === 'Diğer' ? 'Başka yerden' : h.tedarikci}` : h.not && h.tur !== 'alim' ? ` • ${h.not}` : ''}</small></span>
                  <span className="g3 num">{yonetici && h.torba && h.torbaFiyat ? tl(h.torba * h.torbaFiyat, 0) : yonetici && h.kgFiyat ? tl(Math.abs(h.kg) * h.kgFiyat, 0) : ''}</span>
                </button>
                {yonetici && !h.isDemo && !h.iptal && !h.tersId
                  ? <button className="icon-btn kucuk" aria-label={`${fmtD(h.d)} ${ad(h.feedId)} kaydını iptal et`} onClick={() => setIptal(h)}><Undo2 aria-hidden /></button> : <span />}
              </div>); })())}
            {hareketler.length > adet && <button className="linkbtn yh-daha" onClick={() => setAdet(adet + 20)}>Daha fazla göster ({hareketler.length - adet} kayıt daha)</button>}
          </div>
        ) : <EmptyState icon={History} title={veri.yemHareket.length || tuketim.length ? 'Bu seçimde hareket yok' : 'Henüz alım yok'} text="Yem aldığınızda ya da stok saydığınızda burada görünür." />}
      </Card>
      </div>

      <div className="kolon">
      <Card title="Rasyon (kg / baş / gün)" icon={Utensils} className={`mob-1 rg-${rGor}`} right={<GorunumSecici etiket="Rasyon görünümü" deger={rGor} onSec={(v) => void tercihYaz('rasyonGorunum', v)}
          secenekler={[{ id: 'oto', ad: 'Otomatik', ac: 'Bilgisayarda tablo, telefonda kutular' }, { id: 'kutu', ad: 'Kutular', ac: 'Her grup ayrı kutu, maliyet ve kaba/kesif çubuğu' }, { id: 'tablo', ad: 'Tablo', ac: 'Bütün gruplar tek tabloda (geniş ekran için)' }]} />}>
        {yonetici && veri.yemler.length > 0 && <button className="btn block primary optim-dug" onClick={() => setOneri((GRUPLAR.find((g) => grupYiyen[g] > 0 && !Object.values(veri.rasyon[g] ?? {}).some((x) => x > 0))
          ?? GRUPLAR.find((g) => grupYiyen[g] > 0) ?? 'Sağmal İnek') as YemGrubu)}><Calculator aria-hidden />Eldeki yemlerle rasyon öner</button>}
        <div className="glist ras-kutular">
          {ras.satirlar.map((r) => {
            const g = r.grup as YemGrubu;
            const Kap = yonetici ? 'button' : 'div';
            return (
              <Kap key={g} className={`grow ras-grow ${yonetici ? '' : 'statik'}`} onClick={yonetici ? () => setRasyon(g) : undefined} aria-label={yonetici ? `${g} rasyonunu düzenle` : undefined}>
                <span className="g1"><b>{g}</b><small className="num">{r.bas} baş{ozelSayi[g] > 0 ? ` (+${ozelSayi[g]} özel)` : ''}</small></span>
                <span className="g2">{r.kalemler.length
                  ? <><b className="num">{kgS(r.kgBas)} kg/baş</b><small>{r.kalemler.map(([id, kg]) => `${ad(id)} ${kgS(kg)}`).join(' • ')}</small>
                    <small className="ras-mal num">Günde <b>{kgS(r.kgGun)} kg</b>{yonetici && r.tlBas > 0 && <> • baş başı <b>{tl(r.tlBas, 0)}</b> • grup <b>{tl(r.tlGun, 0)}/gün</b></>}</small>
                    {yonetici && r.fiyatsiz.length > 0 && <small className="ras-fiyatsiz">Fiyatı yok: {r.fiyatsiz.map(ad).join(', ')} (maliyete katılmadı)</small>}
                    {r.kesif + r.kaba > 0 && <KabaKesif kesif={r.kesif} kaba={r.kaba} />}
                    <BesinSatiri b={rasyonBesin(veri.rasyon[g] ?? {}, veri.yemler, g, sk(g))} /></>
                  : <span className="eksik">Rasyon yok{yonetici ? ' • Gir' : ''}</span>}</span>
                <span />
                {yonetici ? <ChevronRight aria-hidden className="chev" /> : <span />}
              </Kap>
            );
          })}
        </div>
        <div className="ras-tablo-k">
          <table className="ras-tablo">
            <thead><tr><th>Grup</th><th className="r">Baş</th><th className="r">kg/baş</th><th className="r">Günde kg</th>{yonetici && <><th className="r">₺/baş</th><th className="r">₺/gün</th></>}<th>Kesif / kaba</th></tr></thead>
            <tbody>{ras.satirlar.map((r) => <tr key={r.grup} className={yonetici ? 'tikla' : ''} onClick={yonetici ? () => setRasyon(r.grup as YemGrubu) : undefined}>
              <td><b>{r.grup}</b>{!r.kalemler.length && <small className="eksik"> rasyon yok</small>}</td><td className="r num">{r.bas}</td><td className="r num">{r.kalemler.length ? kgS(r.kgBas) : '—'}</td><td className="r num">{kgS(r.kgGun)}</td>
              {yonetici && <><td className="r num" title={r.fiyatsiz.length ? 'Fiyatı olmayan yem var: ' + r.fiyatsiz.map(ad).join(', ') : undefined}>{r.tlBas ? nf(r.tlBas, 0) : '—'}{r.fiyatsiz.length > 0 && <span className="ras-yildiz" aria-label="fiyatı eksik">*</span>}</td><td className="r num"><b>{r.tlGun ? nf(r.tlGun, 0) : '—'}</b></td></>}
              <td>{r.kesif + r.kaba > 0 ? <KabaKesif kesif={r.kesif} kaba={r.kaba} kisa /> : <span className="muted">—</span>}</td></tr>)}
              {oz.bas > 0 && <tr><td><b>Hayvana özel</b></td><td className="r num">{oz.bas}</td><td /><td className="r num">{kgS(oz.kgGun)}</td>{yonetici && <><td /><td className="r num"><b>{oz.tlGun ? nf(oz.tlGun, 0) : '—'}</b></td></>}<td /></tr>}
              <tr className="toplam"><td><b>Toplam</b></td><td className="r num"><b>{ras.bas}</b></td><td /><td className="r num"><b>{kgS(ras.kgGun)}</b></td>{yonetici && <><td /><td className="r num"><b>{tl(ras.tlGun, 0)}</b></td></>}<td /></tr>
            </tbody>
          </table>
          {yonetici && <small className="muted">Satıra tıklayınca o grubun rasyonu düzenlenir.</small>}
        </div>
        {hayvanMod && <OzelRasyonListesi oz={oz} ad={ad} yonetici={yonetici} />}
        <div className="ozet num ras-toplam" style={{ marginTop: 10 }}>
          <div><span>Günlük toplam yem</span><b>{kgS(ras.kgGun)} kg</b></div>
          {yonetici && ras.tlGun > 0 && <><div><span>Günlük yem maliyeti (tahmini)</span><b>{tl(ras.tlGun, 0)}</b></div><div><span>30 günlük maliyet</span><b>{tl(ras.tl30, 0)}</b></div></>}
        </div>
        {yonetici && ras.fiyatsiz.length > 0 && <Note ton="warn" icon={CircleAlert}>
          <b>Fiyatı bilinmeyen yem: {ras.fiyatsiz.map(ad).join(', ')}.</b> Bu yemler maliyete 0 ₺ olarak katıldı; gerçek yem maliyeti gösterilenden yüksektir.
          Fiyat, yemin son alımından alınır: alımı fiyatıyla girin.
          <div className="ras-fiyat-dug">{ras.fiyatsiz.map((id) => <button key={id} className="btn sm" onClick={() => setAlim(id)}><Plus aria-hidden />Alım gir: {ad(id)}</button>)}</div>
        </Note>}
        {ras.satirlar.some((r) => r.kalemler.length) && <button className="btn block besin-dug" onClick={() => setBesinG((ras.satirlar.find((r) => r.kalemler.length && r.bas > 0) ?? ras.satirlar.find((r) => r.kalemler.length))!.grup as YemGrubu)}>
          <Flame aria-hidden />Enerji, kuru madde ve protein hesabı<ChevronRight aria-hidden /></button>}
        <small className="muted">Kesif: süt, besi ve buzağı yemi. Kaba: saman, silaj, kuru ot / yonca. Oranlar verilen kg'a (yaş ağırlık) göredir; maliyet son alım fiyatlarından hesaplanır. Enerji hesabındaki kaba yem payı ise kuru maddeye göredir.</small>
      </Card>
      {yonetici && <SutMaliyetKarti sm={sm} />}
      </div>
      </div>

      {alim !== null && <AlimFormu feedId0={alim} ilk={alimIlk} kapat={() => { setAlim(null); setAlimIlk(undefined); }} />}
      {detay && <YemDetay id={detay} gunluk={gunluk[detay] ?? 0} kapat={() => setDetay(null)}
        islem={(n) => { const id = detay; setDetay(null); if (n === 'alim') setAlim(id); else if (n === 'sayim') setSayim(id); else setKart(veri.yemler.find((y) => y.id === id) ?? null); }} />}
      {sayim && <SayimFormu id={sayim} kapat={() => setSayim(null)} />}
      {kart && <YemKartFormu y={kart === 'yeni' ? undefined : kart} kapat={() => setKart(null)} />}
      {rasyon && <RasyonFormu grup={rasyon} adet={grupYiyen[rasyon]} inekSut={sk(rasyon)} optimAc={optimAc} ilk={rasyonIlk} kapat={() => { setRasyon(null); setOptimAc(false); setRasyonIlk(undefined); }} />}
      {oneri && <RasyonOneri grup={oneri} sec={setOneri} adet={grupYiyen} inekSut={sk(oneri)} mevcut={ras.satirlar.find((r) => r.grup === oneri)?.tlBas ?? 0}
        kapat={() => setOneri(null)} duzenle={(k) => { const g = oneri; setOneri(null); setRasyonIlk(k); setRasyon(g); }} />}
      {iptal && <IptalOnay h={iptal} ad={ad(iptal.feedId)} kapat={() => setIptal(null)} />}
      {besinG && <BesinDetay grup={besinG} sec={setBesinG} inekSut={sk(besinG)} kapat={() => setBesinG(null)} duzenle={yonetici ? (g, o) => { setBesinG(null); setOptimAc(!!o); setRasyon(g); } : undefined} />}
      {hDetay && <HareketDetay x={hDetay} ad={ad} yonetici={yonetici} kapat={() => setHDetay(null)} iptalEt={(h) => { setHDetay(null); setIptal(h); }} />}
    </>
  );
}

/** Sürüm 4.49 (Bölüm 25.4): hayvan bazlı yem açıkken özel rasyonu olan hayvanlar; rasyon hayvanın sayfasından verilir */
function OzelRasyonListesi({ oz, ad, yonetici }: { oz: ReturnType<typeof ozelRasyonOzeti>; ad: (id: string) => string; yonetici: boolean }) {
  return (
    <div className="ozel-ras">
      <b>Hayvana özel rasyon{oz.bas ? ` (${oz.bas} hayvan)` : ''}</b>
      {oz.bas ? <div className="glist">{oz.satirlar.map((x) => (
        <Link key={x.a.id} className="grow" to={'/hayvanlar/' + x.a.id} aria-label={`${hayvanAdi(x.a)} rasyonu`}>
          <span className="g1"><b>{kupeKisa(x.a.kupe)}</b><small>{x.a.isim || x.grup}</small></span>
          <span className="g2"><b className="num">{kgS(x.kgBas)} kg/gün</b><small>{x.kalemler.map(([id, kg]) => `${ad(id)} ${kgS(kg)}`).join(' • ')}</small>
            {yonetici && x.tlBas > 0 && <small className="ras-mal num">Günde <b>{tl(x.tlBas, 0)}</b></small>}</span>
          <span /><ChevronRight aria-hidden className="chev" />
        </Link>))}</div>
        : <small className="muted" style={{ display: 'block' }}>Bütün hayvanlar grubunun rasyonunu yiyor. Bir hayvana ayrı rasyon vermek için hayvanın sayfasındaki <b>Yem (rasyon)</b> kartını kullanın.</small>}
      {oz.bas > 0 && <small className="muted" style={{ display: 'block', marginTop: 4 }}>Bu hayvanlar grup sayılarına katılmaz; tüketimleri kendi rasyonlarından hesaplanır.</small>}
    </div>
  );
}

/** Stok satırında en az stok bilgisi */
function MinSatiri({ m }: { m: MinDurum }) {
  if (!m.tanimli) return null;
  if (m.altinda) return <small className="min-uyari alt">En az {kgS(m.min)} kg — {kgS(m.eksik)} kg eksik</small>;
  if (m.gunSonra != null && m.gunSonra <= 7) return <small className="min-uyari yakin">En az {kgS(m.min)} kg — {m.gunSonra === 0 ? 'bugün' : `${m.gunSonra} gün sonra`} iner</small>;
  return null;
}

/** Kaba / kesif oran çubuğu */
function KabaKesif({ kesif, kaba, kisa }: { kesif: number; kaba: number; kisa?: boolean }) {
  const k = Math.round(kesif * 100), b = 100 - k;
  return (
    <span className={`kk ${kisa ? 'kisa' : ''}`} role="img" aria-label={`Kesif yüzde ${k}, kaba yüzde ${b}`}>
      <span className="kk-cubuk"><span className="kk-kesif" style={{ width: `${kesif * 100}%` }} /><span className="kk-kaba" style={{ width: `${kaba * 100}%` }} /></span>
      <small className="kk-yazi"><span>Kesif %{k}</span><span>Kaba %{b}</span></small>
    </span>
  );
}

/* ---------- Enerji, kuru madde, protein (Sürüm 3.68) ---------- */
const DURUM_AD: Record<Durum, string> = { az: 'düşük', uygun: 'uygun', fazla: 'yüksek' };
const f1 = (n: number, k = 1) => nf(n, k);
/** Rasyon kutusunda tek satır besin özeti */
function BesinSatiri({ b }: { b: RasyonBesin }) {
  if (!(b.kmKg > 0)) return null;
  const d = b.durum;
  const n = (x?: Durum) => (x ? ` d-${x}` : '');
  return (
    <small className="besin-satir num" aria-label={`Kuru madde ${f1(b.kmKg)} kilogram, enerji ${f1(b.nelYog, 1)} megajul, protein yüzde ${f1(b.hpYuzde)}`}>
      <span className={'bs' + n(d?.km)}>KM <b>{f1(b.kmKg)} kg</b></span>
      <span className={'bs' + n(d?.nel)}>Enerji <b>{f1(b.nelYog)} MJ/kg</b></span>
      <span className={'bs' + n(d?.hp)}>HP <b>%{f1(b.hpYuzde)}</b></span>
      {b.sut && <span className="bs sut">≈ <b>{nf(Math.min(b.sut.enerji, b.sut.protein), 0)} kg</b> süte yeter</span>}
    </small>
  );
}

/**
 * Rasyon önerisinde ihtiyaç kontrolü (Sürüm 4.50): teknik kısaltma yerine sade adlar, ihtiyacın ne kadarının karşılandığını
 * gösteren çubuk ve "Yeterli / Az / Fazla" durumu. Sayısal ayrıntı küçük yazıyla altta kalır.
 */
function IhtiyacKontrol({ b, grup }: { b: RasyonBesin; grup: YemGrubu }) {
  if (!b.durum) return <BesinSatiri b={b} />;
  const h = HEDEF[grup], ih = b.ihtiyac;
  const oran = (v: number, alt: number) => (alt > 0 ? v / alt : 1);
  const S: { ad: string; acik: string; d: Durum; o: number; detay: string }[] = [
    { ad: 'Doyurma', acik: 'kuru madde', d: b.durum.km, o: oran(b.kmKg, (ih?.km ?? h.km)[0]), detay: `${f1(b.kmKg)} kg kuru madde` },
    { ad: 'Enerji', acik: ih ? `${nf(ih.sutKg, 0)} L süt için` : 'büyüme ve bakım için', d: b.durum.nel, o: ih ? oran(b.nelMJ, ih.nel) : oran(b.nelYog, h.nel[0]), detay: ih ? `${nf(b.nelMJ, 0)} / ${nf(ih.nel, 0)} MJ` : `${f1(b.nelYog)} MJ/kg` },
    { ad: 'Protein', acik: ih ? `${nf(ih.sutKg, 0)} L süt için` : 'gelişme için', d: b.durum.hp, o: ih ? oran(b.hpG, ih.hp) : oran(b.hpYuzde, h.hp[0]), detay: ih ? `${nf(b.hpG, 0)} / ${nf(ih.hp, 0)} g` : `%${f1(b.hpYuzde)}` },
    { ad: 'Kaba yem', acik: 'işkembe sağlığı', d: b.durum.kaba, o: oran(b.kabaPay * 100, h.kaba[0]), detay: `%${nf(b.kabaPay * 100, 0)} kaba` },
  ];
  const AD: Record<Durum, string> = { uygun: 'Yeterli', az: 'Az', fazla: 'Fazla' };
  return (
    <div className="ihtiyac" aria-label="İhtiyaç kontrolü">
      {S.map((x) => (
        <div key={x.ad} className={`ih d-${x.d}`}>
          <span className="ih-ik" aria-hidden>{x.d === 'uygun' ? <Check /> : <CircleAlert />}</span>
          <span className="ih-ad"><b>{x.ad}</b><small>{x.acik}</small></span>
          <span className="ih-cubuk" aria-hidden><i style={{ width: `${Math.min(100, Math.max(4, x.o * 100))}%` }} /></span>
          <span className="ih-sag"><b>{AD[x.d]}</b><small className="num">{x.detay}</small></span>
        </div>))}
      {b.sut && <small className="ih-sut num">Bu rasyon yaklaşık <b>{nf(Math.min(b.sut.enerji, b.sut.protein), 0)} L</b> süte yeter.</small>}
    </div>
  );
}

/** Değer ve tavsiye edilen aralık çubuğu */
function HedefCubuk({ ad, deger, birim, hedef, durum, ust, k = 1 }: { ad: string; deger: number; birim: string; hedef: [number, number]; durum?: Durum; ust: number; k?: number }) {
  const yuz = (x: number) => `${Math.max(0, Math.min(100, (x / ust) * 100))}%`;
  return (
    <div className={`hc ${durum ? 'd-' + durum : ''}`}>
      <div className="hc-ust"><span>{ad}</span><b className="num">{f1(deger, k)} {birim}</b>{durum && <Badge ton={durum === 'uygun' ? 'ok' : 'warn'}>{DURUM_AD[durum]}</Badge>}</div>
      <div className="hc-cubuk" role="img" aria-label={`${ad}: ${f1(deger, k)} ${birim}; önerilen ${f1(hedef[0], k)}–${f1(hedef[1], k)}`}>
        <span className="hc-hedef" style={{ left: yuz(hedef[0]), width: `calc(${yuz(hedef[1])} - ${yuz(hedef[0])})` }} />
        <i style={{ left: yuz(deger) }} />
      </div>
      <small className="muted num">Önerilen: {f1(hedef[0], k)}–{f1(hedef[1], k)} {birim}</small>
    </div>
  );
}

/** Grup grup enerji, kuru madde ve protein ayrıntısı */
function BesinDetay({ grup, sec, kapat, duzenle, inekSut }: { grup: YemGrubu; sec: (g: YemGrubu) => void; kapat: () => void; duzenle?: (g: YemGrubu, optim?: boolean) => void; inekSut?: number }) {
  const { veri } = useVeri();
  const nav = useNavigate();
  const { sayi } = yemHesap(veri);
  const b = rasyonBesin(veri.rasyon[grup] ?? {}, veri.yemler, grup, inekSut);
  const h = HEDEF[grup];
  const ad = (id: string) => veri.yemler.find((y) => y.id === id)?.ad ?? 'Silinmiş yem';
  const oneriler = besinOnerileri(b, grup);
  const gruplar = GRUPLAR.filter((g) => Object.values(veri.rasyon[g] ?? {}).some((x) => x > 0));
  return (
    <BottomSheet open title="Enerji ve besin hesabı" onClose={kapat}>
      <div className="form">
        <div className="chips" role="group" aria-label="Grup">
          {gruplar.map((g) => <button key={g} className="chip" aria-pressed={g === grup} onClick={() => sec(g as YemGrubu)}>{g} <small className="num">({sayi[g as YemGrubu] ?? 0})</small></button>)}
        </div>
        {!(b.kmKg > 0) ? <Note icon={Info}>Bu grubun rasyonunda besin değeri bilinen yem yok.</Note> : <>
          {b.sut && <div className="besin-sut">
            <Flame aria-hidden />
            <div><b className="num">Bu rasyon yaklaşık {nf(Math.min(b.sut.enerji, b.sut.protein), 0)} litre süte yeter</b>
              <small className="num">Enerji {nf(b.sut.enerji, 0)} L • protein {nf(b.sut.protein, 0)} L süte yetiyor (600 kg inek, %4 yağlı süt; yaşama payı düşüldükten sonra)</small></div>
          </div>}
          <div className="ozet num">
            <div><span>Kuru madde (baş başına)</span><b>{f1(b.kmKg)} kg / gün</b></div>
            <div><span>Toplam enerji</span><b>{nf(b.nelMJ, 0)} MJ NEL / gün</b></div>
            <div><span>Ham protein</span><b>{nf(b.hpG, 0)} g / gün</b></div>
          </div>
          {b.ihtiyac ? <>
            <small className="muted num">Sürünün ortalama sütü: <b>{nf(b.ihtiyac.sutKg, 1)} L / inek / gün</b> (son 7 gün). İhtiyaç bu verime göre hesaplandı.</small>
            <HedefCubuk ad="Kuru madde" deger={b.kmKg} birim="kg" hedef={b.ihtiyac.km} durum={b.durum?.km} ust={Math.max(b.ihtiyac.km[1] * 1.4, b.kmKg * 1.1)} />
            <HedefCubuk ad="Enerji (günlük)" deger={b.nelMJ} birim="MJ" hedef={[b.ihtiyac.nel * 0.98, b.ihtiyac.nel * 1.12]} durum={b.durum?.nel} ust={Math.max(b.ihtiyac.nel * 1.5, b.nelMJ * 1.1)} k={0} />
            <HedefCubuk ad="Ham protein (günlük)" deger={b.hpG} birim="g" hedef={[b.ihtiyac.hp * 0.98, b.ihtiyac.hp * 1.15]} durum={b.durum?.hp} ust={Math.max(b.ihtiyac.hp * 1.5, b.hpG * 1.1)} k={0} />
          </> : <>
            <HedefCubuk ad="Kuru madde" deger={b.kmKg} birim="kg" hedef={h.km} durum={b.durum?.km} ust={Math.max(h.km[1] * 1.4, b.kmKg * 1.1)} />
            <HedefCubuk ad="Enerji yoğunluğu" deger={b.nelYog} birim="MJ/kg KM" hedef={h.nel} durum={b.durum?.nel} ust={9} k={2} />
            <HedefCubuk ad="Ham protein" deger={b.hpYuzde} birim="% KM" hedef={h.hp} durum={b.durum?.hp} ust={Math.max(26, b.hpYuzde * 1.1)} />
          </>}
          <HedefCubuk ad="Kaba yem payı" deger={b.kabaPay * 100} birim="% KM" hedef={h.kaba} durum={b.durum?.kaba} ust={100} k={0} />
          {oneriler.length > 0 ? <Note ton="warn" icon={CircleAlert}><b>Öneriler</b><ul className="besin-oneri">{oneriler.map((x) => <li key={x}>{x}</li>)}</ul></Note>
            : <Note icon={Check}>Rasyon bu grup için önerilen aralıklarda.</Note>}
          <div className="lbl-ara">Yem yem dağılım (baş başına, günlük)</div>
          <div className="tablo-k"><table className="ras-tablo besin-tablo">
            <thead><tr><th>Yem</th><th className="r">Verilen</th><th className="r">KM</th><th className="r">Enerji</th><th className="r">Protein</th></tr></thead>
            <tbody>
              {b.kalemler.map((x) => <tr key={x.id} title={x.d.kaynak}><td><b>{ad(x.id)}</b><small className="muted"> %{f1(x.d.km, 0)} KM • {f1(x.d.nel, 1)} MJ • %{f1(x.d.hp)} HP</small></td>
                <td className="r num">{kgS(x.kg)} kg</td><td className="r num">{f1(x.km)} kg</td><td className="r num">{nf(x.nel, 0)} MJ</td><td className="r num">{nf(x.hp, 0)} g</td></tr>)}
              <tr className="toplam"><td><b>Toplam</b></td><td className="r num"><b>{kgS(b.kalemler.reduce((t, x) => t + x.kg, 0))} kg</b></td><td className="r num"><b>{f1(b.kmKg)} kg</b></td><td className="r num"><b>{nf(b.nelMJ, 0)} MJ</b></td><td className="r num"><b>{nf(b.hpG, 0)} g</b></td></tr>
            </tbody>
          </table></div>
        </>}
        {b.bilinmeyen.length > 0 && <Note ton="warn" icon={Info}>Besin değeri bilinmeyen yem hesaba katılmadı: {b.bilinmeyen.map(ad).join(', ')}. Yem kartına etiketteki değerleri girebilirsiniz.</Note>}
        <Note icon={Utensils}><b>Öğün önerisi:</b> {h.ogun}<br /><small className="muted">{h.not}</small></Note>
        {duzenle && <button className="btn primary block" onClick={() => duzenle(grup, true)}><Calculator aria-hidden />En ucuz dengeli rasyonu hesapla</button>}
        {duzenle && <button className="btn block" onClick={() => duzenle(grup)}><Pencil aria-hidden />{grup} rasyonunu düzenle</button>}
        <button className="btn block" onClick={() => { kapat(); nav('/bilgi/enerji-kuru-madde'); }}><BookOpenText aria-hidden />Bilgi bankası: kuru madde ve enerji nedir?</button>
        <small className="muted">Değerler yem türüne göre ortalama tablo değerleridir (KM: kuru madde, MJ: megajul net enerji laktasyon / kg kuru madde, HP: ham protein). Kesin sonuç için yem analizi ve zooteknist / veteriner görüşü alın.</small>
      </div>
    </BottomSheet>
  );
}

/** Hareket ayrıntısı: tek kayıt ya da bir günün tüketim kalemleri */
function HareketDetay({ x, ad, yonetici, kapat, iptalEt }: { x: HareketSatiri; ad: (id: string) => string; yonetici: boolean; kapat: () => void; iptalEt: (h: YemHareket) => void }) {
  if (x.tip === 'tuketim') return (
    <BottomSheet open title={`Tüketim • ${fmtD(x.d)}`} onClose={kapat}>
      <div className="form">
        <div className="kv">{[...x.kalemler].sort((a, b) => a.kg - b.kg).map((h) => <Fragment key={h.id}><div>{ad(h.feedId)}</div><div className="num">{kgS(Math.abs(h.kg))} kg</div></Fragment>)}
          <div><b>Toplam</b></div><div className="num"><b>{kgS(x.kg)} kg</b></div></div>
        <Note icon={Info}>Bu tüketim, o günkü rasyon × gruptaki hayvan sayısına göre stoktan kendiliğinden düşüldü. Gerçek stok farklıysa yemi açıp "Stok say" ile düzeltin.</Note>
      </div>
    </BottomSheet>
  );
  const h = x.h;
  const tutar = h.torba && h.torbaFiyat ? h.torba * h.torbaFiyat : h.kgFiyat ? Math.abs(h.kg) * h.kgFiyat : 0;
  const satir: [string, string][] = [['Yem', ad(h.feedId)], ['Miktar', `${h.kg > 0 ? '+' : '−'}${kgS(Math.abs(h.kg))} kg${h.torba ? ` (${nf(Math.abs(h.torba), 1)} torba)` : ''}`]];
  if (yonetici && h.torbaFiyat) satir.push(['Torba fiyatı', tl(h.torbaFiyat, 0)]);
  if (yonetici && h.kgFiyat && !h.torbaFiyat) satir.push(['Kg fiyatı', tl(h.kgFiyat, 2)]);
  if (yonetici && tutar) satir.push(['Toplam', tl(tutar, 0)]);
  if (h.tedarikci) satir.push(['Nereden', h.tedarikci === 'Kooperatif' ? 'Kooperatif (cariye yazıldı)' : h.tedarikci === 'Diğer' ? 'Başka yerden' : h.tedarikci]);
  if (h.not) satir.push([h.tur === 'duzeltme' ? 'Neden / not' : 'Not', h.not]);
  if (h.zaman) satir.push(['Girildiği an', h.zaman.toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })]);
  return (
    <BottomSheet open title={`${h.tersId ? 'İptal' : TUR_AD[h.tur]} • ${fmtD(h.d)}`} onClose={kapat}>
      <div className="form">
        <div className="kv">{satir.map(([k, v]) => <Fragment key={k}><div>{k}</div><div>{v}</div></Fragment>)}</div>
        {h.iptal && <Note icon={Info}>Bu kayıt iptal edildi; stok ve cari geri alındı.</Note>}
        {yonetici && h.tur === 'alim' && !h.iptal && !h.tersId && <small className="muted">Bu alım Gelir-gider'de "Yem" gideri olarak görünür.</small>}
        {yonetici && !h.isDemo && !h.iptal && !h.tersId && h.tur !== 'tuketim' && <button className="btn block" style={{ color: 'var(--danger)' }} onClick={() => iptalEt(h)}><Undo2 aria-hidden />Bu kaydı iptal et</button>}
      </div>
    </BottomSheet>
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
  const fiyatKg = y.fiyatKod ? torbaKgTarihte(veri.fiyatlar[y.fiyatKod], today()) : undefined;
  const hareket = veri.yemHareket.filter((h) => h.feedId === id).slice(0, 6);
  const m = minStokDurumu(y, gunluk);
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
          {yonetici && fiyat != null && <div><span>Liste fiyatı</span><b>{tl(fiyat, 0)} / {fiyatKg && fiyatKg !== y.torbaKg ? `${nf(fiyatKg)} kg torba` : 'torba'}</b></div>}
          {m.tanimli && <div><span>En az stok</span><b className={m.altinda ? 'neg' : undefined}>{kgTorba(m.min, y)}</b></div>}
          {(() => { const d = besinDegeri(y); return d ? <div title={d.kaynak}><span>Besin değeri (kuru maddede)</span><b>%{nf(d.km, 0)} KM • {nf(d.nel, 1)} MJ • %{nf(d.hp, 1)} HP</b></div>
            : <div><span>Besin değeri</span><b className="muted">bilinmiyor</b></div>; })()}
        </div>
        {m.tanimli && <div className="min-cubuk" role="img" aria-label={`Stok ${kgS(Math.max(0, y.kg))} kg, en az ${kgS(m.min)} kg`}>
          <span className={m.altinda ? 'alt' : ''} style={{ width: `${Math.min(100, (Math.max(0, y.kg) / (m.min * 2)) * 100)}%` }} /><i style={{ left: '50%' }} />
          <small><span>0</span><span>en az {kgS(m.min)} kg</span><span>{kgS(m.min * 2)} kg</span></small></div>}
        {m.tanimli && m.altinda && <Note ton="danger" icon={CircleAlert}><b>En az stoğun altında.</b> Sınıra çıkmak için en az <b className="num">{kgTorba(m.eksik, y)}</b> gerekir.</Note>}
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
function AlimFormu({ feedId0, ilk, kapat }: { feedId0: string; ilk?: AlimIlk; kapat: () => void }) {
  const { veri, yaz: w } = useVeri();
  const { toast } = useApp();
  const [feedId, setFeedId] = useState(feedId0 || veri.yemler[0]?.id || '');
  const y = veri.yemler.find((x) => x.id === feedId);
  const [tarih, setTarih] = useState(ilk?.tarih ?? today());
  const torbali = !!y?.torbaKg, balyali = !y?.torbaKg && !!y?.balyaKg;
  const ilkBirim = (yy?: YemT): 'torba' | 'balya' | 'kg' => (yy?.torbaKg ? 'torba' : yy?.balyaKg ? 'balya' : 'kg');
  const [birim, setBirim] = useState<'torba' | 'balya' | 'kg'>(ilk?.birim ?? ilkBirim(y));
  const [miktar, setMiktar] = useState(ilk?.miktar ? yaz(ilk.miktar, 2) : '');
  // Sürüm 3.96: liste fiyatı başka ağırlıkta torbanınsa (kooperatif 40 kg satıyor, bu yemin torbası 50 kg) kendi torbanıza çevrilir
  const listeTorba = (yy?: YemT) => {
    if (!yy?.fiyatKod) return { lf: null, lkg: undefined };
    const L = veri.fiyatlar[yy.fiyatKod], lp = fiyatTarihte(L, tarih), lkg = torbaKgTarihte(L, tarih);
    return { lf: lp != null && lkg && yy.torbaKg && lkg !== yy.torbaKg ? Math.round((lp * yy.torbaKg / lkg) * 100) / 100 : lp, lkg: lkg && lkg !== yy.torbaKg ? lkg : undefined, lp };
  };
  const { lf: listeFiyat, lkg: listeKg, lp: listeHam } = listeTorba(y);
  const fiyatOneri = (yy?: YemT, b = birim) => {
    if (!yy) return '';
    const { lf } = listeTorba(yy);
    if (b === 'torba') return lf ? yaz(lf, 2) : yy.ortKgFiyat && yy.torbaKg ? yaz(Math.round(yy.ortKgFiyat * yy.torbaKg), 2) : '';
    if (b === 'balya') return yy.ortKgFiyat && yy.balyaKg ? yaz(Math.round(yy.ortKgFiyat * yy.balyaKg), 2) : '';
    return yy.ortKgFiyat ? yaz(yy.ortKgFiyat, 2) : '';
  };
  const [fiyat, setFiyat] = useState(() => (ilk?.fiyat ? yaz(ilk.fiyat, 2) : fiyatOneri(y)));
  const [tedarikci, setTedarikci] = useState<'Kooperatif' | 'Diğer'>(ilk?.tedarikci ?? (y?.fiyatKod ? 'Kooperatif' : 'Diğer'));
  const [listeyeYaz, setListeyeYaz] = useState(true);
  // Sürüm 3.95: liste fiyatını kooperatif belirliyorsa alım fiyatı listeye yazılmaz (alım yine kendi fiyatıyla kaydedilir)
  const { kilitli } = useFiyatKilidi();
  const listeKilitli = !!y?.fiyatKod && kilitli.has(y.fiyatKod);
  const [not, setNot] = useState('');
  const [bayi, setBayi] = useState(ilk?.bayi ?? '');
  const [fis, setFis] = useState('');
  const oneriler = useMemo(() => tedarikciOnerileri(veri.yemHareket), [veri.yemHareket]);
  const [hatalar, setHatalar] = useState<Record<string, string>>({});
  const [k, setK] = useState(false);

  const yemSec = (id: string) => {
    const yy = veri.yemler.find((x) => x.id === id);
    const b = ilkBirim(yy);
    setFeedId(id); setBirim(b); setFiyat(fiyatOneri(yy, b)); setTedarikci(yy?.fiyatKod ? 'Kooperatif' : 'Diğer'); setHatalar({});
  };
  const m = sayi(miktar, NaN), f = sayi(fiyat, NaN);
  const kg = birim === 'torba' && y?.torbaKg ? m * y.torbaKg : birim === 'balya' && y?.balyaKg ? m * y.balyaKg : m;
  const tutar = !Number.isNaN(m) && !Number.isNaN(f) ? m * f : 0;
  const fiyatFarkli = birim === 'torba' && !!y?.fiyatKod && !Number.isNaN(f) && f > 0 && f !== listeFiyat;
  const listeyeYazilir = fiyatFarkli && !listeKilitli;

  const kaydet = async () => {
    const h: Record<string, string> = {};
    if (!y) h.yem = 'Yem seçin.';
    if (Number.isNaN(m) || m <= 0) h.miktar = birim === 'torba' ? 'Kaç torba aldığınızı girin.' : birim === 'balya' ? 'Kaç balya aldığınızı girin.' : 'Alınan miktarı kg olarak girin.';
    if (fiyat.trim() && (Number.isNaN(f) || f <= 0)) h.fiyat = 'Geçerli bir fiyat girin.';
    if (tedarikci === 'Kooperatif' && !(f > 0)) h.fiyat = 'Kooperatif alımında fiyat gerekli (cariye borç yazılacak).';
    if (birim === 'torba' && f > 20000) h.fiyat = 'Torba fiyatı çok yüksek görünüyor.';
    if (birim === 'kg' && f > 500) h.fiyat = 'Fiyat ₺/kg olarak girilmeli.';
    if (birim === 'balya' && f > 20000) h.fiyat = 'Balya fiyatı çok yüksek görünüyor.';
    if (bayi.trim().length > 120) h.bayi = 'Ad en fazla 120 karakter olabilir.';
    setHatalar(h);
    if (Object.keys(h).length || !y) return;
    setK(true);
    const e = await w.yemAlim({ feedId, tarih, kg, torba: birim === 'torba' ? m : undefined, torbaFiyat: birim === 'torba' && f > 0 ? f : undefined,
      kgFiyat: birim === 'kg' && f > 0 ? f : birim === 'balya' && f > 0 && y.balyaKg ? f / y.balyaKg : undefined,
      tedarikci: tedarikci === 'Diğer' && bayi.trim() ? bayi.trim().replace(/\s+/g, ' ') : tedarikci,
      not: [fis.trim() ? `Fiş/fatura no: ${fis.trim()}` : '', birim === 'balya' ? `${nf(m)} balya` : '', not.trim(), ilk?.etiket ?? ''].filter(Boolean).join(' • '), fiyatListesine: listeyeYazilir && listeyeYaz });
    setK(false);
    if (e) { setHatalar({ genel: e }); return; }
    toast(`${y.ad}: +${kgS(kg)} kg stoğa eklendi${tedarikci === 'Kooperatif' && veri.isletme.rol !== 'personel' ? `, cariye −${tl(tutar, 0)}` : ''}`);
    kapat();
  };

  if (!veri.yemler.length) return (
    <BottomSheet open title="Yem alımı" onClose={kapat}><Note icon={Info}>Önce Stok kartından "Yem ekle" ile yem tanımlayın.</Note></BottomSheet>
  );
  return (
    <BottomSheet open title={ilk?.etiket ? 'Kooperatif yemini stoğa ekle' : 'Yem alımı'} onClose={kapat}>
      <div className="form">
        {ilk?.etiket && !ilk.feedId && <Note icon={Info}>Bu yem stok listenizde bulunamadı. Listeden seçin veya önce Stok kartından "Yem ekle" ile tanımlayın.</Note>}
        <Alan etiket="Yem" id="alim-yem" hata={hatalar.yem}>
          <select id="alim-yem" className="inp" value={feedId} onChange={(e) => yemSec(e.target.value)}>
            {veri.yemler.map((x) => <option key={x.id} value={x.id}>{x.ad}</option>)}
          </select>
        </Alan>
        <TarihAlani etiket="Alım tarihi" deger={tarih} onChange={setTarih} />
        {torbali && <Segmented big label="Birim" value={birim} onChange={(b) => { setBirim(b); setFiyat(fiyatOneri(y, b)); }} options={[{ v: 'torba', l: `Torba (${nf(y!.torbaKg!)} kg)` }, { v: 'kg', l: 'Kilogram' }]} />}
        {balyali && <Segmented big label="Birim" value={birim} onChange={(b) => { setBirim(b); setFiyat(fiyatOneri(y, b)); }} options={[{ v: 'balya', l: `Balya (≈${nf(y!.balyaKg!)} kg)` }, { v: 'kg', l: 'Kilogram' }]} />}
        <div className="grid2">
          <SayiAlani etiket={birim === 'torba' ? 'Torba sayısı' : birim === 'balya' ? 'Balya sayısı' : 'Miktar'} birim={birim === 'kg' ? 'kg' : birim} deger={miktar} onChange={setMiktar} hata={hatalar.miktar} otomatikOdak />
          <SayiAlani etiket={birim === 'torba' ? 'Torba fiyatı' : birim === 'balya' ? 'Balya fiyatı' : 'Kg fiyatı'} birim={`₺/${birim}`} deger={fiyat} onChange={setFiyat} hata={hatalar.fiyat}
            ipucu={birim === 'torba' && listeFiyat ? (listeKg && listeHam ? `Listede ${nf(listeKg)} kg'lık ₺${nf(listeHam, 0)}` : `Listede ₺${nf(listeFiyat, 0)}`) : undefined} />
        </div>
        <Segmented big label="Nereden alındı" value={tedarikci} onChange={setTedarikci} options={[{ v: 'Kooperatif', l: 'Kooperatiften' }, { v: 'Diğer', l: 'Başka yerden' }]} />
        {tedarikci === 'Diğer' && <>
          <MetinAlani etiket="Tedarikçi / bayi adı (isteğe bağlı)" deger={bayi} onChange={setBayi} hata={hatalar.bayi} yerTutucu="Ör. Yılmaz Yem" />
          {oneriler.length > 0 && <div className="cipler" aria-label="Önceki tedarikçiler">{oneriler.map((o) => <button key={o} type="button" className={`cip ${bayi === o ? 'on' : ''}`} onClick={() => setBayi(o)}>{o}</button>)}</div>}
        </>}
        <MetinAlani etiket="Fiş / fatura no (isteğe bağlı)" deger={fis} onChange={setFis} yerTutucu="Ör. A-1042" />
        {fiyatFarkli && listeKilitli && <small className="muted">Liste fiyatını kooperatifiniz belirler; bu alım yazdığınız fiyatla kaydedilir.</small>}
        {listeyeYazilir && <Anahtar etiket="Fiyat listesini bu fiyatla güncelle" alt={`${y!.ad} torba fiyatı ${fmtDs(tarih)} itibarıyla ₺${nf(f, 0)} olur`} acik={listeyeYaz} onChange={setListeyeYaz} />}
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
  const [neden, setNeden] = useState('');
  const [not, setNot] = useState('');
  const [hata, setHata] = useState('');
  const [k, setK] = useState(false);
  const n = sayi(v, NaN), kg = birim === 'torba' && y.torbaKg ? n * y.torbaKg : n;
  const fark = Number.isNaN(kg) || v.trim() === '' ? null : Math.round((kg - y.kg) * 10) / 10;
  const kaydet = async () => {
    if (Number.isNaN(n) || n < 0) { setHata('Depodaki miktarı girin.'); return; }
    setK(true);
    const ac = [neden, not.trim()].filter(Boolean).join(': ');
    const e = await w.yemSayim(id, kg, ac || undefined);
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
        {fark != null && <div className="ozet num"><div><span>Fark</span><b className={fark < 0 ? 'neg' : 'pos'}>{fark >= 0 ? '+' : '−'}{kgS(Math.abs(fark))} kg{y.kg > 0 ? ` (${fark >= 0 ? '+' : '−'}%${nf(Math.abs(fark) / y.kg * 100, 1)})` : ''}</b></div></div>}
        {fark != null && fark !== 0 && <>
          <div className="lbl">Farkın nedeni (isteğe bağlı)</div>
          <div className="sayim-neden" role="radiogroup" aria-label="Farkın nedeni">
            {SAYIM_NEDEN.map((x) => <button key={x.v} type="button" role="radio" aria-checked={neden === x.v} className={neden === x.v ? 'on' : ''} onClick={() => setNeden(neden === x.v ? '' : x.v)}>
              {x.v}{x.a && <small>{x.a}</small>}</button>)}
          </div>
          <MetinAlani etiket="Not (isteğe bağlı)" deger={not} onChange={setNot} yerTutucu="Ör. üst kısım kurumuş" />
        </>}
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
    fiyatKod: (y ? y.fiyatKod ?? '' : 'sutyem') as FiyatKod | '', min: yaz(y?.minStokKg ?? null),
    bkm: yaz(y?.besin?.km ?? null), bhp: yaz(y?.besin?.hp ?? null), bme: yaz(y?.besin?.me ?? null), paket: y ? (y.torbaKg ? 'torba' : y.balyaKg ? 'balya' : 'dokme') : 'torba' });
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
    const bkm = sayi(f.bkm, NaN), bhp = sayi(f.bhp, NaN), bme = sayi(f.bme, NaN);
    if (f.bkm.trim() && !(bkm >= 5 && bkm <= 100)) h.bkm = 'Kuru madde 5 ile 100 arasında olmalı (%).';
    if (f.bhp.trim() && !(bhp >= 0 && bhp <= 70)) h.bhp = 'Ham protein 0 ile 70 arasında olmalı (%).';
    if (f.bme.trim() && !(bme >= 0 && bme <= 4000)) h.bme = 'Metabolik enerji 0 ile 4000 kcal/kg arasında olmalı.';
    setHatalar(h);
    if (Object.keys(h).length) return;
    setK(true);
    const e = await w.yemKartKaydet({ ad: f.ad, grup: f.grup, torbaKg: f.paket === 'torba' ? torba : undefined, balyaKg: f.paket === 'balya' ? balya : undefined,
      fiyatKod: f.fiyatKod || undefined, minStokKg: f.min.trim() ? min : undefined,
      besin: { km: f.bkm.trim() ? bkm : undefined, hp: f.bhp.trim() ? bhp : undefined, me: f.bme.trim() ? bme : undefined } }, y?.id);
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
        <BesinAlanlari f={f} set={set} hatalar={hatalar} />
        {hatalar.genel && <Note ton="danger" icon={CircleAlert}>{hatalar.genel}</Note>}
        <button className="btn primary block" onClick={kaydet} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </div>
    </BottomSheet>
  );
}

/** Yem kartında etiketteki besin değerleri (isteğe bağlı; Sürüm 3.68) */
function BesinAlanlari({ f, set, hatalar }: { f: { ad: string; grup: string; bkm: string; bhp: string; bme: string }; set: (k: 'bkm' | 'bhp' | 'bme') => (v: string) => void; hatalar: Record<string, string> }) {
  const { veri } = useVeri();
  const k = tabloAnahtari({ ad: f.ad, grup: f.grup });
  const t = k ? BESIN_TABLO[k] : null;
  const dolu = !!(f.bkm || f.bhp || f.bme);
  const [acik, setAcik] = useState(dolu);
  const d = besinDegeri({ ad: f.ad, grup: f.grup, besin: { km: f.bkm.trim() ? sayi(f.bkm, NaN) || undefined : undefined, hp: f.bhp.trim() ? sayi(f.bhp, NaN) : undefined, me: f.bme.trim() ? sayi(f.bme, NaN) : undefined } });
  return (
    <div className="besin-alan">
      <button type="button" className="linkbtn" aria-expanded={acik} onClick={() => setAcik(!acik)}><Flame aria-hidden />Besin değerleri (enerji hesabı için){dolu ? '' : ' • isteğe bağlı'}<ChevronRight aria-hidden className={acik ? 'don' : ''} /></button>
      <small className="muted">{t ? <>Boş bırakılırsa tablo değeri kullanılır: <b>{t.ad}</b> (%{t.km} KM, %{nf((t.hp * t.km) / 100, 1)} HP).</> : 'Bu tür için tablo değeri yok; enerji hesabına katılması için etiketteki değerleri girin.'}</small>
      {acik && (veri.besinEki === false
        ? <Note ton="warn" icon={Info}>Etiket değerlerini kaydetmek için yönetici Supabase'de <b>20261230000001_yem_besin.sql</b> dosyasını çalıştırmalı. O zamana kadar tablo değerleri kullanılır.</Note>
        : <>
          <small className="muted">Torba etiketindeki değerleri yazın (yem hâlinde). Kaba yemde analiz yaptırdıysanız sonuçlarını girebilirsiniz.</small>
          <div className="grid3">
            <SayiAlani etiket="Kuru madde" birim="%" deger={f.bkm} onChange={set('bkm')} hata={hatalar.bkm} yerTutucu={t ? String(t.km) : '88'} />
            <SayiAlani etiket="Ham protein" birim="%" deger={f.bhp} onChange={set('bhp')} hata={hatalar.bhp} yerTutucu={t ? nf((t.hp * t.km) / 100, 1) : ''} />
            <SayiAlani etiket="Metabolik enerji" birim="kcal/kg" deger={f.bme} onChange={set('bme')} hata={hatalar.bme} yerTutucu="ör. 2700" />
          </div>
          {d && <small className="muted num">Hesapta kullanılacak (kuru maddede): %{nf(d.km, 0)} KM • {nf(d.nel, 2)} MJ NEL/kg • %{nf(d.hp, 1)} HP</small>}
        </>)}
    </div>
  );
}

/* ---------- En ucuz dengeli rasyon (Sürüm 3.69) ---------- */
/**
 * En ucuz dengeli rasyon önerisi (Sürüm 3.69; 4.50: yalnız stoktaki yemler seçeneği, fiyatı bilinmeyen yem tahmini fiyatla,
 * stok kaç gün yeter, "Önerilen rasyonu kullan" ile tek dokunuşta kaydetme).
 */
function EnUcuzRasyon({ grup, adet, inekSut, acik0, mevcut, aktar, kullan, aktarAd = 'Bu rasyonu forma aktar', baslik = true }: { grup: YemGrubu; adet: number; inekSut?: number; acik0: boolean; mevcut: number; aktar: (k: Record<string, number>) => void;
  /** verilirse "Önerilen rasyonu kullan" düğmesi çıkar ve öneri doğrudan kaydedilir */ kullan?: (k: Record<string, number>) => Promise<void>; aktarAd?: string; /** iç başlık (öneri penceresinde pencere başlığı yeterli) */ baslik?: boolean }) {
  const { veri } = useVeri();
  const sagmal = grup === 'Sağmal İnek';
  const [acik, setAcik] = useState(acik0);
  const [sut, setSut] = useState(yaz(inekSut ? Math.round(inekSut) : 25));
  const [s, setS] = useState<OptimSonuc | null>(null);
  const [aktarildi, setAktarildi] = useState(false);
  const stokVar = veri.yemler.some((y) => y.kg > 0);
  const [eldeki, setEldeki] = useState(stokVar);
  const [kayit, setKayit] = useState(false);
  const ad = (id: string) => veri.yemler.find((y) => y.id === id)?.ad ?? '';
  const sutKg = sayi(sut, NaN);
  const hesapla = (el = eldeki) => { setAktarildi(false); setS(enUcuzRasyon(veri.yemler, grup, sagmal ? sutKg : undefined, { eldeki: el, fiyatsizTahmin: true, basSayisi: adet })); };
  // açılışta (ör. Enerji hesabından gelince) hemen hesapla
  useEffect(() => { if (acik0) hesapla(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  const b = s?.durum === 'tamam' ? rasyonBesin(s.kalem, veri.yemler, grup, sagmal ? sutKg : undefined) : null;
  const fiyatsiz = s?.disarida.filter((x) => x.neden === 'fiyat') ?? [];
  const besinsiz = s?.disarida.filter((x) => x.neden === 'besin') ?? [];
  const stoksuz = s?.disarida.filter((x) => x.neden === 'stok') ?? [];
  if (!acik) return <button type="button" className="btn block optim-dug" onClick={() => { setAcik(true); hesapla(); }}><Calculator aria-hidden />Eldeki yemlerle rasyon öner</button>;
  return (
    <div className="optim">
      {baslik && <div className="optim-bas"><Calculator aria-hidden /><b>Rasyon önerisi (en ucuz dengeli)</b></div>}
      <small className="muted">{sagmal ? 'Hedef süt için' : 'Bu grubun'} ihtiyacını karşılayan en ucuz rasyon; yemlerinizin fiyatı ve besin değeriyle hesaplanır.</small>
      {sagmal && <div className="optim-sut">
        <SayiAlani etiket="Hedef süt (inek başına)" birim="L/gün" deger={sut} onChange={(v) => { setSut(v); setS(null); }} ipucu={inekSut ? `Sürünün son 7 gün ortalaması: ${nf(inekSut, 1)} L` : 'Süt kaydı olmadığı için 25 L önerildi.'} />
        <button type="button" className="btn primary" onClick={() => hesapla()} disabled={!(sutKg >= 5 && sutKg <= 60)}>Hesapla</button>
      </div>}
      {stokVar && <Anahtar etiket="Yalnız stokta olan yemler" acik={eldeki} onChange={(v) => { setEldeki(v); hesapla(v); }}
        alt={eldeki ? 'Deponuzda olan yem, saman, silaj… ile kurulur.' : 'Stokta olmayan ama listenizdeki yemler de kullanılabilir (almanız gerekir).'} />}
      {s?.durum === 'yem-yok' && <Note ton="warn" icon={CircleAlert}>{eldeki ? 'Stokta besin değeri bilinen yem yok. Yem alımlarını girin ya da "Yalnız stokta olan yemler"i kapatın.' : 'Besin değeri bilinen yem yok. Yem sayfasından kullandığınız yemleri ekleyin.'}</Note>}
      {s?.durum === 'yok' && <Note ton="warn" icon={CircleAlert}>
        <b>Elinizdeki yemlerle {sagmal ? `${nf(sutKg, 0)} litre süt için ` : ''}dengeli rasyon kurulamıyor.</b>{' '}
        {s.eksik?.length ? <>Yetmeyen: <b>{s.eksik.map((k) => IHTIYAC_AD[k]).join(' veya ')}</b>. {IHTIYAC_ONERI[s.eksik[0]]}</>
          : grup === 'Buzağı' ? 'Buzağı için başlangıç yemi (buzağı yemi) gerekir; ekleyip alımını fiyatıyla girin.' : 'Daha çok yem çeşidi gerekiyor (kaba yem, enerji ve protein kaynağı).'}
        {sagmal && ' Daha düşük bir süt hedefi de deneyebilirsiniz.'}
        {eldeki && ' "Yalnız stokta olan yemler"i kapatıp listenizdeki diğer yemlerle de deneyebilirsiniz.'}
      </Note>}
      {s?.durum === 'tamam' && b && <>
        <div className="oneri-ozet num" role="status">
          <span className={b.durum && Object.values(b.durum).every((d) => d === 'uygun') ? 'oo-ok' : 'oo-warn'}>{b.durum && Object.values(b.durum).every((d) => d === 'uygun') ? <Check aria-hidden /> : <CircleAlert aria-hidden />}
            {b.durum && Object.values(b.durum).every((d) => d === 'uygun') ? 'İhtiyacı karşılıyor' : 'Kontrol edin'}</span>
          <span><b>{Object.keys(s.kalem).length}</b> yem</span>
          <span><b>{tl(s.tl, 0)}</b> /baş/gün</span>
          {mevcut > s.tl + 0.5 && <span className="pos">{adet > 1 ? 'sürüde ' : ''}günde <b>{tl((mevcut - s.tl) * Math.max(1, adet), 0)}</b> tasarruf</span>}
        </div>
        {s.kisaStok && <Note ton="warn" icon={CircleAlert}>Stoktaki yemlerle her yem en az 7 gün yetecek şekilde kurulamadı; kırmızı işaretli yemi yakında almanız gerekir.</Note>}
        <div className="glist">
          {Object.entries(s.kalem).map(([id, kg]) => { const y = veri.yemler.find((x) => x.id === id)!; const th = s.tahmini.includes(id);
            const sinif = besinDegeri(y)?.sinif;
            const gun = adet > 0 && y.kg > 0 ? Math.floor(y.kg / (kg * adet)) : null; return (
            <div key={id} className="grow statik"><span className="g1"><b>{sinif && <i className={`yem-tur ${sinif}`} aria-hidden />}{ad(id)}</b><small className="num">{sinif === 'kaba' ? 'kaba yem · ' : sinif === 'kesif' ? 'kesif yem · ' : ''}{th ? 'fiyatı yok (tahmini)' : `${tl(y.ortKgFiyat, 2)} / kg`}</small></span>
              <span className="g2 num"><b>{kgS(kg)} kg</b><small>{y.kg > 0 ? (gun != null ? <span className={gun < 7 ? 'neg' : undefined}>stok ~{nf(gun)} gün</span> : `stok ${kgS(y.kg)} kg`) : <span className="neg">stokta yok</span>}</small></span></div>); })}
        </div>
        <div className="ozet num">
          <div><span>Baş başına maliyet{s.tahmini.length ? ' (yaklaşık)' : ''}</span><b>{tl(s.tl, 2)} / gün</b></div>
          {adet > 0 && <div><span>Grubun günlük yemi ({adet} baş)</span><b>{kgS(Object.values(s.kalem).reduce((t, x) => t + x, 0) * adet)} kg</b></div>}
          {mevcut > 0 && <div><span>Şu anki rasyon</span><b>{tl(mevcut, 2)} / gün</b></div>}
          {mevcut > 0 && Math.abs(mevcut - s.tl) >= 0.5 && <div><span>{mevcut > s.tl ? 'Tasarruf' : 'Fark'}</span><b className={mevcut > s.tl ? 'pos' : undefined}>{tl(Math.abs(mevcut - s.tl), 2)} / gün</b></div>}
          {mevcut > s.tl + 0.5 && adet > 0 && <div><span>{adet} hayvanda aylık</span><b className="pos">{tl((mevcut - s.tl) * 30 * adet, 0)}</b></div>}
        </div>
        <IhtiyacKontrol b={b} grup={grup} />
        {mevcut > 0 && mevcut < s.tl - 0.5 && <small className="muted">Şu anki rasyonunuz daha ucuz ama ihtiyacı karşılamıyor olabilir; "Enerji hesabı"na bakın.</small>}
        {s.tahmini.length > 0 && <small className="muted">Fiyatı bilinmeyen {s.tahmini.map(ad).join(', ')} için aynı türdeki yemlerin ortalama fiyatı varsayıldı; alımını fiyatıyla girince maliyet kesinleşir.</small>}
        {kullan && <button type="button" className="btn block primary" disabled={kayit} onClick={async () => { setKayit(true); await kullan(s.kalem); setKayit(false); }}><Check aria-hidden />{kayit ? 'Kaydediliyor…' : 'Önerilen rasyonu kullan'}</button>}
        <button type="button" className="btn block" onClick={() => { aktar(s.kalem); setAktarildi(true); }}><Pencil aria-hidden />{aktarildi ? 'Forma aktarıldı – kaydetmeyi unutmayın' : aktarAd}</button>
      </>}
      {fiyatsiz.length > 0 && <small className="muted">Fiyatı olmadığı için hesaba katılmadı: {fiyatsiz.map((x) => ad(x.id)).join(', ')}.</small>}
      {besinsiz.length > 0 && <small className="muted">Besin değeri bilinmediği için katılmadı: {besinsiz.map((x) => ad(x.id)).join(', ')}.</small>}
      {stoksuz.length > 0 && <small className="muted">Stokta olmadığı için katılmadı: {stoksuz.map((x) => ad(x.id)).join(', ')}.</small>}
      <small className="muted">Mineral, tuz ve vitamin ayrıca verilir. Hesap ortalama besin değerleriyle yapılır; rasyonu değiştirirken 7–10 günde yavaş yavaş geçin.</small>
    </div>
  );
}

/** Örnek rasyondan başla (Sürüm 3.70): bilgi bankasındaki örnekleri işletmenin yemlerine eşleyip forma yazar */
function OrnekBaslat({ grup, aktar }: { grup: YemGrubu; aktar: (k: Record<string, number>) => void }) {
  const { veri } = useVeri();
  const nav = useNavigate();
  const [acik, setAcik] = useState(false);
  const [sonuc, setSonuc] = useState<(Eslesme & { ad: string }) | null>(null);
  const liste = ORNEK_RASYON.filter((o) => o.grup === grup);
  if (!liste.length) return null;
  if (!acik) return <button type="button" className="btn block" onClick={() => setAcik(true)}><BookOpenText aria-hidden />Örnek rasyondan başla</button>;
  return (
    <div className="optim ornek-ras">
      <div className="optim-bas"><BookOpenText aria-hidden /><b>Örnek rasyondan başla</b></div>
      <small className="muted">Seçtiğiniz örnek elinizdeki yemlerle forma yazılır; sonra kendi yemlerinize göre düzeltip kaydedin.</small>
      {liste.map((o) => (
        <button key={o.id} type="button" className="ornek-sec" onClick={() => { const e = ornegiEsle(o, veri.yemler); aktar(e.kalem); setSonuc({ ...e, ad: o.ad }); }}>
          <b>{o.ad}</b><small>{o.kalem.map((x) => `${BESIN_TABLO[x.k].ad.replace(/\s*\(.*\)$/, '')} ${nf(x.kg, 1)}`).join(' • ')} kg</small>
        </button>
      ))}
      {sonuc && <Note ton={sonuc.eksik.length ? 'warn' : undefined} icon={sonuc.eksik.length ? CircleAlert : Check}>
        <b>{sonuc.ad}</b> forma yazıldı – kaydetmeyi unutmayın.
        {sonuc.yerine.length > 0 && <> Benzeri kullanıldı: {sonuc.yerine.map((x) => `${x.ornek} yerine ${x.yem}`).join(', ')}.</>}
        {sonuc.eksik.length > 0 && <> Elinizde olmayan: <b>{sonuc.eksik.join(', ')}</b> – yem kartı ekleyin ya da başka yemle tamamlayın.</>}
      </Note>}
      <button type="button" className="btn ghost sm" onClick={() => nav('/bilgi/ornek-rasyonlar')}><BookOpenText aria-hidden />Örnekleri bilgi bankasında oku</button>
    </div>
  );
}

/** Süt başına yem maliyeti kartı (Sürüm 3.69) */
function SutMaliyetKarti({ sm }: { sm: SutYemMaliyet }) {
  const H = sm.haftalar.filter((h) => h.kgBasi != null);
  const enC = Math.max(...H.map((h) => h.kgBasi!), sm.suru ?? 0, 0.01);
  return (
    <Card title="1 litre sütün yem maliyeti" icon={BadgePercent} className="mob-2">
      {sm.suru == null ? <Note icon={Info}>Hesap için son 7 günün süt kaydı ve rasyonda fiyatı bilinen yem gerekir.</Note> : <>
        <div className="sm-buyuk num"><b>{tl(sm.suru, 2)}</b><span>/ litre süt</span></div>
        <small className="muted num">Bugünkü rasyonla bütün sürünün günlük yemi ÷ günde ortalama {nf(sm.gunlukSut, 0)} litre süt (son 7 gün). Kuru inek, düve ve buzağının yemi de sütün maliyetine dahildir.</small>
        <div className="ozet num">
          {sm.sagmal != null && <div><span>Yalnız sağmal ineklerin yemi</span><b>{tl(sm.sagmal, 2)} / L</b></div>}
          {sm.sutFiyat != null && <>
            <div><span>Süt fiyatı</span><b>{tl(sm.sutFiyat, 2)} / L</b></div>
            <div><span>Yemden sonra kalan</span><b className={sm.sutFiyat - sm.suru >= 0 ? 'pos' : 'neg'}>{tl(sm.sutFiyat - sm.suru, 2)} / L</b></div>
          </>}
        </div>
        {sm.sutFiyat != null && (() => { const pay = sm.suru / sm.sutFiyat; return (
          <div className="sm-pay" role="img" aria-label={`Süt fiyatının yüzde ${nf(pay * 100, 0)}'i yeme gidiyor`}>
            <div className="sm-cubuk"><span className={pay > 0.65 ? 'yuksek' : pay > 0.5 ? 'orta' : ''} style={{ width: `${Math.min(100, pay * 100)}%` }} /></div>
            <small className="num">Süt fiyatının <b>%{nf(pay * 100, 0)}</b>'i yeme gidiyor{pay > 0.65 ? ' – yüksek; en ucuz dengeli rasyonu deneyin' : pay > 0.5 ? ' – orta' : ' – iyi'}.</small>
          </div>); })()}
      </>}
      {H.length > 0 && <>
        <div className="lbl-ara">Son haftalar (gerçekleşen)</div>
        <div className="sm-hafta">
          {sm.haftalar.map((h) => (
            <div key={isoKey(h.bas)} className="sm-h">
              <div className="sm-h-c"><span style={{ height: `${h.kgBasi ? Math.max(6, (h.kgBasi / enC) * 100) : 0}%` }} /></div>
              <b className="num">{h.kgBasi != null ? nf(h.kgBasi, 2) : '—'}</b>
              <small className="num">{fmtDs(h.bas)}</small>
            </div>
          ))}
        </div>
        <small className="muted">Stoktan düşen yem × son alım fiyatı ÷ o hafta sağılan süt (₺/L).</small>
      </>}
    </Card>
  );
}
const isoKey = (d: Date) => d.getTime();

/* ---------- Rasyon önerisi (Sürüm 4.50) ---------- */
/** Grup seçilir; eldeki yemlerle en ucuz dengeli rasyon hesaplanır, enerji/protein gösterilir, "Önerilen rasyonu kullan" ile kaydedilir */
function RasyonOneri({ grup, sec, adet, inekSut, mevcut, kapat, duzenle }: { grup: YemGrubu; sec: (g: YemGrubu) => void; adet: Record<YemGrubu, number>; inekSut?: number; mevcut: number;
  kapat: () => void; duzenle: (k: Record<string, number>) => void }) {
  const { veri, yaz: w } = useVeri();
  const { toast } = useApp();
  const [hata, setHata] = useState('');
  return (
    <BottomSheet open title="Rasyon önerisi" onClose={kapat}>
      <div className="form">
        <div className="field"><label className="lbl" htmlFor="oneri-grup">Hangi grup için?</label>
          <select id="oneri-grup" className="inp" value={grup} onChange={(e) => { setHata(''); sec(e.target.value as YemGrubu); }}>
            {GRUPLAR.map((g) => <option key={g} value={g}>{g} ({adet[g]} baş){Object.values(veri.rasyon[g] ?? {}).some((x) => x > 0) ? '' : ' – rasyon yok'}</option>)}
          </select></div>
        <EnUcuzRasyon key={grup} grup={grup} adet={adet[grup]} inekSut={inekSut} acik0 mevcut={mevcut} aktar={duzenle} aktarAd="Düzenleyerek kullan" baslik={false}
          kullan={async (k) => { const e = await w.rasyonKaydet(grup, k); if (e) { setHata(e); return; } toast(`${grup} için önerilen rasyon kaydedildi (bugünden geçerli)`); kapat(); }} />
        {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
        <span className="muted">Yeni rasyon bugünden geçerli olur, stok her gün buna göre düşer. Geçmiş günlerin tüketimi değişmez.</span>
      </div>
    </BottomSheet>
  );
}

/* ---------- Rasyon düzenle ---------- */
function RasyonFormu({ grup, adet, kapat, inekSut, optimAc = false, ilk }: { grup: YemGrubu; adet: number; kapat: () => void; inekSut?: number; optimAc?: boolean; /** öneriden "Düzenleyerek kullan" (Sürüm 4.50) */ ilk?: Record<string, number> }) {
  const { veri, yaz: w } = useVeri();
  const { toast } = useApp();
  const r = ilk ?? veri.rasyon[grup] ?? {};
  const [d, setD] = useState<Record<string, string>>(() => Object.fromEntries(veri.yemler.map((y) => [y.id, yaz(r[y.id] ?? null, 2)])));
  const [hata, setHata] = useState('');
  const [k, setK] = useState(false);
  const kalem = Object.fromEntries(Object.entries(d).map(([id, v]) => [id, sayi(v, 0)]));
  const basToplam = Object.values(kalem).reduce((t, x) => t + (Number.isNaN(x) ? 0 : x), 0);
  const maliyet = veri.yemler.reduce((t, y) => t + (kalem[y.id] || 0) * y.ortKgFiyat, 0);
  const aktar = (k: Record<string, number>) => { setD(Object.fromEntries(veri.yemler.map((y) => [y.id, yaz(k[y.id] ?? null, 2)]))); setHata(''); };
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
        <EnUcuzRasyon grup={grup} adet={adet} inekSut={inekSut} acik0={optimAc} mevcut={maliyet} aktar={aktar}
          kullan={async (k) => { const e = await w.rasyonKaydet(grup, k); if (e) { setHata(e); return; } toast(`${grup} için önerilen rasyon kaydedildi (bugünden geçerli)`); kapat(); }} />
        {!optimAc && <OrnekBaslat grup={grup} aktar={aktar} />}
        {veri.yemler.map((y, i) => (
          <SayiAlani key={y.id} etiket={y.ad} birim="kg/baş" deger={d[y.id] ?? ''} onChange={(v) => { setD({ ...d, [y.id]: v }); setHata(''); }} otomatikOdak={i === 0} yerTutucu=""
            ipucu={veri.isletme.rol !== 'personel' && !(y.ortKgFiyat > 0) && (kalem[y.id] || 0) > 0 ? 'Fiyatı yok: maliyete katılmaz. Alımını fiyatıyla girince hesaplanır.' : undefined} />
        ))}
        <div className="ozet num" aria-live="polite">
          <div><span>Baş başına günlük</span><b>{kgS(basToplam)} kg</b></div>
          <div><span>Grubun günlük tüketimi</span><b>{kgS(basToplam * adet)} kg</b></div>
          {veri.isletme.rol !== 'personel' && maliyet > 0 && <div><span>Baş başına maliyet</span><b>{tl(maliyet, 2)} / gün</b></div>}
        </div>
        {(() => { const b = rasyonBesin(Object.fromEntries(Object.entries(kalem).filter(([, x]) => x > 0)), veri.yemler, grup, inekSut); const o = besinOnerileri(b, grup);
          return b.kmKg > 0 && <div className="besin-canli" aria-live="polite">
            <BesinSatiri b={b} />
            {o.length > 0 ? <small className="besin-uyari">{o[0]}{o.length > 1 ? ` (+${o.length - 1} öneri daha; kaydettikten sonra "Enerji hesabı"nda görünür)` : ''}</small> : <small className="besin-tamam"><Check aria-hidden />Önerilen aralıklarda</small>}
          </div>; })()}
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
