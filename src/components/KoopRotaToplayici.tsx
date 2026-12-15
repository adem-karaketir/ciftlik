/**
 * Sürüm 3.99: süt toplayıcının günlük rota ekranı.
 * Özet'te "Bugünkü rotalarım" kartı: kendi rotaları, bugünkü ilerleme, "Toplamaya başla" / "Devam et" / "Bitir".
 * Süt alımı'nda rota kipi için yardımcılar (rota çubuğu: ilerleme + başla/bitir).
 * Rota güne bağlı olmak zorunda değildir: toplayıcı çıktığında başlar, sırayla devam eder; plan dışı günde de başlatılabilir.
 */
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Flag, Play, Route as RotaIkon, Truck } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { isoD, today } from '../lib/format';
import { benimRotalarim, bugunSefer, rotaDurumu, rotaPlanMetni, type Rota, type RotaSefer, type RotaVeri } from '../domain/rota';
import { rotaBugunu, VARDIYA_AD } from '../data/koopSagim';
import { seferYaz, type UyeYeri } from '../data/koopRota';
import { rotaYolTarifi, yolTarifi } from '../domain/haritaLink';
import { HaritaDugme } from './HaritaDugme';
import { Card } from './ui';
import { Ilerleme, RotaRozeti } from '../pages/KoopRotalar';
import { useKoop } from '../pages/koopBaglam';

/** Sıradaki durağa ve kalan duraklara yol tarifi düğmeleri */
export function RotaYolDugmeleri({ siradaki, kalan, yerler }: { siradaki?: string; kalan: string[]; yerler: Map<string, UyeYeri> }) {
  const tek = siradaki ? yolTarifi(yerler.get(siradaki)) : undefined;
  const hep = kalan.length > 1 ? rotaYolTarifi(kalan.map((id) => yerler.get(id))) : undefined;
  if (!tek && !(hep && hep.durak > 1)) return null;
  return (
    <span className="rota-yol-dug">
      <HaritaDugme url={tek} etiket="Yol tarifi" aciklama="Sıradaki durağa Google Haritalar'da yol tarifi" />
      {hep && hep.durak > 1 && <HaritaDugme url={hep.url} etiket={hep.kalan ? `İlk ${hep.durak} durak haritada` : 'Kalan duraklar haritada'} aciklama="Kalan durakları sırasıyla Google Haritalar'da aç" />}
    </span>
  );
}

/** Başla / Devam et / Bitir düğmeleri (yalnız bugün için) */
export function SeferDugmeleri({ r, sefer, ilerleme, devam }: { r: Rota; sefer?: RotaSefer; ilerleme: { ugranan: number; toplam: number }; devam?: () => void }) {
  const { koop, demo, onizleme } = useKoop();
  const { toast } = useApp();
  const [bekle, setBekle] = useState(false);
  const yaz = async (basla: boolean) => {
    setBekle(true);
    const h = await seferYaz(koop.id, r.id, basla, demo, onizleme?.id ?? koop.calisanId);
    setBekle(false);
    if (h) return toast(h);
    toast(basla ? `${r.ad}: toplama başladı` : `${r.ad}: toplama bitti`);
    if (basla) devam?.();
  };
  const yolda = !!sefer && !sefer.bitis;
  const tamam = ilerleme.toplam > 0 && ilerleme.ugranan === ilerleme.toplam;
  return (
    <span className="rota-sefer-dug">
      {!yolda && <button className={'btn sm' + (tamam || sefer?.bitis ? '' : ' primary')} disabled={bekle || !r.duraklar.length} onClick={() => void yaz(true)}>
        <Play aria-hidden />{ilerleme.ugranan && ilerleme.ugranan < ilerleme.toplam ? 'Toplamaya devam' : sefer?.bitis ? 'Yeniden başla' : 'Toplamaya başla'}</button>}
      {yolda && devam && <button className="btn sm primary" onClick={devam}><Truck aria-hidden />Devam et</button>}
      {yolda && <button className="btn sm" disabled={bekle} onClick={() => void yaz(false)}><Flag aria-hidden />Bitir</button>}
    </span>
  );
}

/** Sıradaki duraktan sona kadar duraklar (rota sırasıyla) */
export function kalanDuraklar(duraklar: string[], siradaki?: string) {
  const i = siradaki ? duraklar.indexOf(siradaki) : -1;
  return i < 0 ? [] : duraklar.slice(i);
}

/** Özet: "Bugünkü rotalarım" */
export function BugunkuRotalarim({ veri, yerler }: { veri: RotaVeri | null | undefined; yerler?: Map<string, UyeYeri> }) {
  const { koop, onizleme, uyeler, sut, sagim, toplama, toplamaEki, sutYok } = useKoop();
  const nav = useNavigate();
  const t = isoD(today());
  const benim = onizleme?.id ?? koop.calisanId;
  const L = benimRotalarim(veri, benim, t);
  const ikiSagim = toplamaEki && toplama === 'sabah_aksam';
  const U = useMemo(() => new Map(uyeler.map((u) => [u.id, u])), [uyeler]);
  if (!L.length) return null;
  return (
    <Card title="Bugünkü rotalarım" icon={RotaIkon} className="rota-benim">
      <ul className="rota-benim-liste">{L.map((r) => {
        const { il, sefer, v } = rotaBugunu(r, { toplama, toplamaEki, sagim, sut, sutYok }, t, bugunSefer(veri, r.id, t));
        const sira = il.siradaki ? U.get(il.siradaki) : undefined;
        const durum = rotaDurumu(r, sefer, il, t);
        const git = () => nav('/kooperatif/sut?rota=' + r.id + (v ? '&vardiya=' + v : ''));
        return (
          <li key={r.id}>
            <div className="rota-kart-ust">
              <span className="rota-kart-ad"><b>{r.ad}</b><small className="muted">{rotaPlanMetni(r, ikiSagim)} • {r.duraklar.length} durak{v ? ` • şimdi ${VARDIYA_AD[v].toLocaleLowerCase('tr-TR')}` : ''}</small></span>
              <RotaRozeti r={r} sefer={sefer} ilerleme={il} t={t} />
            </div>
            <Ilerleme {...il} />
            {sira && durum !== 'bitti' && <small className="muted">{il.ugranan ? 'Sıradaki' : 'İlk durak'}: <b>{sira.ad}</b>{sira.koy ? ` (${sira.koy})` : ''}</small>}
            {sira && durum !== 'bitti' && yerler && <RotaYolDugmeleri siradaki={sira.id} kalan={kalanDuraklar(r.duraklar, il.siradaki)} yerler={yerler} />}
            <span className="rota-benim-dug">
              <SeferDugmeleri r={r} sefer={sefer} ilerleme={il} devam={git} />
              {!(sefer && !sefer.bitis) && <button className="btn sm" onClick={git}>Listeyi aç</button>}
            </span>
          </li>
        );
      })}</ul>
      {/* Sürüm 4.02 (simülasyon): açıklama yalnız henüz hiç toplama başlatılmamışken gösterilir */}
      {!veri?.seferler.some((x) => x.calisanId === benim) && <small className="muted">"Toplamaya başla" deyince Süt alımı rotanın sırasıyla açılır; her üyenin sütünü girdikçe sıradaki durak gösterilir. Rotanın günü olmasa da başlatabilirsiniz.</small>}
    </Card>
  );
}
