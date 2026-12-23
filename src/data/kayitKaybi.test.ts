/**
 * Sürüm 4.92 – kayıt kaybı regresyon testleri. "[hata tekrarı]" yazanlar düzeltmeden önceki kodda (bb34c46) başarısız olur.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sahteSunucu } from './sahteSunucu';
const s = vi.hoisted(() => ({ su: null as unknown as ReturnType<typeof sahteSunucu> }));
vi.mock('../lib/supabase', async () => { const m = await import('./sahteSunucu'); s.su = m.sahteSunucu(); return { supabase: s.su.istemci }; });
import { mapDepo, kilitler, sahteIdb } from './sahteDepo';
import * as B from './bekleyen';
import { demoVeri, type Veri } from './kaynak';
import { yazici } from './yaz';
import { isoD, today } from '../lib/format';

const { bekleyenEkle, bekleyenler, bekleyenleriGonder } = B;
const bellek = new Map<string, string>();
const T = today(), t = isoD(T);
beforeEach(() => {
  vi.stubGlobal('navigator', { locks: kilitler() }); vi.stubGlobal('indexedDB', sahteIdb());
  bellek.clear(); s.su.sifirla();
  vi.stubGlobal('localStorage', mapDepo(bellek));
});
/** Sunucudaki duruma göre ekranın verisi */
const veri = (): Veri => {
  const v = demoVeri('D'); v.isletme.id = 'f'; v.benId = 'k'; v.kaynak = 'supabase';
  v.inekSut = s.su.olcum.map((x) => ({ hayvanId: x.animal_id, tarih: x.tarih, sagim: x.sagim, litre: x.litre, ilacli: !!x.ilacli }));
  delete v.sut[t];
  s.su.gun.forEach((g) => { v.sut[g.tarih] = { total: g.toplam_l, sold: g.toplam_l - g.buzagi_l, calf: g.buzagi_l, ext: 0, ilacli: 0, dokulen: 0, sabah: g.sabah_l, aksam: g.aksam_l, tek: g.tek_giris, not: g.notlar ?? '' }; });
  return v;
};
const gonder = () => bekleyenleriGonder('k', 'f', async () => veri());
const inek = (olcumler: { hayvanId: string; litre: number | null; ilacli: boolean; onceki?: number | null }[], ek: object = {}) =>
  ({ tur: 'inekSut' as const, g: { tarih: T, sagim: 'sabah' as const, olcumler, buzagi: 0, harici: 0, dokulen: 0, ilacliOnay: false, onceki: null, ...ek } });
const o = (hayvanId: string, litre: number | null, onceki: number | null = null) => ({ hayvanId, litre, ilacli: false, onceki });
const tank = (ek: object = {}) => ({ tur: 'sut' as const, g: { tarih: T, sabah: 100 as number | null, aksam: 0 as number | null, toplam: 100, buzagi: 0, harici: 0, dokulen: 0, ilacli: 0, tek: false, ilacliOnay: false, onceki: null, ...ek } });
const bas = (sabah: number | null, aksam: number | null, ek: object = {}) => ({ sabah, aksam, toplam: (sabah ?? 0) + (aksam ?? 0), buzagi: 0, harici: 0, dokulen: 0, ilacli: 0, tek: false, ilacliOnay: false, not: '', ...ek });
const litre = (id: string) => s.su.olcum.find((x) => x.animal_id === id)?.litre;
const bTelefonu = () => s.su.inekYaz({ p_tarih: t, p_sagim: 'sabah', p_olcumler: [{ animal_id: 'a2', litre: 14, ilacli: false }], p_buzagi: 2, p_harici: 0, p_dokulen: 0, p_ilacli_onay: false, p_not: 'B notu' });

describe('boş kutu başka telefonun kaydını silmez', () => {
  it('[hata tekrarı] A telefonu a1=10 girer, a2 boş; B telefonunun a2=14 ölçümü, buzağı sütü ve notu kalır', async () => {
    bekleyenEkle('k', 'f', inek([o('a1', 10), o('a2', null)]));
    bTelefonu();
    await gonder();
    expect(litre('a1')).toBe(10); expect(litre('a2')).toBe(14);
    expect(s.su.gun[0]).toMatchObject({ toplam_l: 24, buzagi_l: 2, notlar: 'B notu' });
    expect(bekleyenler('k', 'f')).toHaveLength(0);
  });
  it('çevrimiçi kayıtta da: ekran eskiyken kaydedilen form B\'nin ölçümünü silmez', async () => {
    s.su.olcumYaz([{ animal_id: 'a2', tarih: t, sagim: 'sabah', litre: 9, ilacli: false }]);
    const eskiEkran = veri(); // formda a2=9 görünüyor
    s.su.olcumYaz([{ animal_id: 'a2', tarih: t, sagim: 'sabah', litre: 14, ilacli: false }]);
    await yazici(eskiEkran, () => undefined, async () => undefined).inekSutKaydet(inek([o('a1', 10), o('a2', 9, 9)]).g);
    expect(litre('a2')).toBe(14); expect(litre('a1')).toBe(10);
  });
  it('75. dosya çalıştırılmamışken de aynı sonuç (eski işlevle)', async () => {
    s.su.ayar.surumluVar = false;
    bekleyenEkle('k', 'f', inek([o('a1', 10), o('a2', null)])); bTelefonu(); await gonder();
    expect([litre('a1'), litre('a2')]).toEqual([10, 14]);
    expect(s.su.cagri).toContain('inek_sut_kaydet');
  });
  it('kullanıcının bilerek sildiği ölçüm silinir', async () => {
    s.su.olcumYaz([{ animal_id: 'a2', tarih: t, sagim: 'sabah', litre: 9, ilacli: false }, { animal_id: 'a1', tarih: t, sagim: 'sabah', litre: 8, ilacli: false }]);
    bekleyenEkle('k', 'f', inek([o('a1', 8, 8), o('a2', null, 9)])); await gonder();
    expect(litre('a2')).toBeNull(); expect(litre('a1')).toBe(8);
  });
  it('okuma ile yazma arasına başka telefon girerse yeniden okunup birleştirilir', async () => {
    s.su.ayar.araya = bTelefonu;
    bekleyenEkle('k', 'f', inek([o('a1', 10), o('a2', null)])); const r = await gonder();
    expect(r).toMatchObject({ gonderilen: 1, kaldi: 0 });
    expect(s.su.gun[0]).toMatchObject({ toplam_l: 24, buzagi_l: 2 });
    expect(s.su.cagri.filter((x) => x === 'inek_sut_kaydet_surumlu')).toHaveLength(2);
  });
});

describe('günlük (tank) kayıt', () => {
  it('[hata tekrarı] A yalnız sabahı düzeltir; B\'nin girdiği akşam, buzağı ve not kalır', async () => {
    s.su.gunYaz({ tarih: t, sabah_l: 90, aksam_l: null, toplam_l: 90 });
    bekleyenEkle('k', 'f', tank({ sabah: 100, onceki: bas(90, null) }));
    s.su.gunYaz({ tarih: t, aksam_l: 80, toplam_l: 170, buzagi_l: 5, notlar: 'B notu' });
    await gonder();
    expect(s.su.gun[0]).toMatchObject({ sabah_l: 100, aksam_l: 80, toplam_l: 180, buzagi_l: 5, notlar: 'B notu' });
  });
  it('gün boşken iki telefon aynı anda: biri sabah, biri akşam', async () => {
    s.su.ayar.araya = () => s.su.gunYaz({ tarih: t, aksam_l: 80, toplam_l: 80 });
    bekleyenEkle('k', 'f', tank()); await gonder();
    expect(s.su.gun).toHaveLength(1);
    expect(s.su.gun[0]).toMatchObject({ sabah_l: 100, aksam_l: 80, toplam_l: 180 });
  });
  it('aynı alan iki yerde farklı değiştiyse yazılmaz; kayıt nedeniyle telefonda kalır, "Benimkini yaz" ile yazılır', async () => {
    s.su.gunYaz({ tarih: t, sabah_l: 90, toplam_l: 90 });
    bekleyenEkle('k', 'f', tank({ sabah: 100, onceki: bas(90, null) }));
    s.su.gunYaz({ tarih: t, sabah_l: 95, aksam_l: 80, toplam_l: 175 });
    const r = await gonder();
    expect(r).toMatchObject({ gonderilen: 0, kaldi: 0 }); expect(r?.hatalar[0]).toMatch(/Sabah: sizinki 100 L, kayıtlı olan 95 L/);
    expect(s.su.gun[0].sabah_l).toBe(95);
    const [k] = B.sorunlular('k', 'f'); expect(k.neden).toContain('kaydıyla sizinki uyuşmuyor');
    expect(B.sorunluGonder('k', 'f', k.id, true)).toBe(true); await gonder();
    expect(s.su.gun[0]).toMatchObject({ sabah_l: 100, aksam_l: 80, toplam_l: 180 });
    expect(B.sorunlular('k', 'f')).toHaveLength(0);
  });
  it('yazıldı ama cevap kayboldu: kayıt bekler, yeniden gönderilince iki kez sayılmaz ve çakışma çıkmaz', async () => {
    s.su.ayar.cevapKaybi = true;
    bekleyenEkle('k', 'f', tank());
    expect(await gonder()).toMatchObject({ gonderilen: 0, hatalar: [], kaldi: 1 });
    expect(await gonder()).toMatchObject({ gonderilen: 1, hatalar: [], kaldi: 0 });
    expect(s.su.gun[0]).toMatchObject({ sabah_l: 100, toplam_l: 100, version: 1 });
  });
  it('eski sürümden kalan (açılış değeri olmayan) kayıt da gönderilir, dolu alanı sessizce ezmez', async () => {
    const eski = tank(); delete (eski.g as { onceki?: unknown }).onceki;
    bellek.set('agrovia_bekleyen_k_f', JSON.stringify([{ ...eski, id: 'e1', zaman: 1 }]));
    s.su.gunYaz({ tarih: t, aksam_l: 80, toplam_l: 80 });
    expect(await gonder()).toMatchObject({ gonderilen: 1, kaldi: 0 });
    expect(s.su.gun[0]).toMatchObject({ sabah_l: 100, aksam_l: 80, toplam_l: 180 });
  });
});

describe('reddedilen ve bozuk kayıtlar', () => {
  const RET = { code: 'P0001', message: 'Ayrılan süt toplamı, günün toplam sütünden fazla olamaz.' };
  it('[hata tekrarı] sunucunun reddettiği kayıt telefondan silinmez; nedeniyle durur, sıradakiler gönderilir', async () => {
    bekleyenEkle('k', 'f', inek([o('a1', 10)]));
    s.su.ayar.hata = RET;
    const r = await gonder();
    expect(r?.hatalar).toEqual([RET.message]);
    expect([...bellek.values()].join()).toContain('"litre":10');
    expect(B.sorunlular('k', 'f')).toMatchObject([{ neden: RET.message, tur: 'inekSut' }]);
    s.su.ayar.hata = null;
    bekleyenEkle('k', 'f', inek([o('a3', 7)])); await gonder();
    expect(litre('a3')).toBe(7);
    B.sorunluGonder('k', 'f', B.sorunlular('k', 'f')[0].id, false); await gonder();
    expect(litre('a1')).toBe(10);
  });
  it('nedeni yazılamazsa kayıt sırada kalır', async () => {
    bekleyenEkle('k', 'f', inek([o('a1', 10)])); s.su.ayar.hata = RET;
    vi.stubGlobal('localStorage', mapDepo(bellek, { setItem: (k: string, v: string) => { if (v.includes('neden')) throw new Error('dolu'); bellek.set(k, v); } }));
    expect(await gonder()).toMatchObject({ gonderilen: 0, kaldi: 1 });
    expect(bekleyenler('k', 'f')).toHaveLength(1);
  });
  it('[hata tekrarı] tek bozuk satır sağlam kayıtları ve yeni kayıtları engellemez; bozuk metin saklanır', async () => {
    // 4.96'ya kadarki tek liste biçimi (4.97 kayıtları tek tek tutar; tek tek biçimin bozuk satırı kayitKaybi3.test.ts'te)
    bellek.set('agrovia_bekleyen_k_f', JSON.stringify([{ id: 'x', tur: 'eski', g: {} }, { ...inek([o('a1', 10)]), id: 'e1', zaman: 1 }]));
    expect(bekleyenler('k', 'f')).toHaveLength(1);
    expect(bekleyenEkle('k', 'f', inek([o('a3', 7)]))).toBe(true);
    await gonder();
    expect([litre('a1'), litre('a3')]).toEqual([10, 7]);
    expect(B.okunamayanlar('k', 'f')).toEqual(['{"id":"x","tur":"eski","g":{}}']);
    B.okunamayanSil('k', 'f', '{"id":"x","tur":"eski","g":{}}'); expect(B.okunamayanlar('k', 'f')).toEqual([]);
  });
  it('bozuk satır ayrılamıyorsa listenin üzerine yazılmaz; yeni kayıt kendi yerine yazılır (Sürüm 4.97)', () => {
    const ham = JSON.stringify([{ id: 'x' }]); bellek.set('agrovia_bekleyen_k_f', ham);
    vi.stubGlobal('localStorage', mapDepo(bellek, { setItem: (k: string, v: string) => { if (k.includes('bozuk')) throw new Error('dolu'); bellek.set(k, v); } }));
    expect(bekleyenEkle('k', 'f', inek([o('a3', 7)]))).toBe(true); expect(bekleyenler('k', 'f')).toHaveLength(1); expect(B.okunamayanlar('k', 'f')).toHaveLength(1); expect(bellek.get('agrovia_bekleyen_k_f')).toBe(ham);
  });
  it('çakışmada yenileme sessizdir: ekran yenilenemese de "kayıt yazıldı" denmez', async () => {
    const eski = veri(); s.su.gunYaz({ tarih: t, sabah_l: 95, toplam_l: 95 });
    const sessiz: (boolean | undefined)[] = [];
    const h = await yazici(eski, () => undefined, async (x) => { sessiz.push(x); throw new Error('timeout'); }).sutKaydet(tank().g);
    expect(h).toMatch(/henüz yazılmadı/); expect(sessiz).toEqual([true]); expect(s.su.gun[0].sabah_l).toBe(95);
  });
  it('[hata tekrarı] kayıt yazıldı, ekran yenilenemedi: "kaydedilemedi" denmez, reddedilmiş sayılmaz', async () => {
    bekleyenEkle('k', 'f', inek([o('a1', 10)]));
    let n = 0;
    const r = await bekleyenleriGonder('k', 'f', async () => { if (n++) throw new Error('Süt kayıtları yüklenemedi: timeout'); return veri(); });
    expect(r).toMatchObject({ gonderilen: 1, hatalar: [] }); expect(litre('a1')).toBe(10);
  });
});
