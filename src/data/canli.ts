/**
 * Canlı ekranlar (Sürüm 3.90): Supabase Realtime ile tablo değişikliklerini dinler.
 * Satır güvenliği (RLS) geçerlidir; her kullanıcı yalnız görmeye yetkili olduğu değişikliği alır.
 * Art arda gelen değişiklikler tek bir yenilemede toplanır (bekle ms). Deneme modunda ve Supabase yokken hiçbir şey yapmaz.
 */
import { useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';

export interface CanliTablo { tablo: string; filtre?: string }

export function useCanli(ad: string, tablolar: CanliTablo[], cb: () => void, aktif = true, bekle = 800) {
  const son = useRef(cb);
  son.current = cb;
  const anahtar = tablolar.map((t) => t.tablo + ':' + (t.filtre ?? '')).join(',');
  useEffect(() => {
    if (!aktif || !supabase || !tablolar.length) return;
    let zaman: number | undefined;
    const tetikle = () => { window.clearTimeout(zaman); zaman = window.setTimeout(() => son.current(), bekle); };
    let k = supabase.channel(`${ad}-${Math.random().toString(36).slice(2, 8)}`);
    for (const t of tablolar) k = k.on('postgres_changes', { event: '*', schema: 'public', table: t.tablo, ...(t.filtre ? { filter: t.filtre } : {}) }, tetikle);
    k.subscribe();
    return () => { window.clearTimeout(zaman); void supabase?.removeChannel(k); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ad, anahtar, aktif, bekle]);
}
