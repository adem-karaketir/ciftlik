/** Ayarlar › Agrovia AI: işletme sahibi kendi işletmesinde kapatıp açar. AI genel olarak kapalıyken hiç görünmez. */
import { Sparkles } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import { asistanIsletmeKapat, useAsistanDurum } from '../data/asistan';
import { demoMode } from '../lib/supabase';
import { AI_GIZLILIK } from '../lib/asistanMetin';
import { Anahtar } from './form';
import { Card } from './ui';

export function AsistanAyar() {
  const { toast } = useApp();
  const { veri: { isletme } } = useVeri();
  const d = useAsistanDurum(isletme.id);
  if (demoMode || !d || !(d.gorunur || d.isletmeKapali)) return null;
  const degis = async (acik: boolean) => {
    if (isletme.rol !== 'sahip') { toast('Bu ayarı yalnız işletme sahibi değiştirebilir'); return; }
    toast(await asistanIsletmeKapat(isletme.id, !acik) ?? (acik ? 'Agrovia AI açıldı' : 'Agrovia AI bu işletmede kapatıldı'));
  };
  return (
    <Card title="Agrovia AI" icon={Sparkles}>
      <Anahtar etiket="Agrovia AI kullanılsın" acik={!d.isletmeKapali} onChange={(v) => void degis(v)}
        alt={d.isletmeKapali ? 'Kapalı: işletmedeki hiç kimse göremez.' : 'Açık: Diğer menüsünden soru sorulur. ' + AI_GIZLILIK} />
    </Card>
  );
}
