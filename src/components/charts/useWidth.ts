import { useEffect, useRef, useState } from 'react';
/** Kabın genişliğini izler; telefon yan çevrilince grafik yeniden çizilir (Bölüm 23.10-B) */
export function useWidth<T extends HTMLElement>(fallback = 320) {
  const ref = useRef<T>(null);
  const [w, setW] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const upd = () => setW(Math.max(240, Math.round(el.clientWidth || fallback)));
    upd();
    if (typeof ResizeObserver !== 'undefined') { const ro = new ResizeObserver(upd); ro.observe(el); return () => ro.disconnect(); }
    window.addEventListener('resize', upd);
    return () => window.removeEventListener('resize', upd);
  }, [fallback]);
  return [ref, w] as const;
}
