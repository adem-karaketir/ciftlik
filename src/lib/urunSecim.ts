/**
 * Tek giriş, ürün seçimi (sahibin kararı, 22 Aralık 2026): uygulama açılınca veya giriş yapılınca önce Agrovia ürünleri (/hub) görünür.
 * Kişi bir ürüne girince bu açılış boyunca yeniden sorulmaz (sayfa yenileme dahil); bildirim veya bağlantıyla açılan sayfaya hiç sorulmadan gidilir.
 */
import { ornekModu } from './supabase';
const ANAHTAR = 'agrovia_urun_secildi';
/** Örnek modunda ürün zaten tanıtım sitesinde seçilmiştir. Tarayıcı depoya izin vermiyorsa sorulmaz (yoksa her '/' ürünlere dönerdi). */
export const urunSecildi = () => { if (ornekModu) return true; try { return sessionStorage.getItem(ANAHTAR) === '1'; } catch { return true; } };
export const urunSecimiYaz = (v: boolean) => { try { if (v) sessionStorage.setItem(ANAHTAR, '1'); else sessionStorage.removeItem(ANAHTAR); } catch { /* yok say */ } };
