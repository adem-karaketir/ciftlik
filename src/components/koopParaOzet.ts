/** Özet'in para rakamları ve bekleyen yem teslimatı (Sürüm 5.28; yalnız yönetici). Rakamlar Finans > Cari hesaplar ile aynı hesaptan gelir. */
import { useEffect, useMemo, useState } from 'react';
import { cariOzetleri, type FinansVeri, type YemSatis } from '../domain/koopPara';
import { today } from '../lib/format';
import { useKoop } from '../pages/koopBaglam';

export interface KoopParaOzet {
  /** null: cari hesaplar açılmamış, okunamadı veya yükleniyor */
  cari: { odenecek: number; alacakli: number; borc: number; borclu: number } | null;
  /** götürülecek yem; undefined: yükleniyor, null: okunamadı */
  yem: YemSatis[] | null | undefined;
}

export function useKoopParaOzet(acik: boolean): KoopParaOzet {
  const { para, paraEki, paraSurum, uyeler, fiyat } = useKoop();
  const [f, setF] = useState<FinansVeri | null>(null);
  const [yem, setYem] = useState<KoopParaOzet['yem']>(undefined);
  useEffect(() => {
    if (!acik || paraEki === false) { setF(null); setYem(acik ? [] : undefined); return; }
    let iptal = false;
    para.finans().then((x) => { if (!iptal) setF(x); }, () => { if (!iptal) setF(null); });
    para.bekleyenler().then((x) => { if (!iptal) setYem(x); }, () => { if (!iptal) setYem(null); });
    return () => { iptal = true; };
  }, [para, paraEki, paraSurum, acik]);
  const cari = useMemo(() => {
    if (!f) return null;
    const L = cariOzetleri(uyeler, f, fiyat, today()), al = L.filter((x) => x.bakiye > 0.004), bo = L.filter((x) => x.bakiye < -0.004);
    return { odenecek: al.reduce((t, x) => t + x.bakiye, 0), alacakli: al.length, borc: -bo.reduce((t, x) => t + x.bakiye, 0), borclu: bo.length };
  }, [f, uyeler, fiyat]);
  return { cari, yem };
}
