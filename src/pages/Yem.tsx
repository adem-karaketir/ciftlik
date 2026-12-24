import { useEffect, useMemo, useState } from 'react';
import { Aciklama } from '../components/Kisalt';
import { useSearchParams } from 'react-router-dom';
import { Calculator, ChevronRight, CircleAlert, Flame, History, Info, Package, Plus, ShoppingCart, Undo2, Utensils, Wheat } from 'lucide-react';
import { rasyonBesin } from '../domain/besin';
import { sutYemMaliyeti } from '../domain/yemMaliyet';
import { yemFiyatCizelgesi } from '../domain/karlilik';
import { useVeri } from '../data/VeriContext';
import type { YemGrubu } from '../domain/hayvan';
import { stokTahmini } from '../domain/stok';
import { GRUPLAR, hareketListesi, minStokDurumu, ozelRasyonOzeti, rasyonOzeti, type HareketFiltre, type HareketSatiri } from '../domain/yemOzet';
import { tercihYaz, useTercih } from '../lib/tercih';
import { GorunumSecici } from '../components/GorunumSecici';
import { fiyatTarihte } from '../domain/fiyat';
import { addDays, fmtD, fmtDs, kgS, nf, tl, today } from '../lib/format';
import { BesinSatiri } from '../components/RasyonOneriKutusu';
import { Badge, Card, EmptyState, Note, Segmented } from '../components/ui';
import { SayfaBanner } from '../components/Foto';
import { KoopGelenYem, type AlimIlk } from '../components/KoopGelenYem';
import type { Yem as YemT, YemHareket } from '../domain/types';
import { SEVIYE_TON, TUR_AD, ozelRasyonlar, yemHesap } from './yemOrtak';
import { OzelRasyonListesi, MinSatiri, KabaKesif, BesinDetay, SutMaliyetKarti, RasyonOneri, RasyonFormu } from './YemRasyon';
import { HareketDetay, YemDetay, AlimFormu, SayimFormu, YemKartFormu, IptalOnay } from './YemFormlar';

export { GRUPLAR };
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
  const [besinAc, setBesinAc] = useState(false); // Sürüm 5.13: kapalıyken yalnız hedef dışı değerler görünür
  const [filtre, setFiltre] = useState<HareketFiltre>('hepsi');
  const [fYem, setFYem] = useState('');
  const [donem, setDonem] = useState('30');
  const [adet, setAdet] = useState(5);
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
    sutFiyat: fiyatTarihte(veri.fiyatlar.sut, today()) ?? undefined, bugun: today(), fiyat: yemFiyatCizelgesi(veri) }), [veri.sut, tuketim, veri.yemler, ras, veri.fiyatlar.sut, veri.yemHareket, veri.fiyatlar]);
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
          <Segmented label="Hareket türü" value={filtre} onChange={(v) => { setFiltre(v); setAdet(5); }}
            options={[{ v: 'hepsi', l: 'Tümü' }, { v: 'alim', l: 'Alım' }, { v: 'tuketim', l: 'Tüketim' }, { v: 'sayim', l: 'Sayım' }, { v: 'fire', l: 'Fire / iade' }]} />
          <div className="grid2">
            <select className="inp" aria-label="Yem" value={fYem} onChange={(e) => { setFYem(e.target.value); setAdet(5); }}>
              <option value="">Bütün yemler</option>{veri.yemler.map((y) => <option key={y.id} value={y.id}>{y.ad}</option>)}
            </select>
            <select className="inp" aria-label="Dönem" value={donem} onChange={(e) => { setDonem(e.target.value); setAdet(5); }}>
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
                    {besinAc && r.kesif + r.kaba > 0 && <KabaKesif kesif={r.kesif} kaba={r.kaba} />}
                    <BesinSatiri yalnizUyari={!besinAc} b={rasyonBesin(veri.rasyon[g] ?? {}, veri.yemler, g, sk(g))} /></>
                  : <span className="eksik">Rasyon yok{yonetici ? ' • Gir' : ''}</span>}</span>
                <span />
                {yonetici ? <ChevronRight aria-hidden className="chev" /> : <span />}
              </Kap>
            );
          })}
          {ras.satirlar.some((r) => r.kalemler.length) && <button type="button" className="linkbtn ras-besin-ac" aria-expanded={besinAc} onClick={() => setBesinAc(!besinAc)}>{besinAc ? 'Ayrıntıları gizle' : 'Bütün besin değerlerini göster'}</button>}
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
        <Aciklama baslik="Kesif, kaba ve maliyet nasıl hesaplanıyor?">Kesif: süt, besi ve buzağı yemi. Kaba: saman, silaj, kuru ot / yonca. Oranlar verilen kg'a (yaş ağırlık) göredir; maliyet son alım fiyatlarından hesaplanır. Enerji hesabındaki kaba yem payı ise kuru maddeye göredir.</Aciklama>
      </Card>
      {yonetici && <SutMaliyetKarti sm={sm} />}
      </div>
      </div>

      {alim !== null && <AlimFormu feedId0={alim} ilk={alimIlk} kapat={() => { setAlim(null); setAlimIlk(undefined); }} />}
      {detay && <YemDetay id={detay} gunluk={gunluk[detay] ?? 0} tuketim={tuketim} kapat={() => setDetay(null)}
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
