/**
 * Yem › formlar (Sürüm 4.59'da Yem.tsx'ten ayrıldı): yem detayı ve hareketleri, alım, sayım, yem kartı (besin değerleri), iptal onayı.
 */
import { Fragment, useMemo, useState } from 'react';
import { Check, ChevronRight, CircleAlert, ClipboardCheck, Flame, Info, Pencil, ShoppingCart, Undo2 } from 'lucide-react';
import { besinDegeri, tabloAnahtari, BESIN_TABLO } from '../domain/besin';
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import { stokTahmini } from '../domain/stok';
import { minStokDurumu, SAYIM_NEDEN, tedarikciOnerileri, type HareketSatiri } from '../domain/yemOzet';
import { fiyatTarihte, torbaKgTarihte } from '../domain/fiyat';
import { useFiyatKilidi } from '../data/fiyatKilidi';
import { fmtD, fmtDs, kgS, nf, tl, today } from '../lib/format';
import { BottomSheet } from '../components/BottomSheet';
import { Alan, Anahtar, MetinAlani, SayiAlani, TarihAlani, sayi, yaz } from '../components/form';
import { Note, Segmented } from '../components/ui';
import { type AlimIlk } from '../components/KoopGelenYem';
import { YemStokGrafik } from '../components/YemStokGrafik';
import type { FiyatKod, Yem as YemT, YemHareket } from '../domain/types';
import { YEM_GRUPLARI, FIYAT_KALEMI, TUR_AD, kgTorba } from './yemOrtak';

/** Hareket ayrıntısı: tek kayıt ya da bir günün tüketim kalemleri */
export function HareketDetay({ x, ad, yonetici, kapat, iptalEt }: { x: HareketSatiri; ad: (id: string) => string; yonetici: boolean; kapat: () => void; iptalEt: (h: YemHareket) => void }) {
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
export function YemDetay({ id, gunluk, tuketim, kapat, islem }: { id: string; gunluk: number; /** Sürüm 4.63: stok grafiği için otomatik tüketim satırları */ tuketim: YemHareket[]; kapat: () => void; islem: (n: 'alim' | 'sayim' | 'duzenle') => void }) {
  const { veri } = useVeri();
  const y = veri.yemler.find((x) => x.id === id);
  if (!y) return null;
  const yonetici = veri.isletme.rol !== 'personel';
  const t = stokTahmini(Math.max(0, y.kg), gunluk);
  const fiyat = y.fiyatKod ? fiyatTarihte(veri.fiyatlar[y.fiyatKod], today()) : null;
  const fiyatKg = y.fiyatKod ? torbaKgTarihte(veri.fiyatlar[y.fiyatKod], today()) : undefined;
  const hareket = veri.yemHareket.filter((h) => h.feedId === id).slice(0, 6);
  const m = minStokDurumu(y, gunluk);
  const tumHareket = [...veri.yemHareket, ...tuketim];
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
          {(() => { const d = besinDegeri(y); return d ? <div title={d.kaynak}><span>Besin değeri (kuru maddede)</span><b>%{nf(d.km, 0)} KM • {nf(d.nel, 1)} MJ • %{nf(d.hp, 1)} HP • %{nf(d.ndf, 0)} NDF{d.ca != null ? ` • Ca %${nf(d.ca, 2)}` : ''}{d.p != null ? ` • P %${nf(d.p, 2)}` : ''}</b></div>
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
        <YemStokGrafik feedId={id} stokKg={y.kg} hareketler={tumHareket} minKg={m.tanimli ? m.min : undefined} />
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
export function AlimFormu({ feedId0, ilk, kapat }: { feedId0: string; ilk?: AlimIlk; kapat: () => void }) {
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
export function SayimFormu({ id, kapat }: { id: string; kapat: () => void }) {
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
export function YemKartFormu({ y, kapat }: { y?: YemT; kapat: () => void }) {
  const { yaz: w } = useVeri();
  const { toast } = useApp();
  const [f, setF] = useState({ ad: y?.ad ?? '', grup: y?.grup ?? 'Süt yemi', torba: yaz(y?.torbaKg ?? (y ? null : 50)), balya: yaz(y?.balyaKg ?? null),
    fiyatKod: (y ? y.fiyatKod ?? '' : 'sutyem') as FiyatKod | '', min: yaz(y?.minStokKg ?? null),
    bkm: yaz(y?.besin?.km ?? null), bhp: yaz(y?.besin?.hp ?? null), bme: yaz(y?.besin?.me ?? null), bca: yaz(y?.besin?.ca ?? null), bp: yaz(y?.besin?.p ?? null), bndf: yaz(y?.besin?.ndf ?? null), paket: y ? (y.torbaKg ? 'torba' : y.balyaKg ? 'balya' : 'dokme') : 'torba' });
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
    const bca = sayi(f.bca, NaN), bp = sayi(f.bp, NaN), bndf = sayi(f.bndf, NaN);
    if (f.bca.trim() && !(bca >= 0 && bca <= 40)) h.bca = 'Kalsiyum 0 ile 40 arasında olmalı (%).';
    if (f.bp.trim() && !(bp >= 0 && bp <= 25)) h.bp = 'Fosfor 0 ile 25 arasında olmalı (%).';
    if (f.bndf.trim() && !(bndf >= 0 && bndf <= 95)) h.bndf = 'NDF 0 ile 95 arasında olmalı (%).';
    setHatalar(h);
    if (Object.keys(h).length) return;
    setK(true);
    const e = await w.yemKartKaydet({ ad: f.ad, grup: f.grup, torbaKg: f.paket === 'torba' ? torba : undefined, balyaKg: f.paket === 'balya' ? balya : undefined,
      fiyatKod: f.fiyatKod || undefined, minStokKg: f.min.trim() ? min : undefined,
      besin: { km: f.bkm.trim() ? bkm : undefined, hp: f.bhp.trim() ? bhp : undefined, me: f.bme.trim() ? bme : undefined,
        ca: f.bca.trim() ? bca : undefined, p: f.bp.trim() ? bp : undefined, ndf: f.bndf.trim() ? bndf : undefined } }, y?.id);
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
function BesinAlanlari({ f, set, hatalar }: { f: { ad: string; grup: string; bkm: string; bhp: string; bme: string; bca: string; bp: string; bndf: string }; set: (k: 'bkm' | 'bhp' | 'bme' | 'bca' | 'bp' | 'bndf') => (v: string) => void; hatalar: Record<string, string> }) {
  const { veri } = useVeri();
  const k = tabloAnahtari({ ad: f.ad, grup: f.grup });
  const t = k ? BESIN_TABLO[k] : null;
  const dolu = !!(f.bkm || f.bhp || f.bme || f.bca || f.bp || f.bndf);
  const [acik, setAcik] = useState(dolu);
  const sy = (v: string) => (v.trim() ? sayi(v, NaN) : undefined);
  const d = besinDegeri({ ad: f.ad, grup: f.grup, besin: { km: f.bkm.trim() ? sayi(f.bkm, NaN) || undefined : undefined, hp: sy(f.bhp), me: sy(f.bme), ca: sy(f.bca), p: sy(f.bp), ndf: sy(f.bndf) } });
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
          <div className="grid3">
            <SayiAlani etiket="Kalsiyum (Ca)" birim="%" deger={f.bca} onChange={set('bca')} hata={hatalar.bca} yerTutucu={t?.ca != null ? nf((t.ca * t.km) / 100, 2) : ''} />
            <SayiAlani etiket="Fosfor (P)" birim="%" deger={f.bp} onChange={set('bp')} hata={hatalar.bp} yerTutucu={t?.p != null ? nf((t.p * t.km) / 100, 2) : ''} />
            <SayiAlani etiket="NDF (kuru maddede)" birim="%" deger={f.bndf} onChange={set('bndf')} hata={hatalar.bndf} yerTutucu={t ? String(t.ndf) : ''} ipucu="Analiz raporundan" />
          </div>
          {d && <small className="muted num">Hesapta kullanılacak (kuru maddede): %{nf(d.km, 0)} KM • {nf(d.nel, 2)} MJ NEL/kg • %{nf(d.hp, 1)} HP • %{nf(d.ndf, 0)} NDF{d.ca != null ? ` • Ca %${nf(d.ca, 2)}` : ''}{d.p != null ? ` • P %${nf(d.p, 2)}` : ''}</small>}
        </>)}
    </div>
  );
}

export function IptalOnay({ h, ad, kapat }: { h: YemHareket; ad: string; kapat: () => void }) {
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
