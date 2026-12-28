/**
 * Agrovia AI – sunucuyla konuşma (72. dosya: 20270209000001_asistan.sql, kooperatif için 73. dosya: 20270210000001_asistan_kooperatif.sql,
 * servis kotası ve onaylar için 74. dosya: 20270211000001_asistan_servis_kota.sql
 * aylık soru hakkı için 95. dosya: 20270307000001_asistan_aylik_hak.sql + "asistan" sunucu işlevi).
 * Dosya çalıştırılmadıysa veya AI kapalıysa `gorunur` false olur ve uygulamada hiçbir yerde görünmez.
 */
import { useEffect, useState } from 'react';
import { olaylar } from '../../supabase/functions/asistan/akis.ts';
import { GECMIS_ADET, SORU_SINIRI } from '../../supabase/functions/asistan/sinir.ts';
import type { Soran } from '../../supabase/functions/asistan/kapsam.ts';
import { supabase } from '../lib/supabase';

/** Sorunun adına sorulduğu yer: çiftlik, `koop` ise kooperatif */
export interface Yer { id: string; koop?: boolean }
const anahtar = (y: Yer) => (y.koop ? 'k:' : 'c:') + y.id;

export interface AsistanDurum { gorunur: boolean; isletmeKapali: boolean; sebep: string | null; kalan: number; sinir: number; /** 95. dosya: paketin aylık soru hakkı ve kalanı; aylık sınır yoksa veya dosya çalışmadıysa boş */ ayHak?: number | null; ayKalan?: number | null }
export interface Kaynak { baslik: string; adres: string; /** cevabın dayandığı, yazıdan aynen alınmış cümle */ alinti?: string }
/** `kayit`: yapay zekâdan değil, telefondaki kayıtlardan hesaplandı (domain/kayitCevap.ts; Sürüm 5.33) */
export type CevapTuru = 'cevap' | 'genel' | 'hazir' | 'ilac' | 'teshis' | 'bulunamadi' | 'kayit';
export type Olay =
  | { t: 'parca'; m: string }
  | { t: 'degistir'; m: string }
  | { t: 'bitti'; kaynaklar: Kaynak[]; kalan: number | null; /** dolan sınır: kota_kisi, kota_isletme, kota_genel, kota_ay */ dolu?: string | null; tur: CevapTuru; /** gönderilmeden silinen kişisel bilgi sayısı */ silinen?: number }
  | { t: 'hata'; kod: string; mesaj: string; kalan?: number; dolu?: string | null };

const KAPALI: AsistanDurum = { gorunur: false, isletmeKapali: false, sebep: 'kapali', kalan: 0, sinir: 0 };
const ORNEK: AsistanDurum = { gorunur: true, isletmeKapali: false, sebep: null, kalan: 0, sinir: 0 };

interface Kayit { s: Promise<AsistanDurum | null>; zaman: number; gun: string }
/** Hak bilgisi en çok 5 dakika saklanır; Türkiye'de gün değişince veya başka kullanıcı girince yeniden sorulur */
const TAZE = 5 * 60_000;
export const trGun = (t = Date.now()) => new Date(t + 3 * 3600_000).toISOString().slice(0, 10);
/** Türkiye'de gece yarısına kaç ms var (hak o an yenilenir; sunucunun saati biraz geri olabilir diye 5 sn eklenir) */
export const geceYarisinaKalan = (t = Date.now()) => 86_400_000 - ((t + 3 * 3600_000) % 86_400_000) + 5000;
const onbellek = new Map<string, Kayit>();
const dinleyen = new Set<() => void>();
const haberVer = () => dinleyen.forEach((f) => f());
const unut = () => { onbellek.clear(); haberVer(); };
let kim: string | null = null;
supabase?.auth.onAuthStateChange((_olay, o) => { const k = o?.user.id ?? null; if (k !== kim) { kim = k; unut(); } });

const bayat = (k: Kayit) => Date.now() - k.zaman > TAZE || k.gun !== trGun();
const yaz = (yer: Yer, s: Promise<AsistanDurum | null>) => {
  const a = anahtar(yer), k: Kayit = { s, zaman: Date.now(), gun: trGun() };
  onbellek.set(a, k);
  void s.then((x) => { if (x === null && onbellek.get(a) === k) onbellek.delete(a); });
};

/** null: şu an öğrenilemedi (internet yok); saklanmaz, sonra yeniden sorulur */
export function asistanDurumGetir(yer: Yer): Promise<AsistanDurum | null> {
  if (!supabase) return Promise.resolve(ORNEK);
  const k = onbellek.get(anahtar(yer));
  if (k && !bayat(k)) return k.s;
  const s: Promise<AsistanDurum | null> = Promise.resolve(yer.koop ? supabase.rpc('ai_koop_durum', { p_koop: yer.id }) : supabase.rpc('ai_durum', { p_farm: yer.id })).then(({ data, error, status }) => {
    if (error && !status) return null;
    const d = data as { gorunur?: boolean; isletme_kapali?: boolean; sebep?: string | null; kalan?: number; sinir?: number; ay_hak?: number | null; ay_kalan?: number | null } | null;
    if (error || !d || typeof d !== 'object') return KAPALI;
    return { gorunur: d.gorunur === true, isletmeKapali: d.isletme_kapali === true, sebep: d.sebep ?? null, kalan: d.kalan ?? 0, sinir: d.sinir ?? 0, ayHak: d.ay_hak ?? null, ayKalan: d.ay_kalan ?? null };
  }, () => null);
  yaz(yer, s);
  return s;
}
/** Bilgi sunucudan yeniden istenir ve açık bütün ekranlara duyurulur */
export function asistanDurumYenile(yer: Yer): void { onbellek.delete(anahtar(yer)); haberVer(); }
/** Cevapla birlikte gelen kalan hak ve dolan sınır hemen ekrana yazılır */
async function hakYaz(yer: Yer, kalan: number, dolu: string | null): Promise<void> {
  const d = await onbellek.get(anahtar(yer))?.s;
  if (d) { yaz(yer, Promise.resolve({ ...d, kalan, sebep: dolu })); haberVer(); }
}

/** undefined: soruluyor veya kimlik henüz belli değil. Gece yarısı ve uygulamaya geri dönünce tazelenir; internet yoksa son bilinen kalır. */
export function useAsistanDurum({ id, koop }: Yer): AsistanDurum | null | undefined {
  const [d, setD] = useState<AsistanDurum | null | undefined>(undefined);
  useEffect(() => {
    if (!id) return;
    let sira = 0, gece: ReturnType<typeof setTimeout>;
    // Ekran açık kaldıkça hak bilgisi düzenli yenilenir (ör. başka telefondan soru soruldu, yönetici AI'yı kapattı)
    const duzenli = setInterval(() => { if (document.visibilityState === 'visible') al(); }, TAZE + 1000);
    const al = () => { const n = ++sira; void asistanDurumGetir({ id, koop }).then((x) => { if (n === sira) setD((o) => x ?? o ?? null); }); };
    const geceKur = () => { gece = setTimeout(() => { al(); geceKur(); }, geceYarisinaKalan()); };
    const don = () => { if (document.visibilityState === 'visible') al(); };
    setD(undefined); al(); geceKur(); dinleyen.add(al);
    document.addEventListener('visibilitychange', don); window.addEventListener('online', don);
    return () => { sira = -1; clearTimeout(gece); clearInterval(duzenli); dinleyen.delete(al); document.removeEventListener('visibilitychange', don); window.removeEventListener('online', don); };
  }, [id, koop]);
  return d;
}

/** İşletme sahibi (çiftlikte) veya kooperatif yöneticisi kendi yerinde kapatıp açar; hata metni veya null */
export async function asistanKapat(yer: Yer, kapali: boolean): Promise<string | null> {
  if (!supabase) return null;
  const { error } = yer.koop ? await supabase.rpc('ai_koop_kapat', { p_koop: yer.id, p_kapali: kapali }) : await supabase.rpc('ai_isletme_kapat', { p_farm: yer.id, p_kapali: kapali });
  if (error) return /yalnız (işletme sahibi|kooperatif yöneticisi)/.test(error.message) ? error.message : 'Kaydedilemedi. Biraz sonra yeniden deneyin.';
  unut();
  return null;
}

const YOK = 'Agrovia AI\'ya ulaşılamadı. İnternetinizi kontrol edip yeniden deneyin.';

/**
 * Soruyu gönderir, cevabı parça parça verir. Son olay her zaman 'bitti' veya 'hata'dır; iptal edilirse sessizce biter.
 * `onceki`: yalnız kullanıcının kendi eski soruları. Yapay zekânın eski cevapları (özellikle genel bilgi) bağlam olarak geri gönderilmez.
 */
export async function* asistanSor(yer: Yer, soran: Soran, soru: string, onceki: string[], iptal: AbortSignal): AsyncGenerator<Olay> {
  if (!supabase) {
    const { ornekCevap } = await import('../lib/asistanOrnek');
    const c = ornekCevap(soru, onceki, soran);
    for (const p of c.metin.match(/\S+\s*/g) ?? []) {
      await new Promise((r) => setTimeout(r, 18));
      if (iptal.aborted) return;
      yield { t: 'parca', m: p };
    }
    yield { t: 'bitti', kaynaklar: c.kaynaklar, kalan: null, tur: c.tur };
    return;
  }
  try {
    const { data, error } = await supabase.functions.invoke('asistan', { body: { ...(yer.koop ? { koop: yer.id } : { farm: yer.id }), soru, gecmis: onceki.slice(-GECMIS_ADET).map((x) => ({ kim: 'ben', metin: x.slice(0, SORU_SINIRI) })) }, signal: iptal });
    if (iptal.aborted) return;
    if (error) {
      const r = (error as { context?: unknown }).context;
      const j = r instanceof Response ? await r.json().catch(() => null) as { kod?: string; mesaj?: string; kalan?: number } | null : null;
      if (j?.kod?.startsWith('kota_')) await hakYaz(yer, 0, j.kod);
      yield { t: 'hata', kod: j?.kod ?? 'baglanti', mesaj: j?.mesaj ?? YOK, kalan: j?.kalan };
      return;
    }
    const govde = data instanceof Response ? data.body : null;
    if (govde) for await (const s of olaylar(govde)) {
      let o: Olay;
      try { o = JSON.parse(s) as Olay; } catch { continue; }
      if ((o.t === 'bitti' || o.t === 'hata') && typeof o.kalan === 'number') await hakYaz(yer, o.kalan, o.dolu ?? null);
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
export interface AiServisSinir { servis_dk_istek: number; servis_gun_istek: number; servis_dk_parca: number; servis_gun_parca: number }
export interface AiOzet {
  ayar: { durum: AiYayin; saglayici: 'groq' | 'taklit'; model: string; kisi_sinir: number; isletme_sinir: number; genel_sinir: number } & Partial<AiServisSinir> & { zdr_onay?: string | null; sinir_onay?: string | null };
  /** gerçek servis çağrıları (son 1 dakika ve 24 saat); yoksa 74. dosya çalıştırılmamış */
  servis?: { gun_istek: number; gun_parca: number; dk_istek: number; dk_parca: number; belirsiz: number; bekle_son: string | null; gozlem: { gun_istek: number | null; dk_parca: number | null; dk_istek?: number | null; gun_parca?: number | null; zaman: string } | null };
  bugun: { soru: number; hak: number; hata: number };
  hafta: { soru: number; tamam: number; hata: number; bulunamadi: number; denetim: number; kisi: number; parca: number; ort_ms: number | null };
  isletmeler: { id: string; ad: string; secili: boolean; kapali: boolean }[];
  /** yoksa 73. dosya çalıştırılmamış */
  kooperatifler?: { id: string; ad: string; secili: boolean; kapali: boolean }[];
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
  unut();
  return data as AiOzet;
}
export async function aiServisAyarla(a: AiServisSinir): Promise<AiOzet> {
  if (!supabase) throw new Error('Sunucu yok');
  const { data, error } = await supabase.rpc('ai_servis_ayarla', { p_dk_istek: a.servis_dk_istek, p_gun_istek: a.servis_gun_istek, p_dk_parca: a.servis_dk_parca, p_gun_parca: a.servis_gun_parca });
  if (error) throw new Error(error.message);
  return data as AiOzet;
}
/** zdr: Groq'ta Zero Data Retention açık • sinir: Groq'un ücretsiz plan sınırlarına bakıldı */
export async function aiOnayla(tur: 'zdr' | 'sinir', onay: boolean): Promise<AiOzet> {
  if (!supabase) throw new Error('Sunucu yok');
  const { data, error } = await supabase.rpc('ai_onayla', { p_tur: tur, p_onay: onay });
  if (error) throw new Error(error.message);
  unut();
  return data as AiOzet;
}
export async function aiYerSec(yer: Yer, secili: boolean): Promise<void> {
  if (!supabase) return;
  const { error } = yer.koop ? await supabase.rpc('ai_koop_sec', { p_koop: yer.id, p_secili: secili }) : await supabase.rpc('ai_isletme_sec', { p_farm: yer.id, p_secili: secili });
  if (error) throw new Error(error.message);
  unut();
}
