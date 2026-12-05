/**
 * Soy ağacı (Bölüm 8; Sürüm 3.28): seçilen hayvan, anne-baba ve büyükanne-büyükbaba (3 kuşak) yukarıda;
 * yavrular ve torunlar aşağıda. Karta dokununca hayvanın sayfası açılır; uzun basınca ya da köşedeki
 * hedef düğmesine dokununca o hayvan merkeze alınır. Eksik bilgi uydurulmaz ("Bilinmiyor" kartı).
 */
import { useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CircleAlert, CircleCheck, CircleHelp, CircleX, Crosshair, Maximize2, Minus, Network, Plus, Beef, Tag, type LucideIcon } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { atalar, babaBul, anneBul, soyDurum, soyKontrol, SOY_DURUM, torunlar, varsayilanMerkez, yavrular, type Soy as SoyAgaci, type SoyDugum, type SoyDurum } from '../domain/soy';
import { kategori } from '../domain/hayvan';
import { fmtD, yasStr } from '../lib/format';
import { Card, EmptyState, Note } from '../components/ui';
import { SayfaBanner } from '../components/Foto';
import type { Hayvan } from '../domain/types';

const SIMGE: Record<SoyDurum, LucideIcon> = { aktif: CircleCheck, oldu: CircleX, kesildi: Beef, satildi: Tag, dis: CircleHelp };
const ROL2 = ['Anneanne', 'Dede', 'Babaanne', 'Dede'];
const ZOOM = [0.7, 0.85, 1, 1.2, 1.4, 1.6];
const etiket = (a: Hayvan) => a.kupe + (a.isim ? ` • ${a.isim}` : '');

export function Soy() {
  const { veri } = useVeri();
  const H = veri.hayvanlar;
  const [sp, setSp] = useSearchParams();
  const [zi, setZi] = useState(2);
  const secili = H.find((h) => h.id === sp.get('id')) ?? varsayilanMerkez(H);
  const merkezAl = (id: string) => setSp({ id }, { replace: false });

  const secenekler = useMemo(() => [...H].sort((x, y) => (x.yasam === 'Aktif' ? 0 : 1) - (y.yasam === 'Aktif' ? 0 : 1) || x.kupe.localeCompare(y.kupe, 'tr')), [H]);
  const satirlar = useMemo(() => (secili ? atalar(secili, H, 3) : []), [secili, H]);
  const asagi = useMemo(() => (secili ? torunlar(secili.id, H, 2) : []), [secili, H]);
  const liste = useMemo(() => (secili ? yavrular(secili.id, H) : []), [secili, H]);
  const uyari = secili ? soyKontrol(H, { id: secili.id, cins: secili.cins, dob: secili.dob, anne: secili.anne, baba: secili.baba }) : null;

  if (!secili) return (
    <>
      <SayfaBanner foto="hayvanlar" baslik="Soy ağacı" alt="Anne, baba, büyükanne-büyükbaba ve yavrular" />
      <EmptyState icon={Network} title="Henüz hayvan yok" text="Hayvan ekledikçe anne ve baba bağlantılarıyla soy ağacı burada oluşur." />
    </>
  );
  const [ben, ebeveyn, buyuk] = satirlar;
  const z = ZOOM[zi];

  return (
    <>
      <SayfaBanner foto="hayvanlar" baslik="Soy ağacı" alt="Anne, baba, büyükanne-büyükbaba ve yavrular" />
      <div className="soy-ust">
        <div className="field"><label htmlFor="soy-sec">Hayvan</label>
          <select id="soy-sec" className="inp" value={secili.id} onChange={(e) => merkezAl(e.target.value)}>
            {secenekler.map((h) => <option key={h.id} value={h.id}>{etiket(h)}{h.yasam !== 'Aktif' ? ` (${h.yasam.toLocaleLowerCase('tr-TR')})` : ''}</option>)}
          </select>
        </div>
        <div className="soy-zoom" role="group" aria-label="Yakınlaştırma">
          <button className="icon-btn" aria-label="Uzaklaştır" disabled={zi === 0} onClick={() => setZi(zi - 1)}><Minus aria-hidden /></button>
          <span className="num" aria-live="polite">%{Math.round(z * 100)}</span>
          <button className="icon-btn" aria-label="Yakınlaştır" disabled={zi === ZOOM.length - 1} onClick={() => setZi(zi + 1)}><Plus aria-hidden /></button>
          <button className="icon-btn" aria-label="Sığdır" onClick={() => setZi(2)}><Maximize2 aria-hidden /></button>
        </div>
      </div>

      <ul className="soy-lejant" aria-label="Çerçeve renkleri">
        {(Object.keys(SOY_DURUM) as SoyDurum[]).map((d) => { const I = SIMGE[d]; return <li key={d} className={'sd-' + d}><I aria-hidden />{SOY_DURUM[d]}</li>; })}
      </ul>

      {uyari && <Note ton="warn" icon={CircleAlert}>Soy bilgisinde tutarsızlık var: {uyari}</Note>}

      <div className="soy-kap" aria-label={`${etiket(secili)} soy ağacı`}>
        <div className="soy-agac" style={{ zoom: z }}>
          {buyuk.some(Boolean) && <>
            <div className="soy-satir s4">{buyuk.map((d, i) => <div key={i} className="soy-hucre">{d && <><span className="soy-rol">{ROL2[i]}</span><Kart d={d} kucuk merkezAl={merkezAl} /></>}</div>)}</div>
            <Baglanti ciftler={[[0, 1], [2, 3]].filter(([x, y]) => buyuk[x] || buyuk[y]).map(([x]) => x / 2)} n={2} />
          </>}
          <div className="soy-satir s2">{ebeveyn.map((d, i) => <div key={i} className="soy-hucre">{d && <><span className="soy-rol">{i ? 'Baba' : 'Anne'}</span><Kart d={d} merkezAl={merkezAl} /></>}</div>)}</div>
          <Baglanti ciftler={[0]} n={1} />
          <div className="soy-satir s1"><div className="soy-hucre"><Kart d={ben[0]!} merkez merkezAl={merkezAl} /></div></div>
          {asagi.length > 0 && <>
            <div className="soy-dikey" aria-hidden />
            <p className="soy-baslik">Yavruları ({asagi.length}){asagi.some((x) => x.yavrular.length) ? ' ve torunları' : ''}</p>
            <div className="soy-yavrular">
              {asagi.map((s) => <YavruKolonu key={s.a.id} s={s} merkezAl={merkezAl} />)}
            </div>
          </>}
        </div>
      </div>
      <p className="hint soy-ipucu">Karta dokunun: hayvanın sayfası açılır. <Crosshair aria-hidden className="ic-sm" /> düğmesi ya da uzun basma: o hayvanı ağacın ortasına alır.</p>

      <Card title={`Yavru listesi${liste.length ? ` (${liste.length})` : ''}`} icon={Network}>
        {liste.length ? <YavruListesi liste={liste} rolu={secili.cins === 'D' ? 'baba' : 'anne'} H={H} /> :
          <p className="muted">{etiket(secili)} için kayıtlı yavru yok.</p>}
      </Card>
    </>
  );
}

/** Ebeveyn çiftlerini çocuğa bağlayan çizgiler. `ciftler`: çiftin satırdaki sırası; `n`: satırdaki çift sayısı */
function Baglanti({ ciftler, n }: { ciftler: number[]; n: number }) {
  const w = 100 / n;
  return (
    <svg className="soy-cizgi" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden>
      {ciftler.map((c) => { const x1 = c * w + w / 4, x2 = c * w + (3 * w) / 4, xm = c * w + w / 2;
        return <path key={c} d={`M${x1} 0V12H${x2}V0M${xm} 12V24`} vectorEffect="non-scaling-stroke" />; })}
    </svg>
  );
}

function YavruKolonu({ s, merkezAl }: { s: SoyAgaci; merkezAl: (id: string) => void }) {
  return (
    <div className="soy-kolon">
      <Kart d={{ tur: 'hayvan', a: s.a }} merkezAl={merkezAl} />
      {s.yavrular.length > 0 && <div className="soy-torun">
        {s.yavrular.map((t) => <Kart key={t.a.id} d={{ tur: 'hayvan', a: t.a }} kucuk merkezAl={merkezAl} />)}
      </div>}
    </div>
  );
}

function Kart({ d, merkez, kucuk, merkezAl }: { d: SoyDugum; merkez?: boolean; kucuk?: boolean; merkezAl: (id: string) => void }) {
  const nav = useNavigate();
  const durum = soyDurum(d);
  const I = SIMGE[durum];
  const uzun = useRef<{ t?: number; oldu?: boolean }>({});
  const sinif = `soy-kart sd-${durum}${merkez ? ' merkez' : ''}${kucuk ? ' kucuk' : ''}${d.tur !== 'hayvan' ? ' dis' : ''}`;
  if (d.tur !== 'hayvan') {
    return (
      <div className={sinif}>
        <span className="soy-foto bos" aria-hidden><CircleHelp /></span>
        <b className="soy-ad">{d.tur === 'dis' ? d.ad : 'Bilinmiyor'}</b>
        <small className="soy-kupe">{d.tur === 'dis' ? (d.kaynak === 'tohumlama' ? 'Tohumlama kaydı' : 'İşletme dışı') : d.rol === 'anne' ? 'Anne kaydı yok' : 'Baba kaydı yok'}</small>
        <span className={`soy-durum sd-${durum}`} title={SOY_DURUM[durum]}><I aria-hidden /></span>
      </div>
    );
  }
  const a = d.a;
  const bas = () => { uzun.current.oldu = false; uzun.current.t = window.setTimeout(() => { uzun.current.oldu = true; merkezAl(a.id); }, 550); };
  const birak = () => window.clearTimeout(uzun.current.t);
  return (
    <div className={sinif}>
      <button className="soy-ac" aria-label={`${etiket(a)} – ${SOY_DURUM[durum]}. Hayvanın sayfasını aç`}
        onPointerDown={merkez ? undefined : bas} onPointerUp={birak} onPointerLeave={birak} onPointerCancel={birak}
        onContextMenu={(e) => { if (!merkez) e.preventDefault(); }}
        onClick={() => { if (uzun.current.oldu) { uzun.current.oldu = false; return; } nav('/hayvanlar/' + a.id); }}>
        <img className="soy-foto" src={a.foto} alt="" loading="lazy" draggable={false} />
        <b className="soy-ad">{a.isim || a.kupe}</b>
        <small className="soy-kupe num">{a.kupe}</small>
      </button>
      <span className={`soy-durum sd-${durum}`} title={SOY_DURUM[durum]}><I aria-hidden /><span className="sr-only">{SOY_DURUM[durum]}</span></span>
      {!merkez && <button className="soy-hedef" aria-label={`${etiket(a)} ağacın ortasına al`} onClick={() => merkezAl(a.id)}><Crosshair aria-hidden /></button>}
    </div>
  );
}

function YavruListesi({ liste, rolu, H }: { liste: Hayvan[]; rolu: 'anne' | 'baba'; H: Hayvan[] }) {
  const nav = useNavigate();
  return (
    <div className="soy-liste">
      {liste.map((y) => {
        const e = rolu === 'baba' ? babaBul(y, H) : anneBul(y, H);
        const eAd = e.tur === 'hayvan' ? etiket(e.a) : e.tur === 'dis' ? e.ad : 'Bilinmiyor';
        const durum = soyDurum({ tur: 'hayvan', a: y });
        return (
          <button key={y.id} className="soy-lsatir" onClick={() => nav('/hayvanlar/' + y.id)}>
            <img className={`soy-lfoto sd-${durum}`} src={y.foto} alt="" loading="lazy" />
            <span className="soy-lbilgi">
              <b>{etiket(y)}</b>
              <small>{fmtD(y.dob)} • {y.cins === 'D' ? 'Dişi' : 'Erkek'} • {y.yasam === 'Aktif' ? `${kategori(y)}, ${yasStr(y.dob)}` : y.yasam}</small>
              <small>{rolu === 'baba' ? 'Baba' : 'Anne'}: {eAd}</small>
            </span>
          </button>
        );
      })}
    </div>
  );
}
