import { describe, expect, it } from 'vitest';
import { gununSagmali, karlilikHesapla, type KarKaynak } from './karlilik';
import type { Hayvan } from './types';

const g = (s: string) => new Date(s + 'T00:00:00');
const H = (o: Partial<Hayvan>): Hayvan => ({ id: 'h', kupe: 'TR', isim: '', cins: 'D', dob: g('2021-01-01'), irk: 'Holstein', yasam: 'Aktif', saglik: 'Sağlıklı', foto: '', isDemo: false, ...o });
const bos: KarKaynak = { gelirGider: [], teslimatlar: [], koop: [], yemHareket: [], yemler: [], hayvanlar: [], inekSut: [], rasyon: {} };

describe('Hayvan başı kârlılık (Sürüm 3.33)', () => {
  const a = H({ id: 'a', kupe: 'A', olaylar: [{ olay: 'dogum', tarih: g('2026-01-10') }, { olay: 'tohumlama', tarih: g('2026-03-01'), maliyet: 900 }] });
  const b = H({ id: 'b', kupe: 'B', olaylar: [{ olay: 'dogum', tarih: g('2025-03-01') }, { olay: 'kuruya_cikarma', tarih: g('2025-12-20') }] });
  const t = H({ id: 't', kupe: 'T', cins: 'E', dob: g('2025-09-01'), yasam: 'Satıldı', cikis: { tarih: g('2026-03-31'), tutar: 40000 } });
  it('sağmal günü olay geçmişinden bulunur', () => {
    expect(gununSagmali(a, g('2026-02-01'))).toBe(true);
    expect(gununSagmali(a, g('2026-01-01'))).toBe(false);
    expect(gununSagmali(b, g('2025-06-01'))).toBe(true);
    expect(gununSagmali(b, g('2026-02-01'))).toBe(false);
    expect(gununSagmali(H({ lakt: 'Sağmal', sonDogum: g('2026-01-01') }), g('2026-02-01'))).toBe(true);
  });
  it('süt geliri o gün sağmal olanlara bölünür, ölçüm varsa litre oranında; yem grup × gün; doğrudan kalemler', () => {
    const v: KarKaynak = { ...bos, hayvanlar: [a, b, t],
      teslimatlar: [{ id: 'x', d: g('2025-06-01'), teslimKg: 1, kabulKg: 1, bf: 1, tutar: 1000, kgL: 1 }, { id: 'y', d: g('2026-02-01'), teslimKg: 1, kabulKg: 1, bf: 1, tutar: 600, kgL: 1 },
        { id: 'z', d: g('2026-02-02'), teslimKg: 1, kabulKg: 1, bf: 1, tutar: 300, kgL: 1 }],
      inekSut: [{ hayvanId: 'a', tarih: '2026-02-02', sagim: 'tek', litre: 20, ilacli: false }, { hayvanId: 'b', tarih: '2026-02-02', sagim: 'tek', litre: 10, ilacli: false }],
      yemler: [{ id: 'f', ad: 'Yem', grup: 'K', kg: 0, ortKgFiyat: 10 } as never], rasyon: { Tosun: { f: 2 }, Dana: { f: 1 }, Buzağı: { f: 0.5 } } };
    const R = karlilikHesapla(v, g('2026-01-01'), g('2026-03-31'), g('2026-06-01'));
    const sut = (id: string) => R.get(id)!.kalemler.find((k) => k.ad === 'Süt geliri')?.tutar ?? 0;
    expect(sut('a')).toBe(600 + 200); // 1 Şubat tek sağmal; 2 Şubat ölçüm oranı 20/30
    expect(sut('b')).toBe(100);
    const tk = R.get('t')!;
    expect(tk.kalemler.find((k) => k.ad === 'Hayvan satışı')?.tutar).toBe(40000);
    expect(tk.kalemler.find((k) => k.ad === 'Yem maliyeti')!.tutar).toBeLessThan(0);
    expect(tk.gun).toBe(90); // 1 Ocak – 31 Mart
    expect(R.get('a')!.kalemler.find((k) => k.ad === 'Tohumlama')?.tutar).toBe(-900);
    expect(R.get('a')!.net).toBe(R.get('a')!.gelir - R.get('a')!.gider);
  });
});

describe('Hayvana özel rasyon maliyeti (Sürüm 4.49)', () => {
  const t = H({ id: 't', kupe: 'T', cins: 'E', dob: g('2024-01-01') });
  const v: KarKaynak = { ...bos, hayvanlar: [t], yemler: [{ id: 'f', ad: 'Yem', grup: 'K', kg: 0, ortKgFiyat: 10 } as never],
    teslimatlar: [{ id: 'x', d: g('2026-01-01'), teslimKg: 1, kabulKg: 1, bf: 1, tutar: 1, kgL: 1 }], rasyon: { Tosun: { f: 2 } }, hayvanRasyon: { t: { f: 5 } } };
  const yem = (x: KarKaynak) => karlilikHesapla(x, g('2026-01-01'), g('2026-01-10'), g('2026-06-01')).get('t')!.kalemler.find((k) => k.ad === 'Yem maliyeti')!;
  it('hayvan bazlı yem kapalıyken özel rasyon kullanılmaz (grup rasyonu)', () => {
    expect(yem(v).tutar).toBe(-2 * 10 * 10);
    expect(yem({ ...v, isletme: { ayar: { yemTakip: 'grup' } } }).tutar).toBe(-200);
  });
  it('açıkken özel rasyon × gün', () => {
    const k = yem({ ...v, isletme: { ayar: { yemTakip: 'hayvan' } } });
    expect(k.tutar).toBe(-5 * 10 * 10);
    expect(k.not).toMatch(/özel rasyon/);
  });
});
