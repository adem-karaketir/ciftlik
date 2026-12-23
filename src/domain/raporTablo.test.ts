import { describe, expect, it } from 'vitest';
import { demoVeri } from '../data/kaynak';
import { hazirAralik } from './rapor';
import { hayvanTablo, sutTablo, tamRapor, tamRaporSayfalari } from './raporTablo';
import { today } from '../lib/format';

const v = demoVeri('Deneme Çiftliği');
const A = hazirAralik('son_3_ay', today());

describe('rapor tabloları (Sürüm 4.31)', () => {
  it('hayvan tablosu her hayvanı bütün ayrıntılarla verir; finans kapalıyken TL sütunu yok', () => {
    const t = hayvanTablo(v, A, true);
    expect(t.satirlar).toHaveLength(v.hayvanlar.length);
    for (const b of ['Küpe', 'Üreme durumu', 'Beklenen doğum', 'Anne', 'Baba', 'Alış fiyatı (TL)', 'Çıkış tutarı (TL)', 'Not']) expect(t.basliklar).toContain(b);
    expect(t.satirlar.every((r) => r.length === t.basliklar.length)).toBe(true);
    const f = hayvanTablo(v, A, false);
    expect(f.basliklar.some((b) => b.includes('TL'))).toBe(false);
    expect(f.pdf!.every((i) => i < f.basliklar.length)).toBe(true);
    // sürüdekiler önce
    const d = t.basliklar.indexOf('Durum');
    const ilkCikis = t.satirlar.findIndex((r) => r[d] !== 'Aktif');
    if (ilkCikis >= 0) expect(t.satirlar.slice(ilkCikis).every((r) => r[d] !== 'Aktif')).toBe(true);
  });

  it('süt tablosunda tutar yalnız finans açıkken', () => {
    expect(sutTablo(v, A, true).basliklar).toContain('Tutar (TL)');
    expect(sutTablo(v, A, false).basliklar).not.toContain('Tutar (TL)');
  });

  it('tam rapor: finans açıkken Finans bölümü ve özeti var, kapalıyken hiç TL yok', () => {
    const R = tamRapor(v, A, true);
    expect(R.bolumler.map((b) => b.baslik)).toEqual(['Hayvanlar', 'Süt', 'Üreme', 'Sağlık', 'Yem', 'Finans']);
    expect(R.ozet.map((g) => g.baslik)).toContain('Finans');
    const K = tamRapor(v, A, false);
    expect(K.bolumler.map((b) => b.baslik)).not.toContain('Finans');
    const tumMetin = JSON.stringify([K.ozet, K.bolumler.map((b) => b.tablolar.map((t) => t.basliklar))]);
    expect(tumMetin).not.toMatch(/TL|₺|Gelir|Gider/);
  });

  it('Excel sayfaları: önce Özet, her tabloya bir sayfa, boş tabloda açıklama satırı', () => {
    const R = tamRapor(v, A, true);
    const S = tamRaporSayfalari(R);
    expect(S[0].ad).toBe('Özet');
    expect(S).toHaveLength(1 + R.bolumler.reduce((t, b) => t + b.tablolar.length, 0));
    expect(S.every((s) => s.satirlar.length > 0)).toBe(true);
    expect(S.map((s) => s.ad)).toContain('Hayvanlar');
  });
});

describe('besi tabloları (Sürüm 4.90)', () => {
  const acik = { ...v, isletme: { ...v.isletme, ayar: { ...v.isletme.ayar, besi: true } } };
  it('besi takibi açıkken tam raporda Besi bölümü var; satır genişliği başlıkla aynı; personelde TL yok', () => {
    for (const finans of [true, false]) {
      const R = tamRapor(acik, A, finans), b = R.bolumler.find((x) => x.baslik === 'Besi')!;
      expect(R.bolumler.map((x) => x.baslik).slice(0, 5)).toEqual(['Hayvanlar', 'Süt', 'Üreme', 'Besi', 'Sağlık']);
      expect(b.tablolar.map((t) => t.sayfa)).toEqual(['Besi', 'Satılan kesilen besi']);
      expect(b.tablolar[0].satirlar.length).toBeGreaterThan(2);
      for (const t of b.tablolar) {
        expect(t.satirlar.every((r) => r.length === t.basliklar.length)).toBe(true);
        expect((t.pdf ?? []).every((i) => i < t.basliklar.length)).toBe(true);
        expect(/TL|₺|Yem maliyeti/.test(JSON.stringify([t.basliklar, t.not]))).toBe(finans);
      }
    }
  });
});

describe('buzağı tablosu (Sürüm 4.73)', () => {
  it('önce doğup dönemde sütten kesilen de tabloda; aynı buzağı bir kez yazılır; satır genişliği başlıkla aynı', async () => {
    const { buzagiTablo } = await import('./raporTablo');
    const T = new Date(2026, 11, 22), B = { bas: new Date(2026, 9, 1), bit: T };
    const h = (id: string, dob: Date, p = {}) => ({ id, kupe: id, isim: '', cins: 'D', irk: '', yasam: 'Aktif', dob, ...p }) as never;
    const t = buzagiTablo({ ...v, hayvanlar: [h('a', new Date(2026, 8, 20), { sutKesildi: new Date(2026, 10, 15) }), h('b', new Date(2026, 9, 5), { sutKesildi: new Date(2026, 11, 1) }), h('c', new Date(2026, 8, 20))] }, B, T);
    expect(t.satirlar.map((r) => r[0])).toEqual(['a', 'b']);
    expect(t.satirlar.map((r) => r[t.basliklar.indexOf('Sütten kesme yaşı (gün)')])).toEqual([56, 57]);
    expect(t.satirlar.every((r) => r.length === t.basliklar.length)).toBe(true);
    expect(t.pdf!.every((i) => i < t.basliklar.length)).toBe(true);
  });
});

describe('inek başı süt tablosu (Sürüm 4.35)', () => {
  it('finans açıkken gelir sütunları var, kapalıyken yok; doğumdan geçen gün her zaman', async () => {
    const { inekTablo } = await import('./raporTablo');
    const f = inekTablo(v, A, true), k = inekTablo(v, A, false);
    expect(f.basliklar).toContain('Günlük süt geliri (TL)');
    expect(f.basliklar).toContain('Doğumdan geçen gün');
    expect(k.basliklar.some((b) => b.includes('TL'))).toBe(false);
    expect(k.basliklar).toContain('Doğumdan geçen gün');
    expect(f.satirlar.every((r) => r.length === f.basliklar.length)).toBe(true);
    if (f.satirlar.length) expect(f.satirlar.some((r) => typeof r[f.basliklar.indexOf('Günlük süt geliri (TL)')] === 'number')).toBe(true);
  });
});

it('ölçüm kapsamı aşılırsa eksik dönemleri karşılaştırmaz', async () => {
  const { inekKapsamUyarisi, inekTablo } = await import('./raporTablo');
  const canli = { ...v, kaynak: 'supabase' as const };
  const T = today();
  const donem = (gun: number) => ({ bas: new Date(T.getFullYear(), T.getMonth(), T.getDate() - gun + 1), bit: T });
  expect(inekKapsamUyarisi(canli, donem(60), T)).toBe('');
  expect(inekKapsamUyarisi(canli, donem(61), T)).toContain('Önceki');
  expect(inekKapsamUyarisi(canli, donem(122), T)).toContain('tamamı');
  expect(inekKapsamUyarisi(v, donem(122), T)).toBe('');
  const t = inekTablo({ ...canli, tavan: ['hayvan süt ölçümü'] }, donem(30), false, T);
  expect(t.not).toContain('sınırına');
  expect(t.basliklar[7]).toContain('eksik dönem');
  expect(t.satirlar.length).toBeGreaterThan(0);
  for (const row of t.satirlar) expect(row.slice(7, 9)).toEqual([null, null]);
});
