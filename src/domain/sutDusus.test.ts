import { describe, expect, it } from 'vitest';
import { addDays, isoD } from '../lib/format';
import { bildirimPlani } from './bildirimPlan';
import type { InekSut } from './inekSut';
import { sutDususHatirlatmalari, sutDususleri, sutDususPlani } from './sutDusus';
import type { Hayvan } from './types';

const T = new Date(2026, 11, 23);
const AYAR = { sutTakip: 'hayvan' as const, olcumGunu: null };
const H = (id: string, o: Partial<Hayvan> = {}): Hayvan => ({ id, kupe: 'TR' + id, isim: '', cins: 'D', dob: new Date(2021, 0, 1), irk: 'Holstein', yasam: 'Aktif', saglik: 'Sağlıklı',
  foto: '', isDemo: false, giris: 'Satın alındı', lakt: 'Sağmal', sonDogum: addDays(T, -120), ...o } as Hayvan);
/** [kaç gün önce, sabah, akşam] */
const O = (id: string, L: [number, number | null, number | null][], ilacli = false): InekSut[] => L.flatMap(([g, s, a]) =>
  ([['sabah', s], ['aksam', a]] as const).filter(([, l]) => l != null).map(([sagim, litre]) => ({ hayvanId: id, tarih: isoD(addDays(T, -g)), sagim, litre, ilacli })));
const duz = (n = 8): [number, number, number][] => Array.from({ length: n }, (_, i) => [i + 2, 12, 10]);
const bul = (K: InekSut[], h: Hayvan[], ayar: Parameters<typeof sutDususleri>[2] = AYAR, d = T) => sutDususleri(K, h, ayar, d);

describe('süt düşüşü uyarısı', () => {
  it('son iki sağım birlikte %20 ve üstü düşünce uyarır; %35 ve üstü acil', () => {
    const r = bul(O('1', [...duz(), [1, 9, 7.5]]), [H('1')]);
    expect(r.inekler).toHaveLength(1);
    expect(r.inekler[0]).toMatchObject({ son: 16.5, olagan: 22, acil: false });
    expect(bul(O('1', [...duz(), [1, 7, 6]]), [H('1')]).inekler[0].acil).toBe(true);
    expect(bul(O('1', [...duz(), [1, 10, 8.5]]), [H('1')]).inekler).toEqual([]);
  });
  it('tek kötü sağım uyarı üretmez; akşam + ertesi sabah birlikte düşükse üretir', () => {
    expect(bul(O('1', [...duz(), [1, 12, 10], [0, 8, null]]), [H('1')]).inekler).toEqual([]);
    const r = bul(O('1', [...duz(), [1, 12, 6], [0, 8, null]]), [H('1')]).inekler;
    expect(r[0]).toMatchObject({ son: 14, olagan: 22 });
  });
  it('ölçülmeyen sağım düşüş sayılmaz', () => {
    expect(bul(O('1', [...duz(), [1, 12, null]]), [H('1')]).inekler).toEqual([]);
    expect(bul(O('1', [...duz(), [1, 12, null]]).concat({ hayvanId: '1', tarih: isoD(addDays(T, -1)), sagim: 'aksam', litre: null, ilacli: false }), [H('1')]).inekler).toEqual([]);
  });
  it('az ölçüm, eski ölçüm, tank takibi ve küçük litre farkı: uyarı yok', () => {
    expect(bul(O('1', [[3, 12, 10], [2, 12, 10], [1, 6, 5]]), [H('1')]).inekler).toEqual([]);
    const K = O('1', [...duz(), [1, 6, 5]]);
    expect(bul(K, [H('1')], AYAR, addDays(T, 1)).inekler).toEqual([]);
    expect(bul(K, [H('1')], { sutTakip: 'tank', olcumGunu: null }).inekler).toEqual([]);
    expect(bul(O('1', [...duz().map(([g]) => [g, 3, 3] as [number, number, number]), [1, 2.2, 2.2]]), [H('1')]).inekler).toEqual([]);
  });
  it('nedeni bilinen düşüşler: ilaç, tedavi, kuru, kuruya yakın, ağız sütü', () => {
    const K = O('1', [...duz(), [1, 6, 5]]);
    for (const o of [{ bekleme: { sut: addDays(T, 2) } }, { saglik: 'Tedavide' }, { lakt: 'Kuru' }, { yasam: 'Satıldı' },
      { ureme: { d: 'gebe', t: addDays(T, -212), n: 1 } }, { sonDogum: addDays(T, -7) }] as Partial<Hayvan>[]) expect(bul(K, [H('1', o)]).inekler, JSON.stringify(o)).toEqual([]);
    expect(bul(K, [H('1', { ureme: { d: 'gebe', t: addDays(T, -100), n: 1 } })]).inekler).toHaveLength(1);
  });
  it('ilaçlı günlerin sütü olağan değere girmez', () => {
    const K = [...O('1', duz(8).slice(4)), ...O('1', [[5, 5, 4], [4, 5, 4], [3, 5, 4], [2, 5, 4]], true), ...O('1', [[1, 8, 7]])];
    expect(bul(K, [H('1')]).inekler[0].olagan).toBe(22);
  });
  it('haftada bir ölçüm: 2 eski ölçüm yeter; uyarı bir sonraki ölçüme kadar kalır', () => {
    const A = { sutTakip: 'hayvan' as const, olcumGunu: 2 };
    const K = O('1', [[15, 12, 10], [8, 12, 10], [1, 8, 7]]);
    expect(bul(K, [H('1')], A).inekler).toHaveLength(1);
    expect(bul(K, [H('1')], A, addDays(T, 5)).inekler).toHaveLength(1);
    expect(bul(K, [H('1')], A, addDays(T, 6)).inekler).toEqual([]);
    // haftada yalnız sabah ölçülüyorsa iki haftanın sabahı birlikte bakılır
    expect(bul(O('1', [[29, 12, null], [22, 12, null], [15, 12, null], [8, 8, null], [1, 8, null]]), [H('1')], A).inekler).toHaveLength(1);
  });
  it('günlük toplam (tek) girilen inek', () => {
    const K: InekSut[] = [6, 5, 4, 3, 2, 1].map((g) => ({ hayvanId: '1', tarih: isoD(addDays(T, -g)), sagim: 'tek', litre: g === 1 ? 14 : 20, ilacli: false }));
    expect(bul(K, [H('1')]).inekler[0]).toMatchObject({ son: 14, olagan: 20 });
  });
  it('sürü birlikte düşünce tek uyarı; belirgin fazla düşen inek ayrıca', () => {
    const ids = ['1', '2', '3', '4', '5'], K = ids.flatMap((id) => O(id, [...duz(), id === '5' ? [1, 5, 4] : id === '4' ? [1, 12, 10] : [1, 9, 7.5]]));
    const r = bul(K, ids.map((id) => H(id)));
    expect(r.suru).toMatchObject({ olculen: 5, dusen: 4 });
    expect(r.inekler.map((x) => x.a.id)).toEqual(['5']);
    const L = sutDususHatirlatmalari(K, ids.map((id) => H(id)), AYAR, T);
    expect(L.map((x) => x.anahtar)).toEqual(['sutDusus:suru', 'sutDusus:5']);
  });
  it('telefon: dünkü ölçüm bir kez, ertesi sabah bildirilir; ileriki günlerde tekrar etmez', () => {
    const P = (K: InekSut[], ayar: Parameters<typeof sutDususPlani>[2] = AYAR) => bildirimPlani((d) => sutDususPlani(K, [H('1')], ayar, d), T, 6).map((x) => x.gun);
    expect(P(O('1', [...duz(), [1, 9, 7.5]]))).toEqual([isoD(T)]);
    expect(P(O('1', [...duz(), [1, 12, 10], [0, 9, 7.5]]))).toEqual([isoD(addDays(T, 1))]);
    expect(P(O('1', [[15, 12, 10], [8, 12, 10], [1, 6, 5]]), { sutTakip: 'hayvan', olcumGunu: 2 })).toEqual([isoD(T)]);
  });
});
