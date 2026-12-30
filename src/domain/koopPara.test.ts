import { describe, expect, it } from 'vitest';
import {
  bakiyeSoz, cariEkstre, cariIsaret, cariOzetleri, depoDurum, depoOzetHesapla, depoSeyri, depoStok, kacGunYeter, miktarYaz, odemeListesi, satisAylari, satisTutar,
  tankEski, tankSeviye, tankYuzde, type CariSatir, type DepoHareket, type DepoKalem, type FinansVeri,
} from './koopPara';
import type { KoopUye, KoopYem } from './kooperatif';

const nf = (n: number, d = 0) => n.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d });
let sira = 0;
const h = (tarih: string, tur: DepoHareket['tur'], miktar: number, ek: Partial<DepoHareket> = {}): DepoHareket =>
  ({ id: 'h' + ++sira, yemId: 'y', tarih, tur, miktar, zaman: `${tarih}T09:${String(sira % 60).padStart(2, '0')}:00.000Z`, iptal: false, ...ek });
const uye = (id: string, no: string, aktif = true): KoopUye => ({ id, no, ad: 'Üye ' + no, aktif, bagli: false, davetKodu: 'X' });

describe('depo stoğu', () => {
  it('son sayımda sayılan + sayımdan sonraki hareketler; sayımdan önceki satış iptali stoğu değiştirmez', () => {
    const satis1 = h('2026-12-02', 'satis', -10);
    const H = [h('2026-12-01', 'alis', 100), satis1, h('2026-12-03', 'sayim', -5, { sayilan: 85 }), h('2026-12-04', 'satis', -5)];
    expect(depoStok(H, 'y')).toBe(80);
    expect(depoStok(H, 'y', { tarih: '2026-12-02', zaman: '2026-12-02T23:59:00.000Z' })).toBe(90);
    satis1.iptal = true; // sayım fiili stoğu zaten gösteriyor
    expect(depoStok(H, 'y')).toBe(80);
    H[3].iptal = true; // sayımdan sonraki satış iptali stoğa döner
    expect(depoStok(H, 'y')).toBe(85);
    H[2].iptal = true; // sayım iptal edilirse bütün hareketler toplanır
    expect(depoStok(H, 'y')).toBe(100);
    expect(depoStok(H, 'baska')).toBe(0);
  });
  it('aynı gün: sayımdan önce girilen satış sayıma dahildir, sonra girilen düşer', () => {
    const H: DepoHareket[] = [
      h('2026-12-01', 'alis', 50),
      { ...h('2026-12-05', 'satis', -4), zaman: '2026-12-05T08:00:00.000Z' },
      { ...h('2026-12-05', 'sayim', 0, { sayilan: 40 }), zaman: '2026-12-05T10:00:00.000Z' },
      { ...h('2026-12-05', 'satis', -3), zaman: '2026-12-05T11:00:00.000Z' },
    ];
    expect(depoStok(H, 'y')).toBe(37);
    expect(depoStok(H, 'y', { tarih: '2026-12-05', zaman: '2026-12-05T10:30:00.000Z' })).toBe(40);
  });
  it('seyir: her hareketten sonra kalan; iptal edilen satır kalanı değiştirmez', () => {
    const H = [h('2026-12-03', 'satis', -10), h('2026-12-01', 'alis', 100), h('2026-12-04', 'fire', -2, { iptal: true }), h('2026-12-05', 'sayim', 0, { sayilan: 88 }), h('2026-12-06', 'duzeltme', 1.5)];
    expect(depoSeyri(H).map((x) => [x.h.tur, x.kalan])).toEqual([['alis', 100], ['satis', 90], ['fire', 90], ['sayim', 88], ['duzeltme', 89.5]]);
  });
  it('özet, durum ve kaç gün yeter', () => {
    const yem = (id: string): KoopYem => ({ id, ad: id, birim: 'torba', fiyat: 700, guncelleme: '', aktif: true, sira: 0 });
    const H: DepoHareket[] = [
      { ...h('2026-12-01', 'alis', 100), yemId: 'a' }, { ...h('2026-12-02', 'satis', -30), yemId: 'a' }, { ...h('2026-10-01', 'satis', -5), yemId: 'a' },
      { ...h('2026-12-01', 'alis', 10), yemId: 'b' }, { ...h('2026-12-02', 'satis', -10), yemId: 'b' },
      { ...h('2026-12-02', 'satis', -3), yemId: 'c' },
      { ...h('2026-11-20', 'alis', 20), yemId: 'd' }, { ...h('2026-11-25', 'sayim', -2, { sayilan: 18 }), yemId: 'd' },
    ];
    const O = depoOzetHesapla(['a', 'b', 'c', 'd', 'e'].map(yem), H, { a: 50, d: 20 }, '2026-12-11');
    const k = (id: string) => O.find((x) => x.yemId === id)!;
    expect(k('a')).toMatchObject({ stok: 65, kritik: 50, son30Satis: 30, sonAlis: '2026-12-01', hareket: 3 });
    expect(k('d')).toMatchObject({ stok: 18, sayimTarih: '2026-11-25', sayimMiktar: 18 });
    expect(O.map(depoDurum)).toEqual(['yeterli', 'bitti', 'eksi', 'kritik', 'yok']);
    expect(kacGunYeter(k('a'))).toBe(65);
    // Sürüm 4.48: yöneticinin eşiği geçerli; eşik yoksa da 14 günden az yetiyorsa Azaldı
    expect(depoDurum({ ...k('a'), kritik: 80 })).toBe('kritik');
    expect(depoDurum({ ...k('a'), kritik: undefined })).toBe('yeterli');
    expect(depoDurum({ ...k('a'), kritik: undefined, son30Satis: 150 })).toBe('kritik');
    expect(kacGunYeter(k('b'))).toBeNull();
    expect(kacGunYeter({ ...k('d'), son30Satis: 0 } as DepoKalem)).toBeNull();
    expect(miktarYaz(12, 'torba', nf)).toBe('12 torba');
    expect(miktarYaz(1250.5, 'kg', nf)).toBe('1.250,50 kg');
  });
});

describe('yem satışı ve cari işaretleri', () => {
  it('satış tutarı kuruşa yuvarlanır', () => {
    expect(satisTutar(3, 785.5)).toBe(2356.5);
    expect(satisTutar(2.5, 9.8)).toBe(24.5);
    expect(satisTutar(0.1 * 3, 10)).toBe(3);
    expect(satisTutar(7, 33.333)).toBe(233.31);
  });
  it('ödeme, avans ve kesinti eksi; tahsilat artı; devreden ve düzeltme yazıldığı gibi', () => {
    expect([cariIsaret('odeme', 100), cariIsaret('avans', -100), cariIsaret('kesinti', 250), cariIsaret('tahsilat', -50)]).toEqual([-100, -100, -250, 50]);
    expect([cariIsaret('acilis', -1250), cariIsaret('duzeltme', 40)]).toEqual([-1250, 40]);
    expect([bakiyeSoz(10), bakiyeSoz(-0.5), bakiyeSoz(0.001)]).toEqual(['Alacaklı', 'Borçlu', 'Kapalı']);
  });
});

describe('üye bakiyesi ve ödeme listesi', () => {
  const T = new Date(2026, 11, 11);
  const uyeler = [uye('a', '2'), uye('b', '10'), uye('c', '3', false), uye('d', '4', false)];
  const fiyat = { '2026-10': 18.5, '2026-11': 19 };
  const f: FinansVeri = {
    baslangic: '2026-10-01', baslangicAyarli: true,
    sut: [
      { uyeId: 'a', ay: '2026-10', kg: 1000 }, { uyeId: 'a', ay: '2026-11', kg: 1200 }, { uyeId: 'a', ay: '2026-12', kg: 400 },
      { uyeId: 'b', ay: '2026-11', kg: 100 }, { uyeId: 'c', ay: '2026-09', kg: 50 },
    ],
    cari: [
      { uyeId: 'a', tur: 'odeme', toplam: -18500, adet: 1, son: '2026-11-05' }, { uyeId: 'a', tur: 'yem', toplam: -3925, adet: 2, son: '2026-12-02' },
      { uyeId: 'a', tur: 'kesinti', toplam: -250, adet: 1, son: '2026-11-01' },
      { uyeId: 'b', tur: 'yem', toplam: -5000, adet: 1, son: '2026-11-20' }, { uyeId: 'b', tur: 'acilis', toplam: 1000, adet: 1, son: '2026-10-01' },
      { uyeId: 'c', tur: 'avans', toplam: -300, adet: 1, son: '2026-10-10' },
    ],
  };
  it('bakiye = fiyatlı ayların süt bedeli + cari; aktif olmayan üye yalnız kaydı varsa listede; sıra üye no', () => {
    const O = cariOzetleri(uyeler, f, fiyat, T);
    expect(O.map((x) => x.uye.id)).toEqual(['a', 'c', 'b']);
    const a = O[0];
    expect(a.sut).toBe(18500 + 22800); // bu ayın sütü fiyatsız: bakiyeye girmez
    expect(a.sutKg).toBe(2600);
    expect(a.fiyatsizAylar).toEqual([]); // bu ay "fiyatsız geçmiş ay" sayılmaz
    expect(a.bakiye).toBe(41300 - 18500 - 3925 - 250);
    expect(a.sonHareket).toBe('2026-12-02');
    expect(O[1].fiyatsizAylar).toEqual(['2026-09']);
    expect(O[1].bakiye).toBe(-300);
    expect(O[2].bakiye).toBe(1900 - 5000 + 1000);
  });
  it('ödeme listesi: ay sonuna kadarki süt − cari; sonraki ayın sütü ödenmez; borçlu üye ödeme almaz', () => {
    const O = cariOzetleri(uyeler, f, fiyat, T);
    const L = odemeListesi(O, f, fiyat, '2026-10');
    const a10 = L.satirlar.find((s) => s.uye.id === 'a')!;
    expect(a10).toMatchObject({ ayKg: 1000, aySut: 18500, odenecek: 0, borc: 4175 }); // kasımın sütü (22.800) düşülür
    const L11 = odemeListesi(O, f, fiyat, '2026-11');
    expect(L11.satirlar.map((s) => [s.uye.id, s.odenecek, s.borc])).toEqual([['a', 18625, 0], ['c', 0, 300], ['b', 0, 2100]]);
    expect(L11.satirlar[0].devreden).toBe(18625 - 22800);
    expect(L11).toMatchObject({ odenecek: 18625, borc: 2400, kg: 1300, sut: 24700, fiyatYok: false, oncekiFiyatsiz: ['2026-09'] });
    const L12 = odemeListesi(O, f, fiyat, '2026-12');
    expect(L12.fiyatYok).toBe(true);
    expect(L12.satirlar.find((s) => s.uye.id === 'a')).toMatchObject({ ayKg: 400, aySut: null, odenecek: 18625 });
  });
  it('ödeme cariye yazılınca liste sıfırlanır', () => {
    const f2: FinansVeri = { ...f, cari: [...f.cari, { uyeId: 'a', tur: 'odeme', toplam: -18625, adet: 1, son: '2026-12-05' }] };
    const L = odemeListesi(cariOzetleri(uyeler, f2, fiyat, T), f2, fiyat, '2026-11');
    expect(L.satirlar.find((s) => s.uye.id === 'a')).toMatchObject({ odenecek: 0, borc: 0 });
    expect(L.odenecek).toBe(0);
  });
  it('kaydı ve sütü olmayan üye ödeme listesinde görünmez', () => {
    const L = odemeListesi(cariOzetleri([uye('x', '1')], { ...f, sut: [], cari: [] }, fiyat, T), { ...f, sut: [], cari: [] }, fiyat, '2026-11');
    expect(L.satirlar).toEqual([]);
  });
});

describe('hesap ekstresi', () => {
  const T = new Date(2026, 11, 11);
  const c = (id: string, tarih: string, tur: CariSatir['tur'], tutar: number, saat: number, iptal = false): CariSatir =>
    ({ id, uyeId: 'a', tarih, tur, tutar, zaman: `${tarih}T${String(saat).padStart(2, '0')}:00:00.000Z`, iptal });
  it('devreden önce, süt ay sonunda, bu ay bugünle; iptal bakiyeyi değiştirmez; fiyatsız süt bakiyeye girmez', () => {
    const f: FinansVeri = { baslangic: '2026-10-15', baslangicAyarli: true, cari: [], sut: [{ uyeId: 'a', ay: '2026-10', kg: 500 }, { uyeId: 'a', ay: '2026-11', kg: 1000 }, { uyeId: 'a', ay: '2026-12', kg: 300 }, { uyeId: 'b', ay: '2026-11', kg: 9 }] };
    const S = [c('k1', '2026-11-05', 'odeme', -9000, 15), c('k2', '2026-10-15', 'yem', -785, 8), c('k3', '2026-10-15', 'acilis', -1250, 12), c('k4', '2026-11-30', 'kesinti', -250, 9, true)];
    const E = cariEkstre('a', f, S, { '2026-10': 18.5, '2026-11': 19 }, T, nf);
    expect(E.map((x) => x.anahtar)).toEqual(['k3', 'k2', 'sut-2026-10', 'k1', 'k4', 'sut-2026-11', 'sut-2026-12']);
    expect(E.map((x) => x.bakiye)).toEqual([-1250, -2035, 7215, -1785, -1785, 17215, 17215]);
    expect(E[2]).toMatchObject({ tarih: '2026-10-31', tutar: 9250 });
    expect(E[2].aciklama).toContain("(15'inden itibaren)");
    expect(E[5].aciklama).toContain('1.000 L × ₺19,00');
    expect(E[6]).toMatchObject({ tarih: '2026-12-11', tutar: null });
    expect(E[6].aciklama).toContain('(şimdiye kadar)');
    expect(E[6].aciklama).toContain('fiyat girilmemiş');
    expect(E[4].iptal).toBe(true);
  });
});

describe('tank doluluğu', () => {
  it('yüzde 0–100 arasında, eksi litre 0 sayılır; kapasite yoksa 0', () => {
    expect(tankYuzde({ litre: 450, kapasite: 500 })).toBe(90);
    expect(tankYuzde({ litre: 700, kapasite: 500 })).toBe(140);
    expect(tankYuzde({ litre: -20, kapasite: 500 })).toBe(0);
    expect(tankYuzde({ litre: 100, kapasite: 0 })).toBe(0);
  });
  it('seviye eşikleri ve 36 saatlik eskime', () => {
    expect([95, 90, 89.9, 70, 69, 30, 29.9, 0].map(tankSeviye)).toEqual(['dolu', 'dolu', 'yuksek', 'yuksek', 'orta', 'orta', 'az', 'az']);
    const s = Date.parse('2026-12-11T12:00:00Z');
    expect(tankEski({ sonKayit: '2026-12-10T01:00:00Z' }, s)).toBe(false);
    expect(tankEski({ sonKayit: '2026-12-09T23:00:00Z' }, s)).toBe(true);
    expect(tankEski({}, s)).toBe(true);
  });
});

describe('Sürüm 4.33: ortak ayar değişince etki', () => {
  it('cari başlangıcı ileri alınınca önceki ayın süt bedeli bakiyeden çıkar', async () => {
    const { baslangicEtkisi, sutAylari } = await import('./koopPara');
    const U = [uye('a', '1'), uye('b', '2')];
    const sut = [{ uyeId: 'a', tarih: '2026-10-15', kg: 100 }, { uyeId: 'a', tarih: '2026-11-03', kg: 50 }, { uyeId: 'b', tarih: '2026-11-04', kg: 20 }];
    expect(sutAylari(sut, [{ uyeId: 'b', ay: '2026-10-01', kg: 10 }], '2026-11-01')).toEqual([{ uyeId: 'a', ay: '2026-11', kg: 50 }, { uyeId: 'b', ay: '2026-11', kg: 20 }]);
    const f: FinansVeri = { baslangic: '2026-10-01', baslangicAyarli: true, cari: [{ uyeId: 'b', tur: 'odeme', toplam: -100, adet: 1, son: '2026-11-30' }], sut: [] };
    const e = baslangicEtkisi(U, f, { '2026-10': 20, '2026-11': 20 }, new Date(2026, 11, 15), sut, [], '2026-11-01');
    expect(e.uyeSay).toBe(1);
    expect(e.eskiToplam).toBe(3000 + 400 - 100);
    expect(e.yeniToplam).toBe(1000 + 400 - 100);
    expect(e.fark).toBe(-2000);
    expect(e.enBuyuk[0]).toMatchObject({ eski: 3000, yeni: 1000, fark: -2000 });
    // geriye alınınca fiyatı olmayan ay uyarısı
    const g = baslangicEtkisi(U, { ...f, baslangic: '2026-11-01' }, { '2026-11': 20 }, new Date(2026, 11, 15), sut, [], '2026-10-01');
    expect(g.fark).toBe(0);
    expect(g.fiyatsizAylar).toEqual(['2026-10']);
  });
  it('aylık fiyat değişince üye başı fark', async () => {
    const { fiyatEtkisi } = await import('./kooperatif');
    const U = [uye('a', '1'), uye('b', '2'), uye('c', '3')];
    const sut = [{ uyeId: 'a', tarih: '2026-11-03', kg: 100 }, { uyeId: 'b', tarih: '2026-11-04', kg: 300 }];
    const e = fiyatEtkisi(U, sut, new Date(2026, 10, 1), 18, 20);
    expect(e).toMatchObject({ uyeSay: 2, kg: 400, eskiToplam: 7200, yeniToplam: 8000, fark: 800 });
    expect(e.enBuyuk.map((x) => x.uye.id)).toEqual(['b', 'a']);
    const s = fiyatEtkisi(U, sut, new Date(2026, 10, 1), 18, null);
    expect(s).toMatchObject({ yeniToplam: null, fark: -7200 });
  });
});

import { limitKontrol, limitNotu, uyeLimiti } from './koopPara';
describe('kredi limiti (Sürüm 4.56)', () => {
  const L = { genel: 20000, uyeler: { u2: 5000 } };
  it('üyeye özel limit genelin yerine geçer; limit yoksa null', () => {
    expect(uyeLimiti(L, 'u1')).toEqual({ limit: 20000, ozel: false });
    expect(uyeLimiti(L, 'u2')).toEqual({ limit: 5000, ozel: true });
    expect(uyeLimiti({ genel: null, uyeler: {} }, 'u1')).toEqual({ limit: null, ozel: false });
    expect(uyeLimiti({ genel: null, uyeler: { u2: 100 } }, 'u2').limit).toBe(100);
    expect(limitKontrol({ genel: null, uyeler: {} }, 'u1', -50000, 1000)).toBeNull();
  });
  it('satıştan sonraki borç limiti aşarsa asar; alacaklı üyede alacak önce düşer', () => {
    const d = limitKontrol(L, 'u1', -18000, 3000)!;
    expect(d).toMatchObject({ borc: 18000, sonraBorc: 21000, asim: 1000, asar: true, zatenAsik: false });
    expect(limitKontrol(L, 'u1', -18000, 2000)!.asar).toBe(false); // tam limitte: aşmıyor
    expect(limitKontrol(L, 'u1', 4000, 22000)!).toMatchObject({ borc: 0, sonraBorc: 18000, asar: false });
    expect(limitKontrol(L, 'u2', -6000, 0)!).toMatchObject({ zatenAsik: true, asar: true, asim: 1000 });
  });
  it('limit notu satış notunun başına eklenir, 200 karakteri geçmez', () => {
    const d = limitKontrol(L, 'u1', -18000, 3000.5)!;
    expect(limitNotu(d)).toBe('Kredi limiti aşıldı – yönetici onayıyla (limit ₺20.000, satıştan sonra borç ₺21.000,50)');
    expect(limitNotu(d, ' araçla ')).toMatch(/\)\. araçla$/);
    expect(limitNotu(d, 'x'.repeat(300)).length).toBe(200);
  });
});

describe('satış ayları (5.36)', () => {
  it('gelecek aya planlanan gönderi listeye ay eklemez; bu ay satış olmasa da vardır', () => {
    expect(satisAylari([{ durum: 'bekliyor', tarih: '2027-01-01' }, { durum: 'teslim', tarih: '2026-12-30' }, { durum: 'iptal', tarih: '2026-10-05' }], '2026-12')).toEqual(['2026-12', '2026-10']);
    expect(satisAylari([], '2026-12')).toEqual(['2026-12']);
  });
});
