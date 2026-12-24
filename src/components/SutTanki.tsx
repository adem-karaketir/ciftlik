import { useEffect, useRef, useState } from 'react';
import { tankSahnesi, type TankSahne } from '../lib/tankSahne';
import '../styles/suttanki.css';

/** Telefonun "hareketi azalt" ayarı; ekran açıkken değişirse de izlenir (eski Safari yalnız addListener bilir) */
function useAzHareket() {
  const [az, setAz] = useState(() => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const m = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!m) return;
    const f = () => setAz(m.matches);
    if (!m.addEventListener) { m.addListener(f); return () => m.removeListener(f); }
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return az;
}

/**
 * Sürüm 5.9: üstü açık silindir süt kazanı (işletme sahibinin isteği). Sayfa açılınca süt bugünkü doluluğa kadar akar; kayıt girilince seviye değişir.
 * Yalnız görüntüdür: litre ve yüzde yanında yazıyla durur. Canlandırma desteklenmeyen (ya da görseli inmeyen) cihazda düz doluluk çubuğu gösterilir.
 */
export function SutTanki({ yuzde, tasti = false }: { yuzde: number; tasti?: boolean }) {
  const tuval = useRef<HTMLCanvasElement>(null), sahne = useRef<TankSahne | null>(null);
  const [duz, setDuz] = useState(false), az = useAzHareket(), deneme = useRef(0);
  useEffect(() => {
    const c = tuval.current;
    if (!c) return;
    // Telefon arka planda çizim belleğini boşaltabilir: düz çubuk çıkar, kısa süre sonra kazan yeniden kurulur (en çok 3 kez)
    const bozuldu = () => { setDuz(true); if (deneme.current++ < 3) window.setTimeout(() => setDuz(false), 1200); };
    c.addEventListener('webglcontextlost', bozuldu);
    sahne.current = tankSahnesi(c, () => setDuz(true));
    if (!sahne.current) setDuz(true);
    return () => { c.removeEventListener('webglcontextlost', bozuldu); sahne.current?.kapat(); sahne.current = null; };
  }, [duz]);
  useEffect(() => { sahne.current?.git(yuzde, !az, tasti); }, [yuzde, tasti, az, duz]);
  const y = Math.max(0, Math.min(100, yuzde));
  return duz
    ? <span className="tank-cubuk buyuk sut-tanki-duz" aria-hidden><i style={{ width: y + '%' }} /></span>
    : <canvas ref={tuval} className="sut-tanki" data-yuzde={Math.round(y)} aria-hidden />;
}
