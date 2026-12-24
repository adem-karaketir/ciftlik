/** Sorun bildirimi ve hata kaydının sunucu tarafı (Sürüm 5.7, 86. dosya). Dosya çalıştırılmamışsa düğme hiç gösterilmez. */
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { cihazTuru, hataOzeti, sayfaAdi, type Bildirim, type GelenBildirim, type HataSatiri, type SorunDurum, type SorunTur } from '../domain/sorun';
import { hataMesaji } from './yaz';

declare const __UYGULAMA_SURUM__: string;
const teknik = () => ({ p_sayfa: sayfaAdi(window.location.pathname), p_surum: __UYGULAMA_SURUM__,
  p_cihaz: cihazTuru(navigator.userAgent, !!window.matchMedia?.('(display-mode: standalone)').matches) });
const ortak = (r: Record<string, unknown>): Bildirim => ({ id: String(r.id), tur: r.tur as SorunTur, metin: String(r.metin), durum: r.durum as SorunDurum,
  cevap: (r.cevap as string | null) ?? undefined, olusturma: new Date(String(r.olusturma)) });

/** null: bu özellik sunucuda yok ya da şu an sorulamadı */
export async function bildirimlerim(): Promise<Bildirim[] | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc('sorunlarim');
    return error || !Array.isArray(data) ? null : (data as Record<string, unknown>[]).map(ortak);
  } catch { return null; }
}
/** Bildirimler ve yenileme; `acik` olunca bir kez sorulur */
export function useBildirimlerim(acik: boolean): [Bildirim[] | null, () => void] {
  const [L, setL] = useState<Bildirim[] | null>(null);
  const [n, setN] = useState(0);
  useEffect(() => { if (!acik) return; let iptal = false; void bildirimlerim().then((x) => { if (!iptal) setL(x); }); return () => { iptal = true; }; }, [acik, n]);
  return [L, () => setN((x) => x + 1)];
}

/** Dönen: hata mesajı ya da null. Aynı `id` ile yeniden göndermek ikinci bildirim açmaz. */
export async function sorunGonder(id: string, tur: SorunTur, metin: string): Promise<string | null> {
  if (!supabase) return 'Örnek modunda bildirim gönderilmez.';
  try {
    const { error } = await supabase.rpc('sorun_bildir', { p_id: id, p_tur: tur, p_metin: metin.trim(), ...teknik() });
    return error ? hataMesaji(error) : null;
  } catch (e) { return hataMesaji(e as Error); }
}

const gonderilen = new Set<string>();
/** Yazılım hatasını sessizce kaydeder: sayfa açık kaldıkça aynı hata bir kez, en çok 5 ayrı hata. Asla hata fırlatmaz. */
export function hataKaydet(e: unknown): void {
  try {
    const h = hataOzeti(e);
    if (!h || !supabase || !navigator.onLine || !import.meta.env.PROD) return;
    const k = Object.values(h).join('|');
    if (gonderilen.has(k) || gonderilen.size >= 5) return;
    gonderilen.add(k);
    const sb = supabase;
    void sb.auth.getSession().then(({ data }) => (data.session ? sb.rpc('hata_bildir', { p_ad: h.ad, p_mesaj: h.mesaj, p_yer: h.yer, ...teknik() }) : null)).then(() => undefined, () => undefined);
  } catch { /* hata kaydı uygulamayı bozmaz */ }
}
/** Sayfa dışında (düğme, zamanlayıcı, bekleyen istek) oluşan hatalar */
export function hataDinle(): void {
  window.addEventListener('error', (e) => hataKaydet(e.error));
  window.addEventListener('unhandledrejection', (e) => hataKaydet(e.reason));
}

/** Yönetim paneli: bütün bildirimler ve son 14 günün hataları. Hata varsa fırlatır. */
export async function gelenler(): Promise<{ bildirim: GelenBildirim[]; hata: HataSatiri[] }> {
  if (!supabase) throw new Error('Sunucu yok');
  const [b, h] = await Promise.all([supabase.rpc('platform_sorunlar'), supabase.rpc('platform_hatalar')]);
  if (b.error) throw b.error;
  if (h.error) throw h.error;
  return {
    bildirim: ((b.data ?? []) as Record<string, unknown>[]).map((r) => ({ ...ortak(r), sayfa: String(r.sayfa ?? ''), surum: String(r.surum ?? ''), cihaz: String(r.cihaz ?? ''),
      kisi: (r.kisi as string | null) ?? undefined, isletme: (r.isletme as string | null) ?? undefined, toplam: Number(r.toplam) })),
    hata: ((h.data ?? []) as Record<string, unknown>[]).map((r) => ({ ad: String(r.ad), mesaj: String(r.mesaj ?? ''), yer: String(r.yer ?? ''), sayfa: String(r.sayfa ?? ''), surum: String(r.surum ?? ''),
      adet: Number(r.adet), cihazlar: (r.cihazlar as string | null) ?? undefined, son: new Date(String(r.son)) })),
  };
}
export async function bildirimGuncelle(id: string, durum: SorunDurum, cevap: string): Promise<void> {
  if (!supabase) throw new Error('Sunucu yok');
  const { error } = await supabase.rpc('platform_sorun_guncelle', { p_id: id, p_durum: durum, p_cevap: cevap });
  if (error) throw error;
}
