import { useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useVeri } from './VeriContext';

/** Çevrimiçi sinyali: uygulama ekrandayken 2 dakikada bir (Sürüm 3.14; SQL eki yoksa sessizce geçilir) */
export function useBuradayim() {
  const { veri: { kaynak } } = useVeri();
  useEffect(() => {
    if (kaynak !== 'supabase' || !supabase) return;
    const sb = supabase;
    const sinyal = () => { if (document.visibilityState === 'visible') void sb.rpc('ben_buradayim').then(() => undefined, () => undefined); };
    sinyal();
    const t = window.setInterval(sinyal, 120_000);
    document.addEventListener('visibilitychange', sinyal);
    return () => { window.clearInterval(t); document.removeEventListener('visibilitychange', sinyal); };
  }, [kaynak]);
}
