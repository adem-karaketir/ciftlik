import { afterEach, describe, expect, it } from 'vitest';
import { UREME_AYAR, UREME_VARSAYILAN, uremeAyarNormal, uremeAyarUygula } from './hayvan';
import { SUTTEN, uremeTuret } from './ureme';
import type { UremeOlay } from './types';

const g = (s: string) => new Date(s + 'T00:00:00');
afterEach(() => { uremeAyarUygula({}); });

describe('Üreme süreleri ayarı (Sürüm 3.31)', () => {
  it('eksik/hatalı alanlar varsayılana, aralık dışı değerler sınıra çekilir', () => {
    expect(uremeAyarNormal(null)).toEqual(UREME_VARSAYILAN);
    const n = uremeAyarNormal({ gebelik: 280, dongu: 'x', kuruOnce: 10, dinlenme: 200, sorunluEsik: 2.4 });
    expect(n.gebelik).toBe(280);
    expect(n.dongu).toBe(21);
    expect(n.kuruOnce).toBe(45);
    expect(n.dinlenme).toBe(90);
    expect(n.sorunluEsik).toBe(2);
  });
  it('uygulanan ayar ortak nesneyi günceller; sütten kesme hedefi ayarı izler', () => {
    uremeAyarUygula({ sutKesmeGun: 60 });
    expect(UREME_AYAR.sutKesmeGun).toBe(60);
    expect(SUTTEN.hedef).toBe(60);
    expect(SUTTEN.gec).toBe(74);
  });
  it('sorunlu eşiği: 2 tutmayan tohumlama, eşik 2 iken sorunlu; varsayılan 3 iken değil', () => {
    const o: UremeOlay[] = [
      { id: '1', olay: 'dogum', tarih: g('2026-01-01') },
      { id: '2', olay: 'tohumlama', tarih: g('2026-04-01'), sonuc: 'tutmadi' },
      { id: '3', olay: 'tohumlama', tarih: g('2026-04-22'), sonuc: 'tutmadi' },
    ];
    const ref = g('2026-06-01');
    const k1 = uremeTuret(o, g('2022-01-01'), ref).kayit;
    expect(k1.d === 'bos' && k1.sorunlu).toBe(false);
    uremeAyarUygula({ sorunluEsik: 2 });
    const k2 = uremeTuret(o, g('2022-01-01'), ref).kayit;
    expect(k2.d === 'bos' && k2.sorunlu).toBe(true);
  });
  it('dinlenme süresi değişince doğum sonrası durum değişir', () => {
    const o: UremeOlay[] = [{ id: '1', olay: 'dogum', tarih: g('2026-01-01') }];
    expect(uremeTuret(o, g('2022-01-01'), g('2026-02-20')).kayit.d).toBe('dinlen');
    uremeAyarUygula({ dinlenme: 45 });
    expect(uremeTuret(o, g('2022-01-01'), g('2026-02-20')).kayit.d).toBe('bos');
  });
});
