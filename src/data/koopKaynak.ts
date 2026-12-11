/**
 * Kooperatif paneli veri katmanı (Sürüm 3.75). Gerçek sitede Supabase'ten (20261231000001_kooperatif.sql),
 * deneme modunda örnek verilerden çalışır. Kooperatif yetkilisi yalnız kendi kooperatifinin kayıtlarını görür (RLS).
 */
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { addDays, isoD, today } from '../lib/format';
import type { Kooperatif, KoopSut, KoopUye, UyeSatiri } from '../domain/kooperatif';
import type { Oturum } from '../state/AppContext';

export const KOOP_EK = 'Kooperatif eki (SQL) henüz çalıştırılmamış. Supabase SQL Editor\'de 20261231000001_kooperatif.sql dosyasını çalıştırın.';
/** Çiftlik uygulamasına geçmek isteyen kooperatif yetkilisi için (bu sekmede yönlendirme yapılmaz) */
export const KOOP_ATLA = 'agrovia_koop_atla';
export const koopAtlandi = () => { try { return sessionStorage.getItem(KOOP_ATLA) === '1'; } catch { return false; } };
export const koopAtla = (v: boolean) => { try { if (v) sessionStorage.setItem(KOOP_ATLA, '1'); else sessionStorage.removeItem(KOOP_ATLA); } catch { /* yok say */ } };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const koopCevir = (j: any): Kooperatif | null => (j && typeof j === 'object' && j.id ? { id: String(j.id), ad: String(j.ad ?? ''), il: String(j.il ?? ''), ilce: String(j.ilce ?? ''), rol: j.rol === 'personel' ? 'personel' : 'yonetici' } : null);

const onbellek = new Map<string, Kooperatif | null>();
/** Oturumdaki kişi bir kooperatifin yetkilisi mi? (sayfa başına bir kez sorulur) */
export async function koopBilgisiGetir(uid: string): Promise<Kooperatif | null> {
  if (onbellek.has(uid)) return onbellek.get(uid)!;
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('kooperatif_bilgisi');
  const k = error ? null : koopCevir(data);
  onbellek.set(uid, k);
  return k;
}
export const koopOnbellek = (uid?: string) => (uid && onbellek.has(uid) ? onbellek.get(uid)! : undefined);

/** Girişte: 'bekle' | 'koop' | 'ciftci' (deneme modunda ve sunucu yokken her zaman 'ciftci') */
export function useKoopDurum(oturum: Oturum | null): 'bekle' | 'koop' | 'ciftci' {
  const uid = oturum && !oturum.demo && supabase ? oturum.id : undefined;
  const [d, setD] = useState<'bekle' | 'koop' | 'ciftci'>(() => (!uid ? 'ciftci' : onbellek.has(uid) ? (onbellek.get(uid) ? 'koop' : 'ciftci') : 'bekle'));
  useEffect(() => {
    if (!uid) { setD('ciftci'); return; }
    let iptal = false;
    if (!onbellek.has(uid)) setD('bekle');
    void koopBilgisiGetir(uid).then((k) => { if (!iptal) setD(k ? 'koop' : 'ciftci'); });
    return () => { iptal = true; };
  }, [uid]);
  return d;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const uyeCevir = (r: any): KoopUye => ({ id: r.id, no: r.uye_no, ad: r.ad, telefon: r.telefon ?? undefined, koy: r.koy ?? undefined, aktif: r.aktif !== false, bagli: !!r.farm_id, davetKodu: r.davet_kodu });

/** Üyeler ve son 70 günün süt alımı (bu ay + geçen ayın aynı dönemi + 30 gün grafiği için yeter) */
export async function koopVeriGetir(koopId: string): Promise<{ uyeler: KoopUye[]; sut: KoopSut[]; bas: string }> {
  if (!supabase) return { uyeler: [], sut: [], bas: '9999-12-31' };
  const u = await supabase.from('kooperatif_uyeleri').select('id,uye_no,ad,telefon,koy,aktif,farm_id,davet_kodu').eq('kooperatif_id', koopId).order('uye_no').limit(5000);
  if (u.error) throw u.error;
  const bas = isoD(addDays(new Date(today().getFullYear(), today().getMonth() - 1, 1), -10));
  const sut = await koopSutAralik(koopId, bas);
  const uyeler = (u.data ?? []).map(uyeCevir).sort((a, b) => a.no.localeCompare(b.no, 'tr', { numeric: true }));
  return { uyeler, sut, bas };
}

/** [bas, bit) aralığındaki süt alımı (bit verilmezse bugüne kadar), 1000'erli sayfalarla */
export async function koopSutAralik(koopId: string, bas: string, bit?: string): Promise<KoopSut[]> {
  if (!supabase) return [];
  const sut: KoopSut[] = [];
  for (let i = 0; ; i += 1000) {
    let q = supabase.from('kooperatif_sut').select('uye_id,tarih,kg').eq('kooperatif_id', koopId).gte('tarih', bas);
    if (bit) q = q.lt('tarih', bit);
    const s = await q.order('tarih').order('uye_id').range(i, i + 999);
    if (s.error) throw s.error;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    sut.push(...(s.data ?? []).map((r: any) => ({ uyeId: r.uye_id, tarih: r.tarih, kg: Number(r.kg) })));
    if ((s.data ?? []).length < 1000) break;
  }
  return sut;
}

// ---------------- Aylık fiyat (20261231000002_kooperatif_2.sql; yoksa bu cihazda) ----------------
const yerelAnahtar = (koopId: string) => 'agrovia_koop_fiyat_' + koopId;
const yerelFiyat = (koopId: string): Record<string, number> => { try { return JSON.parse(localStorage.getItem(yerelAnahtar(koopId)) ?? '{}'); } catch { return {}; } };
/** Ay ('YYYY-MM') → kg fiyatı. yerel: SQL eki çalıştırılmamış, fiyatlar yalnız bu cihazda tutuluyor */
export async function koopFiyatlariGetir(koopId: string, demo: boolean): Promise<{ fiyat: Record<string, number>; yerel: boolean }> {
  if (demo || !supabase) return { fiyat: yerelFiyat(koopId), yerel: true };
  const r = await supabase.from('kooperatif_fiyatlari').select('ay,fiyat').eq('kooperatif_id', koopId);
  if (r.error) return { fiyat: yerelFiyat(koopId), yerel: true };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { fiyat: Object.fromEntries((r.data ?? []).map((x: any) => [String(x.ay).slice(0, 7), Number(x.fiyat)])), yerel: false };
}
export async function koopFiyatKaydet(koopId: string, ay: string, fiyat: number | null, yerel: boolean) {
  if (yerel || !supabase) {
    const f = yerelFiyat(koopId); if (fiyat) f[ay] = fiyat; else delete f[ay];
    try { localStorage.setItem(yerelAnahtar(koopId), JSON.stringify(f)); } catch { /* yok say */ }
    return;
  }
  const q = fiyat ? supabase.from('kooperatif_fiyatlari').upsert({ kooperatif_id: koopId, ay: ay + '-01', fiyat }, { onConflict: 'kooperatif_id,ay' })
    : supabase.from('kooperatif_fiyatlari').delete().eq('kooperatif_id', koopId).eq('ay', ay + '-01');
  const { error } = await q;
  if (error) throw error;
}

/** Bir günün süt alımını kaydeder: kg > 0 olanlar yazılır, silinenler (0/boş) kaldırılır */
export async function koopSutKaydet(koopId: string, tarih: string, yaz: { uyeId: string; kg: number }[], sil: string[]) {
  if (!supabase) return;
  if (yaz.length) {
    const { error } = await supabase.from('kooperatif_sut').upsert(yaz.map((x) => ({ kooperatif_id: koopId, uye_id: x.uyeId, tarih, kg: x.kg })), { onConflict: 'uye_id,tarih' });
    if (error) throw error;
  }
  if (sil.length) {
    const { error } = await supabase.from('kooperatif_sut').delete().eq('kooperatif_id', koopId).eq('tarih', tarih).in('uye_id', sil);
    if (error) throw error;
  }
}

export async function koopUyeKaydet(koopId: string, u: { id?: string; no: string; ad: string; telefon?: string; koy?: string; aktif: boolean }): Promise<KoopUye | null> {
  if (!supabase) return null;
  const satir = { uye_no: u.no.trim(), ad: u.ad.trim(), telefon: u.telefon?.trim() || null, koy: u.koy?.trim() || null, aktif: u.aktif };
  const q = u.id ? supabase.from('kooperatif_uyeleri').update(satir).eq('id', u.id) : supabase.from('kooperatif_uyeleri').insert({ ...satir, kooperatif_id: koopId });
  const { data, error } = await q.select('id,uye_no,ad,telefon,koy,aktif,farm_id,davet_kodu').single();
  if (error) throw error;
  return uyeCevir(data);
}

/** Toplu üye ekleme: aynı üye no zaten varsa o satır atlanır */
export async function koopUyeTopluEkle(koopId: string, satirlar: UyeSatiri[]): Promise<number> {
  if (!supabase || !satirlar.length) return 0;
  const { data, error } = await supabase.from('kooperatif_uyeleri')
    .upsert(satirlar.map((s) => ({ kooperatif_id: koopId, uye_no: s.no, ad: s.ad, telefon: s.telefon ?? null, koy: s.koy ?? null })), { onConflict: 'kooperatif_id,uye_no', ignoreDuplicates: true })
    .select('id');
  if (error) throw error;
  return (data ?? []).length;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function koopHata(e: any): string {
  const m = String(e?.message ?? '');
  if (e?.code === 'PGRST202' || e?.code === 'PGRST205' || /kooperatif_/.test(m) && /does not exist|schema cache/.test(m)) return KOOP_EK;
  if (e?.code === '23505') return 'Bu üye no zaten kayıtlı. Başka bir numara yazın.';
  if (e?.code === '42501' || /row-level|permission/i.test(m)) return 'Bu işlem için yetkiniz yok.';
  if (e?.code === '23514') return 'Değer geçersiz (ör. kilo 0\'dan büyük olmalı, tarih ileri olamaz).';
  if (/fetch|network/i.test(m)) return 'İnternet bağlantısı yok. Bağlantı gelince yeniden deneyin.';
  return m || 'Beklenmeyen bir hata oldu.';
}
