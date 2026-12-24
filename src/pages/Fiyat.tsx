import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { fiyatBolgesi } from '../domain/bolge';
import { Check, CircleAlert, Lock, Plus, Tag } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import { FIYAT_KALEMLERI, fiyatOzet, torbaKgTarihte } from '../domain/fiyat';
import { addDays, diffDays, fmtD, fmtDs, nf, today } from '../lib/format';
import { BottomSheet } from '../components/BottomSheet';
import { Alan, MetinAlani, SayiAlani, TarihAlani, sayi } from '../components/form';
import { Card, Note } from '../components/ui';
import { Acilir } from '../components/Kisalt';
import { XYChart } from '../components/charts/XYChart';
import { SayfaBanner } from '../components/Foto';
import type { FiyatKod } from '../domain/types';
import { useFiyatKilidi } from '../data/fiyatKilidi';
import { sutAyBilgisi } from '../domain/fiyatKilidi';
import { KoopYemKarti, useKoopYemCanli } from '../components/Kooperatifim';
import { yemDiger, yemFiyatSerisi } from '../domain/kooperatif';

/** Fiyat listesi: süt, yemler ve dana bıçak fiyatlarının güncel değeri ve geçmişi */
export function Fiyat() {
  const { veri } = useVeri();
  const [sp, setSp] = useSearchParams();
  const yonetici = veri.isletme.rol !== 'personel';
  const [form, setForm] = useState<FiyatKod | '' | null>(null);
  const T = today();
  const genis = window.matchMedia?.('(min-width: 900px)').matches ?? true; // Sürüm 5.13: telefonda geçmiş kapalı başlar
  // Sürüm 3.95: kooperatife bağlıysa süt ve yem fiyatını kooperatif belirler; bu kalemler yalnız gösterilir (borsa gibi)
  const { koop, kilitli } = useFiyatKilidi();
  // Sürüm 4.07: kooperatifin fiyat listesine yazılmayan ürünleri (yonca, saman…) geçmiş grafiğiyle ayrı kart
  const ky = useKoopYemCanli(true);
  const digerler = ky.koop ? ky.liste.filter(yemDiger) : [];
  // Sürüm 4.20: elle girilebilen kalemler (UKON'dan gelen ve kooperatifin belirlediği kalemler hariç)
  const elle = FIYAT_KALEMLERI.filter((x) => !x.ukon && !kilitli.has(x.kod));
  const { hash } = useLocation();
  const hedefVar = !!hash && digerler.some((y) => '#ky-' + y.id === hash);
  useEffect(() => { if (hedefVar) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' }); }, [hedefVar, hash]);

  useEffect(() => {
    const k = sp.get('ekle');
    if (k !== null) { if (yonetici && elle.length) setForm((FIYAT_KALEMLERI.some((x) => x.kod === k && !x.ukon) && !kilitli.has(k as FiyatKod) ? k : '') as FiyatKod | ''); setSp({}, { replace: true }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp]);

  const bolge = fiyatBolgesi(veri.isletme.konum, veri.isletme.ayar.ukonBolge);
  /** Fiyat geçmişi grafiği: dana bıçakta haftalık (son 26 hafta), diğerlerinde son 12 ay; fiyat bir sonraki değişikliğe kadar geçerli sayılır (basamak) */
  const grafik = (kod: FiyatKod) => {
    const L = veri.fiyatlar[kod].filter((e) => e.d <= T);
    if (L.length < 2) return null;
    const haftalik = kod === 'dana', n = haftalik ? 26 : 12;
    const noktalar = Array.from({ length: n }, (_, i) => (haftalik ? addDays(T, -7 * (n - 1 - i)) : new Date(T.getFullYear(), T.getMonth() - (n - 1 - i) + 1, 0) < T ? new Date(T.getFullYear(), T.getMonth() - (n - 1 - i) + 1, 0) : T));
    const deger = noktalar.map((d) => { let p: number | null = null; for (const e of L) if (e.d <= d) p = e.p; return p; });
    const ilk = deger.findIndex((v) => v != null);
    if (ilk < 0 || deger.length - ilk < 2) return null;
    const N = noktalar.slice(ilk), D = deger.slice(ilk);
    return <div style={{ marginTop: 8 }}><XYChart etiket={`${FIYAT_KALEMLERI.find((x) => x.kod === kod)!.ad} fiyat geçmişi`} xEtiketleri={N.map((d) => (haftalik ? fmtDs(d) : d.toLocaleDateString('tr-TR', { month: 'short' })))}
      yBicim={(v) => '₺' + nf(v)} yukseklik={150} seriler={[{ ad: 'Fiyat', renk: kod === 'dana' ? '--earth' : '--s-total', veri: D, basamak: true }]}
      ipucu={(i) => <><b>{haftalik ? `${fmtDs(N[i])} haftası` : N[i].toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}</b><br />₺{nf(D[i]!, 2)}</>} />
      <small className="muted">{haftalik ? 'Son 26 hafta (UKON haftalık tablo)' : 'Son 12 ay'}</small></div>;
  };
  return (
    <>
      <SayfaBanner foto="fiyat" baslik="Fiyat listesi" alt="Süt, yem ve dana bıçak fiyatları">
        {yonetici && elle.length > 0 && <button className="btn primary sm" onClick={() => setForm('')}><Plus aria-hidden />Fiyat gir</button>}</SayfaBanner>
      {koop && kilitli.size > 0 && <Note icon={Lock}><b>{[...FIYAT_KALEMLERI].filter((k) => kilitli.has(k.kod)).map((k) => k.ad.toLocaleLowerCase('tr-TR')).join(', ').replace(/^./, (c) => c.toLocaleUpperCase('tr-TR'))} fiyatını {koop} belirler.</b> Kooperatif fiyatı değiştirince burada kendiliğinden güncellenir; bu kalemleri siz değiştiremezsiniz.</Note>}
      <div className="fiyat-izgara">
        {FIYAT_KALEMLERI.map((k) => {
          const o = fiyatOzet(veri.fiyatlar[k.kod], T, k.torbaKg);
          const gecmis = [...veri.fiyatlar[k.kod]].filter((e) => e.d <= T).reverse().slice(0, 5);
          const kilit = kilitli.has(k.kod);
          const iyi = o && (k.satis ? o.degisim > 0 : o.degisim < 0);
          const ay = kilit && k.kod === 'sut' ? sutAyBilgisi(veri.fiyatlar.sut, T) : null;
          return (
            <Card key={k.kod} title={k.ad} icon={Tag} className={kilit ? 'fiyat-koop' : undefined}
              right={kilit ? <span className="koop-rozet" title={`Bu fiyatı ${koop} belirler`}><Lock aria-hidden />Kooperatif</span>
                : yonetici && !k.ukon ? <button className="linkbtn" onClick={() => setForm(k.kod)}>Yeni fiyat</button> : undefined}>
              {o ? <>
                <div className="tank-buyuk num">₺{nf(o.fiyat, 2)} <small className="muted" style={{ fontSize: 16 }}>{k.birim}{k.torbaKg ? ` • ${nf(torbaKgTarihte(veri.fiyatlar[k.kod], T, k.torbaKg)!)} kg torba` : ''}</small></div>
                <div className="muted">{ay ? <>{ay.ay} fiyatı{ay.bekleyen ? ` • ${ay.bekleyen} fiyatı henüz açıklanmadı` : ''}</> : <>{fmtD(o.tarih)} tarihinden beri</>}
                  {o.degisim !== 0 && <> • öncekine göre <b className={`num fiyat-deg ${iyi ? 'up' : 'down'}`}>{o.degisim > 0 ? '▲' : '▼'} %{nf(Math.abs(o.degisim), 1)}</b></>}</div>
                {kilit && <div className="muted">{gecmis[0]?.koop && gecmis[0].not ? gecmis[0].not : `Fiyatı ${koop} belirler`}</div>}
                {k.kaynak && <div className="muted">{k.kaynak}</div>}
                {k.kod === 'dana' && <>
                  <p className="muted" style={{ margin: '4px 0 0', fontSize: 14 }}>Kombina ve kesimhane bıçak (karkas) fiyatıdır; peşin, %2 fire hariç. Canlı hayvan kg fiyatı değildir. UKON'un haftalık tablosundan her gün kendiliğinden kontrol edilir.</p>
                  <p className="muted" style={{ margin: '4px 0 0', fontSize: 14 }}><b>Bölge: {bolge.bolge}</b> {bolge.konumdan ? `(işletme konumunuz: ${veri.isletme.konum?.il})` : <>– işletme konumu girilmediği için varsayılan. {yonetici && <Link to="/ayarlar?isletme=1">Konum gir</Link>}</>}</p>
                  {diffDays(o.tarih, T) > 10 && <Note ton="warn" icon={CircleAlert}>UKON'un elimizdeki son tablosu {fmtDs(o.tarih)} tarihli. UKON bazı haftalar tablo yayınlamıyor; yenisi çıkınca buraya kendiliğinden gelir.</Note>}
                </>}
                {gecmis.length > 1 && <Acilir baslik="Fiyat geçmişi ve grafik" ilkAcik={genis}>{() => <>
                {grafik(k.kod)}
                <div className="glist" style={{ marginTop: 8 }}>
                  {gecmis.map((e) => (
                    <div key={e.d.getTime()} className="grow statik"><span className="g1"><b className="num">{fmtDs(e.d)}</b><small>{e.d.getFullYear()}</small></span>
                      <span className="g2"><small>{e.koop && e.not?.includes(' – ') ? e.not.slice(e.not.indexOf(' – ') + 3) : e.not ?? ''}</small></span><span className="g3 num" style={{ color: 'inherit' }}>₺{nf(e.p, 2)}</span><span /></div>
                  ))}
                </div>
                </>}</Acilir>}
              </> : <span className="muted">{k.ukon ? 'UKON\'dan henüz fiyat alınamadı; her gün kendiliğinden kontrol edilir.' : 'Henüz fiyat girilmedi.'}</span>}
            </Card>
          );
        })}
        {digerler.map((y) => <KoopYemKarti key={y.id} y={y} koop={ky.koop!} seri={yemFiyatSerisi(y, ky.gecmis[y.id])} yeni={ky.yeni.has(y.id)} />)}
      </div>
      {form !== null && <FiyatFormu kod0={form || undefined} kilitli={kilitli} kapat={() => setForm(null)} />}
    </>
  );
}

export function FiyatFormu({ kod0, kapat, kilitli }: { kod0?: FiyatKod; kapat: () => void; kilitli?: ReadonlySet<FiyatKod> }) {
  const { veri, yaz: w } = useVeri();
  const { toast } = useApp();
  // Kooperatifin belirlediği kalemler listede yok (Sürüm 3.95)
  const kalemler = FIYAT_KALEMLERI.filter((x) => !kilitli?.has(x.kod) && !x.ukon);
  const [kod, setKod] = useState<FiyatKod>(kod0 && kalemler.some((x) => x.kod === kod0) ? kod0 : kalemler[0]?.kod ?? 'sut');
  const kalem = FIYAT_KALEMLERI.find((k) => k.kod === kod)!;
  const [tarih, setTarih] = useState(today());
  const [fiyat, setFiyat] = useState('');
  const [not, setNot] = useState('');
  const [hata, setHata] = useState('');
  const [k, setK] = useState(false);
  const o = fiyatOzet(veri.fiyatlar[kod], today());
  const f = sayi(fiyat, NaN);
  const fark = o && f > 0 ? ((f - o.fiyat) / o.fiyat) * 100 : 0;

  const kaydet = async () => {
    if (Number.isNaN(f) || f <= 0) { setHata('Fiyatı girin.'); return; }
    if ((kalem.birim === '₺/kg' || kalem.birim === '₺/L') && f > 2000) { setHata(`Fiyat ${kalem.birim} olarak girilmeli.`); return; }
    if (kalem.birim === '₺/torba' && f > 20000) { setHata('Torba fiyatı çok yüksek görünüyor.'); return; }
    setK(true);
    const e = await w.fiyatGir({ kod, fiyat: f, tarih, not });
    setK(false);
    if (e) { setHata(e); return; }
    toast(`${kalem.ad} fiyatı ₺${nf(f, 2)} olarak kaydedildi`);
    kapat();
  };
  return (
    <BottomSheet open title="Fiyat gir" onClose={kapat}>
      <div className="form">
        <Alan etiket="Ürün" id="fiyat-urun">
          <select id="fiyat-urun" className="inp" value={kod} onChange={(e) => { setKod(e.target.value as FiyatKod); setHata(''); }}>
            {kalemler.map((x) => <option key={x.kod} value={x.kod}>{x.ad} ({x.birim})</option>)}
          </select>
        </Alan>
        {o && <div className="ozet num"><div><span>Şu anki fiyat ({fmtDs(o.tarih)})</span><b>₺{nf(o.fiyat, 2)}</b></div></div>}
        <SayiAlani etiket="Yeni fiyat" birim={kalem.birim} deger={fiyat} onChange={(v) => { setFiyat(v); setHata(''); }} hata={hata} otomatikOdak
          ipucu={kalem.torbaKg ? `${kalem.torbaKg} kg'lık torba fiyatı` : undefined} />
        <TarihAlani etiket="Geçerlilik tarihi" deger={tarih} onChange={setTarih} max={null} ipucu="Bu tarihten sonraki teslimat ve alımlarda bu fiyat önerilir." />
        {Math.abs(fark) >= 20 && <Note ton="warn" icon={CircleAlert}>Yeni fiyat şu ankinden %{nf(Math.abs(fark), 0)} {fark > 0 ? 'yüksek' : 'düşük'}. Doğru girdiğinizden emin olun.</Note>}
        <MetinAlani etiket="Not (isteğe bağlı)" deger={not} onChange={setNot} yerTutucu="Ör. kooperatif duyurusu" />
        <button className="btn primary block" onClick={kaydet} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </div>
    </BottomSheet>
  );
}
