import { describe, expect, it } from 'vitest';
import { benimRotalarim, bugunSefer, kaydir, planliKm, rotaDurumu, rotaGecmisi, rotaGunuMu, rotaIlerleme, rotaPlanMetni, type Rota } from './rota';

const R = (x: Partial<Rota> = {}): Rota => ({ id: 'r', ad: 'Rota', vakit: 'sabah', siklik: 'her_gun', gunler: [1, 2, 3, 4, 5, 6, 7], baslangic: '2026-12-01', aktif: true, duraklar: ['a', 'b', 'c'], ...x });

describe('rotaGunuMu', () => {
  it('her gün, pasif ve serbest', () => {
    expect(rotaGunuMu(R(), '2026-12-13')).toBe(true);
    expect(rotaGunuMu(R({ aktif: false }), '2026-12-13')).toBe(false);
    expect(rotaGunuMu(R({ siklik: 'serbest' }), '2026-12-13')).toBe(false);
  });
  it('2 günde bir: başlangıçtan itibaren çift günler (geriye doğru da)', () => {
    const r = R({ siklik: 'iki_gunde', baslangic: '2026-12-13' });
    expect(['2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15'].map((t) => rotaGunuMu(r, t))).toEqual([true, false, true, false, true]);
    expect(rotaGunuMu(r, '2027-01-01')).toBe(false); // 19 gün sonra
    expect(rotaGunuMu(r, '2027-03-29')).toBe(true); // uzun aralıkta da sayım kaymaz (106 gün)
  });
  it('seçili günler (1 Pazartesi … 7 Pazar)', () => {
    const r = R({ siklik: 'gunler', gunler: [1, 3, 5] });
    expect(rotaGunuMu(r, '2026-12-14')).toBe(true); // Pazartesi
    expect(rotaGunuMu(r, '2026-12-15')).toBe(false);
    expect(rotaGunuMu(r, '2026-12-13')).toBe(false); // Pazar
  });
});

describe('rotaPlanMetni', () => {
  it('vakit ve sıklık', () => {
    expect(rotaPlanMetni(R())).toBe('Sabah • Her gün');
    expect(rotaPlanMetni(R({ vakit: 'gun', siklik: 'iki_gunde' }))).toBe('Gün içinde • 2 günde bir');
    expect(rotaPlanMetni(R({ vakit: 'aksam', siklik: 'gunler', gunler: [5, 1, 3] }))).toBe('Akşam • Pzt, Çar, Cum');
  });
});

describe('ilerleme ve durum', () => {
  const sut = new Map([['a', 120], ['c', 80.5], ['x', 50]]);
  it('uğranan durak, kg ve sıradaki', () => {
    expect(rotaIlerleme(R(), sut)).toEqual({ ugranan: 2, toplam: 3, kg: 200.5, oran: 2 / 3, siradaki: 'b' });
    expect(rotaIlerleme(R({ duraklar: [] }), sut).oran).toBe(0);
  });
  it('durum: başlamadı, yolda, bitti, plan dışı', () => {
    const t = '2026-12-13', bos = { ugranan: 0, toplam: 3 };
    expect(rotaDurumu(R(), undefined, bos, t)).toBe('baslamadi');
    expect(rotaDurumu(R({ siklik: 'serbest' }), undefined, bos, t)).toBe('plan_disi');
    expect(rotaDurumu(R(), { rotaId: 'r', tarih: t, basla: new Date() }, bos, t)).toBe('yolda');
    expect(rotaDurumu(R(), undefined, { ugranan: 1, toplam: 3 }, t)).toBe('yolda');
    expect(rotaDurumu(R(), undefined, { ugranan: 3, toplam: 3 }, t)).toBe('bitti');
    expect(rotaDurumu(R(), { rotaId: 'r', tarih: t, basla: new Date(), bitis: new Date() }, { ugranan: 1, toplam: 3 }, t)).toBe('bitti');
  });
  it('geçmiş: yalnız rotadaki üyeler, gün gün', () => {
    const S = [{ uyeId: 'a', tarih: '2026-12-12', kg: 100 }, { uyeId: 'b', tarih: '2026-12-12', kg: 50 }, { uyeId: 'x', tarih: '2026-12-12', kg: 999 }, { uyeId: 'a', tarih: '2026-12-11', kg: 0 }];
    expect(rotaGecmisi(R(), S, ['2026-12-12', '2026-12-11'])).toEqual([{ tarih: '2026-12-12', kg: 150, ugranan: 2 }, { tarih: '2026-12-11', kg: 0, ugranan: 0 }]);
  });
});

describe('planliKm ve kaydir', () => {
  it('noktası olmayan durak atlanır', () => {
    const k = planliKm([{ lat: 37.5, lng: 34.0 }, undefined, { lat: 37.5, lng: 34.1 }]);
    expect(k.noktali).toBe(2);
    expect(k.km).toBeGreaterThan(8.7);
    expect(k.km).toBeLessThan(8.9);
    expect(planliKm([undefined]).km).toBe(0);
  });
  it('sırayı kaydırır, uçta değiştirmez', () => {
    expect(kaydir(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c']);
    expect(kaydir(['a', 'b', 'c'], 2, 1)).toEqual(['a', 'b', 'c']);
  });
});

describe('toplayıcının rotaları', () => {
  it('yalnız kendi etkin rotaları; bugün planlı olan önce, sonra sabah → gün içi → akşam', () => {
    const veri = { rotalar: [
      R({ id: '1', ad: 'Akşam', vakit: 'aksam', calisanId: 'c1' }), R({ id: '2', ad: 'Serbest', siklik: 'serbest', calisanId: 'c1' }),
      R({ id: '3', ad: 'Sabah', calisanId: 'c1' }), R({ id: '4', ad: 'Başkası', calisanId: 'c2' }), R({ id: '5', ad: 'Pasif', calisanId: 'c1', aktif: false }),
    ], seferler: [{ rotaId: '3', tarih: '2026-12-13', basla: new Date() }] };
    expect(benimRotalarim(veri, 'c1', '2026-12-13').map((r) => r.id)).toEqual(['3', '1', '2']);
    expect(benimRotalarim(veri, undefined, '2026-12-13')).toEqual([]);
    expect(bugunSefer(veri, '3', '2026-12-13')?.rotaId).toBe('3');
    expect(bugunSefer(veri, '3', '2026-12-12')).toBeUndefined();
  });
});
