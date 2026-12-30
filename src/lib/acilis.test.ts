import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { sayfaHazir } from './acilis';

const kok = (n: number, iskelet: boolean) => ({ childElementCount: n, querySelector: () => (iskelet ? ({} as Element) : null) }) as unknown as HTMLElement;

describe('Açılış ekranı', () => {
  it('kök boşken ve iskelet görünürken kapanmaz, gerçek sayfa gelince kapanır', () => {
    expect(sayfaHazir(kok(0, false))).toBe(false);
    expect(sayfaHazir(kok(1, true))).toBe(false);
    expect(sayfaHazir(kok(1, false))).toBe(true);
  });
  it('dosyalar yerinde ve küçük (açılışı yavaşlatmasın)', () => {
    const html = readFileSync('index.html', 'utf8');
    expect(html).toContain("'/acilis/inek-2.'");
    for (const [d, kb] of [['public/acilis/inek-2.webm', 320], ['public/acilis/inek-2.mp4', 340], ['public/acilis/inek-2.webp', 90], ['src/acilis/ilk-kare.webp', 18]] as const) {
      expect(existsSync(d)).toBe(true);
      expect(statSync(d).size).toBeLessThan(kb * 1024);
    }
  });
});
