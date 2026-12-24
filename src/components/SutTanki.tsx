import { useEffect, useRef, useState } from 'react';
import { tankSahnesi, type TankSahne } from '../lib/tankSahne';
import '../styles/suttanki.css';

const azHareket = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Sürüm 5.9: fotoğraf gerçekliğinde süt soğutma tankı (işletme sahibinin isteği). Sayfa açılınca süt bugünkü doluluğa kadar akar; kayıt girilince seviye değişir.
 * Yalnız görüntüdür: litre ve yüzde yanında yazıyla durur. Canlandırma desteklenmeyen (ya da görseli inmeyen) cihazda düz doluluk çubuğu gösterilir.
 */
export function SutTanki({ yuzde, tasti = false }: { yuzde: number; tasti?: boolean }) {
  const tuval = useRef<HTMLCanvasElement>(null), sahne = useRef<TankSahne | null>(null);
  const [duz, setDuz] = useState(false);
  useEffect(() => {
    const c = tuval.current;
    if (!c) return;
    const bozuldu = (e: Event) => { e.preventDefault(); setDuz(true); };
    c.addEventListener('webglcontextlost', bozuldu);
    sahne.current = tankSahnesi(c, () => setDuz(true));
    if (!sahne.current) setDuz(true);
    return () => { c.removeEventListener('webglcontextlost', bozuldu); sahne.current?.kapat(); sahne.current = null; };
  }, []);
  useEffect(() => { sahne.current?.git(yuzde, !azHareket(), tasti); }, [yuzde, tasti]);
  const y = Math.max(0, Math.min(100, yuzde));
  return duz
    ? <span className="tank-cubuk buyuk sut-tanki-duz" aria-hidden><i style={{ width: y + '%' }} /></span>
    : <canvas ref={tuval} className="sut-tanki" data-yuzde={Math.round(y)} aria-hidden />;
}
