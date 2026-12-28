/** Kooperatifin abonelik teklifi ve isteği (Sürüm 5.32; 92. veritabanı dosyası) */
import { supabase } from '../lib/supabase';
import type { Donem } from '../domain/abonelik';
import { koopPaketi, type KoopIstek, type KoopTeklif } from '../domain/koopTeklif';
import { koopHata } from './koopHata';

/** Dosya çalıştırılmamışsa veya okunamazsa undefined: eski uyarı görünür */
export async function koopTeklifGetir(koopId: string): Promise<KoopTeklif | undefined> {
  const r = await supabase?.rpc('kooperatif_teklif', { p_koop: koopId });
  const j = r && !r.error ? (r.data as { litre?: number; paket?: string; istek_donem?: Donem | null; istek_zaman?: string | null } | null) : null;
  return j?.paket ? { litre: Number(j.litre ?? 0), paket: koopPaketi(j.paket), istekDonem: j.istek_donem ?? undefined, istekZaman: j.istek_zaman ? new Date(j.istek_zaman) : undefined } : undefined;
}
export async function koopAboneIste(koopId: string, donem: Donem): Promise<string | null> {
  if (!supabase) return 'Sunucu bağlı değil.';
  const { error } = await supabase.rpc('kooperatif_abonelik_iste', { p_koop: koopId, p_donem: donem });
  return error ? koopHata(error) : null;
}
/** Agrovia Yönetim: açık istekler, kooperatife göre */
export async function platformKoopIstekleri(): Promise<Map<string, KoopIstek>> {
  const r = await supabase?.rpc('platform_kooperatif_istekleri');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return new Map((r && !r.error && Array.isArray(r.data) ? r.data as any[] : []).map((x) => [x.kooperatif_id, { paket: koopPaketi(x.paket), donem: x.donem, litre: Number(x.litre), isteyen: x.isteyen ?? undefined, zaman: new Date(x.zaman) }]));
}
