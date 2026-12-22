import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { beklemeBul, UCRETSIZ } from '../../scripts/ai/karsilastir-cekirdek.ts';
import { kotaAc } from '../../scripts/ai/karsilastir-kota.ts';

let k = '', yol = '';
beforeEach(() => { k = mkdtempSync(join(tmpdir(), 'kota-')); yol = join(k, 'defter.json'); });
afterEach(() => rmSync(k, { recursive: true, force: true }));
const S = Date.UTC(2026, 5, 1);

it('iki ayrı deneme aynı sayaçtan düşer; modeller karışmaz', () => {
  const a = kotaAc(yol); for (let i = 0; i < 60; i++) a.bitir(a.ayir('m120', 3000, S - 7200_000 + i), 1500); a.kapat();
  const b = kotaAc(yol); for (let i = 0; i < 40; i++) b.bitir(b.ayir('m120', 3000, S - 3600_000 + i), 1500);
  expect(beklemeBul(b.cagrilar(), 'm120', 3000, UCRETSIZ, S)).toMatchObject({ gun: true }); expect(beklemeBul(b.cagrilar(), 'm20', 3000, UCRETSIZ, S)).toEqual({ ms: 0, gun: false }); b.kapat();
});
it('istek sırasında kapanan programın isteği tahmin kadar harcanmış sayılır', () => {
  const a = kotaAc(yol); a.ayir('m', 199_000, S); a.kapat();
  const b = kotaAc(yol); expect(beklemeBul(b.cagrilar(), 'm', 3000, UCRETSIZ, S + 120_000).gun).toBe(true); b.kapat();
});
it('aynı anda ikinci deneme çalışmaz; kapanmış programın kilidi temizlenir', () => {
  const a = kotaAc(yol); expect(() => kotaAc(yol)).toThrow(/çalışıyor/); a.kapat(); expect(existsSync(yol + '.kilit')).toBe(false);
  writeFileSync(yol + '.kilit', '2147483646'); kotaAc(yol).kapat();
});
it('bozuk defter sıfırlanmaz, hata verir; servisin bildirdiği sınır saklanır', () => {
  writeFileSync(yol, '{"cagri":'); expect(() => kotaAc(yol)).toThrow(); expect(existsSync(yol + '.kilit')).toBe(false);
  rmSync(yol); const a = kotaAc(yol); a.ayir('m', 1, S); a.sinirYaz('m', { dkParca: 6000 }); a.sinirYaz('m', { gunIstek: 50 }); a.kapat();
  const b = kotaAc(yol); expect(b.sinir('m')).toEqual({ dkParca: 6000, gunIstek: 50 }); b.kapat();
});
