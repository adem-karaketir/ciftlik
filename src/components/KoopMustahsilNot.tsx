/** Ödeme listesinde uyarı (Sürüm 5.22): oranı girilmiş, bitmiş ayın müstahsil kesintileri carilere işlenmediyse ödeme brütten yapılmasın */
import { useEffect, useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { cariAciklamaToplami, mustahsilAyarGetir } from '../data/koopMustahsil';
import { ayOrani, bagkurKesilmeyen, mustahsilAciklama, mustahsilDokumu } from '../domain/mustahsil';
import { primAciklama } from '../domain/kalite';
import type { FinansVeri } from '../domain/koopPara';
import { ayAnahtar } from '../domain/kooperatif';
import { ayAd, today } from '../lib/format';
import { useKoop } from '../pages/koopBaglam';
import { Note } from './ui';

export function KoopMustahsilNot({ koopId, f, fiyat, ay }: { koopId: string; f: FinansVeri; fiyat?: number; ay: string }) {
  const { demo, uyeler } = useKoop();
  const [say, setSay] = useState(0);
  const ad = ayAd(new Date(ay + '-01T00:00:00'));
  useEffect(() => {
    let iptal = false; setSay(0);
    if (!fiyat || ay >= ayAnahtar(today())) return;
    // Yalnız hatırlatma: okunamazsa ödeme listesi yine çalışır
    void (async () => {
      const a = await mustahsilAyarGetir(koopId, demo);
      const o = a === 'ek-yok' ? null : ayOrani(a.oranlar, ay);
      if (a === 'ek-yok' || !o) return;
      const [p, c] = await Promise.all([cariAciklamaToplami(koopId, demo, 'duzeltme', primAciklama(ad)), cariAciklamaToplami(koopId, demo, 'kesinti', mustahsilAciklama(ad))]);
      if (!iptal) setSay(mustahsilDokumu(uyeler, f, fiyat, ay, o, bagkurKesilmeyen(a.bagkur, ay), p, c).islenecek.length);
    })().catch(() => undefined);
    return () => { iptal = true; };
  }, [koopId, demo, f, fiyat, ay, ad, uyeler]);
  if (!say) return null;
  return <div className="koop-yazdirma"><Note ton="warn" icon={CircleAlert}><b>{ad} müstahsil kesintisi {say} üyede henüz carilere işlenmedi.</b> Ödenecek tutarlar kesintisiz görünüyor. <NavLink to={`/kooperatif/finans/mustahsil?ay=${ay}`}>Müstahsil dökümünü açın.</NavLink></Note></div>;
}
