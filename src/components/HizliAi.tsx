/** Hızlı işlem menüsündeki "AI'ye sor" düğmesi (Sürüm 5.19). Agrovia AI bu kişiye açık değilse hiç görünmez; durum yalnız menü açılınca sorulur. */
import { Sparkles } from 'lucide-react';
import { useAsistanDurum } from '../data/asistan';
import { useVeri } from '../data/VeriContext';

export function HizliAi({ git }: { git: () => void }) {
  const { veri: { isletme: { id } } } = useVeri();
  const ai = useAsistanDurum({ id });
  return ai?.gorunur ? <button onClick={git}><span className="qi ai"><Sparkles aria-hidden /></span>AI'ye sor</button> : null;
}
