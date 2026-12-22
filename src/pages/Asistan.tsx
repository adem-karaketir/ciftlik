/** Çiftlik uygulamasında Agrovia AI (/asistan). Sohbetin kendisi AsistanSohbet'tedir; kooperatif paneli aynısını kullanır (KoopAsistan). */
import { useNavigate } from 'react-router-dom';
import { AsistanSohbet } from '../components/AsistanSohbet';
import { useVeri } from '../data/VeriContext';

export function Asistan() {
  const nav = useNavigate();
  const { veri: { isletme } } = useVeri();
  return <AsistanSohbet yer={{ id: isletme.id }} soran="ciftlik" ac={nav} />;
}
