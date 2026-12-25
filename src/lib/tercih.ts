/**
 * Kişisel görünüm tercihleri (Sürüm 3.38): tema, yazı boyutu, gebelik çubuğu görünümü.
 * Her kullanıcı kendi tercihini seçer. Önce cihazda kullanıcıya özel anahtarla tutulur; SQL eki
 * (user_preferences.gorunum) çalıştırılmışsa hesaba da yazılır, böylece başka cihazda aynı görünüm gelir.
 * Oturum yokken (giriş ekranı, örnek veri) cihazda son kullanılan görünüm geçerlidir.
 */
import { useSyncExternalStore } from 'react';
import { supabase } from './supabase';
import { store } from './storage';

export interface Tercihler { skin?: string; yazi?: string; gebelikGorunum?: string; rasyonGorunum?: string; /** Hayvanlar > Analiz: açık grafikler sırasıyla, virgülle (Sürüm 3.43) */ hayvanAnaliz?: string; /** Başlangıç rehberi durumu (Sürüm 3.44): 'adim:N;yapilanlar', 'bitti', 'atlandi' */ rehber?: string; /** Kooperatif paneli rehberi (Sürüm 3.76), aynı biçim */ koopRehber?: string; /** Ana sayfa fiyat kutularının görünümü (Sürüm 4.08) */ fiyatKutu?: string; /** Ana paneldeki hava kartı (Sürüm 5.22): 'kucuk' | 'buyuk'; seçilmemişse telefonda küçük, bilgisayarda büyük */ havaGorunum?: string; /** Sürüm 5.25: 'basit' büyük düğmeli sade görünüm; başka değer ya da boş: ayrıntılı */ mod?: string }
type Anahtar = keyof Tercihler;

const CIHAZ = 'tercih';
/** Eski sürümlerde tema ve yazı ayrı anahtarlarda tutuluyordu */
const cihazVarsayilan = (): Tercihler => ({ skin: store.get<string | undefined>('skin', undefined), yazi: store.get<string | undefined>('yazi', undefined), gebelikGorunum: store.get<string | undefined>('gebelikGorunum', undefined), ...store.get<Tercihler>(CIHAZ, {}) });
/** Hesaba geçerken cihazdaki görünüm devralınır; rehber ve analiz seçimi kişiye özeldir, devralınmaz */
const cihazdanKisiye = (): Tercihler => { const c = cihazVarsayilan(); delete c.rehber; delete c.koopRehber; delete c.hayvanAnaliz; delete c.mod; return c; };
/** Cihazda kalan son görünüm; basit mod kişiye özeldir, aynı telefondaki başkasına veya örnek veriye geçmez */
const cihazaYaz = (t: Tercihler) => { const c = { ...t }; delete c.mod; store.set(CIHAZ, c); };

let kim = '';
let T: Tercihler = cihazVarsayilan();
/** hesaba yazılabiliyor mu: null bilinmiyor, false SQL eki yok */
let hesapta: boolean | null = null;
const dinleyen = new Set<() => void>();
const bildir = () => dinleyen.forEach((f) => f());
const kisiAnahtar = () => (kim ? `${CIHAZ}_${kim}` : CIHAZ);

export function tercihAl<K extends Anahtar>(k: K): Tercihler[K] { return T[k]; }
/** Bu sekmede açık olan hesap ('' yok): uzun süren iş bitince kişi değişti mi diye bakılır (Sürüm 5.10) */
export const aktifKisi = () => kim;
export const tercihHesapta = () => hesapta;

export async function tercihYaz<K extends Anahtar>(k: K, v: Tercihler[K]): Promise<'hesap' | 'cihaz'> {
  T = { ...T, [k]: v };
  store.set(kisiAnahtar(), T);
  if (kim) cihazaYaz(T); // giriş ekranında son kullanılan görünüm
  bildir();
  const sb = supabase;
  if (!sb || !kim || hesapta === false) return 'cihaz';
  const { error } = await sb.from('user_preferences').upsert({ user_id: kim, gorunum: T }, { onConflict: 'user_id' });
  if (error) { if (/gorunum/.test(error.message)) hesapta = false; return 'cihaz'; }
  hesapta = true;
  return 'hesap';
}

/** Oturum değişince çağrılır: o kullanıcının tercihleri yüklenir (null: oturum yok veya örnek veri) */
export function tercihKullanici(id: string | null) {
  if ((id ?? '') === kim) return;
  kim = id ?? '';
  hesapta = null;
  T = kim ? { ...cihazdanKisiye(), ...store.get<Tercihler>(kisiAnahtar(), {}) } : cihazVarsayilan();
  bildir();
  const sb = supabase;
  if (!sb || !kim) return;
  const istenen = kim;
  void sb.from('user_preferences').select('gorunum').eq('user_id', istenen).maybeSingle().then(({ data, error }) => {
    if (istenen !== kim) return;
    if (error) { hesapta = false; bildir(); return; }
    hesapta = true;
    const g = (data as { gorunum?: Tercihler | null } | null)?.gorunum;
    if (g && typeof g === 'object') { T = { ...T, ...g }; store.set(kisiAnahtar(), T); cihazaYaz(T); }
    bildir();
  });
}

const abone = (f: () => void) => { dinleyen.add(f); return () => dinleyen.delete(f); };
/** Bir tercihi okuyan React kancası; geçersiz değerde varsayılan döner */
/** Ham tercih değeri (serbest metin tercihler için) */
/** Hesaptaki tercihler okundu mu (oturum yoksa veya Supabase yoksa hemen evet) */
const hazirMi = () => !supabase || !kim || hesapta !== null;
export function useTercihHazir(): boolean { return useSyncExternalStore(abone, hazirMi); }

export function useTercihHam(k: Anahtar): string | undefined { return useSyncExternalStore(abone, () => T[k]); }

export function useTercih<V extends string>(k: Anahtar, varsayilan: V, izinli: readonly V[]): V {
  const v = useSyncExternalStore(abone, () => T[k]);
  return (izinli as readonly string[]).includes(v ?? '') ? (v as V) : varsayilan;
}
