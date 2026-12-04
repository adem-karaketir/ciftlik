import { describe, expect, it } from 'vitest';
import { durum } from './cevrimici';

const S = new Date(2026, 11, 4, 15, 0).getTime();
const once = (dk: number) => new Date(S - dk * 60000).toISOString();
const k = (o: object) => ({ ben: false, aktif: true, son_giris: null, son_gorulme: null, ...o });

describe('çevrimiçi durumu', () => {
  it('son 3 dakikada sinyal varsa çevrimiçi', () => expect(durum(k({ son_gorulme: once(2) }), S)).toEqual({ cevrimici: true, metin: 'Çevrimiçi' }));
  it('daha eskiyse son görülme', () => expect(durum(k({ son_gorulme: once(25) }), S).metin).toBe('Son görülme: 25 dk önce'));
  it('bugün ve dün', () => {
    expect(durum(k({ son_gorulme: once(180) }), S).metin).toBe('Son görülme: bugün 12:00');
    expect(durum(k({ son_gorulme: once(24 * 60) }), S).metin).toBe('Son görülme: dün 15:00');
  });
  it('kişinin kendisi her zaman çevrimiçi; pasif ve hiç girmemiş', () => {
    expect(durum(k({ ben: true }), S).cevrimici).toBe(true);
    expect(durum(k({ aktif: false, son_gorulme: once(1) }), S)).toEqual({ cevrimici: false, metin: 'Pasif hesap' });
    expect(durum(k({}), S).metin).toBe('Hiç girmedi');
  });
  it('SQL eki yoksa son girişe göre gösterir, çevrimiçi demez', () => expect(durum(k({ son_gorulme: undefined, son_giris: once(1) }), S)).toEqual({ cevrimici: false, metin: 'Son görülme: 1 dk önce' }));
});
