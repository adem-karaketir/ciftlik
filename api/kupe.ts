/**
 * Küpe numarasıyla e-Devlet sorgusu (Sürüm 3.56; Bölüm 7.1).
 * Vercel sunucu fonksiyonu: e-Devlet "Küpe İle Büyükbaş Hayvan Sorgulama" hizmeti (e-Devlet girişi istemeyen, herkese açık sorgu)
 * işletme sahibinin isteğiyle kullanıcı adına sorgulanır; sonuç (küpe, doğum tarihi, ırk, tür, cinsiyet, durum, son aşılar) JSON döner.
 * - Yalnız giriş yapmış Agrovia kullanıcıları kullanabilir (Supabase oturumu doğrulanır; yayınlanabilir anahtar kullanılır, gizli anahtar yok).
 * - Kullanıcının e-Devlet şifresi istenmez/kullanılmaz; e-Devlet'e kullanıcı bilgisi gönderilmez, yalnız küpe numarası.
 * - e-Devlet sayfası değişir veya erişim kesilirse açık hata döner; uygulama elle (kopyala–yapıştır) yönteme düşer.
 */
import { edevletOku, type EdevletHayvan } from '../src/domain/edevlet.js';

const SORGU = 'https://www.turkiye.gov.tr/gtvh-kupe-ile-buyukbas-hayvan-sorgulama';
const UA = 'Mozilla/5.0 (compatible; Agrovia/1.0; kupe sorgusu)';

export interface KupeSonuc { kaynak: 'e-Devlet'; sorgulandi: string; hayvan: Omit<EdevletHayvan, 'dob' | 'asilar'> & { dob?: string; asilar: { tarih: string; grup: string }[] } }

const varlik = (s: string) => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&#(\d+);/g, (_, n: string) => String.fromCharCode(+n));
const isoGun = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Sonuç sayfasını düz yazıya çevirip okur. Kayıt yoksa null; sayfa tanınmazsa hata fırlatır. */
export function edevletHtmlOku(html: string): EdevletHayvan | null {
  const i = html.indexOf('resultContainer');
  if (i < 0) throw new Error('e-Devlet sonuç bölümü bulunamadı (sayfa değişmiş olabilir)');
  const j = html.indexOf('Sayfa Sonu', i);
  const parca = html.slice(i, j > 0 ? j : undefined)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<\/(dt|dd|tr|h\d|div|p|li)>/gi, '\n').replace(/<\/t[dh]>/gi, '\t').replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '');
  const metin = varlik(parca).split('\n').map((s) => s.replace(/[ \t]+$/g, '').replace(/^[ \t]+/g, '').replace(/[ ]{2,}/g, ' ')).filter(Boolean).join('\n');
  return edevletOku(metin);
}

/** Set-Cookie başlıklarından "ad=değer" listesi */
function cerezler(r: Response, onceki: Map<string, string>) {
  const h = r.headers as Headers & { getSetCookie?: () => string[] };
  const L = h.getSetCookie ? h.getSetCookie() : (r.headers.get('set-cookie') ?? '').split(/,(?=\s*[A-Za-z0-9_]+=)/);
  for (const c of L) { const m = /^\s*([^=;\s]+)=([^;]*)/.exec(c); if (m) onceki.set(m[1], m[2]); }
  return onceki;
}
const cerezYaz = (m: Map<string, string>) => [...m].map(([k, v]) => `${k}=${v}`).join('; ');

export async function edevletSorgula(kupe: string): Promise<EdevletHayvan | null> {
  const c = new Map<string, string>();
  const zaman = () => AbortSignal.timeout(12000);
  const r1 = await fetch(SORGU, { headers: { 'User-Agent': UA, Accept: 'text/html' }, signal: zaman() });
  if (!r1.ok) throw new Error('e-Devlet sorgu sayfası açılamadı (' + r1.status + ')');
  cerezler(r1, c);
  const token = /name="token"\s+value="([^"]+)"/.exec(await r1.text())?.[1];
  if (!token) throw new Error('e-Devlet sorgu formu bulunamadı (sayfa değişmiş olabilir)');
  const r2 = await fetch(SORGU + '?submit', {
    method: 'POST', redirect: 'manual', signal: zaman(),
    headers: { 'User-Agent': UA, Accept: 'text/html', 'Content-Type': 'application/x-www-form-urlencoded', Cookie: cerezYaz(c), Referer: SORGU },
    body: new URLSearchParams({ kupeNo: kupe, token }).toString(),
  });
  cerezler(r2, c);
  let html: string;
  if (r2.status >= 300 && r2.status < 400) {
    const yer = new URL(r2.headers.get('location') ?? '?asama=1', SORGU).toString();
    const r3 = await fetch(yer, { headers: { 'User-Agent': UA, Accept: 'text/html', Cookie: cerezYaz(c), Referer: SORGU }, signal: zaman() });
    if (!r3.ok) throw new Error('e-Devlet sonuç sayfası açılamadı (' + r3.status + ')');
    html = await r3.text();
  } else if (r2.ok) html = await r2.text();
  else throw new Error('e-Devlet sorgusu yanıt vermedi (' + r2.status + ')');
  return edevletHtmlOku(html);
}

const ortam = () => (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};

/** Supabase oturumu geçerli mi (yalnız giriş yapmış kullanıcılar sorgu yapabilir) */
async function oturumGecerli(yetki: string | null): Promise<boolean> {
  const e = ortam();
  const url = e.VITE_SUPABASE_URL ?? e.SUPABASE_URL, anahtar = e.VITE_SUPABASE_ANON_KEY ?? e.SUPABASE_ANON_KEY;
  if (!url || !anahtar) throw new Error('sunucuda Supabase adresi tanımlı değil');
  if (!yetki?.startsWith('Bearer ')) return false;
  const r = await fetch(url.replace(/\/$/, '') + '/auth/v1/user', { headers: { apikey: anahtar, Authorization: yetki }, signal: AbortSignal.timeout(8000) });
  return r.ok;
}

/** Sorgu hakkı: null = sorgulanabilir; metin = kullanıcıya gösterilecek sınır mesajı */
async function sorguIzni(yetki: string | null): Promise<string | null> {
  const e = ortam();
  const url = e.VITE_SUPABASE_URL ?? e.SUPABASE_URL, anahtar = e.VITE_SUPABASE_ANON_KEY ?? e.SUPABASE_ANON_KEY;
  if (!url || !anahtar || !yetki) return null;
  const r = await fetch(url.replace(/\/$/, '') + '/rest/v1/rpc/kupe_sorgu_izin', { method: 'POST', headers: { apikey: anahtar, Authorization: yetki, 'Content-Type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(8000) });
  if (!r.ok) return null; // fonksiyon yoksa (dosya çalıştırılmamış) veya geçici hata: sorguyu engelleme
  const m = (await r.json().catch(() => null)) as string | null;
  return typeof m === 'string' && m ? m : null;
}

const json = (v: unknown, durum = 200) => new Response(JSON.stringify(v), { status: durum, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store' } });

export async function GET(istek: Request): Promise<Response> {
  const no = (new URL(istek.url).searchParams.get('no') ?? '').replace(/[\s-]/g, '').toUpperCase();
  if (!/^TR\d{8,12}$/.test(no)) return json({ hata: 'Küpe numarası TR ile başlamalı ve 8–12 rakam olmalı.' }, 400);
  try {
    if (!(await oturumGecerli(istek.headers.get('authorization')))) return json({ hata: 'e-Devlet sorgusu için Agrovia hesabınızla giriş yapın.' }, 401);
  } catch {
    return json({ hata: 'Oturum doğrulanamadı, biraz sonra yeniden deneyin.' }, 503);
  }
  // Sürüm 4.51: kullanıcı başına sorgu sınırı (65. dosya, kupe_sorgu_izin). Dosya çalıştırılmamışsa sınır uygulanmaz.
  const izin = await sorguIzni(istek.headers.get('authorization')).catch(() => null);
  if (izin) return json({ hata: izin }, 429);
  try {
    const h = await edevletSorgula(no);
    if (!h || !h.kupe) return json({ hata: `e-Devlet'te ${no} numaralı büyükbaş hayvan bulunamadı. Numarayı kontrol edin.` }, 404);
    const sonuc: KupeSonuc = { kaynak: 'e-Devlet', sorgulandi: new Date().toISOString(),
      hayvan: { ...h, dob: h.dob ? isoGun(h.dob) : undefined, asilar: h.asilar.map((a) => ({ tarih: isoGun(a.tarih), grup: a.grup })) } };
    return json(sonuc);
  } catch (e) {
    return json({ hata: 'e-Devlet\'e şu an ulaşılamadı: ' + (e instanceof Error ? e.message : String(e)) }, 502);
  }
}
