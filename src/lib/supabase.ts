import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Supabase bağlantısı (Aşama 2'de etkinleşir).
 * Adres ve herkese açık (anon) anahtar ortam değişkenlerinden okunur; service-role anahtarı istemciye asla konmaz.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase: SupabaseClient | null = url && anon ? createClient(url, anon) : null;
/** Supabase ayarlı değilse uygulama örnek verilerle "deneme modu"nda çalışır. */
export const demoMode = !supabase;
