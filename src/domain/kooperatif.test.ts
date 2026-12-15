import { describe, expect, it } from 'vitest';
import { davetKodu, koopDavetMetni, demoKoopVeri, koopOzet, uyeListesiAyristir, uyeToplam } from './kooperatif';
import { aydaDuzeltme, demoGecmis, duzeltilenler, gecmisAnahtar, gerekceGerekenler, gorulmemisDuzeltmeler, type KoopGecmis, type KoopItiraz } from './kooperatif';
import { gecmisOlaylari } from '../components/KoopGecmis';
import { calisanAdi, DEMO_CALISANLAR, DEMO_KOOP, demoIlkAtama, kisiAdi } from './kooperatif';
import { geciciSifre, KADI, kadiOner, sifreUygun } from '../lib/hesapAdi';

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
  it('başlıksız listede telefon sütunu yoksa üçüncü sütun köydür (simülasyonda bulundu)', () => {
    const r = uyeListesiAyristir('101\tAhmet Yılmaz\tYeşilova\n102\tMehmet Kaya\tKarapınar\t0532 111 22 33\n103\tAli Can\t05321112233');
    expect(r.satirlar).toEqual([{ no: '101', ad: 'Ahmet Yılmaz', telefon: undefined, koy: 'Yeşilova' },
      { no: '102', ad: 'Mehmet Kaya', telefon: '0532 111 22 33', koy: 'Karapınar' }, { no: '103', ad: 'Ali Can', telefon: '0532 111 22 33', koy: undefined }]);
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

describe('kayıt geçmişi ve itiraz (3.79)', () => {
  const G = (uyeId: string, tarih: string, islem: KoopGecmis['islem'], zaman: string, eskiKg?: number, yeniKg?: number, gerekce?: string): KoopGecmis => ({ uyeId, tarih, islem, zaman, eskiKg, yeniKg, gerekce });
  const gecmis = [
    G('u1', '2026-12-01', 'ekle', '2026-12-01T08:00', undefined, 120),
    G('u1', '2026-12-01', 'duzelt', '2026-12-02T09:00', 120, 100, 'Tartı hatası'),
    G('u1', '2026-12-02', 'ekle', '2026-12-02T08:00', undefined, 110),
    G('u2', '2026-11-30', 'sil', '2026-12-01T10:00', 50, undefined, 'Yanlış üyeye yazılmış'),
    G('u2', '2026-12-03', 'duzelt', '2026-12-03T10:00', 40, 45, 'Yazım hatası'),
    G('u2', '2026-12-03', 'duzelt', '2026-12-03T11:00', 45, 44, 'Yazım hatası'),
  ];
  it('yalnız düzeltilen/silinen günler işaretlenir, geçmiş sıralıdır', () => {
    const m = duzeltilenler(gecmis);
    expect([...m.keys()].sort()).toEqual(['u1|2026-12-01', 'u2|2026-11-30', 'u2|2026-12-03']);
    expect(m.get('u1|2026-12-01')!.map((g) => g.islem)).toEqual(['ekle', 'duzelt']);
  });
  it('ayda düzeltilen gün sayısı (aynı gün iki düzeltme bir sayılır)', () => {
    const m = aydaDuzeltme(gecmis, '2026-12');
    expect(m.get('u1')).toBe(1); expect(m.get('u2')).toBe(1);
    expect(aydaDuzeltme(gecmis, '2026-11').get('u2')).toBe(1);
  });
  it('gerekçe yalnız bağlı üyenin kayıtlı kilosu değişince veya silinince istenir', () => {
    const uyeler = [{ id: 'a', no: '1', ad: 'A', aktif: true, bagli: true, davetKodu: 'x' }, { id: 'b', no: '2', ad: 'B', aktif: true, bagli: false, davetKodu: 'y' }, { id: 'c', no: '3', ad: 'C', aktif: true, bagli: true, davetKodu: 'z' }];
    const kayitli = new Map([['a', 100], ['b', 50], ['c', 30]]);
    expect(gerekceGerekenler(new Map([['a', 90], ['b', 40]]), kayitli, uyeler).map((x) => [x.uye.id, x.eski, x.yeni])).toEqual([['a', 100, 90]]);
    expect(gerekceGerekenler(new Map([['c', 0]]), kayitli, uyeler).map((x) => x.yeni)).toEqual([0]);
    expect(gerekceGerekenler(new Map([['a', 100]]), kayitli, uyeler)).toEqual([]);
    expect(gerekceGerekenler(new Map([['a', 5]]), new Map(), uyeler)).toEqual([]); // ilk kayıt
  });
  it('görülmemiş düzeltmeler', () => {
    const y = gorulmemisDuzeltmeler(gecmis, new Set([gecmisAnahtar(gecmis[1])]));
    expect(y.map((g) => g.zaman)).toEqual(['2026-12-01T10:00', '2026-12-03T10:00', '2026-12-03T11:00']);
  });
  it('deneme verisinde u1 için bir düzeltme vardır', () => {
    const T = new Date(2026, 11, 12);
    const d = demoKoopVeri(T);
    const r = demoGecmis(d.sut, T);
    expect(r.gecmis.map((g) => g.islem)).toEqual(['ekle', 'duzelt']);
    const cur = d.sut.find((s) => s.uyeId === 'u1' && s.tarih === '2026-12-09')!;
    expect(r.gecmis[1].yeniKg).toBe(cur.kg);
  });
  it('geçmiş olayları: eski kayıt için "İlk kayıt" türetilir, itiraz ve cevap eklenir, çiftçiye e-posta gösterilmez', () => {
    const g = [{ ...G('u2', '2026-12-03', 'duzelt', '2026-12-03T10:00', 40, 45, 'Yazım hatası'), yapan: 'mudur@k.test' }];
    const i: KoopItiraz[] = [{ id: '1', uyeId: 'u2', tarih: '2026-12-03', sebep: 'miktar', durum: 'dogru', cevap: 'Fiş doğru', olusturma: '2026-12-03T12:00', sonuc: '2026-12-03T13:00' }];
    const o = gecmisOlaylari(g, i, false);
    expect(o.map((x) => x.baslik)).toEqual(['İlk kayıt', 'Düzeltildi', 'İtiraz: Miktar yanlış', 'Kooperatif cevabı: Kayıt doğru']);
    expect(o.every((x) => !x.kim.includes('@'))).toBe(true);
    expect(gecmisOlaylari(g, [], true)[1].kim).toBe('mudur@k.test');
  });
});

describe('kooperatif yöneticisi davet mesajı (3.80)', () => {
  it('adres, e-posta ve adımları içerir', () => {
    const m = koopDavetMetni({ ad: 'Yeşilova Koop.', eposta: 'mudur@ornek.coop' }, 'https://app.ornek.test', 'Agrovia');
    expect(m).toContain('Yeşilova Koop. için Agrovia kooperatif paneliniz hazır');
    expect(m).toContain('https://app.ornek.test');
    expect(m).toContain('mudur@ornek.coop');
    expect(m).toMatch(/Hesap oluşturun/);
    expect(m).toMatch(/onay bağlantısına/);
  });
});

describe('kooperatif çalışanları ve üye ataması (3.91)', () => {
  it('kullanıcı adıyla açılan hesabın e-postası kişi adına çevrilir; gerçek e-posta olduğu gibi kalır', () => {
    expect(kisiAdi('serkan.aksoy@personel.agrovia.invalid')).toBe('serkan.aksoy');
    expect(kisiAdi('mudur@koop.test')).toBe('mudur@koop.test');
    expect(kisiAdi(undefined)).toBeUndefined();
  });
  it('çalışan adı: önce ad, sonra kullanıcı adı, sonra e-posta', () => {
    expect(calisanAdi({ ad: 'Serkan Aksoy', kullaniciAdi: 'serkan.aksoy' })).toBe('Serkan Aksoy');
    expect(calisanAdi({ kullaniciAdi: 'serkan.aksoy' })).toBe('serkan.aksoy');
    expect(calisanAdi({ eposta: 'mudur@koop.test' })).toBe('mudur@koop.test');
    expect(calisanAdi({})).toBe('Çalışan');
  });
  it('örnek kooperatifte Yeşilova ve Karapınar iki toplayıcıda, Akçaşehir atanmamış', () => {
    const { uyeler } = demoKoopVeri();
    const a = demoIlkAtama(uyeler);
    const say = (c: string) => Object.values(a).filter((x) => x === c).length;
    expect(say('c1')).toBe(uyeler.filter((u) => u.koy === 'Yeşilova').length);
    expect(say('c2')).toBe(uyeler.filter((u) => u.koy === 'Karapınar').length);
    expect(uyeler.filter((u) => u.koy === 'Akçaşehir').every((u) => !a[u.id])).toBe(true);
    expect(DEMO_CALISANLAR.filter((c) => c.ana)).toHaveLength(1);
    expect(DEMO_KOOP.calisanId).toBe(DEMO_CALISANLAR.find((c) => c.ben)?.id);
  });
  it('kullanıcı adı önerisi ve kuralları; geçici şifre kurala uyar', () => {
    expect(kadiOner('Rıza Tekin')).toBe('riza.tekin');
    expect(kadiOner('  Gül  Şen Öztürk ')).toBe('gul.sen.ozturk');
    expect(KADI.test('riza.tekin')).toBe(true);
    expect(KADI.test('.riza')).toBe(false);
    expect(KADI.test('ab')).toBe(false);
    expect(KADI.test('Riza')).toBe(false);
    for (let i = 0; i < 20; i++) expect(sifreUygun(geciciSifre())).toBe(true);
    expect(sifreUygun('kisa1')).toBe(false);
    expect(sifreUygun('sadeceharf')).toBe(false);
  });
});

describe('Sürüm 4.11: açılıştan devreden ayın sütü', () => {
  const U = (id: string, no: string) => ({ id, no, ad: 'Üye ' + no, aktif: true, bagli: false, davetKodu: 'X' });
  const uyeler = [U('a', '1'), U('b', '2')];
  const sut = [{ uyeId: 'a', tarih: '2026-12-14', kg: 20 }, { uyeId: 'a', tarih: '2026-12-15', kg: 30 }, { uyeId: 'b', tarih: '2026-12-15', kg: 10 }];
  const devir = [{ uyeId: 'a', ay: '2026-12-01', kg: 260 }, { uyeId: 'b', ay: '2026-12-01', kg: 500 }, { uyeId: 'b', ay: '2026-11-01', kg: 999 }];
  it('aylık hesap: devir toplama ve tutara eklenir, gün ve ortalama yalnız günlük kayıttan', async () => {
    const { aylikHesap } = await import('./kooperatif');
    const h = aylikHesap(uyeler, sut, new Date(2026, 11, 1), 20, devir);
    const a = h.satirlar.find((x) => x.uye.id === 'a')!, b = h.satirlar.find((x) => x.uye.id === 'b')!;
    expect(a).toMatchObject({ kg: 310, gun: 2, ort: 25, devirKg: 260, tutar: 6200 });
    expect(b).toMatchObject({ kg: 510, gun: 1, ort: 10, devirKg: 500 });
    expect(h.kg).toBe(820); expect(h.devirKg).toBe(760); expect(h.gun).toBe(2);
    // önceki ayda yalnız o ayın devri
    expect(aylikHesap(uyeler, [], new Date(2026, 10, 1), null, devir).kg).toBe(999);
  });
  it('özet: bu ayın toplamına ve en çok getirenlere katılır, grafik (son 30 gün) değişmez', () => {
    const T = new Date(2026, 11, 15);
    const o = koopOzet(uyeler, sut, T, devir), o0 = koopOzet(uyeler, sut, T);
    expect(o.buAy).toBe(820); expect(o0.buAy).toBe(60);
    expect(o.enCok.map((x) => [x.uye.id, x.kg])).toEqual([['b', 510], ['a', 310]]);
    expect(o.son30).toEqual(o0.son30); expect(o.dun).toBe(o0.dun);
  });
});

describe('Sürüm 4.33: davet kodu süresi', () => {
  it('kalan gün ve dolma', async () => {
    const { davetDurumu } = await import('./kooperatif');
    const s = new Date('2026-12-15T10:00:00Z');
    expect(davetDurumu(undefined, s)).toEqual({ doldu: false });
    expect(davetDurumu('2027-01-14T10:00:00Z', s)).toEqual({ doldu: false, kalanGun: 30 });
    expect(davetDurumu('2026-12-15T11:00:00Z', s)).toEqual({ doldu: false, kalanGun: 1 });
    expect(davetDurumu('2026-12-14T10:00:00Z', s)).toEqual({ doldu: true, kalanGun: 0 });
  });
});
