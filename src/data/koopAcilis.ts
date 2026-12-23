/**
 * Kooperatifin Excel ile açılışı (Sürüm 4.11; 47. veritabanı dosyası): ayın devir sütü ve tek işlemde yükleme.
 * Deneme modunda aynı kurallar bu tarayıcıda uygulanır (devir sütü localStorage'da; bakiye ve sayım deneme para kaynağına).
 */
import { supabase } from '../lib/supabase';
import { isoD, today } from '../lib/format';
import { ayAnahtar } from '../domain/kooperatif';
import type { AcilisCevap } from '../domain/koopAcilis';
import { koopHata } from './koopHata';
import { KOOP_DEMO_OLAY } from './koopDemo';
import { hepsiniAl } from './sayfala';

export const ACILIS_EK = "Excel ile açılış için Supabase SQL Editor'de 20270115000001_kooperatif_acilis.sql (47. dosya) çalıştırılmalı.";
/** Üyenin bir aydaki "uygulamadan önceki" süt toplamı */
export interface KoopDevir { uyeId: string; ay: string; bitis: string; kg: number }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ekYok = (e: any) => ['PGRST202', '42883', 'PGRST205', '42P01'].includes(e?.code) || /could not find the (function|table)|does not exist|schema cache/i.test(e?.message ?? '');
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const acilisHata = (e: any) => (ekYok(e) && /acilis|devir/.test(String(e?.message ?? '')) ? ACILIS_EK : koopHata(e));

// ---------------- Deneme modu ----------------
const D_ANAHTAR = 'agrovia_demo_koop_devir';
export function demoDevirler(): KoopDevir[] {
  try { const L = JSON.parse(localStorage.getItem(D_ANAHTAR) ?? '[]') as KoopDevir[]; return Array.isArray(L) ? L.filter((d) => d.ay.slice(0, 7) === ayAnahtar(today())) : []; } catch { return []; }
}
export function demoDevirYaz(L: KoopDevir[]) {
  try { localStorage.setItem(D_ANAHTAR, JSON.stringify(L)); } catch { /* yok say */ }
  try { window.dispatchEvent(new Event(KOOP_DEMO_OLAY)); } catch { /* yok say */ }
}

/** Kooperatifin devir sütleri; null: 47. dosya çalıştırılmamış */
export async function devirGetir(koopId: string, demo: boolean): Promise<KoopDevir[] | null> {
  if (demo) return demoDevirler();
  if (!supabase) return [];
  const r = await hepsiniAl((a, b) => supabase!.from('kooperatif_sut_devir').select('uye_id,ay,bitis,kg', { count: 'exact' }).eq('kooperatif_id', koopId).order('ay').order('id').range(a, b), 20000);
  if (r.error) { if (ekYok(r.error)) return null; throw r.error; }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (r.data ?? []).map((x: any) => ({ uyeId: x.uye_id, ay: String(x.ay), bitis: String(x.bitis), kg: Number(x.kg) }));
}

/** Veritabanına tek işlemde yazar (hata olursa hiçbir şey yazılmaz) */
export async function acilisYukleRpc(koopId: string, veri: unknown): Promise<AcilisCevap> {
  if (!supabase) throw new Error('Bağlantı yok.');
  const r = await supabase.rpc('koop_acilis_yukle', { p_koop: koopId, p_veri: veri });
  if (r.error) throw r.error;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const j = (r.data ?? {}) as any;
  return { yeniUye: Number(j.yeni_uye ?? 0), guncellenen: Number(j.guncellenen ?? 0), bakiye: Number(j.bakiye ?? 0), bakiyeAtlanan: Number(j.bakiye_atlanan ?? 0),
    sut: Number(j.sut ?? 0), sutAtlanan: Number(j.sut_atlanan ?? 0), yem: Number(j.yem ?? 0) };
}

/** Devir sütünü düzeltir (kg 0: siler) */
export async function devirDegistirRpc(koopId: string, uyeId: string, ay: string, kg: number) {
  if (!supabase) return;
  const { error } = await supabase.rpc('koop_sut_devir_degistir', { p_koop: koopId, p_uye: uyeId, p_ay: ay, p_kg: kg });
  if (error) throw error;
}

/** Bu ayın 1'i (YYYY-MM-DD) */
export const buAyBasi = () => { const T = today(); return isoD(new Date(T.getFullYear(), T.getMonth(), 1)); };
