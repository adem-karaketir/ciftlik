/** Örnek verilerle gezinti: sunucusuz sürümde bellekte; gerçek sitede bu sekme sunucuya bağlanmadan baştan açılır (Sürüm 3.93) */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../state/AppContext';
import { ornekModunaGir, sunucuVar, type OrnekHedef } from '../lib/supabase';

export function useOrnekAc() {
  const { demoGiris } = useApp();
  const nav = useNavigate();
  const [hata, setHata] = useState('');
  const ac = (hedef: OrnekHedef) => {
    if (!sunucuVar) { demoGiris(); nav(hedef, { replace: true }); return; }
    if (!ornekModunaGir(hedef)) setHata('Tarayıcınız örnek modunu açmaya izin vermedi. Gizli sekmedeyseniz normal sekmede deneyin.');
  };
  return { ac, hata };
}
