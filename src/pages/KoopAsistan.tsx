/**
 * Kooperatif paneli › Agrovia AI (Sürüm 4.76; 73. dosya: 20270210000001_asistan_kooperatif.sql). Çiftlikteki sohbetin aynısı;
 * panelin yardım yazılarına ve bilgi bankasına bakar, kooperatifin kayıtlarını görmez. Yönetici kendi kooperatifinde kapatıp açar.
 */
import { Sparkles } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AsistanSohbet } from '../components/AsistanSohbet';
import { Anahtar } from '../components/form';
import { Card } from '../components/ui';
import { asistanKapat, useAsistanDurum } from '../data/asistan';
import { AI_GIZLILIK } from '../lib/asistanMetin';
import { demoMode } from '../lib/supabase';
import { useApp } from '../state/AppContext';
import { useKoop } from './koopBaglam';
import { BilgiYazi } from './Bilgi';

export function KoopAsistan() {
  const nav = useNavigate();
  const { toast } = useApp();
  const { koop, yonetici, onizleme } = useKoop();
  const yer = { id: koop.id, koop: true };
  const d = useAsistanDurum(yer);
  // Önizleme toplayıcının gördüğünü gösterir; soru yöneticinin kendi hakkından gideceği için orada açılmaz
  if (onizleme) return <Navigate to="/kooperatif" replace />;
  const degis = async (acik: boolean) => toast(await asistanKapat(yer, !acik) ?? (acik ? 'Agrovia AI açıldı' : 'Agrovia AI bu kooperatifte kapatıldı'));
  // Yardım penceresi sohbetin üstünde açılır: adres değişir ama geçmişe yeni sayfa eklenmez
  const ac = (adres: string) => nav(adres, { replace: adres.startsWith('/kooperatif/asistan') });
  return <AsistanSohbet yer={yer} soran={yonetici ? 'yonetici' : 'personel'} ac={ac} alt={!demoMode && yonetici && d && (d.gorunur || d.isletmeKapali) &&
    <Card title="Agrovia AI ayarı" icon={Sparkles}>
      <Anahtar etiket="Agrovia AI kullanılsın" acik={!d.isletmeKapali} onChange={(v) => void degis(v)}
        alt={d.isletmeKapali ? 'Kapalı: kooperatifte sizden başka kimse bu bölümü göremez.' : 'Açık: yöneticiler ve süt toplayıcılar soru sorabilir. ' + AI_GIZLILIK} />
    </Card>} />;
}

export const KoopBilgiYazi = () => <BilgiYazi koop />;
