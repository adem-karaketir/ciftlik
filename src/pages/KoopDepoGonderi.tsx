/**
 * Kooperatif › Depo › götürülecek yem (Sürüm 4.59'da KoopDepo.tsx'ten ayrıldı): gönderi listesi, kim götürecek, gönderi formu ve ayrıntısı.
 */
import { useMemo, useState } from 'react';
import { Ban, Check, CircleAlert, PackageCheck, Truck, UserRound, Warehouse } from 'lucide-react';
import { addDays, isoD, neZaman, tl, today } from '../lib/format';
import { Badge, EmptyState, Note, Segmented } from '../components/ui';
import { MetinAlani, SayiAlani, TarihAlani, sayi, yaz } from '../components/form';
import { calisanAdi, type KoopCalisan, type KoopUye, type KoopYem } from '../domain/kooperatif';
import { satisTutar, type DepoKalem, type Odeme, type YemSatis } from '../domain/koopPara';
import { paraHata } from '../data/koopPara';
import { useKoop } from './koopBaglam';
import { TeslimFotoSec } from '../components/KoopYemGorev';
import { teslimFotoHazirla } from '../data/koopYemTeslim';
import { mk, planGun } from './koopDepoOrtak';

/** Sürüm 4.00: götürülecek yemler (bekliyor) ve bugün teslim edilenler */
export function GoturListesi({ satislar, uyeler, sec, yeni }: { satislar: YemSatis[] | null; uyeler: KoopUye[]; sec: (s: YemSatis) => void; yeni: () => void }) {
  const { calisanlar } = useKoop();
  const U = useMemo(() => new Map(uyeler.map((u) => [u.id, u])), [uyeler]);
  const C = useMemo(() => new Map((calisanlar ?? []).map((c) => [c.id, c])), [calisanlar]);
  if (satislar == null) return <p className="muted">Yükleniyor…</p>;
  const T = isoD(today());
  const B = satislar.filter((s) => s.durum === 'bekliyor').sort((a, b) => a.tarih.localeCompare(b.tarih) || (U.get(a.uyeId)?.ad ?? '').localeCompare(U.get(b.uyeId)?.ad ?? '', 'tr'));
  const bugun = satislar.filter((s) => s.durum !== 'bekliyor' && s.durum !== 'iptal' && !!s.teslimZaman && s.tarih === T);
  const atanmamis = B.filter((s) => !s.teslimCalisanId).length;
  const kim = (id?: string) => (id ? (C.get(id) ? calisanAdi(C.get(id)!) : 'Çalışan') : undefined);
  return (
    <>
      {!B.length ? <EmptyState icon={Truck} title="Götürülecek yem yok" text="Bir üyeye yem götürülecekse yazın ve götürecek kişiyi seçin. Teslim edilince depodan düşer, cariye ise üyenin hesabına yazılır; üye de uygulamasında görür."
        action={<button className="btn primary" onClick={yeni}><Truck aria-hidden />Yem gönder</button>} /> : <>
        {atanmamis > 0 && <Note ton="warn" icon={UserRound}>{atanmamis} gönderiye götürecek kişi seçilmedi.</Note>}
        <ul className="depo-satislar gotur-liste">{B.map((s) => { const u = U.get(s.uyeId), p = planGun(s.tarih), k = kim(s.teslimCalisanId); return (
          <li key={s.id}><button type="button" onClick={() => sec(s)}>
            <span className={'tarih gun' + (p.gec ? ' gec' : '')}>{p.yazi}</span>
            <span className="ad"><b>{u?.ad ?? 'Üye'}</b><small>{mk(s.miktar, s.birim)} {s.yemAd}{u?.koy ? ` • ${u.koy}` : ''}</small></span>
            <span className="tutar">{k ? <Badge ton="neutral">{k.split(' ')[0]}</Badge> : <Badge ton="warn">Kimse</Badge>}</span>
          </button></li>); })}</ul>
        <p className="koop-toplam"><b>{B.length} gönderi</b> <span className="muted">• {[...new Set(B.map((s) => s.birim))].map((b) => mk(B.filter((s) => s.birim === b).reduce((t, s) => t + s.miktar, 0), b)).join(', ')}</span></p>
      </>}
      {bugun.length > 0 && <>
        <h3 className="koop-alt-baslik">Bugün teslim edilenler</h3>
        <ul className="depo-satislar">{bugun.map((s) => (
          <li key={s.id}><button type="button" onClick={() => sec(s)}>
            <span className="tarih num">{new Date(s.teslimZaman!).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</span>
            <span className="ad"><b>{U.get(s.uyeId)?.ad ?? 'Üye'}</b><small>{mk(s.miktar, s.birim)} {s.yemAd}{s.teslimEdenAd ? ` • ${s.teslimEdenAd}` : ''}</small></span>
            <span className="tutar"><Badge ton="ok">Teslim</Badge></span>
          </button></li>))}</ul>
      </>}
    </>
  );
}

/** Götürecek kişi seçimi: aktif çalışanlar (önce süt toplayıcılar) */
function KimSec({ id, deger, onChange, calisanlar }: { id: string; deger: string; onChange: (v: string) => void; calisanlar: KoopCalisan[] }) {
  const L = [...calisanlar].filter((c) => c.aktif).sort((a, b) => Number(a.rol === 'yonetici') - Number(b.rol === 'yonetici') || calisanAdi(a).localeCompare(calisanAdi(b), 'tr'));
  return <select id={id} className="inp" value={deger} onChange={(e) => onChange(e.target.value)}>
    <option value="">Henüz seçmeyeceğim</option>{L.map((c) => <option key={c.id} value={c.id}>{calisanAdi(c)}{c.rol === 'yonetici' ? ' (yönetici)' : ''}</option>)}</select>;
}

/** Sürüm 4.00: götürülecek yem yaz (bekler; teslimde depodan düşer, cariye ise borç yazılır) */
export function GonderFormu({ yemler, uyeler, kalemler, bitti }: { yemler: KoopYem[]; uyeler: KoopUye[]; kalemler: Map<string, DepoKalem>; bitti: (m: string) => void }) {
  const { para, calisanlar } = useKoop();
  const [uyeId, setUyeId] = useState('');
  // Sürüm 4.02 (simülasyon): birden çok yem varken ilk yem kendiliğinden seçilmez (yanlış yem gitmesin)
  const [yId, setYId] = useState(yemler.length === 1 ? yemler[0].id : '');
  const y = yemler.find((x) => x.id === yId);
  const [miktar, setMiktar] = useState('');
  const [fiyat, setFiyat] = useState(y ? yaz(y.fiyat, 2) : '');
  const [tarih, setTarih] = useState(today());
  const [odeme, setOdeme] = useState<Odeme>('cari');
  const [kim, setKim] = useState('');
  const [aciklama, setAciklama] = useState('');
  const [hata, setHata] = useState<Record<string, string>>({});
  const [bekle, setBekle] = useState(false);
  if (!yemler.length) return <Note ton="warn" icon={CircleAlert}>Satışta yem yok. Özet › Yem fiyatları'ndan bir yemin "Satışta" anahtarını açın.</Note>;
  if (!uyeler.length) return <Note ton="warn" icon={CircleAlert}>Aktif üye yok. Önce Üyeler bölümünden üye ekleyin.</Note>;
  const m = sayi(miktar, NaN), f = sayi(fiyat, NaN), stok = y ? kalemler.get(y.id)?.stok ?? 0 : 0;
  const tutar = m > 0 && f > 0 ? satisTutar(m, f) : null;
  const aktifCalisan = (calisanlar ?? []).filter((c) => c.aktif);
  const uyeSec = (id: string) => {
    setUyeId(id); setHata({});
    // Götürecek kişi önce üyenin süt toplayıcısı (değiştirilebilir)
    const t = uyeler.find((u) => u.id === id)?.toplayiciId;
    if (t && aktifCalisan.some((c) => c.id === t)) setKim(t);
  };
  const gonder = async () => {
    const h: Record<string, string> = {};
    if (!uyeId) h.uye = 'Üyeyi seçin.';
    if (!y) h.yem = 'Yemi seçin.';
    if (!(m > 0)) h.miktar = 'Miktarı yazın.';
    if (!(f > 0)) h.fiyat = 'Birim fiyatı yazın.';
    setHata(h); if (Object.keys(h).length || !y) return;
    setBekle(true);
    try {
      await para.gonder({ uyeId, yemId: y.id, miktar: m, birimFiyat: f, tarih: isoD(tarih), odeme, calisanId: kim || null, aciklama: aciklama.trim() || undefined });
      const u = uyeler.find((x) => x.id === uyeId), c = aktifCalisan.find((x) => x.id === kim);
      bitti(`${u?.ad ?? 'Üye'}: ${mk(m, y.birim)} ${y.ad} götürülecek${c ? ` (${calisanAdi(c)})` : ''}`);
    } catch (e) { setHata({ genel: paraHata(e) }); }
    setBekle(false);
  };
  return (
    <div className="form">
      <div className="field"><label htmlFor="g_uye">Üye</label>
        <select id="g_uye" className={'inp' + (hata.uye ? ' invalid' : '')} value={uyeId} onChange={(e) => uyeSec(e.target.value)} data-autofocus>
          <option value="">Üye seçin</option>{uyeler.map((u) => <option key={u.id} value={u.id}>{u.no} – {u.ad}{u.koy ? ` (${u.koy})` : ''}</option>)}</select>
        {hata.uye && <span className="err" role="alert"><CircleAlert aria-hidden />{hata.uye}</span>}</div>
      <div className="field"><label htmlFor="g_yem">Yem</label>
        <select id="g_yem" className={'inp' + (hata.yem ? ' invalid' : '')} value={yId} onChange={(e) => { setYId(e.target.value); setHata({}); const n = yemler.find((x) => x.id === e.target.value); if (n) setFiyat(yaz(n.fiyat, 2)); }}>
          {!y && <option value="">Yem seçin</option>}{yemler.map((x) => <option key={x.id} value={x.id}>{x.ad} – {tl(x.fiyat)} / {x.birim}</option>)}</select>
        {hata.yem && <span className="err" role="alert"><CircleAlert aria-hidden />{hata.yem}</span>}</div>
      <SayiAlani etiket={`Kaç ${y?.birim ?? ''}`} birim={y?.birim} deger={miktar} onChange={(v) => { setMiktar(v); setHata({}); }} hata={hata.miktar} />
      {y && m > 0 && m > stok && <Note ton="warn" icon={Warehouse}>Depoda {mk(stok, y.birim)} görünüyor. Teslim edilince stok eksiye düşer.</Note>}
      <div className="field"><label htmlFor="g_kim">Kim götürecek</label>
        {aktifCalisan.length ? <KimSec id="g_kim" deger={kim} onChange={setKim} calisanlar={aktifCalisan} /> : <p className="muted" style={{ margin: 0 }}>Çalışan yok; teslimi siz işaretlersiniz.</p>}
        <span className="hint">Seçilen kişi telefonunda görür ve teslim edince "Teslim ettim" der.</span></div>
      <TarihAlani etiket="Ne zaman" deger={tarih} onChange={setTarih} min={today()} max={addDays(today(), 60)} />
      <SayiAlani etiket={`Birim fiyat (₺ / ${y?.birim ?? ''})`} birim="₺" deger={fiyat} onChange={(v) => { setFiyat(v); setHata({}); }} hata={hata.fiyat} ipucu={y && f !== y.fiyat ? `Liste fiyatı ${tl(y.fiyat)}` : 'Liste fiyatı'} />
      <div className="field"><span className="lbl">Ödeme</span><Segmented label="Ödeme şekli" value={odeme} onChange={setOdeme} options={[{ v: 'cari', l: 'Cariye yaz' }, { v: 'pesin', l: 'Peşin' }]} />
        <small className="muted">{odeme === 'cari' ? 'Teslim edilince tutar üyenin carisine borç yazılır.' : 'Üye teslimde öder; cariye yazılmaz.'}</small></div>
      <MetinAlani etiket="Not (isteğe bağlı)" deger={aciklama} onChange={setAciklama} yerTutucu="ör. Ahır kapısına bırakılacak" />
      <div className="koop-tutar"><span>Tutar</span><b className="num">{tutar == null ? '–' : tl(tutar)}</b></div>
      {hata.genel && <Note ton="danger" icon={CircleAlert}>{hata.genel}</Note>}
      <button className="btn primary block" disabled={bekle} onClick={gonder}><Truck aria-hidden />{bekle ? 'Kaydediliyor…' : 'Götürülecek olarak kaydet'}</button>
      <small className="muted">Depodan ve cariden teslim edilince düşer. Üye, uygulamasında yemin yolda olduğunu görür.</small>
    </div>
  );
}

/** Bekleyen gönderi: götüreni değiştir, teslim edildi işaretle veya iptal et */
export function GonderiDetay({ s, uye, bitti }: { s: YemSatis; uye?: KoopUye; bitti: (m: string) => void }) {
  const { para, calisanlar } = useKoop();
  const [kim, setKim] = useState(s.teslimCalisanId ?? '');
  const [foto, setFoto] = useState<File | null>(null);
  const [gerekce, setGerekce] = useState('');
  const [iptalAc, setIptalAc] = useState(false);
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const p = planGun(s.tarih);
  const aktif = (calisanlar ?? []).filter((c) => c.aktif || c.id === s.teslimCalisanId);
  const is = async (f: () => Promise<void>, m: string) => { setBekle(true); setHata(''); try { await f(); bitti(m); } catch (e) { setHata(paraHata(e)); } setBekle(false); };
  return (
    <div className="form">
      <div className="koop-detay-ust"><Badge ton="earth">{uye ? `${uye.no} – ${uye.ad}` : 'Üye'}</Badge><Badge ton={p.gec ? 'warn' : 'neutral'}>{p.yazi}{p.gec ? ' (gecikti)' : ''}</Badge>
        <Badge ton={s.odeme === 'cari' ? 'earth' : 'neutral'}>{s.odeme === 'cari' ? 'Cariye yazılacak' : 'Peşin'}</Badge></div>
      <div className="koop-satis-ozet"><span>{s.yemAd}</span><b className="num">{mk(s.miktar, s.birim)} × {tl(s.birimFiyat)}</b><span>Tutar</span><b className="num">{tl(s.tutar)}</b>
        {uye?.koy && <><span>Köy</span><b>{uye.koy}</b></>}{s.aciklama && <><span>Not</span><b>{s.aciklama}</b></>}
        <span>Yazan</span><b>{s.olusturanAd ?? '–'} • {neZaman(s.zaman)}</b></div>
      {aktif.length > 0 && <div className="field"><label htmlFor="g_ata">Kim götürecek</label>
        <div className="koop-fiyat"><KimSec id="g_ata" deger={kim} onChange={setKim} calisanlar={aktif} />
          <button className="btn" disabled={bekle || kim === (s.teslimCalisanId ?? '')} onClick={() => void is(() => para.gonderiAta(s.id, kim || null), kim ? `${calisanAdi(aktif.find((c) => c.id === kim)!)} götürecek` : 'Götürecek kişi kaldırıldı')}><Check aria-hidden />Kaydet</button></div></div>}
      <TeslimFotoSec foto={foto} sec={setFoto} />
      <button className="btn primary block" disabled={bekle} onClick={() => void is(async () => {
        const k = foto ? await teslimFotoHazirla(foto) : undefined;
        if (typeof k === 'string') throw Object.assign(new Error(k), { code: 'P0001' });
        await para.teslimEt(s.id, k);
      }, `${uye?.ad ?? 'Üye'}: ${mk(s.miktar, s.birim)} ${s.yemAd} teslim edildi`)}><PackageCheck aria-hidden />Teslim edildi</button>
      <small className="muted">Teslimde bugünün tarihiyle depodan düşer{s.odeme === 'cari' ? ' ve üyenin carisine borç yazılır' : ''}. Götüren çalışan bunu kendi telefonundan, bıraktığı yerin fotoğrafıyla yapar.</small>
      {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
      {!iptalAc ? <button className="linkbtn" onClick={() => setIptalAc(true)}>Gönderiyi iptal et</button> : <>
        <MetinAlani etiket="İptal gerekçesi" deger={gerekce} onChange={(v) => { setGerekce(v); setHata(''); }} yerTutucu="ör. Üye vazgeçti" />
        <button className="btn danger block" disabled={bekle} onClick={() => { if (gerekce.trim().length < 3) return setHata('İptal gerekçesini yazın.'); void is(() => para.satisIptal(s.id, gerekce.trim()), 'Gönderi iptal edildi'); }}><Ban aria-hidden />İptal et</button>
      </>}
    </div>
  );
}
