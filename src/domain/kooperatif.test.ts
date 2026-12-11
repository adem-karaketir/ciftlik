import { describe, expect, it } from 'vitest';
import { davetKodu, demoKoopVeri, koopOzet, uyeListesiAyristir, uyeToplam } from './kooperatif';

const T = new Date(2026, 11, 11);
describe('kooperatif', () => {
  it('davet kodu XXX-XXX biçiminde ve karışan harf (O, 0, I, 1) içermez', () => {
    for (let i = 0; i < 50; i++) { const k = davetKodu(); expect(k).toMatch(/^[A-Z0-9]{3}-[A-Z0-9]{3}$/); expect(k).not.toMatch(/[O0I1L]/); }
  });
  it('özet: bu ay, dün, bugün girilen ve en çok veren', () => {
    const uyeler = [{ id: 'a', no: '1', ad: 'A', aktif: true, bagli: true, davetKodu: 'X' }, { id: 'b', no: '2', ad: 'B', aktif: true, bagli: false, davetKodu: 'Y' }];
    const sut = [{ uyeId: 'a', tarih: '2026-12-10', kg: 100 }, { uyeId: 'b', tarih: '2026-12-10', kg: 50 }, { uyeId: 'a', tarih: '2026-12-11', kg: 90 },
      { uyeId: 'a', tarih: '2026-11-05', kg: 70 }, { uyeId: 'b', tarih: '2026-12-09', kg: 60 }];
    const o = koopOzet(uyeler, sut, T);
    expect(o.buAy).toBe(300); expect(o.gecenAyAyniGun).toBe(70); expect(o.dun).toBe(150); expect(o.onceki).toBe(60);
    expect(o.bugunGiren).toBe(1); expect(o.uye).toBe(2); expect(o.bagli).toBe(1);
    expect(o.enCok.map((x) => x.uye.id)).toEqual(['a', 'b']); expect(o.son30).toHaveLength(30);
    expect(uyeToplam(sut, '2026-12-01', '2026-12-31').get('b')).toBe(110);
  });
  it('örnek veri tutarlı', () => {
    const d = demoKoopVeri(T);
    expect(d.uyeler.length).toBeGreaterThan(10);
    expect(d.sut.every((s) => d.uyeler.some((u) => u.id === s.uyeId) && s.kg > 0)).toBe(true);
  });
  it('Excel\'den yapıştırılan başlıklı liste (sekme) okunur, sütun sırası başlıktan bulunur', () => {
    const r = uyeListesiAyristir('Ad Soyad\tÜye No\tKöy\tTelefon\nAhmet Yılmaz\t101\tYeşilova\t0532 111 22 33\nMehmet Kaya\t102\tKarapınar\t\n\t103\t\t');
    expect(r.satirlar).toEqual([{ no: '101', ad: 'Ahmet Yılmaz', koy: 'Yeşilova', telefon: '0532 111 22 33' }, { no: '102', ad: 'Mehmet Kaya', koy: 'Karapınar', telefon: undefined }]);
    expect(r.hatali).toEqual([4]);
  });
  it('başlıksız CSV (;) sırayla okunur: no, ad, telefon, köy', () => {
    const r = uyeListesiAyristir('201;Ayşe Demir;0533 000 00 00;Akçaşehir\r\n202;"Ali Öztürk";;');
    expect(r.satirlar).toEqual([{ no: '201', ad: 'Ayşe Demir', telefon: '0533 000 00 00', koy: 'Akçaşehir' }, { no: '202', ad: 'Ali Öztürk', telefon: undefined, koy: undefined }]);
    expect(r.hatali).toEqual([]);
  });
});

describe('aylık hesap', () => {
  const U = (id: string, no: string, aktif = true) => ({ id, no, ad: 'Üye ' + no, aktif, bagli: false, davetKodu: 'AAA-AAA' });
  const uyeler = [U('a', '10'), U('b', '2'), U('c', '3', false), U('d', '4', false)];
  const sut = [
    { uyeId: 'a', tarih: '2026-11-01', kg: 100.4 }, { uyeId: 'a', tarih: '2026-11-02', kg: 99.7 },
    { uyeId: 'c', tarih: '2026-11-02', kg: 50 }, { uyeId: 'b', tarih: '2026-10-31', kg: 70 }, { uyeId: 'b', tarih: '2026-12-01', kg: 70 },
  ];
  it('ay içindeki sütü üye başı toplar; ayrılmış ama sütü olan üye listede, sütsüz ayrılmış üye yok', async () => {
    const { aylikHesap } = await import('./kooperatif');
    const h = aylikHesap(uyeler, sut, new Date(2026, 10, 15), 18.5);
    expect(h.satirlar.map((x) => x.uye.no)).toEqual(['2', '3', '10']);
    const a = h.satirlar.find((x) => x.uye.id === 'a')!;
    expect(a).toMatchObject({ gun: 2, kg: 200.1, ort: 100.1, tutar: 3701.85 });
    expect(h.satirlar.find((x) => x.uye.id === 'b')).toMatchObject({ kg: 0, tutar: 0 });
    expect(h).toMatchObject({ kg: 250.1, gun: 2, uyeSay: 2, tutar: 4626.85 });
  });
  it('fiyat yoksa tutar boş', async () => {
    const { aylikHesap } = await import('./kooperatif');
    const h = aylikHesap(uyeler, sut, new Date(2026, 10, 1));
    expect(h.tutar).toBeNull();
    expect(h.satirlar[0].tutar).toBeNull();
  });
});

describe('çiftçi: karneye aktarma ve davet kodu', () => {
  it('karnede olan günler atlanır, aynı gün birden çok kayıt toplanır, sıralı döner', async () => {
    const { karneyeEksikler } = await import('./kooperatif');
    const r = karneyeEksikler([{ tarih: '2026-12-03', kg: 10 }, { tarih: '2026-12-01', kg: 5, fiyat: 19 }, { tarih: '2026-12-02', kg: 7 }, { tarih: '2026-12-03', kg: 2.5 }, { tarih: '2026-12-04', kg: 0 }], ['2026-12-02']);
    expect(r).toEqual([{ tarih: '2026-12-01', kg: 5, fiyat: 19 }, { tarih: '2026-12-03', kg: 12.5 }]);
  });
  it('davet kodu düzeltilir', async () => {
    const { davetKoduDuzelt } = await import('./kooperatif');
    expect(davetKoduDuzelt(' k7m 4px ')).toBe('K7M-4PX');
    expect(davetKoduDuzelt('K7M-4P')).toBeNull();
  });
});
