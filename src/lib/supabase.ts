import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { baglantidaCikisiBitir, cikisYarim } from './cikis';
import { cevrimdisiIsaretle, cevrimiciIsaretle, yoklamaAyarla } from './baglanti';

/**
 * Supabase bağlantısı. Adres ve herkese açık (anon/publishable) anahtar barındırma panelindeki ortam değişkenlerinden okunur;
 * service-role/secret anahtar istemciye asla konmaz. Değişkenler yoksa site örnek verilerle "deneme modu"nda çalışır.
 * Gerçek sitede de "örnek modu"nda (aşağıda) istemci kurulmaz; ekranlar demoMode ile örnek verilere geçer.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** "Bu cihazda oturumum açık kalsın" kapalıysa oturum sekme kapanınca biter (sessionStorage), açıksa kalıcıdır (Bölüm 39.2). */
const KALICI = 'agrovia_kalici';
/** Sürüm 4.50 (rapor 6, H9): kullanıcı girişte anahtarı kendisi değiştirdiyse işaretlenir; o zaman seçimine dokunulmaz */
const SECIM = 'agrovia_kalici_secim';
export function oturumKaliciAyarla(kalici: boolean, secildi = false) {
  try { localStorage.setItem(KALICI, kalici ? '1' : '0'); if (secildi) localStorage.setItem(SECIM, '1'); else localStorage.removeItem(SECIM); } catch { /* yok say */ }
}
/** Girişteki "oturumum açık kalsın" anahtarının başlangıcı: bu cihazdaki son seçim; hiç giriş yapılmadıysa açık */
export function girisKaliciVarsayilan(): boolean { try { return localStorage.getItem(KALICI) !== '0'; } catch { return true; } }
/**
 * Sürüm 4.50 (H9): kooperatif süt toplayıcısı (ortak telefon olabilir) girişte anahtara dokunmadıysa oturum yalnız bu sekmede tutulur:
 * kayıtlı oturum localStorage'dan sessionStorage'a taşınır, bir sonraki girişte anahtar kapalı gelir. Toplayıcı açarsa seçimi korunur.
 * Dönen: taşındı mı.
 */
export function toplayiciOturumuSekmeyeTasi(): boolean {
  try {
    if (localStorage.getItem(KALICI) === '0' || localStorage.getItem(SECIM) === '1') return false;
    const L = Object.keys(localStorage).filter((k) => /^sb-.+-auth-token/.test(k));
    L.forEach((k) => { const v = localStorage.getItem(k); if (v != null) sessionStorage.setItem(k, v); });
    localStorage.setItem(KALICI, '0');
    L.forEach((k) => localStorage.removeItem(k));
    return true;
  } catch { return false; }
}
const depo = () => { try { return localStorage.getItem(KALICI) === '0' ? sessionStorage : localStorage; } catch { return undefined; } };
let okunmaz = false;
const storage = {
  getItem: (k: string) => { try { return okunmaz && !/-code-verifier$/.test(k) ? null : depo()?.getItem(k) ?? null; } catch { return null; } },
  setItem: (k: string, v: string) => { try { depo()?.setItem(k, v); if (okunmaz && !/-code-verifier$/.test(k) && depo()?.getItem(k) === v) okunmaz = false; } catch { /* yok say */ } },
  removeItem: (k: string) => { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch { /* yok say */ } },
};

/** Sunucu adresi ve anahtarı tanımlı mı (gerçek site). Değilse site baştan sona deneme modundadır. */
export const sunucuVar = !!(url && anon);

/**
 * Örnek modu (Sürüm 3.93): gerçek sitede girişteki "Örnek verilerle incele" bu sekmeyi sunucuya hiç bağlanmadan,
 * örnek verilerle açar. İşaret yalnız bu sekmede (sessionStorage) tutulur; sekme kapanınca biter. Cihazdaki gerçek
 * oturuma dokunulmaz: örnek modundan çıkınca kayıtlı oturum aynen geri gelir. E-postadaki davet / şifre yenileme /
 * onay bağlantısıyla açılan sayfa her zaman gerçek modda açılır.
 */
const ORNEK = 'agrovia_ornek';
/** Örnek modunda girişte kurulan oturum (AppContext deneme oturumuyla aynı anahtar) */
const ORNEK_OTURUM = 'agrovia_demo_oturum';
const epostaBaglantisi = typeof window !== 'undefined' && /(^|[#?&])(access_token|code|type|error_description)=/.test(window.location.hash + '&' + window.location.search);
/** Sürüm 4.44: tanıtım sitesindeki "Önce örnekle dene" düğmesi /ornek (çiftlik) veya /ornek/kooperatif adresini açar;
 *  sekme doğrudan örnek modunda, giriş ekranı görünmeden açılır ve adres / veya /kooperatif olur. */
function ornekAdresi(): '/' | '/kooperatif' | null {
  if (typeof window === 'undefined') return null;
  const p = window.location.pathname.replace(/\/+$/, '');
  return p === '/ornek' ? '/' : p === '/ornek/kooperatif' ? '/kooperatif' : null;
}
function ornekOku(): boolean {
  if (typeof window === 'undefined') return false;
  const adres = ornekAdresi();
  if (adres) {
    try {
      if (sunucuVar) sessionStorage.setItem(ORNEK, '1');
      sessionStorage.setItem(ORNEK_OTURUM, JSON.stringify({ eposta: 'ornek@agrovia', demo: true }));
    } catch { /* izin yoksa giriş ekranı açılır */ }
    window.history.replaceState(null, '', adres);
  }
  if (!sunucuVar) return false;
  try {
    if (epostaBaglantisi) { sessionStorage.removeItem(ORNEK); sessionStorage.removeItem(ORNEK_OTURUM); return false; }
    return sessionStorage.getItem(ORNEK) === '1';
  } catch { return false; }
}
export const ornekModu = ornekOku();

/** Örnek modunda açılabilen ekranlar: çiftlik, kooperatif yönetimi ve sütçünün ekranı */
export type OrnekHedef = '/' | '/kooperatif' | '/kooperatif?milk=1';
/** Örnek moduna girer ve hedef sayfayı baştan yükler. Tarayıcı izin vermezse false döner (sayfa değişmez). */
export function ornekModunaGir(hedef: OrnekHedef): boolean {
  try {
    sessionStorage.setItem(ORNEK, '1');
    sessionStorage.setItem(ORNEK_OTURUM, JSON.stringify({ eposta: 'ornek@agrovia', demo: true }));
    if (sessionStorage.getItem(ORNEK) !== '1') return false;
  } catch { return false; }
  window.location.assign(hedef);
  return true;
}
export type OrnekCikis = '/giris' | '/kayit' | '/yonetim/giris' | '/hosgeldiniz' | '/basla' | '/davet';
/** Örnek modundan çıkar ve hedef sayfayı (varsayılan: giriş ekranı) gerçek modda baştan yükler */
export function ornekModundanCik(hedef: OrnekCikis = '/giris') {
  try { sessionStorage.removeItem(ORNEK); sessionStorage.removeItem(ORNEK_OTURUM); } catch { /* yok say */ }
  window.location.assign(hedef);
}

/**
 * Sürüm 4.09: sunucuya giden her istek bağlantı durumunu da günceller. İstek ağ hatasıyla düşerse uygulama "Çevrimdışı" olur
 * (üst çubuk), cevap gelirse "Çevrimiçi". Kullanıcının iptal ettiği istekler sayılmaz.
 */
const agFetch: typeof fetch = async (girdi, ayar) => {
  try {
    const r = await fetch(girdi, ayar);
    cevrimiciIsaretle();
    return r;
  } catch (e) {
    if (!ayar?.signal?.aborted) cevrimdisiIsaretle();
    throw e;
  }
};

if (sunucuVar && !ornekModu && epostaBaglantisi) baglantidaCikisiBitir((erisim) => {
  void fetch(`${url}/auth/v1/logout?scope=local`, { method: 'POST', headers: { apikey: anon as string, Authorization: `Bearer ${erisim}` } }).catch(() => undefined);
});
/** Eski oturum telefondan silinemediyse bu sayfada hiç okunmaz; yeni oturum yazılınca okunur */
okunmaz = !!epostaBaglantisi && cikisYarim();
/**
 * Davet ya da şifre yenileme bağlantısı (Sürüm 5.2). Adreste "type=recovery" yazması kanıt değildir; şifre formu ancak açılan oturum bağlantının
 * kendi erişim anahtarıyla kurulduysa gösterilir. Adres, istemci onu okuyup silmeden önce yakalanır. null: böyle bir bağlantı yok
 */
export const sifreBaglantisi = ((): { erisim: string | null } | null => {
  if (typeof window === 'undefined') return null;
  const p = [window.location.hash.replace(/^#/, ''), window.location.search].map((x) => new URLSearchParams(x));
  return p.some((x) => /^(invite|recovery)$/.test(x.get('type') ?? '')) ? { erisim: p.map((x) => x.get('access_token')).find(Boolean) ?? null } : null;
})();

export const supabase: SupabaseClient | null = sunucuVar && !ornekModu
  ? createClient(url as string, anon as string, { auth: { storage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }, global: { fetch: agFetch } })
  : null;
if (supabase) yoklamaAyarla(url as string, anon as string, (g, a) => fetch(g, a));
export const demoMode = !supabase;
