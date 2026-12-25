/**
 * Küpe numarasıyla e-Devlet sorgusu (Sürüm 3.56): sitenin kendi sunucu fonksiyonu (/api/kupe) e-Devlet'i sorgular.
 * Yalnız gerçek hesapta (giriş yapmış kullanıcı) çalışır; deneme modunda elle kopyala–yapıştır yöntemi kullanılır.
 */
import { supabase } from './supabase';
import type { EdevletHayvan } from '../domain/edevlet';
import type { KupeSonuc } from '../../api/kupe';

const tarih = (s: string) => { const [y, a, g] = s.split('-').map(Number); return new Date(y, a - 1, g); };

export async function kupeSorgula(no: string): Promise<{ hayvan?: EdevletHayvan; hata?: string; elle?: boolean; /** sunucu cevabının kodu (Sürüm 5.23: 404 kayıt yok, 429 sınır) */ durum?: number }> {
  if (!supabase) return { elle: true, hata: 'Deneme modunda e-Devlet sorgusu yapılmaz; aşağıdaki yöntemle kopyalayıp yapıştırabilirsiniz.' };
  const { data } = await supabase.auth.getSession();
  const jeton = data.session?.access_token;
  if (!jeton) return { elle: true, hata: 'Oturumunuz kapanmış; yeniden giriş yapın.' };
  try {
    const r = await fetch('/api/kupe?no=' + encodeURIComponent(no.replace(/\s/g, '')), { headers: { Accept: 'application/json', Authorization: 'Bearer ' + jeton }, signal: AbortSignal.timeout(30000) });
    const j = (await r.json().catch(() => null)) as (KupeSonuc & { hata?: string }) | null;
    if (!r.ok || !j?.hayvan) return { hata: j?.hata ?? 'e-Devlet sorgusu yapılamadı (' + r.status + ').', elle: r.status !== 404 && r.status !== 400, durum: r.status };
    const h = j.hayvan;
    return { hayvan: { ...h, dob: h.dob ? tarih(h.dob) : undefined, asilar: h.asilar.map((a) => ({ grup: a.grup, tarih: tarih(a.tarih) })) } };
  } catch {
    return { elle: true, hata: 'e-Devlet\'e ulaşılamadı (internet bağlantınızı kontrol edin).' };
  }
}
