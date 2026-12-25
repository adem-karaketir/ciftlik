import { describe, expect, it } from 'vitest';
import { REHBER, rehberAdimlari, rehberOku, rehberYazim, yardimKonusu, SOZLUK } from './yardim';

describe('başlangıç rehberi ve yardım', () => {
  it('rehber durumu okunur/yazılır', () => {
    expect(rehberOku(undefined).durum).toBe('yok');
    expect(rehberOku('bitti').durum).toBe('bitti');
    expect(rehberOku('atlandi').durum).toBe('atlandi');
    expect(rehberOku(rehberYazim(3, ['hayvan', 'sut', 'hayvan']))).toEqual({ durum: 'aktif', adim: 3, yapilan: ['hayvan', 'sut'] });
    expect(rehberOku('bozuk').durum).toBe('yok');
  });
  it('rol: personel para ve personel adımlarını görmez, sahip hepsini görür', () => {
    expect(rehberAdimlari('sahip')).toHaveLength(REHBER.length);
    const p = rehberAdimlari('personel').map((a) => a.id);
    expect(p).not.toContain('yem');
    expect(p).not.toContain('finans');
    expect(p).not.toContain('personel');
    expect(rehberAdimlari('yonetici').map((a) => a.id)).not.toContain('personel');
  });
  it('rehber kısa: en çok 10 adım, adım başına en çok 3 madde; toplu kayıt, davet kodu, bildirim ve basit görünüm anlatılır (Sürüm 5.26)', () => {
    expect(REHBER.length).toBeLessThanOrEqual(10);
    for (const a of REHBER) { expect(a.adimlar.length, a.id).toBeLessThanOrEqual(3); expect(a.goster?.length, a.id).toBeGreaterThan(0); }
    const m = REHBER.flatMap((a) => a.adimlar).join(' ');
    for (const k of ['Toplu kayıt', 'davet kodu', 'Telefona bildirim', 'Basit görünüme geç']) expect(m).toContain(k);
  });
  it('sayfa yoluna göre yardım konusu', () => {
    expect(yardimKonusu('/')?.id).toBe('panel');
    expect(yardimKonusu('/hayvanlar/abc')?.id).toBe('hayvanlar');
    expect(yardimKonusu('/sut')?.id).toBe('sut');
    expect(yardimKonusu('/bilinmeyen')).toBeUndefined();
  });
  it('sözlük alfabetik ve tekrarsız', () => {
    const t = SOZLUK.map((x) => x[0]);
    expect(new Set(t).size).toBe(t.length);
    expect([...t].sort((a, b) => a.localeCompare(b, 'tr'))).toEqual(t);
  });
});
