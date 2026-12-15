import { describe, expect, it } from 'vitest';
import { besideMi, besiOzet, oncekiTartim, suruOzet, tahminiDeger, tartimHatasi, tartimUyari, type Tartim } from './besi';
import type { Hayvan } from './types';

const T = new Date(2026, 11, 6);
const gun = (n: number) => new Date(2026, 11, 6 - n);
const tw = (id: string, n: number, kg: number, yontem: Tartim['yontem'] = 'tarti', h = 'a'): Tartim => ({ id, hayvanId: h, tarih: gun(n), kg, yontem });
const hay = (o: Partial<Hayvan>): Hayvan => ({ id: 'a', kupe: 'TR1', isim: '', cins: 'E', dob: gun(400), irk: 'Melez', yasam: 'Aktif', saglik: 'Sağlıklı', foto: '', isDemo: false, ...o });

describe('besideMi', () => {
  it('amacı Besi olan hayvan (dişi de olsa) besidedir', () => expect(besideMi(hay({ cins: 'D', amac: 'Besi' }), T)).toBe(true));
  it('amacı girilmemiş 6 aydan büyük erkek besidedir; buzağı değildir', () => {
    expect(besideMi(hay({}), T)).toBe(true);
    expect(besideMi(hay({ dob: gun(100) }), T)).toBe(false);
  });
  it('damızlık erkek, dişi ve arşivdeki hayvan besi listesinde değildir', () => {
    expect(besideMi(hay({ amac: 'Damızlık' }), T)).toBe(false);
    expect(besideMi(hay({ cins: 'D' }), T)).toBe(false);
    expect(besideMi(hay({ yasam: 'Satıldı' }), T)).toBe(false);
  });
});

describe('besiOzet', () => {
  it('tartım yoksa boş', () => expect(besiOzet([], 'a', T)).toEqual({ tartimlar: [] }));
  it('tek tartım: giriş ağırlığı, artış yok', () => {
    const o = besiOzet([tw('1', 10, 300)], 'a', T);
    expect(o.ilk?.kg).toBe(300); expect(o.son?.kg).toBe(300); expect(o.sonArtis).toBeUndefined(); expect(o.gecenGun).toBe(10);
  });
  it('GCAA son iki kantar tartımından, ortalama ilk ve son tartımdan; sıra karışık gelse de', () => {
    const o = besiOzet([tw('3', 0, 390), tw('1', 60, 300), tw('2', 30, 350), tw('x', 5, 999, 'tarti', 'b')], 'a', T);
    expect(o.sonArtis).toMatchObject({ kg: 40, gun: 30, gcaa: 1.33 });
    expect(o.genelArtis).toMatchObject({ kg: 90, gun: 60, gcaa: 1.5 });
    expect(o.son?.kg).toBe(390);
  });
  it('şerit metre ölçümü GCAA hesabına girmez ama güncel ağırlık olur', () => {
    const o = besiOzet([tw('1', 60, 300), tw('2', 30, 345), tw('3', 2, 400, 'serit')], 'a', T);
    expect(o.sonArtis).toMatchObject({ gcaa: 1.5 });
    expect(o.son?.yontem).toBe('serit');
    expect(o.tahminiArtis).toBeUndefined();
  });
  it('tek kantar tartımı varsa şeritle birlikte tahmini artış verilir', () => {
    const o = besiOzet([tw('1', 20, 300), tw('2', 0, 330, 'serit')], 'a', T);
    expect(o.sonArtis).toBeUndefined();
    expect(o.tahminiArtis).toMatchObject({ gcaa: 1.5 });
  });
  it('kilo kaybı eksi GCAA olarak görünür', () => expect(besiOzet([tw('1', 10, 300), tw('2', 0, 290)], 'a', T).sonArtis?.gcaa).toBe(-1));
});

describe('tartım yardımcıları', () => {
  it('tahmini değer: kg × randıman × karkas fiyatı', () => expect(tahminiDeger(500, 58, 600)).toBe(174000));
  it('ağırlık aralığı denetlenir', () => {
    expect(tartimHatasi(0)).toMatch(/kilogram/); expect(tartimHatasi(2500)).toMatch(/kilogram/); expect(tartimHatasi(Number.NaN)).toMatch(/kilogram/);
    expect(tartimHatasi(420.5)).toBeNull();
  });
  it('olağandışı artış ve düşüş uyarılır', () => {
    const on = tw('1', 10, 300);
    expect(tartimUyari(340, T, on)).toMatch(/günde 4,0 kg/);
    expect(tartimUyari(240, T, on)).toMatch(/düşük/);
    expect(tartimUyari(315, T, on)).toBeNull();
    expect(tartimUyari(315, T)).toBeNull();
  });
  it('önceki tartım: verilen tarihten önceki en yakın ölçüm', () => {
    const L = [tw('1', 60, 300), tw('2', 30, 340), tw('3', 0, 380)];
    expect(oncekiTartim(L, 'a', gun(0))?.id).toBe('2');
    expect(oncekiTartim(L, 'a', gun(60))).toBeUndefined();
  });
  it('sürü özeti: sayı, tartılan, ortalama GCAA, toplam ağırlık', () => {
    const H = [hay({ id: 'a' }), hay({ id: 'b', amac: 'Besi' }), hay({ id: 'c', amac: 'Damızlık' })];
    const L = [tw('1', 30, 300), tw('2', 0, 345), tw('3', 30, 200, 'tarti', 'b'), tw('4', 0, 230, 'tarti', 'b'), tw('5', 0, 600, 'tarti', 'c')];
    const S = suruOzet(H, L, T);
    expect(S.sayi).toBe(2); expect(S.tartilan).toBe(2); expect(S.ortGcaa).toBe(1.25); expect(S.toplamKg).toBe(575);
  });
});

describe('hedef ağırlık ve toplu tartım (Sürüm 4.36)', () => {
  it('hedefe kalan gün: son ölçümden bugüne büyüme sayılır, yukarı yuvarlanır', async () => {
    const { hedefDurumu } = await import('./besi');
    // 30 gün önce 400, 10 gün önce 430 → günde 1,5 kg; bugün tahmini 445; 600'e (600-445)/1,5 = 103,3 → 104 gün
    const o = besiOzet([tw('1', 30, 400), tw('2', 10, 430)], 'a', T);
    const h = hedefDurumu(o, 600, T)!;
    expect(h.tahminiKg).toBe(445);
    expect(h.kalanGun).toBe(104);
    expect(h.ulasti).toBe(false);
    expect(hedefDurumu(o, 440, T)!.ulasti).toBe(true);
    expect(hedefDurumu(o, null, T)).toBeNull();
    // tek tartım: artış bilinmez, gün yazılmaz
    const t1 = hedefDurumu(besiOzet([tw('1', 5, 300)], 'a', T), 600, T)!;
    expect(t1.kalanGun).toBeUndefined();
    // kilo kaybında gün yazılmaz
    expect(hedefDurumu(besiOzet([tw('1', 30, 430), tw('2', 10, 420)], 'a', T), 600, T)!.kalanGun).toBeUndefined();
  });

  it('canlı artış ve gruplar', async () => {
    const { canliArtis, tartimGrubu } = await import('./besi');
    expect(canliArtis(430, T, tw('1', 20, 400))).toBe(1.5);
    expect(canliArtis(430, T, tw('1', 0, 400))).toBeNull();
    expect(canliArtis(430, T, undefined)).toBeNull();
    const dana = hay({ id: 'd', dob: gun(250) }), tosun = hay({ id: 't', dob: gun(500) });
    const L = [{ a: dana, o: besiOzet([tw('1', 40, 200, 'tarti', 'd')], 'd', T) }, { a: tosun, o: besiOzet([tw('2', 5, 450, 'tarti', 't')], 't', T) }];
    expect(tartimGrubu(L, 'hepsi', T)).toEqual(['d', 't']);
    expect(tartimGrubu(L, 'gecikmis', T)).toEqual(['d']);
    expect(tartimGrubu(L, 'tosun', T).length + tartimGrubu(L, 'dana', T).length).toBe(2);
  });
});
