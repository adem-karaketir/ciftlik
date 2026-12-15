import { describe, expect, it } from 'vitest';
import { asiDurumu, asiHatirlatmalari, sonAsi, turOzeti, uygunMu, type Asi, type AsiTuru } from './asi';
import type { Hayvan } from './types';
import { addDays } from '../lib/format';

const T = new Date(2026, 11, 4);
let n = 0;
const H = (o: Partial<Hayvan>): Hayvan => ({ id: 'h' + ++n, kupe: 'TR' + String(n).padStart(2, '0'), isim: '', cins: 'D', dob: new Date(2021, 0, 1), irk: 'Holstein', yasam: 'Aktif',
  saglik: 'Sağlıklı', foto: '', isDemo: false, giris: 'Satın alındı', sonDogum: new Date(2026, 5, 1), lakt: 'Sağmal', ...o } as Hayvan);
const sap: AsiTuru = { id: 't1', ad: 'Şap', tekrarGun: 180, hatirlatmaGun: 14, kimlere: 'hepsi', aktif: true };
const bru: AsiTuru = { id: 't2', ad: 'Brusella', hatirlatmaGun: 7, kimlere: 'disi', aktif: true };
let k = 0;
const A = (hayvanId: string, gunOnce: number, o: Partial<Asi> = {}): Asi => ({ id: 'a' + ++k, hayvanId, turId: 't1', ad: 'Şap', tarih: addDays(T, -gunOnce), ...o });

describe('aşı takvimi', () => {
  const inek = H({}), tosun = H({ cins: 'E', sonDogum: undefined, lakt: undefined }), buz = H({ dob: addDays(T, -30), sonDogum: undefined, lakt: undefined }), satildi = H({ yasam: 'Satıldı' });

  it('kimlere uygun: dişi aşısı erkeğe, satılmış hayvana uygulanmaz', () => {
    expect(uygunMu(bru, inek, T)).toBe(true);
    expect(uygunMu(bru, tosun, T)).toBe(false);
    expect(uygunMu(sap, satildi, T)).toBe(false);
    expect(uygunMu({ kimlere: 'buzagi' }, buz, T)).toBe(true);
    expect(uygunMu({ kimlere: 'inek_duve' }, buz, T)).toBe(false);
  });

  it('son aşı türe bağlı ya da aynı adla (büyük/küçük harf farkı olmadan) bulunur', () => {
    const L = [A(inek.id, 200), A(inek.id, 20, { turId: undefined, ad: ' şap ' }), A(tosun.id, 5)];
    expect(sonAsi(L, inek.id, sap)?.id).toBe(L[1].id);
  });

  it('durum: hiç yok / zamanı gelmedi / yaklaşıyor / gecikti; elle girilen sonraki tarih önceliklidir', () => {
    expect(asiDurumu([], inek, sap, T).durum).toBe('yok');
    expect(asiDurumu([A(inek.id, 100)], inek, sap, T)).toMatchObject({ durum: 'tamam', kalan: 80 });
    expect(asiDurumu([A(inek.id, 170)], inek, sap, T)).toMatchObject({ durum: 'yaklasiyor', kalan: 10 });
    expect(asiDurumu([A(inek.id, 185)], inek, sap, T)).toMatchObject({ durum: 'gecikti', kalan: -5 });
    expect(asiDurumu([A(inek.id, 185, { sonraki: addDays(T, 30) })], inek, sap, T).durum).toBe('tamam');
    // tek seferlik aşı bir kez yapıldıysa tamam
    expect(asiDurumu([A(inek.id, 900, { turId: 't2', ad: 'Brusella' })], inek, bru, T).durum).toBe('tamam');
  });

  it('tür özeti ve hatırlatma: hiç yapılmamışlar hatırlatılmaz, gecikme acil olur', () => {
    const b = H({}), c = H({});
    const L = [A(inek.id, 185), A(b.id, 170)];
    const o = turOzeti(sap, [inek, b, c, satildi], L, T);
    expect(o).toMatchObject({ uygun: 3, gecikti: 1, yaklasiyor: 1, yok: 1, tamam: 0 });
    const R = asiHatirlatmalari([sap, { ...bru, aktif: false }], [inek, b, c], L, T);
    expect(R).toHaveLength(1);
    expect(R[0]).toMatchObject({ tur: 'asi', oncelik: 'acil', hedef: '/saglik' });
    expect(R[0].baslik).toContain('2 hayvan');
    expect(asiHatirlatmalari([sap], [c], [], T)).toHaveLength(0);
  });
});

describe('Sürüm 4.15: elle yazılan aşının sonraki tarihi', () => {
  it('tür listesinde olmayan aşı, sonraki tarihten 3 gün önce hatırlatılır', async () => {
    const { asiHatirlatmalari } = await import('./asi');
    const T = new Date(2026, 11, 14);
    const a = { id: 'h1', yasam: 'Aktif', cins: 'D', dob: new Date(2022, 0, 1) } as unknown as Parameters<typeof asiHatirlatmalari>[1][number];
    const asi = (sonraki: Date) => [{ id: 'x', hayvanId: 'h1', ad: 'Karma', tarih: new Date(2026, 5, 1), sonraki }];
    expect(asiHatirlatmalari([], [a], asi(new Date(2026, 11, 16)), T)).toHaveLength(1);
    expect(asiHatirlatmalari([], [a], asi(new Date(2026, 11, 30)), T)).toHaveLength(0);
    expect(asiHatirlatmalari([{ id: 't', ad: 'karma', hatirlatmaGun: 7, kimlere: 'hepsi', aktif: true }], [a], asi(new Date(2026, 11, 16)), T).map((h) => h.anahtar.split(":")[0])).toEqual(["asi"]);
  });
});
