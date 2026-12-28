/** Kooperatifin kendi hesabını açması, onay isteği ve kullanım süresi (Sürüm 5.31; 90. ve 91. veritabanı dosyaları) */
import { supabase } from '../lib/supabase';
import type { KoopOnay, KoopOnayBilgi, KoopSure, KoopSureDurum } from '../domain/koopOnay';
import { koopHata } from './koopHata';

const ekYok = (e: { code?: string } | null) => e?.code === 'PGRST202' || e?.code === '42883';
/** Veritabanı dosyası henüz çalıştırılmamışken kişiye yazılan metin */
export const KOOP_KAYIT_KAPALI = 'Kooperatif kaydı şu an açık değil. Aşağıdan bize yazın, hesabınızı birlikte açalım.';

/** Yeni kooperatif açar; dönüş: hata metni veya null */
export async function koopOlustur(k: { ad: string; il: string; ilce: string; yetkili: string }): Promise<string | null> {
  if (!supabase) return 'Sunucu bağlı değil.';
  const { error } = await supabase.rpc('kooperatif_olustur', { p_ad: k.ad.trim(), p_il: k.il.trim(), p_ilce: k.ilce.trim(), p_yetkili_ad: k.yetkili.trim() });
  return !error ? null : ekYok(error) ? KOOP_KAYIT_KAPALI : koopHata(error);
}
/** Onay ve süre; dosyalar çalıştırılmamışsa ya da okunamazsa ilgili alan boş kalır (hiçbir uyarı gösterilmez) */
export async function koopHesapDurumu(koopId: string): Promise<{ onay?: KoopOnayBilgi; sure?: KoopSure }> {
  if (!supabase) return {};
  const [o, s] = await Promise.all([supabase.rpc('kooperatif_onay_durumu', { p_koop: koopId }), supabase.rpc('kooperatif_abonelik_bilgisi', { p_koop: koopId })]);
  const j = o.error ? null : (o.data as Record<string, string | boolean | null> | null), a = s.error ? null : (s.data as { durum?: KoopSureDurum; bitis?: string | null } | null);
  const m = (k: string) => (j?.[k] ? String(j[k]) : undefined);
  return {
    onay: j?.onay ? { onay: j.onay as KoopOnay, ana: j.ana === true, vergiNo: m('vergi_no'), yetkiliAd: m('yetkili_ad'), telefon: m('telefon'), cevap: m('cevap') } : undefined,
    sure: a?.durum ? { durum: a.durum, bitis: a.bitis ? new Date(a.bitis) : undefined } : undefined,
  };
}
export async function koopOnayaGonder(koopId: string, vergiNo: string, yetkili: string, telefon: string): Promise<string | null> {
  if (!supabase) return 'Sunucu bağlı değil.';
  const { error } = await supabase.rpc('kooperatif_onaya_gonder', { p_koop: koopId, p_vergi_no: vergiNo, p_yetkili_ad: yetkili, p_telefon: telefon });
  return error ? koopHata(error) : null;
}

// ---------------- Agrovia Yönetim ----------------
export interface KoopHesapSatiri { onay: KoopOnay; vergiNo?: string; yetkiliAd?: string; telefon?: string; cevap?: string; gonderildi?: Date; ayniVergi: boolean; sure?: KoopSure; not?: string }
export async function platformKoopHesaplari(): Promise<Map<string, KoopHesapSatiri>> {
  const m = new Map<string, KoopHesapSatiri>();
  if (!supabase) return m;
  const [o, s] = await Promise.all([supabase.rpc('platform_kooperatif_onaylari'), supabase.rpc('platform_kooperatif_abonelikleri')]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const r of (o.error || !Array.isArray(o.data) ? [] : o.data) as any[]) m.set(r.kooperatif_id, { onay: r.onay, vergiNo: r.vergi_no ?? undefined, yetkiliAd: r.yetkili_ad ?? undefined,
    telefon: r.telefon ?? undefined, cevap: r.cevap ?? undefined, gonderildi: r.gonderildi ? new Date(r.gonderildi) : undefined, ayniVergi: !!r.ayni_vergi });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const r of (s.error || !Array.isArray(s.data) ? [] : s.data) as any[]) m.set(r.kooperatif_id, { ...(m.get(r.kooperatif_id) ?? { onay: 'onayli', ayniVergi: false }),
    sure: { durum: r.durum, bitis: r.bitis ? new Date(r.bitis) : undefined }, not: r.notlar ?? undefined });
  return m;
}
export async function platformKoopSonuc(koopId: string, onay: boolean, cevap = ''): Promise<string | null> {
  const r = await supabase?.rpc('platform_kooperatif_onay_sonuc', { p_koop: koopId, p_onay: onay, p_cevap: cevap.trim() || null });
  return r?.error ? koopHata(r.error) : null;
}
export async function platformKoopSure(koopId: string, durum: 'deneme' | 'aktif', bitis: Date, not: string): Promise<string | null> {
  const son = new Date(bitis.getFullYear(), bitis.getMonth(), bitis.getDate(), 23, 59, 59);
  const r = await supabase?.rpc('platform_kooperatif_abonelik_kaydet', { p_koop: koopId, p_durum: durum, p_bitis: son.toISOString(), p_notlar: not });
  return r?.error ? koopHata(r.error) : null;
}
