import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CircleAlert, CircleCheck, Cloud, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Droplets, Gauge, MapPin, Moon, Sun, SunMedium, Thermometer, Umbrella, Wind, type LucideIcon } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { havaAd, havaFoto, havaGetir, havaOnerileri, ruzgarYonu, uvDuzey, yagisUyarisi, type Hava } from '../lib/hava';
import { cap, nf } from '../lib/format';
import { Card, Note } from './ui';
import { Foto } from './Foto';
import { konumMetni } from '../pages/Kurulum';

const SIMGE: Record<ReturnType<typeof havaAd>['tur'], LucideIcon> = { gunes: Sun, parcali: CloudSun, bulut: Cloud, sis: CloudFog, yagmur: CloudRain, kar: CloudSnow, firtina: CloudLightning };
const simge = (kod: number, gunduz = true) => { const t = havaAd(kod).tur; return t === 'gunes' && !gunduz ? Moon : SIMGE[t]; };

/** İşletme konumunun hava durumu (30 dk önbellekli; birden çok bileşen aynı isteği paylaşır) */
export function useHava() {
  const { veri } = useVeri();
  const k = veri.isletme.konum;
  const [h, setH] = useState<Hava | null>(null);
  const [hata, setHata] = useState(false);
  // Sürüm 4.40: alınamazsa bağlantı gelince ve 2 dakikada bir kendiliğinden yeniden denenir
  const [deneme, setDeneme] = useState(0);
  useEffect(() => {
    if (!hata) return;
    const tekrar = () => setDeneme((n) => n + 1);
    const t = window.setTimeout(tekrar, 120_000);
    window.addEventListener('online', tekrar);
    return () => { window.clearTimeout(t); window.removeEventListener('online', tekrar); };
  }, [hata]);
  useEffect(() => {
    if (k?.enlem == null || k.boylam == null) return;
    let iptal = false;
    havaGetir(k.enlem, k.boylam).then((x) => { if (!iptal) { setH(x); setHata(false); } }).catch(() => { if (!iptal) setHata(true); });
    return () => { iptal = true; };
  }, [k?.enlem, k?.boylam, deneme]);
  return { h, hata };
}

/** Ana paneldeki hava durumu: çiftliğin havasına göre değişen gerçek manzara fotoğrafı, ölçümler, 7 günlük tahmin, yağış uyarısı ve hayvancılık önerileri */
export function HavaKarti() {
  const { veri } = useVeri();
  const nav = useNavigate();
  const k = veri.isletme.konum;
  const { h, hata } = useHava();

  if (k?.enlem == null) {
    if (veri.isletme.rol !== 'sahip') return null;
    return <Note icon={MapPin}>Çiftliğinizin hava durumunu görmek için konumunu girin. <button className="linkbtn" onClick={() => nav('/ayarlar?isletme=1')}>Konum gir</button></Note>;
  }
  if (hata) return <Card title="Hava durumu" icon={Cloud}><span className="muted">{navigator.onLine === false ? 'İnternet bağlantısı yok; bağlanınca hava durumu gelir.' : 'Hava durumu servisine şu an ulaşılamadı. Biraz sonra kendiliğinden yeniden denenir.'}</span></Card>;
  if (!h) return <section className="hava-p yukleniyor" aria-busy="true" aria-label="Hava durumu yükleniyor"><Foto ad="hava-parcali" className="hava-p-foto" /><div className="hava-p-ic" style={{ minHeight: 220 }} /></section>;

  const S = simge(h.kod, h.gunduz);
  const oneriler = havaOnerileri(h);
  const uv = uvDuzey(h.uv);
  const uyari = yagisUyarisi(h);
  const olcum: [LucideIcon, string, string, string?][] = [
    [Thermometer, 'Hissedilen', `${Math.round(h.hissedilen)}°C`],
    [Droplets, 'Nem', `%${nf(h.nem)}`],
    [Wind, 'Rüzgâr', `${nf(h.ruzgar)} km/sa`, ruzgarYonu(h.ruzgarYon)],
    [Gauge, 'Basınç', `${nf(h.basinc)} hPa`],
    [SunMedium, 'UV indeksi', nf(h.uv, 1), uv.ad],
  ];

  return (
    <section className="hava-p" aria-label="Hava durumu">
      <Foto ad={havaFoto(h.kod, h.gunduz)} className="hava-p-foto" />
      <div className="hava-p-ic">
        <div className="hava-p-ust">
          <div>
            <div className="hava-p-yer"><MapPin aria-hidden />{k.ilce || k.il}</div>
            <div className="hava-p-derece num">{Math.round(h.sicaklik)}°</div>
            <div className="hava-p-durum"><S aria-hidden />{havaAd(h.kod).ad}</div>
          </div>
          <dl className="hava-p-olcum num">
            {olcum.map(([I, ad, v, ek]) => (
              <div key={ad}><dt><I aria-hidden />{ad}</dt><dd>{v}{ek && <small> {ek}</small>}</dd></div>
            ))}
          </dl>
        </div>
        {uyari && <div className="hava-p-uyari" role="status"><Umbrella aria-hidden /><span><b>Yağış uyarısı:</b> {uyari}</span></div>}
        <div className="hava-p-gunler" role="list" aria-label="7 günlük tahmin">
          {h.gunler.map((g, i) => {
            const G = simge(g.kod);
            return (
              <div key={i} className="hava-p-gun" role="listitem" aria-label={`${g.d.toLocaleDateString('tr-TR', { weekday: 'long' })}: ${havaAd(g.kod).ad}, en yüksek ${Math.round(g.max)}, en düşük ${Math.round(g.min)} derece, yağış olasılığı yüzde ${Math.round(g.yagisOlasilik)}`}>
                <b>{i === 0 ? 'Bugün' : cap(g.d.toLocaleDateString('tr-TR', { weekday: 'short' }))}</b>
                <G aria-hidden />
                <span className="num"><b>{Math.round(g.max)}°</b> <span className="min">{Math.round(g.min)}°</span></span>
                <small className={`num${g.yagisOlasilik >= 50 ? ' yuksek' : ''}`}><Droplets aria-hidden />%{Math.round(g.yagisOlasilik)}</small>
              </div>
            );
          })}
        </div>
      </div>
      <div className="hava-p-alt">
        <h3>Hayvanlarınız için</h3>
        <ul className="hava-oneri">
          {oneriler.map((o, i) => <li key={i} className={o.ton}>{o.ton === 'ok' ? <CircleCheck aria-hidden /> : <CircleAlert aria-hidden />}<span>{o.metin}</span></li>)}
        </ul>
        <small className="muted hava-kaynak">{konumMetni(k)}</small>
      </div>
    </section>
  );
}
