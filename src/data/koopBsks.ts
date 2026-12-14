/** Sürüm 4.18: BSKS icmali için üye işletme no ve inek sayısı (52. dosya: 20270120000001_bsks_icmal.sql). Deneme modunda bellekte. */
import { supabase } from '../lib/supabase';
import type { BsksBilgi } from '../domain/bsks';
import { hepsiniAl } from './sayfala';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ekYok = (e: any) => ['PGRST202', '42883', 'PGRST205', '42P01'].includes(e?.code) || /could not find|does not exist/i.test(e?.message ?? '');
export const BSKS_EK = 'İşletme no ve inek sayısını kaydetmek için Supabase SQL Editor\'de 20270120000001_bsks_icmal.sql (52. dosya) çalıştırılmalı.';

let demoB: Map<string, BsksBilgi> | null = null;
function demoBilgi(): Map<string, BsksBilgi> {
  if (!demoB) {
    // örnek: ilk üyelerin işletme no ve inek sayısı girilmiş, birkaçı eksik
    demoB = new Map();
    for (let i = 1; i <= 14; i++) if (i % 6) demoB.set('u' + i, { isletmeNo: 'TR42000' + String(100000 + i * 137), inekSayisi: i === 4 ? 2 : 6 + (i % 5) * 3 });
  }
  return demoB;
}

export async function bsksGetir(koopId: string, demo: boolean): Promise<Map<string, BsksBilgi> | 'ek-yok'> {
  if (demo || !supabase) return new Map(demoBilgi());
  const r = await hepsiniAl((a, b) => supabase!.from('kooperatif_uye_bsks').select('uye_id,isletme_no,inek_sayisi').eq('kooperatif_id', koopId).order('uye_id').range(a, b), 10000);
  if (r.error) { if (ekYok(r.error)) return 'ek-yok'; throw r.error; }
  return new Map((r.data ?? []).map((x) => [x.uye_id as string, { isletmeNo: (x.isletme_no as string | null) ?? undefined, inekSayisi: x.inek_sayisi == null ? undefined : Number(x.inek_sayisi) }]));
}

export async function bsksKaydet(koopId: string, demo: boolean, satirlar: ({ uyeId: string } & BsksBilgi)[]): Promise<void> {
  if (demo || !supabase) { const m = demoBilgi(); for (const s of satirlar) m.set(s.uyeId, { isletmeNo: s.isletmeNo, inekSayisi: s.inekSayisi }); return; }
  const r = await supabase.from('kooperatif_uye_bsks').upsert(satirlar.map((s) => ({ uye_id: s.uyeId, kooperatif_id: koopId, isletme_no: s.isletmeNo ?? null, inek_sayisi: s.inekSayisi ?? null })), { onConflict: 'uye_id' });
  if (r.error) throw r.error;
}
