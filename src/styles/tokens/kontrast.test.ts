// Tasarım v2: token dosyalarındaki metin–zemin çiftleri ölçülür (metin ≥ 4,5:1, çerçeve ≥ 3:1); açık, koyu ve Güneş modunda.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const L = (h: string) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const oran = (a: string, b: string) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const CIFT: [string, string, number][] = [
  ['metin', 'zemin', 4.5], ['metin', 'yuzey', 4.5], ['metin-2', 'yuzey', 4.5], ['metin-2', 'zemin', 4.5], ['metin-2', 'yuzey-2', 4.5], ['metin-3', 'yuzey', 4.5], ['metin-3', 'zemin', 4.5],
  ['vurgu-ustu', 'vurgu', 4.5], ['vurgu-yumusak-ustu', 'vurgu-yumusak', 4.5], ['vurgu', 'yuzey', 4.5], ['vurgu', 'zemin', 4.5],
  ['uyari', 'uyari-zemin', 4.5], ['uyari', 'yuzey', 4.5], ['tehlike', 'tehlike-zemin', 4.5], ['tehlike', 'yuzey', 4.5], ['bilgi', 'bilgi-zemin', 4.5], ['bilgi', 'yuzey', 4.5],
  ['murekkep-ustu', 'murekkep', 4.5], ['cerceve', 'yuzey', 3], ['cerceve', 'zemin', 3], ['toprak', 'toprak-yumusak', 4.5], ['para-yumusak-ustu', 'para-yumusak', 4.5],
];

function bloklar(css: string, tema: string) {
  const al = (sec: string) => {
    const i = css.indexOf(sec); if (i < 0) return {};
    const a = css.indexOf('{', i), b = css.indexOf('}', a);
    return Object.fromEntries([...css.slice(a, b).matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
  };
  const r = `:root[data-gorunum="${tema}"]`;
  const acik = al(r + '{') as Record<string, string>; Object.assign(acik, al(r + ','));
  const koyu = { ...acik, ...al(r + '[data-theme="dark"]') };
  return { acik, koyu, 'güneş açık': { ...acik, ...al(r + '[data-gunes="on"]{') }, 'güneş koyu': { ...koyu, ...al(r + '[data-gunes="on"][data-theme="dark"]') } };
}

describe.each(['sakin'])('%s teması kontrastı', (tema) => {
  const css = readFileSync(`src/styles/tokens/${tema}.css`, 'utf8');
  for (const [mod, T] of Object.entries(bloklar(css, tema))) {
    it(mod, () => {
      const kotu = CIFT.filter(([a, b]) => /^#[0-9A-Fa-f]{6}$/.test(T[a] ?? '') && /^#[0-9A-Fa-f]{6}$/.test(T[b] ?? ''))
        .map(([a, b, en]) => ({ a, b, k: oran(T[a], T[b]), en })).filter((x) => x.k < x.en).map((x) => `${x.a}/${x.b} ${x.k.toFixed(2)}`);
      expect(kotu).toEqual([]);
      expect(Object.keys(T).length).toBeGreaterThan(20);
    });
  }
});
