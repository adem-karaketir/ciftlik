/**
 * Sürüm 4.17: süt tahlilleri ve kalite kuralları (51. dosya: 20270119000001_sut_kalitesi.sql).
 * Dosya çalıştırılmadıysa 'ek-yok' döner, ekran bilgi notu gösterir. Deneme modunda bellekte örnek tahlillerle çalışır.
 */
import { supabase } from '../lib/supabase';
import { addDays, isoD, today } from '../lib/format';
import { demoKoopVeri } from '../domain/kooperatif';
import { kuralNormal, type KaliteKural, type KaliteTahlil } from '../domain/kalite';
import { hepsiniAl } from './sayfala';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ekYok = (e: any) => ['PGRST202', '42883', 'PGRST205', '42P01'].includes(e?.code) || /could not find|does not exist/i.test(e?.message ?? '');
export const KALITE_EK = 'Süt kalitesi için Supabase SQL Editor\'de 20270119000001_sut_kalitesi.sql (51. dosya) çalıştırılmalı.';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const cevir = (x: any): KaliteTahlil => ({ uyeId: x.uye_id, tarih: String(x.tarih), yag: x.yag == null ? undefined : Number(x.yag), protein: x.protein == null ? undefined : Number(x.protein),
  shs: x.shs == null ? undefined : Number(x.shs), bakteri: x.bakteri == null ? undefined : Number(x.bakteri) });

// ---------- Deneme modu (bellekte) ----------
let demoT: KaliteTahlil[] | null = null;
let demoK: KaliteKural | null = null;
function demoTahliller(): KaliteTahlil[] {
  if (demoT) return demoT;
  const { uyeler } = demoKoopVeri();
  let tohum = 11; const r = () => { tohum = (tohum * 9301 + 49297) % 233280; return tohum / 233280; };
  const L: KaliteTahlil[] = [];
  // son üç ayın 10'unda ve 25'inde tahlil (bugünden ileri olmayanlar)
  const T = today();
  for (let a = 2; a >= 0; a--) for (const g of [10, 25]) {
    const d = new Date(T.getFullYear(), T.getMonth() - a, g);
    if (d > T) continue;
    uyeler.forEach((u, i) => L.push({ uyeId: u.id, tarih: isoD(d), yag: Math.round((3.3 + r() * 0.8) * 100) / 100, protein: Math.round((3.0 + r() * 0.45) * 100) / 100,
      shs: Math.round(120 + r() * (i % 5 === 4 ? 700 : 350)), bakteri: Math.round(20 + r() * (i % 7 === 6 ? 180 : 90)) }));
  }
  demoT = L;
  return L;
}

export interface KaliteVeri { tahliller: KaliteTahlil[]; kural: KaliteKural | null }

/** Kooperatif: son 13 ayın tahlilleri ve kural; ek yoksa 'ek-yok' */
export async function kaliteGetir(koopId: string, demo: boolean): Promise<KaliteVeri | 'ek-yok'> {
  if (demo || !supabase) return { tahliller: demoTahliller(), kural: demoK };
  const bas = isoD(addDays(today(), -400));
  const sb = supabase;
  const [t, k] = await Promise.all([
    hepsiniAl((a, b) => sb.from('kooperatif_sut_kalite').select('uye_id,tarih,yag,protein,shs,bakteri').eq('kooperatif_id', koopId).gte('tarih', bas).order('tarih').order('uye_id').range(a, b), 20000),
    sb.from('kooperatif_kalite_ayar').select('kurallar').eq('kooperatif_id', koopId).maybeSingle(),
  ]);
  if (t.error) { if (ekYok(t.error)) return 'ek-yok'; throw t.error; }
  if (k.error) { if (ekYok(k.error)) return 'ek-yok'; throw k.error; }
  return { tahliller: (t.data ?? []).map(cevir), kural: k.data ? kuralNormal(k.data.kurallar) : null };
}

export interface TahlilGirdi { uyeId: string; yag?: number; protein?: number; shs?: number; bakteri?: number }
/** Bir tarihin tahlillerini yazar: değeri olan satır kaydedilir, tamamen boşaltılan satır silinir */
export async function kaliteKaydet(koopId: string, demo: boolean, tarih: string, satirlar: TahlilGirdi[]): Promise<void> {
  const dolu = satirlar.filter((s) => s.yag != null || s.protein != null || s.shs != null || s.bakteri != null);
  const bos = satirlar.filter((s) => !dolu.includes(s)).map((s) => s.uyeId);
  if (demo || !supabase) {
    const L = demoTahliller().filter((t) => !(t.tarih === tarih && satirlar.some((s) => s.uyeId === t.uyeId)));
    demoT = [...L, ...dolu.map((s) => ({ ...s, tarih }))].sort((a, b) => a.tarih.localeCompare(b.tarih));
    return;
  }
  if (dolu.length) {
    const r = await supabase.from('kooperatif_sut_kalite').upsert(dolu.map((s) => ({ kooperatif_id: koopId, uye_id: s.uyeId, tarih, yag: s.yag ?? null, protein: s.protein ?? null, shs: s.shs ?? null, bakteri: s.bakteri ?? null })), { onConflict: 'uye_id,tarih' });
    if (r.error) throw r.error;
  }
  if (bos.length) {
    const r = await supabase.from('kooperatif_sut_kalite').delete().eq('kooperatif_id', koopId).eq('tarih', tarih).in('uye_id', bos);
    if (r.error) throw r.error;
  }
}

export async function kuralKaydet(koopId: string, demo: boolean, k: KaliteKural): Promise<void> {
  if (demo || !supabase) { demoK = k; return; }
  const r = await supabase.from('kooperatif_kalite_ayar').upsert({ kooperatif_id: koopId, kurallar: k, guncelleme: new Date().toISOString() }, { onConflict: 'kooperatif_id' });
  if (r.error) throw r.error;
}

/** Çiftçi: kooperatifin bu çiftlik için girdiği tahliller (son ~13 ay) ve kural; ek yoksa boş */
export async function ciftciKalite(farmId: string, demo: boolean, bagliUye?: string): Promise<KaliteVeri> {
  if (demo || !supabase) return { tahliller: bagliUye ? demoTahliller().filter((t) => t.uyeId === bagliUye) : [], kural: demoK };
  const r = await supabase.rpc('ciftci_kooperatif_kalite', { p_farm: farmId, p_bas: isoD(addDays(today(), -400)) });
  if (r.error) { if (ekYok(r.error)) return { tahliller: [], kural: null }; throw r.error; }
  const L = (r.data ?? []) as { kurallar: unknown }[];
  const kural = L.find((x) => x.kurallar)?.kurallar;
  return { tahliller: L.map(cevir), kural: kural ? kuralNormal(kural) : null };
}

// Deneme modunda cariye işlenen prim açıklamaları (üye → açıklamalar)
const demoIslenen = new Map<string, Set<string>>();
/** Bu açıklamayla (ör. "Kalite primi – Kasım 2026") cariye işlenmiş, iptal edilmemiş satırı olan üyeler */
export async function primIslenenler(koopId: string, demo: boolean, aciklama: string): Promise<Set<string>> {
  if (demo || !supabase) return new Set([...demoIslenen].filter(([, A]) => A.has(aciklama)).map(([u]) => u));
  // Sürüm 4.94: sunucu bir istekte en çok 1000 satır verir; 1000'den çok üyede kalanlar "işlenmemiş" görünüp prim ikinci kez yazılabilirdi
  const r = await hepsiniAl((a, b) => supabase!.from('kooperatif_cari').select('id,uye_id', { count: 'exact' }).eq('kooperatif_id', koopId).eq('aciklama', aciklama).eq('iptal', false).order('id').range(a, b), undefined, true);
  if (r.error) { if (ekYok(r.error)) return new Set(); throw r.error; }
  return new Set((r.data ?? []).map((x) => x.uye_id as string));
}
export function demoPrimIsle(uyeIdler: string[], aciklama: string) { for (const u of uyeIdler) (demoIslenen.get(u) ?? demoIslenen.set(u, new Set()).get(u)!).add(aciklama); }

/** Testler için: deneme verisini sıfırlar */
export function kaliteDemoSifirla() { demoT = null; demoK = null; demoIslenen.clear(); }
