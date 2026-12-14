import { RefreshCw } from 'lucide-react';
import { useBaglanti, type BaglantiDurumu } from '../lib/baglanti';

/** Üst çubukta her zaman görünen bağlantı durumu (Sürüm 4.09): Çevrimiçi / Çevrimdışı, bekleyen kayıt, gönderiliyor */
export function BaglantiEtiketi({ d: verilen }: { d?: BaglantiDurumu }) {
  const canli = useBaglanti();
  const d = verilen ?? canli;
  // Dar ekranda "• N kayıt bekliyor" yerine yalnız sayı rozeti (ayrıntı sayfadaki şeritte yazar)
  const bek = d.bekleyen > 0 ? <><span className="bag-uzun"> • {d.bekleyen} kayıt bekliyor</span><span className="bag-say" aria-hidden>{d.bekleyen}</span></> : null;
  const etiket = (ad: string) => (d.bekleyen > 0 ? `${ad}, ${d.bekleyen} kayıt gönderilmeyi bekliyor` : ad);
  if (d.gonderiliyor) return <span className="bag-etiket gonder" role="status"><RefreshCw aria-hidden />Gönderiliyor…</span>;
  if (!d.cevrimici) return <span className="bag-etiket kapali" role="status" aria-label={etiket('Çevrimdışı')}><span className="dot-online kapali" aria-hidden />Çevrimdışı{bek}</span>;
  return <span className="bag-etiket acik" role="status" aria-label={etiket('Çevrimiçi')}><span className="dot-online" aria-hidden />Çevrimiçi{bek}</span>;
}
