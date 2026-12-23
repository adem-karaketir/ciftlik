import { describe, expect, it } from 'vitest';
import { cakismaMesaji, cakismaMi, gunBirlestir, olcumBirlestir, type SutOnceki } from './sutBirlestir';
import { isoD, today } from '../lib/format';

const g = (x: Partial<SutOnceki> = {}): SutOnceki => ({ sabah: null, aksam: null, toplam: (x.sabah ?? 0) + (x.aksam ?? 0), buzagi: 0, harici: 0, dokulen: 0, ilacli: 0, tek: false, ilacliOnay: false, not: '', ...x });

describe('gunBirlestir', () => {
  it('kayıt yoksa girdi olduğu gibi yazılır', () => expect(gunBirlestir(null, { ...g({ sabah: 20, buzagi: 3 }), onceki: null }).yeni).toMatchObject({ sabah: 20, toplam: 20, buzagi: 3 }));
  it('kendi kaydını düzeltir (araya giren yok)', () => {
    const b = g({ sabah: 20, aksam: 18, harici: 2 });
    expect(gunBirlestir(b, { ...g({ sabah: 22, aksam: 18, harici: 0 }), onceki: b })).toMatchObject({ yeni: { sabah: 22, toplam: 40, harici: 0 }, cakisma: [], ayni: false });
  });
  it('değişiklik yoksa sunucudaki aynen kalır', () => { const b = g({ sabah: 20 }), su = g({ sabah: 25, aksam: 9, not: 'x' }); expect(gunBirlestir(su, { ...b, onceki: b })).toMatchObject({ yeni: su, ayni: true, cakisma: [] }); });
  it('günlük toplam ↔ sabah/akşam: araya giren varsa çakışma, yoksa kullanıcının seçimi', () => {
    const tek = g({ toplam: 40, tek: true });
    expect(gunBirlestir(tek, { ...g({ sabah: 22, aksam: 20 }), onceki: tek }).yeni).toMatchObject({ sabah: 22, aksam: 20, toplam: 42, tek: false });
    expect(gunBirlestir(tek, { ...g({ sabah: 22 }), onceki: null }).cakisma[0]).toMatch(/Günün toplamı: sizinki 22 L, kayıtlı olan 40 L/);
    const iki = g({ sabah: 20, aksam: 18 });
    expect(gunBirlestir(iki, { ...g({ toplam: 45, tek: true }), onceki: iki }).yeni).toMatchObject({ sabah: null, aksam: null, toplam: 45, tek: true });
    expect(gunBirlestir(iki, { ...g({ toplam: 45, tek: true }), onceki: null }).cakisma).toHaveLength(1);
    expect(gunBirlestir(iki, { ...g({ toplam: 45, tek: true }), onceki: null, zorla: true })).toMatchObject({ cakisma: [], yeni: { toplam: 45 } });
  });
  it('dünkünden öneri olarak gelen buzağı sütü çakışma yaratmaz; kullanıcının yazdığı yaratır', () => {
    const su = g({ aksam: 18, buzagi: 4 });
    expect(gunBirlestir(su, { ...g({ sabah: 20, buzagi: 3 }), onceki: null, buzagiOneri: 3 })).toMatchObject({ cakisma: [], yeni: { buzagi: 4 } });
    expect(gunBirlestir(su, { ...g({ sabah: 20, buzagi: 5 }), onceki: null, buzagiOneri: 3 }).cakisma[0]).toMatch(/Buzağılara/);
    expect(gunBirlestir(g({ aksam: 18 }), { ...g({ sabah: 20, buzagi: 3 }), onceki: null, buzagiOneri: 3 }).yeni.buzagi).toBe(3);
  });
  it('iki not da korunur, yeniden gönderilince çoğalmaz', () => {
    const r = gunBirlestir(g({ sabah: 5, not: 'B' }), { ...g({ sabah: 5, not: 'A' }), onceki: null }).yeni; expect(r.not).toBe('B / A');
    expect(gunBirlestir(r, { ...g({ sabah: 5, not: 'A' }), onceki: null }).yeni.not).toBe('B / A');
  });
  it('veritabanının 0,1 yuvarlaması değişiklik sayılmaz', () => expect(gunBirlestir(g({ sabah: 12.6 }), { ...g({ sabah: 12.55 }), onceki: null })).toMatchObject({ cakisma: [], ayni: true }));
});

describe('olcumBirlestir', () => {
  const T = today(), K = [{ hayvanId: 'a', tarih: isoD(T), sagim: 'sabah' as const, litre: 14, ilacli: false }];
  it('dokunulmayan kalır, başka sağım ve listede olmayan inek etkilenmez', () => {
    const r = olcumBirlestir([...K, { ...K[0], hayvanId: 'kuru' }, { ...K[0], sagim: 'aksam' }], T, 'sabah', [{ hayvanId: 'a', litre: null, ilacli: false, onceki: null }, { hayvanId: 'b', litre: 9, ilacli: false, onceki: null }]);
    expect(r.degisen).toEqual([{ hayvanId: 'b', litre: 9, ilacli: false }]); expect(r.kayitlar).toHaveLength(4);
  });
  it('aynı inek iki yerde farklı: çakışma; zorla: benimki', () => {
    const o = [{ hayvanId: 'a', litre: 10, ilacli: false, onceki: null }];
    expect(olcumBirlestir(K, T, 'sabah', o)).toMatchObject({ degisen: [], cakisma: [{ hayvanId: 'a', benim: 10, kayitli: 14 }] });
    expect(olcumBirlestir(K, T, 'sabah', o, true).degisen).toHaveLength(1);
  });
  it('ilaç durumu değişen ineğin litresi aynıysa yalnız ilaç bilgisi güncellenir', () => expect(olcumBirlestir(K, T, 'sabah', [{ hayvanId: 'a', litre: 14, ilacli: true, onceki: 14 }]).degisen).toEqual([{ hayvanId: 'a', litre: 14, ilacli: true }]));
  it('mesaj kısaltılır ve tanınır', () => { const m = cakismaMesaji(['1', '2', '3', '4', '5']); expect(m).toContain('ve 1 değer daha'); expect(cakismaMi(m)).toBe(true); expect(cakismaMi('başka')).toBe(false); });
});
