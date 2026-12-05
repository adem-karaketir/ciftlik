import { useEffect, useRef, useState } from 'react';
import { Check, SlidersHorizontal } from 'lucide-react';
import { store } from '../lib/storage';
import { ayGun, gebelikIlerleme } from '../domain/ureme';
import { UREME_AYAR } from '../domain/hayvan';

/** Süre çubuğu: kilometre taşları işaretli (Bölüm 15.6) */
export function Cubuk({ oran, ton, taslar, toplam }: { oran: number; ton: 'ok' | 'warn' | 'danger'; taslar: { gun: number; ad: string }[]; toplam: number }) {
  return (
    <div className={`ur-cubuk ton-${ton}`} role="img" aria-label={`%${Math.round(Math.min(1, oran) * 100)} doldu`}>
      <span className="ur-dolan" style={{ width: `${Math.min(100, Math.max(0, oran * 100))}%` }} />
      {taslar.map((t) => <i key={t.ad} title={`${t.gun}. gün: ${t.ad}`} style={{ left: `${(t.gun / toplam) * 100}%` }} />)}
    </div>
  );
}

/** Gebelik çubuğu + dolan/kalan süre (Üreme sayfası ve hayvan detayı) */
export function GebelikCubugu({ tohum }: { tohum: Date }) {
  const g = gebelikIlerleme(tohum);
  return (
    <>
      <Cubuk oran={g.oran} ton={g.ton} taslar={g.taslar} toplam={g.toplam} />
      <small className="ur-sure"><span>Dolan: <b>{ayGun(g.dolan)}</b> ({g.gun} gün)</span><span>Kalan: <b>{g.kalanGun < 0 ? '—' : ayGun(g.kalan)}</b> ({Math.max(0, g.kalanGun)} gün)</span></small>
    </>
  );
}

const kisaT = (d: Date) => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
const uzunT = (d: Date) => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
const gunSonra = (n: number) => (n === 0 ? 'bugün' : n === 1 ? 'yarın' : `${n} gün sonra`);

/** Gebelik çubuğu görünümleri (Sürüm 3.37): kullanıcı seçer, cihazda saklanır */
export type GebelikGorunum = 'cizgi' | 'nokta' | 'donem' | 'etiket';
const GORUNUMLER: { id: GebelikGorunum; ad: string; ac: string }[] = [
  { id: 'nokta', ad: 'Numaralı noktalar', ac: 'Çubukta 1-2-3-4, altında açıklama' },
  { id: 'cizgi', ad: 'Çizgi ve tarih', ac: 'Çizgilerin altında kısa ad ve tarih' },
  { id: 'donem', ad: 'Renkli dönemler', ac: 'Çubuk dönemlere ayrılır, bugün işaretli' },
  { id: 'etiket', ad: 'Sıradaki işler', ac: 'Sade çubuk, altında etiketler' },
];
const ANAHTAR = 'gebelikGorunum';
const gecerli = (v: unknown): GebelikGorunum => (GORUNUMLER.some((g) => g.id === v) ? (v as GebelikGorunum) : 'nokta');

type Durum = 'gecti' | 'sira' | 'gelecek' | 'gec';
const KISA = ['Kontrol', 'Kuruya çıkış', 'Hazırlık', 'Doğum'];

/** Hayvan detayı için ayrıntılı gebelik çubuğu: 4 görünüm, sağ üstteki düğmeden seçilir */
export function GebelikCubuguAyrintili({ tohum, kuru, baba }: { tohum: Date; kuru?: boolean; baba?: string }) {
  const g = gebelikIlerleme(tohum);
  const [gorunum, setGorunum] = useState<GebelikGorunum>(() => gecerli(store.get(ANAHTAR, 'nokta')));
  const [menu, setMenu] = useState(false);
  const [acik, setAcik] = useState(false);
  const kutu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const kapat = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !kutu.current?.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener('mousedown', kapat); document.addEventListener('keydown', kapat);
    return () => { document.removeEventListener('mousedown', kapat); document.removeEventListener('keydown', kapat); };
  }, [menu]);
  const sec = (v: GebelikGorunum) => { setGorunum(v); store.set(ANAHTAR, v); setMenu(false); };

  const S = UREME_AYAR;
  const tas = g.taslar.map((t, i) => {
    const kalan = t.gun - g.gun;
    const tarih = new Date(tohum.getFullYear(), tohum.getMonth(), tohum.getDate() + t.gun);
    let durum = (kalan < 0 ? 'gecti' : 'gelecek') as Durum;
    let yazi = kalan < 0 ? 'geçti' : gunSonra(kalan);
    if (i === 0 && kalan < 0) yazi = 'gebe çıktı';
    if (i === 1 && kalan < 0) { if (kuru) yazi = 'yapıldı'; else { durum = 'gec'; yazi = `${-kalan} gün gecikti`; } }
    if (i === 2 && kalan < 0 && g.kalanGun >= 0) yazi = 'başladı';
    if (i === 3 && kalan < 0) { durum = 'gec'; yazi = `${-kalan} gün gecikti`; }
    return { ...t, no: i + 1, kisa: KISA[i], kalan, tarih, durum, yazi, yuzde: (t.gun / g.toplam) * 100 };
  });
  const sira = tas.find((t) => t.kalan >= 0);
  if (sira) sira.durum = 'sira';
  // Yakın noktalar üst üste binmesin: sağdan sola en az %12 aralık (son nokta sağa yaslı)
  const konum = tas.map((t) => t.yuzde);
  for (let i = konum.length - 2; i >= 0; i--) konum[i] = Math.min(konum[i], konum[i + 1] - 12);
  const ACIKLAMA = [
    `Tohumlamadan yaklaşık ${S.kontrolGun} gün sonra veteriner (elle ya da ultrasonla) gebeliği doğrular. Gebe değilse yeniden tohumlama planlanır.`,
    `Doğumdan ${S.kuruOnce} gün önce inek sağımdan alınır. Bu dinlenme memenin yenilenmesi, buzağının gelişmesi ve sonraki laktasyonda verimin yüksek olması içindir. İnek kuru inek rasyonuna geçer.`,
    'Doğuma 14 gün kala inek doğum bölmesine alınır, yemi doğuma hazırlık rasyonuna geçirilir (süt humması riskine karşı) ve daha sık gözlenir; doğum malzemeleri hazırlanır.',
    `Tohumlamadan ${S.gebelik} gün sonra beklenen doğum günü. Birkaç gün önce ya da sonra doğması normaldir.`,
  ];
  const sure = <small className="ur-sure"><span>Dolan: <b>{ayGun(g.dolan)}</b> ({g.gun} gün)</span><span>Kalan: <b>{g.kalanGun < 0 ? '—' : ayGun(g.kalan)}</b> ({Math.max(0, g.kalanGun)} gün)</span></small>;
  const cizgiler = tas.map((t) => <i key={t.no} title={`${t.gun}. gün: ${t.ad}`} style={{ left: `${t.yuzde}%` }} />);
  const dolgu = <span className="ur-dolan" style={{ width: `${g.oran * 100}%` }} />;
  const etiket = `%${Math.round(g.oran * 100)} doldu`;

  let govde: JSX.Element;
  if (gorunum === 'cizgi') {
    // Yakın etiketler alt sıralara iner (dar ekranda daha geniş aralık gerekir)
    const esik = typeof window !== 'undefined' && window.innerWidth < 600 ? 24 : 12;
    const sonSira: number[] = [];
    const sirasi = tas.map((t) => { let r = 0; while (r < sonSira.length && t.yuzde - sonSira[r] < esik) r++; sonSira[r] = t.yuzde; return r; });
    govde = <>
      <div className={`ur-cubuk ton-${g.ton}`} role="img" aria-label={etiket}>{dolgu}{cizgiler}</div>
      <div className="gc-et" style={{ height: `${4 + (Math.max(...sirasi) + 1) * 32}px` }}>
        {tas.map((t, i) => <span key={t.no} className={`gc-${t.durum}${t.yuzde > 85 ? ' sag' : t.yuzde < 12 ? ' sol' : ''}`} style={{ left: `${t.yuzde}%`, top: `${4 + sirasi[i] * 32}px` }}><b>{t.kisa}</b>{kisaT(t.tarih)}</span>)}
      </div>
      {sure}
    </>;
  } else if (gorunum === 'donem') {
    const sinir = [0, ...tas.map((t) => t.yuzde)];
    const ad = ['Kontrole kadar', 'Gebelik (sağımda)', 'Kuru dönem', 'Hazırlık'];
    const simdi = Math.max(0, tas.findIndex((t) => t.kalan >= 0));
    const suAn = g.kalanGun < 0 ? 'Doğum gecikti' : ad[simdi === -1 ? 3 : simdi];
    govde = <>
      <div className="gc-faz" role="img" aria-label={`${etiket}; şu an ${suAn}`}>
        {ad.map((x, i) => <div key={x} className={`f${i + 1}${i === simdi ? ' su' : ''}`} style={{ width: `${sinir[i + 1] - sinir[i]}%` }} title={`${x}: ${kisaT(tas[i].tarih)}'e kadar`}><span>{x}</span></div>)}
        <span className="gc-bugun" style={{ left: `${g.oran * 100}%` }} />
      </div>
      <small className="ur-sure"><span>Şu an: <b>{suAn}</b> • {g.gun}. gün</span>
        <span>{sira ? <>{sira.ad}: <b>{gunSonra(sira.kalan)}</b>{sira.no < 4 ? <> • doğuma <b>{Math.max(0, g.kalanGun)} gün</b></> : null}</> : <>Doğum <b>{-g.kalanGun} gün</b> gecikti</>}</span></small>
      <div className="gc-faz-lej">{ad.map((x, i) => <span key={x}><i className={`f${i + 1}`} />{x}</span>)}</div>
    </>;
  } else if (gorunum === 'etiket') {
    govde = <>
      <div className={`ur-cubuk ton-${g.ton}`} role="img" aria-label={etiket}>{dolgu}{cizgiler}</div>
      {sure}
      <div className="gc-cipler">{tas.map((t) => <span key={t.no} className={`gc-cip gc-${t.durum}`}><span className="ik" aria-hidden>{t.durum === 'gecti' ? '✓' : t.durum === 'sira' ? '●' : t.durum === 'gec' ? '!' : '○'}</span>{t.ad} <small>{kisaT(t.tarih)} • {t.yazi}</small></span>)}</div>
    </>;
  } else {
    govde = <>
      <div className={`ur-cubuk gc-cubuk ton-${g.ton}`} role="img" aria-label={etiket}>
        {dolgu}
        {tas.map((t, i) => <span key={t.no} className={`gc-n gc-${t.durum}${i === tas.length - 1 ? ' gc-son' : ''}`} style={{ left: `${konum[i]}%` }} title={`${t.gun}. gün: ${t.ad}`}>{t.no}</span>)}
      </div>
      {sure}
      <ol className="gc-lej">
        {tas.map((t) => <li key={t.no} className={`gc-${t.durum}`}><span className={`gc-n2 gc-${t.durum}`}>{t.no}</span><span className="gc-ad">{t.durum === 'sira' ? <b>{t.ad}</b> : t.ad}<small>{kisaT(t.tarih)} • {t.yazi}</small></span></li>)}
      </ol>
    </>;
  }

  return (
    <div className="gc" data-gorunum={gorunum}>
      <div className="gc-bas">
        <small className="muted">Gebelik • tohumlama {uzunT(tohum)}{baba ? ` • ${baba}` : ''} • tahmini doğum <b>{uzunT(g.dogum)}</b></small>
        <div className="gc-sec" ref={kutu}>
          <button type="button" className="gc-sec-dug" aria-label="Çubuk görünümünü seç" aria-haspopup="menu" aria-expanded={menu} title="Çubuk görünümü" onClick={() => setMenu(!menu)}><SlidersHorizontal size={16} /></button>
          {menu && <div className="gc-menu" role="menu" aria-label="Gebelik çubuğu görünümü">
            {GORUNUMLER.map((x) => <button key={x.id} type="button" role="menuitemradio" aria-checked={gorunum === x.id} onClick={() => sec(x.id)}>
              <span className="gc-menu-ik">{gorunum === x.id ? <Check size={16} /> : null}</span><span><b>{x.ad}</b><small>{x.ac}</small></span></button>)}
            <small className="gc-menu-not">Seçim bu cihazda saklanır.</small>
          </div>}
        </div>
      </div>
      {govde}
      <button type="button" className="gc-ne" onClick={() => setAcik(!acik)} aria-expanded={acik}>{acik ? 'Açıklamayı gizle' : 'Bunlar ne demek?'}</button>
      {acik && <ol className="gc-acik">{tas.map((t, i) => <li key={t.no}><b>{t.no}. {t.ad}:</b> {ACIKLAMA[i]}</li>)}</ol>}
    </div>
  );
}
