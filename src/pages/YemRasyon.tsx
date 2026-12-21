/**
 * Yem › Rasyon (Sürüm 4.59'da Yem.tsx'ten ayrıldı): grup rasyonu formu, rasyon önerisi, besin/enerji ayrıntısı (KM, enerji, protein,
 * NDF, Ca/P), örnek rasyon, 1 litre sütün yem maliyeti, hayvana özel rasyonlar.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgePercent, BookOpenText, Calculator, Check, ChevronRight, CircleAlert, Flame, Info, Pencil, Utensils } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { besinOnerileri, CA_P_ORAN, HEDEF, rasyonBesin, BESIN_TABLO, type Durum } from '../domain/besin';
import { type SutYemMaliyet } from '../domain/yemMaliyet';
import { ORNEK_RASYON, ornegiEsle, type Eslesme } from '../domain/ornekRasyon';
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import type { YemGrubu } from '../domain/hayvan';
import { GRUPLAR, ozelRasyonOzeti, type MinDurum } from '../domain/yemOzet';
import { fmtDs, kgS, nf, tl } from '../lib/format';
import { BesinSatiri, EnUcuzRasyon } from '../components/RasyonOneriKutusu';
import { BottomSheet } from '../components/BottomSheet';
import { SayiAlani, sayi, yaz } from '../components/form';
import { Badge, Card, Note } from '../components/ui';
import { hayvanAdi, kupeKisa } from '../domain/kupeOku';
import { yemHesap, DURUM_AD, f1, isoKey } from './yemOrtak';

/** Sürüm 4.49 (Bölüm 25.4): hayvan bazlı yem açıkken özel rasyonu olan hayvanlar; rasyon hayvanın sayfasından verilir */
export function OzelRasyonListesi({ oz, ad, yonetici }: { oz: ReturnType<typeof ozelRasyonOzeti>; ad: (id: string) => string; yonetici: boolean }) {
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
export function MinSatiri({ m }: { m: MinDurum }) {
  if (!m.tanimli) return null;
  if (m.altinda) return <small className="min-uyari alt">En az {kgS(m.min)} kg — {kgS(m.eksik)} kg eksik</small>;
  if (m.gunSonra != null && m.gunSonra <= 7) return <small className="min-uyari yakin">En az {kgS(m.min)} kg — {m.gunSonra === 0 ? 'bugün' : `${m.gunSonra} gün sonra`} iner</small>;
  return null;
}

/** Kaba / kesif oran çubuğu */
export function KabaKesif({ kesif, kaba, kisa }: { kesif: number; kaba: number; kisa?: boolean }) {
  const k = Math.round(kesif * 100), b = 100 - k;
  return (
    <span className={`kk ${kisa ? 'kisa' : ''}`} role="img" aria-label={`Kesif yüzde ${k}, kaba yüzde ${b}`}>
      <span className="kk-cubuk"><span className="kk-kesif" style={{ width: `${kesif * 100}%` }} /><span className="kk-kaba" style={{ width: `${kaba * 100}%` }} /></span>
      <small className="kk-yazi"><span>Kesif %{k}</span><span>Kaba %{b}</span></small>
    </span>
  );
}

/* ---------- Enerji, kuru madde, protein (Sürüm 3.68) ---------- */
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
export function BesinDetay({ grup, sec, kapat, duzenle, inekSut }: { grup: YemGrubu; sec: (g: YemGrubu) => void; kapat: () => void; duzenle?: (g: YemGrubu, optim?: boolean) => void; inekSut?: number }) {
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
          <HedefCubuk ad="Lif (NDF)" deger={b.ndfYuzde} birim="% KM" hedef={h.ndf} durum={b.durum?.ndf} ust={Math.max(80, b.ndfYuzde * 1.1)} k={0} />
          <HedefCubuk ad="Kalsiyum (Ca)" deger={b.mineral.ca} birim="% KM" hedef={h.ca} durum={b.mineral.durum?.ca} ust={Math.max(h.ca[1] * 1.6, b.mineral.ca * 1.1)} k={2} />
          <HedefCubuk ad="Fosfor (P)" deger={b.mineral.p} birim="% KM" hedef={h.p} durum={b.mineral.durum?.p} ust={Math.max(h.p[1] * 1.6, b.mineral.p * 1.1)} k={2} />
          {b.mineral.oran != null && <small className="muted num">Kalsiyum / fosfor oranı: <b>{nf(b.mineral.oran, 1)}</b> (uygun {nf(CA_P_ORAN[0], 1)}–{nf(CA_P_ORAN[1], 1)})</small>}
          {oneriler.length > 0 ? <Note ton="warn" icon={CircleAlert}><b>Öneriler</b><ul className="besin-oneri">{oneriler.map((x) => <li key={x}>{x}</li>)}</ul></Note>
            : <Note icon={Check}>Rasyon bu grup için önerilen aralıklarda.</Note>}
          <div className="lbl-ara">Yem yem dağılım (baş başına, günlük)</div>
          <div className="tablo-k"><table className="ras-tablo besin-tablo">
            <thead><tr><th>Yem</th><th className="r">Verilen</th><th className="r">KM</th><th className="r">Enerji</th><th className="r">Protein</th></tr></thead>
            <tbody>
              {b.kalemler.map((x) => <tr key={x.id} title={x.d.kaynak}><td><b>{ad(x.id)}</b><small className="muted"> %{f1(x.d.km, 0)} KM • {f1(x.d.nel, 1)} MJ • %{f1(x.d.hp)} HP • %{f1(x.d.ndf, 0)} NDF{x.d.ca != null ? ` • Ca %${f1(x.d.ca, 2)}` : ''}{x.d.p != null ? ` • P %${f1(x.d.p, 2)}` : ''}</small></td>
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
        <small className="muted">Değerler yem türüne göre ortalama tablo değerleridir (KM: kuru madde, MJ: megajul net enerji laktasyon / kg kuru madde, HP: ham protein, NDF: lif, Ca: kalsiyum, P: fosfor). Kesin sonuç için yem analizi ve zooteknist / veteriner görüşü alın.</small>
      </div>
    </BottomSheet>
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
export function SutMaliyetKarti({ sm }: { sm: SutYemMaliyet }) {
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
/** Grup seçilir; eldeki yemlerle en ucuz dengeli rasyon hesaplanır, enerji/protein gösterilir, "Önerilen rasyonu kullan" ile kaydedilir */
export function RasyonOneri({ grup, sec, adet, inekSut, mevcut, kapat, duzenle }: { grup: YemGrubu; sec: (g: YemGrubu) => void; adet: Record<YemGrubu, number>; inekSut?: number; mevcut: number;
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
export function RasyonFormu({ grup, adet, kapat, inekSut, optimAc = false, ilk }: { grup: YemGrubu; adet: number; kapat: () => void; inekSut?: number; optimAc?: boolean; /** öneriden "Düzenleyerek kullan" (Sürüm 4.50) */ ilk?: Record<string, number> }) {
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
