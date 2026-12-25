import { describe, expect, it } from 'vitest';
import { ayOrani, bagkurKesilmeyen, mustahsilAciklama, mustahsilDokumu, type OranKaydi } from './mustahsil';
import type { FinansVeri } from './koopPara';

const u = (id: string, no = id) => ({ id, no, ad: 'Üye ' + id, aktif: true, bagli: false, davetKodu: '' });
const U = [u('10'), u('2'), u('3'), u('4')];
const f = (sut: [string, string, number][]): FinansVeri => ({ baslangic: '2026-10-01', baslangicAyarli: true, cari: [], sut: sut.map(([uyeId, ay, kg]) => ({ uyeId, ay, kg })) });
const F = f([['10', '2026-11', 8849], ['2', '2026-11', 333.3], ['2', '2026-10', 500], ['3', '2026-10', 40]]);
const O = { stopaj: 1, bagkur: 2, borsa: 0.125 }, bos = new Map<string, number>(), yok = new Set<string>();

describe('müstahsil dökümü', () => {
  it('oran yazıldığı aydan geçerlidir; önceki ay değişmez', () => {
    const o = (ay: string, stopaj: number): OranKaydi => ({ ay, stopaj, bagkur: 0, borsa: 0 }), L = [o('2026-12', 2), o('2026-10', 1)];
    expect(ayOrani(L, '2026-09')).toBeNull();
    expect(ayOrani(L, '2026-11')?.stopaj).toBe(1);
    expect(ayOrani(L, '2026-12')?.stopaj).toBe(2);
    expect(ayOrani(L, '2027-03')?.stopaj).toBe(2);
  });
  it('Bağ-Kur kararı aydan başlar, sonra geri alınabilir', () => {
    const L = [{ uyeId: '2', ay: '2026-12', yok: false }, { uyeId: '2', ay: '2026-10', yok: true }, { uyeId: '3', ay: '2026-12', yok: true }];
    expect([...bagkurKesilmeyen(L, '2026-09')]).toEqual([]);
    expect([...bagkurKesilmeyen(L, '2026-11')]).toEqual(['2']);
    expect([...bagkurKesilmeyen(L, '2026-12')]).toEqual(['3']);
  });
  it('yalnız o ayın sütü; kesinti brütten ve kuruşa yuvarlı; toplam satırların toplamı', () => {
    const d = mustahsilDokumu(U, F, 19, '2026-11', O, yok, bos, bos);
    expect(d.satirlar.map((s) => s.uye.id)).toEqual(['2', '10']);
    expect(d.satirlar[1]).toMatchObject({ brut: 168131, stopaj: 1681.31, bagkur: 3362.62, borsa: 210.16, kesinti: 5254.09, net: 162876.91, cari: null, farkli: false });
    expect(d.satirlar[0]).toMatchObject({ brut: 6332.7, stopaj: 63.33, bagkur: 126.65, borsa: 7.92, kesinti: 197.9 });
    expect(d.toplam.kesinti).toBe(5451.99);
    expect(d.toplam.brut - d.toplam.kesinti).toBeCloseTo(d.toplam.net, 2);
    expect(d.islenecek).toHaveLength(2);
  });
  it('fiyat yoksa liste boş, oran yoksa kesinti yok', () => {
    expect(mustahsilDokumu(U, F, undefined, '2026-11', O, yok, bos, bos).satirlar).toEqual([]);
    const d = mustahsilDokumu(U, F, 19, '2026-11', null, yok, bos, bos);
    expect(d.toplam.kesinti).toBe(0); expect(d.islenecek).toEqual([]);
  });
  it('Bağ-Kur kesilmeyen üye; kalite primi ve kesintisi brüte girer', () => {
    const d = mustahsilDokumu(U, F, 19, '2026-11', O, new Set(['10']), new Map([['10', 869], ['2', -332.7]]), bos);
    expect(d.satirlar[1]).toMatchObject({ brut: 169000, stopaj: 1690, bagkur: 0, bagkurYok: true });
    expect(d.satirlar[0]).toMatchObject({ brut: 6000, stopaj: 60, bagkur: 120, borsa: 7.5 });
  });
  it('işlenmiş üye yeniden işlenmez; tutar değiştiyse farklı diye işaretlenir; sütü silinmiş ama kesintisi duran üye görünür', () => {
    const d = mustahsilDokumu(U, F, 19, '2026-11', O, yok, bos, new Map([['10', -5254.09], ['2', -100], ['3', -5]]));
    expect(d.islenecek).toEqual([]);
    expect(d.satirlar.map((s) => [s.uye.id, s.cari, s.farkli])).toEqual([['2', 100, true], ['3', 5, true], ['10', 5254.09, false]]);
    expect(d.farkli).toBe(2);
  });
  it('açıklama veritabanındaki tekrar korumasıyla aynı biçimde başlar', () => {
    expect(mustahsilAciklama('Kasım 2026')).toBe('Müstahsil kesintisi – Kasım 2026');
  });
});
