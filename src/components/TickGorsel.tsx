import { useState } from 'react';
import { Baby, Beef, Check, Leaf, Milk, Package, Palette, Wheat, type LucideIcon } from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import { tercihYaz } from '../lib/tercih';
import { tickSinif, useFiyatKutu } from '../lib/fiyatKutu';
import { FIYAT_KUTU_AD, FIYAT_KUTU_GORUNUMLER, type FiyatKutuGorunum, type UrunGorsel, urunGorsel, urunGorselYolu } from '../domain/urunGorsel';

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

/** "Güncel rakamlar" kartının sağ üstündeki düğme: dokununca fiyat kutusu görünümü seçilir (Sürüm 4.08) */
export function FiyatKutuSecici() {
  const [acik, setAcik] = useState(false);
  const kutu = useFiyatKutu();
  return (
    <>
      <button className="icon-btn kutu-sec-btn" onClick={() => setAcik(true)} aria-label="Fiyat kutusu görünümünü seç" title="Görünüm"><Palette aria-hidden /></button>
      <BottomSheet open={acik} title="Fiyat kutusu görünümü" onClose={() => setAcik(false)}>
        <div className="kutu-secim" role="group" aria-label="Fiyat kutusu görünümü">
          {FIYAT_KUTU_GORUNUMLER.map((g) => (
            <button key={g} className="skin" aria-pressed={kutu === g} onClick={() => { void tercihYaz('fiyatKutu', g); setAcik(false); }}>
              {kutu === g && <span className="ok" style={{ zIndex: 1 }}><Check aria-hidden /></span>}
              <div className={'tick' + tickSinif(g)} aria-hidden>
                <TickGorsel urun="sutyem" gorunum={g} />
                <span className="tick-h">Süt yemi</span>
                <span className="tick-p num">₺1.250</span>
                <span className="tick-c num up">▼ %2,1</span>
              </div>
              <b>{FIYAT_KUTU_AD[g][0]}</b><small>{FIYAT_KUTU_AD[g][1]}</small>
            </button>
          ))}
        </div>
        <p className="muted" style={{ margin: '12px 0 0', fontSize: 14 }}>Seçim size özeldir; işletmedeki diğer kişilerin görünümünü değiştirmez.</p>
      </BottomSheet>
    </>
  );
}
