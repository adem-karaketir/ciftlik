/** Sürüm 5.22: müstahsil dökümünün oranları ve Bağ-Kur kesilmeyen üyeler (88. dosya: 20270228000001_mustahsil_dokumu.sql). Deneme modunda bu tarayıcıda. */
import { supabase } from '../lib/supabase';
import { r2 } from '../lib/format';
import type { BagkurKaydi, OranKaydi } from '../domain/mustahsil';
import { demoCariAciklama } from './koopParaDemo';
import { hepsiniAl } from './sayfala';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ekYok = (e: any) => ['PGRST202', '42883', 'PGRST205', '42P01'].includes(e?.code) || /could not find|does not exist/i.test(e?.message ?? '');
export const MUSTAHSIL_EK = 'Müstahsil dökümü için Supabase SQL Editor\'de 20270228000001_mustahsil_dokumu.sql (88. dosya) çalıştırılmalı.';

export interface MustahsilAyar { oranlar: OranKaydi[]; bagkur: BagkurKaydi[] }
// Cari kayıtları gibi tarayıcıda saklanır; yoksa sayfa yenilenince işlenmiş kesintiler "farklı" görünürdü
const ANAHTAR = 'agrovia_demo_koop_mustahsil';
const demoOku = (): MustahsilAyar => { try { const d = JSON.parse(localStorage.getItem(ANAHTAR) ?? '') as MustahsilAyar; if (Array.isArray(d?.oranlar) && Array.isArray(d.bagkur)) return d; } catch { /* yok say */ } return { oranlar: [], bagkur: [] }; };
const demoYaz = (a: MustahsilAyar) => { try { localStorage.setItem(ANAHTAR, JSON.stringify(a)); } catch { /* yok say */ } };
const ayBasi = (ay: string) => ay + '-01';

/** 88. dosya çalıştırılmadıysa 'ek-yok' */
export async function mustahsilAyarGetir(koopId: string, demo: boolean): Promise<MustahsilAyar | 'ek-yok'> {
  if (demo || !supabase) return demoOku();
  const sb = supabase;
  const [o, b] = await Promise.all([
    sb.from('kooperatif_mustahsil_oran').select('ay,stopaj,bagkur,borsa').eq('kooperatif_id', koopId).order('ay'),
    hepsiniAl((x, y) => sb.from('kooperatif_mustahsil_uye').select('uye_id,ay,bagkur_yok', { count: 'exact' }).eq('kooperatif_id', koopId).order('uye_id').order('ay').range(x, y), undefined, true),
  ]);
  for (const r of [o, b]) if (r.error) { if (ekYok(r.error)) return 'ek-yok'; throw r.error; }
  return {
    oranlar: (o.data ?? []).map((x) => ({ ay: String(x.ay).slice(0, 7), stopaj: Number(x.stopaj), bagkur: Number(x.bagkur), borsa: Number(x.borsa) })),
    bagkur: (b.data ?? []).map((x) => ({ uyeId: x.uye_id as string, ay: String(x.ay).slice(0, 7), yok: !!x.bagkur_yok })),
  };
}

export async function oranKaydet(koopId: string, demo: boolean, o: OranKaydi): Promise<void> {
  if (demo || !supabase) { const a = demoOku(); demoYaz({ ...a, oranlar: [...a.oranlar.filter((x) => x.ay !== o.ay), o] }); return; }
  const r = await supabase.from('kooperatif_mustahsil_oran').upsert({ kooperatif_id: koopId, ay: ayBasi(o.ay), stopaj: o.stopaj, bagkur: o.bagkur, borsa: o.borsa }, { onConflict: 'kooperatif_id,ay' });
  if (r.error) throw r.error;
}

export async function bagkurKaydet(koopId: string, demo: boolean, b: BagkurKaydi): Promise<void> {
  if (demo || !supabase) { const a = demoOku(); demoYaz({ ...a, bagkur: [...a.bagkur.filter((x) => x.uyeId !== b.uyeId || x.ay !== b.ay), b] }); return; }
  const r = await supabase.from('kooperatif_mustahsil_uye').upsert({ kooperatif_id: koopId, uye_id: b.uyeId, ay: ayBasi(b.ay), bagkur_yok: b.yok }, { onConflict: 'uye_id,ay' });
  if (r.error) throw r.error;
}

/** Bu açıklamayla cariye yazılmış, iptal edilmemiş satırların üye başına (işaretli) toplamı. Okunamazsa hata verir: eksik bilgiyle kesinti yazılmasın */
export async function cariAciklamaToplami(koopId: string, demo: boolean, tur: 'kesinti' | 'duzeltme', aciklama: string): Promise<Map<string, number>> {
  const m = new Map<string, number>();
  const ekle = (u: string, t: number) => m.set(u, r2((m.get(u) ?? 0) + t));
  if (demo || !supabase) { for (const c of demoCariAciklama(aciklama)) if (c.tur === tur) ekle(c.uyeId, c.tutar); return m; }
  const r = await hepsiniAl((a, b) => supabase!.from('kooperatif_cari').select('id,uye_id,tutar', { count: 'exact' }).eq('kooperatif_id', koopId).eq('tur', tur).eq('aciklama', aciklama).eq('iptal', false).order('id').range(a, b), undefined, true);
  if (r.error) throw r.error;
  for (const x of r.data ?? []) ekle(x.uye_id as string, Number(x.tutar));
  return m;
}
