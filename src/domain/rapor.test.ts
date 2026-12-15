import { describe, expect, it } from 'vitest';
import { cariRaporu, hazirAralik, sutRaporu, uremeRaporu } from './rapor';
import { csvMetni, hucre } from '../lib/csv';
import type { Hayvan, KoopHareket, SutGun, Teslimat } from './types';

const T = new Date(2026, 11, 4);
const G = (total: number, sold: number, calf = 0): SutGun => ({ total, sold, calf, ext: 0, ilacli: 0, dokulen: total - sold - calf });

describe('raporlar (Sürüm 3.27)', () => {
  it('hazır aralıklar', () => {
    expect(hazirAralik('gecen_ay', T)).toEqual({ bas: new Date(2026, 10, 1), bit: new Date(2026, 10, 30) });
    expect(hazirAralik('bu_yil', T).bas).toEqual(new Date(2026, 0, 1));
  });
  it('süt: kısa aralık günlük, kayıtsız gün sıfır sayılmaz; teslimat aynı güne yazılır', () => {
    const sut = { '2026-12-01': G(100, 90, 5), '2026-12-03': G(110, 100) };
    const tes: Teslimat[] = [{ id: '1', d: new Date(2026, 11, 3), teslimKg: 300, kabulKg: 295, bf: 20, tutar: 5900, kgL: 1.03 }];
    const r = sutRaporu(sut, tes, { bas: new Date(2026, 11, 1), bit: T });
    expect(r.ayBazli).toBe(false);
    expect(r.satirlar).toHaveLength(4);
    expect(r.satirlar[1].gun).toBe(0);
    expect(r.toplam).toMatchObject({ gun: 2, toplam: 210, satilan: 190, buzagi: 5, kabulKg: 295, tutar: 5900, gunlukOrt: 105 });
  });
  it('süt: uzun aralık aylık', () => {
    const r = sutRaporu({ '2026-10-05': G(100, 100), '2026-12-01': G(50, 50) }, [], hazirAralik('son_3_ay', T));
    expect(r.ayBazli).toBe(true);
    expect(r.satirlar.map((s) => [s.anahtar, s.gun])).toEqual([['2026-10', 1], ['2026-12', 1]]);
  });
  it('cari: devreden + dönem hareketleri = dönem sonu', () => {
    const K: KoopHareket[] = [{ id: 1, d: new Date(2026, 9, 1), tur: 'acilis', ac: '', tutar: 1000 }, { id: 2, d: new Date(2026, 11, 2), tur: 'sut', ac: '', tutar: 5900 }, { id: 3, d: new Date(2026, 11, 3), tur: 'yem', ac: '', tutar: -2000 }] as KoopHareket[];
    expect(cariRaporu(K, hazirAralik('bu_ay', T))).toMatchObject({ devreden: 1000, alacak: 5900, borc: -2000, kapanis: 4900, turlar: { sut: 5900, yem: -2000 } });
  });
  it('üreme: gebelik oranı dönemdeki kontrollerden', () => {
    const a = { id: 'a', kupe: 'K1', isim: '', cins: 'D', dob: new Date(2020, 0, 1), irk: '', yasam: 'Aktif', saglik: 'Sağlıklı', foto: '', isDemo: false, sonDogum: new Date(2026, 3, 1),
      ureme: { d: 'gebe', t: new Date(2026, 9, 1), n: 2 },
      olaylar: [{ olay: 'tohumlama', tarih: new Date(2026, 8, 10) }, { olay: 'gebelik_kontrol', tarih: new Date(2026, 9, 20), sonuc: 'gebe_degil' }, { olay: 'tohumlama', tarih: new Date(2026, 9, 1) }, { olay: 'gebelik_kontrol', tarih: new Date(2026, 10, 10), sonuc: 'gebe' }] } as Hayvan;
    const r = uremeRaporu([a], hazirAralik('son_12_ay', T), T);
    expect(r).toMatchObject({ tohumlama: 2, tohumlananHayvan: 1, gebe: 1, gebeDegil: 1, gebelikOrani: 50, gebeSayisi: 1, ortTohumlama: 2 });
  });
  it('CSV: BOM, noktalı virgül, ondalık virgül, GG.AA.YYYY, tırnak, formül koruması', () => {
    expect(hucre(12.5)).toBe('12,5');
    expect(hucre(new Date(2026, 0, 5))).toBe('05.01.2026');
    expect(hucre('a;b')).toBe('"a;b"');
    expect(hucre('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(hucre(null)).toBe('');
    const m = csvMetni(['Ad', 'Litre'], [['Sarıkız', 14.5]]);
    expect(m.startsWith('﻿Ad;Litre\r\nSarıkız;14,5')).toBe(true);
  });
});

describe('hayvan başı süt raporu', () => {
  it('dönem toplamı, ölçülen gün ortalaması ve önceki döneme göre değişim', async () => {
    const { inekSutRaporu } = await import('./rapor');
    const K = [
      { hayvanId: 'a', tarih: '2026-12-10', litre: 10, ilacli: false }, { hayvanId: 'a', tarih: '2026-12-10', litre: 8, ilacli: false },
      { hayvanId: 'a', tarih: '2026-12-11', litre: 20, ilacli: true }, { hayvanId: 'a', tarih: '2026-12-09', litre: 15, ilacli: false },
      { hayvanId: 'a', tarih: '2026-12-08', litre: 25, ilacli: false },
      { hayvanId: 'b', tarih: '2026-12-11', litre: 30, ilacli: false }, { hayvanId: 'b', tarih: '2026-12-11', litre: null, ilacli: false },
      { hayvanId: 'c', tarih: '2026-11-01', litre: 30, ilacli: false },
    ];
    const r = inekSutRaporu(K, { bas: new Date(2026, 11, 10), bit: new Date(2026, 11, 11) });
    expect(r.inek).toBe(2);
    expect(r.satirlar[0]).toMatchObject({ hayvanId: 'a', gun: 2, toplam: 38, ort: 19, enYuksek: 20, ilacli: 20, oncekiOrt: 20, degisim: -5 });
    expect(r.satirlar[1]).toMatchObject({ hayvanId: 'b', gun: 1, toplam: 30, oncekiOrt: null, degisim: null });
    expect(r.toplam).toBe(68);
  });
});

describe('buzağı kayıp raporu', () => {
  it('dönemde doğanlar, 6 ay içinde ölenler ve dilimler; satılan ve satın alınan sayılmaz', async () => {
    const { buzagiKayip } = await import('./rapor');
    const h = (id: string, dob: Date, yasam: string, cikis?: Date, neden?: string, alis?: Date) => ({ id, kupe: id, dob, yasam, cikis: cikis ? { tarih: cikis, neden } : undefined, alisTarihi: alis }) as never;
    const r = buzagiKayip([
      h('a', new Date(2026, 5, 1), 'Öldü', new Date(2026, 5, 1), 'Ölü doğum'),
      h('b', new Date(2026, 5, 3), 'Öldü', new Date(2026, 5, 20), 'İshal'),
      h('c', new Date(2026, 5, 5), 'Öldü', new Date(2026, 8, 1), 'Zatürre'),
      h('d', new Date(2026, 5, 6), 'Satıldı', new Date(2026, 5, 10)),
      h('e', new Date(2026, 5, 7), 'Aktif'),
      h('f', new Date(2026, 5, 8), 'Öldü', new Date(2026, 5, 9), 'İshal', new Date(2026, 5, 9)),
      h('g', new Date(2025, 0, 1), 'Öldü', new Date(2026, 5, 9)),
    ], { bas: new Date(2026, 5, 1), bit: new Date(2026, 5, 30) });
    expect(r).toMatchObject({ dogan: 5, olen: 3, oran: 60, ilkGun: 1, ilkAy: 1, sonra: 1 });
    expect(r.nedenler[0][0]).toBeDefined();
  });
});

describe('inek başı süt geliri ve doğumdan geçen gün (Sürüm 4.35)', () => {
  it('tanka giden süt × kg/L × o günkü fiyat; ilaçlı süt ve fiyatsız gün değere katılmaz', async () => {
    const { inekSutGeliri } = await import('./rapor');
    const A = { bas: new Date(2026, 10, 1), bit: new Date(2026, 10, 30) };
    const K = [
      { hayvanId: 'a', tarih: '2026-11-02', litre: 10, ilacli: false },
      { hayvanId: 'a', tarih: '2026-11-09', litre: 20, ilacli: false },
      { hayvanId: 'b', tarih: '2026-11-09', litre: 8, ilacli: true },
      { hayvanId: 'c', tarih: '2026-10-30', litre: 50, ilacli: false }, // aralık dışı
      { hayvanId: 'd', tarih: '2026-11-01', litre: 12, ilacli: false }, // fiyat yok
    ];
    const fiyat = (d: Date) => (d < new Date(2026, 10, 2) ? null : d < new Date(2026, 10, 9) ? 20 : 22);
    const G = inekSutGeliri(K, A, fiyat, 1.03);
    expect(G.get('a')!.olculenDeger).toBeCloseTo(10 * 1.03 * 20 + 20 * 1.03 * 22, 2);
    expect(G.get('a')!.gunlukGelir).toBeCloseTo((206 + 453.2) / 2, 2);
    expect(G.get('b')!.olculenDeger).toBe(0);
    expect(G.has('c')).toBe(false);
    expect(G.has('d')).toBe(false);
  });

  it('doğumdan geçen gün: kuru veya doğumu bilinmeyen inekte boş', async () => {
    const { laktasyonGunu } = await import('./rapor');
    const ref = new Date(2026, 11, 15);
    expect(laktasyonGunu({ sonDogum: new Date(2026, 10, 15), lakt: 'Sağmal' }, ref)).toBe(30);
    expect(laktasyonGunu({ sonDogum: new Date(2026, 10, 15), lakt: 'Kuru' }, ref)).toBeNull();
    expect(laktasyonGunu({ lakt: 'Sağmal' }, ref)).toBeNull();
  });
});
