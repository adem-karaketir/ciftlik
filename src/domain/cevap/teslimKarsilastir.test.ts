import { describe, expect, it } from 'vitest';
import { addDays, isoD } from '../../lib/format';
import type { SutGun, Teslimat } from '../types';
import { teslimKarsilastir } from './teslimKarsilastir';

const B = new Date(2026, 10, 1), S = addDays(B, 29);
const sut = (f: (i: number) => number | null) => Object.fromEntries(Array.from({ length: 30 }, (_, i) => { const n = f(i); return [isoD(addDays(B, i)), n === null ? null : ({ total: n, sold: n, calf: 0, ext: 0, ilacli: 0, dokulen: 0 } as SutGun)]; }));
const tes = (f: (i: number) => [number, number] | null) => Array.from({ length: 30 }, (_, i) => { const x = f(i); return x && ({ id: String(i), d: addDays(B, i), teslimKg: x[0], kabulKg: x[1], bf: 1, tutar: 0, kgL: 1 } as Teslimat); }).filter((t): t is Teslimat => !!t);

describe('süt teslimi karşılaştırması', () => {
  it('iki günde bir alınan süt fark sayılmaz (tankta bekleyen)', () => expect(teslimKarsilastir(sut(() => 100), tes((i) => (i % 2 ? [200, 200] : null)), B, S)).toMatchObject({ durum: 'yakin', fark: 0 }));
  it('son günün sütü tankta kaldıysa eksik denmez', () => expect(teslimKarsilastir(sut(() => 100), tes((i) => (i ? [100, 100] : null)), B, S)).toMatchObject({ durum: 'yakin', fark: -100, pay: 100 }));
  it('düzenli eksik yazım görünür; teslimatta yazılı ret ayrıca verilir', () => expect(teslimKarsilastir(sut(() => 100), tes((i) => (i === 3 ? [100, 0] : [100, 95]))
    , B, S)).toMatchObject({ durum: 'eksik', ayrilan: 3000, kabul: 2755, fark: -245, kabulEdilmeyen: 245 }));
  it('çiftlikte süt kaydı eksikse kooperatif fazla yazmış gibi gösterilmez', () => { const r = teslimKarsilastir(sut((i) => (i < 10 ? null : 100)), tes(() => [100, 100]), B, S); expect(r).toMatchObject({ durum: 'yetersiz', kayitGun: 20, kayitsizTeslim: 10 }); });
  it('teslimat yoksa veya dönem kısaysa karşılaştırma yok', () => { expect(teslimKarsilastir(sut(() => 100), [], B, S).durum).toBe('yetersiz'); expect(teslimKarsilastir(sut(() => 100), tes(() => [100, 100]), B, addDays(B, 3)).durum).toBe('yetersiz'); });
  it('yazılmamış birkaç gün "fazla teslim" gibi gösterilmez; günlerle açıklanamayan fazlalık söylenir', () => { expect(teslimKarsilastir(sut((i) => (i < 2 ? null : 100)), tes(() => [100, 100]), B, S)).toMatchObject({ durum: 'kayitsiz', fark: 200 }); expect(teslimKarsilastir(sut((i) => (i < 2 ? null : 100)), tes(() => [115, 115]), B, S).durum).toBe('fazla'); });
  it('yalnız bir sağımı yazılmış günler de fazlalık gibi gösterilmez', () => { const g = sut((i) => (i < 3 ? 50 : 100)); Object.values(g).forEach((x) => Object.assign(x!, x!.sold === 50 ? { sabah: 50, aksam: null } : { sabah: 50, aksam: 50 })); const r = teslimKarsilastir(g, tes(() => [100, 100]), B, S); expect(r).toMatchObject({ durum: 'kayitsiz', yarimGun: 3 }); expect(teslimKarsilastir(g, tes(() => [100, 100]), B, S, 1).yarimGun).toBe(0); Object.values(g).forEach((x) => Object.assign(x!, { sold: 50, sabah: 50, aksam: null })); expect(teslimKarsilastir(g, tes(() => [100, 100]), B, S).durum).toBe('yetersiz'); });
  it('fazla yazım da söylenir', () => expect(teslimKarsilastir(sut(() => 100), tes(() => [110, 110]), B, S)).toMatchObject({ durum: 'fazla', fark: 300 }));
});
