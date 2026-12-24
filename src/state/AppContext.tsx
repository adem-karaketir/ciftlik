import { kopyalariSil } from '../lib/kopya';
import { bekleyenAyarla, sorunluAyarla } from '../lib/baglanti';
import { cikisBitsin, cikisIsaretiKoy, cikisIsaretiSil, cikisTamamla, cikisYarim, acilisOturumu } from '../lib/cikis';
import { bildirimBirak, bildirimSurdur } from '../lib/bildirim';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { store } from '../lib/storage';
import { ornekModu, ornekModundanCik, oturumKaliciAyarla, sifreBaglantisi, supabase } from '../lib/supabase';
import { tercihKullanici, tercihYaz, useTercih } from '../lib/tercih';
import { davetUnut } from '../lib/karsilama';
import { uygulamaAdresi, yonetimSitesi } from '../lib/adres';
import { temaUygula } from '../lib/gorunum';

export type Skin = 'sistem' | 'klasik' | 'gece' | 'gunes' | 'dogal' | 'vadi' | 'panorama' | 'cayir' | 'sakin' | 'sakin-gece';
export type YaziBoyutu = 'normal' | 'buyuk' | 'cokbuyuk';
export interface AyarDegisikligi { d: Date; alan: string; eski: string; yeni: string }

/** Ürün (platform) markası — Bölüm 40.1: platform düzeyinde, işletme sahibi değiştirmez. */
import { AYDINLATMA_SURUM, KOSUL_SURUM } from '../lib/yasal';

import { kadiOner } from '../lib/hesapAdi';

/** Geçici şifreyle açılan hesap: işaret app_metadata'da (4.14) veya eskiden user_metadata'da */
const sifreIsaretli = (u?: { app_metadata?: Record<string, unknown>; user_metadata?: Record<string, unknown> } | null) => !!(u?.app_metadata?.sifre_degistir || u?.user_metadata?.sifre_degistir);
import { MARKA } from '../lib/marka';
export { MARKA };

interface Toast { msg: string; undo?: () => void; id: number }
export interface Oturum { eposta: string; demo: boolean; id?: string }
const SKIN_LISTE = ['sistem', 'klasik', 'gece', 'gunes', 'dogal', 'vadi', 'panorama', 'cayir', 'sakin', 'sakin-gece'] as const;
const YAZI_LISTE = ['normal', 'buyuk', 'cokbuyuk'] as const;
/** Personel hesapları e-postasız açılır; arka plandaki ayrılmış adres kullanıcıya gösterilmez (Sürüm 3.13) */
export const PERSONEL_EK = '@personel.agrovia.invalid';
export const gorunenHesap = (e?: string) => (e?.endsWith(PERSONEL_EK) ? e.slice(0, -PERSONEL_EK.length) : e ?? '');
interface AppState {
  uygulamaAdi: string; slogan: string; isletmeAdi: string;
  setIsletmeAdi: (b: string) => void; isletmeAdiniYukle: (b: string) => void;
  skin: Skin; setSkin: (s: Skin) => void;
  yazi: YaziBoyutu; setYazi: (y: YaziBoyutu) => void;
  gecmis: AyarDegisikligi[];
  /** Kayıtlı oturum kontrol edildi mi (sayfa ilk açılırken) */
  oturumHazir: boolean;
  oturum: Oturum | null;
  /** Davet veya şifre sıfırlama bağlantısıyla gelindiyse yeni şifre belirlenmeli */
  sifreGerekli: boolean;
  /** Davet / şifre yenileme bağlantısının doğrulanması (Sürüm 5.2); null: bağlantıyla gelinmedi */
  gelis: 'bekliyor' | 'dogrulandi' | 'gecersiz' | null;
  /** secildi: kullanıcı "oturumum açık kalsın" anahtarını kendisi değiştirdi (Sürüm 4.50) */
  girisYap: (eposta: string, sifre: string, kalici: boolean, secildi?: boolean) => Promise<string | null>;
  sifreSifirla: (eposta: string) => Promise<string | null>;
  /** E-postayla yeni hesap: onay e-postası gönderilir. Dönen: hata metni veya null */
  kayitOl: (adSoyad: string, eposta: string, sifre: string) => Promise<string | null>;
  sifreBelirle: (sifre: string) => Promise<string | null>;
  demoGiris: () => void; cikisYap: () => void;
  toast: (msg: string, undo?: () => void) => void; aktifToast: Toast | null; toastKapat: () => void;
}
const Ctx = createContext<AppState | null>(null);
export const useApp = () => { const c = useContext(Ctx); if (!c) throw new Error('AppProvider eksik'); return c; };

const DEMO_OTURUM = 'agrovia_demo_oturum';

export function AppProvider({ children }: { children: ReactNode }) {
  // Örnek modunda cihazdaki gerçek işletme adı gösterilmez ve değiştirilen ad cihaza yazılmaz (Sürüm 3.93)
  const [isletmeAdi, setI] = useState(() => (ornekModu ? 'Yeşilova Çiftliği' : store.get('farmName', supabase ? '' : 'Yeşilova Çiftliği')));
  // Tema ve yazı boyutu kişiseldir: her kullanıcı kendi seçer (Sürüm 3.38)
  const skin = useTercih<Skin>('skin', 'vadi', SKIN_LISTE);
  const yazi = useTercih<YaziBoyutu>('yazi', 'normal', YAZI_LISTE);
  const [gecmis, setGecmis] = useState<AyarDegisikligi[]>([]);
  const [oturumHazir, setHazir] = useState(!supabase);
  const [sifreGerekli, setSifreGerekli] = useState(!!sifreBaglantisi);
  const [gelis, setGelis] = useState<AppState['gelis']>(supabase && sifreBaglantisi ? 'bekliyor' : null);
  /** Bağlantıyla doğrulanan hesap: şifre yalnız onunki için değişir */
  const gelisKim = useRef<string>();
  const [oturum, setOturum] = useState<Oturum | null>(() => {
    if (supabase) return null;
    try { const v = sessionStorage.getItem(DEMO_OTURUM); return v ? JSON.parse(v) : null; } catch { return null; }
  });
  const [aktifToast, setToast] = useState<Toast | null>(null);
  const timer = useRef<number>();

  // Gerçek oturum: kayıtlı oturumu yükle ve değişiklikleri izle
  useEffect(() => {
    if (!supabase) return;
    const auth = supabase.auth;
    // Sürüm 4.94: internetsiz çıkış yarım kaldıysa önce o tamamlanır. Bağlantıyla açılan sayfada bu, istemci kurulmadan yapılmıştır (lib/supabase, 5.2)
    void acilisOturumu(auth).then((s) => {
      if (sifreBaglantisi && !gelisKim.current) {
        const dogru = !!s && !!sifreBaglantisi.erisim && s.access_token === sifreBaglantisi.erisim;
        if (dogru) gelisKim.current = s.user.id;
        setGelis(dogru ? 'dogrulandi' : 'gecersiz');
      }
      const e = s?.user.email;
      if (sifreIsaretli(s?.user)) setSifreGerekli(true);
      setOturum(e ? { eposta: e, demo: false, id: s?.user.id } : null);
      setHazir(true);
    });
    const { data: sub } = auth.onAuthStateChange((olay, s) => {
      if (olay === 'SIGNED_OUT') { void kopyalariSil(); void bildirimBirak(); } // başka sekmeden çıkış ya da kapatılan oturum
      if (cikisYarim()) { setOturum(null); return; }
      if (olay === 'PASSWORD_RECOVERY') { setSifreGerekli(true); if (sifreBaglantisi) { gelisKim.current = s?.user.id; setGelis('dogrulandi'); } }
      else if (gelisKim.current && s?.user.id !== gelisKim.current) setGelis((g) => (g === 'dogrulandi' ? 'gecersiz' : g)); // başka sekmede başka hesap açıldı
      // İşletme sahibinin açtığı personel hesabı: ilk girişte geçici şifre değiştirilir
      if (olay === 'SIGNED_IN' && sifreIsaretli(s?.user)) setSifreGerekli(true);
      setOturum((o) => (s?.user.email ? (o && o.eposta === s.user.email && o.id === s.user.id ? o : { eposta: s.user.email, demo: false, id: s.user.id }) : null));
      setHazir(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => { tercihKullanici(oturum && !oturum.demo && oturum.id ? oturum.id : null); }, [oturum]);

  // Sürüm 5.10: telefonda saklı işletme adı kişiye bağlıdır. Çıkış düğmesine basılmadan hesap değiştiyse ya da oturum kendiliğinden
  // kapandıysa önceki kişinin işletme adı görünmez; yeni kişininki verileriyle birlikte gelir
  useEffect(() => {
    if (!supabase || !oturumHazir) return;
    const kisi = oturum?.id ?? '';
    if (kisi) void bildirimSurdur(kisi).catch(() => undefined);
    if (store.get('farmKim', '') === kisi) return;
    store.set('farmKim', kisi); store.set('farmName', ''); setI('');
  }, [oturum, oturumHazir]);

  // Tasarım v2: tema öznitelikleri lib/gorunum.ts'de uygulanır. Hesaptaki eski tema tercihi okununca geçiş kuralı bir kez işler.
  // Tema (Ayarlar › Görünüm ve tema) hesaba kayıtlı tercihtir; seçilen tema <html> görünüm özniteliklerine çevrilir
  useEffect(() => { temaUygula(skin); }, [skin]);
  useEffect(() => { document.documentElement.setAttribute('data-yazi', yazi); }, [yazi]);

  const kayit = useCallback((alan: string, eski: string, yeni: string) => setGecmis((g) => [...g, { d: new Date(), alan, eski, yeni }]), []);
  const toast = useCallback((msg: string, undo?: () => void) => {
    window.clearTimeout(timer.current);
    setToast({ msg, undo, id: Date.now() });
    timer.current = window.setTimeout(() => setToast(null), 5000);
  }, []);

  const value = useMemo<AppState>(() => ({
    uygulamaAdi: MARKA.ad, slogan: MARKA.slogan, isletmeAdi,
    setIsletmeAdi: (b) => { kayit('İşletme adı', isletmeAdi, b); setI(b); if (!ornekModu) store.set('farmName', b); },
    isletmeAdiniYukle: (b) => { setI(b); if (!ornekModu) store.set('farmName', b); },
    skin, setSkin: (s) => { void tercihYaz('skin', s); },
    yazi, setYazi: (y) => { void tercihYaz('yazi', y); },
    gecmis, oturumHazir, oturum, sifreGerekli, gelis,
    girisYap: async (eposta, sifre, kalici, secildi) => {
      if (!supabase) {
        const o = { eposta, demo: true };
        setOturum(o);
        try { sessionStorage.setItem(DEMO_OTURUM, JSON.stringify(o)); } catch { /* yok say */ }
        return null;
      }
      await cikisBitsin();
      oturumKaliciAyarla(kalici, !!secildi);
      // "@" yoksa kullanıcı adıdır: e-posta, şifre doğruysa veritabanından alınır
      if (!eposta.includes('@')) {
        // Sürüm 4.14: "Mehmet.Yılmaz" → "mehmet.yilmaz" (kullanıcı adları Türkçe harfsiz, küçük harf)
        eposta = kadiOner(eposta) || eposta;
        const { data, error: e1 } = await supabase.rpc('kullanici_eposta', { p_kullanici: eposta, p_sifre: sifre });
        if (e1) return /Çok fazla/.test(e1.message) ? e1.message
          : /fetch|network|Failed/i.test(e1.message) ? 'İnternet bağlantısı yok gibi görünüyor.'
          : 'Kullanıcı adıyla giriş henüz açılmadı. Şimdilik e-posta adresinizle girin.';
        if (!data) return 'Kullanıcı adı veya şifre hatalı. Tekrar deneyin ya da e-postanızla girin.';
        eposta = data as string;
      }
      // Yarım kalmış çıkışın işareti yeni oturum için kalkar; giriş olmazsa geri konur (eski oturum geri gelmesin)
      const yarim = cikisYarim();
      cikisIsaretiSil();
      const { error } = await supabase.auth.signInWithPassword({ email: eposta, password: sifre });
      if (error && yarim) cikisIsaretiKoy();
      // Hata mesajı e-postanın kayıtlı olup olmadığını belli etmez (Bölüm 39.2)
      if (error) return /rate|too many/i.test(error.message)
        ? 'Çok fazla deneme yapıldı. Birkaç dakika bekleyip tekrar deneyin.'
        : /banned/i.test(error.message) ? 'Bu hesap pasifleştirilmiş. İşletme sahibiyle görüşün.'
        : 'E-posta / kullanıcı adı veya şifre hatalı. Tekrar deneyin ya da "Şifremi unuttum"u kullanın.';
      return null;
    },
    kayitOl: async (adSoyad, eposta, sifre) => {
      if (!supabase) return null;
      const { error } = await supabase.auth.signUp({ email: eposta.trim(), password: sifre,
        options: { data: { ad_soyad: adSoyad.trim(), aydinlatma_surum: AYDINLATMA_SURUM, kosul_surum: KOSUL_SURUM, onay_zamani: new Date().toISOString() }, emailRedirectTo: window.location.origin + '/' } });
      if (!error) return null; // adres zaten kayıtlıysa da aynı yanıt verilir (kayıtlı olup olmadığı belli edilmez)
      if (/not allowed|disabled/i.test(error.message)) return 'Yeni kayıt şu an kapalı. İşletme sahibiyle görüşün.';
      if (/rate|too many|security purposes/i.test(error.message)) return 'Çok sık deneme yapıldı. Birkaç dakika sonra tekrar deneyin.';
      if (/weak|short|length|password/i.test(error.message)) return 'Şifre çok zayıf. En az 8 karakter; harf ve rakam kullanın.';
      if (/invalid.*email|email.*invalid/i.test(error.message)) return 'Geçerli bir e-posta adresi yazın.';
      if (/fetch|network|Failed/i.test(error.message)) return 'İnternet bağlantısı yok gibi görünüyor.';
      return 'Kayıt yapılamadı: ' + error.message;
    },
    sifreSifirla: async (eposta) => {
      if (!supabase) return null;
      const { error } = await supabase.auth.resetPasswordForEmail(eposta, { redirectTo: uygulamaAdresi() + '/sifre-belirle' });
      if (error && /rate|too many/i.test(error.message)) return 'Çok sık istek gönderildi. Birkaç dakika sonra tekrar deneyin.';
      return null; // kayıtlı olup olmadığı belli edilmez
    },
    sifreBelirle: async (sifre) => {
      if (!supabase) return null;
      const { data: u } = await supabase.auth.getUser();
      if (gelis && (gelis !== 'dogrulandi' || !u.user || u.user.id !== gelisKim.current)) return 'Bağlantı doğrulanamadı; şifre değiştirilmedi. Yeni bağlantı isteyin.';
      const isaretli = sifreIsaretli(u.user);
      const { error } = await supabase.auth.updateUser(isaretli ? { password: sifre, data: { sifre_degistir: null } } : { password: sifre });
      // Sürüm 4.14: işaret app_metadata'da (kişi kendisi silemez); şifre gerçekten değişince veritabanı kaldırır, oturum yenilenir
      if (!error && isaretli) { await supabase.rpc('sifre_degisti').then(() => undefined, () => undefined); await supabase.auth.refreshSession().then(() => undefined, () => undefined); }
      if (error) return /weak|short|length/i.test(error.message) ? 'Şifre çok zayıf. En az 8 karakter, harf ve rakam kullanın.' : 'Şifre kaydedilemedi: ' + error.message;
      setSifreGerekli(false); setGelis(null); gelisKim.current = undefined;
      window.history.replaceState(null, '', '/');
      return null;
    },
    demoGiris: () => { const o = { eposta: 'ornek@agrovia', demo: true }; setOturum(o); try { sessionStorage.setItem(DEMO_OTURUM, JSON.stringify(o)); } catch { /* yok say */ } },
    cikisYap: () => {
      // Örnek modundan çıkış: işaret silinir ve giriş ekranı gerçek modda baştan yüklenir (cihazdaki gerçek oturum yerinde durur)
      if (ornekModu) { ornekModundanCik(); return; }
      // Sürüm 4.09: telefondaki veri kopyası da silinir (gönderilmemiş süt kayıtları hesaba bağlı olarak kalır, aynı kişi girince gönderilir)
      void kopyalariSil();
      void bildirimBirak();
      davetUnut();
      if (supabase) void cikisTamamla(supabase.auth, yonetimSitesi() ? 'local' : 'global'); // yönetim sitesinden çıkış çiftlik uygulamasını kapatmaz
      // Sıradaki kişi öncekinin işletme adını, ayar geçmişini ve bekleyen kayıt sayısını görmesin (Sürüm 4.94)
      bekleyenAyarla(0); sorunluAyarla(0);
      if (supabase) { setI(''); store.set('farmName', ''); setGecmis([]); setSifreGerekli(false); }
      setOturum(null); try { sessionStorage.removeItem(DEMO_OTURUM); } catch { /* yok say */ }
    },
    toast, aktifToast, toastKapat: () => setToast(null),
  }), [isletmeAdi, skin, yazi, gecmis, oturumHazir, oturum, sifreGerekli, gelis, aktifToast, kayit, toast]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
