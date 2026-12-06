import { describe, expect, it } from 'vitest';
import { uremeTuret } from './ureme';
import { addDays } from '../lib/format';
import type { UremeOlay } from './types';

const ref = new Date(2026, 11, 2);
const g = (n: number) => addDays(ref, -n);
const dob = g(2000);
const O = (olay: UremeOlay['olay'], gun: number, sonuc?: string): UremeOlay => ({ olay, tarih: g(gun), sonuc });

describe('üreme durumunun olaylardan türetilmesi (Bölüm 15.2)', () => {
  it('tohumlama + olumlu kontrol → gebe, tohumlama tarihi esas', () => {
    const r = uremeTuret([O('dogum', 400), O('tohumlama', 245), O('gebelik_kontrol', 205, 'gebe')], dob, ref);
    expect(r.kayit.d).toBe('gebe');
    if (r.kayit.d === 'gebe') expect(r.kayit.t.getTime()).toBe(g(245).getTime());
    expect(r.sonDogum?.getTime()).toBe(g(400).getTime());
  });
  it('yalnız tohumlama → tohumlandı; sonra kızgınlık → boş (test 13)', () => {
    expect(uremeTuret([O('dogum', 150), O('tohumlama', 12)], dob, ref).kayit.d).toBe('tohum');
    expect(uremeTuret([O('dogum', 150), O('tohumlama', 25), O('kizginlik', 5)], dob, ref).kayit.d).toBe('bos');
  });
  it('aynı gün (veya ertesi gün) girilen kızgınlık tohumlamayı "tutmadı" yapmaz (Sürüm 3.51)', () => {
    expect(uremeTuret([O('dogum', 150), O('kizginlik', 0), O('tohumlama', 0)], dob, ref).kayit.d).toBe('tohum');
    expect(uremeTuret([O('dogum', 150), O('tohumlama', 3), O('kizginlik', 2)], dob, ref).kayit).toMatchObject({ d: 'tohum', n: 1 });
    expect(uremeTuret([O('dogum', 150), O('tohumlama', 25), O('kizginlik', 4)], dob, ref).kayit).toMatchObject({ d: 'bos', n: 1 });
  });
  it('gebe değil sonucu → boş (test 17)', () => {
    expect(uremeTuret([O('dogum', 150), O('tohumlama', 45), O('gebelik_kontrol', 5, 'gebe_degil')], dob, ref).kayit.d).toBe('bos');
  });
  it('doğumdan 48 gün sonra dinlenmede, 87 gün sonra boş', () => {
    expect(uremeTuret([O('dogum', 48)], dob, ref).kayit.d).toBe('dinlen');
    expect(uremeTuret([O('dogum', 87)], dob, ref).kayit.d).toBe('bos');
  });
  it('genç düve: doğum yok, yaş tohumlama yaşının altında', () => {
    expect(uremeTuret([], g(400), ref).kayit.d).toBe('genc');
  });
  it('3 tutmayan tohumlama → sorunlu; veteriner muayenesi rozeti kaldırır (test 14)', () => {
    const o = [O('dogum', 200), O('tohumlama', 93, 'tutmadi'), O('tohumlama', 72, 'tutmadi'), O('tohumlama', 51, 'tutmadi'), O('kizginlik', 9)];
    const r = uremeTuret(o, dob, ref);
    expect(r.kayit.d === 'bos' && r.kayit.sorunlu).toBe(true);
    const r2 = uremeTuret([...o, O('veteriner_muayene', 3)], dob, ref);
    expect(r2.kayit.d === 'bos' && r2.kayit.sorunlu).toBe(false);
  });
  it('yeni doğum dönemi sıfırlar: eski tohumlamalar sayılmaz', () => {
    const r = uremeTuret([O('tohumlama', 500), O('gebelik_kontrol', 460, 'gebe'), O('dogum', 100), O('tohumlama', 10)], dob, ref);
    expect(r.kayit.d === 'tohum' && r.kayit.n).toBe(1);
  });
});

import { ayGun, buzagiDurumu, gebelikIlerleme, ozettenOlaylar, uremeListeleri } from './ureme';
import type { Hayvan, UremeKaydi } from './types';

describe('örnek özetten olaylara çeviri ve üreme ekranı (Sürüm 3.25)', () => {
  const ozet = (ureme: UremeKaydi, sonDogum?: Date) => uremeTuret(ozettenOlaylar({ ureme, sonDogum }, ref), dob, ref);
  it('özet olaylara çevrilip yeniden türetilince aynı durum çıkar (son doğum korunur)', () => {
    const r = ozet({ d: 'gebe', t: g(218), n: 2, baba: 'Mogul' }, g(320));
    expect(r.kayit).toMatchObject({ d: 'gebe', n: 2, baba: 'Mogul' });
    expect(r.sonDogum?.getTime()).toBe(g(320).getTime());
    expect(ozet({ d: 'tohum', t: g(12), n: 1 }, g(110)).kayit).toMatchObject({ d: 'tohum', n: 1 });
    expect(ozet({ d: 'bos', kizginlik: g(9), n: 3, sorunlu: true }, g(130)).kayit).toMatchObject({ d: 'bos', n: 3, sorunlu: true });
    expect(ozet({ d: 'dinlen' }, g(48)).kayit.d).toBe('dinlen');
  });
  it('örnek gebe ineğe "gebe değil" girilince boşa döner', () => {
    const L = [...ozettenOlaylar({ ureme: { d: 'tohum', t: g(41), n: 1 }, sonDogum: g(150) }, ref), O('gebelik_kontrol', 0, 'gebe_degil')];
    expect(uremeTuret(L, dob, ref).kayit).toMatchObject({ d: 'bos', n: 1 });
  });
  it('gebelik çubuğu: dolan/kalan ay-gün, renk', () => {
    const p = gebelikIlerleme(new Date(2026, 3, 1), new Date(2026, 11, 6));
    expect(p.gun).toBe(249);
    expect(ayGun(p.dolan)).toBe('8 ay 5 gün');
    expect(p.kalanGun).toBe(34);
    expect(p.ton).toBe('ok');
    expect(gebelikIlerleme(g(275), ref).ton).toBe('warn');
    expect(gebelikIlerleme(g(290), ref)).toMatchObject({ ton: 'danger', kalanGun: -7 });
  });
  it('buzağı sütten kesme durumu', () => {
    expect(buzagiDurumu({ dob: g(30) }, ref).durum).toBe('emziriliyor');
    expect(buzagiDurumu({ dob: g(48) }, ref).durum).toBe('azalt');
    expect(buzagiDurumu({ dob: g(60), kupeGecici: true }, ref)).toMatchObject({ durum: 'zamani', kupeEksik: true });
    expect(buzagiDurumu({ dob: g(80) }, ref).durum).toBe('gec');
    expect(buzagiDurumu({ dob: g(80), sutKesildi: g(5) }, ref).durum).toBe('kesildi');
  });
  it('listeler: gebe doğuma göre sıralı, kontrol zamanı gelen, izlenecekler', () => {
    let i = 0;
    const H = (ureme: UremeKaydi, o: Partial<Hayvan> = {}) => ({ id: 'h' + ++i, kupe: 'K' + i, isim: '', cins: 'D', dob, irk: 'Holstein', yasam: 'Aktif', saglik: 'Sağlıklı', foto: '', isDemo: true, sonDogum: g(300), ureme, ...o }) as Hayvan;
    const L = uremeListeleri([H({ d: 'gebe', t: g(100), n: 1 }), H({ d: 'gebe', t: g(250), n: 1 }), H({ d: 'tohum', t: g(41), n: 1 }), H({ d: 'tohum', t: g(20), n: 1 }),
      H({ d: 'bos', kizginlik: g(20), n: 0 }), H({ d: 'bos', n: 0 }, { yasam: 'Satıldı' }), H({ d: 'gebe', t: g(10), n: 1 }, { cins: 'E' })], ref);
    expect(L.gebe.map((x) => x.u.durum === 'Gebe' && x.u.kalan)).toEqual([33, 183]);
    expect(L.kontrol).toHaveLength(1);
    expect(L.izlenecek.map((x) => x.a.kupe)).toEqual(['K5', 'K4']);
    expect(L.bos).toHaveLength(1);
  });
});
