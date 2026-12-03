import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CircleAlert, CircleCheck, Cloud, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Droplets, Gauge, MapPin, Moon, Sun, Wind, type LucideIcon } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { havaAd, havaGetir, havaOnerileri, ruzgarYonu, type Hava } from '../lib/hava';
import { cap, nf } from '../lib/format';
import { Card, Note } from './ui';
import { konumMetni } from '../pages/Kurulum';

const SIMGE: Record<ReturnType<typeof havaAd>['tur'], LucideIcon> = { gunes: Sun, parcali: CloudSun, bulut: Cloud, sis: CloudFog, yagmur: CloudRain, kar: CloudSnow, firtina: CloudLightning };
const simge = (kod: number, gunduz = true) => { const t = havaAd(kod).tur; return t === 'gunes' && !gunduz ? Moon : SIMGE[t]; };

/** İşletme konumunun hava durumu (30 dk önbellekli; birden çok bileşen aynı isteği paylaşır) */
export function useHava() {
  const { veri } = useVeri();
  const k = veri.isletme.konum;
  const [h, setH] = useState<Hava | null>(null);
  const [hata, setHata] = useState(false);
  useEffect(() => {
    if (k?.enlem == null || k.boylam == null) return;
    let iptal = false;
    setHata(false);
    havaGetir(k.enlem, k.boylam).then((x) => { if (!iptal) setH(x); }).catch(() => { if (!iptal) setHata(true); });
    return () => { iptal = true; };
  }, [k?.enlem, k?.boylam]);
  return { h, hata };
}

/** Ana paneldeki hava durumu: şu an, 7 günlük tahmin ve hayvancılık önerileri */
export function HavaKarti() {
  const { veri } = useVeri();
  const nav = useNavigate();
  const k = veri.isletme.konum;
  const { h, hata } = useHava();

  if (k?.enlem == null) {
    if (veri.isletme.rol !== 'sahip') return null;
    return <Note icon={MapPin}>Çiftliğinizin hava durumunu görmek için konumunu girin. <button className="linkbtn" onClick={() => nav('/ayarlar?isletme=1')}>Konum gir</button></Note>;
  }
  if (hata) return <Card title="Hava durumu" icon={Cloud}><span className="muted">Hava durumu şu an alınamadı. İnternet bağlantınızı kontrol edin.</span></Card>;
  if (!h) return <Card title="Hava durumu" icon={Cloud}><div className="isk" style={{ height: 120 }} aria-busy="true" /></Card>;

  const S = simge(h.kod, h.gunduz);
  const oneriler = havaOnerileri(h);
  return (
    <Card title={`Hava durumu • ${k.ilce || k.il || ''}`} icon={CloudSun} className="hava-kart">
      <div className="hava-ust">
        <div className="hava-simdi">
          <S aria-hidden className="hava-buyuk-simge" />
          <div><div className="hava-derece num">{Math.round(h.sicaklik)}°C</div><div className="muted">{havaAd(h.kod).ad}</div></div>
        </div>
        <div className="hava-olcum num">
          <span><Wind aria-hidden />{nf(h.ruzgar)} km/s {ruzgarYonu(h.ruzgarYon)}</span>
          <span><Droplets aria-hidden />Nem %{nf(h.nem)}</span>
          <span><Gauge aria-hidden />{nf(h.basinc)} hPa</span>
        </div>
      </div>
      <div className="hava-gunler" role="list" aria-label="7 günlük tahmin">
        {h.gunler.map((g, i) => {
          const G = simge(g.kod);
          return (
            <div key={i} className="hava-gun" role="listitem" aria-label={`${g.d.toLocaleDateString('tr-TR', { weekday: 'long' })}: ${havaAd(g.kod).ad}, en yüksek ${Math.round(g.max)}, en düşük ${Math.round(g.min)} derece`}>
              <b>{i === 0 ? 'Bugün' : cap(g.d.toLocaleDateString('tr-TR', { weekday: 'short' }))}</b>
              <G aria-hidden />
              <span className="num"><b>{Math.round(g.max)}°</b> {Math.round(g.min)}°</span>
              {g.yagisOlasilik >= 30 && <small className="num">%{Math.round(g.yagisOlasilik)}</small>}
            </div>
          );
        })}
      </div>
      <ul className="hava-oneri">
        {oneriler.map((o, i) => <li key={i} className={o.ton}>{o.ton === 'ok' ? <CircleCheck aria-hidden /> : <CircleAlert aria-hidden />}<span>{o.metin}</span></li>)}
      </ul>
      <small className="muted">{konumMetni(k)} • Open-Meteo</small>
    </Card>
  );
}
