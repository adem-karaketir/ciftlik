import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addDays, today } from '../lib/format';
import { asiAdim, asiSira, asiSiraEkle, asiSiraSimdi, yeniAsilar } from './asiSira';
import type { Veri } from './kaynak';

const T = today(), DK = 60_000;
const asi = (grup: string, gun: number) => ({ grup, tarih: addDays(T, -gun) });
const veri = (ids: string[], asilar: unknown[] = []) => ({ hayvanlar: ids.map((id) => ({ id, kupe: 'TR' + id })), asilar, asiTurleri: [{ id: 't1', ad: 'Şap' }] }) as unknown as Veri;
let saat = 1_000_000;
const kur = (v: Veri, cevap: (k: string) => object) => {
  const sorgula = vi.fn(async (k: string) => cevap(k)), asiYaz = vi.fn(async (): Promise<string | null> => null);
  return { sorgula, asiYaz, d: { veri: () => v, cevrimici: () => true, sorgula, asiYaz, simdi: () => saat } };
};
const S = () => asiSira('k', 'f')!;
beforeEach(() => {
  const m = new Map<string, string>(); saat = 1_000_000;
  vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, x: string) => { m.set(k, x); }, removeItem: (k: string) => { m.delete(k); } });
});

it('aynı gün aynı aşı, tekrar satırı ve ileri tarih yazılmaz', () => {
  const v = veri(['1'], [{ hayvanId: '1', ad: 'Şap', turId: 't1', tarih: addDays(T, -10) }]);
  expect(yeniAsilar(v, '1', [asi('ŞAP', 10), asi('ŞAP', 200), asi('ŞAP', 200), asi('LSD', 30), asi('LSD', -5)], T).map((x) => [x.ad, x.turId])).toEqual([['Şap', 't1'], ['Nodüler ekzantem (LSD)', undefined]]);
});

describe('sıra', () => {
  it('tek tek ilerler, arada bekler, bitince özet kalır', async () => {
    const { d, sorgula, asiYaz } = kur(veri(['1', '2']), (k) => (k === 'TR1' ? { hayvan: { asilar: [asi('ŞAP', 10)] } } : { durum: 404 }));
    asiSiraEkle('k', 'f', ['1', '2']);
    await asiAdim('k', 'f', d); await asiAdim('k', 'f', d);
    expect(sorgula).toHaveBeenCalledTimes(1); expect(asiYaz).toHaveBeenCalledTimes(1);
    saat += 10_001; await asiAdim('k', 'f', d);
    expect(S()).toMatchObject({ ids: [], toplam: 2, asi: 1, yok: ['2'] });
    saat += DK; await asiAdim('k', 'f', d); expect(sorgula).toHaveBeenCalledTimes(2);
  });
  it('büyük sürüde 10 dakikada en çok 20 sorgu', async () => {
    const ids = Array.from({ length: 48 }, (_, i) => String(i)), { d, sorgula } = kur(veri(ids), () => ({ hayvan: { asilar: [] } }));
    asiSiraEkle('k', 'f', ids);
    for (let i = 0; i < 300; i++) { await asiAdim('k', 'f', d); saat += 2000; }
    expect(sorgula.mock.calls.length).toBeLessThanOrEqual(20); expect(sorgula.mock.calls.length).toBeGreaterThan(15);
  });
  it('üst üste hatada hayvan atlanmaz, ara açılır; sınır dolunca beklenir', async () => {
    const { d, sorgula } = kur(veri(['1']), () => ({ durum: 502, hata: 'ulaşılamadı' }));
    asiSiraEkle('k', 'f', ['1']);
    for (const dk of [2, 4, 60]) { await asiAdim('k', 'f', d); expect(S().sonraki - saat).toBe(dk * DK); saat = S().sonraki; }
    expect(S().ids).toEqual(['1']); expect(sorgula).toHaveBeenCalledTimes(3);
    const b = kur(veri(['1']), () => ({ durum: 429, hata: 'Bugünkü küpe sorgusu sınırına (300) ulaşıldı.' }));
    await asiAdim('k', 'f', b.d); expect(S().sonraki - saat).toBe(60 * DK);
    asiSiraSimdi('k', 'f'); expect(S().sonraki).toBe(0);
  });
  it('aşı yazılamazsa hayvan sırada kalır', async () => {
    const { d, asiYaz } = kur(veri(['1']), () => ({ hayvan: { asilar: [asi('ŞAP', 1)] } })); asiYaz.mockResolvedValue('yetki yok');
    asiSiraEkle('k', 'f', ['1']); await asiAdim('k', 'f', d);
    expect(S()).toMatchObject({ ids: ['1'], asi: 0, bekle: 'yetki yok' });
  });
  it('internet yokken sorgu gitmez; silinen hayvan sonunda atlanır', async () => {
    const { d, sorgula } = kur(veri([]), () => ({}));
    asiSiraEkle('k', 'f', ['x']); await asiAdim('k', 'f', { ...d, cevrimici: () => false }); expect(S().kayip).toBe(0);
    for (let i = 0; i < 12; i++) { await asiAdim('k', 'f', d); saat += 10_001; }
    expect(S().ids).toEqual([]); expect(sorgula).not.toHaveBeenCalled();
  });
  it('sorgu sürerken eklenen hayvanlar kaybolmaz', async () => {
    const { d } = kur(veri(['1', '2']), () => { asiSiraEkle('k', 'f', ['2']); return { hayvan: { asilar: [] } }; });
    asiSiraEkle('k', 'f', ['1']); await asiAdim('k', 'f', d);
    expect(S()).toMatchObject({ ids: ['2'], toplam: 2 });
  });
});
