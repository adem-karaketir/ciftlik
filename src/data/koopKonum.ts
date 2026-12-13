/**
 * Sürüm 3.97: kooperatif mesai saatleri ve süt toplayıcının konumu – veri katmanı.
 * Gerçek sitede Supabase (40. veritabanı dosyası), deneme modunda bu tarayıcı (örnek güzergâh).
 * 40. dosya çalıştırılmamışsa okuma işlevleri null döner; ekranlar "dosya bekleniyor" notu gösterir.
 * Sürüm 3.98: üyenin toplama noktası ve uzak kayıt (41. dosya). 41. dosya yoksa harita eskisi gibi çalışır,
 * toplama noktası bölümü yerine "dosya bekleniyor" notu görünür.
 */
import { supabase } from '../lib/supabase';
import { isoD } from '../lib/format';
import { demoKonumlar, demoUyeNoktalari, mesaide, uzakIsaretle, VARSAYILAN_MESAI, VARSAYILAN_UZAK_M, type KonumBen, type KonumCalisan, type KonumGunu, type KonumKaynak, type KonumNokta, type KoopMesai, type UyeNoktasi } from '../domain/konum';
import { DEMO_CALISANLAR } from '../domain/kooperatif';

export const KONUM_EK = 'Mesai saatleri ve konum için Supabase SQL Editor\'de 20270108000001_kooperatif_konum.sql (40. dosya) çalıştırılmalı.';
export const NOKTA_EK = 'Üyelerin toplama noktası ve "uzak kayıt" işareti için Supabase SQL Editor\'de 20270109000001_kooperatif_toplama_noktasi.sql (41. dosya) çalıştırılmalı.';
export const KONUM_OLAY = 'agrovia-koop-konum';
const DEMO_MESAI = 'agrovia_koop_mesai';
const DEMO_NOKTA = 'agrovia_koop_nokta';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ekYok = (e: any) => ['PGRST202', '42883', 'PGRST205', '42P01'].includes(e?.code) || /could not find the function|does not exist|schema cache/i.test(e?.message ?? '');
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const mesaiCevir = (j: any): KoopMesai | null =>
  j && Array.isArray(j.gunler)
    ? { gunler: j.gunler.map(Number), bas: String(j.bas).slice(0, 5), bit: String(j.bit).slice(0, 5), ...(j.uzak_m != null ? { uzakM: Number(j.uzak_m) } : j.uzakM != null ? { uzakM: Number(j.uzakM) } : {}) }
    : null;
const tarih = (s: unknown) => (s ? new Date(String(s)) : undefined);

export function demoMesai(): KoopMesai {
  try { const j = localStorage.getItem(DEMO_MESAI); if (j) return mesaiCevir(JSON.parse(j)) ?? VARSAYILAN_MESAI; } catch { /* yok say */ }
  return VARSAYILAN_MESAI;
}

/** Yöneticinin mesai saatlerini kaydeder (hatada fırlatır) */
export async function mesaiKaydet(koopId: string, m: KoopMesai, demo: boolean): Promise<void> {
  if (demo || !supabase) {
    try { localStorage.setItem(DEMO_MESAI, JSON.stringify(m)); } catch { /* yok say */ }
    window.dispatchEvent(new Event(KONUM_OLAY));
    return;
  }
  const { error } = await supabase.rpc('koop_mesai_kaydet', { p_koop: koopId, p_gunler: m.gunler, p_bas: m.bas, p_bit: m.bit });
  if (error) throw error;
}

// ---------- 3.98: toplama noktaları (deneme modunda bu tarayıcıda yapılan onay/kaldırma) ----------
type NoktaDegisiklik = Record<string, { lat: number; lng: number } | null>;
const demoDegisiklik = (): NoktaDegisiklik => { try { return JSON.parse(localStorage.getItem(DEMO_NOKTA) ?? '{}') ?? {}; } catch { return {}; } };
export function demoNoktalar(m: KoopMesai | null): UyeNoktasi[] {
  const d = demoDegisiklik();
  const L = demoUyeNoktalari(m).flatMap((u): UyeNoktasi[] => {
    if (!(u.id in d)) return [u];
    const x = d[u.id];
    return x ? [{ ...u, lat: x.lat, lng: x.lng, onay: true }] : [];
  });
  return L.sort((a, b) => Number(a.onay) - Number(b.onay) || a.ad.localeCompare(b.ad, 'tr'));
}

/** Yönetici: toplama noktasını onaylar / değiştirir (p) veya kaldırır (null). Hatada fırlatır. */
export async function uyeNoktaKaydet(koopId: string, uyeId: string, p: { lat: number; lng: number } | null, demo: boolean): Promise<void> {
  if (demo || !supabase) {
    try { localStorage.setItem(DEMO_NOKTA, JSON.stringify({ ...demoDegisiklik(), [uyeId]: p })); } catch { /* yok say */ }
    window.dispatchEvent(new Event(KONUM_OLAY));
    return;
  }
  const { error } = await supabase.rpc('koop_uye_nokta', { p_koop: koopId, p_uye: uyeId, p_lat: p?.lat ?? null, p_lng: p?.lng ?? null });
  if (error) { if (ekYok(error)) throw new Error(NOKTA_EK); throw error; }
}

/** Yönetici: uzak kayıt sınırı (metre). Hatada fırlatır. */
export async function uzakSinirKaydet(koopId: string, metre: number, demo: boolean): Promise<void> {
  if (demo || !supabase) {
    try { localStorage.setItem(DEMO_MESAI, JSON.stringify({ ...demoMesai(), uzakM: metre })); } catch { /* yok say */ }
    window.dispatchEvent(new Event(KONUM_OLAY));
    return;
  }
  const { error } = await supabase.rpc('koop_uzak_sinir_kaydet', { p_koop: koopId, p_metre: metre });
  if (error) { if (ekYok(error)) throw new Error(NOKTA_EK); throw error; }
}

/** Yönetici: bir günün konumları; null → 40. dosya yok. uyeler alanı yoksa (41. dosya yok) noktaEk=true */
export async function konumlarGetir(koopId: string, gun: Date, demo: boolean): Promise<(KonumGunu & { noktaEk?: boolean }) | null> {
  if (demo || !supabase) {
    const m = demoMesai(), simdi = new Date();
    const uyeler = demoNoktalar(m);
    const noktalar = uzakIsaretle(demoKonumlar(m, gun, simdi), uyeler, m.uzakM ?? VARSAYILAN_UZAK_M);
    const calisanlar: KonumCalisan[] = DEMO_CALISANLAR.filter((c) => c.rol === 'personel').map((c) => ({
      id: c.id, ad: c.ad ?? '', aktif: c.aktif, onay: new Date(gun.getTime() - 86400e3 * 9),
      son: [...noktalar].reverse().find((n) => n.calisanId === c.id)?.zaman }));
    return { mesai: m, mesaide: mesaide(m, simdi), calisanlar, noktalar, uyeler };
  }
  const { data, error } = await supabase.rpc('koop_konumlar', { p_koop: koopId, p_gun: isoD(gun) });
  if (error) { if (ekYok(error)) return null; throw error; }
  if (!data || typeof data !== 'object' || !('calisanlar' in data)) return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const j = data as any;
  return {
    mesai: mesaiCevir(j.mesai), mesaide: !!j.mesaide,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    calisanlar: ((j.calisanlar ?? []) as any[]).map((c) => ({ id: String(c.id), ad: String(c.ad ?? ''), aktif: c.aktif !== false, onay: tarih(c.onay), son: tarih(c.son) })),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    noktalar: ((j.noktalar ?? []) as any[]).map((n): KonumNokta => ({ calisanId: String(n.calisan_id), zaman: new Date(n.zaman), lat: Number(n.lat), lng: Number(n.lng),
      dogruluk: n.dogruluk == null ? undefined : Number(n.dogruluk), kaynak: n.kaynak === 'kayit' ? 'kayit' : 'ara', uye: n.uye ?? undefined,
      uyeId: n.uye_id ? String(n.uye_id) : undefined, mesafeM: n.mesafe_m == null ? undefined : Number(n.mesafe_m), uzak: n.uzak === true })),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    uyeler: ((j.uyeler ?? []) as any[]).filter((u) => u.lat != null && u.lng != null).map((u): UyeNoktasi => ({ id: String(u.id), ad: String(u.ad ?? ''),
      lat: Number(u.lat), lng: Number(u.lng), onay: u.onay === true, zaman: tarih(u.zaman), toplayiciId: u.toplayici_id ? String(u.toplayici_id) : undefined })),
    noktaEk: !('uyeler' in j),
  };
}

/** Toplayıcının kendi durumu; null → 40. dosya yok */
export async function konumBen(koopId: string): Promise<KonumBen | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('koop_konum_ben', { p_koop: koopId });
  if (error) { if (ekYok(error)) return null; throw error; }
  if (!data || typeof data !== 'object' || !('mesai' in data)) return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const j = data as any;
  return { mesai: mesaiCevir(j.mesai), onay: tarih(j.onay), mesaide: !!j.mesaide, toplayici: !!j.toplayici };
}

export async function konumOnay(koopId: string, onay: boolean): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.rpc('koop_konum_onay', { p_koop: koopId, p_onay: onay });
  if (error) throw error;
}

export type KonumSonuc = 'kaydedildi' | 'mesai_disi' | 'onay_yok' | 'sik' | 'toplayici_degil' | 'hata';
export async function konumEkle(koopId: string, p: { lat: number; lng: number; dogruluk?: number }, kaynak: KonumKaynak, uyeId?: string): Promise<KonumSonuc> {
  if (!supabase) return 'hata';
  const { data, error } = await supabase.rpc('koop_konum_ekle', { p_koop: koopId, p_lat: p.lat, p_lng: p.lng, p_dogruluk: p.dogruluk ?? null, p_kaynak: kaynak, p_uye: uyeId ?? null });
  if (error) return 'hata';
  return (data as KonumSonuc) ?? 'hata';
}

// ---------- Toplayıcının cihazındaki son konum (süt kaydı anında kullanılır) ----------
let sonKonum: { lat: number; lng: number; dogruluk?: number; zaman: number } | null = null;
let kayitAcik: { koopId: string } | null = null;
export const sonKonumYaz = (p: { lat: number; lng: number; dogruluk?: number }) => { sonKonum = { ...p, zaman: Date.now() }; };
/** Paylaşım bileşeni açıkken (onaylı ve mesaide) süt kaydı anında konum gönderilir */
export const konumKaydiAc = (koopId: string | null) => { kayitAcik = koopId ? { koopId } : null; };

/** Süt kaydedilince (toplayıcı): o anın konumu "süt kaydı" olarak gönderilir; tek üyeyse üye de yazılır. Hata sessizce geçilir. */
export function konumSutKaydi(uyeIdler: string[]): void {
  const a = kayitAcik;
  if (!a || !supabase) return;
  const uye = uyeIdler.length === 1 ? uyeIdler[0] : undefined;
  const gonder = (p: { lat: number; lng: number; dogruluk?: number }) => { void konumEkle(a.koopId, p, 'kayit', uye); };
  if (sonKonum && Date.now() - sonKonum.zaman < 120_000) { gonder(sonKonum); return; }
  if (!('geolocation' in navigator)) return;
  navigator.geolocation.getCurrentPosition((g) => { const p = { lat: g.coords.latitude, lng: g.coords.longitude, dogruluk: g.coords.accuracy }; sonKonumYaz(p); gonder(p); },
    () => { /* izin yok veya alınamadı */ }, { enableHighAccuracy: true, timeout: 8000, maximumAge: 60_000 });
}
