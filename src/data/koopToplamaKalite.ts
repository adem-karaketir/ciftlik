/**
 * Sürüm 4.58: süt toplamada kalite – sıcaklık, alkol testi, numune numarası (20270205000001_toplama_kalite.sql, 68. dosya).
 * Kooperatifte gelişmiş ayar: varsayılan kapalı; yönetici açar ve sıcaklık sınırını belirler.
 * Deneme modunda bu tarayıcıda saklanır.
 */
import { supabase } from '../lib/supabase';
import { addDays, isoD, today } from '../lib/format';
import { hepsiniAl } from './sayfala';
import type { KaliteAyar, KaliteVardiya, ToplamaKalite } from '../domain/toplamaKalite';

export const TOPLAMA_KALITE_EK = "Toplamada kalite kaydı için Supabase SQL Editor'de 20270205000001_toplama_kalite.sql (68. dosya) çalıştırılmalı.";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ekYok = (e: any) => ['PGRST202', '42883', 'PGRST205', '42P01'].includes(e?.code) || /could not find the (function|table)|does not exist|schema cache/i.test(e?.message ?? '');
const hata = (message: string, code = '22023') => Object.assign(new Error(message), { code });

// ---------------- Deneme modu ----------------
const D_AYAR = 'agrovia_demo_koop_toplama_kalite_ayar';
const D_KAYIT = 'agrovia_demo_koop_toplama_kalite';
const oku = <T,>(k: string, v: T): T => { try { const j = localStorage.getItem(k); return j == null ? v : (JSON.parse(j) as T); } catch { return v; } };
const yaz = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* yok say */ } };
export const VARSAYILAN_AYAR: KaliteAyar = { acik: false, sinir: 8 };

/** Ayar; null: 68. dosya yok */
export async function kaliteAyarGetir(koopId: string, demo: boolean): Promise<KaliteAyar | null> {
  if (demo || !supabase) return oku<KaliteAyar>(D_AYAR, VARSAYILAN_AYAR);
  const r = await supabase.rpc('koop_toplama_ayar', { p_koop: koopId });
  if (r.error) { if (ekYok(r.error)) return null; throw r.error; }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const j = (r.data ?? {}) as any;
  return { acik: !!j.acik, sinir: Number(j.sinir ?? 8) };
}

export async function kaliteAyarKaydet(koopId: string, a: KaliteAyar, demo: boolean): Promise<void> {
  const sinir = Math.round(a.sinir * 10) / 10;
  if (!(sinir >= 1 && sinir <= 20)) throw hata('Sıcaklık sınırı 1 ile 20 °C arasında olmalı.');
  if (demo || !supabase) { yaz(D_AYAR, { acik: a.acik, sinir }); return; }
  const r = await supabase.rpc('koop_toplama_ayar_kaydet', { p_koop: koopId, p_acik: a.acik, p_sinir: sinir });
  if (r.error) throw ekYok(r.error) ? hata(TOPLAMA_KALITE_EK, 'P0001') : r.error;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const cevir = (x: any): ToplamaKalite => ({ uyeId: String(x.uye_id), tarih: String(x.tarih), vardiya: (['sabah', 'aksam'].includes(x.vardiya) ? x.vardiya : 'gun') as KaliteVardiya,
  sicaklik: x.sicaklik == null ? undefined : Number(x.sicaklik), alkol: x.alkol === 'pozitif' || x.alkol === 'negatif' ? x.alkol : undefined,
  numune: x.numune ?? undefined, yazan: x.guncelleyen_ad ?? undefined });

/** bas gününden bu yana kayıtlar (toplayıcı yalnız kendi üyelerini görür); 68. dosya yoksa boş */
export async function kaliteKayitlari(koopId: string, bas: string, demo: boolean): Promise<ToplamaKalite[]> {
  if (demo || !supabase) return oku<ToplamaKalite[]>(D_KAYIT, []).filter((x) => x.tarih >= bas);
  const r = await hepsiniAl((a, b) => supabase!.from('kooperatif_toplama_kalite').select('uye_id,tarih,vardiya,sicaklik,alkol,numune,guncelleyen_ad')
    .eq('kooperatif_id', koopId).gte('tarih', bas).order('tarih').order('uye_id').range(a, b), 20000);
  if (r.error) { if (ekYok(r.error)) return []; throw r.error; }
  return (r.data ?? []).map(cevir);
}

/** Yazar; üç alan da boşsa kayıt silinir */
export async function kaliteYaz(koopId: string, k: ToplamaKalite, demo: boolean, yazan?: string): Promise<void> {
  const sicaklik = k.sicaklik == null ? undefined : Math.round(k.sicaklik * 10) / 10;
  if (sicaklik != null && !(sicaklik >= -5 && sicaklik <= 45)) throw hata('Sıcaklık -5 ile 45 °C arasında olmalı.');
  const numune = k.numune?.trim() || undefined;
  if (numune && numune.length > 30) throw hata('Numune numarası en çok 30 karakter olabilir.');
  if (demo || !supabase) {
    if (k.tarih > isoD(today())) throw hata('İleri tarihe kayıt girilemez.');
    const L = oku<ToplamaKalite[]>(D_KAYIT, []).filter((x) => !(x.uyeId === k.uyeId && x.tarih === k.tarih && x.vardiya === k.vardiya));
    if (sicaklik != null || k.alkol || numune) L.push({ uyeId: k.uyeId, tarih: k.tarih, vardiya: k.vardiya, sicaklik, alkol: k.alkol, numune, yazan });
    // denemede 60 günden eskisi tutulmaz
    yaz(D_KAYIT, L.filter((x) => x.tarih >= isoD(addDays(today(), -60))));
    return;
  }
  const r = await supabase.rpc('koop_toplama_kalite_yaz', { p_koop: koopId, p_uye: k.uyeId, p_tarih: k.tarih, p_vardiya: k.vardiya,
    p_sicaklik: sicaklik ?? null, p_alkol: k.alkol ?? null, p_numune: numune ?? null });
  if (r.error) throw ekYok(r.error) ? hata(TOPLAMA_KALITE_EK, 'P0001') : r.error;
}

/** Çiftçi: bağlı olduğu kooperatifin toplamada girdiği kalite kayıtları ve sıcaklık sınırı */
export async function ciftciToplamaKalite(farmId: string, demo: boolean, demoBagli: boolean, gun = 45): Promise<{ kayit: ToplamaKalite[]; sinir: number }> {
  const bas = isoD(addDays(today(), -gun));
  if (demo || !supabase) {
    if (!demoBagli) return { kayit: [], sinir: 8 };
    const a = oku<KaliteAyar>(D_AYAR, VARSAYILAN_AYAR);
    return { kayit: oku<ToplamaKalite[]>(D_KAYIT, []).filter((x) => x.uyeId === 'u1' && x.tarih >= bas), sinir: a.sinir };
  }
  const r = await supabase.rpc('ciftci_kooperatif_toplama_kalite', { p_farm: farmId, p_bas: bas });
  if (r.error) { if (ekYok(r.error)) return { kayit: [], sinir: 8 }; throw r.error; }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const d = (r.data ?? []) as any[];
  return { kayit: d.map(cevir), sinir: d.length ? Number(d[0].sinir) : 8 };
}
