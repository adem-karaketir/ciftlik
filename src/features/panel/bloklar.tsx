/**
 * Ana Panel'in ortak blokları (tasarım v2). Veri ve hesap Panel.tsx'te tek yerde yapılır; bloklar yalnız sunumdur
 * ve yalnız ortak tokenları kullanır.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronRight, ChevronUp, Cloud, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Moon, Sun, type LucideIcon } from 'lucide-react';
import { HavaKarti, useHava } from '../../components/HavaKarti';
import { havaAd } from '../../lib/hava';
import { nf } from '../../lib/format';

export interface PanelOzet {
  selam: string; tarih: string;
  dunSut: number | null; sutDegisim: number | null; yediGun: { etiket: string; litre: number | null }[];
  tankLitre: number; tankKapasite: number;
  kooperatif: { bakiye: number } | null;
}

export function Selam({ o }: { o: PanelOzet }) {
  return <header className="pb-selam"><h1>{o.selam}</h1><p>{o.tarih}</p></header>;
}

/** Dünkü süt: büyük rakam, değişim satırı ve 7 günlük küçük sütun grafiği */
export function SutOzeti({ o }: { o: PanelOzet }) {
  const nav = useNavigate();
  const enCok = Math.max(1, ...o.yediGun.map((g) => g.litre ?? 0));
  const d = o.sutDegisim;
  const ozet = o.dunSut == null ? 'Dünkü süt girilmedi' : `Dünkü süt ${nf(o.dunSut)} litre${d != null ? `, önceki güne göre yüzde ${nf(Math.abs(d), 0)} ${d >= 0 ? 'fazla' : 'az'}` : ''}`;
  return (
    <button type="button" className="pb-kutu pb-sut" onClick={() => nav('/sut')} aria-label={ozet + '. Süt sayfasını aç'}>
      <span className="pb-etiket">Dünkü süt <ChevronRight aria-hidden /></span>
      {o.dunSut == null ? <b className="pb-rakam pb-bos">Girilmedi</b> : <b className="pb-rakam num">{nf(o.dunSut)} <small>L</small></b>}
      {d != null && <span className={'pb-degisim ' + (d >= 0 ? 'artti' : 'azaldi')}>{d >= 0 ? '↑' : '↓'} %{nf(Math.abs(d), 0)} önceki güne göre</span>}
      <span className="pb-cubuklar" aria-hidden>
        {o.yediGun.map((g, i) => <span key={i} className={i === o.yediGun.length - 1 ? 'son' : ''}><i style={{ height: `${g.litre ? Math.max(6, (g.litre / enCok) * 100) : 0}%` }} /><em>{g.etiket}</em></span>)}
      </span>
    </button>
  );
}

/** Tank doluluğu ve kooperatif bakiyesi yan yana */
export function TankVeKooperatif({ o }: { o: PanelOzet }) {
  const nav = useNavigate();
  const yuzde = o.tankKapasite > 0 ? Math.min(100, (Math.max(0, o.tankLitre) / o.tankKapasite) * 100) : null;
  const b = o.kooperatif?.bakiye ?? 0;
  return (
    <div className="pb-ikili">
      <button type="button" className="pb-kutu" onClick={() => nav('/sut')}>
        <span className="pb-etiket">Tank</span>
        <b className="pb-orta num">{nf(Math.max(0, o.tankLitre))} L</b>
        {yuzde != null && <><span className="pb-dolu" aria-hidden><i style={{ width: `${yuzde}%` }} /></span><small className="pb-alt num">%{nf(yuzde)} dolu</small></>}
      </button>
      {o.kooperatif && <button type="button" className="pb-kutu" onClick={() => nav('/finans')} aria-label={`Kooperatif: ${Math.abs(b) < 0.005 ? 'hesap denk' : b > 0 ? 'alacaklısınız' : 'borçlusunuz'} ₺${nf(Math.abs(b), 2)}`}>
        <span className="pb-etiket">Kooperatif</span>
        <b className="pb-orta num">₺{nf(Math.abs(b))}</b>
        <small className={'pb-alt' + (b < -0.005 ? ' borc' : '')}>{Math.abs(b) < 0.005 ? 'hesap denk' : b > 0 ? 'alacaklısınız' : 'borçlusunuz'}</small>
      </button>}
    </div>
  );
}

const SIMGE: Record<ReturnType<typeof havaAd>['tur'], LucideIcon> = { gunes: Sun, parcali: CloudSun, bulut: Cloud, sis: CloudFog, yagmur: CloudRain, kar: CloudSnow, firtina: CloudLightning };

/** Hava: tek satır (Sakin). Dokununca tam hava kartı (7 günlük tahmin, öneriler) altında açılır. */
export function HavaSatiri() {
  const { h } = useHava();
  const [acik, setAcik] = useState(false);
  if (!h) return null;
  const a = havaAd(h.kod);
  const I = a.tur === 'gunes' && !h.gunduz ? Moon : SIMGE[a.tur];
  const bugun = h.gunler[0];
  return (
    <>
      <button type="button" className="pb-hava" onClick={() => setAcik(!acik)} aria-expanded={acik}>
        <I aria-hidden /><b className="num">{nf(h.sicaklik)}°</b><span>{a.ad}{bugun ? ` · en düşük ${nf(bugun.min)}°` : ''}</span>{acik ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />}
      </button>
      {acik && <HavaKarti />}
    </>
  );
}
