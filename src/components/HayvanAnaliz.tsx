/**
 * Hayvanlar > Analiz sekmesi (Sürüm 3.43). Grafikler widget gibi eklenir/çıkarılır ve sıralanır;
 * seçim kullanıcıya özeldir (tercih 'hayvanAnaliz'). Bazı grafikler gelişmiş ayar veya yetki ister.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowUp, CalendarHeart, ChartColumn, ChartPie, ChartScatter, Coins, Dna, HeartPulse, LayoutGrid, Milk, Plus, Settings2, TrendingUp, Users, X, type LucideIcon } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { tercihYaz, useTercihHam } from '../lib/tercih';
import { addDays, cap, fmtDs, nf, today } from '../lib/format';
import { Card, Note } from './ui';
import { BottomSheet } from './BottomSheet';
import { Anahtar } from './form';
import { XYChart } from './charts/XYChart';
import { Donut } from './charts/Donut';
import { useWidth } from './charts/useWidth';
import { karlilikHesapla } from '../domain/karlilik';
import { hayvanAdi } from '../domain/kupeOku';
import {
  WIDGETLAR, YAS_DILIM, dogumTakvimi, irkDagilimi, laktasyonNoktalari, ozetRakamlar, saglikOzeti, sutSiralamasi, suruBuyuklugu, suruYapisi,
  uremeDagilimi, widgetListesi, woodSekli, yasDagilimi, type UremeDilim, type WidgetId, type WidgetTanim,
} from '../domain/hayvanAnaliz';

const IKON: Record<WidgetId, LucideIcon> = { ozet: LayoutGrid, yapi: Users, ureme: CalendarHeart, dogum: CalendarHeart, laktasyon: ChartScatter, sutSira: Milk, yas: ChartColumn, suru: TrendingUp, saglik: HeartPulse, irk: Dna, kar: Coins };
const YAPI_RENK = ['--c-inek', '--c-duve', '--c-duve', '--c-tosun', '--c-dana', '--c-buzagi'];
const YAPI_FILTRE: Record<string, string> = { 'Sağmal İnek': 'Sağmal', 'Kuru İnek': 'İnek', Düve: 'Düve', Tosun: 'Tosun', Dana: 'Dana', Buzağı: 'Buzağı' };
const UREME_RENK: Record<UremeDilim, string> = { Gebe: '--ok', Tohumlandı: '--info', Dinlenmede: '--s-other', Boş: '--warn', Sorunlu: '--danger' };
const UREME_FILTRE: Partial<Record<UremeDilim, string>> = { Gebe: 'Gebe', Tohumlandı: 'Tohumlandı', Boş: 'Boş', Sorunlu: 'Sorunlu' };
const IRK_RENK = ['--c-inek', '--c-buzagi', '--c-tosun', '--warn', '--info', '--c-duve', '--s-other'];

/** Yatay çubuk listesi (dokunulabilir satırlar) */
function Cubuklar({ satirlar, etiket }: { satirlar: { ad: ReactNode; deger: number; yazi?: string; renk: string; onClick?: () => void; anahtar: string }[]; etiket: string }) {
  const mx = Math.max(1, ...satirlar.map((s) => Math.abs(s.deger)));
  return (
    <div className="ha-cubuklar" role="list" aria-label={etiket}>
      {satirlar.map((s) => {
        const ic = <><span className="ha-ad">{s.ad}</span><span className="ha-yol"><span style={{ width: `${(Math.abs(s.deger) / mx) * 100}%`, background: `var(${s.renk})` }} /></span><b className="num">{s.yazi ?? nf(s.deger)}</b></>;
        return s.onClick ? <button type="button" role="listitem" key={s.anahtar} className="ha-satir" onClick={s.onClick}>{ic}</button> : <div role="listitem" key={s.anahtar} className="ha-satir">{ic}</div>;
      })}
    </div>
  );
}

/** Laktasyon dağılım grafiği: x laktasyon günü, y günlük süt; kesik çizgi sürünün beklenen eğrisi */
function LaktasyonGrafigi({ noktalar, olcek }: ReturnType<typeof laktasyonNoktalari>) {
  const nav = useNavigate();
  const [ref, gen] = useWidth<HTMLDivElement>();
  const W = Math.max(280, gen), H = W < 500 ? 220 : 260, sol = 44, alt = 26, ust = 10, sag = 12;
  const xMax = Math.max(330, ...noktalar.map((n) => n.gun + 10));
  const adim = 5 * Math.max(1, Math.ceil(Math.max(...noktalar.map((n) => n.litre), olcek * woodSekli(50)) / 20)), yMax = adim * 4;
  const X = (d: number) => sol + (d / xMax) * (W - sol - sag), Y = (l: number) => H - alt - (l / yMax) * (H - alt - ust);
  let egri = '';
  for (let d = 5; d <= xMax; d += 5) egri += (egri ? 'L' : 'M') + X(d).toFixed(1) + ',' + Y(olcek * woodSekli(d)).toFixed(1);
  const yCiz = Array.from({ length: 5 }, (_, i) => (yMax / 4) * i);
  const xCiz = (W < 500 ? [0, 90, 180, 270, 360] : [0, 60, 120, 180, 240, 300, 360]).filter((d) => d <= xMax);
  const enYuksek = noktalar.reduce((m, n) => (n.litre > m.litre ? n : m), noktalar[0]);
  return (
    <div ref={ref}><svg className="ha-svg" viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label="Laktasyon eğrisi: her inek için doğumdan beri geçen gün ve günlük süt">
      {yCiz.map((v) => <g key={v}><line x1={sol} x2={W - sag} y1={Y(v)} y2={Y(v)} className="ha-izgara" /><text x={sol - 6} y={Y(v) + 4} textAnchor="end" className="ha-eks">{nf(v)} L</text></g>)}
      {xCiz.map((d) => <text key={d} x={X(d)} y={H - 6} textAnchor="middle" className="ha-eks">{d}</text>)}
      <path d={egri} fill="none" style={{ stroke: 'var(--c-duve)' }} strokeWidth={3} strokeDasharray="6 5" />
      {noktalar.map((n) => (
        <g key={n.a.id} className="ha-nokta" role="button" tabIndex={0} aria-label={`${hayvanAdi(n.a)}: ${n.gun}. gün, ${nf(n.litre, 1)} L${n.dusuk ? ', beklenenin altında' : ''}`}
          onClick={() => nav('/hayvanlar/' + n.a.id)} onKeyDown={(e) => { if (e.key === 'Enter') nav('/hayvanlar/' + n.a.id); }}>
          <circle cx={X(n.gun)} cy={Y(n.litre)} r={8} style={{ fill: `var(${n.dusuk ? '--warn' : '--info'})` }} />
          {(n.dusuk || n === enYuksek) && <text x={X(n.gun) + 11} y={Y(n.litre) + 4} className="ha-etk">{hayvanAdi(n.a)}</text>}
          <title>{`${hayvanAdi(n.a)}: ${n.gun}. gün, ${nf(n.litre, 1)} L`}</title>
        </g>
      ))}
    </svg></div>
  );
}

export function HayvanAnaliz({ filtrele }: { filtrele: (f: string) => void }) {
  const { veri } = useVeri();
  const T = today();
  const ham = useTercihHam('hayvanAnaliz');
  const secili = widgetListesi(ham);
  const kaydet = (L: WidgetId[]) => void tercihYaz('hayvanAnaliz', L.join(','));
  const [duzen, setDuzen] = useState(false);
  const hayvanSut = veri.isletme.ayar.sutTakip === 'hayvan';
  const finans = veri.isletme.rol !== 'personel';
  const yonetici = veri.isletme.rol !== 'personel';
  const uygun = (w: WidgetTanim) => (w.gerek === 'hayvanSut' ? hayvanSut : w.gerek === 'finans' ? finans : true);
  const H = veri.hayvanlar;

  const kar = useMemo(() => (secili.includes('kar') && finans ? karlilikHesapla(veri, addDays(T, -365), T) : null), [veri, secili.join(), finans]); // eslint-disable-line react-hooks/exhaustive-deps

  const icerik = (id: WidgetId): ReactNode => {
    switch (id) {
      case 'ozet': {
        const o = ozetRakamlar(H, veri.sut, T);
        const k = (v: ReactNode, l: string, alt?: string) => <div key={l}><b className="num">{v}</b><span>{l}</span>{alt && <small className="muted">{alt}</small>}</div>;
        return <div className="ha-kpi">
          {k(o.aktif, 'Aktif hayvan')}{k(`${o.sagmal} / ${o.kuru}`, 'Sağmal / kuru inek')}
          {k(o.gebelikOrani == null ? '—' : '%' + nf(o.gebelikOrani * 100), 'Gebelik oranı', 'inek ve düvelerde')}
          {k(o.tohumBasina == null ? '—' : nf(o.tohumBasina, 1), 'Gebelik başına tohumlama')}
          {k(o.aralik == null ? '—' : nf(o.aralik) + ' gün', 'Ort. buzağılama aralığı', o.aralik == null ? 'en az iki doğum kaydı gerekir' : undefined)}
          {k(o.sagmalBasiSut == null ? '—' : nf(o.sagmalBasiSut, 1) + ' L', 'Sağmal başı günlük süt', 'son 7 gün')}
        </div>;
      }
      case 'yapi':
        return <Cubuklar etiket="Sürü yapısı" satirlar={suruYapisi(H, T).map((x, i) => ({ anahtar: x.ad, ad: x.ad, deger: x.n, renk: YAPI_RENK[i], onClick: x.n ? () => filtrele(YAPI_FILTRE[x.ad]) : undefined }))} />;
      case 'ureme': {
        const u = uremeDagilimi(H, T), top = Object.values(u).reduce((s, n) => s + n, 0);
        if (!top) return <p className="muted">Üreme çağında inek veya düve yok.</p>;
        return <>
          <div className="ha-yigin" role="list" aria-label="Üreme durumu">
            {(Object.keys(u) as UremeDilim[]).filter((k) => u[k]).map((k) => (
              <button key={k} type="button" role="listitem" aria-label={`${k}: ${u[k]}`} style={{ flexGrow: u[k], background: `var(${UREME_RENK[k]})` }} onClick={() => UREME_FILTRE[k] && filtrele(UREME_FILTRE[k]!)}>{u[k]}</button>
            ))}
          </div>
          <div className="legend ha-lej">{(Object.keys(u) as UremeDilim[]).map((k) => <span key={k}><span className="sw" style={{ background: `var(${UREME_RENK[k]})` }} />{k} <b className="num">{u[k]}</b></span>)}</div>
        </>;
      }
      case 'dogum': {
        const D = dogumTakvimi(H, T);
        const lab = D.map((x) => cap(x.ay.toLocaleDateString('tr-TR', { month: 'short' })));
        return <>
          <XYChart tamSayi etiket="Doğum takvimi: önümüzdeki 6 ay beklenen doğum sayısı" xEtiketleri={lab} yBicim={(v) => nf(v)} sifirdan yukseklik={160}
            seriler={[{ ad: 'Doğum', renk: '--ok', veri: D.map((x) => x.hayvanlar.length), tip: 'sutun' }]}
            ipucu={(i) => <><b>{cap(D[i].ay.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }))}</b>{D[i].hayvanlar.length ? D[i].hayvanlar.map((h) => <span key={h.a.id}><br />{hayvanAdi(h.a)} – {fmtDs(h.dogum)}</span>) : <><br />Beklenen doğum yok</>}</>} />
          <ul className="ha-dliste">{D.filter((x) => x.hayvanlar.length).slice(0, 3).map((x) => (
            <li key={+x.ay}><b>{cap(x.ay.toLocaleDateString('tr-TR', { month: 'long' }))}:</b> {x.hayvanlar.map((h, i) => <span key={h.a.id}>{i ? ', ' : ''}<Link to={'/hayvanlar/' + h.a.id}>{hayvanAdi(h.a)}</Link> ({fmtDs(h.dogum)})</span>)}</li>
          ))}</ul>
        </>;
      }
      case 'laktasyon': {
        const L = laktasyonNoktalari(H, veri.inekSut, T);
        if (!L.noktalar.length) return <p className="muted">Son 7 günde hayvan bazlı süt kaydı olan sağmal inek yok.</p>;
        return <>
          <LaktasyonGrafigi {...L} />
          <div className="legend ha-lej"><span><span className="sw" style={{ background: 'var(--info)' }} />beklenen düzeyde</span><span><span className="sw" style={{ background: 'var(--warn)' }} />beklenenin altında (kontrol edin)</span><span><span className="sw" style={{ background: 'var(--c-duve)' }} />sürünün eğrisi</span></div>
          <small className="muted">Yatay: doğumdan beri geçen gün • Dikey: son 7 günün ortalama günlük sütü. Yalnız beklenenin altındakilerin ve en çok verenin adı yazılır; noktaya dokununca hayvan açılır.</small>
        </>;
      }
      case 'sutSira': {
        const S = sutSiralamasi(H, veri.inekSut, T);
        if (!S.length) return <p className="muted">Son 7 günde hayvan bazlı süt kaydı yok.</p>;
        const L = S.length <= 8 ? S : [...S.slice(0, 5), ...S.slice(-3)];
        const alt = new Set(S.length <= 8 ? [] : S.slice(-3).map((x) => x.a.id));
        return <>
          <Cubuklar etiket="Süt sıralaması" satirlar={L.map((x) => ({ anahtar: x.a.id, ad: <Link to={'/hayvanlar/' + x.a.id}>{hayvanAdi(x.a)}</Link>, deger: x.litre, yazi: nf(x.litre, 1) + ' L', renk: alt.has(x.a.id) ? '--warn' : '--info' }))} />
          <small className="muted">Son 7 günün ortalaması (L/gün){S.length > 8 ? ' • en çok veren 5 ve en az veren 3 inek' : ''}</small>
        </>;
      }
      case 'yas': {
        const Y = yasDagilimi(H, T);
        return <XYChart tamSayi etiket="Yaş dağılımı" xEtiketleri={YAS_DILIM.map((x) => x[0])} yBicim={(v) => nf(v)} sifirdan yukseklik={170}
          seriler={[{ ad: 'Hayvan', renk: '--c-inek', veri: Y, tip: 'sutun' }]} ipucu={(i) => <><b>{YAS_DILIM[i][0]}</b><br />{Y[i]} hayvan</>} />;
      }
      case 'suru': {
        const S = suruBuyuklugu(H, T);
        const lab = S.map((x) => cap(x.ay.toLocaleDateString('tr-TR', { month: 'short' })));
        return <>
          <XYChart tamSayi etiket="Sürü büyüklüğü: aktif hayvan sayısı" xEtiketleri={lab} yBicim={(v) => nf(v)} yukseklik={150}
            seriler={[{ ad: 'Toplam', renk: '--info', veri: S.map((x) => x.toplam), kalinlik: 3 }]} ipucu={(i) => <><b>{lab[i]}</b><br />Toplam: {S[i].toplam}<br />Giren: {S[i].giren} • Çıkan: {S[i].cikan}</>} />
          <XYChart tamSayi etiket="Sürüye giren ve çıkan hayvanlar" xEtiketleri={lab} yBicim={(v) => nf(v)} sifirdan yukseklik={120}
            seriler={[{ ad: 'Giren', renk: '--ok', veri: S.map((x) => x.giren), tip: 'sutun' }, { ad: 'Çıkan', renk: '--danger', veri: S.map((x) => x.cikan), tip: 'sutun' }]}
            ipucu={(i) => <><b>{lab[i]}</b><br />Giren (doğum, satın alma): {S[i].giren}<br />Çıkan (satış, kesim, ölüm): {S[i].cikan}</>} />
          <div className="legend ha-lej"><span><span className="sw" style={{ background: 'var(--info)' }} />aktif hayvan</span><span><span className="sw" style={{ background: 'var(--ok)' }} />giren</span><span><span className="sw" style={{ background: 'var(--danger)' }} />çıkan</span></div>
        </>;
      }
      case 'saglik': {
        const S = saglikOzeti(H, veri.asilar, T);
        const lab = S.aylar.map((x) => cap(x.ay.toLocaleDateString('tr-TR', { month: 'short' })));
        return <>
          <XYChart tamSayi etiket="Sağlık: aylık tedavi ve aşı sayısı" xEtiketleri={lab} yBicim={(v) => nf(v)} sifirdan yukseklik={170}
            seriler={[{ ad: 'Tedavi', renk: '--warn', veri: S.aylar.map((x) => x.tedavi), tip: 'sutun' }, { ad: 'Aşı', renk: '--info', veri: S.aylar.map((x) => x.asi), tip: 'sutun' }]}
            ipucu={(i) => <><b>{lab[i]}</b><br />Tedavi: {S.aylar[i].tedavi}<br />Aşı: {S.aylar[i].asi}</>} />
          <div className="legend ha-lej"><span><span className="sw" style={{ background: 'var(--warn)' }} />tedavi</span><span><span className="sw" style={{ background: 'var(--info)' }} />aşı</span></div>
          {S.sik.length > 0 && <small className="muted">En sık kullanılan ilaçlar: {S.sik.map(([a, n]) => `${a} (${n})`).join(', ')}</small>}
        </>;
      }
      case 'irk': {
        const I = irkDagilimi(H);
        const dil = I.map((x, i) => ({ ad: x.ad, deger: x.n, renk: IRK_RENK[i % IRK_RENK.length] }));
        return <div className="pie-wrap">
          <div className="pie-box"><Donut etiket="Irk dağılımı" dilimler={dil} onSec={() => undefined} /><div className="pie-center"><div><b className="num">{I.reduce((s, x) => s + x.n, 0)}</b><br /><span>hayvan</span></div></div></div>
          <div className="pie-list">{dil.map((x) => <div key={x.ad} className="ha-irk"><span className="sw" style={{ background: `var(${x.renk})` }} />{x.ad}<b className="num">{x.deger}</b></div>)}</div>
        </div>;
      }
      case 'kar': {
        if (!kar) return null;
        const L = H.filter((a) => kar.has(a.id)).map((a) => ({ a, net: kar.get(a.id)!.net })).filter((x) => x.net !== 0).sort((p, q) => q.net - p.net);
        if (!L.length) return <p className="muted">Son 12 ayda hayvana bağlanan gelir-gider yok.</p>;
        const goster = L.length <= 8 ? L : [...L.slice(0, 5), ...L.slice(-3)];
        return <>
          <Cubuklar etiket="Hayvan başı kâr" satirlar={goster.map((x) => ({ anahtar: x.a.id, ad: <Link to={'/hayvanlar/' + x.a.id}>{hayvanAdi(x.a)}</Link>, deger: x.net, yazi: (x.net < 0 ? '−₺' : '₺') + nf(Math.abs(x.net)), renk: x.net < 0 ? '--danger' : '--ok' }))} />
          <small className="muted">Son 12 ay, gelir − gider (süt, yem payı, tedavi, satış…). Ayrıntı: <Link to="/rapor?r=karlilik">Raporlar → Kârlılık</Link></small>
        </>;
      }
    }
  };

  const gorunen = secili.map((id) => WIDGETLAR.find((w) => w.id === id)!).filter(uygun);
  const gizlenen = secili.map((id) => WIDGETLAR.find((w) => w.id === id)!).filter((w) => !uygun(w));

  return (
    <div className="ha">
      <div className="ha-ust">
        <span className="muted">{gorunen.length} grafik • seçim size özeldir</span>
        <button className="btn sm" onClick={() => setDuzen(true)}><Settings2 aria-hidden />Grafik ekle / çıkar</button>
      </div>
      {gizlenen.some((w) => w.gerek === 'hayvanSut') && (
        <Note icon={Milk}>Laktasyon eğrisi ve süt sıralaması <b>hayvan bazlı süt takibi</b> ile çalışır. {yonetici ? <>Açmak için <Link to="/ayarlar?bolum=gelismis">Ayarlar → Gelişmiş ayarlar → Süt takibi</Link>.</> : 'İşletme sahibi veya yönetici Ayarlar\'dan açabilir.'}</Note>
      )}
      {gorunen.length ? (
        <div className="ha-izgara-l">
          {gorunen.map((w) => (
            <Card key={w.id} title={w.ad} icon={IKON[w.id]} className={'ha-kart' + (w.genis ? ' ha-genis' : '')}
              right={<button className="icon-btn kucuk" aria-label={`${w.ad} grafiğini kaldır`} onClick={() => kaydet(secili.filter((x) => x !== w.id))}><X aria-hidden /></button>}>
              {icerik(w.id)}
            </Card>
          ))}
        </div>
      ) : (
        <Card><div className="ha-bos"><ChartPie aria-hidden /><p>Henüz grafik eklenmedi.</p><button className="btn primary" onClick={() => setDuzen(true)}><Plus aria-hidden />Grafik ekle</button></div></Card>
      )}

      <BottomSheet open={duzen} title="Grafik ekle / çıkar" onClose={() => setDuzen(false)}>
        <div className="form">
          <p className="muted" style={{ margin: 0 }}>Açtığınız grafikler Analiz sekmesinde bu sırayla görünür. Seçim yalnız sizin içindir.</p>
          <div className="ha-secim">
            {[...secili.map((id) => WIDGETLAR.find((w) => w.id === id)!), ...WIDGETLAR.filter((w) => !secili.includes(w.id))].map((w) => {
              const acik = secili.includes(w.id), i = secili.indexOf(w.id);
              const neden = w.gerek === 'hayvanSut' && !hayvanSut ? 'Gelişmiş ayarlarda "Hayvan bazlı süt takibi" açılınca kullanılır.' : w.gerek === 'finans' && !finans ? 'Yalnız işletme sahibi ve yönetici görür.' : '';
              return (
                <div key={w.id} className={'ha-sec' + (neden ? ' kapali' : '')}>
                  <Anahtar etiket={w.ad} acik={acik} alt={neden || w.aciklama} onChange={(v) => kaydet(v ? [...secili, w.id] : secili.filter((x) => x !== w.id))} />
                  {acik && <div className="ha-sira">
                    <button className="icon-btn kucuk" aria-label={`${w.ad}: yukarı taşı`} disabled={i === 0} onClick={() => { const L = [...secili]; [L[i - 1], L[i]] = [L[i], L[i - 1]]; kaydet(L); }}><ArrowUp aria-hidden /></button>
                    <button className="icon-btn kucuk" aria-label={`${w.ad}: aşağı taşı`} disabled={i === secili.length - 1} onClick={() => { const L = [...secili]; [L[i + 1], L[i]] = [L[i], L[i + 1]]; kaydet(L); }}><ArrowDown aria-hidden /></button>
                  </div>}
                </div>
              );
            })}
          </div>
          <button className="btn block" onClick={() => kaydet(widgetListesi(undefined))}>Varsayılana döndür</button>
          <button className="btn block primary" onClick={() => setDuzen(false)}>Tamam</button>
        </div>
      </BottomSheet>
    </div>
  );
}
