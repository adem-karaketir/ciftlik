import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { RefreshCw, TriangleAlert, UserX } from 'lucide-react';
import { demoVeri, supabaseVeri, UyelikYok, YetkiHatasi, type Veri } from './kaynak';
import { IsletmeKur } from '../pages/Kurulum';
import { useApp } from '../state/AppContext';
import { supabase } from '../lib/supabase';
import { yazici, type Yazici } from './yaz';

interface VeriDurumu { veri: Veri; yenile: () => void; isletmeAdiDegistir: (ad: string) => Promise<string | null>; yaz: Yazici }
const Ctx = createContext<VeriDurumu | null>(null);
export const useVeri = () => { const c = useContext(Ctx); if (!c) throw new Error('VeriProvider eksik'); return c; };

/** Oturum açıldıktan sonra verileri yükler; yükleniyor / hata / yetkisiz durumlarını gösterir (Bölüm 4.7). */
export function VeriProvider({ children }: { children: ReactNode }) {
  const app = useApp();
  const [veri, setVeri] = useState<Veri | null>(null);
  const [hata, setHata] = useState<{ msg: string; yetki: boolean; uyelik?: boolean } | null>(null);
  const [say, setSay] = useState(0);
  const yenile = useCallback(() => setSay((n) => n + 1), []);

  useEffect(() => {
    let iptal = false;
    setHata(null);
    if (!supabase) { setVeri(demoVeri(app.isletmeAdi)); return; }
    supabaseVeri()
      .then((v) => { if (!iptal) { setVeri(v); app.isletmeAdiniYukle(v.isletme.ad); } })
      .catch((e: Error) => { if (!iptal) setHata({ msg: e.message, yetki: e instanceof YetkiHatasi, uyelik: e instanceof UyelikYok }); });
    return () => { iptal = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [say]);

  const yaz = useMemo(() => (veri ? yazici(veri, (x) => setVeri((v) => (typeof x === "function" ? (v ? x(v) : v) : x)), async () => { setVeri(await supabaseVeri()); }) : null), [veri]);

  const isletmeAdiDegistir = async (ad: string) => {
    if (supabase && veri) {
      const { error } = await supabase.from('farms').update({ ad }).eq('id', veri.isletme.id);
      if (error) return 'Ad kaydedilemedi: yalnız işletme sahibi değiştirebilir.';
      setVeri({ ...veri, isletme: { ...veri.isletme, ad } });
    }
    app.setIsletmeAdi(ad);
    return null;
  };

  if (hata?.uyelik) return <IsletmeKur kuruldu={yenile} />;
  if (hata) return (
    <div className="card empty" style={{ margin: 16 }}>
      <div className="ei">{hata.yetki ? <UserX aria-hidden /> : <TriangleAlert aria-hidden />}</div>
      <b>{hata.yetki ? 'Erişim yok' : 'Veriler yüklenemedi'}</b>
      <span className="muted">{hata.msg}</span>
      {hata.yetki
        ? <button className="btn" onClick={() => app.cikisYap()}>Çıkış yap</button>
        : <button className="btn primary" onClick={yenile}><RefreshCw aria-hidden />Tekrar dene</button>}
    </div>
  );
  if (!veri || !yaz) return (
    <div className="iskelet" aria-busy="true" aria-label="Yükleniyor">
      <div className="isk isk-hero" /><div className="isk isk-row" /><div className="isk isk-card" /><div className="isk isk-card" />
    </div>
  );
  return <Ctx.Provider value={{ veri, yenile, isletmeAdiDegistir, yaz }}>{children}</Ctx.Provider>;
}
