/** Çiftlik uygulamasında Agrovia AI (/asistan). Sohbetin kendisi AsistanSohbet'tedir; kooperatif paneli aynısını kullanır (KoopAsistan). */
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AsistanSohbet, type Yerel } from '../components/AsistanSohbet';
import { useVeri } from '../data/VeriContext';
import { kayitCevapla, kayitKonusu, kayitOnerileri } from '../domain/kayitCevap';

export function Asistan() {
  const nav = useNavigate();
  const { veri } = useVeri();
  // Kayıt soruları telefondaki verilerle cevaplanır; ne soru ne kayıt dışarı gider (Sürüm 5.33)
  const yerel = useMemo<Yerel>(() => ({
    cevapla: async (soru, onceki) => { const c = kayitCevapla(soru, onceki, veri); return c && { ...c, konu: kayitKonusu(soru, onceki) }; },
    oneriler: (sorulan, adet) => kayitOnerileri(veri.isletme.rol, sorulan, adet),
  }), [veri]);
  return <AsistanSohbet yer={{ id: veri.isletme.id }} soran="ciftlik" ac={nav} yerel={yerel} />;
}
