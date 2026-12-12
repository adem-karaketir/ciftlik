import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { RefreshCw, TriangleAlert, UserX } from 'lucide-react';
import { demoGunIlerle, demoVeri, supabaseVeri, UyelikYok, YetkiHatasi, type Veri } from './kaynak';
import { IsletmeKur } from '../pages/Kurulum';
import { useApp } from '../state/AppContext';
import { supabase } from '../lib/supabase';
import { yazici, type Yazici } from './yaz';
import { diffDays, isoD, today } from '../lib/format';
import { ukonGuncelle } from '../lib/ukon';
import { useCanli } from './canli';

/** Uygulamaya bu kadar süre sonra dönülünce veriler sessizce tazelenir (başka kullanıcıların kayıtları da gelir) */
const TAZELE_MS = 5 * 60_000;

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
  const yuklenen = useRef({ gun: isoD(today()), zaman: Date.now() });

  useEffect(() => {
    let iptal = false;
    setHata(null);
    if (!supabase) { setVeri(demoVeri(app.isletmeAdi)); return; }
    supabaseVeri()
      .then((v) => { if (!iptal) { setVeri(v); yuklenen.current = { gun: isoD(today()), zaman: Date.now() }; app.isletmeAdiniYukle(v.isletme.ad); } })
      .catch((e: Error) => { if (!iptal) setHata({ msg: e.message, yetki: e instanceof YetkiHatasi, uyelik: e instanceof UyelikYok }); });
    return () => { iptal = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [say]);

  // Telefonda uygulama açık kalıp ertesi gün dönülünce yaşlar, gebelik günleri ve hatırlatmalar eski günde kalmasın:
  // gün değişince (veya 5 dakikadan uzun aradan sonra dönülünce) veriler sessizce yeniden yüklenir.
  useEffect(() => {
    const kontrol = (donus: boolean) => {
      if (document.visibilityState !== 'visible') return;
      const gun = isoD(today());
      const gunDegisti = gun !== yuklenen.current.gun;
      if (!gunDegisti && !(donus && Date.now() - yuklenen.current.zaman > TAZELE_MS)) return;
      const onceki = yuklenen.current.gun;
      yuklenen.current = { gun, zaman: Date.now() };
      // Örnek veride gün geçince yem stoğu rasyona göre düşer (sunucudaki günlük tüketim işinin karşılığı, Sürüm 3.51)
      if (!supabase) { const n = gunDegisti ? Math.max(0, diffDays(new Date(onceki + 'T00:00:00'), new Date(gun + 'T00:00:00'))) : 0; setVeri((v) => (v ? demoGunIlerle(v, n) : v)); return; }
      supabaseVeri().then((v) => setVeri(v), () => undefined);
    };
    const donus = () => kontrol(true);
    document.addEventListener('visibilitychange', donus);
    window.addEventListener('focus', donus);
    const t = window.setInterval(() => kontrol(false), 60_000);
    return () => { document.removeEventListener('visibilitychange', donus); window.removeEventListener('focus', donus); window.clearInterval(t); };
  }, []);

  const yaz = useMemo(() => (veri ? yazici(veri, (x) => setVeri((v) => (typeof x === "function" ? (v ? x(v) : v) : x)), async () => { setVeri(await supabaseVeri()); }) : null), [veri]);

  // Canlı ekran (Sürüm 3.90): aynı çiftliğin başka kullanıcısı veya kooperatif (süt, yem fiyatı) bir kayıt yazınca
  // veriler sessizce yeniden yüklenir; art arda gelen değişiklikler tek yüklemede toplanır.
  const canliFarm = veri?.kaynak === 'supabase' ? veri.isletme.id : undefined;
  const ff = canliFarm ? `farm_id=eq.${canliFarm}` : undefined;
  useCanli('ciftlik', ['milk_deliveries', 'milk_days', 'coop_ledger', 'price_entries', 'animals', 'treatments', 'tasks'].map((tablo) => ({ tablo, filtre: ff })),
    () => { supabaseVeri().then((v) => { setVeri(v); yuklenen.current = { gun: isoD(today()), zaman: Date.now() }; }, () => undefined); }, !!canliFarm, 1500);

  // UKON haftalık dana bıçak fiyatı: günde bir kez kontrol edilir; yeni rapor varsa fiyat listesine eklenir (Bölüm 27)
  const ukonGun = useRef('');
  useEffect(() => {
    // Gün veya işletmenin konumu (ili) değişince yeniden bakılır
    const anahtar = isoD(today()) + (veri?.isletme.konum?.il ?? '');
    if (!veri || !yaz || ukonGun.current === anahtar) return;
    ukonGun.current = anahtar;
    void ukonGuncelle(veri, yaz, setVeri);
  }, [veri, yaz]);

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
