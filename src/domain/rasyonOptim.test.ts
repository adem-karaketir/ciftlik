import { describe, expect, it } from 'vitest';
import { enUcuzRasyon, kmKapasite, simplex, simplexDetay, tahminiFiyat } from './rasyonOptim';
import { rasyonBesin } from './besin';
import { sutYemMaliyeti } from './yemMaliyet';
import { addDays, isoD } from '../lib/format';
import type { Yem, YemHareket } from './types';

const y = (id: string, ad: string, grup: string, fiyat: number): Yem => ({ id, ad, grup, kg: 1000, ortKgFiyat: fiyat });
const YEM = [y('s', 'Süt yemi', 'Süt yemi', 13), y('m', 'Mısır silajı', 'Silaj', 2.6), y('k', 'Yonca', 'Kuru ot / yonca', 7.5), y('b', 'Buğday samanı', 'Saman', 3.8), y('a', 'Arpa ezmesi', 'Diğer', 9), y('t', 'Tuz', 'Mineral / katkı', 5), y('f', 'Fiyatsız ot', 'Kuru ot / yonca', 0)];

describe('simplex', () => {
  it('küçük örnek: min 2x+3y, x+y≥4, x≤3 → x=3, y=1', () => {
    const r = simplex([2, 3], [{ a: [1, 1], tur: '>=', b: 4 }, { a: [1, 0], tur: '<=', b: 3 }])!;
    expect(r.x[0]).toBeCloseTo(3); expect(r.x[1]).toBeCloseTo(1); expect(r.deger).toBeCloseTo(9);
  });
  it('çözümsüz problemde null', () => {
    expect(simplex([1], [{ a: [1], tur: '>=', b: 5 }, { a: [1], tur: '<=', b: 2 }])).toBeNull();
  });
});

describe('en ucuz dengeli rasyon (Sürüm 3.69)', () => {
  it('sağmal inek 30 kg süt: ihtiyaçlar karşılanır, sınırlar aşılmaz, mineral ve fiyatsız yem dışarıda', () => {
    const r = enUcuzRasyon(YEM, 'Sağmal İnek', 30);
    expect(r.durum).toBe('tamam');
    const b = rasyonBesin(r.kalem, YEM, 'Sağmal İnek');
    expect(b.sut!.enerji).toBeGreaterThan(29); expect(b.sut!.protein).toBeGreaterThan(29);
    expect(b.kmKg).toBeLessThanOrEqual(kmKapasite(30) + 1.6);
    expect(b.kabaPay).toBeGreaterThanOrEqual(0.39);
    expect(r.kalem.a ?? 0).toBeLessThanOrEqual(4); expect(r.kalem.b ?? 0).toBeLessThanOrEqual(3);
    expect(r.kalem.t).toBeUndefined(); expect(r.kalem.f).toBeUndefined();
    expect(r.disarida.map((x) => x.neden).sort()).toEqual(['fiyat', 'mineral']);
    expect(r.tl).toBeCloseTo(Object.entries(r.kalem).reduce((t, [id, kg]) => t + kg * YEM.find((x) => x.id === id)!.ortKgFiyat, 0), 5);
  });
  it('fiyat değişince daha ucuz yeme kayar: arpa ucuzlayınca arpa artar', () => {
    const p = enUcuzRasyon(YEM, 'Sağmal İnek', 25).kalem.a ?? 0;
    const u = enUcuzRasyon(YEM.map((x) => (x.id === 'a' ? { ...x, ortKgFiyat: 4 } : x)), 'Sağmal İnek', 25).kalem.a ?? 0;
    expect(u).toBeGreaterThanOrEqual(p);
  });
  it('kuru inek ve düve: aralıklarda; yalnız saman varsa çözüm yok ve eksik ihtiyaç söylenir', () => {
    for (const g of ['Kuru İnek', 'Düve'] as const) {
      const r = enUcuzRasyon(YEM, g); expect(r.durum).toBe('tamam');
      const b = rasyonBesin(r.kalem, YEM, g); expect(b.durum).toMatchObject({ km: 'uygun', nel: 'uygun', hp: 'uygun', kaba: 'uygun', ndf: 'uygun' });
    }
    const r = enUcuzRasyon([YEM[3]], 'Sağmal İnek', 25);
    expect(r.durum).toBe('yok');
  });
  it('Sürüm 4.57: önerilen rasyonda lif (NDF) her grupta aralıkta; ucuz kesif yem lifi düşürmez', () => {
    for (const g of ['Sağmal İnek', 'Kuru İnek', 'Düve', 'Tosun', 'Dana'] as const) {
      const r = enUcuzRasyon(YEM, g, 28); if (r.durum !== 'tamam') continue;
      expect(rasyonBesin(r.kalem, YEM, g, g === 'Sağmal İnek' ? 28 : undefined).durum?.ndf).toBe('uygun');
    }
    // arpa çok ucuz olsa da tosunda lif alt sınırı korunur
    const ucuz = YEM.map((x) => (x.id === 'a' ? { ...x, ortKgFiyat: 1 } : x));
    const t = enUcuzRasyon(ucuz, 'Tosun'); expect(t.durum).toBe('tamam');
    expect(rasyonBesin(t.kalem, ucuz, 'Tosun').ndfYuzde).toBeGreaterThanOrEqual(20);
  });
  it('Sürüm 4.57: adım sınırı aşılınca "sinir", çözümsüzde "yok"', () => {
    const K = [{ a: [1, 1], tur: '>=' as const, b: 4 }, { a: [1, 0], tur: '<=' as const, b: 3 }];
    expect(simplexDetay([2, 3], K, 0)).toEqual({ neden: 'sinir' });
    expect(simplexDetay([1], [{ a: [1], tur: '>=', b: 5 }, { a: [1], tur: '<=', b: 2 }])).toEqual({ neden: 'yok' });
    expect('x' in simplexDetay([2, 3], K)).toBe(true);
  });
  it('fiyatlı yem yoksa yem-yok', () => {
    expect(enUcuzRasyon([YEM[6]], 'Düve').durum).toBe('yem-yok');
  });
});

describe('süt başına yem maliyeti', () => {
  it('bugünkü rasyon ve son haftaların gerçekleşen değeri', () => {
    const T = new Date(2026, 11, 9);
    const sut: Record<string, { total: number; sold: number; calf: number; ext: number; ilacli: number; dokulen: number }> = {};
    for (let i = 1; i <= 28; i++) sut[isoD(addDays(T, -i))] = { total: 400, sold: 380, calf: 20, ext: 0, ilacli: 0, dokulen: 0 };
    const tuk: YemHareket[] = [];
    for (let i = 1; i <= 28; i++) tuk.push({ id: 't' + i, feedId: 's', d: addDays(T, -i), tur: 'tuketim', kg: -100 });
    const m = sutYemMaliyeti({ sut, tuketim: tuk, yemler: [y('s', 'Süt yemi', 'Süt yemi', 12)], suruTlGun: 2000, sagmalTlGun: 1600, sutFiyat: 20, bugun: T });
    expect(m.gunlukSut).toBe(400); expect(m.suru).toBe(5); expect(m.sagmal).toBe(4);
    expect(m.haftalar).toHaveLength(4); expect(m.haftalar[3].kgBasi).toBe(3); // 7×100×12 / 7×400
  });
  it('Sürüm 4.69: geçmiş haftalar o günkü yem fiyatıyla (yeni alım fiyatı geçmişi değiştirmez)', () => {
    const T = new Date(2026, 11, 9);
    const sut: Record<string, { total: number; sold: number; calf: number; ext: number; ilacli: number; dokulen: number }> = {};
    for (let i = 1; i <= 28; i++) sut[isoD(addDays(T, -i))] = { total: 400, sold: 380, calf: 20, ext: 0, ilacli: 0, dokulen: 0 };
    const tuk: YemHareket[] = [];
    for (let i = 1; i <= 28; i++) tuk.push({ id: 't' + i, feedId: 's', d: addDays(T, -i), tur: 'tuketim', kg: -100 });
    const sinir = isoD(addDays(T, -8)); // son haftadan önce 8 ₺, son hafta 12 ₺
    const m = sutYemMaliyeti({ sut, tuketim: tuk, yemler: [y('s', 'Süt yemi', 'Süt yemi', 12)], suruTlGun: 0, sagmalTlGun: 0, bugun: T,
      fiyat: (_id, gun) => (gun <= sinir ? 8 : 12) });
    expect(m.haftalar[3].kgBasi).toBe(3);
    expect(m.haftalar[0].kgBasi).toBe(2); // 100×8 / 400
  });
});

describe('rasyon önerisi seçenekleri (Sürüm 4.50)', () => {
  it('eldeki: stokta olmayan yem kullanılmaz, "stok" nedeniyle dışarıda sayılır', () => {
    const Y = YEM.map((x) => (x.id === 'm' ? { ...x, kg: 0 } : x));
    const r = enUcuzRasyon(Y, 'Sağmal İnek', 25, { eldeki: true });
    expect(r.kalem.m).toBeUndefined();
    expect(r.disarida).toContainEqual({ id: 'm', neden: 'stok' });
    // seçenek kapalıyken stoksuz yem de hesaba girebilir
    expect(enUcuzRasyon(Y, 'Sağmal İnek', 25).disarida.some((x) => x.neden === 'stok')).toBe(false);
  });
  it('fiyatsizTahmin: fiyatı olmayan yem aynı türün ortanca fiyatıyla katılır; kullanılırsa tahmini listesinde', () => {
    const r = enUcuzRasyon(YEM, 'Sağmal İnek', 25, { fiyatsizTahmin: true });
    expect(r.disarida.some((x) => x.id === 'f')).toBe(false);
    if (r.kalem.f) expect(r.tahmini).toEqual(['f']); else expect(r.tahmini).toEqual([]);
    expect(r.durum).toBe('tamam');
  });
  it('tahmini fiyat: aynı türün ortancası, yoksa varsayılan', () => {
    expect(tahminiFiyat(YEM, 'kaba')).toBeGreaterThan(0);
    expect(tahminiFiyat([], 'kaba')).toBe(4);
    expect(tahminiFiyat([], 'kesif')).toBe(14);
    expect(tahminiFiyat([], 'bilinmeyen')).toBe(8);
  });
  it('yalnız fiyatsız ot varken tahminle de rasyon dışında kalmaz', () => {
    const r = enUcuzRasyon([y('f', 'Fiyatsız ot', 'Kuru ot / yonca', 0)], 'Düve', 25, { fiyatsizTahmin: true });
    expect(r.disarida).toEqual([]);
  });
  it('eldeki + baş sayısı: her yemin stoğu en az 7 gün yeter; yetmiyorsa sınırsız kurulur ve kisaStok söylenir', () => {
    const Y = YEM.map((x) => (x.id === 's' ? { ...x, kg: 300 } : x));
    const r = enUcuzRasyon(Y, 'Sağmal İnek', 25, { eldeki: true, basSayisi: 10 });
    expect(r.durum).toBe('tamam');
    for (const [id, kg] of Object.entries(r.kalem)) expect(Y.find((x) => x.id === id)!.kg / (kg * 10)).toBeGreaterThanOrEqual(7);
    expect(r.kisaStok).toBeUndefined();
    // yalnız çok az stok varken: 7 gün sınırıyla kurulamaz, sınırsız sonuç kisaStok ile döner
    const az = YEM.map((x) => ({ ...x, kg: x.ortKgFiyat > 0 ? 20 : 0 }));
    const k = enUcuzRasyon(az, 'Sağmal İnek', 25, { eldeki: true, basSayisi: 10 });
    expect(k.durum === 'tamam' ? k.kisaStok : true).toBe(true);
  });
  it('tek hayvan + başka hayvanların tüketimi (Sürüm 4.53): 7 gün kuralı sürünün tüketimiyle birlikte uygulanır', () => {
    // süt yemi stoğu 300 kg; sürünün geri kalanı günde 35 kg yiyor → bu ineğe en çok 300/7 − 35 ≈ 7,8 kg kalır
    const Y = YEM.map((x) => (x.id === 's' ? { ...x, kg: 300 } : x));
    const r = enUcuzRasyon(Y, 'Sağmal İnek', 25, { eldeki: true, basSayisi: 1, digerTuketim: { s: 35 } });
    expect(r.durum).toBe('tamam');
    expect(r.kalem.s ?? 0).toBeLessThanOrEqual(7.8);
    // sürü stoğu 7 günden önce bitiriyorsa bu yem 7 gün kuralıyla kullanılmaz (çözüm yoksa kisaStok)
    const t = enUcuzRasyon(Y, 'Sağmal İnek', 25, { eldeki: true, basSayisi: 1, digerTuketim: { s: 50 } });
    expect(t.durum === 'tamam' ? (t.kalem.s ?? 0) === 0 || t.kisaStok === true : true).toBe(true);
  });
});
