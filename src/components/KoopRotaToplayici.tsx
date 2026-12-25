/**
 * Sürüm 3.99: süt toplayıcının günlük rota ekranı.
 * Özet'te "Bugünkü rotalarım" kartı: kendi rotaları, bugünkü ilerleme, "Toplamaya başla" / "Devam et" / "Bitir".
 * Süt alımı'nda rota kipi için yardımcılar (rota çubuğu: ilerleme + başla/bitir).
 * Rota güne bağlı olmak zorunda değildir: toplayıcı çıktığında başlar, sırayla devam eder; plan dışı günde de başlatılabilir.
 */
import { lazy, Suspense, useMemo, useState } from 'react';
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
import { baglantiDurumu } from '../lib/baglanti';
import { sureMetni, useYol } from '../data/yolKm';
import { useToplayiciRengi } from '../data/koopRota';
import { planliKm } from '../domain/rota';
import { nf } from '../lib/format';
import type { RotaHaritaDurak } from './RotaHaritasi';

const RotaHaritasi = lazy(() => import('./RotaHaritasi'));

/** Sürüm 4.41: toplayıcının rota kartında küçük harita – duraklar sırasıyla, gidilen yol yeşil, karayolu km ve süre */
export function RotaMiniHarita({ r, yerler, harita, siradaki, ugranan }: { r: Rota; yerler: Map<string, UyeYeri>; harita: Map<string, number>; siradaki?: string; ugranan: number }) {
  const { uyeler, calisanlar, onizleme, koop } = useKoop();
  const renk = useToplayiciRengi(calisanlar)(r.calisanId ?? onizleme?.id ?? koop.calisanId);
  const U = useMemo(() => new Map(uyeler.map((u) => [u.id, u])), [uyeler]);
  const noktalar = r.duraklar.map((u) => yerler.get(u));
  const yol = useYol(noktalar);
  const duz = planliKm(noktalar);
  const D: RotaHaritaDurak[] = r.duraklar.flatMap((id, i) => {
    const y = yerler.get(id);
    return y ? [{ id, sira: i + 1, ad: U.get(id)?.ad ?? 'Üye', lat: y.lat, lng: y.lng, alindi: (harita.get(id) ?? 0) > 0, siradaki: id === siradaki && ugranan > 0, kg: harita.get(id) }] : [];
  });
  if (!D.length) return null;
  return (
    <div className="rota-mini-harita">
      <Suspense fallback={<div className="konum-harita yukleniyor" aria-busy="true" />}><RotaHaritasi duraklar={D} renk={renk} yolCizgi={yol?.cizgi} /></Suspense>
      {duz.noktali > 1 && <small className="muted rota-mini-km">{yol ? <>Rota yolu: <b className="num">~{nf(yol.km, 1)} km</b> • araçla ~{sureMetni(yol.dk)}</> : <>Rota: <b className="num">~{nf(duz.km, 1)} km</b> {yol === undefined ? '(yol hesaplanıyor…)' : '(düz mesafe)'}</>}</small>}
      {D.length > 1 && <p className="rota-lejant muted"><span><i className="yesil" aria-hidden />Sütü alındı</span><span><i style={{ background: renk }} aria-hidden />Kalan yol</span><span><i className="sari" aria-hidden />Sıradaki</span></p>}
    </div>
  );
}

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
  const { koop, demo, onizleme, kuyruk } = useKoop();
  const { toast } = useApp();
  const [bekle, setBekle] = useState(false);
  const yaz = async (basla: boolean) => {
    setBekle(true);
    const h = await seferYaz(koop.id, r.id, basla, demo, onizleme?.id ?? koop.calisanId);
    setBekle(false);
    // İnternetsiz de listeye geçilir: başlangıç saati yazılamaz ama süt girilebilir (Sürüm 5.21)
    if (h && basla && kuyruk && !baglantiDurumu().cevrimici) { toast('İnternet yok: başlangıç saati yazılamadı. Sütleri girebilirsiniz.'); return devam?.(); }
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
  const { koop, onizleme, uyeler, toplama, toplamaEki, kuyruk, ...ham } = useKoop();
  // Telefonda bekleyen sütler de alınmış sayılır (Sürüm 5.21)
  const { sut, sagim, sutYok } = kuyruk ? kuyruk.kat(ham) : ham;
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
        const { il, sefer, v, harita } = rotaBugunu(r, { toplama, toplamaEki, sagim, sut, sutYok }, t, bugunSefer(veri, r.id, t));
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
            {yerler && <RotaMiniHarita r={r} yerler={yerler} harita={harita} siradaki={il.siradaki} ugranan={il.ugranan} />}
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
