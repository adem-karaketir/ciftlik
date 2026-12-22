/**
 * Agrovia AI – sunucuyla konuşma (72. dosya: 20270209000001_asistan.sql + "asistan" sunucu işlevi).
 * Dosya çalıştırılmadıysa veya AI kapalıysa `gorunur` false olur ve uygulamada hiçbir yerde görünmez.
 */
import { useEffect, useState } from 'react';
import { olaylar } from '../../supabase/functions/asistan/akis.ts';
import { supabase } from '../lib/supabase';

export interface AsistanDurum { gorunur: boolean; isletmeKapali: boolean; sebep: string | null; kalan: number; sinir: number }
export interface Kaynak { baslik: string; adres: string }
export type CevapTuru = 'cevap' | 'genel' | 'hazir' | 'ilac' | 'bulunamadi';
export type Olay =
  | { t: 'parca'; m: string }
  | { t: 'degistir'; m: string }
  | { t: 'bitti'; kaynaklar: Kaynak[]; kalan: number | null; tur: CevapTuru }
  | { t: 'hata'; kod: string; mesaj: string; kalan?: number };
export interface Gecmis { kim: 'ben' | 'asistan'; metin: string }

const KAPALI: AsistanDurum = { gorunur: false, isletmeKapali: false, sebep: 'kapali', kalan: 0, sinir: 0 };
const ORNEK: AsistanDurum = { gorunur: true, isletmeKapali: false, sebep: null, kalan: 0, sinir: 0 };

let onbellek: { farm: string; s: Promise<AsistanDurum | null> } | null = null;
const dinleyen = new Set<() => void>();

/** null: şu an öğrenilemedi (internet yok); saklanmaz, sonra yeniden sorulur */
export function asistanDurumGetir(farm: string, yenile = false): Promise<AsistanDurum | null> {
  if (!supabase) return Promise.resolve(ORNEK);
  if (!onbellek || onbellek.farm !== farm || yenile) {
    const s: Promise<AsistanDurum | null> = Promise.resolve(supabase.rpc('ai_durum', { p_farm: farm })).then(({ data, error, status }) => {
      if (error && !status) return null;
      const d = data as { gorunur?: boolean; isletme_kapali?: boolean; sebep?: string | null; kalan?: number; sinir?: number } | null;
      if (error || !d || typeof d !== 'object') return KAPALI;
      return { gorunur: d.gorunur === true, isletmeKapali: d.isletme_kapali === true, sebep: d.sebep ?? null, kalan: d.kalan ?? 0, sinir: d.sinir ?? 0 };
    }, () => null);
    const bu = { farm, s };
    onbellek = bu;
    void s.then((x) => { if (x === null && onbellek === bu) onbellek = null; });
  }
  return onbellek.s;
}

/** undefined: soruluyor */
export function useAsistanDurum(farm: string): AsistanDurum | null | undefined {
  const [d, setD] = useState<AsistanDurum | null | undefined>(undefined);
  useEffect(() => {
    let iptal = false;
    const al = () => void asistanDurumGetir(farm).then((x) => { if (!iptal) setD(x); });
    al(); dinleyen.add(al);
    return () => { iptal = true; dinleyen.delete(al); };
  }, [farm]);
  return d;
}

export async function asistanIsletmeKapat(farm: string, kapali: boolean): Promise<string | null> {
  if (!supabase) return null;
  const { error } = await supabase.rpc('ai_isletme_kapat', { p_farm: farm, p_kapali: kapali });
  if (error) return /yalnız işletme sahibi/.test(error.message) ? error.message : 'Kaydedilemedi. Biraz sonra yeniden deneyin.';
  onbellek = null;
  dinleyen.forEach((f) => f());
  return null;
}

const YOK = 'Agrovia AI\'ya ulaşılamadı. İnternetinizi kontrol edip yeniden deneyin.';

/** Soruyu gönderir, cevabı parça parça verir. Son olay her zaman 'bitti' veya 'hata'dır; iptal edilirse sessizce biter. */
export async function* asistanSor(farm: string, soru: string, gecmis: Gecmis[], iptal: AbortSignal): AsyncGenerator<Olay> {
  if (!supabase) {
    const { ornekCevap } = await import('../lib/asistanOrnek');
    const c = ornekCevap(soru, [...gecmis].reverse().find((x) => x.kim === 'ben')?.metin);
    for (const p of c.metin.match(/\S+\s*/g) ?? []) {
      await new Promise((r) => setTimeout(r, 18));
      if (iptal.aborted) return;
      yield { t: 'parca', m: p };
    }
    yield { t: 'bitti', kaynaklar: c.kaynaklar, kalan: null, tur: c.tur };
    return;
  }
  try {
    const { data, error } = await supabase.functions.invoke('asistan', { body: { farm, soru, gecmis: gecmis.slice(-4).map((x) => ({ kim: x.kim, metin: x.metin.slice(0, 400) })) }, signal: iptal });
    if (iptal.aborted) return;
    if (error) {
      const r = (error as { context?: unknown }).context;
      const j = r instanceof Response ? await r.json().catch(() => null) as { kod?: string; mesaj?: string; kalan?: number } | null : null;
      yield { t: 'hata', kod: j?.kod ?? 'baglanti', mesaj: j?.mesaj ?? YOK, kalan: j?.kalan };
      return;
    }
    const govde = data instanceof Response ? data.body : null;
    if (govde) for await (const s of olaylar(govde)) {
      let o: Olay;
      try { o = JSON.parse(s) as Olay; } catch { continue; }
      yield o;
      if (o.t === 'bitti' || o.t === 'hata') return;
    }
    if (!iptal.aborted) yield { t: 'hata', kod: 'kesildi', mesaj: 'Bağlantı koptu, cevap yarıda kaldı. Yeniden deneyin.' };
  } catch {
    if (!iptal.aborted) yield { t: 'hata', kod: 'baglanti', mesaj: YOK };
  }
}

/* ---------- Platform yöneticisi ---------- */
export type AiYayin = 'kapali' | 'yalniz_yonetici' | 'secili' | 'acik';
export interface AiOzet {
  ayar: { durum: AiYayin; saglayici: 'groq' | 'taklit'; model: string; kisi_sinir: number; isletme_sinir: number; genel_sinir: number };
  bugun: { soru: number; hak: number; hata: number };
  hafta: { soru: number; tamam: number; hata: number; bulunamadi: number; denetim: number; kisi: number; parca: number; ort_ms: number | null };
  isletmeler: { id: string; ad: string; secili: boolean; kapali: boolean }[];
}
/** null: 72. dosya çalıştırılmamış */
export async function aiOzetGetir(): Promise<AiOzet | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('ai_yonetim_ozet');
  const o = data as AiOzet | null;
  return error || !o?.ayar ? null : o;
}
export async function aiAyarla(a: AiOzet['ayar']): Promise<AiOzet> {
  if (!supabase) throw new Error('Sunucu yok');
  const { data, error } = await supabase.rpc('ai_ayarla', { p_durum: a.durum, p_saglayici: a.saglayici, p_model: a.model, p_kisi: a.kisi_sinir, p_isletme: a.isletme_sinir, p_genel: a.genel_sinir });
  if (error) throw new Error(error.message);
  onbellek = null;
  return data as AiOzet;
}
export async function aiIsletmeSec(farm: string, secili: boolean): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.rpc('ai_isletme_sec', { p_farm: farm, p_secili: secili });
  if (error) throw new Error(error.message);
  onbellek = null;
}
