/**
 * Sürüm 4.02: kooperatifin süt toplama düzeni ve sabah/akşam ayrı süt kaydı (20270113000001_kooperatif_sut_toplama.sql).
 * Günün toplamı yine kooperatif_sut'ta tutulur (karne, cari, hesap ve itiraz bundan çalışır); sabah ve akşam kayıtları
 * kooperatif_sut_sagim'dedir. Deneme modunda bu tarayıcıda saklanır.
 */
import { supabase } from '../lib/supabase';
import type { KoopSut } from '../domain/kooperatif';
import { rotaIlerleme, type Rota, type RotaSefer } from '../domain/rota';
import { hepsiniAl } from './sayfala';

export type SutToplama = 'gunluk' | 'sabah_aksam' | 'iki_gunde';
export type Vardiya = 'sabah' | 'aksam';
export interface KoopSagim { uyeId: string; tarih: string; vardiya: Vardiya; kg: number }

export const TOPLAMA_AD: Record<SutToplama, string> = { gunluk: 'Günde bir kez', sabah_aksam: 'Sabah ve akşam', iki_gunde: 'İki günde bir' };
export const TOPLAMA_ACIKLAMA: Record<SutToplama, string> = {
  gunluk: 'Her gün bir kez toplanır; üye başına günde tek kayıt girilir.',
  sabah_aksam: 'Sabah ve akşam ayrı toplanır; iki kayıt ayrı girilir, günün toplamı kendiliğinden hesaplanır.',
  iki_gunde: 'İki günde bir toplanır; toplama günü üye başına tek kayıt girilir.',
};
export const VARDIYA_AD: Record<Vardiya, string> = { sabah: 'Sabah', aksam: 'Akşam' };
export const TOPLAMA_EK = "Sabah/akşam ayrı kayıt için Supabase SQL Editor'de 20270113000001_kooperatif_sut_toplama.sql (45. dosya) çalıştırılmalı.";
/** Saat 14'ten önce sabah sağımı, sonra akşam */
export const simdikiVardiya = (d = new Date()): Vardiya => (d.getHours() < 14 ? 'sabah' : 'aksam');

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ekYok = (e: any) => ['PGRST202', '42883', 'PGRST205', '42P01'].includes(e?.code) || /could not find the (function|table)|does not exist|schema cache/i.test(e?.message ?? '');
const hata = (message: string, code = '22023') => Object.assign(new Error(message), { code });

// ---------------- Deneme modu ----------------
const D_TOPLAMA = 'agrovia_demo_koop_toplama';
const D_SAGIM = 'agrovia_demo_koop_sagim';
const D_YOK = 'agrovia_demo_koop_sut_yok';
const oku = <T,>(k: string, v: T): T => { try { const j = localStorage.getItem(k); return j == null ? v : (JSON.parse(j) as T); } catch { return v; } };
const yaz = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* yok say */ } };

/** Deneme: sabah/akşama geçilince örnek günler sabah %55 / akşam %45 olarak bölünür (toplam aynı kalır) */
export function demoSagimTohumla(sut: KoopSut[]): KoopSagim[] {
  const L: KoopSagim[] = [];
  for (const s of sut) {
    const sb = Math.round(s.kg * 0.55 * 10) / 10;
    L.push({ uyeId: s.uyeId, tarih: s.tarih, vardiya: 'sabah', kg: sb });
    if (s.kg - sb > 0) L.push({ uyeId: s.uyeId, tarih: s.tarih, vardiya: 'aksam', kg: Math.round((s.kg - sb) * 10) / 10 });
  }
  return L;
}

/** Toplama düzeni; secildi: yönetici seçmiş mi (kurulumda sorulur); ek: 45. dosya var mı */
export async function toplamaGetir(koopId: string, demo: boolean): Promise<{ toplama: SutToplama; secildi: boolean; ek: boolean }> {
  if (demo || !supabase) { const t = oku<SutToplama | null>(D_TOPLAMA, null); return { toplama: t ?? 'gunluk', secildi: true, ek: true }; }
  const r = await supabase.rpc('koop_sut_toplama', { p_koop: koopId });
  if (r.error) { if (ekYok(r.error)) return { toplama: 'gunluk', secildi: true, ek: false }; throw r.error; }
  const t = r.data as SutToplama | null;
  return { toplama: t && t in TOPLAMA_AD ? t : 'gunluk', secildi: !!t, ek: true };
}

/** demoSut: deneme modunda sabah/akşama ilk geçişte örnek günleri bölmek için */
export async function toplamaKaydet(koopId: string, t: SutToplama, demo: boolean, demoSut?: KoopSut[]): Promise<void> {
  if (demo || !supabase) {
    yaz(D_TOPLAMA, t);
    if (t === 'sabah_aksam' && localStorage.getItem(D_SAGIM) == null && demoSut) yaz(D_SAGIM, demoSagimTohumla(demoSut));
    return;
  }
  const r = await supabase.rpc('koop_sut_toplama_kaydet', { p_koop: koopId, p_toplama: t });
  if (r.error) throw ekYok(r.error) ? hata(TOPLAMA_EK, 'P0001') : r.error;
}

/** bas gününden bu yana sabah/akşam kayıtları (toplayıcı yalnız kendi üyelerini alır); 45. dosya yoksa boş */
export async function sagimGetir(koopId: string, bas: string, demo: boolean): Promise<KoopSagim[]> {
  if (demo || !supabase) return oku<KoopSagim[]>(D_SAGIM, []).filter((s) => s.tarih >= bas);
  const L: KoopSagim[] = [];
  for (let i = 0; ; i += 1000) {
    const r = await supabase.from('kooperatif_sut_sagim').select('uye_id,tarih,vardiya,kg').eq('kooperatif_id', koopId).gte('tarih', bas).order('tarih').order('uye_id').range(i, i + 999);
    if (r.error) { if (ekYok(r.error)) return []; throw r.error; }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    L.push(...(r.data ?? []).map((x: any) => ({ uyeId: x.uye_id, tarih: String(x.tarih), vardiya: x.vardiya === 'aksam' ? 'aksam' as const : 'sabah' as const, kg: Number(x.kg) })));
    if ((r.data ?? []).length < 1000) break;
  }
  return L;
}

/** Bir sağımın kayıtlarını yazar (kg 0: silinir). Gerçek sitede günün toplamını veritabanı yazar. */
export async function sagimKaydetRpc(koopId: string, tarih: string, vardiya: Vardiya, satirlar: { uyeId: string; kg: number; gerekce?: string }[]): Promise<void> {
  if (!supabase || !satirlar.length) return;
  const r = await supabase.rpc('koop_sut_vardiya_kaydet', { p_koop: koopId, p_tarih: tarih, p_vardiya: vardiya,
    p_satirlar: satirlar.map((x) => ({ uye_id: x.uyeId, kg: x.kg > 0 ? x.kg : null, gerekce: x.gerekce ?? null })) });
  if (r.error) throw ekYok(r.error) ? hata(TOPLAMA_EK, 'P0001') : r.error;
}

// ---------------- Sürüm 4.02 (simülasyon): "süt yok" işareti ----------------
/** Anahtar: uyeId|tarih|vardiya ('gun' günde bir / iki günde bir toplamada) */
export const yokAnahtar = (uyeId: string, tarih: string, v: Vardiya | null) => `${uyeId}|${tarih}|${v ?? 'gun'}`;
/** Belirli gün ve sağımda "süt yok" işaretli üyeler */
export function yokUyeler(yok: Set<string>, tarih: string, v: Vardiya | null): Set<string> {
  const son = `|${tarih}|${v ?? 'gun'}`;
  return new Set([...yok].filter((k) => k.endsWith(son)).map((k) => k.slice(0, k.length - son.length)));
}
export async function sutYokGetir(koopId: string, bas: string, demo: boolean): Promise<Set<string>> {
  if (demo || !supabase) return new Set(oku<string[]>(D_YOK, []).filter((k) => k.split('|')[1] >= bas));
  const r = await hepsiniAl((a, b) => supabase!.from('kooperatif_sut_yok').select('uye_id,tarih,vardiya').eq('kooperatif_id', koopId).gte('tarih', bas).order('id').range(a, b), 5000);
  if (r.error) { if (ekYok(r.error)) return new Set(); throw r.error; }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return new Set((r.data ?? []).map((x: any) => `${x.uye_id}|${x.tarih}|${x.vardiya}`));
}
export async function sutYokYaz(koopId: string, uyeId: string, tarih: string, v: Vardiya | null, varMi: boolean, demo: boolean): Promise<void> {
  if (demo || !supabase) {
    const L = new Set(oku<string[]>(D_YOK, [])); const k = yokAnahtar(uyeId, tarih, v);
    if (varMi) L.add(k); else L.delete(k);
    yaz(D_YOK, [...L]); return;
  }
  const r = await supabase.rpc('koop_sut_yok', { p_koop: koopId, p_uye: uyeId, p_tarih: tarih, p_vardiya: v ?? 'gun', p_var: varMi });
  if (r.error) throw ekYok(r.error) ? hata(TOPLAMA_EK, 'P0001') : r.error;
}

/** Deneme: sağım kayıtlarını yazar, günün yeni toplamlarını döner (uyeId → kg; 0: gün silindi) */
export function demoSagimYaz(tarih: string, vardiya: Vardiya, satirlar: { uyeId: string; kg: number }[]): Map<string, number> {
  const L = oku<KoopSagim[]>(D_SAGIM, []);
  const out = new Map<string, number>();
  for (const s of satirlar) {
    const i = L.findIndex((x) => x.uyeId === s.uyeId && x.tarih === tarih && x.vardiya === vardiya);
    if (i >= 0) L.splice(i, 1);
    if (s.kg > 0) L.push({ uyeId: s.uyeId, tarih, vardiya, kg: Math.round(s.kg * 10) / 10 });
    out.set(s.uyeId, Math.round(L.filter((x) => x.uyeId === s.uyeId && x.tarih === tarih).reduce((a, x) => a + x.kg, 0) * 10) / 10);
  }
  yaz(D_SAGIM, L);
  return out;
}

/** Günün sağımları: uyeId|tarih → { sabah, aksam } */
export function sagimHaritasi(L: KoopSagim[]): Map<string, Partial<Record<Vardiya, number>>> {
  const m = new Map<string, Partial<Record<Vardiya, number>>>();
  for (const s of L) { const k = s.uyeId + '|' + s.tarih; m.set(k, { ...m.get(k), [s.vardiya]: s.kg }); }
  return m;
}

/** Bir üyenin t gününden önceki son kaydı (iki günde bir toplamada "önceki toplama"); en çok 7 gün geriye bakılır */
export function oncekiKayit(sut: KoopSut[], t: string): Map<string, { tarih: string; kg: number }> {
  const bas = new Date(t + 'T00:00:00'); bas.setDate(bas.getDate() - 7);
  const b = bas.getFullYear() + '-' + String(bas.getMonth() + 1).padStart(2, '0') + '-' + String(bas.getDate()).padStart(2, '0');
  const m = new Map<string, { tarih: string; kg: number }>();
  for (const s of sut) if (s.tarih < t && s.tarih >= b && (!m.has(s.uyeId) || m.get(s.uyeId)!.tarih < s.tarih)) m.set(s.uyeId, { tarih: s.tarih, kg: s.kg });
  return m;
}

/**
 * Rotanın bugünkü ilerlemesi. Sabah ve akşam toplanıyorsa o sağımın kayıtlarına bakılır (rota sabah/akşam ise onun
 * sağımı, "Sabah ve akşam" ise şimdiki sağım); akşam sağımında sabah bitirilmiş sefer sayılmaz. Yoksa günün toplamı.
 */
export function rotaBugunu(r: Pick<Rota, 'duraklar' | 'vakit'>, x: { toplama: SutToplama; toplamaEki: boolean; sagim: KoopSagim[]; sut: KoopSut[]; sutYok?: Set<string> }, t: string, sefer?: RotaSefer, simdi = new Date()) {
  const v: Vardiya | null = x.toplamaEki && x.toplama === 'sabah_aksam' ? (r.vakit === 'sabah' || r.vakit === 'aksam' ? r.vakit : simdikiVardiya(simdi)) : null;
  const harita = v ? new Map(x.sagim.filter((s) => s.tarih === t && s.vardiya === v).map((s) => [s.uyeId, s.kg]))
    : new Map(x.sut.filter((s) => s.tarih === t).map((s) => [s.uyeId, s.kg]));
  const sf = v === 'aksam' && sefer && (sefer.bitis ? sefer.bitis.getHours() < 14 : sefer.basla.getHours() < 14 && !harita.size) ? undefined : sefer;
  return { v, harita, il: rotaIlerleme(r, harita, x.sutYok ? yokUyeler(x.sutYok, t, v) : undefined), sefer: sf };
}
