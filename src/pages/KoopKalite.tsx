/**
 * Sürüm 4.17: Kooperatif › Finans › Süt kalitesi.
 * Tahlil girişi (yağ, protein, somatik hücre, bakteri), aylık kalite tablosu, kalite primi/kesintisi ve cariye işleme.
 */
import { useEffect, useMemo, useState } from 'react';
import { aramaEslesir } from '../domain/hayvan';
import { Navigate } from 'react-router-dom';
import { Check, CircleAlert, Download, FlaskConical, Settings2 } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { addDays, ayAd, isoD, nf, parseTL, tl, today } from '../lib/format';
import { Card, EmptyState, Note } from '../components/ui';
import { TarihAlani } from '../components/form';
import { BottomSheet } from '../components/BottomSheet';
import { onayla } from '../components/Onay';
import { xlsxIndir } from '../lib/xlsx';
import { aylikHesap, ayAnahtar } from '../domain/kooperatif';
import { ayKalite, kademeDurum, kuralHatasi, primAciklama, primHesap, primTutar, VARSAYILAN_KURAL, type KaliteKural, type KaliteTahlil } from '../domain/kalite';
import { demoPrimIsle, KALITE_EK, kaliteGetir, kaliteKaydet, kuralKaydet, primIslenenler, type TahlilGirdi } from '../data/koopKalite';
import { paraHata } from '../data/koopPara';
import { sonucBelirsizMi } from '../data/tekSefer';
import { FinansSekme } from './KoopFinans';
import { cariGonder, YAZILMADI } from '../components/cariGonder';
import { useKoop } from './koopBaglam';

const bos = (v: number | undefined, d: number) => (v == null ? '' : nf(v, d).replace(/\./g, ''));
const oku = (s: string) => (s.trim() === '' ? undefined : parseTL(s));
const ALANLAR = [
  { k: 'yag', ad: 'Yağ', birim: '%', d: 2 },
  { k: 'protein', ad: 'Protein', birim: '%', d: 2 },
  { k: 'shs', ad: 'Somatik hücre', birim: 'bin/ml', d: 0 },
  { k: 'bakteri', ad: 'Bakteri', birim: 'bin/ml', d: 0 },
] as const;
type Alan = (typeof ALANLAR)[number]['k'];

export function KoopKalite() {
  const { yonetici } = useKoop();
  return yonetici ? <KaliteIcerik /> : <Navigate to="/kooperatif" replace />;
}

function KaliteIcerik() {
  const { koop, uyeler, sut, demo, fiyat, sutYukle, devir, para, paraEki, paraYenile } = useKoop();
  const { toast } = useApp();
  const T = today();
  const aylar = useMemo(() => Array.from({ length: 12 }, (_, i) => new Date(T.getFullYear(), T.getMonth() - i, 1)), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [ay, setAy] = useState(() => ayAnahtar(T.getDate() <= 5 ? aylar[1] : aylar[0]));
  const ayT = aylar.find((a) => ayAnahtar(a) === ay) ?? aylar[0];
  const [veri, setVeri] = useState<{ tahliller: KaliteTahlil[]; kural: KaliteKural | null } | 'ek-yok' | null>(null);
  const [hata, setHata] = useState('');
  const [surum, setSurum] = useState(0);
  const [giris, setGiris] = useState(false);
  const [kuralAc, setKuralAc] = useState(false);
  const [islenen, setIslenen] = useState<Set<string>>(new Set());
  const [isleniyor, setIsleniyor] = useState(false);

  useEffect(() => { let iptal = false; kaliteGetir(koop.id, demo).then((v) => { if (!iptal) { setVeri(v); setHata(''); } }).catch((e) => { if (!iptal) setHata(paraHata(e)); }); return () => { iptal = true; }; }, [koop.id, demo, surum]);
  useEffect(() => { void sutYukle(isoD(ayT)); }, [ay]); // eslint-disable-line react-hooks/exhaustive-deps
  const aciklama = primAciklama(ayAd(ayT));
  useEffect(() => { let iptal = false; primIslenenler(koop.id, demo, aciklama).then((s) => { if (!iptal) setIslenen(s); }).catch(() => undefined); return () => { iptal = true; }; }, [koop.id, demo, aciklama, surum]);

  const h = useMemo(() => aylikHesap(uyeler, sut, ayT, fiyat[ay], devir), [uyeler, sut, ay, fiyat, devir]); // eslint-disable-line react-hooks/exhaustive-deps
  const kural = veri && veri !== 'ek-yok' ? veri.kural : null;
  const satirlar = useMemo(() => {
    if (!veri || veri === 'ek-yok') return [];
    const kgM = new Map(h.satirlar.map((x) => [x.uye.id, x.kg]));
    return uyeler.map((u) => {
      const o = ayKalite(veri.tahliller, u.id, ay);
      if (!o) return null;
      const p = kural ? primHesap(o, kural) : null;
      const kg = kgM.get(u.id) ?? 0;
      return { u, o, p, kg, tutar: p ? primTutar(p.toplam, kg) : null };
    }).filter((x): x is NonNullable<typeof x> => !!x).sort((a, b) => a.u.no.localeCompare(b.u.no, 'tr', { numeric: true }));
  }, [veri, uyeler, ay, kural, h]);

  const toplam = satirlar.reduce((a, x) => a + (x.tutar ?? 0), 0);
  const islenecek = satirlar.filter((x) => x.tutar && !islenen.has(x.u.id));

  const cariyeIsle = async () => {
    if (!islenecek.length) return;
    const t = islenecek.reduce((a, x) => a + x.tutar!, 0);
    if (!(await onayla(`${islenecek.length} üyenin ${ayAd(ayT)} kalite primi/kesintisi (toplam ${tl(t)}) cari hesaplarına "${aciklama}" açıklamasıyla işlensin mi?`, 'Evet, işle'))) return;
    setIsleniyor(true);
    try {
      const ayson = addDays(new Date(ayT.getFullYear(), ayT.getMonth() + 1, 1), -1);
      const n = await cariGonder(para, 'duzeltme', isoD(ayson < T ? ayson : T), aciklama, islenecek.map((x) => ({ uyeId: x.u.id, tutar: x.tutar! })));
      if (n == null) { toast(YAZILMADI); paraYenile(); setSurum((x) => x + 1); return; }
      if (demo) demoPrimIsle(islenecek.map((x) => x.u.id), aciklama);
      paraYenile(); setSurum((x) => x + 1);
      toast(`${islenecek.length} üyenin kalite primi cariye işlendi`);
    } catch (e) { toast(paraHata(e)); if (sonucBelirsizMi(e)) paraYenile(); }
    finally { setIsleniyor(false); }
  };

  const excel = () => {
    xlsxIndir(`sut-kalitesi-${ay}`, 'Süt kalitesi', ['Üye no', 'Ad soyad', 'Tahlil', 'Yağ (%)', 'Protein (%)', 'Somatik hücre (bin/ml)', 'Bakteri (bin/ml)', 'Süt (L)', 'Prim (₺/L)', 'Prim tutarı (₺)'],
      satirlar.map((x) => [x.u.no, x.u.ad, x.o.adet, x.o.yag ?? null, x.o.protein ?? null, x.o.shs != null ? Math.round(x.o.shs) : null, x.o.bakteri != null ? Math.round(x.o.bakteri) : null, x.kg, x.p?.toplam ?? null, x.tutar]));
  };

  const ust = <><FinansSekme /><div className="page-title"><h1>Süt kalitesi</h1></div>
    {veri && veri !== 'ek-yok' && <div className="kq-dugmeler">
      <button className="btn primary sm" onClick={() => setGiris(true)}><FlaskConical aria-hidden />Tahlil gir</button>
      <button className="btn sm" onClick={() => setKuralAc(true)}><Settings2 aria-hidden />Prim kuralları</button>
      <button className="btn sm" onClick={excel} disabled={!satirlar.length}><Download aria-hidden />Excel</button></div>}</>;
  if (hata) return <>{ust}<Note ton="warn" icon={CircleAlert}>{hata}</Note></>;
  if (veri === 'ek-yok') return <>{ust}<Note ton="warn" icon={CircleAlert}><b>Süt kalitesi henüz açılmadı.</b> {KALITE_EK}</Note></>;
  if (!veri) return <>{ust}<p className="muted">Yükleniyor…</p></>;

  return (
    <>
      {ust}
      <div className="koop-sut-ust">
        <div className="field"><label htmlFor="kq_ay">Ay</label>
          <select id="kq_ay" className="inp" value={ay} onChange={(e) => setAy(e.target.value)}>
            {aylar.map((a) => <option key={ayAnahtar(a)} value={ayAnahtar(a)}>{ayAd(a)}</option>)}</select></div>
      </div>
      {!kural && <Note icon={Settings2}>Prim ve kesinti hesaplanması için kooperatifinizin kurallarını yazın. Kurallar girilmeden de tahliller kaydedilir ve ortalamalar görünür.
        <button className="btn sm" style={{ marginTop: 8 }} onClick={() => setKuralAc(true)}>Prim kurallarını yazın</button></Note>}
      {!satirlar.length ? <EmptyState icon={FlaskConical} title="Bu ay tahlil yok" text={'Laboratuvardan gelen sonuçları "Tahlil gir" ile yazın. Ay içinde birden çok tahlil varsa ortalaması alınır.'} /> : <>
        {kural && <div className="yonetim-kutular">
          <div className="stat"><span className="lbl"><FlaskConical aria-hidden />Tahlili olan üye</span><span className="val num">{satirlar.length}</span><span className="muted">{ayAd(ayT)}</span></div>
          <div className="stat"><span className="lbl">Prim − kesinti toplamı</span><span className="val num">{tl(toplam)}</span><span className="muted">{islenen.size ? `${islenen.size} üyede cariye işlendi` : 'Henüz cariye işlenmedi'}</span></div>
        </div>}
        <Card className="koop-cizelge">
          <table className="sut-gecmis koop-tablo koop-kalite">
            <thead><tr><th>No</th><th>Üye</th><th>Yağ %</th><th>Protein %</th><th>SHS</th><th>Bakteri</th>{kural && <><th className="gizle-dar">₺/L</th><th>Prim</th></>}</tr></thead>
            <tbody>{satirlar.map((x) => (
              <tr key={x.u.id}>
                <td className="num">{x.u.no}</td><td><b>{x.u.ad}</b>{x.o.adet > 1 && <small className="muted"> {x.o.adet} tahlil ort.</small>}</td>
                <td className="num">{x.o.yag != null ? nf(x.o.yag, 2) : '–'}</td><td className="num">{x.o.protein != null ? nf(x.o.protein, 2) : '–'}</td>
                <td className={'num kq-' + (kademeDurum(x.o.shs, (kural ?? VARSAYILAN_KURAL).shs) ?? '')}>{x.o.shs != null ? nf(x.o.shs, 0) : '–'}</td>
                <td className={'num kq-' + (kademeDurum(x.o.bakteri, (kural ?? VARSAYILAN_KURAL).bakteri) ?? '')}>{x.o.bakteri != null ? nf(x.o.bakteri, 0) : '–'}</td>
                {kural && <><td className="num gizle-dar">{x.p ? (x.p.toplam > 0 ? '+' : '') + nf(x.p.toplam, 2) : '–'}</td>
                  <td className="num"><b>{x.tutar ? tl(x.tutar) : '–'}</b>{islenen.has(x.u.id) && <small className="muted"> ✓</small>}</td></>}
              </tr>))}</tbody>
          </table>
        </Card>
        <p className="muted koop-ipucu">Somatik hücre ve bakteri bin/ml. Yeşil: prim alan, kırmızı: kesinti sınırının üstü. Prim = ₺/L × üyenin o ayki sütü. {kural ? `Yağ ${nf(kural.yagRef, 2)}%, protein ${nf(kural.proteinRef, 2)}% referans.` : ''}</p>
        {kural && (paraEki === false ? <Note ton="warn" icon={CircleAlert}>Primi cariye işlemek için cari hesaplar açık olmalı.</Note>
          : <button className="btn primary block" disabled={!islenecek.length || isleniyor} onClick={cariyeIsle}><Check aria-hidden />
            {isleniyor ? 'İşleniyor…' : islenecek.length ? `Primleri cariye işle (${islenecek.length} üye)` : 'Bu ayın primleri cariye işlendi'}</button>)}
      </>}
      {giris && <TahlilGirisi tahliller={veri.tahliller} kapat={(kaydedildi) => { setGiris(false); if (kaydedildi) setSurum((x) => x + 1); }} />}
      {kuralAc && <KuralFormu kural={kural} kapat={(k) => { setKuralAc(false); if (k) { setVeri({ ...veri, kural: k }); } }} />}
    </>
  );
}

function TahlilGirisi({ tahliller, kapat }: { tahliller: KaliteTahlil[]; kapat: (kaydedildi?: boolean) => void }) {
  const { koop, uyeler, demo } = useKoop();
  const { toast } = useApp();
  const [tarih, setTarih] = useState(today());
  const [deger, setDeger] = useState<Record<string, Record<Alan, string>>>({});
  const [ara, setAra] = useState('');
  const [bekle, setBekle] = useState(false);
  const aktif = useMemo(() => uyeler.filter((u) => u.aktif).sort((a, b) => a.no.localeCompare(b.no, 'tr', { numeric: true })), [uyeler]);
  // Seçilen tarihte kayıtlı tahliller kutulara gelir
  useEffect(() => {
    const t = isoD(tarih), m: Record<string, Record<Alan, string>> = {};
    for (const x of tahliller.filter((q) => q.tarih === t)) m[x.uyeId] = { yag: bos(x.yag, 2), protein: bos(x.protein, 2), shs: bos(x.shs, 0), bakteri: bos(x.bakteri, 0) };
    setDeger(m);
  }, [tarih, tahliller]);
  const kayitli = useMemo(() => new Set(tahliller.filter((q) => q.tarih === isoD(tarih)).map((q) => q.uyeId)), [tahliller, tarih]);
  const yaz = (u: string, k: Alan, v: string) => setDeger((d) => ({ ...d, [u]: { ...(d[u] ?? { yag: '', protein: '', shs: '', bakteri: '' }), [k]: v.replace(/[^\d,.]/g, '') } }));
  const L = aktif.filter((u) => aramaEslesir(ara, u.no, u.ad));

  const kaydet = async () => {
    const satir: TahlilGirdi[] = [];
    for (const u of aktif) {
      const d = deger[u.id];
      if (!d && !kayitli.has(u.id)) continue;
      const g: TahlilGirdi = { uyeId: u.id, yag: oku(d?.yag ?? ''), protein: oku(d?.protein ?? ''), shs: oku(d?.shs ?? ''), bakteri: oku(d?.bakteri ?? '') };
      if ((g.yag != null && !(g.yag > 0 && g.yag < 15)) || (g.protein != null && !(g.protein > 0 && g.protein < 10))) return toast(`${u.no} ${u.ad}: yağ ve proteini yüzde olarak yazın (ör. 3,65).`);
      if ((g.shs != null && !(g.shs >= 0 && g.shs < 100000)) || (g.bakteri != null && !(g.bakteri >= 0 && g.bakteri < 1000000))) return toast(`${u.no} ${u.ad}: somatik hücre ve bakteriyi bin/ml olarak yazın (ör. 250).`);
      if (g.shs != null) g.shs = Math.round(g.shs);
      if (g.bakteri != null) g.bakteri = Math.round(g.bakteri);
      const eski = tahliller.find((q) => q.tarih === isoD(tarih) && q.uyeId === u.id);
      if (eski && eski.yag === g.yag && eski.protein === g.protein && eski.shs === g.shs && eski.bakteri === g.bakteri) continue;
      if (!eski && g.yag == null && g.protein == null && g.shs == null && g.bakteri == null) continue;
      satir.push(g);
    }
    if (!satir.length) return toast('Değişiklik yok.');
    setBekle(true);
    try { await kaliteKaydet(koop.id, demo, isoD(tarih), satir); toast(`${satir.length} üyenin tahlili kaydedildi`); kapat(true); }
    catch (e) { toast(paraHata(e)); }
    finally { setBekle(false); }
  };

  return (
    <BottomSheet open title="Tahlil sonuçlarını gir" onClose={() => kapat()}>
      <div className="stack">
        <TarihAlani etiket="Tahlil tarihi" deger={tarih} onChange={setTarih} min={addDays(today(), -365)} />
        <p className="muted" style={{ margin: 0 }}>Laboratuvar sonucundaki değerleri yazın; bilmediğinizi boş bırakın. Yağ ve protein yüzde (3,65), somatik hücre ve bakteri <b>bin/ml</b> (ör. 250.000 hücre için 250).</p>
        <input className="inp" type="search" placeholder="Üye no veya ad ile ara" aria-label="Üye ara" value={ara} onChange={(e) => setAra(e.target.value)} />
        <div className="kq-giris" role="table" aria-label="Tahlil girişi">
          <div className="kq-bas" role="row"><span role="columnheader">Üye</span>{ALANLAR.map((a) => <span key={a.k} role="columnheader">{a.ad}<small>{a.birim}</small></span>)}</div>
          {L.map((u) => (
            <div key={u.id} className="kq-satir" role="row">
              <span role="cell"><b className="num">{u.no}</b> {u.ad}</span>
              {ALANLAR.map((a) => <input key={a.k} role="cell" className="inp num" inputMode="decimal" aria-label={`${u.no} ${a.ad}`} value={deger[u.id]?.[a.k] ?? ''} onChange={(e) => yaz(u.id, a.k, e.target.value)} />)}
            </div>))}
        </div>
        <button className="btn primary block" disabled={bekle} onClick={kaydet}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </div>
    </BottomSheet>
  );
}

function KuralFormu({ kural, kapat }: { kural: KaliteKural | null; kapat: (k?: KaliteKural) => void }) {
  const { koop, demo } = useKoop();
  const { toast } = useApp();
  const ilk = kural ?? VARSAYILAN_KURAL;
  const s = (n: number, d = 2) => nf(n, d).replace(/\./g, '');
  const [f, setF] = useState({ yagRef: s(ilk.yagRef), yagTL: s(ilk.yagTL), proteinRef: s(ilk.proteinRef), proteinTL: s(ilk.proteinTL),
    shsIyi: s(ilk.shs.iyi, 0), shsIyiTL: s(ilk.shs.iyiTL), shsSinir: s(ilk.shs.sinir, 0), shsKotuTL: s(ilk.shs.kotuTL),
    bIyi: s(ilk.bakteri.iyi, 0), bIyiTL: s(ilk.bakteri.iyiTL), bSinir: s(ilk.bakteri.sinir, 0), bKotuTL: s(ilk.bakteri.kotuTL) });
  const [bekle, setBekle] = useState(false);
  const A = (k: keyof typeof f, etiket: string, birim: string) => (
    <label className="field"><span className="lbl">{etiket}</span><span className="kq-kural-alan"><input className="inp num" inputMode="decimal" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value.replace(/[^\d,.]/g, '') })} /><small className="muted">{birim}</small></span></label>);
  const kaydet = async () => {
    const n = (x: string) => parseTL(x);
    const k: KaliteKural = { yagRef: n(f.yagRef), yagTL: n(f.yagTL), proteinRef: n(f.proteinRef), proteinTL: n(f.proteinTL),
      shs: { iyi: n(f.shsIyi), iyiTL: n(f.shsIyiTL), sinir: n(f.shsSinir), kotuTL: n(f.shsKotuTL) },
      bakteri: { iyi: n(f.bIyi), iyiTL: n(f.bIyiTL), sinir: n(f.bSinir), kotuTL: n(f.bKotuTL) } };
    const h = kuralHatasi(k);
    if (h) return toast(h);
    setBekle(true);
    try { await kuralKaydet(koop.id, demo, k); toast('Prim kuralları kaydedildi'); kapat(k); }
    catch (e) { toast(paraHata(e)); }
    finally { setBekle(false); }
  };
  return (
    <BottomSheet open title="Kalite prim kuralları" onClose={() => kapat()}>
      <div className="stack">
        <p className="muted" style={{ margin: 0 }}>Kooperatifinizin süt alım sözleşmesindeki rakamları yazın. {kural ? '' : 'Kutulardaki değerler yalnız örnektir.'} Tutarlar süt litresi başına ₺'dir; prim artı, kesinti eksi olarak hesaplanır.</p>
        <fieldset className="kq-kural"><legend>Yağ</legend>{A('yagRef', 'Referans', '%')}{A('yagTL', 'Her 0,1 puan için', '₺/L')}</fieldset>
        <fieldset className="kq-kural"><legend>Protein</legend>{A('proteinRef', 'Referans', '%')}{A('proteinTL', 'Her 0,1 puan için', '₺/L')}</fieldset>
        <fieldset className="kq-kural"><legend>Somatik hücre (bin/ml)</legend>{A('shsIyi', 'Bu ve altı prim', 'bin/ml')}{A('shsIyiTL', 'Prim', '₺/L')}{A('shsSinir', 'Bunun üstü kesinti', 'bin/ml')}{A('shsKotuTL', 'Kesinti', '₺/L')}</fieldset>
        <fieldset className="kq-kural"><legend>Bakteri (bin/ml)</legend>{A('bIyi', 'Bu ve altı prim', 'bin/ml')}{A('bIyiTL', 'Prim', '₺/L')}{A('bSinir', 'Bunun üstü kesinti', 'bin/ml')}{A('bKotuTL', 'Kesinti', '₺/L')}</fieldset>
        <p className="muted" style={{ margin: 0, fontSize: '.85em' }}>Örnek: yağ referansı 3,6 ve her 0,1 puan için 0,10 ₺ ise yağı 3,9 olan süt litre başına +0,30 ₺, 3,3 olan −0,30 ₺ alır. İki sınır arasında kalan somatik hücre ve bakteri için prim de kesinti de yoktur.</p>
        <button className="btn primary block" disabled={bekle} onClick={kaydet}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </div>
    </BottomSheet>
  );
}
