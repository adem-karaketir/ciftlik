// Sürüm 4.34: index.html'deki satır içi tema betiği değişirse vercel.json'daki CSP özeti de güncellenmeli (yoksa betik engellenir).
import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

describe('Güvenlik başlığı (CSP)', () => {
  const html = readFileSync('index.html', 'utf8');
  const vercel = JSON.parse(readFileSync('vercel.json', 'utf8'));
  const csp: string = vercel.headers[0].headers.find((h: { key: string }) => h.key === 'Content-Security-Policy').value;
  it('satır içi her betiğin sha256 özeti CSP\'de', () => {
    const betikler = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    expect(betikler.length).toBeGreaterThan(0);
    for (const b of betikler) expect(csp).toContain(`'sha256-${createHash('sha256').update(b).digest('base64')}'`);
  });
  it('temel kurallar: dış betik yok, çerçeveye alınamaz, Supabase ve harita izinli', () => {
    expect(csp).toMatch(/script-src 'self'( 'sha256-[^']+')+;/);
    expect(csp).not.toContain('unsafe-eval');
    for (const s of ["frame-ancestors 'none'", "object-src 'none'", 'wss://*.supabase.co', 'https://tile.openstreetmap.org', 'https://router.project-osrm.org', 'https://api.open-meteo.com'])
      expect(csp).toContain(s);
  });
});
