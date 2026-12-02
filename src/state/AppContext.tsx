import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { store } from '../lib/storage';
import { supabase } from '../lib/supabase';

export type Skin = 'sistem' | 'klasik' | 'gece' | 'gunes' | 'dogal';
export type YaziBoyutu = 'normal' | 'buyuk' | 'cokbuyuk';
export type SutMod = 'tank' | 'hayvan';
export type YemMod = 'grup' | 'hayvan';
export interface AyarDegisikligi { d: Date; alan: string; eski: string; yeni: string }

interface Toast { msg: string; undo?: () => void; id: number }
interface AppState {
  uygulamaAdi: string; slogan: string; isletmeAdi: string; setIsletmeAdi: (b: string) => void;
  skin: Skin; setSkin: (s: Skin) => void;
  yazi: YaziBoyutu; setYazi: (y: YaziBoyutu) => void;
  sutMod: SutMod; yemMod: YemMod; setMod: (alan: 'sut' | 'yem', v: string) => void;
  gecmis: AyarDegisikligi[];
  oturum: { eposta: string; demo: boolean } | null;
  girisYap: (eposta: string, sifre: string) => Promise<string | null>;
  demoGiris: () => void; cikisYap: () => void;
  toast: (msg: string, undo?: () => void) => void; aktifToast: Toast | null; toastKapat: () => void;
}
const Ctx = createContext<AppState | null>(null);
export const useApp = () => { const c = useContext(Ctx); if (!c) throw new Error('AppProvider eksik'); return c; };

/** Ürün (platform) markası — Bölüm 40.1: platform düzeyinde, işletme sahibi değiştirmez. */
export const MARKA = { ad: 'Agrovia', slogan: 'Akıllı Çiftlik Yönetim Platformu', logo: '/brand/agrovia-logo.webp', amblem: '/brand/agrovia-amblem.webp' };
const OTURUM_KEY = 'agrovia_oturum';
const SUT_AD = { tank: 'Tank bazlı', hayvan: 'Hayvan bazlı' } as Record<string, string>;
const YEM_AD = { grup: 'Grup bazlı', hayvan: 'Hayvan bazlı' } as Record<string, string>;

export function AppProvider({ children }: { children: ReactNode }) {
  const [isletmeAdi, setI] = useState(() => store.get('farmName', 'Yeşilova Çiftliği'));
  const [skin, setSkinS] = useState<Skin>(() => store.get('skin', 'sistem'));
  const [yazi, setYaziS] = useState<YaziBoyutu>(() => store.get('yazi', 'normal'));
  const [sutMod, setSut] = useState<SutMod>(() => store.get('sutMod', 'tank'));
  const [yemMod, setYem] = useState<YemMod>(() => store.get('yemMod', 'grup'));
  const [gecmis, setGecmis] = useState<AyarDegisikligi[]>([]);
  const [oturum, setOturum] = useState<AppState['oturum']>(() => {
    try { const v = sessionStorage.getItem(OTURUM_KEY) ?? localStorage.getItem(OTURUM_KEY); return v ? JSON.parse(v) : null; } catch { return null; }
  });
  const [aktifToast, setToast] = useState<Toast | null>(null);
  const timer = useRef<number>();

  useEffect(() => {
    const r = document.documentElement;
    if (skin === 'sistem') r.removeAttribute('data-skin'); else r.setAttribute('data-skin', skin);
    r.setAttribute('data-yazi', yazi);
    const bg = getComputedStyle(document.body).backgroundColor;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg || '#2E6B3A');
  }, [skin, yazi]);
  useEffect(() => { document.title = `${MARKA.ad} • ${isletmeAdi}`; }, [isletmeAdi]);

  const kayit = useCallback((alan: string, eski: string, yeni: string) => setGecmis((g) => [...g, { d: new Date(), alan, eski, yeni }]), []);
  const toast = useCallback((msg: string, undo?: () => void) => {
    window.clearTimeout(timer.current);
    setToast({ msg, undo, id: Date.now() });
    timer.current = window.setTimeout(() => setToast(null), 5000);
  }, []);

  const value = useMemo<AppState>(() => ({
    uygulamaAdi: MARKA.ad, slogan: MARKA.slogan, isletmeAdi,
    setIsletmeAdi: (b) => { kayit('İşletme adı', isletmeAdi, b); setI(b); store.set('farmName', b); },
    skin, setSkin: (s) => { setSkinS(s); store.set('skin', s); },
    yazi, setYazi: (y) => { setYaziS(y); store.set('yazi', y); },
    sutMod, yemMod,
    setMod: (alan, v) => {
      if (alan === 'sut') { kayit('Süt takip yöntemi', SUT_AD[sutMod], SUT_AD[v]); setSut(v as SutMod); store.set('sutMod', v); }
      else { kayit('Yem takip yöntemi', YEM_AD[yemMod], YEM_AD[v]); setYem(v as YemMod); store.set('yemMod', v); }
    },
    gecmis, oturum,
    girisYap: async (eposta, sifre) => {
      if (supabase) {
        const { error } = await supabase.auth.signInWithPassword({ email: eposta, password: sifre });
        // Hata mesajı e-postanın kayıtlı olup olmadığını belli etmez (Bölüm 39.2)
        if (error) return 'E-posta veya şifre hatalı. Tekrar deneyin ya da "Şifremi unuttum"u kullanın.';
      }
      const o = { eposta, demo: !supabase };
      setOturum(o);
      try { sessionStorage.setItem(OTURUM_KEY, JSON.stringify(o)); } catch { /* yok say */ }
      return null;
    },
    demoGiris: () => { const o = { eposta: 'ornek@agrovia', demo: true }; setOturum(o); try { sessionStorage.setItem(OTURUM_KEY, JSON.stringify(o)); } catch { /* yok say */ } },
    cikisYap: () => { void supabase?.auth.signOut(); setOturum(null); try { sessionStorage.removeItem(OTURUM_KEY); localStorage.removeItem(OTURUM_KEY); } catch { /* yok say */ } },
    toast, aktifToast, toastKapat: () => setToast(null),
  }), [isletmeAdi, skin, yazi, sutMod, yemMod, gecmis, oturum, aktifToast, kayit, toast]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
