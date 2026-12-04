import { useEffect, useState } from 'react';

/** Bilgisayar genişliğinde (≥1100 px) mi? Geniş panel düzeni yalnız burada açılır; telefonda sıra bozulmaz. */
export const GENIS_SORGU = '(min-width: 1100px)';

export function useGenisEkran() {
  const mq = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(GENIS_SORGU).matches;
  const [genis, setGenis] = useState(mq);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const m = window.matchMedia(GENIS_SORGU);
    const d = () => setGenis(m.matches);
    m.addEventListener('change', d);
    d();
    return () => m.removeEventListener('change', d);
  }, []);
  return genis;
}
