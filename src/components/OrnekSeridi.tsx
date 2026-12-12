/** Örnek modu şeridi (Sürüm 3.93): gerçek sitede "Örnek verilerle incele" ile gezerken sayfanın üstünde durur. */
import { Eye } from 'lucide-react';
import { ornekModu, ornekModundanCik } from '../lib/supabase';

export function OrnekSeridi() {
  if (!ornekModu) return null;
  return (
    <div className="duyuru-serit onemli ornek-serit" role="status">
      <Eye aria-hidden />
      <div><b>Örnek modu:</b> yaptıklarınız hiçbir yere gönderilmez.</div>
      <button type="button" className="btn sm" onClick={() => ornekModundanCik()}>Örnekten çık</button>
    </div>
  );
}
