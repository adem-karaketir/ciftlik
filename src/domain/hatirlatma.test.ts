import { describe, expect, it } from 'vitest';
import { gorevVerilmis, hatirlatmalar } from './hatirlatma';
import type { Gorev, Hayvan, Yem } from './types';
import { addDays } from '../lib/format';

const T = new Date(2026, 11, 4);
let n = 0;
const H = (o: Partial<Hayvan>): Hayvan => ({ id: 'h' + ++n, kupe: 'TR' + n, isim: '', cins: 'D', dob: new Date(2022, 0, 1), irk: 'Holstein', yasam: 'Aktif',
  saglik: 'Sağlıklı', foto: '', isDemo: false, giris: 'Satın alındı', ...o } as Hayvan);
const tur = (L: { tur: string }[]) => L.map((x) => x.tur).sort();

describe('otomatik hatırlatmalar', () => {
  it('doğuma 10 gün kalan sağmal inek: doğum ve kuruya çıkarma', () => {
    const a = H({ sonDogum: new Date(2025, 10, 1), lakt: 'Sağmal', ureme: { d: 'gebe', t: addDays(T, -273), n: 1 } });
    const L = hatirlatmalar([a], [], {}, T);
    expect(tur(L)).toEqual(['dogum', 'kuru']);
    expect(L.find((x) => x.tur === 'dogum')!.aciklama).toContain('10 gün kaldı');
  });
  it('kuru inekte kuruya çıkarma istenmez; doğuma çok varsa hatırlatma yok', () => {
    expect(tur(hatirlatmalar([H({ sonDogum: new Date(2025, 10, 1), lakt: 'Kuru', ureme: { d: 'gebe', t: addDays(T, -273), n: 1 } })], [], {}, T))).toEqual(['dogum']);
    expect(hatirlatmalar([H({ sonDogum: new Date(2025, 10, 1), lakt: 'Sağmal', ureme: { d: 'gebe', t: addDays(T, -100), n: 1 } })], [], {}, T)).toEqual([]);
  });
  it('tohumlamanın 21. günü tekrar kızgınlık, 40. günü gebelik kontrolü', () => {
    expect(tur(hatirlatmalar([H({ sonDogum: new Date(2025, 10, 1), ureme: { d: 'tohum', t: addDays(T, -21), n: 1 } })], [], {}, T))).toEqual(['kizginlik']);
    expect(tur(hatirlatmalar([H({ sonDogum: new Date(2025, 10, 1), ureme: { d: 'tohum', t: addDays(T, -40), n: 1 } })], [], {}, T))).toEqual(['gebelik']);
  });
  it('doğum sonrası kontrol: doğum günü acil, 2. gün normal, 3. gün yok (Sürüm 3.51)', () => {
    const L0 = hatirlatmalar([H({ sonDogum: T, lakt: 'Sağmal' })], [], {}, T);
    expect(tur(L0)).toEqual(['dogumSonrasi']);
    expect(L0[0].oncelik).toBe('acil'); expect(L0[0].aciklama).toContain('ağız sütü');
    expect(hatirlatmalar([H({ sonDogum: addDays(T, -2), lakt: 'Sağmal' })], [], {}, T)[0].oncelik).toBe('normal');
    expect(hatirlatmalar([H({ sonDogum: addDays(T, -3), lakt: 'Sağmal' })], [], {}, T)).toEqual([]);
  });
  it('geçici numaralı buzağıya küpe tak: 20 günü geçince acil; küpe girilince yok (Sürüm 3.51)', () => {
    const L = hatirlatmalar([H({ dob: addDays(T, -5), kupeGecici: true })], [], {}, T);
    expect(tur(L)).toEqual(['kupe']); expect(L[0].aciklama).toContain('15 gün kaldı');
    expect(hatirlatmalar([H({ dob: addDays(T, -30), kupeGecici: true })], [], {}, T)[0].oncelik).toBe('acil');
    expect(hatirlatmalar([H({ dob: addDays(T, -5), kupeGecici: false })], [], {}, T)).toEqual([]);
  });
  it('sütten kesme yaşı gelen buzağı; kesilmişse yok', () => {
    expect(tur(hatirlatmalar([H({ dob: addDays(T, -56) })], [], {}, T))).toEqual(['sutten']);
    expect(hatirlatmalar([H({ dob: addDays(T, -56), sutKesildi: T })], [], {}, T)).toEqual([]);
  });
  it('çıkmış hayvan için hatırlatma yok; kritik yem için sipariş (yalnız yönetici)', () => {
    expect(hatirlatmalar([H({ yasam: 'Satıldı' as Hayvan['yasam'], dob: addDays(T, -56) })], [], {}, T)).toEqual([]);
    const y = { id: 'y1', ad: 'Süt yemi', grup: 'Konsantre', kg: 500 } as Yem;
    const L = hatirlatmalar([], [y], { y1: 100 }, T);
    expect(L).toHaveLength(1);
    expect(L[0]).toMatchObject({ tur: 'yem', oncelik: 'normal', yonetici: true, hedef: '/yem' });
    expect(hatirlatmalar([], [y], { y1: 10 }, T)).toEqual([]);
  });
  it('en az stok sınırının altındaki yem için hatırlatma (Sürüm 3.40)', () => {
    const y = { id: 'y2', ad: 'Saman', grup: 'Saman', kg: 400, minStokKg: 500 } as Yem;
    const L = hatirlatmalar([], [y], { y2: 10 }, T);
    expect(L).toHaveLength(1);
    expect(L[0].baslik).toContain('en az stoğun altında');
    expect(hatirlatmalar([], [{ ...y, kg: 600 }], { y2: 10 }, T)).toEqual([]);
    // hem kritik hem sınır altı: tek hatırlatma (sipariş)
    expect(hatirlatmalar([], [y], { y2: 100 }, T)).toHaveLength(1);
  });
  it('aynı iş görev olarak verilmişse ayrıca gösterilmez', () => {
    const [h] = hatirlatmalar([H({ dob: addDays(T, -56) })], [], {}, T);
    const g = { id: 'g', baslik: h.baslik, hayvanId: h.hayvanId, durum: 'bekliyor' } as Gorev;
    expect(gorevVerilmis(h, [g])).toBe(true);
    expect(gorevVerilmis(h, [{ ...g, durum: 'yapildi' }])).toBe(false);
  });
});
