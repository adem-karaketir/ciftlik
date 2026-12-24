/**
 * Yönetim paneline iki adımlı giriş (Sürüm 5.8, 87. dosya): şifreden sonra telefondaki uygulamanın 6 haneli kodu.
 * Asıl kilit veritabanındadır (platform_yonetici_mi). Eşleştirme anahtarı yalnız eşleştirme ekranında durur; hiçbir yere yazılmaz.
 */
import { supabase } from '../lib/supabase';
import { hataMesaji } from './yaz';

/** eski: 87. dosya çalıştırılmamış, panel iki adımsız çalışır */
export type YoneticiDurum = 'tamam' | 'kur' | 'kod' | 'eski' | 'hayir' | 'ek-yok' | 'hata';
export interface Cihaz { id: string; ad: string; tarih: Date }
export interface Eslesme { id: string; qr: string; anahtar: string; baglanti: string }
type Hata = { code?: string; message?: string; name?: string; status?: number };

const sb = () => { if (!supabase) throw new Error('Sunucu yok'); return supabase; };

const redMi = (e: Hata) => e.code === '42501'; // yetki reddi; gerisi bağlantı ya da sunucu sorunudur
export async function yoneticiDurumu(): Promise<YoneticiDurum> {
  const { data, error } = await sb().rpc('platform_yonetici_durum');
  if (!error) return data === 'tamam' || data === 'kur' || data === 'kod' ? data : 'hayir';
  if (error.code !== 'PGRST202') return redMi(error) ? 'hayir' : 'hata';
  const e = await sb().rpc('platform_yonetici_mi');
  return e.error ? (e.error.code === 'PGRST202' ? 'ek-yok' : redMi(e.error) ? 'hayir' : 'hata') : e.data === true ? 'eski' : 'hayir';
}

const yanlis = (e: Hata) => e.code === 'mfa_verification_failed' || /invalid totp/i.test(e.message ?? '');
export function ikiAdimHatasi(e: Hata): string {
  if (yanlis(e)) return 'Kod yanlış ya da süresi doldu. Telefondaki yeni kodu yazın.';
  if (e.status === 429 || /rate_limit/.test(e.code ?? '')) return 'Çok fazla deneme yapıldı. Birkaç dakika bekleyip yeniden deneyin.';
  if (/mfa_totp_(enroll|verify)_not_enabled/.test(e.code ?? '')) return 'İki adımlı giriş sunucuda kapalı. Supabase › Authentication › Multi-Factor bölümünden açılmalı.';
  if (e.code === 'insufficient_aal') return 'Önce telefonunuzdaki kodla giriş yapın.';
  return hataMesaji(e as Parameters<typeof hataMesaji>[0]);
}

async function etkenler() {
  const { data, error } = await sb().auth.mfa.listFactors();
  if (error) throw error;
  return data.all.filter((x) => x.factor_type === 'totp');
}
export async function cihazlar(): Promise<Cihaz[]> {
  return (await etkenler()).filter((x) => x.status === 'verified').map((x) => ({ id: x.id, ad: x.friendly_name || 'Cihaz', tarih: new Date(x.created_at) }));
}

/** Eşleştirmeyi başlatır; önceki yarım kalmış denemeleri siler. Kod onaylanana kadar giriş değişmez. */
export async function eslestirBasla(): Promise<Eslesme> {
  const L = await etkenler();
  for (const x of L.filter((f) => f.status !== 'verified')) await sb().auth.mfa.unenroll({ factorId: x.id });
  const adlar = new Set(L.filter((f) => f.status === 'verified').map((f) => f.friendly_name));
  let n = 1; while (adlar.has(`Cihaz ${n}`)) n++;
  const { data, error } = await sb().auth.mfa.enroll({ factorType: 'totp', friendlyName: `Cihaz ${n}`, issuer: 'Agrovia Yönetim' });
  if (error) throw error;
  return { id: data.id, qr: data.totp.qr_code, anahtar: data.totp.secret, baglanti: data.totp.uri };
}
export async function eslestirOnayla(id: string, kod: string): Promise<void> {
  const { error } = await sb().auth.mfa.challengeAndVerify({ factorId: id, code: kod });
  if (error) throw error;
}
/** Girişte kod: hangi cihazın kodu olduğu sorulmaz, eşleştirilmiş cihazlar sırayla denenir */
export async function kodGir(kod: string): Promise<void> {
  let son: Hata = { code: 'mfa_verification_failed' };
  for (const c of await cihazlar()) {
    const { error } = await sb().auth.mfa.challengeAndVerify({ factorId: c.id, code: kod });
    if (!error) return;
    son = error;
    if (!yanlis(error)) break;
  }
  throw son;
}
export async function cihazKaldir(id: string): Promise<void> {
  const { error } = await sb().auth.mfa.unenroll({ factorId: id });
  if (error) throw error;
  await sb().auth.refreshSession(); // son cihaz da kaldırıldıysa oturum hemen tek adıma döner
}
