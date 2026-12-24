/** Ortak telefonda bildirim (Sürüm 5.10): çıkan kişinin bildirimi sonra girene gelmez */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mapDepo } from '../data/sahteDepo';

const s = vi.hoisted(() => ({ uid: '' as string, kayit: new Map<string, string>(), hata: false }));
vi.mock('./supabase', () => ({ supabase: {
  rpc: async () => ({ data: 'QUJD', error: null }),
  auth: { getSession: async () => ({ data: { session: s.uid ? { user: { id: s.uid } } : null } }) },
  from: () => ({
    upsert: async (x: { endpoint: string }) => { if (!s.uid) return { error: { message: 'oturum yok' } }; s.kayit.set(x.endpoint, s.uid); return { error: null }; },
    select: () => ({ eq: (_: string, e: string) => ({ limit: async () => (s.hata ? { data: null, error: { message: 'x' } } : { data: s.kayit.get(e) === s.uid ? [{ id: 1 }] : [], error: null }) }) }),
  }),
} }));
import { bildirimAc, bildirimAcikMi, bildirimBirak, bildirimSurdur } from './bildirim';

const T = { abone: null as null | { endpoint: string }, no: 0, duran: 0 };
const bellek = new Map<string, string>();
beforeEach(() => {
  T.abone = null; T.duran = 1; s.kayit.clear(); s.hata = false; bellek.clear();
  const pm = { getSubscription: async () => T.abone, subscribe: async () => {
    const a = { endpoint: 'e' + ++T.no, options: { applicationServerKey: new TextEncoder().encode('ABC').buffer }, toJSON: () => ({ keys: {} }), unsubscribe: async () => { T.abone = null; return true; } };
    T.abone = a; return a; } };
  const r = { pushManager: pm, getNotifications: async () => [{ close: () => { T.duran--; } }] };
  vi.stubGlobal('localStorage', mapDepo(bellek));
  vi.stubGlobal('window', { PushManager: 1, Notification: 1, matchMedia: () => ({ matches: false }) });
  vi.stubGlobal('Notification', { permission: 'granted', requestPermission: async () => 'granted' });
  vi.stubGlobal('navigator', { userAgent: 'x', serviceWorker: { getRegistration: async () => r, ready: Promise.resolve(r) } });
});

describe('ortak telefonda bildirim', () => {
  it('[hata tekrarı] A çıkıp B girince telefonda A adına abonelik ve duran bildirim kalmaz; A dönünce kendiliğinden açılır', async () => {
    s.uid = 'A'; expect(await bildirimAc()).toBeNull(); const eski = T.abone!.endpoint;
    void bildirimBirak(); s.uid = 'B'; await bildirimSurdur('B'); await bildirimBirak();
    expect(T.abone).toBeNull(); expect(T.duran).toBeLessThan(1); expect(bildirimAcikMi()).toBe(false);
    s.uid = 'A'; await bildirimSurdur('A'); expect(bildirimAcikMi()).toBe(true); expect(T.abone!.endpoint).not.toBe(eski);
  });
  it('[hata tekrarı] çıkış düğmesine basılmadan hesap değişse de eski abonelik kapanır', async () => {
    s.uid = 'A'; await bildirimAc(); s.uid = 'B'; await bildirimSurdur('B'); expect(T.abone).toBeNull(); expect(bildirimAcikMi()).toBe(false);
  });
  it('[hata tekrarı] internetsiz çıkışta abonelik kapatılamazsa: duran bildirim yine kalkar, sonra giren kişide kapatma yeniden denenir', async () => {
    s.uid = 'A'; await bildirimAc(); const a = T.abone as unknown as { unsubscribe: () => Promise<boolean> }, asil = a.unsubscribe;
    a.unsubscribe = async () => { throw new Error('ağ yok'); }; await bildirimBirak(); expect(T.duran).toBe(0); expect(T.abone).not.toBeNull();
    a.unsubscribe = asil; s.uid = 'B'; await bildirimSurdur('B'); expect(T.abone).toBeNull();
  });
  it('çıkış sırasında yolda olan açma aboneliği geri getirmez', async () => {
    s.uid = 'A'; const p = bildirimAc(); const q = bildirimBirak(); s.uid = ''; await Promise.all([p, q]); expect(T.abone).toBeNull(); expect(bildirimAcikMi()).toBe(false);
  });
  it('eski sürümde açılmış bildirim sahibinde kalır, başkasında kapanır; sunucu cevap vermezse dokunulmaz', async () => {
    const kur = async () => { s.uid = 'A'; await bildirimAc(); bellek.delete('agrovia_bildirim_kim'); };
    await kur(); await bildirimSurdur('A'); expect(bildirimAcikMi()).toBe(true); expect(bellek.get('agrovia_bildirim_kim')).toBe('A');
    await kur(); s.uid = 'B'; s.hata = true; await bildirimSurdur('B', 1); expect(T.abone).not.toBeNull();
    s.hata = false; await bildirimSurdur('B'); expect(T.abone).toBeNull();
  });
});
