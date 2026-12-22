/**
 * Agrovia – "asistan" sunucu işlevi (Agrovia AI Faz 1; 72. veritabanı dosyası ile birlikte).
 * İşin kendisi isle.ts'dedir. Bilgi dosyası `npm run ai:bilgi` ile üretilir.
 *
 * Gizli anahtar: GROQ_API_KEY'i işletme sahibi Supabase panelinde Edge Functions › Secrets bölümüne kendisi yazar; hiçbir dosyada
 * bulunmaz. SUPABASE_* değişkenlerini Supabase kendisi verir. Oturum burada kodla doğrulandığı için işlev verify_jwt kapalı kurulur.
 */
import bilgi from './bilgi.json' with { type: 'json' };
import type { Belge } from './arama.ts';
import { isle } from './isle.ts';
import { kur } from './saglayici.ts';

declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void } | undefined;

Deno.serve((req) => isle(req, {
  url: Deno.env.get('SUPABASE_URL')!, anon: Deno.env.get('SUPABASE_ANON_KEY')!, servis: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  bilgi: bilgi as Belge[],
  saglayici: (ad, model) => kur(ad, model, (k) => Deno.env.get(k)),
  arkaplan: (p) => { if (typeof EdgeRuntime !== 'undefined') EdgeRuntime.waitUntil(p); },
}));
