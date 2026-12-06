import { describe, expect, it } from 'vitest';
import { aileler, anneBul, atalar, babaBul, bogaHayvani, soyDurum, soyKontrol, torunlar, varsayilanMerkez, yavrular } from './soy';
import { addDays } from '../lib/format';
import type { Hayvan, UremeOlay } from './types';

const ref = new Date(2026, 11, 2);
const g = (n: number) => addDays(ref, -n);
const H = (id: string, cins: 'D' | 'E', gun: number, o: Partial<Hayvan> = {}): Hayvan =>
  ({ id, kupe: 'TR ' + id, isim: id, cins, dob: g(gun), irk: 'Holstein', yasam: 'Aktif', saglik: 'Sağlıklı', foto: '', isDemo: false, ...o });
const tohum = (gun: number, boga: string): UremeOlay => ({ olay: 'tohumlama', tarih: g(gun), boga });

describe('soy ağacı (Bölüm 8)', () => {
  const nine = H('nine', 'D', 4000, { yasam: 'Öldü' });
  const boga = H('boga', 'E', 3000, { yasam: 'Kesildi' });
  const anne = H('anne', 'D', 2000, { anne: 'nine', babaMetin: 'Goldwyn' });
  const kiz = H('kiz', 'D', 600, { anne: 'anne', baba: 'boga' });
  const torun = H('torun', 'D', 40, { anne: 'kiz' });
  const L = [nine, boga, anne, kiz, torun];

  it('3 kuşak: bilinmeyen uydurulmaz, işletme dışı gri kart; bilinmeyenin üstü boş kalır', () => {
    const [ben, ebeveyn, buyuk] = atalar(kiz, L, 3);
    expect(ben[0]).toEqual({ tur: 'hayvan', a: kiz });
    expect(ebeveyn.map((d) => d && d.tur === 'hayvan' && d.a.id)).toEqual(['anne', 'boga']);
    expect(buyuk[0]).toMatchObject({ tur: 'hayvan', a: { id: 'nine' } });
    expect(buyuk[1]).toMatchObject({ tur: 'dis', ad: 'Goldwyn', kaynak: 'elle' });
    expect(buyuk[2]).toEqual({ tur: 'yok', rol: 'anne' });
    expect(buyuk[3]).toEqual({ tur: 'yok', rol: 'baba' });
    const [, e2, b2] = atalar(torun, L, 3);
    expect(e2[1]).toEqual({ tur: 'yok', rol: 'baba' });
    expect(b2.slice(2)).toEqual([null, null]);
  });

  it('çerçeve rengi yaşam durumundan', () => {
    expect(soyDurum({ tur: 'hayvan', a: nine })).toBe('oldu');
    expect(soyDurum({ tur: 'hayvan', a: boga })).toBe('kesildi');
    expect(soyDurum({ tur: 'hayvan', a: { ...kiz, yasam: 'Satıldı' } })).toBe('satildi');
    expect(soyDurum({ tur: 'yok', rol: 'anne' })).toBe('dis');
    expect(anneBul(H('x', 'D', 10, { anneMetin: 'Satıcının ineği' }), L)).toMatchObject({ tur: 'dis', ad: 'Satıcının ineği' });
  });

  it('baba annenin tohumlama kaydından gelir; boğa işletmedeyse ona bağlanır', () => {
    const a2 = H('a2', 'D', 2500, { olaylar: [tohum(380, 'Mogul (7HO2211)'), tohum(1000, 'Eski')] });
    const y = H('y', 'D', 100, { anne: 'a2' });
    expect(babaBul(y, [a2, y])).toEqual({ tur: 'dis', ad: 'Mogul (7HO2211)', rol: 'baba', kaynak: 'tohumlama' });
    const a3 = H('a3', 'D', 2500, { olaylar: [tohum(380, 'tr boga')] });
    const y3 = H('y3', 'D', 100, { anne: 'a3' });
    expect(babaBul(y3, [a3, y3, boga])).toMatchObject({ tur: 'hayvan', a: { id: 'boga' } });
    // doğuma denk gelmeyen tohumlama kullanılmaz
    const y4 = H('y4', 'D', 600, { anne: 'a2' });
    expect(babaBul(y4, [a2, y4])).toEqual({ tur: 'yok', rol: 'baba' });
  });

  it('yavrular (anne ve baba bazlı) ve torunlar; varsayılan merkez en çok akrabası olan', () => {
    expect(yavrular('anne', L).map((h) => h.id)).toEqual(['kiz']);
    expect(yavrular('boga', L).map((h) => h.id)).toEqual(['kiz']);
    expect(torunlar('anne', L, 2)).toMatchObject([{ a: { id: 'kiz' }, yavrular: [{ a: { id: 'torun' } }] }]);
    expect(varsayilanMerkez(L)?.id).toBe('kiz');
  });

  it('soy denetimi: cinsiyet, yaş farkı (döngüyü de engeller), yavrusu olanın doğum tarihi', () => {
    expect(soyKontrol(L, { cins: 'D', dob: g(10), anne: 'anne', baba: 'boga' })).toBeNull();
    expect(soyKontrol(L, { cins: 'D', dob: g(10), anne: 'boga' })).toMatch(/dişi/);
    expect(soyKontrol(L, { cins: 'D', dob: g(10), baba: 'anne' })).toMatch(/erkek/);
    expect(soyKontrol(L, { id: 'anne', cins: 'D', dob: anne.dob, anne: 'torun' })).toMatch(/10 ay önce/);
    expect(soyKontrol(L, { id: 'kiz', cins: 'D', dob: kiz.dob, anne: 'kiz' })).toMatch(/kendisi/);
    expect(soyKontrol(L, { id: 'anne', cins: 'D', dob: g(700), anne: 'nine' })).toMatch(/yavrusu/);
    expect(soyKontrol(L, { id: 'boga', cins: 'D', dob: boga.dob })).toMatch(/cinsiyeti/);
  });
});

describe('bütün işletmenin soy ağacı (Sürüm 3.29)', () => {
  it('anne çizgisiyle aileler, büyükten küçüğe; bağlantısızlar ayrı', () => {
    const L = [H('nine', 'D', 4000, { yasam: 'Öldü' }), H('anne', 'D', 2000, { anne: 'nine' }), H('kiz', 'D', 600, { anne: 'anne' }), H('ogul', 'E', 500, { anne: 'anne' }),
      H('torun', 'D', 40, { anne: 'kiz' }), H('b1', 'D', 1500), H('b1y', 'D', 300, { anne: 'b1' }), H('yalniz', 'E', 900), H('dis', 'D', 100, { anne: 'yok-id' })];
    const r = aileler(L);
    expect(r.aileler.map((a) => [a.a.id, a.boy, a.aktif, a.kusak])).toEqual([['nine', 5, 4, 4], ['b1', 2, 2, 2]]);
    expect(r.aileler[0].yavrular[0].yavrular.map((s) => s.a.id)).toEqual(['kiz', 'ogul']);
    expect(r.baglantisiz.map((h) => h.id)).toEqual(['dis', 'yalniz']);
  });
  it('listeden seçilen tosun "küpe • isim" olarak yazılır ve tosuna bağlanır (Sürüm 3.47)', () => {
    const t = H('tosun', 'E', 900, { isim: 'Karabaş' });
    expect(bogaHayvani('TR tosun • Karabaş', [t])?.id).toBe('tosun');
    expect(bogaHayvani('Karabaş', [t])?.id).toBe('tosun');
    expect(bogaHayvani('Komşunun boğası', [t])).toBeUndefined();
  });
});
