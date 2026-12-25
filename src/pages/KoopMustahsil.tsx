/**
 * Kooperatif › Finans › Müstahsil dökümü (Sürüm 5.22): ayın üye başına brüt süt bedeli, stopaj, Bağ-Kur, borsa payı ve net.
 * Oranları kooperatif yazar. Kesinti, ay bitince onayla cariye "kesinti" olarak işlenir. Liste müstahsil makbuzunun yerine geçmez;
 * T.C. kimlik no tutulmaz, Excel'de boş sütundur.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { NavLink, useSearchParams } from 'react-router-dom';
import { Check, CircleAlert, Download, FileSpreadsheet, HandCoins, Milk, Percent, Printer, Wallet } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { addDays, ayAd, fmtD, isoD, nf, tl, today } from '../lib/format';
import { Card, EmptyState, Note } from '../components/ui';
import { SayiAlani, sayi } from '../components/form';
import { BottomSheet } from '../components/BottomSheet';
import { onayla } from '../components/Onay';
import { cariGonder, YAZILMADI } from '../components/cariGonder';
import { xlsxBaytIndir, xlsxKitap } from '../lib/xlsx';
import { ayAnahtar } from '../domain/kooperatif';
import { primAciklama } from '../domain/kalite';
import type { FinansVeri } from '../domain/koopPara';
import { ayOrani, bagkurKesilmeyen, KESINTILER, mustahsilAciklama, mustahsilDokumu, ORAN_UST, type KesintiTur, type OranKaydi, type Oranlar } from '../domain/mustahsil';
import { bagkurKaydet, cariAciklamaToplami, MUSTAHSIL_EK, mustahsilAyarGetir, oranKaydet, type MustahsilAyar } from '../data/koopMustahsil';
import { paraHata } from '../data/koopPara';
import { sonucBelirsizMi } from '../data/tekSefer';
import { useKoop } from './koopBaglam';
import { FinansSekme, Kapi } from './KoopFinans';

const ayBas = (a: string) => new Date(a + '-01T00:00:00');
const yuzde = (n: number) => '%' + nf(n, 3).replace(/,?0+$/, '');

export function KoopMustahsil() { return <Kapi baslik="Müstahsil dökümü">{(f) => <Dokum f={f} />}</Kapi>; }

function Dokum({ f }: { f: FinansVeri }) {
  const { koop, uyeler, demo, fiyat, para, paraYenile } = useKoop();
  const { toast } = useApp();
  const T = today(), buAy = ayAnahtar(T), basAy = f.baslangic.slice(0, 7);
  const aylar = useMemo(() => Array.from({ length: 12 }, (_, i) => ayAnahtar(new Date(T.getFullYear(), T.getMonth() - i, 1))).filter((a) => a >= basAy), [basAy]); // eslint-disable-line react-hooks/exhaustive-deps
  const [sp] = useSearchParams();
  const [ay, setAy] = useState(() => { const q = sp.get('ay'); return q && aylar.includes(q) ? q : aylar[1] ?? aylar[0] ?? buAy; });
  const ad = ayAd(ayBas(ay)), fAy = fiyat[ay];
  const [ayar, setAyar] = useState<MustahsilAyar | 'ek-yok' | null>(null);
  /** seçilen ayın cari satırları; başka ayın verisi yanlışlıkla kullanılmasın diye ayıyla durur */
  const [cari, setCari] = useState<{ ay: string; prim: Map<string, number>; kesinti: Map<string, number> } | null>(null);
  const [hata, setHata] = useState('');
  const [surum, setSurum] = useState(0);
  const [oranAc, setOranAc] = useState(false);
  const [uyeId, setUyeId] = useState<string | null>(null);
  const [bekle, setBekle] = useState(false);

  useEffect(() => { let iptal = false; mustahsilAyarGetir(koop.id, demo).then((a) => { if (!iptal) setAyar(a); }).catch((e) => { if (!iptal) setHata(paraHata(e)); }); return () => { iptal = true; }; }, [koop.id, demo, surum]);
  const cariOku = useCallback(async () => {
    const [prim, kesinti] = await Promise.all([cariAciklamaToplami(koop.id, demo, 'duzeltme', primAciklama(ad)), cariAciklamaToplami(koop.id, demo, 'kesinti', mustahsilAciklama(ad))]);
    return { ay, prim, kesinti };
  }, [koop.id, demo, ay, ad]);
  // f: cari her değiştiğinde (ör. ekstreden iptal) yenilenir
  useEffect(() => { let iptal = false; cariOku().then((c) => { if (!iptal) { setCari(c); setHata(''); } }).catch((e) => { if (!iptal) setHata(paraHata(e)); }); return () => { iptal = true; }; }, [cariOku, surum, f]);

  const oran = ayar && ayar !== 'ek-yok' ? ayOrani(ayar.oranlar, ay) : null;
  const kesilmeyen = useMemo(() => (ayar && ayar !== 'ek-yok' ? bagkurKesilmeyen(ayar.bagkur, ay) : new Set<string>()), [ayar, ay]);
  const hazir = cari?.ay === ay;
  const D = useMemo(() => mustahsilDokumu(uyeler, f, fAy, ay, oran, kesilmeyen, hazir ? cari!.prim : new Map(), hazir ? cari!.kesinti : new Map()), [uyeler, f, fAy, ay, oran, kesilmeyen, hazir, cari]);
  const sut = KESINTILER.filter((k) => D.toplam[k.k] > 0 || (oran?.[k.k] ?? 0) > 0);
  const islenen = D.satirlar.filter((s) => s.cari != null).length, bitti = ay < buAy;
  const secili = D.satirlar.find((s) => s.uye.id === uyeId);

  const excel = () => {
    const primVar = D.satirlar.some((s) => s.prim), t = D.toplam;
    const satir = D.satirlar.map((s, i) => [i + 1, s.uye.no, s.uye.ad, '', s.uye.koy ?? '', s.kg, fAy, s.sut, ...(primVar ? [s.prim] : []), s.brut, ...KESINTILER.flatMap(({ k }) => [k === 'bagkur' && s.bagkurYok ? 0 : oran?.[k] ?? 0, s[k]]), s.kesinti, s.net]);
    satir.push(['', '', 'TOPLAM', '', '', t.kg, '', t.sut, ...(primVar ? [t.prim] : []), t.brut, ...KESINTILER.flatMap(({ k }) => ['', t[k]]), t.kesinti, t.net]);
    xlsxBaytIndir(`mustahsil-dokumu-${ay}`, xlsxKitap([
      { ad: 'Müstahsil dökümü', basliklar: ['Sıra', 'Üye no', 'Ad soyad', 'TC kimlik no', 'Köy / mahalle', 'Süt (L)', 'Fiyat (₺/L)', 'Süt bedeli (₺)', ...(primVar ? ['Kalite primi (₺)'] : []), 'Brüt (₺)', ...KESINTILER.flatMap((k) => [`${k.ad} (%)`, `${k.ad} (₺)`]), 'Toplam kesinti (₺)', 'Net (₺)'], satirlar: satir },
      { ad: 'Bilgi', basliklar: ['Bilgi', 'Değer'], satirlar: [['Kooperatif', koop.ad], ['Dönem', ad], ['Üye', D.satirlar.length], ['Hazırlanma', fmtD(T)],
        ['Not', 'Bu liste müstahsil makbuzunun yerine geçmez. Oranları kooperatif girmiştir. TC kimlik no sütunu boştur; Agrovia TC kimlik numarası tutmaz.']], dondur: false, genislik: [20, 80] },
    ]));
  };

  const isle = async () => {
    setBekle(true);
    try {
      // Onaydan önce cari yeniden okunur: başka biri bu arada işlediyse aynı üyeye ikinci kez yazılmasın
      const c = await cariOku(); setCari(c);
      const L = mustahsilDokumu(uyeler, f, fAy, ay, oran, kesilmeyen, c.prim, c.kesinti).islenecek;
      if (!L.length) { toast('Bu ayın kesintileri zaten işlenmiş.'); return; }
      const top = L.reduce((t, s) => t + s.kesinti, 0);
      if (!(await onayla(`${ad} için ${L.length} üyeye toplam ${tl(top)} kesinti yazılsın mı? Ödeme listesindeki tutarlar bu kadar azalır. Ayın ödemesini yaptıysanız kesinti üyeye borç yazılır.`, 'Evet, işle'))) return;
      const ayson = addDays(new Date(ayBas(ay).getFullYear(), ayBas(ay).getMonth() + 1, 1), -1);
      const n = await cariGonder(para, 'kesinti', isoD(ayson), mustahsilAciklama(ad), L.map((s) => ({ uyeId: s.uye.id, tutar: s.kesinti })));
      toast(n == null ? YAZILMADI : `${n} üyenin kesintisi cariye işlendi (${tl(top)})`);
      paraYenile(); setSurum((x) => x + 1);
    } catch (e) { toast(paraHata(e)); if (sonucBelirsizMi(e)) paraYenile(); setSurum((x) => x + 1); }
    finally { setBekle(false); }
  };
  const bagkurDegis = async (yok: boolean) => {
    if (!secili) return;
    setBekle(true);
    try { await bagkurKaydet(koop.id, demo, { uyeId: secili.uye.id, ay, yok }); setSurum((x) => x + 1); } catch (e) { toast(paraHata(e)); }
    setBekle(false);
  };

  const ust = <><FinansSekme /><div className="page-title koop-yazdirma"><h1 style={{ flex: 1 }}>Müstahsil dökümü</h1>
    <button className="btn sm" onClick={excel} disabled={!D.satirlar.length || !hazir || !oran}><Download aria-hidden />Excel'e indir</button>
    <button className="btn sm" onClick={() => window.print()} disabled={!D.satirlar.length || !hazir || !oran}><Printer aria-hidden />Yazdır</button></div></>;
  if (hata) return <>{ust}<Note ton="warn" icon={CircleAlert}>{hata}</Note><button className="btn" onClick={() => { setHata(''); setSurum((x) => x + 1); }}>Yeniden dene</button></>;
  if (ayar === 'ek-yok') return <>{ust}<Note ton="warn" icon={CircleAlert}><b>Müstahsil dökümü henüz açılmadı.</b> {MUSTAHSIL_EK}</Note></>;
  if (!ayar || !hazir) return <>{ust}<p className="muted">Yükleniyor…</p></>;
  return (
    <>
      {ust}
      <h2 className="koop-baski-baslik">{koop.ad} – {ad} müstahsil dökümü</h2>
      <div className="koop-sut-ust koop-yazdirma">
        <div className="field"><label htmlFor="m_ay">Ay</label>
          <select id="m_ay" className="inp" value={ay} onChange={(e) => setAy(e.target.value)}>{aylar.map((a) => <option key={a} value={a}>{ayAd(ayBas(a))}{a === buAy ? ' (bu ay, şimdiye kadar)' : ''}</option>)}</select></div>
        <div className="mus-oran"><span><b>Kesinti oranları</b><small className="muted">{oran ? sut.map((k) => `${k.ad} ${yuzde(oran[k.k])}`).join(', ') || 'Kesinti yok' : 'Henüz girilmedi'}</small></span>
          <button className="btn sm" onClick={() => setOranAc(true)} disabled={islenen > 0}><Percent aria-hidden />{oran ? 'Değiştir' : 'Oranları gir'}</button></div>
      </div>
      {!fAy ? <Note ton="warn" icon={CircleAlert}><b>{ad} süt fiyatı girilmemiş.</b> Döküm fiyat girilince hesaplanır. <NavLink to={`/kooperatif/hesap?ay=${ay}`}>Aylık hesap'tan fiyatı girin.</NavLink></Note>
        : !D.satirlar.length ? <EmptyState icon={FileSpreadsheet} title="Bu ay süt yok" text="Seçilen ayda süt alımı girilmemiş." /> : <>
          {!oran && <Note icon={Percent}>Stopaj, Bağ-Kur ve borsa payı oranlarını mali müşavirinize sorup yazın. Oran girilmeden kesinti hesaplanmaz.</Note>}
          {ay === basAy && !f.baslangic.endsWith('-01') && <Note ton="warn" icon={CircleAlert}>Cari hesap {fmtD(new Date(f.baslangic + 'T00:00:00'))} tarihinde başladığı için bu ayın yalnız o günden sonraki sütü listededir.</Note>}
          {D.farkli > 0 && <div className="koop-yazdirma"><Note ton="warn" icon={CircleAlert}><b>{D.farkli} üyenin carideki kesintisi bu listeden farklı.</b> Süt, fiyat, prim veya oran sonradan değişmiş. Üyenin hesap ekstresinden kesintiyi iptal edip buradan yeniden işleyin.</Note></div>}
          <div className="yonetim-kutular mus-kutu">
            <div className="stat"><span className="lbl"><Milk aria-hidden />Brüt</span><span className="val num">{tl(D.toplam.brut)}</span><span className="muted">{nf(D.toplam.kg, 1)} L • ₺{nf(fAy, 2)} / L</span></div>
            <div className="stat"><span className="lbl"><HandCoins aria-hidden />Toplam kesinti</span><span className="val num">{tl(D.toplam.kesinti)}</span><span className="muted">{islenen ? `${islenen} üyede cariye işlendi` : 'Henüz cariye işlenmedi'}</span></div>
            <div className="stat"><span className="lbl"><Wallet aria-hidden />Üyelere net</span><span className="val num">{tl(D.toplam.net)}</span><span className="muted">Yem ve avans düşülmeden önce</span></div>
          </div>
          <Card className="koop-cizelge">
            <table className="sut-gecmis koop-tablo koop-mustahsil">
              <thead><tr><th>No</th><th>Üye</th><th className="gizle-dar">Süt (L)</th><th className="gizle-dar">Brüt</th>{sut.map((k) => <th key={k.k} className="gizle-dar">{k.ad}</th>)}<th>Net</th></tr></thead>
              <tbody>{D.satirlar.map((s) => (
                <tr key={s.uye.id}>
                  <td className="num">{s.uye.no}</td>
                  <td><button className="mus-ad" onClick={() => setUyeId(s.uye.id)}><b>{s.uye.ad}</b><small className="muted">{s.uye.koy}</small></button></td>
                  <td className="num gizle-dar">{nf(s.kg, 1)}</td><td className="num gizle-dar">{tl(s.brut)}</td>
                  {sut.map((k) => <td key={k.k} className="num gizle-dar">{s[k.k] ? tl(s[k.k]) : 'Yok'}</td>)}
                  <td className="num"><b>{tl(s.net)}</b>{s.farkli ? <small className="mus-fark">Caride {tl(s.cari!)}</small> : <small className="muted mus-dar">Kesinti {tl(s.kesinti)}</small>}</td>
                </tr>))}</tbody>
              <tfoot><tr><td></td><td><b>Toplam ({D.satirlar.length} üye)</b></td><td className="num gizle-dar"><b>{nf(D.toplam.kg, 1)}</b></td><td className="num gizle-dar"><b>{tl(D.toplam.brut)}</b></td>{sut.map((k) => <td key={k.k} className="num gizle-dar"><b>{tl(D.toplam[k.k])}</b></td>)}<td className="num"><b>{tl(D.toplam.net)}</b></td></tr></tfoot>
            </table>
          </Card>
          {oran && <button className="btn primary block koop-yazdirma" disabled={!D.islenecek.length || bekle || !bitti} onClick={() => void isle()}><Check aria-hidden />
            {bekle ? 'İşleniyor…' : !bitti ? 'Kesintiler ay bitince işlenir' : D.islenecek.length ? `Kesintileri carilere işle (${D.islenecek.length} üye)` : islenen ? 'Bu ayın kesintileri carilere işlendi' : 'İşlenecek kesinti yok'}</button>}
          <p className="muted koop-ipucu">Üyenin adına dokununca hesabı açılır. Cariye işlenmiş kalite primi brüte girer. Bu liste müstahsil makbuzunun yerine geçmez; makbuzu muhasebeciniz keser. T.C. kimlik no Agrovia'da tutulmaz, Excel'de o sütun boştur.{islenen > 0 && ' Oranı değiştirmek için önce bu ayın işlenmiş kesintilerini üyelerin ekstresinden iptal edin.'}</p>
        </>}
      {oranAc && <OranFormu ad={ad} ay={ay} ilk={oran} kapat={(k) => { setOranAc(false); if (k) setSurum((x) => x + 1); }} />}
      <BottomSheet open={!!secili} title={secili?.uye.ad ?? ''} onClose={() => setUyeId(null)}>
        {secili && <div className="mus-panel">
          <p className="muted" style={{ margin: 0 }}>Üye no {secili.uye.no} • {ad}</p>
          <dl className="mus-dl">
            <div><dt>Süt</dt><dd className="num">{nf(secili.kg, 1)} L × {tl(fAy)}</dd></div>
            <div><dt>Süt bedeli</dt><dd className="num">{tl(secili.sut)}</dd></div>
            {secili.prim !== 0 && <><div><dt>Kalite primi</dt><dd className="num">{tl(secili.prim)}</dd></div><div><dt>Brüt</dt><dd className="num">{tl(secili.brut)}</dd></div></>}
            {oran && sut.map((k) => <div key={k.k}><dt>{k.ad} {k.k === 'bagkur' && secili.bagkurYok ? '' : yuzde(oran[k.k])}</dt><dd className="num">{secili[k.k] ? '−' + tl(secili[k.k]) : 'Kesilmiyor'}</dd></div>)}
            <div className="net"><dt>Net</dt><dd className="num">{tl(secili.net)}</dd></div>
          </dl>
          {secili.farkli && <Note ton="warn" icon={CircleAlert}>Caride bu ay için {tl(secili.cari!)} kesinti yazılı. Düzeltmek için ekstreden iptal edip yeniden işleyin.</Note>}
          {oran && oran.bagkur > 0 && <label className="mus-sec"><input type="checkbox" checked={secili.bagkurYok} disabled={bekle || secili.cari != null} onChange={(e) => void bagkurDegis(e.target.checked)} />
            <span>Bu üyeden Bağ-Kur kesilmesin<small className="muted">{secili.cari != null ? 'Bu ayın kesintisi işlendiği için değiştirilemez.' : `${ad} ve sonraki aylar için geçerlidir.`}</small></span></label>}
          <NavLink className="btn block" to={`/kooperatif/finans?uye=${secili.uye.id}`}>Hesap ekstresini aç</NavLink>
        </div>}
      </BottomSheet>
    </>
  );
}

function OranFormu({ ad, ay, ilk, kapat }: { ad: string; ay: string; ilk: OranKaydi | null; kapat: (kaydedildi?: boolean) => void }) {
  const { koop, demo } = useKoop();
  const { toast } = useApp();
  const [g, setG] = useState<Record<KesintiTur, string>>(() => { const m = (k: KesintiTur) => (ilk ? String(ilk[k]).replace('.', ',') : ''); return { stopaj: m('stopaj'), bagkur: m('bagkur'), borsa: m('borsa') }; });
  const [hata, setHata] = useState<Partial<Record<KesintiTur, string>>>({});
  const [bekle, setBekle] = useState(false);
  const kaydet = async () => {
    const o = {} as Oranlar, h: typeof hata = {};
    for (const { k } of KESINTILER) {
      const n = sayi(g[k], NaN);
      if (!(n >= 0 && n <= ORAN_UST)) h[k] = g[k].trim() ? `0 ile ${ORAN_UST} arasında yazın.` : 'Oranı yazın; kesilmiyorsa 0 yazın.';
      else o[k] = Math.round(n * 1000) / 1000;
    }
    setHata(h);
    if (Object.keys(h).length) return;
    setBekle(true);
    try { await oranKaydet(koop.id, demo, { ay, ...o }); toast('Kesinti oranları kaydedildi'); kapat(true); } catch (e) { toast(paraHata(e)); setBekle(false); }
  };
  return (
    <BottomSheet open title="Kesinti oranları" onClose={() => kapat()}>
      <div className="form">
        <Note icon={Percent}>Oranları mali müşavirinize sorup yazın; Agrovia oran önermez. Yazdığınız oranlar {ad} ve sonraki aylar için geçerli olur, önceki aylar değişmez.</Note>
        {KESINTILER.map(({ k, ad: e }) => <SayiAlani key={k} etiket={e} birim="%" yerTutucu="" deger={g[k]} hata={hata[k]} onChange={(v) => setG((x) => ({ ...x, [k]: v }))} />)}
        <button className="btn primary block" disabled={bekle} onClick={() => void kaydet()}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </div>
    </BottomSheet>
  );
}
