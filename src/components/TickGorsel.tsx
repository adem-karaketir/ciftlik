import { Baby, Beef, Leaf, Milk, Package, Wheat, type LucideIcon } from 'lucide-react';
import { type FiyatKutuGorunum, type UrunGorsel, urunGorsel, urunGorselYolu } from '../domain/urunGorsel';

const IKON: Record<UrunGorsel, LucideIcon> = {
  sut: Milk, sutyem: Package, besiyem: Package, buzyem: Baby, dana: Beef, yem: Package, kepek: Package,
  arpa: Wheat, saman: Wheat, misir: Wheat, silaj: Wheat, yonca: Leaf,
};

/** Kutudaki görsel: simge ve yuvarlak fotoğraf köşede, arka plan ve yandan fotoğraf kutunun altında */
export function TickGorsel({ urun, gorunum }: { urun: string; gorunum: FiyatKutuGorunum }) {
  if (gorunum === 'sade') return null;
  const g = urunGorsel(urun);
  if (gorunum === 'ikon') { const I = IKON[g]; return <span className="tg tg-ikon" aria-hidden><I /></span>; }
  if (gorunum === 'yuvarlak') return <img className="tg tg-yuv" src={urunGorselYolu(g)} alt="" loading="lazy" decoding="async" />;
  return <span className="tg tg-bg" aria-hidden style={{ backgroundImage: `url(${urunGorselYolu(g)})` }} />;
}
