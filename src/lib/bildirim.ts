/**
 * Telefona bildirim (web push; Sürüm 4.37). Ayrıntı: supabase/migrations/20270126000001_telefon_bildirim.sql ve
 * supabase/functions/bildirim. Bu dosya yalnız tarayıcı tarafıdır: izin, abonelik, plan yazma ve deneme bildirimi.
 * Gizli anahtar istemcide yoktur; açık anahtar sunucudan (push_acik_anahtar) okunur.
 */
import { supabase } from './supabase';

export const BILDIRIM_EK = 'Telefona bildirim için Supabase\'de 20270126000001_telefon_bildirim.sql dosyasının çalıştırılması ve "bildirim" sunucu işlevinin kurulması gerekiyor.';
const ACIK = 'agrovia_bildirim';
/** Bu telefonda bildirimi açan kişi (Sürüm 5.10): başka biri girince onun bildirimi gösterilmez */
const KIM = 'agrovia_bildirim_kim';

export type BildirimDestek = 'var' | 'yok' | 'ios-ekle';
/** Bu tarayıcı bildirimi destekliyor mu? iPhone'da yalnız ana ekrana eklenmiş uygulamada (iOS 16.4+) olur. */
export function bildirimDestek(): BildirimDestek {
  if (typeof window === 'undefined') return 'yok';
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const ekli = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return ios && !ekli ? 'ios-ekle' : 'yok';
  return 'var';
}

/** Bu cihazda bildirim açık mı (izin verildi ve kullanıcı açtı) */
export function bildirimAcikMi(): boolean {
  try { return localStorage.getItem(ACIK) === '1' && typeof Notification !== 'undefined' && Notification.permission === 'granted'; } catch { return false; }
}
const isaretle = (v: boolean) => { try { if (v) localStorage.setItem(ACIK, '1'); else localStorage.removeItem(ACIK); } catch { /* yok say */ } };

const kimdi = () => { try { return localStorage.getItem(KIM) ?? ''; } catch { return ''; } };
const kimYaz = (k: string) => { try { if (k) localStorage.setItem(KIM, k); else localStorage.removeItem(KIM); } catch { /* yok say */ } };

/** Açma, bırakma ve sürdürme sırayla yapılır: geç biten açma, çıkıştan sonra aboneliği geri getirmesin */
let sira: Promise<unknown> = Promise.resolve();
const sirayla = <T,>(is: () => Promise<T>): Promise<T> => { const p = sira.then(is, is); sira = p.catch(() => undefined); return p; };

/**
 * Çıkışta bu telefonun aboneliği kapatılır ve duran bildirimler kaldırılır (Sürüm 5.10): ortak telefonda önceki kişinin bildirimi sonra
 * girene görünmez. İnternet gerekmez; kapanan adresi sunucu ilk gönderimde kendisi siler. Aynı kişi yeniden girince kendiliğinden açılır.
 */
export const bildirimBirak = () => sirayla(async () => {
  isaretle(false);
  const r = await navigator.serviceWorker?.getRegistration().catch(() => undefined);
  await r?.getNotifications?.().then((L) => L.forEach((n) => n.close()), () => undefined);
  // İnternetsiz kapatılamazsa sonraki girişte yeniden denenir (bildirimSurdur)
  await r?.pushManager?.getSubscription().then((a) => a?.unsubscribe(), () => undefined).catch(() => undefined);
});

/** Bu telefondaki abonelik bu hesapta mı kayıtlı (5.10 öncesinde kişi yazılmıyordu)? null: sunucu cevap vermedi */
async function abonelikBenim(): Promise<boolean | null> {
  const abone = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription().catch(() => null);
  const { data, error } = await supabase!.from('push_abonelik').select('id').eq('endpoint', abone?.endpoint ?? '').limit(1);
  return error ? null : !!data?.length;
}

/** Giriş yapılınca: bildirimi açan aynı kişiyse sürer, başkasıysa (ya da çıkışta kapatılamadıysa) eski abonelik kapatılır */
export async function bildirimSurdur(uid: string, ara = 5000): Promise<void> {
  if (!supabase || bildirimDestek() !== 'var' || Notification.permission !== 'granted') return;
  if (bildirimAcikMi() && !kimdi()) {
    let benim = await abonelikBenim();
    for (let i = 0; benim === null && i < 3; i++) { await new Promise((c) => setTimeout(c, ara)); benim = await abonelikBenim(); }
    if (benim === null) return; // bilinmiyor: asıl sahibinin bildirimi kapatılmaz, sonraki açılışta yeniden bakılır
    if (benim) kimYaz(uid);
  }
  if (bildirimAcikMi() && kimdi() === uid) return;
  await bildirimBirak();
  if (kimdi() === uid) await sirayla(() => ac(uid));
}

const b64uBayt = (s: string) => {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
};
const baytB64u = (b: ArrayBuffer | null) => (b ? btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : '');

async function kayit(): Promise<ServiceWorkerRegistration> {
  const r = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register('/sw.js'));
  return navigator.serviceWorker.ready.then(() => r);
}

/** Bildirimi açar: izin ister, aboneliği sunucuya yazar. Hata varsa Türkçe açıklama döner. */
export async function bildirimAc(): Promise<string | null> {
  if (bildirimDestek() !== 'var') return 'Bu tarayıcı bildirimi desteklemiyor.';
  if (!supabase) return 'Bildirim yalnız gerçek hesapta çalışır (deneme modunda değil).';
  const izin = await Notification.requestPermission();
  if (izin !== 'granted') return izin === 'denied' ? 'Bildirim izni kapalı. Telefonun ayarlarından bu site için bildirimlere izin verin.' : 'Bildirim izni verilmedi.';
  return sirayla(() => ac());
}
/** İzin alındıktan sonrası. beklenen: kendiliğinden sürdürülüyorsa yalnız bu kişi için */
async function ac(beklenen?: string): Promise<string | null> {
  if (!supabase) return null;
  // Sunucu anahtarı ilk kez kuruluyorsa önce hazırlanır
  let ak = await supabase.rpc('push_acik_anahtar');
  if (ak.error) return /push_acik_anahtar/.test(ak.error.message) ? BILDIRIM_EK : 'Bildirim açılamadı: ' + ak.error.message;
  if (!ak.data) {
    await supabase.functions.invoke('bildirim', { body: {} }).catch(() => undefined);
    ak = await supabase.rpc('push_acik_anahtar');
    if (!ak.data) return BILDIRIM_EK;
  }
  try {
    const r = await kayit();
    let abone = await r.pushManager.getSubscription();
    const anahtar = b64uBayt(String(ak.data));
    if (abone && baytB64u(abone.options.applicationServerKey) !== String(ak.data)) { await abone.unsubscribe(); abone = null; }
    abone ??= await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: anahtar });
    const j = abone.toJSON();
    const { error } = await supabase.from('push_abonelik').upsert({
      endpoint: abone.endpoint, p256dh: j.keys?.p256dh, auth: j.keys?.auth, cihaz: navigator.userAgent.slice(0, 120),
    }, { onConflict: 'endpoint' });
    if (error) { await abone.unsubscribe(); return 'Bildirim açılamadı: ' + error.message; }
    const { data: o } = await supabase.auth.getSession();
    if (!o.session || (beklenen && o.session.user.id !== beklenen)) { await abone.unsubscribe(); return 'Oturum kapandı. Yeniden giriş yapın.'; }
    kimYaz(o.session.user.id);
    isaretle(true);
    return null;
  } catch (e) {
    return 'Bildirim açılamadı: ' + (e instanceof Error ? e.message : String(e));
  }
}

/** Bu cihazda bildirimi kapatır (abonelik silinir; başka telefonlar etkilenmez) */
export async function bildirimKapat(): Promise<string | null> {
  try {
    const r = await navigator.serviceWorker.getRegistration();
    const abone = await r?.pushManager.getSubscription();
    if (abone) {
      // Sürüm 4.69: sunucudaki kayıt silinemezse "kapatıldı" denmez (telefon bildirim almaya devam ederdi)
      const sil = await supabase?.from('push_abonelik').delete().eq('endpoint', abone.endpoint);
      if (sil?.error) return 'Kapatılamadı: sunucuya ulaşılamadı. İnternet bağlantısını kontrol edip yeniden deneyin.';
      await abone.unsubscribe();
    }
    const kalan = await supabase?.from('push_abonelik').select('id', { count: 'exact', head: true });
    isaretle(false); kimYaz('');
    if (kalan && !kalan.error && !kalan.count) await supabase?.rpc('push_kapat');
    return null;
  } catch (e) {
    return 'Kapatılamadı: ' + (e instanceof Error ? e.message : String(e));
  }
}

/** Sunucudan bu hesabın telefonlarına deneme bildirimi gönderir */
export async function denemeBildirimi(): Promise<string | null> {
  if (!supabase) return 'Bildirim yalnız gerçek hesapta çalışır.';
  const { data, error } = await supabase.functions.invoke('bildirim', { body: { deneme: true } });
  if (error) return 'Deneme bildirimi gönderilemedi. Birkaç dakika sonra yeniden deneyin.';
  const d = data as { tamam?: number; toplam?: number; hata?: string };
  if (d.hata) return d.hata;
  return d.tamam ? null : 'Deneme bildirimi telefona ulaştırılamadı.';
}

/** Önümüzdeki günlerin bildirim planını sunucuya yazar (aynı plan tekrar yazılmaz) */
let sonPlan = '';
export async function planYaz(farmId: string, plan: unknown[]): Promise<void> {
  if (!supabase || !bildirimAcikMi()) return;
  const k = farmId + JSON.stringify(plan);
  if (k === sonPlan) return;
  const { error } = await supabase.rpc('push_plan_yaz', { p_farm: farmId, p_plan: plan });
  if (!error) sonPlan = k;
}

/**
 * Sürüm 4.52: işletmedeki bildirimi açık herkesin planını yazar (sahip/yönetici yönetici planını, personel personel planını alır).
 * Bu telefonda bildirim kapalı olsa da çalışır; 66. dosya çalıştırılmamışsa eski yönteme (yalnız kendi planı) düşer.
 */
let sonIsletme = '';
export async function isletmePlaniYaz(farmId: string, yonetici: unknown[], personel: unknown[], kendi: unknown[]): Promise<void> {
  if (!supabase) return;
  const k = farmId + JSON.stringify([yonetici, personel]);
  if (k === sonIsletme) return;
  const { error } = await supabase.rpc('push_plan_yaz_isletme', { p_farm: farmId, p_yonetici: yonetici, p_personel: personel });
  if (!error) { sonIsletme = k; return; }
  await planYaz(farmId, kendi);
}
