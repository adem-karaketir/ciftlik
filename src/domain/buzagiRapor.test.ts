import { describe, expect, it } from 'vitest';
import { addDays } from '../lib/format';
import { buzagiRaporu } from './buzagiRapor';
import type { Hayvan } from './types';

const T = new Date(2026, 11, 22);
const A = { bas: new Date(2026, 9, 1), bit: T };
const h = (id: string, p: Partial<Hayvan>) => ({ id, kupe: id, isim: '', cins: 'D', irk: 'Holstein', yasam: 'Aktif', giris: 'İşletmede doğdu', saglik: 'Sağlıklı', foto: '', isDemo: false, dob: new Date(2026, 9, 5), ...p }) as Hayvan;
const oldu = (tarih: Date, neden?: string) => ({ yasam: 'Öldü' as const, cikis: { tarih, neden } });

describe('buzağı raporu (Sürüm 4.73)', () => {
  it('aylara göre doğan ve ölen; satın alınan sayılmaz; toplam kayıp raporuyla aynı', () => {
    const r = buzagiRaporu([
      h('a', oldu(new Date(2026, 9, 20), 'İshal')), h('b', { cins: 'E' }), h('c', { dob: new Date(2026, 10, 3) }),
      h('d', { giris: 'Satın alındı' }), h('e', { alisTarihi: new Date(2026, 9, 9) }),
    ], A, T);
    expect(r.aylar.map((x) => [x.ay.getMonth(), x.dogan, x.olen])).toEqual([[9, 2, 1], [10, 1, 0], [11, 0, 0]]);
    expect([r.disi, r.erkek]).toEqual([2, 1]);
    expect(r.kayip).toMatchObject({ dogan: 3, olen: 1, nedenler: [['İshal', 1]] });
  });

  it('önce doğup dönemde ölen ayrı listelenir, orana katılmaz; 6 aydan büyük sayılmaz', () => {
    const r = buzagiRaporu([h('a', { dob: new Date(2026, 8, 1), ...oldu(new Date(2026, 9, 10)) }), h('b', { dob: new Date(2026, 0, 1), ...oldu(new Date(2026, 9, 10)) })], A, T);
    expect(r.oncekiOlenler.map((x) => [x.a.id, x.gun])).toEqual([['a', 39]]);
    expect(r.kayip).toMatchObject({ dogan: 0, olen: 0, oran: null });
  });

  it('kartı açılmamış ölü doğum bildirilir; kartı varsa iki kez sayılmaz', () => {
    const olay = (tarih: Date) => ({ olaylar: [{ id: 'o', olay: 'dogum' as const, tarih, sonuc: 'olu_dogum' }], dob: new Date(2020, 0, 1) });
    const d = new Date(2026, 10, 2);
    const r = buzagiRaporu([h('anne1', olay(d)), h('anne2', olay(d)), h('y', { anne: 'anne2', dob: d, ...oldu(d, 'Ölü doğum') })], A, T);
    expect(r.kartsizOluDogum.map((x) => x.anne.id)).toEqual(['anne1']);
    expect(r.kayip.ilkGun).toBe(1);
  });

  it('sütten kesme yaşı: ortalama, en erken, en geç; tahmini doğum tarihi ortalamaya katılmaz', () => {
    const k = (id: string, gun: number, p: Partial<Hayvan> = {}) => h(id, { dob: addDays(T, -100), sutKesildi: addDays(T, -100 + gun), ...p });
    const r = buzagiRaporu([k('a', 50), k('b', 61), k('c', 90, { dogumTahmini: true })], A, T);
    expect(r).toMatchObject({ ortKesme: 56, enErken: 50, enGec: 61 });
    expect(r.kesilen).toHaveLength(3);
    expect(buzagiRaporu([], A, T).ortKesme).toBeNull();
  });

  it('sütten kesme zamanı gelenler ve küpe eksikleri; eski ve sürüden çıkan hayvanlar girmez', () => {
    const y = (id: string, gun: number, p: Partial<Hayvan> = {}) => h(id, { dob: addDays(T, -gun), ...p });
    const r = buzagiRaporu([y('erken', 40), y('tam', 56), y('gec', 80), y('eski', 200), y('kesik', 70, { sutKesildi: T }), y('olen', 70, oldu(T)),
      y('k1', 20, { kupeGecici: true }), y('k2', 21, { kupeGecici: true }), y('k3', 30, { kupeGecici: true, ...oldu(T) })], A, T);
    expect(r.kesilecek.map((x) => x.a.id)).toEqual(['gec', 'tam']);
    expect(r.kupesiz.map((x) => [x.a.id, x.gecti])).toEqual([['k2', true], ['k1', false]]);
  });
});
