/** Örnek modu şeridi (Sürüm 3.93): gerçek sitede "Örnek verilerle incele" ile gezerken sayfanın üstünde durur.
 *  Sürüm 4.44: yenileyince eklenenlerin silineceği de yazılır (DUET 5. rapor). */
import { Eye } from 'lucide-react';
import { ornekModu, ornekModundanCik } from '../lib/supabase';

export function OrnekSeridi() {
  if (!ornekModu) return null;
  return (
    <div className="duyuru-serit onemli ornek-serit" role="status">
      <Eye aria-hidden />
      <div><b>Örnek modu:</b> yaptıklarınız hiçbir yere gönderilmez; sayfayı yenileyince eklediğiniz kayıtlar silinir, örnek veriler baştan gelir.</div>
      <button type="button" className="btn sm" onClick={() => ornekModundanCik()}>Örnekten çık</button>
    </div>
  );
}
