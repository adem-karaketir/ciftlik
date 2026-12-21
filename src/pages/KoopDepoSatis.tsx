/**
 * Kooperatif › Depo › yem satışı (Sürüm 4.59'da KoopDepo.tsx'ten ayrıldı): satış listesi, satış formu (peşin / cariye; kredi limiti 4.56),
 * satış ayrıntısı ve iptal.
 */
import { useEffect, useMemo, useState } from 'react';
import { aramaEslesir } from '../domain/hayvan';
import { Ban, CircleAlert, Download, Search, ShoppingCart, Truck, Warehouse } from 'lucide-react';
import { addDays, isoD, neZaman, tl, today } from '../lib/format';
import { Badge, EmptyState, Note, Segmented } from '../components/ui';
import { MetinAlani, SayiAlani, TarihAlani, sayi, yaz } from '../components/form';
import { xlsxIndir } from '../lib/xlsx';
import { type KoopUye, type KoopYem } from '../domain/kooperatif';
import { cariOzetleri, limitKontrol, limitNotu, type FinansVeri, type KrediLimit } from '../domain/koopPara';
import { onayla } from '../components/Onay';
import { satisGecerli, satisTutar, type DepoKalem, type Odeme, type Teslim, type YemSatis } from '../domain/koopPara';
import { paraHata } from '../data/koopPara';
import { useKoop } from './koopBaglam';
import { TeslimFotosu } from '../components/KoopYemGorev';
import { gun, mk, ayKey, ayAdi } from './koopDepoOrtak';

export function SatisListesi({ satislar, uyeler, sec }: { satislar: YemSatis[] | null; uyeler: KoopUye[]; sec: (s: YemSatis) => void }) {
  const aylar = useMemo(() => { const s = new Set((satislar ?? []).map((x) => ayKey(x.tarih))); s.add(isoD(today()).slice(0, 7)); return [...s].sort().reverse(); }, [satislar]);
  const [ay, setAy] = useState(aylar[0]);
  const [ara, setAra] = useState('');
  const U = useMemo(() => new Map(uyeler.map((u) => [u.id, u])), [uyeler]);
  if (satislar == null) return <p className="muted">Yükleniyor…</p>;
  const L = satislar.filter((s) => s.durum !== 'bekliyor' && ayKey(s.tarih) === ay && aramaEslesir(ara, U.get(s.uyeId)?.ad, U.get(s.uyeId)?.no, s.yemAd));
  const ok = L.filter(satisGecerli), cari = ok.filter((s) => s.odeme === 'cari');
  const top = (l: YemSatis[]) => l.reduce((t, s) => t + s.tutar, 0);
  const excel = () => xlsxIndir(`kooperatif-yem-satislari-${ay}`, 'Yem satışları', ['Tarih', 'Üye no', 'Üye', 'Yem', 'Miktar', 'Birim', 'Birim fiyat (₺)', 'Tutar (₺)', 'Ödeme', 'Teslim', 'Not', 'Durum', 'Kaydeden'],
    L.map((s) => [new Date(s.tarih + 'T00:00:00'), U.get(s.uyeId)?.no ?? '', U.get(s.uyeId)?.ad ?? '', s.yemAd, s.miktar, s.birim, s.birimFiyat, s.tutar, s.odeme === 'cari' ? 'Cari' : 'Peşin',
      s.teslim === 'arac' ? 'Araçla' : 'Depodan', s.aciklama ?? '', s.durum === 'iptal' ? 'İptal: ' + (s.iptalGerekce ?? '') : 'Teslim edildi', s.olusturanAd ?? '']));
  return (
    <>
      <div className="koop-sut-ust">
        <div className="field"><label htmlFor="d_ay">Ay</label><select id="d_ay" className="inp" value={ay} onChange={(e) => setAy(e.target.value)}>{aylar.map((a) => <option key={a} value={a}>{ayAdi(a)}</option>)}</select></div>
        <div className="field"><label htmlFor="d_ara">Ara</label><div className="koop-ara"><Search aria-hidden /><input id="d_ara" className="inp" value={ara} onChange={(e) => setAra(e.target.value)} placeholder="Üye adı, no veya yem" /></div></div>
      </div>
      {!L.length ? <EmptyState icon={ShoppingCart} title="Bu ay satış yok" text={'Üyeye yem verdiğinizde "Yem sat" ile kaydedin: depodan düşer, isterseniz üyenin carisine borç yazılır.'} /> : <>
        <ul className="depo-satislar">{L.map((s) => { const u = U.get(s.uyeId); return (
          <li key={s.id} className={s.durum === 'iptal' ? 'iptal' : ''}><button type="button" onClick={() => sec(s)}>
            <span className="tarih num">{s.tarih.slice(8, 10)}.{s.tarih.slice(5, 7)}</span>
            <span className="ad"><b>{u?.ad ?? 'Üye'}</b><small>{s.yemAd} • {mk(s.miktar, s.birim)} × {tl(s.birimFiyat)}{s.teslim === 'arac' ? ' • araçla' : ''}</small></span>
            <span className="tutar"><b className="num">{tl(s.tutar)}</b>{s.durum === 'iptal' ? <Badge ton="danger">İptal</Badge> : <Badge ton={s.odeme === 'cari' ? 'earth' : 'neutral'}>{s.odeme === 'cari' ? 'Cari' : 'Peşin'}</Badge>}</span>
          </button></li>); })}</ul>
        <p className="koop-toplam"><b>{ok.length} satış • {tl(top(ok))}</b> <span className="muted">(cariye {tl(top(cari))}, peşin {tl(top(ok) - top(cari))})</span></p>
        <div className="koop-dugmeler"><button className="btn sm" onClick={excel}><Download aria-hidden />Excel'e indir</button></div>
      </>}
    </>
  );
}

export function SatisFormu({ yemId, yemler, uyeler, kalemler, bitti }: { yemId?: string; yemler: KoopYem[]; uyeler: KoopUye[]; kalemler: Map<string, DepoKalem>; bitti: (m: string) => void }) {
  const { para, fiyat: sutFiyat, yonetici } = useKoop();
  // Sürüm 4.48 (dış test raporu 6, H14): cariye satışta üyenin bakiyesi gösterilir; borçlu üyeye satış uyarıyla yapılır (engellenmez)
  const [finans, setFinans] = useState<FinansVeri | null>(null);
  useEffect(() => { if (!yonetici) return; let iptal = false; para.finans().then((x) => { if (!iptal) setFinans(x); }, () => undefined); return () => { iptal = true; }; }, [para, yonetici]);
  // Sürüm 4.56: kredi limiti – cariye satış limiti aşarsa kırmızı uyarı; "Yine de kaydet" onayıyla kaydedilir, nota işlenir
  const [limitler, setLimitler] = useState<KrediLimit | null>(null);
  useEffect(() => { if (!yonetici) return; let iptal = false; para.limitler().then((x) => { if (!iptal) setLimitler(x); }, () => undefined); return () => { iptal = true; }; }, [para, yonetici]);
  const bakiyeler = useMemo(() => (finans ? new Map(cariOzetleri(uyeler, finans, sutFiyat, today()).map((x) => [x.uye.id, x.bakiye])) : null), [finans, uyeler, sutFiyat]);
  const [uyeId, setUyeId] = useState('');
  const [yId, setYId] = useState(yemId && yemler.some((y) => y.id === yemId) ? yemId : yemler[0]?.id ?? '');
  const y = yemler.find((x) => x.id === yId);
  const [miktar, setMiktar] = useState('');
  const [fiyat, setFiyat] = useState(y ? yaz(y.fiyat, 2) : '');
  const [tarih, setTarih] = useState(today());
  const [odeme, setOdeme] = useState<Odeme>('cari');
  const [teslim, setTeslim] = useState<Teslim>('depo');
  const [aciklama, setAciklama] = useState('');
  const [hata, setHata] = useState<Record<string, string>>({});
  const [bekle, setBekle] = useState(false);
  if (!yemler.length) return <Note ton="warn" icon={CircleAlert}>Satışta yem yok. Özet › Yem fiyatları'ndan bir yemin "Satışta" anahtarını açın.</Note>;
  if (!uyeler.length) return <Note ton="warn" icon={CircleAlert}>Aktif üye yok. Önce Üyeler bölümünden üye ekleyin.</Note>;
  const m = sayi(miktar, NaN), f = sayi(fiyat, NaN), stok = y ? kalemler.get(y.id)?.stok ?? 0 : 0;
  const tutar = m > 0 && f > 0 ? satisTutar(m, f) : null;
  const lim = uyeId && odeme === 'cari' && bakiyeler?.has(uyeId) ? limitKontrol(limitler, uyeId, bakiyeler.get(uyeId)!, tutar ?? 0) : null;
  const gonder = async () => {
    const h: Record<string, string> = {};
    if (!uyeId) h.uye = 'Üyeyi seçin.';
    if (!(m > 0)) h.miktar = 'Miktarı yazın.';
    if (!(f > 0)) h.fiyat = 'Birim fiyatı yazın.';
    setHata(h); if (Object.keys(h).length || !y) return;
    if (lim?.asar && !(await onayla(`Bu satışla üyenin borcu ${tl(lim.sonraBorc)} olur; kredi limiti ${tl(lim.limit)} (${tl(lim.asim)} fazla). Yönetici olarak yine de kaydetmek istiyor musunuz? Kayda "limit aşıldı" notu düşülür.`, 'Yine de kaydet'))) return;
    setBekle(true);
    try {
      await para.sat({ uyeId, yemId: y.id, miktar: m, birimFiyat: f, tarih: isoD(tarih), odeme, teslim, aciklama: lim?.asar ? limitNotu(lim, aciklama) : aciklama.trim() || undefined });
      const u = uyeler.find((x) => x.id === uyeId);
      bitti(`${u?.ad ?? 'Üye'}: ${mk(m, y.birim)} ${y.ad} satıldı (${tl(tutar ?? 0)}${odeme === 'cari' ? ', cariye yazıldı' : ', peşin'})`);
    } catch (e) { setHata({ genel: paraHata(e) }); }
    setBekle(false);
  };
  return (
    <div className="form">
      <div className="field"><label htmlFor="s_uye">Üye</label>
        <select id="s_uye" className={'inp' + (hata.uye ? ' invalid' : '')} value={uyeId} onChange={(e) => { setUyeId(e.target.value); setHata({}); }} data-autofocus>
          <option value="">Üye seçin</option>{uyeler.map((u) => <option key={u.id} value={u.id}>{u.no} – {u.ad}{u.koy ? ` (${u.koy})` : ''}</option>)}</select>
        {hata.uye && <span className="err" role="alert"><CircleAlert aria-hidden />{hata.uye}</span>}</div>
      {uyeId && bakiyeler?.has(uyeId) && (() => { const b = bakiyeler.get(uyeId)!; const sonra = b - (tutar ?? 0); return b < -0.004
        ? <Note ton="warn" icon={CircleAlert}><b>Bu üye borçlu: {tl(b)}.</b> Bu satış cariye yazılırsa borcu {tl(sonra)} olur. Peşin almayı ya da önce tahsilatı düşünün.</Note>
        : <small className="muted">Cari: {b > 0.004 ? `${tl(b)} alacaklı (kooperatif üyeye borçlu)` : 'borcu yok'}{tutar && odeme === 'cari' ? ` → satıştan sonra ${tl(sonra)}` : ''}</small>; })()}

      <div className="field"><label htmlFor="s_yem">Yem</label>
        <select id="s_yem" className="inp" value={yId} onChange={(e) => { setYId(e.target.value); const n = yemler.find((x) => x.id === e.target.value); if (n) setFiyat(yaz(n.fiyat, 2)); }}>
          {yemler.map((x) => <option key={x.id} value={x.id}>{x.ad} – {tl(x.fiyat)} / {x.birim} • stok {mk(kalemler.get(x.id)?.stok ?? 0, x.birim)}</option>)}</select></div>
      <SayiAlani etiket={`Miktar (${y?.birim ?? ''})`} birim={y?.birim} deger={miktar} onChange={(v) => { setMiktar(v); setHata({}); }} hata={hata.miktar} />
      {y && m > 0 && m > stok && <Note ton="warn" icon={Warehouse}>Depoda {mk(stok, y.birim)} görünüyor; bu satış stoğu eksiye düşürür. Fabrikadan gelen yemi girmediyseniz önce <b>Fabrikadan alış</b> girin ya da <b>Sayım</b> yapın.</Note>}
      <SayiAlani etiket={`Birim fiyat (₺ / ${y?.birim ?? ''})`} birim="₺" deger={fiyat} onChange={(v) => { setFiyat(v); setHata({}); }} hata={hata.fiyat} ipucu={y && f !== y.fiyat ? `Liste fiyatı ${tl(y.fiyat)}` : 'Liste fiyatı'} />
      <div className="field"><span className="lbl">Ödeme</span><Segmented label="Ödeme şekli" value={odeme} onChange={setOdeme} options={[{ v: 'cari', l: 'Cariye yaz' }, { v: 'pesin', l: 'Peşin' }]} />
        <small className="muted">{odeme === 'cari' ? 'Tutar üyenin carisine borç yazılır; ay sonunda süt ödemesinden düşülür.' : 'Üye şimdi ödedi; cariye yazılmaz.'}</small></div>
      <div className="field"><span className="lbl">Teslim</span><Segmented label="Teslim şekli" value={teslim} onChange={setTeslim} options={[{ v: 'depo', l: 'Depodan aldı' }, { v: 'arac', l: 'Araçla götürüldü' }]} /></div>
      <TarihAlani etiket="Tarih" deger={tarih} onChange={setTarih} min={addDays(today(), -366)} />
      <MetinAlani etiket="Not (isteğe bağlı)" deger={aciklama} onChange={setAciklama} />
      {lim && (lim.asar
        ? <Note ton="danger" icon={CircleAlert}><b>Kredi limiti aşılıyor.</b> Limit {tl(lim.limit)}{lim.ozel ? ' (üyeye özel)' : ''}, satıştan sonra borç {tl(lim.sonraBorc)} ({tl(lim.asim)} fazla). Kaydetmek için yönetici onayı istenir.</Note>
        : <small className="muted">Kredi limiti {tl(lim.limit)}{lim.ozel ? ' (üyeye özel)' : ''}: satıştan sonra {tl(lim.limit - lim.sonraBorc)} kullanılabilir.</small>)}
      <div className="koop-tutar"><span>Tutar</span><b className="num">{tutar == null ? '–' : tl(tutar)}</b></div>
      {hata.genel && <Note ton="danger" icon={CircleAlert}>{hata.genel}</Note>}
      <button className="btn primary block" disabled={bekle} onClick={gonder}>{teslim === 'arac' ? <Truck aria-hidden /> : <ShoppingCart aria-hidden />}{bekle ? 'Kaydediliyor…' : 'Satışı kaydet'}</button>
    </div>
  );
}

export function SatisDetay({ s, uye, bitti }: { s: YemSatis; uye?: KoopUye; bitti: (m: string) => void }) {
  const { para, demo } = useKoop();
  const [gerekce, setGerekce] = useState('');
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  return (
    <div className="form">
      <div className="koop-detay-ust"><Badge ton="earth">{uye ? `${uye.no} – ${uye.ad}` : 'Üye'}</Badge><Badge>{gun(s.tarih)}</Badge>
        {s.durum === 'iptal' ? <Badge ton="danger">İptal edildi</Badge> : <Badge ton={s.odeme === 'cari' ? 'earth' : 'neutral'}>{s.odeme === 'cari' ? 'Cariye yazıldı' : 'Peşin'}</Badge>}</div>
      <div className="koop-satis-ozet"><span>{s.yemAd}</span><b className="num">{mk(s.miktar, s.birim)} × {tl(s.birimFiyat)}</b><span>Tutar</span><b className="num">{tl(s.tutar)}</b>
        <span>Teslim</span><b>{s.teslim === 'arac' ? 'Araçla götürüldü' : 'Depodan aldı'}</b>{s.aciklama && <><span>Not</span><b>{s.aciklama}</b></>}
        <span>Kaydeden</span><b>{s.olusturanAd ?? '–'} • {neZaman(s.zaman)}</b>
        {s.teslimEdenAd && s.teslimZaman && <><span>Teslim eden</span><b>{s.teslimEdenAd} • {neZaman(s.teslimZaman)}</b></>}</div>
      {s.teslimFoto && <div className="teslim-foto-kutu"><span className="lbl">Teslim yerinin fotoğrafı</span>
        <TeslimFotosu yol={s.teslimFoto} demo={demo} alt={`${uye?.ad ?? 'Üye'} – ${s.yemAd} teslim yeri`} /></div>}
      {s.teslim === 'arac' && s.teslimZaman && !s.teslimFoto && s.durum !== 'iptal' && <small className="muted">Bu teslimde fotoğraf yok.</small>}
      {s.durum === 'iptal' ? <Note ton="warn" icon={Ban}>İptal gerekçesi: {s.iptalGerekce}{s.iptalEdenAd ? ` (${s.iptalEdenAd})` : ''}. Stok ve cari geri alındı.</Note> : <>
        <MetinAlani etiket="İptal gerekçesi" deger={gerekce} onChange={(v) => { setGerekce(v); setHata(''); }} yerTutucu="ör. Yanlış üyeye yazıldı" hata={hata} />
        <button className="btn danger block" disabled={bekle} onClick={async () => {
          if (gerekce.trim().length < 3) return setHata('İptal gerekçesini yazın.');
          setBekle(true);
          try { await para.satisIptal(s.id, gerekce.trim()); bitti('Satış iptal edildi; stok' + (s.odeme === 'cari' ? ' ve cari' : '') + ' geri alındı'); } catch (e) { setHata(paraHata(e)); }
          setBekle(false);
        }}><Ban aria-hidden />Satışı iptal et</button>
        <small className="muted">Satış silinmez; iptal edilir ve gerekçesiyle birlikte görünür. Depodan düşülen miktar geri eklenir{s.odeme === 'cari' ? ', üyenin carisindeki borç kaldırılır' : ''}.</small>
      </>}
    </div>
  );
}
