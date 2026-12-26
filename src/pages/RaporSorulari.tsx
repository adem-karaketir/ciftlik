/** Raporlar'ın ilk ekranı (Sürüm 5.28): "Ne öğrenmek istiyorsunuz?" – soru, ilgili raporu veya sayfayı açar */
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Baby, CalendarDays, ChevronRight, Coins, Handshake, LayoutGrid, TrendingDown, Wheat, type LucideIcon } from 'lucide-react';
import { Card } from '../components/ui';
import { SayfaBanner } from '../components/Foto';

/** para: personel göremez */
export const SORU: { ad: string; alt: string; git: string; I: LucideIcon; para?: boolean }[] = [
  { ad: 'Geçen ay ne kazandım?', alt: 'Gelir, gider ve kalan', git: '/rapor?r=gelirgider&d=gecen_ay&soru=1', I: Coins, para: true },
  { ad: 'Kooperatiften ne alacağım var?', alt: 'Süt, yem ve ödemeler', git: '/rapor?r=cari&soru=1', I: Handshake, para: true },
  { ad: 'Hangi ineğim az kazandırıyor?', alt: 'Süt ve yem masrafına göre', git: '/az-kazandiran', I: TrendingDown, para: true },
  { ad: 'Yeme ne harcadım?', alt: 'Alınan yem ve tutarı', git: '/rapor?r=yem&soru=1', I: Wheat, para: true },
  { ad: 'Kimler doğuracak?', alt: 'Önümüzdeki 3 ay', git: '/onumuz', I: CalendarDays },
  { ad: 'Buzağılarım ne durumda?', alt: 'Doğan, ölen, sütten kesilen', git: '/rapor?r=buzagi&soru=1', I: Baby },
];

export function RaporSorulari({ finans, children }: { finans: boolean; children: ReactNode }) {
  return (
    <>
      <SayfaBanner foto="finans" baslik="Raporlar" alt="Sorunuzu seçin, cevabı açılsın" />
      <Card title="Ne öğrenmek istiyorsunuz?" className="rp-soru">
        <ul className="bg-liste">{SORU.filter((x) => finans || !x.para).map((x) => (
          <li key={x.git}><Link className="bg-satir" to={x.git}><span className="bg-ik" aria-hidden><x.I /></span>
            <span className="bg-tx"><b>{x.ad}</b><small>{x.alt}</small></span><ChevronRight aria-hidden className="bg-ok" /></Link></li>))}</ul>
      </Card>
      <Link className="btn block rp-hepsi" to="/rapor?r=sut"><LayoutGrid aria-hidden />Bütün raporlar</Link>
      {children}
    </>
  );
}
