import { describe, expect, it } from 'vitest';
import { cakismaMesaji, cakismaMi, formTekMi, gunBirlestir, olcumBirlestir, type SutOnceki } from './sutBirlestir';
import { isoD, today } from '../lib/format';

const g = (x: Partial<SutOnceki> = {}): SutOnceki => ({ sabah: null, aksam: null, toplam: (x.sabah ?? 0) + (x.aksam ?? 0), buzagi: 0, harici: 0, dokulen: 0, ilacli: 0, tek: false, ilacliOnay: false, not: '', ...x });

describe('gunBirlestir', () => {
  it('kayıt yoksa girdi olduğu gibi yazılır', () => expect(gunBirlestir(null, { ...g({ sabah: 20, buzagi: 3 }), onceki: null }).yeni).toMatchObject({ sabah: 20, toplam: 20, buzagi: 3 }));
  it('kendi kaydını düzeltir (araya giren yok)', () => {
    const b = g({ sabah: 20, aksam: 18, harici: 2 });
    expect(gunBirlestir(b, { ...g({ sabah: 22, aksam: 18, harici: 0 }), onceki: b })).toMatchObject({ yeni: { sabah: 22, toplam: 40, harici: 0 }, cakisma: [], ayni: false });
  });
  it('değişiklik yoksa sunucudaki aynen kalır', () => { const b = g({ sabah: 20 }), su = g({ sabah: 25, aksam: 9, not: 'x' }); expect(gunBirlestir(su, { ...b, onceki: b })).toMatchObject({ yeni: su, ayni: true, cakisma: [] }); });
  it('günlük toplam ↔ sabah/akşam: araya giren varsa çakışma, yoksa kullanıcının seçimi', () => {
    const tek = g({ toplam: 40, tek: true });
    expect(gunBirlestir(tek, { ...g({ sabah: 22, aksam: 20 }), onceki: tek }).yeni).toMatchObject({ sabah: 22, aksam: 20, toplam: 42, tek: false });
    expect(gunBirlestir(tek, { ...g({ sabah: 22 }), onceki: null }).cakisma[0].satir).toMatch(/Günün toplamı: sizinki 22 L \(sabah 22 L, akşam 0 L\), kayıtlı olan 40 L/);
    const iki = g({ sabah: 20, aksam: 18 });
    expect(gunBirlestir(iki, { ...g({ toplam: 45, tek: true }), onceki: iki }).yeni).toMatchObject({ sabah: null, aksam: null, toplam: 45, tek: true });
    const c = gunBirlestir(iki, { ...g({ toplam: 45, tek: true }), onceki: null }).cakisma;
    expect(c.map((x) => x.satir)).toEqual(['Günün toplamı: sizinki 45 L, kayıtlı olan 38 L (sabah 20 L, akşam 18 L)']);
    expect(gunBirlestir(iki, { ...g({ toplam: 45, tek: true }), onceki: null, onay: c.map((x) => x.onay) })).toMatchObject({ cakisma: [], yeni: { toplam: 45 } });
  });
  it('dünkünden öneri olarak gelen buzağı sütü çakışma yaratmaz; kullanıcının yazdığı yaratır', () => {
    const su = g({ aksam: 18, buzagi: 4 });
    expect(gunBirlestir(su, { ...g({ sabah: 20, buzagi: 3 }), onceki: null, buzagiOneri: 3 })).toMatchObject({ cakisma: [], yeni: { buzagi: 4 } });
    expect(gunBirlestir(su, { ...g({ sabah: 20, buzagi: 5 }), onceki: null, buzagiOneri: 3 }).cakisma[0].satir).toMatch(/Buzağılara/);
    expect(gunBirlestir(g({ aksam: 18 }), { ...g({ sabah: 20, buzagi: 3 }), onceki: null, buzagiOneri: 3 }).yeni.buzagi).toBe(3);
  });
  it('iki not da korunur, yeniden gönderilince çoğalmaz', () => {
    const r = gunBirlestir(g({ sabah: 5, not: 'B' }), { ...g({ sabah: 5, not: 'A' }), onceki: null }).yeni; expect(r.not).toBe('B / A');
    expect(gunBirlestir(r, { ...g({ sabah: 5, not: 'A' }), onceki: null }).yeni.not).toBe('B / A');
  });
  it('[hata tekrarı] not parçaları tam eşleşmeyle karşılaştırılır (S5)', () =>
    expect(gunBirlestir(g({ sabah: 5, not: '110 litre' }), { ...g({ sabah: 5, not: '10 litre' }), onceki: g({ sabah: 5 }) }).yeni.not).toBe('110 litre / 10 litre'));
  it('[hata tekrarı] silinen not bu arada değiştiyse sorulur; satır sonu içeren not onayı bozmaz (S5)', () => {
    const su = g({ sabah: 5, not: 'eski\n• yeni' }), ben = { ...g({ sabah: 5, not: '' }), onceki: g({ sabah: 5, not: 'eski' }) }, r = gunBirlestir(su, ben);
    expect(r.cakisma.map((x) => x.satir)).toEqual(['Not: siz sildiniz, kayıtlı olan "eski • yeni"']);
    expect(gunBirlestir(su, { ...ben, onay: r.cakisma.map((x) => x.onay) }).yeni.not).toBe('');
  });
  it('[hata tekrarı] sabah + akşam kaydını aynı toplamla günlük toplama çevirmek kaydedilir (S5)', () => {
    const b = g({ sabah: 10, aksam: 20 });
    expect(gunBirlestir(b, { ...g({ toplam: 30, tek: true }), onceki: b })).toMatchObject({ ayni: false, cakisma: [], yeni: { tek: true, sabah: null, toplam: 30 } });
    expect(gunBirlestir(g({ sabah: 12, aksam: 18 }), { ...g({ toplam: 30, tek: true }), onceki: b }).cakisma[0].satir).toMatch(/Giriş şekli/);
  });
  it('[hata tekrarı] onay yalnız görülen değer içindir: üçüncü kişinin yazdığı yeniden sorulur (S4)', () => {
    const ben = { ...g({ sabah: 12 }), onceki: g({ sabah: 10 }), zorla: true, onay: gunBirlestir(g({ sabah: 14 }), { ...g({ sabah: 12 }), onceki: g({ sabah: 10 }) }).cakisma.map((x) => x.onay) };
    expect(ben.onay).toHaveLength(1); expect(gunBirlestir(g({ sabah: 14 }), ben)).toMatchObject({ cakisma: [], yeni: { sabah: 12 } });
    expect(gunBirlestir(g({ sabah: 15 }), ben)).toMatchObject({ cakisma: [{ satir: 'Sabah: sizinki 12 L, kayıtlı olan 15 L' }], yeni: { sabah: 15 } });
  });
  it('veritabanının 0,1 yuvarlaması değişiklik sayılmaz', () => expect(gunBirlestir(g({ sabah: 12.6 }), { ...g({ sabah: 12.55 }), onceki: null })).toMatchObject({ cakisma: [], ayni: true }));
});

describe('olcumBirlestir', () => {
  const T = today(), K = [{ hayvanId: 'a', tarih: isoD(T), sagim: 'sabah' as const, litre: 14, ilacli: false }];
  it('dokunulmayan kalır, başka sağım ve listede olmayan inek etkilenmez', () => {
    const r = olcumBirlestir([...K, { ...K[0], hayvanId: 'kuru' }, { ...K[0], sagim: 'aksam' }], T, 'sabah', [{ hayvanId: 'a', litre: null, ilacli: false, onceki: null }, { hayvanId: 'b', litre: 9, ilacli: false, onceki: null }]);
    expect(r.degisen).toEqual([{ hayvanId: 'b', litre: 9, ilacli: false }]); expect(r.kayitlar).toHaveLength(4);
  });
  it('aynı inek iki yerde farklı: çakışma; onaylanırsa benimki', () => {
    const o = [{ hayvanId: 'a', litre: 10, ilacli: false, onceki: null }];
    expect(olcumBirlestir(K, T, 'sabah', o)).toMatchObject({ degisen: [], cakisma: [{ hayvanId: 'a', benim: 10, kayitli: 14 }] });
    expect(olcumBirlestir(K, T, 'sabah', o, () => true).degisen).toHaveLength(1);
  });
  it('ilaç durumu değişen ineğin litresi aynıysa yalnız ilaç bilgisi güncellenir', () => expect(olcumBirlestir(K, T, 'sabah', [{ hayvanId: 'a', litre: 14, ilacli: true, onceki: 14 }]).degisen).toEqual([{ hayvanId: 'a', litre: 14, ilacli: true }]));
  const isaret = (benim: boolean, bas: boolean | null | undefined, kayitli: boolean, litre = 14) => olcumBirlestir([{ ...K[0], ilacli: kayitli }], T, 'sabah', [{ hayvanId: 'a', litre, ilacli: benim, onceki: 14, ilacliOnceki: bas }]).degisen;
  it('[hata tekrarı] eski form başka telefonun ilaçlı işaretini kaldıramaz (S1): aynı litre, eski kuyruk, değişen litre', () => {
    expect(isaret(false, false, true)).toEqual([]); expect(isaret(false, undefined, true)).toEqual([]);
    expect(isaret(false, false, true, 15)).toEqual([{ hayvanId: 'a', litre: 15, ilacli: true }]);
    expect(olcumBirlestir([{ ...K[0], ilacli: true }], T, 'sabah', [{ hayvanId: 'a', litre: 14, ilacli: false }]).degisen).toEqual([]);
  });
  it('açılışta ilaçlı görünen işaret, tedavi bitmiş/düzeltilmişse kalkar', () => expect(isaret(false, true, true)).toEqual([{ hayvanId: 'a', litre: 14, ilacli: false }]));
  it('[hata tekrarı] mesajda bütün çakışmalar görünür (S4)', () => { const L = ['1', '2', '3', '4', '5'].map((x) => 'satır ' + x), m = cakismaMesaji(L.map((satir) => ({ satir, onay: satir }))); L.forEach((x) => expect(m).toContain(x)); expect(cakismaMi(m)).toBe(true); expect(cakismaMi('başka')).toBe(false); });
});

describe('formTekMi (öz inceleme): yalnız bir sağımı olan gün "günlük toplam" diye açılmaz', () => {
  it('yalnız akşam, yalnız sabah, ikisi de yok, günlük toplam', () => {
    expect([{ sabah: null, aksam: 40 }, { sabah: 30, aksam: null }, { sabah: null, aksam: null }, { sabah: null, aksam: null, tek: true }].map((x) => formTekMi(x))).toEqual([false, false, true, true]);
  });
  it('yalnız akşamı olan günde not değişince akşam kaydı kalır', () => {
    const b = g({ aksam: 40 }); // form sabah/akşam açılır: boş sabah kutusu 0 gider
    expect(gunBirlestir(b, { ...b, sabah: 0, not: 'yeni', onceki: b }).yeni).toMatchObject({ aksam: 40, toplam: 40, tek: false, not: 'yeni' });
  });
});
