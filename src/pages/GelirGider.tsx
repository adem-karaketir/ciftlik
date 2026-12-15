import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownLeft, ArrowUpRight, ChartColumn, Check, CircleAlert, Info, Pencil, Plus, ReceiptText, Scale, Trash2, Zap } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import { aralikta, GELIR_KATEGORI, GIDER_KATEGORI, ggListesi, ggOzet, KAYNAK_AD, mukerrer, otomatikNotu, type GGSatir } from '../domain/gelirGider';
import { ayAd, cap, fmtD, fmtDs, isoD, nf, tl, tlSigned, today } from '../lib/format';
import { BottomSheet } from '../components/BottomSheet';
import { MetinAlani, SayiAlani, TarihAlani, sayi } from '../components/form';
import { Badge, Card, EmptyState, Note, Segmented } from '../components/ui';
import { XYChart } from '../components/charts/XYChart';
import type { GelirGider } from '../domain/types';
import { kupeKisa } from '../domain/kupeOku';

const renk = (v: number) => (v > 0 ? 'var(--ok)' : v < 0 ? 'var(--danger)' : 'var(--text-2)');
type Donem = 'buay' | 'gecenay' | 'buyil' | 'gecenyil';
const DONEM: { v: Donem; l: string }[] = [{ v: 'buay', l: 'Bu ay' }, { v: 'gecenay', l: 'Geçen ay' }, { v: 'buyil', l: 'Bu yıl' }, { v: 'gecenyil', l: 'Geçen yıl' }];
export function donemAraligi(d: Donem, T = today()): [Date, Date, string] {
  const y = T.getFullYear(), m = T.getMonth();
  if (d === 'buay') return [new Date(y, m, 1), T, ayAd(new Date(y, m, 1))];
  if (d === 'gecenay') return [new Date(y, m - 1, 1), new Date(y, m, 0), ayAd(new Date(y, m - 1, 1))];
  if (d === 'buyil') return [new Date(y, 0, 1), T, String(y)];
  return [new Date(y - 1, 0, 1), new Date(y - 1, 11, 31), String(y - 1)];
}

/** Finans > Gelir-gider (Bölüm 11; Sürüm 3.32) */
export function GelirGiderBolumu({ ekleAcik, setEkleAcik }: { ekleAcik: boolean; setEkleAcik: (v: boolean) => void }) {
  const { veri } = useVeri();
  const T = today();
  const [donem, setDonem] = useState<Donem>('buay');
  const [filtre, setFiltre] = useState<'hepsi' | 'gelir' | 'gider'>('hepsi');
  const [duzenle, setDuzenle] = useState<GelirGider | null>(null);
  const tum = useMemo(() => ggListesi(veri), [veri]);
  const [bas, bit, ad] = donemAraligi(donem, T);
  const L = aralikta(tum, bas, bit);
  const oz = ggOzet(L);
  const gorunen = L.filter((s) => filtre === 'hepsi' || s.tur === filtre);
  const aylar = Array.from({ length: 6 }, (_, i) => new Date(T.getFullYear(), T.getMonth() - 5 + i, 1));
  const aylik = aylar.map((a) => ggOzet(aralikta(tum, a, new Date(a.getFullYear(), a.getMonth() + 1, 0))));
  const ekYok = veri.kaynak === 'supabase' && !veri.ggEki;

  return (
    <>
      {ekYok && <Note ton="warn" icon={CircleAlert}>Elle gelir-gider girmek ve hayvan satış/alış tutarını kaydetmek için Supabase'te 20261219000001_gelir_gider.sql dosyası çalıştırılmalı. Süt, yem ve kesinti kalemleri şimdiden görünür.</Note>}
      <Segmented big label="Dönem" value={donem} onChange={setDonem} options={DONEM} />
      <div className="kolonlar" style={{ marginTop: 12 }}>
      <div className="kolon">
      <Card title={`${ad} özeti`} icon={Scale}>
        <div className="gg-ozet">
          <div><span><ArrowDownLeft aria-hidden />Gelir</span><b className="num" style={{ color: 'var(--ok)' }}>{tl(oz.gelir, 0)}</b></div>
          <div><span><ArrowUpRight aria-hidden />Gider</span><b className="num" style={{ color: 'var(--danger)' }}>{tl(oz.gider, 0)}</b></div>
          <div className="net"><span>Net {oz.net >= 0 ? 'kâr' : 'zarar'}</span><b className="num" style={{ color: renk(oz.net) }}>{tlSigned(oz.net, 0)}</b></div>
        </div>
        {([['Gelirler', oz.gelirK, oz.gelir, 'var(--ok)'], ['Giderler', oz.giderK, oz.gider, 'var(--danger)']] as const).map(([b, K, top, r]) => K.length > 0 && (
          <div key={b} className="gg-kat">
            <span className="lbl">{b}</span>
            {K.map(([k, v]) => (
              <div key={k} className="gg-kat-satir">
                <span>{k}</span><b className="num">{tl(v, 0)}</b>
                <span className="gg-bar" aria-hidden><i style={{ width: `${top ? Math.max(2, (v / top) * 100) : 0}%`, background: r }} /></span>
              </div>
            ))}
          </div>
        ))}
        {!L.length && <p className="muted" style={{ margin: '8px 0 0' }}>Bu dönemde kayıt yok.</p>}
        <p className="muted" style={{ margin: '10px 0 0', fontSize: 14 }}>Süt teslimatı, yem alımı, kooperatif kesintisi, tohumlama/tedavi masrafı ve hayvan satış/alış tutarları kendiliğinden gelir. Kooperatif cari bakiyesi (alacak/borç) kâr değildir; burada yalnız gelir ve giderler sayılır. Ayrıntılı rapor: <Link to="/rapor?r=gelirgider">Raporlar</Link>.</p>
      </Card>
      <Card title="Son 6 ay" icon={ChartColumn}>
        <XYChart etiket="Son 6 ayın gelir, gider ve net sonucu" xEtiketleri={aylar.map((a) => cap(a.toLocaleDateString('tr-TR', { month: 'short' })))} yBicim={(v) => (Math.abs(v) < 0.5 ? '0' : (v < 0 ? '−' : '') + '₺' + nf(Math.abs(v) / 1000) + ' bin')}
          seriler={[
            { ad: 'Gelir', renk: '--s-total', veri: aylik.map((o) => o.gelir), tip: 'sutun' },
            { ad: 'Gider', renk: '--s-calf', veri: aylik.map((o) => -o.gider), tip: 'sutun' },
            { ad: 'Net', renk: '--s-sold', veri: aylik.map((o) => o.net), kalinlik: 3 },
          ]}
          ipucu={(i) => <><b>{ayAd(aylar[i])}</b><br />Gelir: {tl(aylik[i].gelir, 0)}<br />Gider: {tl(aylik[i].gider, 0)}<br />Net: {tlSigned(aylik[i].net)}</>} />
        <div className="legend">
          <span className="lg"><span className="sw" style={{ background: 'var(--s-total)' }} />Gelir</span>
          <span className="lg"><span className="sw" style={{ background: 'var(--s-calf)' }} />Gider</span>
          <span className="lg"><span className="sw" style={{ background: 'var(--s-sold)' }} />Net</span>
        </div>
      </Card>
      </div>
      <div className="kolon">
      <Card title={`${ad} kayıtları`} icon={ReceiptText} right={<button className="btn sm" onClick={() => setEkleAcik(true)} disabled={ekYok}><Plus aria-hidden />Ekle</button>}>
        <Segmented label="Kayıt türü" value={filtre} onChange={setFiltre} options={[{ v: 'hepsi', l: `Tümü (${L.length})` }, { v: 'gelir', l: 'Gelir' }, { v: 'gider', l: 'Gider' }]} />
        {gorunen.length ? (
          <div className="glist gg-liste" style={{ marginTop: 8 }}>
            {gorunen.map((s) => <GGSatiri key={s.id} s={s} ac={() => { const g = veri.gelirGider.find((x) => x.id === s.id); if (g) setDuzenle(g); }} />)}
          </div>
        ) : <EmptyState icon={ReceiptText} title="Kayıt yok" text="İşçilik, elektrik, yakıt, gübre satışı, destek primi gibi kalemleri “Ekle” ile girin." />}
      </Card>
      </div>
      </div>
      {ekleAcik && <GGFormu tum={tum} kapat={() => setEkleAcik(false)} />}
      {duzenle && <GGFormu tum={tum} g={duzenle} kapat={() => setDuzenle(null)} />}
    </>
  );
}

function GGSatiri({ s, ac }: { s: GGSatir; ac: () => void }) {
  const { veri } = useVeri();
  const h = s.hayvanId ? veri.hayvanlar.find((a) => a.id === s.hayvanId) : undefined;
  const icerik = <>
    <span className="g1"><b className="num">{fmtDs(s.d)}</b><small>{s.tur === 'gelir' ? 'Gelir' : 'Gider'}</small></span>
    <span className="g2"><b>{s.kategori}</b><small>{[s.ac, h && !s.ac.includes(h.kupe) ? `${kupeKisa(h.kupe)}${h.isim ? ' ' + h.isim : ''}` : '', s.tedarikci].filter(Boolean).join(' • ')}</small>
      {s.otomatik && <small className="gg-oto"><Zap aria-hidden />Otomatik: {KAYNAK_AD[s.kaynak]}</small>}</span>
    <span className="g3 num" style={{ color: s.tur === 'gelir' ? 'var(--ok)' : 'var(--danger)' }}>{s.tur === 'gelir' ? '+' : '−'}{tl(s.tutar, 2)}</span>
  </>;
  return s.otomatik
    ? <div className="grow statik" data-tarih={isoD(s.d)}>{icerik}<span /></div>
    : <button className="grow" data-tarih={isoD(s.d)} onClick={ac} aria-label={`${fmtD(s.d)} ${s.kategori} ${tl(s.tutar, 2)} düzenle`}>{icerik}<Pencil aria-hidden className="chev" /></button>;
}

function GGFormu({ g, tum, kapat }: { g?: GelirGider; tum: GGSatir[]; kapat: () => void }) {
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const T = today();
  const [tur, setTur] = useState<'gelir' | 'gider'>(g?.tur ?? 'gider');
  const [kategori, setKategori] = useState(g?.kategori ?? 'İşçilik');
  const [tutar, setTutar] = useState(g ? String(g.tutar).replace('.', ',') : '');
  const [d, setD] = useState(g?.d ?? T);
  const [ac, setAc] = useState(g?.ac ?? '');
  const [hayvan, setHayvan] = useState(g?.hayvanId ?? '');
  const [ted, setTed] = useState(g?.tedarikci ?? '');
  const [hata, setHata] = useState('');
  const [onayli, setOnayli] = useState(false);
  const [silOnay, setSilOnay] = useState(false);
  const [k, setK] = useState(false);
  const kategoriler: readonly string[] = tur === 'gelir' ? GELIR_KATEGORI : GIDER_KATEGORI;
  const turSec = (v: 'gelir' | 'gider') => { setTur(v); setKategori(v === 'gelir' ? 'Gübre' : 'İşçilik'); setOnayli(false); };
  const t = sayi(tutar);
  const ayni = !g && t > 0 ? mukerrer(tum, { tur, kategori, tutar: t, d }) : undefined;
  const not = otomatikNotu(kategori);
  const hayvanlar = useMemo(() => [...veri.hayvanlar].sort((a, b) => (a.yasam === 'Aktif' ? 0 : 1) - (b.yasam === 'Aktif' ? 0 : 1) || a.kupe.localeCompare(b.kupe, 'tr')), [veri.hayvanlar]);
  const kaydet = async () => {
    if (!tutar.trim() || Number.isNaN(t) || t <= 0) { setHata('Tutarı TL olarak girin (ör. 2500).'); return; }
    if (d > T) { setHata('Tarih ileri bir gün olamaz.'); return; }
    if (ayni && !onayli) { setOnayli(true); setHata(''); return; }
    setK(true);
    const e = await y.ggKaydet({ tur, kategori, tutar: t, d, ac, hayvanId: hayvan || undefined, tedarikci: ted }, g?.id);
    setK(false);
    if (e) { setHata(e); return; }
    toast(g ? 'Kayıt güncellendi' : `${tur === 'gelir' ? 'Gelir' : 'Gider'} kaydedildi: ${kategori} ${tl(t, 2)}`);
    kapat();
  };
  const sil = async () => {
    if (!g) return;
    setK(true);
    const e = await y.ggSil(g.id);
    setK(false);
    if (e) { setHata(e); return; }
    toast('Kayıt silindi');
    kapat();
  };
  return (
    <BottomSheet open title={g ? 'Gelir / gider düzenle' : 'Gelir / gider ekle'} onClose={kapat}>
      <div className="form">
        <Segmented big label="Tür" value={tur} onChange={turSec} options={[{ v: 'gider', l: 'Gider' }, { v: 'gelir', l: 'Gelir' }]} />
        <div className="field"><label htmlFor="gg-kat">Kategori</label>
          <select id="gg-kat" className="inp" value={kategori} onChange={(e) => { setKategori(e.target.value); setOnayli(false); }}>
            {[...kategoriler, ...(kategoriler.includes(kategori) ? [] : [kategori])].map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
        </div>
        {not && <Note icon={Info}>{not}</Note>}
        <div className="grid2">
          <SayiAlani etiket="Tutar" birim="₺" deger={tutar} onChange={(v) => { setTutar(v); setHata(''); setOnayli(false); }} yerTutucu="2500" otomatikOdak={!g} />
          <TarihAlani etiket="Tarih" deger={d} onChange={(v) => { setD(v); setOnayli(false); }} />
        </div>
        <MetinAlani etiket="Açıklama (isteğe bağlı)" deger={ac} onChange={setAc} yerTutucu={tur === 'gelir' ? '3 römork gübre satışı' : 'Elektrik faturası'} />
        <MetinAlani etiket={tur === 'gelir' ? 'Alıcı (isteğe bağlı)' : 'Tedarikçi / kime ödendi (isteğe bağlı)'} deger={ted} onChange={setTed} />
        <div className="field"><label htmlFor="gg-hay">İlgili hayvan (isteğe bağlı)</label>
          <select id="gg-hay" className="inp" value={hayvan} onChange={(e) => setHayvan(e.target.value)}>
            <option value="">Hayvana bağlı değil</option>
            {hayvanlar.map((a) => <option key={a.id} value={a.id}>{kupeKisa(a.kupe)}{a.isim ? ' • ' + a.isim : ''}{a.yasam !== 'Aktif' ? ' (arşiv)' : ''}</option>)}
          </select>
          <span className="hint">Hayvana bağlanan gider, hayvanın kârlılık hesabına girer.</span>
        </div>
        {ayni && <Note ton="warn" icon={CircleAlert}>Mükerrer olabilir: {fmtD(ayni.d)} tarihinde “{ayni.ac}” ({tl(ayni.tutar, 2)}) zaten {KAYNAK_AD[ayni.kaynak].toLocaleLowerCase('tr-TR')} kaydından kendiliğinden yazıldı.{onayli ? ' Yine de kaydetmek için tekrar dokunun.' : ''}</Note>}
        {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
        <button className="btn primary block" onClick={kaydet} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : ayni && onayli ? 'Yine de kaydet' : 'Kaydet'}</button>
        {g && !silOnay && <button className="btn block" onClick={() => setSilOnay(true)} disabled={k}><Trash2 aria-hidden />Kaydı sil</button>}
        {g && silOnay && <>
          <Note ton="danger" icon={CircleAlert}>Bu kayıt silinsin mi? Silme işlem geçmişine yazılır.</Note>
          <button className="btn danger block" onClick={sil} disabled={k}><Trash2 aria-hidden />Evet, sil</button>
        </>}
        {g?.isDemo && <Badge>örnek kayıt</Badge>}
      </div>
    </BottomSheet>
  );
}
