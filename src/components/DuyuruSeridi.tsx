/** Yönetimden gelen duyurular (Sürüm 3.64): sayfanın üstünde görünür, "Tamam" deyince bir daha görünmez. SQL eki yoksa hiçbir şey göstermez. */
import { useEffect, useState } from 'react';
import { Megaphone } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface D { id: string; baslik: string; metin: string; ton: 'bilgi' | 'onemli' }

export function DuyuruSeridi({ etkin }: { etkin: boolean }) {
  const [L, setL] = useState<D[]>([]);
  useEffect(() => {
    if (!etkin || !supabase) return;
    let iptal = false;
    void supabase.rpc('duyurularim').then(({ data, error }) => { if (!iptal && !error && Array.isArray(data)) setL(data as D[]); }, () => undefined);
    return () => { iptal = true; };
  }, [etkin]);
  if (!L.length) return null;
  const d = L[0];
  const tamam = () => { setL((x) => x.slice(1)); void supabase?.rpc('duyuru_okundu_isaretle', { p_id: d.id }).then(() => undefined, () => undefined); };
  return (
    <div className={`duyuru-serit ${d.ton}`} role="status">
      <Megaphone aria-hidden />
      <div><b>{d.baslik}</b><p>{d.metin}</p></div>
      <button className="btn sm" onClick={tamam}>Tamam</button>
    </div>
  );
}
