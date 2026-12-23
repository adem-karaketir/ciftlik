/**
 * Sürüm 4.93 – docs/ortak/inceleme_kayit_492.md bulgularının regresyon testleri (S1–S5, K1, K2, sayfalama).
 * "[hata tekrarı]" yazanlar 4.92 kodunda (1dc12b3) başarısız olur.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sahteSunucu } from './sahteSunucu';
const s = vi.hoisted(() => ({ su: null as unknown as ReturnType<typeof sahteSunucu> }));
vi.mock('../lib/supabase', async () => { const m = await import('./sahteSunucu'); s.su = m.sahteSunucu(); return { supabase: s.su.istemci }; });
import { mapDepo, kilitler, sahteIdb } from './sahteDepo';
import * as B from './bekleyen';
import { demoVeri, type Veri } from './kaynak';
import { yazici, type InekSutGirdi, type SutGirdi } from './yaz';
import { isoD, today } from '../lib/format';

const { bekleyenEkle, bekleyenler, bekleyenleriGonder, sorunlular } = B;
const bellek = new Map<string, string>();
const T = today(), t = isoD(T), ANAHTAR = 'agrovia_bekleyen_k_f', ESKI = 'agrovia_sorunlu_k_f';
beforeEach(() => {
  vi.stubGlobal('navigator', { locks: kilitler() }); vi.stubGlobal('indexedDB', sahteIdb());
  bellek.clear(); s.su.sifirla();
  vi.stubGlobal('localStorage', mapDepo(bellek));
});
const veri = (): Veri => {
  const v = demoVeri('D'); v.isletme.id = 'f'; v.benId = 'k'; v.kaynak = 'supabase';
  v.inekSut = s.su.olcum.map((x) => ({ hayvanId: x.animal_id, tarih: x.tarih, sagim: x.sagim, litre: x.litre, ilacli: !!x.ilacli }));
  delete v.sut[t];
  s.su.gun.forEach((g) => { v.sut[g.tarih] = { total: g.toplam_l, sold: 0, calf: g.buzagi_l, ext: 0, ilacli: g.ilacli_l, dokulen: 0, sabah: g.sabah_l, aksam: g.aksam_l, tek: g.tek_giris, not: g.notlar ?? '' }; });
  return v;
};
const gonder = () => bekleyenleriGonder('k', 'f', async () => veri());
type O = InekSutGirdi['olcumler'][number];
const o = (hayvanId: string, litre: number | null, onceki: number | null = null, ek: Partial<O> = {}): O => ({ hayvanId, litre, ilacli: false, onceki, ...ek });
const inekG = (olcumler: O[], ek: Partial<InekSutGirdi> = {}): InekSutGirdi => ({ tarih: T, sagim: 'sabah', olcumler, buzagi: 0, harici: 0, dokulen: 0, ilacliOnay: false, onceki: null, ...ek });
const inek = (olcumler: O[], ek: Partial<InekSutGirdi> = {}) => ({ tur: 'inekSut' as const, g: inekG(olcumler, ek) });
const bas = (sabah: number | null, aksam: number | null) => ({ sabah, aksam, toplam: (sabah ?? 0) + (aksam ?? 0), buzagi: 0, harici: 0, dokulen: 0, ilacli: 0, tek: false, ilacliOnay: false, not: '' });
const tank = (ek: Partial<SutGirdi> = {}) => ({ tur: 'sut' as const, g: { tarih: T, ...bas(100, 0), onceki: null, ...ek } as SutGirdi });
const yaz = (g: InekSutGirdi) => yazici(veri(), () => undefined, async () => undefined).inekSutKaydet(g);
const olc = (animal_id: string, litre: number, ilacli = false) => ({ animal_id, tarih: t, sagim: 'sabah', litre, ilacli });
const bul = (id: string) => s.su.olcum.find((x) => x.animal_id === id);

describe('S1 · ilaçlı işareti', () => {
  it('[hata tekrarı] eski tedavi bilgisiyle açık form, başka telefonun ilaçlı işaretini kaldırmaz', async () => {
    s.su.olcumYaz([olc('a1', 10, true)]); s.su.gunYaz({ tarih: t, sabah_l: 10, toplam_l: 10, ilacli_l: 10 });
    expect(await yaz(inekG([o('a1', 10, 10, { ilacliOnceki: false }), o('a2', 7)], { onceki: bas(10, null) }))).toBeNull();
    expect(bul('a1')?.ilacli).toBe(true); expect(s.su.gun[0]).toMatchObject({ toplam_l: 17, ilacli_l: 10 });
  });
  it('tedavi sunucuda sürüyorsa telefon "ilaçsız" dese de ölçüm ilaçlı yazılır (76. dosya); mesaj sunucunun sonucunu gösterir', async () => {
    s.su.tedavi.push({ animal_id: 'a1', baslangic: t, sut_bekleme_bitis: t });
    let son: unknown; expect(await yaz(inekG([o('a1', 10)], { kaydedilen: (g) => { son = g; } }))).toBeNull();
    expect(bul('a1')?.ilacli).toBe(true); expect(son).toMatchObject({ toplam: 10, ilacli: 10 });
  });
});

describe('S2 · toplu girilen miktar', () => {
  for (const [ad, k76] of [['76. dosya varken', true], ['76. dosya yokken', false]] as const)
    it(`[hata tekrarı] çevrimdışı 12 L ölçüm, bu arada girilen 80 L sabahın yerine onaysız geçmez (${ad})`, async () => {
      s.su.ayar.kural76 = k76;
      bekleyenEkle('k', 'f', inek([o('a1', 12)])); s.su.gunYaz({ tarih: t, sabah_l: 80, toplam_l: 80 });
      expect(await gonder()).toMatchObject({ gonderilen: 0 });
      expect(s.su.gun[0]).toMatchObject({ sabah_l: 80, toplam_l: 80 }); expect(s.su.olcum).toHaveLength(0);
      const [k] = sorunlular('k', 'f'); expect(k.neden).toContain('Sabah (toplu girilen): sizinki 12 L, kayıtlı olan 80 L');
      B.sorunluGonder('k', 'f', k.id, true); expect(await gonder()).toMatchObject({ gonderilen: 1 });
      expect(s.su.gun[0]).toMatchObject({ sabah_l: 12, toplam_l: 12 });
    });
  it('başka sağımın ölçümü toplu sabaha dokunmaz, sorulmaz', async () => {
    s.su.gunYaz({ tarih: t, sabah_l: 80, toplam_l: 80 }); expect(await yaz(inekG([o('a1', 12)], { sagim: 'aksam' }))).toBeNull();
    expect(s.su.gun[0]).toMatchObject({ sabah_l: 80, aksam_l: 12, toplam_l: 92 });
  });
  it('ters yön: formu açtıktan sonra ölçümler girildiyse günlük toplam sorulmadan yazılmaz', async () => {
    bekleyenEkle('k', 'f', tank({ ...bas(80, null) })); s.su.inekYaz({ p_tarih: t, p_sagim: 'sabah', p_olcumler: [{ animal_id: 'a1', litre: 12, ilacli: false }], p_buzagi: 0, p_harici: 0, p_dokulen: 0, p_ilacli_onay: false, p_not: null });
    expect((await gonder())?.hatalar[0]).toContain('Sabah: sizinki 80 L, kayıtlı olan 12 L'); expect(s.su.gun[0].sabah_l).toBe(12);
  });
});

describe('S3 · son ölçüm silinince', () => {
  for (const [ad, k76] of [['76. dosya varken', true], ['76. dosya yokken', false]] as const)
    it(`${k76 ? '' : '[hata tekrarı] '}sabah 10 + akşam 20, sabahın son ölçümü silinir: 20 kalır (${ad})`, async () => {
      s.su.ayar.kural76 = k76; s.su.olcumYaz([olc('a1', 10)]); s.su.gunYaz({ tarih: t, sabah_l: 10, aksam_l: 20, toplam_l: 30 });
      // Sürüm 4.97: miktarın ölçümden mi elle mi geldiği sayılardan bilinemez; silinmeden önce sorulur
      const g = inekG([o('a1', null, 10)], { onceki: bas(10, 20) }), sorulan: string[] = [];
      expect(await yaz({ ...g, sorulan: (x) => void sorulan.push(...x) })).toContain('Sabah: sizinki boş, kayıtlı olan 10 L');
      expect(s.su.gun[0]).toMatchObject({ sabah_l: 10, toplam_l: 30 }); expect(bul('a1')?.litre).toBe(10);
      expect(await yaz({ ...g, onay: sorulan })).toBeNull();
      expect(s.su.gun[0]).toMatchObject({ sabah_l: null, aksam_l: 20, toplam_l: 20 });
    });
  it('[hata tekrarı] deneme modunda tank litresi de düşer', async () => {
    const v = demoVeri('D'); v.inekSut = [{ hayvanId: 'a1', tarih: t, sagim: 'sabah', litre: 10, ilacli: false }]; v.sut[t] = { total: 30, sold: 30, calf: 0, ext: 0, ilacli: 0, dokulen: 0, sabah: 10, aksam: 20 };
    const sorulan: string[] = [], x = inek([o('a1', null, 10)], { onceki: bas(10, 20) });
    await yazici(v, () => undefined, async () => undefined, null).inekSutKaydet({ ...x.g, sorulan: (y) => void sorulan.push(...y) }); expect(sorulan).toHaveLength(1);
    const r = await B.yereldeUygula(v, { ...x, g: { ...x.g, onay: sorulan } });
    expect(r.veri.sut[t]?.total).toBe(20); expect(r.veri.tank.litre).toBe(v.tank.litre - 10);
  });
});

describe('S4 · "Benimkini yaz" yalnız görülen değeri onaylar', () => {
  it('[hata tekrarı] uyarıdan sonra üçüncü kişi değiştirirse yeniden sorulur; onay sonraki değere taşınmaz', async () => {
    s.su.gunYaz({ tarih: t, sabah_l: 10, toplam_l: 10 }); bekleyenEkle('k', 'f', tank({ ...bas(12, null), onceki: bas(10, null) }));
    s.su.gunYaz({ tarih: t, sabah_l: 14, toplam_l: 14 }); await gonder();
    B.sorunluGonder('k', 'f', sorunlular('k', 'f')[0].id, true);
    s.su.gunYaz({ tarih: t, sabah_l: 15, toplam_l: 15 }); expect(await gonder()).toMatchObject({ gonderilen: 0 });
    expect(s.su.gun[0].sabah_l).toBe(15);
    const [k] = sorunlular('k', 'f'); expect(k.neden).toContain('kayıtlı olan 15 L');
    B.sorunluGonder('k', 'f', k.id, true); expect(await gonder()).toMatchObject({ gonderilen: 1 }); expect(s.su.gun[0].sabah_l).toBe(12);
  });
  it('[hata tekrarı] 4.92 kuyruğunda kalan "zorla" işareti artık hiçbir şeyi ezmez', async () => {
    const x = tank({ ...bas(12, null), onceki: bas(10, null) }); bellek.set(ANAHTAR, JSON.stringify([{ ...x, g: { ...x.g, zorla: true }, id: 'z', zaman: 1 }]));
    s.su.gunYaz({ tarih: t, sabah_l: 15, toplam_l: 15 }); await gonder(); expect(s.su.gun[0].sabah_l).toBe(15); expect(sorunlular('k', 'f')).toHaveLength(1);
  });
  it('iki alandan yalnız biri yeniden değişirse önceki onay kaybolmaz, döngüye girmez', async () => {
    bekleyenEkle('k', 'f', tank({ ...bas(12, 22), onceki: bas(10, 20) })); s.su.gunYaz({ tarih: t, sabah_l: 14, aksam_l: 24, toplam_l: 38 }); await gonder();
    B.sorunluGonder('k', 'f', sorunlular('k', 'f')[0].id, true); s.su.gunYaz({ tarih: t, aksam_l: 25, toplam_l: 39 }); await gonder();
    const [k] = sorunlular('k', 'f'); expect(k.neden).not.toContain('Sabah'); expect(k.neden).toContain('kayıtlı olan 25 L');
    B.sorunluGonder('k', 'f', k.id, true); await gonder(); expect(s.su.gun[0]).toMatchObject({ sabah_l: 12, aksam_l: 22 });
  });
});

describe('Öz inceleme · aynı adlı iki inek', () => {
  it('çakışma satırında küpe numarası da yazılır; birinin onayı ötekini onaylamaz', async () => {
    const v = veri(), [a, b] = v.hayvanlar; a.isim = b.isim = 'Sarıkız';
    s.su.olcumYaz([olc(a.id, 14), olc(b.id, 14)]); s.su.gunYaz({ tarih: t, sabah_l: 28, toplam_l: 28 });
    const m = await yazici(v, () => undefined, async () => undefined).inekSutKaydet(inekG([o(a.id, 12), o(b.id, 12)]));
    expect(m).toContain(`Sarıkız (${a.kupe}): sizinki 12 L`); expect(m).toContain(`Sarıkız (${b.kupe}): sizinki 12 L`);
  });
});

describe('S5 · kaydedilen sonuç', () => {
  it('ekrana formdaki değil, birleşmiş ve gerçekten yazılmış miktar bildirilir', async () => {
    s.su.gunYaz({ tarih: t, aksam_l: 80, toplam_l: 80 }); let son: unknown;
    await yazici(veri(), () => undefined, async () => undefined).sutKaydet({ ...tank().g, kaydedilen: (g) => { son = g; } });
    expect(son).toMatchObject({ sabah: 100, aksam: 80, toplam: 180 });
  });
});

describe('K1 · kayıt tek listede durur', () => {
  /** n. yazmadan sonra telefon kapanır (yazma hata verir) */
  const kapan = (n: number) => { let i = 0; vi.stubGlobal('localStorage', mapDepo(bellek, { setItem: (k: string, v: string) => { if (i++ >= n) throw new Error('kapandı'); bellek.set(k, v); } })); };
  const ac = () => kapan(Infinity);
  const sorunluYap = async () => { bekleyenEkle('k', 'f', inek([o('a1', 10)])); s.su.ayar.hata = { code: 'P0001', message: 'Ret.' }; await gonder(); s.su.ayar.hata = null; return sorunlular('k', 'f')[0].id; };
  it('[hata tekrarı] aktarma hangi yazmada kesilirse kesilsin kayıt ya eski ya yeni hâlindedir; silinen kayıt gönderilmez', async () => {
    for (let n = 0; n < 4; n++) {
      ac(); bellek.clear(); s.su.sifirla();
      const id = await sorunluYap(); kapan(n); B.sorunluGonder('k', 'f', id, true); ac();
      expect(bekleyenler('k', 'f').length + sorunlular('k', 'f').length).toBe(1);
      expect(await B.sorunluSil('k', 'f', id)).toBe('silindi'); await gonder();
      expect(s.su.olcum).toHaveLength(0); expect(bekleyenler('k', 'f').length + sorunlular('k', 'f').length).toBe(0);
    }
  });
  it('ters yön: ret nedeni yazılırken kapanırsa kayıt sırada tek kopya kalır', async () => {
    bekleyenEkle('k', 'f', inek([o('a1', 10)])); s.su.ayar.hata = { code: 'P0001', message: 'Ret.' }; kapan(0); await gonder(); ac();
    expect(bekleyenler('k', 'f')).toHaveLength(1); expect(sorunlular('k', 'f')).toHaveLength(0);
  });
  it('[hata tekrarı] 4.92 deneme sürümünün iki listesi kimliğe göre birleşir; iki yerde olan kayıt kendiliğinden gönderilmez, sorulur', async () => {
    const x = { ...inek([o('a1', 10)]), id: 'i1', zaman: 1 }; bellek.set(ANAHTAR, JSON.stringify([x])); bellek.set(ESKI, JSON.stringify([{ ...x, neden: 'Ret.' }]));
    expect(await gonder()).toBeNull(); expect(s.su.olcum).toHaveLength(0);
    expect(sorunlular('k', 'f')).toMatchObject([{ id: 'i1', neden: 'Ret.' }]); expect(bekleyenler('k', 'f')).toHaveLength(0); expect(await B.sorunluSil('k', 'f', 'i1')).toBe('silindi'); expect(sorunlular('k', 'f')).toHaveLength(0); expect(bekleyenler('k', 'f')).toHaveLength(0); // eski listeler 4.98'den beri silinmez, kayıt yine geri gelmez
  });
  it('[hata tekrarı] sırası gelmeden silinen kayıt gönderilmez', async () => {
    bekleyenEkle('k', 'f', inek([o('a1', 10)])); bekleyenEkle('k', 'f', inek([o('a2', 7)]));
    const ikinci = bekleyenler('k', 'f')[1].id; s.su.ayar.araya = () => void B.sorunluSil('k', 'f', ikinci);
    expect(await gonder()).toMatchObject({ gonderilen: 1 }); expect(bul('a2')).toBeUndefined();
  });
});

describe('K2 · yapısı bozuk ama okunabilir kayıt', () => {
  const bozuk = [{ olcumler: [null] }, { olcumler: [{ litre: 5, ilacli: false }] }, { olcumler: [{ hayvanId: 'a', litre: '5', ilacli: false }] }, { sagim: 'öğle' }, { buzagi: null }, { onceki: { sabah: 1 } }, { onay: 'x' }];
  it('[hata tekrarı] iki sağlam kaydın arasındaki bozuk satır ötekileri durdurmaz, ekran açılır, bozuk olan saklanır', async () => {
    for (const ek of bozuk) {
      bellek.clear(); s.su.sifirla();
      bellek.set(ANAHTAR, JSON.stringify([{ ...inek([o('a1', 10)]), id: '1', zaman: 1 }, { ...inek([]), g: { ...inek([]).g, ...ek }, id: '2', zaman: 1 }, { ...inek([o('a2', 7)]), id: '3', zaman: 1 }]));
      const L = bekleyenler('k', 'f'); expect(L.map((x) => x.id)).toEqual(['1', '3']);
      expect((await B.bekleyenleriUygula(veri(), L)).sut[t]?.total).toBe(17);
      expect(await gonder()).toMatchObject({ gonderilen: 2 }); expect(B.okunamayanlar('k', 'f')).toHaveLength(1);
    }
  });
});

it('[hata tekrarı] sunucu bir istekte az satır döndürse de ikinci sayfadaki ineğin değeri sessizce ezilmez', async () => {
  s.su.ayar.satirSiniri = 1000; s.su.olcumYaz([...Array.from({ length: 1000 }, (_, i) => ({ ...olc('x' + i, 1), sagim: 'aksam' })), olc('a1', 14)]); s.su.gunYaz({ tarih: t, sabah_l: 14, aksam_l: 1000, toplam_l: 1014 });
  expect(await yaz(inekG([o('a1', 10)]))).toContain('sizinki 10 L, kayıtlı olan 14 L'); expect(bul('a1')?.litre).toBe(14);
});
