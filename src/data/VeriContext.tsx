import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { RefreshCw, TriangleAlert, UserX } from 'lucide-react';
import { BaglantiYok, demoGunIlerle, demoVeri, supabaseVeri, UyelikYok, YetkiHatasi, type Veri } from './kaynak';
import { useApp } from '../state/AppContext';
import { supabase } from '../lib/supabase';
import { AG_MESAJI, yazici, type Yazici } from './yaz';
import { agHatasiMi, baglantiDurumu, cevrimdisiIsaretle, gonderiliyorAyarla, internetGelince, sahipsizAyarla } from '../lib/baglanti';
import { sonYukleme } from '../lib/sonYukleme';
import { tekrarci } from '../lib/tekrar';
import { KOPYA_GUN, kopyaNesli, kopyaSil, kopyaOku, kopyaYaz } from '../lib/kopya';
import { SAHIP_YOK, YER_YOK, bekleyenEkle, bekleyenleriGonder, bekleyenleriUygula, bekleyenler, bekleyenSayisiniGuncelle, yereldeUygula, type BekleyenIslem } from './bekleyen';
import { diffDays, isoD, today } from '../lib/format';
import { ukonGuncelle } from '../lib/ukon';
import { useCanli } from './canli';
import { SayfaIskeleti } from '../components/SayfaIskeleti';

/** Uygulamaya bu kadar süre sonra dönülünce veriler sessizce tazelenir (başka kullanıcıların kayıtları da gelir) */
const TAZELE_MS = 5 * 60_000;

/** kopyaZamani: internet yokken telefondaki kopya gösteriliyorsa kopyanın alındığı an (Sürüm 4.09) */
interface VeriDurumu { veri: Veri; yenile: () => void; isletmeAdiDegistir: (ad: string) => Promise<string | null>; yaz: Yazici; kopyaZamani: number | null; /** bekleyen süt kayıtlarını şimdi göndermeyi dener (Sürüm 4.92) */ bekleyenleriDene: (zorla?: boolean) => Promise<void> }
const Ctx = createContext<VeriDurumu | null>(null);
export const useVeri = () => { const c = useContext(Ctx); if (!c) throw new Error('VeriProvider eksik'); return c; };

/** Oturum açıldıktan sonra verileri yükler; yükleniyor / hata / yetkisiz durumlarını gösterir (Bölüm 4.7). */
/** kurulum: hesabın işletmesi yoksa gösterilecek kurulum ekranı (Sürüm 4.47: sayfa dışarıdan verilir, veri katmanı sayfalara bağımlı olmasın) */
export function VeriProvider({ children, kurulum }: { children: ReactNode; kurulum: (kuruldu: () => void) => ReactNode }) {
  const app = useApp();
  const [veri, setVeri] = useState<Veri | null>(null);
  const [hata, setHata] = useState<{ msg: string; yetki: boolean; uyelik?: boolean } | null>(null);
  const [say, setSay] = useState(0);
  const yenile = useCallback(() => setSay((n) => n + 1), []);
  const yuklenen = useRef({ gun: isoD(today()), zaman: Date.now() });
  const [kopyaZamani, setKopyaZamani] = useState<number | null>(null);
  // Telefondaki kopya ve bekleyen kayıtlar kullanıcıya özeldir
  const kim = app.oturum?.id ?? '';
  const farmRef = useRef('');
  const yukleme = useRef(sonYukleme<Veri>()).current;

  /** Sunucudan yükler: kopyayı yeniler, henüz gönderilmemiş süt kayıtlarını ekrana ekler (Sürüm 4.09) */
  const sunucudan = useCallback(async () => {
    const no = yukleme.basla(); // istek yola çıkmadan: sıra, sunucunun okuduğu ana göre
    const nesil = await kopyaNesli();
    let v: Veri;
    try { v = await supabaseVeri(); } catch (e) {
      // Sürüm 4.94: işletmeden çıkarılan ya da hesabı kapatılan kişinin telefonunda eski veriler kalmaz (bekleyen süt kayıtları durur)
      if (e instanceof UyelikYok || e instanceof YetkiHatasi) await kopyaSil(kim, nesil);
      throw e;
    }
    // Başka sekmede hesap değiştiyse gelen veri bu kişinin değildir: ne saklanır ne gösterilir (Sürüm 5.1)
    if (kim && v.benId !== kim) throw new Error('Bu telefonda başka bir hesapla giriş yapılmış. Sayfayı yenileyin.');
    // Sürüm 5.10: daha yeni bir yükleme önce bittiyse bu cevap eskidir; ne saklanır ne gösterilir
    const s = yukleme.bitti(no, v);
    v = s.veri;
    farmRef.current = v.isletme.id;
    if (s.guncel) void kopyaYaz(kim, v, nesil);
    setKopyaZamani(null);
    const L = bekleyenler(kim, v.isletme.id);
    bekleyenSayisiniGuncelle(kim, v.isletme.id);
    return L.length ? bekleyenleriUygula(v, L) : v;
  }, [kim, yukleme]);

  const sunucudanRef = useRef(sunucudan);
  sunucudanRef.current = sunucudan;

  // Sürüm 5.5: bekleyen kayıt kaldıysa (kilit verilmedi, başka pencere meşguldü) bağlantı değişmesi beklenmeden artan aralıkla yeniden denenir
  const tekrar = useRef<ReturnType<typeof tekrarci> | null>(null);
  const esitleRef = useRef<(kacinci: number) => void>(() => undefined);
  useEffect(() => {
    const t = tekrarci((n) => { if (baglantiDurumu().cevrimici) esitleRef.current(n); }); // bağlantı yoksa gelince internetGelince dener
    tekrar.current = t;
    return () => { t.kapat(); if (tekrar.current === t) tekrar.current = null; };
  }, [kim]);

  /** Bekleyen süt kayıtlarını gönderir, sonra verileri tazeler. sessiz: kendiliğinden tekrar; aynı uyarı yeniden gösterilmez. zorla: bekleyen.ts */
  const sonUyari = useRef('');
  const esitle = useCallback(async (sessiz = false, zorla = false) => {
    const farm = farmRef.current;
    if (!supabase || !farm) return;
    let giden = 0;
    if (bekleyenler(kim, farm).length) {
      const t = tekrar.current;
      gonderiliyorAyarla(true);
      const s = await bekleyenleriGonder(kim, farm, supabaseVeri, zorla);
      gonderiliyorAyarla(false);
      giden = s?.gonderilen ?? 0;
      if (bekleyenler(kim, farm).length) t?.kur(); else t?.birak();
      const dur = s?.hatalar.find((x) => x === YER_YOK || x === SAHIP_YOK);
      if (s) sahipsizAyarla(dur === SAHIP_YOK);
      const uyari = dur ?? (s?.hatalar.length ? `${s.hatalar.length} süt kaydı gönderilemedi, telefonda saklanıyor. Süt sayfasından bakın.` : ''), ayni = uyari === sonUyari.current;
      if (s) sonUyari.current = uyari;
      if (uyari) { if (!sessiz || !ayni) app.toast(uyari); }
      else if (s?.gonderilen) app.toast(s.gonderilen === 1 ? 'İnternet geldi: bekleyen süt kaydı gönderildi' : `İnternet geldi: bekleyen ${s.gonderilen} süt kaydı gönderildi`);
    }
    if (sessiz && !giden) return;
    try { setVeri(await sunucudan()); yuklenen.current = { gun: isoD(today()), zaman: Date.now() }; } catch { /* yine yok */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kim, sunucudan]);
  esitleRef.current = () => { void esitle(true); };

  useEffect(() => {
    let iptal = false;
    setHata(null);
    if (!supabase) { setVeri(demoVeri(app.isletmeAdi)); return; }
    sunucudan()
      .then((v) => {
        if (iptal) return;
        setVeri(v); yuklenen.current = { gun: isoD(today()), zaman: Date.now() }; app.isletmeAdiniYukle(v.isletme.ad);
        if (bekleyenler(kim, v.isletme.id).length && baglantiDurumu().cevrimici) void esitle();
      })
      .catch(async (e: Error) => {
        if (iptal) return;
        if (e instanceof BaglantiYok || agHatasiMi(e)) {
          // İnternet yok: telefondaki son kopya açılır
          cevrimdisiIsaretle();
          const k = kim ? await kopyaOku<Veri>(kim) : null;
          if (iptal) return;
          if (k === 'eski') {
            setHata({ msg: `İnternet bağlantısı yok ve telefondaki veriler ${KOPYA_GUN} günden eski. Güvenlik için açılmıyor; internete bağlanınca kendiliğinden yüklenecek. Gönderilmemiş süt kayıtlarınız telefonda duruyor.`, yetki: false });
            return;
          }
          if (k) {
            farmRef.current = k.veri.isletme.id;
            bekleyenSayisiniGuncelle(kim, k.veri.isletme.id);
            setVeri(await bekleyenleriUygula(k.veri, bekleyenler(kim, k.veri.isletme.id)));
            setKopyaZamani(k.zaman); app.isletmeAdiniYukle(k.veri.isletme.ad);
            return;
          }
          setHata({ msg: 'İnternet bağlantısı yok ve bu telefonda daha önce yüklenmiş veri bulunamadı. İnternete bağlanınca kendiliğinden yüklenecek.', yetki: false });
          return;
        }
        setHata({ msg: e.message, yetki: e instanceof YetkiHatasi, uyelik: e instanceof UyelikYok });
      });
    return () => { iptal = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [say]);

  // İnternet geri gelince: veri hiç yüklenemediyse baştan yüklenir, yüklendiyse bekleyenler gönderilip tazelenir
  const hataRef = useRef(hata);
  hataRef.current = hata;
  useEffect(() => internetGelince(() => { if (hataRef.current) yenile(); else void esitle(); }), [esitle, yenile]);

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
      sunucudanRef.current().then((v) => setVeri(v), () => undefined);
    };
    const donus = () => kontrol(true);
    document.addEventListener('visibilitychange', donus);
    window.addEventListener('focus', donus);
    const t = window.setInterval(() => kontrol(false), 60_000);
    return () => { document.removeEventListener('visibilitychange', donus); window.removeEventListener('focus', donus); window.clearInterval(t); };
  }, []);

  const yaz = useMemo(() => {
    if (!veri) return null;
    const y = yazici(veri, (x) => setVeri((v) => (typeof x === "function" ? (v ? x(v) : v) : x)), async (sessiz) => {
      // Sürüm 4.92: kayıt yazıldı ama ekran yenilenemediyse "kaydedilemedi" denmez; kısa süre sonra kendiliğinden bir kez daha denenir
      try { setVeri(await sunucudan()); } catch (e) {
        if (!sessiz) window.setTimeout(() => app.toast('Kayıt yazıldı, ekran henüz yenilenemedi. Aynı kaydı yeniden girmeyin.'), 80);
        window.setTimeout(() => { sunucudanRef.current().then((v) => setVeri(v), () => undefined); }, 6000);
        throw e;
      }
    });
    if (veri.kaynak !== 'supabase' || !supabase) return y;
    // Sürüm 4.09: süt kaydı internet yokken telefonda saklanır, ekranda hemen görünür, internet gelince gönderilir
    const sakla = async (op: BekleyenIslem) => {
      const r = await yereldeUygula(veri, op);
      if (r.hata) return r.hata;
      if (!bekleyenEkle(kim, veri.isletme.id, op)) {
        return 'Kayıt telefona yazılamadı. Bu ekranı kapatmadan boş alanı ve tarayıcı izinlerini kontrol edin veya internet gelince tekrar deneyin.';
      }
      setVeri((v) => (v ? r.veri : v));
      // Bağlantı varken de saklanabilir (sunucu kaydı geri aldı; Sürüm 5.3): bağlantı değişmesi beklenmeden az sonra yeniden gönderilir
      const acik = baglantiDurumu().cevrimici;
      window.setTimeout(() => app.toast(acik ? 'Kayıt şu an gönderilemedi: telefonda saklandı, az sonra kendiliğinden yeniden gönderilecek' : 'İnternet yok: kayıt telefonda saklandı, internet gelince kendiliğinden gönderilecek'), 80);
      if (acik) tekrar.current?.kur(true);
      return null;
    };
    return {
      ...y,
      async sutKaydet(g: Parameters<Yazici['sutKaydet']>[0]) {
        if (!baglantiDurumu().cevrimici) return sakla({ tur: 'sut', g });
        const r = await y.sutKaydet(g);
        return r === AG_MESAJI ? sakla({ tur: 'sut', g }) : r;
      },
      async inekSutKaydet(g: Parameters<Yazici['inekSutKaydet']>[0]) {
        if (!baglantiDurumu().cevrimici) return sakla({ tur: 'inekSut', g });
        const r = await y.inekSutKaydet(g);
        return r === AG_MESAJI ? sakla({ tur: 'inekSut', g }) : r;
      },
      // Sürüm 5.22: silme telefonda bekletilmez; bekleyen kayıt silinen günü geri getirmesin
      async sutSil(tarih: Date, gorulen: number) {
        if (!baglantiDurumu().cevrimici) return 'Kayıt silmek için internet gerekir. İnternet gelince tekrar deneyin.';
        if (bekleyenler(kim, veri.isletme.id).some((b) => isoD(b.g.tarih) === isoD(tarih))) return 'Bu günün telefonda bekleyen süt kaydı var. Önce gönderilmesini bekleyin, sonra silin.';
        return y.sutSil(tarih, gorulen);
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [veri, sunucudan]);

  // Canlı ekran (Sürüm 3.90): aynı çiftliğin başka kullanıcısı veya kooperatif (süt, yem fiyatı) bir kayıt yazınca
  // veriler sessizce yeniden yüklenir; art arda gelen değişiklikler tek yüklemede toplanır.
  const canliFarm = veri?.kaynak === 'supabase' ? veri.isletme.id : undefined;
  const ff = canliFarm ? `farm_id=eq.${canliFarm}` : undefined;
  useCanli('ciftlik', ['milk_deliveries', 'milk_days', 'coop_ledger', 'price_entries', 'animals', 'treatments', 'tasks'].map((tablo) => ({ tablo, filtre: ff })),
    () => { sunucudan().then((v) => { setVeri(v); yuklenen.current = { gun: isoD(today()), zaman: Date.now() }; }, () => undefined); }, !!canliFarm, 1500);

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
      const { data, error } = await supabase.from('farms').update({ ad }).eq('id', veri.isletme.id).select('id');
      if (error || !data?.length) return 'Ad kaydedilemedi: yalnız işletme sahibi değiştirebilir.';
      setVeri({ ...veri, isletme: { ...veri.isletme, ad } });
    }
    app.setIsletmeAdi(ad);
    return null;
  };

  // Sürüm 4.20: yavrusu sürüde kayıtlı dişiler "İnek" sayılsın (doğum kaydı girilmemiş olsa da)
  const gorunen = useMemo(() => {
    if (!veri) return null;
    const anneler = new Set(veri.hayvanlar.map((a) => a.anne).filter(Boolean) as string[]);
    if (!veri.hayvanlar.some((a) => !!a.yavruVar !== anneler.has(a.id))) return veri;
    return { ...veri, hayvanlar: veri.hayvanlar.map((a) => (!!a.yavruVar === anneler.has(a.id) ? a : { ...a, yavruVar: anneler.has(a.id) })) };
  }, [veri]);

  if (hata?.uyelik) return <>{kurulum(yenile)}</>;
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
  if (!veri || !yaz) return <SayfaIskeleti />;
  return <Ctx.Provider value={{ veri: gorunen ?? veri, yenile, isletmeAdiDegistir, yaz, kopyaZamani, bekleyenleriDene: (zorla) => esitle(false, zorla) }}>{children}</Ctx.Provider>;
}
