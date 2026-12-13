/** Sürüm 4.00: oturumdaki çalışanın (önizlemede seçilen toplayıcının) yem teslim listesi */
import { useYemGorevlerim } from '../data/koopYemTeslim';
import { useKoop } from '../pages/koopBaglam';

/** Oturumdaki çalışanın (önizlemede seçilen toplayıcının) teslim listesi. Gerçek sitede yönetici önizlemesinde gösterilmez. */
export function useBenimGorevlerim() {
  const { koop, demo, onizleme, yonetici } = useKoop();
  const calisanId = onizleme?.id ?? koop.calisanId;
  const acik = !yonetici && !!calisanId && (demo || !onizleme);
  const { liste } = useYemGorevlerim(koop.id, demo, calisanId, acik);
  return { liste: acik ? liste : undefined, calisanId };
}

