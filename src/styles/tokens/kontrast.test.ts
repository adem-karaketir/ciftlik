// Beş temanın metin–zemin çiftleri ölçülür (metin ≥ 4,5:1; Güneş ≥ 7:1).
import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const L = (h: string) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const oran = (a: string, b: string) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const CIFT: [string, string][] = [
  ['text', 'bg'], ['text', 'surface'], ['text', 'surface-2'], ['text-2', 'bg'], ['text-2', 'surface'], ['text-2', 'surface-2'],
  ['primary-ink', 'primary'], ['primary', 'surface'], ['primary', 'bg'], ['primary', 'primary-soft'],
  ['ok', 'ok-soft'], ['ok', 'surface'], ['warn', 'warn-soft'], ['warn', 'surface'], ['danger', 'danger-soft'], ['danger', 'surface'], ['info', 'info-soft'], ['info', 'surface'], ['earth', 'earth-soft'],
];
const onalti = (h: string) => (h === 'white' ? '#ffffff' : h.length === 4 ? '#' + [...h.slice(1)].map((c) => c + c).join('') : h);
const oku = (dosya: string, sec: string) => {
  const css = readFileSync(dosya, 'utf8'), i = css.indexOf(sec); expect(i).toBeGreaterThanOrEqual(0);
  const a = css.indexOf('{', i);
  return Object.fromEntries([...css.slice(a, css.indexOf('}', a)).matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], onalti(m[2].trim())]));
};
const APP = 'src/styles/app.css';
it.each([
  ['vadi', APP, ':root[data-skin="vadi"]{', 4.5], ['gece', APP, ':root[data-skin="gece"]{', 4.5], ['gunes', APP, ':root[data-skin="gunes"]{', 7],
  ['cayir', 'src/styles/tokens/cayir.css', ':root[data-tema="cayir"][data-skin="vadi"]{', 4.5],
  ['kehribar', 'src/styles/tokens/kehribar.css', ':root[data-tema="kehribar"][data-skin="vadi"]{', 4.5],
])('%s teması kontrastı', (_ad, dosya, sec, en) => {
  const T = oku(dosya, sec);
  expect(CIFT.flat().filter((k) => !/^#[0-9A-Fa-f]{6}$/.test(T[k] ?? ''))).toEqual([]);
  // yumuşak renkli küçük etiketlerde alt sınır her temada 4,5
  expect(CIFT.map(([a, b]) => ({ ad: `${a}/${b}`, k: oran(T[a], T[b]), en: a.startsWith('text') || a === 'primary-ink' ? en : 4.5 })).filter((x) => x.k < x.en).map((x) => `${x.ad} ${x.k.toFixed(2)}`)).toEqual([]);
});

it('Kehribar: sarı düğmede ve koyu iş alanında yazı okunur', () => {
  const T = oku('src/styles/tokens/kehribar.css', ':root[data-tema="kehribar"]');
  for (const [a, b] of [[T.text, T.sari], [T.text, T['sari-bas']], ['#ffffff', T.primary], ['#b9cdc2', T.primary], ['#b9cdc2', '#1d3a2e'], [T['text-2'], '#e9e4cf'], ['#6f7e76', '#ffffff']]) expect(oran(a, b), `${a} / ${b}`).toBeGreaterThanOrEqual(4);
});
