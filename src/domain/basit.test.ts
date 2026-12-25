import { describe, expect, it } from 'vitest';
import { basitIs, hastaBaslik, hastaGorevi, hayvanCumleleri, kisaDurum, paraSatirlari, sutTuhaf, telDuzelt } from './basit';
import { hatirlatmalar } from './hatirlatma';
import { koopAy } from './koop';
import type { Gorev, Hayvan, KoopHareket } from './types';
import { addDays } from '../lib/format';

const T = new Date(2026, 11, 25);
const inek = (o: Partial<Hayvan> = {}): Hayvan => ({ id: 'a', kupe: 'TR060000000001', isim: 'Sarıkız', cins: 'D', dob: new Date(2021, 0, 1), irk: 'Simental', yasam: 'Aktif', saglik: 'Sağlıklı', foto: '', lakt: 'Sağmal', sonDogum: new Date(2026, 0, 1), ...o } as Hayvan);

describe('Basit görünüm (Sürüm 5.25)', () => {
  it('doğum günü: önce, o gün ve sonra ayrı cümle; "Daha doğurmadı" yalnız günü gelince', () => {
    const is = (kalan: number) => { const a = inek({ ureme: { d: 'gebe', t: addDays(T, kalan - 283) } as Hayvan['ureme'] }); const h = hatirlatmalar([a], [], {}, T).find((x) => x.tur === 'dogum')!; return basitIs(h, a, T); };
    expect(is(5).cumle).toContain('5 gün sonra');
    expect(is(5).islemler.map((x) => x.ad)).toEqual(['Doğurdu', 'Gördüm']);
    expect(is(0).cumle).toContain('Bugün');
    expect(is(-3).cumle).toContain('3 gün geçti');
    expect(is(-3).islemler[1].tur).toBe('ertele');
  });
  it('her hatırlatma türü bir cümle ve en az bir düğme verir; kısaltma ve simge yok', () => {
    for (const tur of ['dogum', 'kuru', 'gebelik', 'kizginlik', 'sorunlu', 'sutten', 'yem', 'asi', 'dogumSonrasi', 'kupe', 'sutDusus'] as const) {
      const r = basitIs({ anahtar: 'x', tur, baslik: tur === 'asi' ? 'Şap aşısı: 5 hayvanın zamanı geldi veya geçti' : 'Yem siparişi ver: Süt yemi', aciklama: '', vade: T, oncelik: 'normal', hedef: '/' }, inek(), T);
      expect(r.cumle.length).toBeGreaterThan(5);
      expect(r.cumle).not.toMatch(/₺|\bL\b|geçti\/geliyor/);
      expect(r.islemler.length).toBeGreaterThan(0);
    }
  });
  it('hayvanın hâli: sağılıyor, gebe, yaşı', () => {
    const L = hayvanCumleleri(inek({ ureme: { d: 'gebe', t: addDays(T, -200) } as Hayvan['ureme'] }), T);
    expect(L[0]).toBe('Sağılıyor.');
    expect(L[1]).toMatch(/^Gebe\. .+ günü doğurması bekleniyor\.$/);
    expect(hayvanCumleleri(inek({ lakt: 'Kuru' }), T)[0]).toContain('kuruda');
    expect(kisaDurum(inek({ bekleme: { ilac: 'x', sut: addDays(T, 1) } as Hayvan['bekleme'] }), false, T)).toBe('İlaç alıyor');
    expect(kisaDurum(inek(), true, T)).toBe('Hasta');
  });
  it('hasta kaydı bekleyen görevden bulunur; bitince veya iptal edilince kalkar', () => {
    const g = { id: '1', baslik: hastaBaslik('Sarıkız'), hayvanId: 'a', durum: 'bekliyor' } as Gorev;
    expect(hastaGorevi('a', [g])?.id).toBe('1');
    expect(hastaGorevi('b', [g])).toBeUndefined();
    expect(hastaGorevi('a', [{ ...g, durum: 'yapildi' }])).toBeUndefined();
  });
  it('para satırlarının toplamı kalana eşit; sıfır satır yazılmaz', () => {
    const h = (id: number, d: Date, tur: KoopHareket['tur'], tutar: number) => ({ id, d, tur, ac: '', tutar } as KoopHareket);
    const k = koopAy([h(1, new Date(2026, 10, 5), 'sut', 1000.1), h(2, new Date(2026, 11, 5), 'sut', 5000.25), h(3, new Date(2026, 11, 6), 'yem', -700.4), h(4, new Date(2026, 11, 7), 'tahsil', -2000)], T);
    const L = paraSatirlari(k);
    expect(L.map((x) => x.ad)).toEqual(['Geçen aydan kalan', 'Süt parası', 'Aldığınız yem', 'Size ödenen']);
    expect(L.reduce((a, x) => a + x.tutar, 0)).toBeCloseTo(k.son, 2);
  });
  it('telefon ve süt denetimi', () => {
    expect(telDuzelt('532 123 45 67')).toBe('05321234567');
    expect(telDuzelt('+90 532 123 45 67')).toBe('+905321234567');
    expect(telDuzelt('0312 111 22 33')).toBe('03121112233');
    expect(telDuzelt('Mehmet')).toBeNull();
    expect(telDuzelt('javascript:1234')).toBeNull();
    expect(sutTuhaf(1380, 132)).toBe(true);
    expect(sutTuhaf(130, 132)).toBe(false);
    expect(sutTuhaf(130, 0)).toBe(false);
  });
});
