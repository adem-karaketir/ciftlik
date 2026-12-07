/** Tanıtım sitesi (Bölüm 42.2): uygulamanın her adresi siteden uygulamaya yönlenmeli; düğmeler ve yönlendirmeler aynı uygulama adresine gitmeli. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { UYGULAMA } from './src/ayar';

const vercel = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8')) as { redirects: { source: string; destination: string }[] };
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
/** sitede kendi sayfası olan adresler (yönlenmez) */
const SITEDE = new Set(['kvkk', 'kosullar', '*']);

describe('tanıtım sitesi yönlendirmeleri', () => {
  it('uygulamadaki her sayfa yolu için yönlendirme var', () => {
    const yollar = [...app.matchAll(/<Route path="\/?([^"/:]+)/g)].map((m) => m[1]).filter((y) => !SITEDE.has(y));
    expect(yollar.length).toBeGreaterThan(15);
    for (const y of yollar) expect(vercel.redirects.some((r) => r.source === '/' + y), y).toBe(true);
  });
  it('bütün yönlendirmeler ayar.ts\'deki uygulama adresine gider', () => {
    for (const r of vercel.redirects) expect(r.destination.startsWith(UYGULAMA + '/'), r.source).toBe(true);
  });
});
