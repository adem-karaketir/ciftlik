import { describe, expect, it } from 'vitest';
import { demoVeri } from '../../data/kaynak';
import { addDays, isoD, r1 } from '../../lib/format';
import type { InekSut } from '../inekSut';
import type { Hayvan, SutGun } from '../types';
import { gunTam, nedenYazi, sutNeden, type NedenVeri } from './sutNeden';

const T = new Date(2026, 11, 23), g = (n: number) => addDays(T, -n);
const inek = (id: string, x: Partial<Hayvan> = {}): Hayvan => ({ id, kupe: 'TR10' + id.padStart(4, '0'), isim: '', cins: 'D', dob: g(1500), irk: '', yasam: 'Aktif', saglik: 'Sağlıklı', foto: '', isDemo: true, lakt: 'Sağmal', sonDogum: g(200), ...x });
const gunu = (total: number, x: Partial<SutGun> = {}): SutGun => { const y = { calf: 0, ext: 0, ilacli: 0, dokulen: 0, ...x }; return { total, tek: true, ...y, sold: total - y.calf - y.ext - y.ilacli - y.dokulen }; };
/** litre(id, kaç gün önce) → o günkü süt; null: ölçülmedi. Tank toplamı `tank` verilmezse ölçümlerin toplamıdır. */
const kur = (H: Hayvan[], litre: (id: string, n: number) => number | null, tank?: (n: number, top: number) => SutGun | null): NedenVeri => {
  const inekSut: InekSut[] = [], sut: Record<string, SutGun | null> = {};
  for (let n = 1; n <= 14; n++) { let t = 0; for (const a of H) { const l = litre(a.id, n); if (l !== null) { t += l; inekSut.push({ hayvanId: a.id, tarih: isoD(g(n)), sagim: 'tek', litre: l, ilacli: false }); } } sut[isoD(g(n))] = tank ? tank(n, t) : gunu(t); }
  return { hayvanlar: H, inekSut, sut, sagimSayisi: 2, yemler: [{ id: 'y', ad: 'Süt yemi', grup: 'Süt yemi', kg: 0, ortKgFiyat: 0 }] };
};
const tutar = (S: ReturnType<typeof sutNeden>) => { if (S.uretim.length) expect(0 + r1(S.uretim.reduce((a, k) => a + k.litre, 0))).toBe(S.uretimFark); expect(0 + r1(S.uretimFark + S.ayrilan.reduce((a, k) => a + k.litre, 0))).toBe(S.satilanFark); };
const L = (S: ReturnType<typeof sutNeden>, tur: string) => [...S.uretim, ...S.ayrilan].find((k) => k.tur === tur)?.litre ?? 0;

describe('Sütüm neden azaldı', () => {
  const uc = ['1', '2', '3'].map((i) => inek(i));
  it('Codex örneği: üç inekten 26, ilaçlıdan 10, açıklanamayan 6 → 42 litre', () => {
    const S = sutNeden(kur(uc, (id, n) => (n > 7 ? 100 : { 1: 90, 2: 91, 3: 93 }[id]!), (n, t) => (n > 7 ? gunu(t) : gunu(t - 6, { ilacli: 10 }))), 7, T);
    expect([S.uretimFark, S.satilanFark, L(S, 'ayni'), L(S, 'acik'), L(S, 'ilacli')]).toEqual([-32, -42, -26, -6, -10]); tutar(S);
    expect(nedenYazi(S)).toBe('Satışa ayrılan süt günde ortalama 42 L azaldı (16/12–22/12). En büyük kalemler: aynı ineklerin verdiği süt −26 L, ilaçlı (satılmayan) −10 L.');
  });
  it('kuruya çıkan, satılan ve yeni doğuran inek ayrı kalemdir', () => {
    const H = [inek('1'), inek('2', { lakt: 'Kuru', olaylar: [{ olay: 'dogum', tarih: g(300) }, { olay: 'kuruya_cikarma', tarih: g(7) }] }), inek('3', { yasam: 'Satıldı', cikis: { tarih: g(8) } }), inek('4', { sonDogum: g(7), olaylar: [{ olay: 'dogum', tarih: g(7) }] })];
    const S = sutNeden(kur(H, (id, n) => (id === '1' ? 20 : id === '4' ? (n <= 7 ? 25 : null) : n > 7 ? 10 : null)), 7, T);
    expect([L(S, 'ayni'), L(S, 'ayrilan'), L(S, 'yeni'), S.uretimFark, S.olculemeyen]).toEqual([0, -20, 25, 5, 0]); tutar(S);
    expect(S.uretim.find((k) => k.tur === 'ayrilan')!.inekler!.map((i) => i.neden)).toEqual(['kuruya çıktı', 'sürüden çıktı']);
  });
  it('ölçülmeyen inek düşüş sayılmaz: tank aynıysa fark sıfır, inek "ölçülemeyen"dir', () => {
    const dort = [...uc, inek('4')], S = sutNeden(kur(dort, (id, n) => (id === '3' && n <= 7 ? null : 20), () => gunu(80)), 7, T);
    expect(S.uretimFark).toBe(0); expect(S.olculemeyen).toBe(1); expect(S.uretim.filter((k) => k.litre !== 0)).toEqual([]); expect(S.notlar.join()).toMatch(/1 ineğin ölçümü/);
  });
  it('bir sağımı girilmemiş gün ve inek yarım süt gibi sayılmaz', () => {
    expect(gunTam(gunu(50, { tek: false, sabah: 50, aksam: null }), 2)).toBe(false); expect(gunTam(gunu(50, { tek: false, sabah: 50, aksam: null }), 1)).toBe(true); expect(gunTam(null, 2)).toBe(false);
    const v = kur(uc, () => 20); v.sut[isoD(g(2))] = gunu(30, { tek: false, sabah: 30, aksam: null });
    v.inekSut = v.inekSut.map((k) => (k.tarih === isoD(g(3)) && k.hayvanId === '1' ? { ...k, sagim: 'sabah', litre: 9 } : k));
    const S = sutNeden(v, 7, T); expect([S.uretimFark, L(S, 'ayni'), S.sonra.gun]).toEqual([0, 0, 6]); expect(S.notlar.join()).toMatch(/Eksik günler sıfır sayılmadı/);
  });
  it('kayıt yetersizse karşılaştırma verilmez; tank ölçen işletmede inek satırı uydurulmaz', () => {
    const v = kur(uc, (_, n) => (n > 7 ? 20 : 10)); for (const n of [1, 2, 3]) v.sut[isoD(g(n))] = null;
    expect(sutNeden(v, 7, T)).toMatchObject({ durum: 'yetersiz', uretim: [] });
    const S = sutNeden({ ...kur(uc, (_, n) => (n > 7 ? 20 : 10)), inekSut: [] }, 7, T); expect(S).toMatchObject({ durum: 'tamam', uretimFark: -30, uretim: [] }); expect(S.notlar.join()).toMatch(/hangi ineklerden geldiği söylenemez/); expect(nedenYazi(S)).toMatch(/üretim −30 L/);
  });
  it('bugünün yarım kaydı hiç girmez; dün ile önceki gün karşılaştırılabilir', () => {
    const v = kur(uc, (_, n) => (n === 1 ? 15 : 20)); v.sut[isoD(T)] = gunu(5);
    expect(sutNeden(v, 1, T)).toMatchObject({ uretimFark: -15, once: { uretim: 60 }, sonra: { uretim: 45 } });
  });
  it('yem değişikliği ve tedavi sebep değil, tarihli olay olarak verilir; ilk rasyon değişiklik sayılmaz', () => {
    const v = { ...kur([inek('1', { tedaviler: [{ id: 't', ilac: 'X', baslangic: g(4) }] }), ...uc.slice(1)], (_, n) => (n > 7 ? 20 : 15)), rasyonGecmis: [{ hedef: 'grup' as const, anahtar: 'Sağmal İnek', bas: isoD(g(90)), bit: isoD(g(7)), kalemler: { y: 8 } }, { hedef: 'grup' as const, anahtar: 'Sağmal İnek', bas: isoD(g(6)), kalemler: { y: 6 } }, { hedef: 'grup' as const, anahtar: 'Düve', bas: isoD(g(5)), kalemler: { y: 1 } }] };
    const S = sutNeden(v, 7, T); expect(S.olaylar.map((o) => o.ad)).toEqual(['Sağmal rasyonu değişti: Süt yemi 8 → 6 kg', expect.stringMatching(/tedavi kaydı$/)]);
    expect(JSON.stringify(S) + nedenYazi(S)).not.toMatch(/yüzünden|nedeniyle|sebebiyle|hastal|mastit|"X"/);
  });
  it('laktasyon ilerledikçe beklenen azalma ayrıca tahmin olarak verilir', () => { const S = sutNeden(kur(uc, () => 20), 7, T); expect(S.beklenen).toBeLessThan(0); expect(S.beklenen).toBeGreaterThan(-3); });
  it('satış aynı kalıp sağılan süt düştüyse "0 L arttı" denmez', () => { const S = sutNeden(kur(uc, (_, n) => (n > 7 ? 30 : 25), (n, t) => gunu(t, { total: t + (n > 7 ? 15 : 0) })), 7, T); const y = nedenYazi({ ...S, satilanFark: 0, uretimFark: -15 }); expect(y).toMatch(/^Sağılan süt günde ortalama 15 L azaldı/); expect(y).not.toMatch(/ 0 L/); });
  it('üretimin önem eşiği satış büyüklüğüne bağlı değildir', () => { const S = sutNeden(kur(uc, (_, n) => (n > 7 ? 30 : 25), (_n, t) => gunu(t, { total: t })), 7, T); for (const satilan of [100, 900]) { const once = { ...S.once, uretim: 1000, satilan }, sonra = { ...S.sonra, uretim: 990, satilan }; expect(nedenYazi({ ...S, once, sonra, uretimFark: -10, satilanFark: 0 }, true)).toMatch(/Belirgin değişim yok/); expect(nedenYazi({ ...S, once, sonra: { ...sonra, uretim: 960 }, uretimFark: -40, satilanFark: 0 }, true)).toMatch(/40 L azaldı/); } });
  it('küçük oynama düşüş diye duyurulmaz', () => expect(nedenYazi(sutNeden(kur(uc, (_, n) => (n > 7 ? 100 : 99.5)), 7, T))).toMatch(/^Belirgin değişim yok/));
  it('2000 rastgele kayıtta kalemlerin toplamı farka tam eşittir', () => {
    let t = 7; const r = () => { t = (t * 16807) % 2147483647; return t / 2147483647; };
    for (let i = 0; i < 2000; i++) {
      const H = Array.from({ length: 2 + Math.floor(r() * 6) }, (_, j) => inek(String(j + 1), r() < 0.2 ? { lakt: 'Kuru', olaylar: [{ olay: 'dogum', tarih: g(300) }, { olay: 'kuruya_cikarma', tarih: g(Math.ceil(r() * 14)) }] } : {}));
      const S = sutNeden(kur(H, () => (r() < 0.1 ? null : Math.round(r() * 300) / 10), (_, top) => (r() < 0.05 ? null : { ...gunu(Math.round((top + r() * 5 + 1) * 10) / 10, { calf: Math.round(r() * 50) / 10, ilacli: Math.round(r() * 30) / 10 }), dokulen: Math.round(r() * 10) / 10 })), 7, T);
      if (S.durum === 'tamam') tutar(S);
    }
  });
  it('örnek veride çalışır', () => { const v = demoVeri('Örnek'), S = sutNeden({ ...v, sagimSayisi: 2 }, 7); expect(S.durum).toBe('tamam'); tutar(S); expect(JSON.stringify(S)).not.toMatch(/NaN|null/); });
});
