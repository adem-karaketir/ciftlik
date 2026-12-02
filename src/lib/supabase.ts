import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Supabase bağlantısı. Adres ve herkese açık (anon/publishable) anahtar barındırma panelindeki ortam değişkenlerinden okunur;
 * service-role/secret anahtar istemciye asla konmaz. Değişkenler yoksa site örnek verilerle "deneme modu"nda çalışır.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** "Bu cihazda oturumum açık kalsın" kapalıysa oturum sekme kapanınca biter (sessionStorage), açıksa kalıcıdır (Bölüm 39.2). */
const KALICI = 'agrovia_kalici';
export function oturumKaliciAyarla(kalici: boolean) { try { localStorage.setItem(KALICI, kalici ? '1' : '0'); } catch { /* yok say */ } }
const depo = () => { try { return localStorage.getItem(KALICI) === '0' ? sessionStorage : localStorage; } catch { return undefined; } };
const storage = {
  getItem: (k: string) => { try { return depo()?.getItem(k) ?? null; } catch { return null; } },
  setItem: (k: string, v: string) => { try { depo()?.setItem(k, v); } catch { /* yok say */ } },
  removeItem: (k: string) => { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch { /* yok say */ } },
};

export const supabase: SupabaseClient | null = url && anon
  ? createClient(url, anon, { auth: { storage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null;
export const demoMode = !supabase;
