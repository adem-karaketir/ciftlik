/**
 * Kooperatif paneli: üyelerin süt tankı doluluğu (Sürüm 3.94). Yalnız çiftlik sahibi "Tank doluluğumu kooperatif görsün"
 * dediyse görünür; kooperatif yalnız tahmini litreyi, kapasiteyi ve son kayıt zamanını görür. Toplayıcı yalnız
 * kendisine atanan üyelerin tankını görür (rota planı için).
 */
import { useState } from 'react';
import { CircleAlert, Gauge } from 'lucide-react';
import { neZaman, nf } from '../lib/format';
import { Card } from './ui';
import { cubukYuzde, tankEski, tankSeviye, tankYuzde, type UyeTank } from '../domain/koopPara';
import type { KoopUye } from '../domain/kooperatif';

const SEVIYE_AD = { dolu: 'Dolmak üzere', yuksek: 'Yüksek', orta: 'Orta', az: 'Az' } as const;

/** Süt alımı ve üye satırında küçük gösterge: dolu çubuk + yüzde */
export function TankRozeti({ t }: { t: UyeTank }) {
  const y = tankYuzde(t), s = tankSeviye(y), eski = tankEski(t);
  return (
    <span className={`tank-rozet tank-${s}${eski ? ' eski' : ''}`} title={`Tank: ${nf(t.litre)} / ${nf(t.kapasite)} L${t.sonKayit ? ' • son kayıt ' + neZaman(t.sonKayit) : ''}${eski ? ' • güncel olmayabilir' : ''}`}>
      <span className="tank-cubuk" aria-hidden><i style={{ width: cubukYuzde(y) + '%' }} /></span>
      <span className="num">%{nf(y)}</span>
      <span className="sr-only">tank doluluğu</span>
    </span>
  );
}

/** Özet sayfasındaki kart: tankı en dolu üyeler üstte */
export function TankKarti({ uyeler, tanklar, yonetici, bagliVar }: { uyeler: KoopUye[]; tanklar: Map<string, UyeTank>; yonetici: boolean; bagliVar: boolean }) {
  const [hepsi, setHepsi] = useState(false);
  const L = uyeler.filter((u) => u.aktif && tanklar.has(u.id)).map((u) => ({ u, t: tanklar.get(u.id)!, y: tankYuzde(tanklar.get(u.id)!) })).sort((a, b) => b.y - a.y);
  if (!L.length && !bagliVar) return null;
  const G = hepsi ? L : L.slice(0, 6);
  const dolu = L.filter((x) => x.y >= 90).length;
  return (
    <Card title="Üyelerin tank doluluğu" icon={Gauge} className="koop-tank-kart" right={dolu > 0 ? <span className="badge b-warn">{dolu} tank dolmak üzere</span> : undefined}>
      {/* Sürüm 4.02 (simülasyon): boşken tek satır; açıklama "Nasıl açılır?" altında */}
      {!L.length ? <details className="tank-bos"><summary className="muted">{yonetici ? 'Henüz tank doluluğunu paylaşan üye yok.' : 'Size atanan üyelerden tank doluluğunu paylaşan yok.'} <span className="linkbtn">Nasıl açılır?</span></summary>
        <p className="muted">Agrovia'ya bağlı üye kendi uygulamasında <b>Ayarlar → Kooperatifim</b>'de "Tank doluluğumu kooperatif görsün" anahtarını açınca tankının doluluğu burada görünür. Üyenin izni olmadan görünmez.</p></details> : <>
        <ul className="tank-liste">{G.map(({ u, t, y }) => { const s = tankSeviye(y), eski = tankEski(t); return (
          <li key={u.id} className={`tank-${s}${eski ? ' eski' : ''}`}>
            <span className="ad"><b>{u.ad}</b><small>Üye {u.no}{u.koy ? ' • ' + u.koy : ''}</small></span>
            <span className="tank-cubuk buyuk" role="meter" aria-label={`${u.ad} tank doluluğu`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(cubukYuzde(y))}><i style={{ width: cubukYuzde(y) + '%' }} /></span>
            <span className="deger num"><b>%{nf(y)}</b><small>{nf(t.litre)} / {nf(t.kapasite)} L</small></span>
            <small className="zaman">{eski ? <><CircleAlert aria-hidden />{t.sonKayit ? `Son kayıt ${neZaman(t.sonKayit)}; güncel olmayabilir` : 'Kayıt yok'}</> : <>{y > 100.5 ? 'Kapasiteyi aşıyor (hesap)' : SEVIYE_AD[s]} • {t.sonKayit ? neZaman(t.sonKayit) : ''}</>}</small>
          </li>); })}</ul>
        {L.length > 6 && <button className="btn sm ghost" onClick={() => setHepsi(!hepsi)}>{hepsi ? 'Daha az göster' : `Tümünü göster (${L.length})`}</button>}
        <small className="muted">Tahmin, üyenin kendi uygulamasındaki sağım ve teslimat kayıtlarından hesaplanır; kayıt girildikçe kendiliğinden güncellenir.</small>
      </>}
    </Card>
  );
}
