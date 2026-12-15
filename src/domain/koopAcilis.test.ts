import { describe, expect, it } from 'vitest';
import { xlsxKitap } from '../lib/xlsx';
import { tabloOku, type OkunanHucre, type OkunanSayfa } from '../lib/xlsxOku';
import { acilisDenetle, acilisSablonu, acilisVerisi, adAnahtar, sayiOku, sutAraligi, telefonDuzelt, type AcilisDurum } from './koopAcilis';
import type { KoopUye, KoopYem } from './kooperatif';
import type { FinansVeri } from './koopPara';

const uye = (id: string, no: string, ad: string, x: Partial<KoopUye> = {}): KoopUye => ({ id, no, ad, aktif: true, bagli: false, davetKodu: 'K' + id, ...x });
const yem = (id: string, ad: string): KoopYem => ({ id, ad, birim: 'torba', fiyat: 650, guncelleme: '2026-12-01', aktif: true, sira: 1 });
const BUGUN = new Date(2026, 11, 14);
const durum = (x: Partial<AcilisDurum> = {}): AcilisDurum => ({
  bugun: BUGUN,
  uyeler: [uye('a', '101', 'Ahmet Yılmaz', { telefon: '0532 111 22 33', koy: 'Yeşilova' }), uye('b', '102', 'Ayşe Işık')],
  yemler: [yem('y1', 'Süt yemi 21 protein'), yem('y2', 'Arpa ezmesi')],
  sut: [], devir: new Map(), acilis: new Map(),
  finans: { baslangic: '2026-12-01', baslangicAyarli: false, cari: [], sut: [] } as FinansVeri,
  ...x,
});
const BAS: OkunanHucre[] = ['Üye no', 'Ad soyad', 'Telefon', 'Köy', 'Borcu (TL)', 'Alacağı (TL)', 'Bu ayın sütü (kg)', 'Not (sistem yazar, dikkate alınmaz)'];
const dosya = (satirlar: OkunanHucre[][], yemSatir: OkunanHucre[][] = []): OkunanSayfa[] => [
  { ad: 'Nasıl doldurulur', satirlar: [['Nasıl doldurulur'], ['…']] },
  { ad: 'Üyeler', satirlar: [BAS, ...satirlar] },
  { ad: 'Depodaki yem', satirlar: [['Yem', 'Birim', 'Depodaki miktar'], ...yemSatir] },
];
const kodlar = (s: ReturnType<typeof acilisDenetle>, tur?: string) => s.bulgular.filter((b) => !tur || b.tur === tur).map((b) => b.kod);

describe('Kooperatif Excel açılışı – yardımcılar (Sürüm 4.11)', () => {
  it('tutar okuma: Türkçe ve İngilizce yazım, ₺, TL, parantez, boş, okunamayan', () => {
    expect(sayiOku(1250.5)).toBe(1250.5);
    expect(sayiOku('1.250,50')).toBe(1250.5);
    expect(sayiOku('1,250.50')).toBe(1250.5);
    expect(sayiOku('1250,5')).toBe(1250.5);
    expect(sayiOku('₺ 12.500')).toBe(12500);
    expect(sayiOku('12.500 TL')).toBe(12500);
    expect(sayiOku('1.234.567')).toBe(1234567);
    expect(sayiOku('12.5')).toBe(12.5);
    expect(sayiOku('(500)')).toBe(-500);
    expect(sayiOku('-300')).toBe(-300);
    expect(sayiOku('  ')).toBeNull();
    expect(sayiOku(null)).toBeNull();
    expect(sayiOku('beş yüz')).toBeNaN();
    expect(sayiOku('1.2.3,4,5')).toBeNaN();
  });
  it('isim anahtarı Türkçe harf, büyük/küçük harf ve boşluk farkını yok sayar; telefonun baştaki sıfırı geri gelir', () => {
    expect(adAnahtar('  AYŞE   IŞIK ')).toBe(adAnahtar('ayse isik'));
    expect(adAnahtar('Çağrı Öztürk')).toBe(adAnahtar('CAGRI OZTURK'));
    expect(adAnahtar('Ali')).not.toBe(adAnahtar('Veli'));
    expect(telefonDuzelt(5321112233)).toBe('05321112233');
    expect(telefonDuzelt(' 0532 111 22 33 ')).toBe('0532 111 22 33');
  });
  it('süt aralığı: ayın 14\'ünde "1–13 Aralık", 2\'sinde "1 Aralık", 1\'inde yok', () => {
    expect(sutAraligi(BUGUN)).toBe('1–13 Aralık');
    expect(sutAraligi(new Date(2026, 11, 2))).toBe('1 Aralık');
    expect(sutAraligi(new Date(2026, 11, 1))).toBeNull();
  });
});

describe('Kooperatif Excel açılışı – şablon', () => {
  it('sistemdeki üyeler hazır gelir; aynı isimde iki üye varsa şablonda not düşülür; indirip boş yüklemek hatasızdır', async () => {
    const d = durum({ uyeler: [...durum().uyeler, uye('c', '245', 'AHMET YILMAZ', { koy: 'Karaören' }), uye('p', '300', 'Ayrılan Üye', { aktif: false })] });
    const S = acilisSablonu(d);
    expect(S.map((s) => s.ad)).toEqual(['Nasıl doldurulur', 'Üyeler', 'Depodaki yem']);
    expect(S[1].satirlar.map((r) => r[0])).toEqual(['101', '102', '245']);
    expect(S[1].satirlar[0][7]).toMatch(/Bu isimde 2 üye var \(101 – Yeşilova, 245 – Karaören\)/);
    expect(S[1].satirlar[1][7]).toBe('');
    expect(S[2].satirlar).toEqual([['Süt yemi 21 protein', 'torba', null], ['Arpa ezmesi', 'torba', null]]);
    expect(S[0].satirlar.map((r) => r[0]).join('\n')).toMatch(/1–13 Aralık arasında teslim ettiği sütün TOPLAMI/);
    const sonuc = acilisDenetle(await tabloOku(xlsxKitap(S)), d);
    expect(sonuc.hataVar).toBe(false);
    expect(sonuc.ozet).toMatchObject({ uye: 3, yeni: 0, eslesen: 3, borclu: 0, alacakli: 0, sutUye: 0, yem: 0 });
    expect(kodlar(sonuc, 'uyari')).toEqual(['adas']);
  });
});

describe('Kooperatif Excel açılışı – denetim', () => {
  it('doğru dosya: yeni ve var olan üyeler, borç/alacak, ayın sütü, yem; özet ve veritabanı verisi', () => {
    const s = acilisDenetle(dosya([
      [101, 'ahmet  yılmaz', null, null, '1.250,50', null, 1300, 'Not yazısı dikkate alınmaz'],
      ['102', 'AYŞE IŞIK', 5321234567, 'Karaören', null, 400, null],
      [],
      ['103', 'Mehmet Kaya', '0533 000 00 00', 'Yeşilova', 0, null, '560,5'],
    ], [['süt yemi 21 PROTEIN', 'torba', 85], ['Arpa ezmesi', 'torba', null]]), durum());
    expect(s.hataVar).toBe(false);
    expect(s.satirlar.map((x) => [x.satir, x.no, x.bakiye, x.sutKg, !!x.uye])).toEqual([[2, '101', -1250.5, 1300, true], [3, '102', 400, 0, true], [5, '103', 0, 560.5, false]]);
    expect(s.ozet).toMatchObject({ uye: 3, yeni: 1, eslesen: 2, borclu: 1, borc: 1250.5, alacakli: 1, alacak: 400, sutUye: 2, sutKg: 1860.5, yem: 1 });
    expect(s.farklar.map((f) => [f.uye.no, f.alan, f.sistem, f.dosya])).toEqual([['102', 'Telefon', '', '0532 123 45 67'], ['102', 'Köy', '', 'Karaören']]);
    expect(s.sutBitis).toBe('2026-12-13');
    const v = acilisVerisi(s, true);
    expect(v.sut_bitis).toBe('2026-12-13');
    expect(v.uyeler[0]).toEqual({ no: '101', ad: 'ahmet yılmaz', telefon: null, koy: null, bakiye: -1250.5, sut_kg: 1300 });
    expect(v.yem).toEqual([{ yem_id: 'y1', miktar: 85 }]);
    expect(kodlar(s, 'hata')).toEqual([]);
  });

  it('satır hataları: boş no/ad, eksi tutar, hem borç hem alacak, okunamayan tutar ve süt, uzun alanlar', () => {
    const s = acilisDenetle(dosya([
      [null, 'Adı Var', null, null, 10],
      ['201', '', null, null, null],
      ['202', 'Eksi Borç', null, null, -50],
      ['203', 'İki Tutar', null, null, 100, 50],
      ['204', 'Yazıyla', null, null, 'beş yüz'],
      ['205', 'Süt Eksi', null, null, null, null, -3],
      ['206', 'Süt Yazı', null, null, null, null, 'çok'],
      ['123456789012345678901', 'Uzun No'],
      ['207', 'Uzun Köy', null, 'x'.repeat(61)],
      ['208', 'Uzun Tel', '0'.repeat(21)],
    ]), durum());
    expect(s.hataVar).toBe(true);
    expect(kodlar(s, 'hata')).toEqual(['no_bos', 'no_uzun', 'ad_bos', 'tel_gecersiz', 'koy_uzun', 'tutar', 'tutar_eksi', 'iki_tutar', 'sut_sayi', 'sut_eksi']);
    const h = s.bulgular.find((b) => b.kod === 'iki_tutar')!;
    expect(h.ayrinti[0]).toMatch(/^Satır 5 \(üye 203\): hem borç/);
    expect(s.satirlar).toHaveLength(0);
  });

  it('aynı üye no: aynı bilgilerle iki kez → bilgi (bir kez alınır); farklı bilgilerle → hata', () => {
    const a = acilisDenetle(dosya([['301', 'Ali Can', null, null, 10], ['301', 'ALİ CAN', null, null, 10]]), durum());
    expect(a.hataVar).toBe(false);
    expect(kodlar(a, 'bilgi')).toContain('ayni_satir');
    expect(a.satirlar).toHaveLength(1);
    const b = acilisDenetle(dosya([['301', 'Ali Can'], ['301', 'Veli Can']]), durum());
    expect(kodlar(b, 'hata')).toEqual(['no_tekrar']);
    expect(b.bulgular[0].ayrinti[0]).toMatch(/Üye no 301 dosyada 2 kez var .*satır 2: Ali Can; 3: Veli Can/);
  });

  it('üye no sistemde başka isimle kayıtlıysa hata; pasif üye uyarı ister', () => {
    const s = acilisDenetle(dosya([['101', 'Mehmet Kaya']]), durum());
    expect(kodlar(s, 'hata')).toEqual(['ad_farkli']);
    expect(s.bulgular[0].ayrinti[0]).toMatch(/sistemde "Ahmet Yılmaz" adıyla kayıtlı, dosyada "Mehmet Kaya"/);
    const p = acilisDenetle(dosya([['300', 'Ayrılan Üye', null, null, 50]]), durum({ uyeler: [uye('p', '300', 'Ayrılan Üye', { aktif: false })] }));
    expect(p.hataVar).toBe(false);
    expect(p.bulgular.find((b) => b.kod === 'pasif')).toMatchObject({ tur: 'uyari', onay: true });
  });

  it('adaşlar uyarı; aynı isim + aynı telefon güçlü uyarı; farklı kişilerde aynı telefon bilgi', () => {
    const s = acilisDenetle(dosya([
      ['245', 'Ahmet Yılmaz', null, 'Karaören'],
      ['400', 'Hasan Ak', '0535 555 55 55'], ['401', 'HASAN AK', '05355555555'],
      ['402', 'Fatma Ak', '0536 666 66 66'], ['403', 'Zeynep Ak', '0536 666 66 66'],
    ]), durum());
    expect(s.hataVar).toBe(false);
    const adas = s.bulgular.find((b) => b.kod === 'adas')!;
    expect(adas).toMatchObject({ tur: 'uyari', onay: true });
    expect(adas.ayrinti[0]).toBe('Ahmet Yılmaz: 101 (Yeşilova), 245 (Karaören)');
    expect(s.bulgular.find((b) => b.kod === 'ayni_kisi')!.ayrinti[0]).toMatch(/400 ve 401 numaralarında aynı isim ve aynı telefon/);
    expect(s.bulgular.find((b) => b.kod === 'ayni_tel')).toMatchObject({ tur: 'bilgi' });
  });

  it('bakiyesi veya ayın sütü zaten girilmiş üye tekrar yazılmaz; farklı tutar uyarı olarak gösterilir', () => {
    const s = acilisDenetle(dosya([['101', 'Ahmet Yılmaz', null, null, 500, null, 900], ['102', 'Ayşe Işık', null, null, null, 300]]),
      durum({ acilis: new Map([['a', -500], ['b', 250]]), devir: new Map([['a', 900]]) }));
    expect(s.hataVar).toBe(false);
    expect(kodlar(s)).toEqual(expect.arrayContaining(['bakiye_var', 'bakiye_farkli', 'devir_var']));
    expect(s.ozet).toMatchObject({ bakiyeAtla: 2, borclu: 0, alacakli: 0, sutAtla: 1, sutUye: 0, sutKg: 0 });
  });

  it('ayın sütü: uygulamada o günlerde günlük kayıt varsa hata; ayın 1\'inde yazılırsa hata; günlük ortalama çok yüksekse uyarı', () => {
    const c = acilisDenetle(dosya([['101', 'Ahmet Yılmaz', null, null, null, null, 500]]), durum({ sut: [{ uyeId: 'a', tarih: '2026-12-10', kg: 40 }] }));
    expect(kodlar(c, 'hata')).toEqual(['sut_cakisma']);
    expect(c.bulgular[0].ayrinti[0]).toMatch(/10 Aralık 2026 tarihinde uygulamada günlük süt kaydı var/);
    const bugunKayit = acilisDenetle(dosya([['101', 'Ahmet Yılmaz', null, null, null, null, 500]]), durum({ sut: [{ uyeId: 'a', tarih: '2026-12-14', kg: 40 }] }));
    expect(bugunKayit.hataVar).toBe(false);
    const bir = acilisDenetle(dosya([['101', 'Ahmet Yılmaz', null, null, null, null, 500]]), durum({ bugun: new Date(2026, 11, 1) }));
    expect(kodlar(bir, 'hata')).toEqual(['sut_ay_basi']);
    const cok = acilisDenetle(dosya([['101', 'Ahmet Yılmaz', null, null, null, null, 13001]]), durum());
    expect(cok.bulgular.find((b) => b.kod === 'cok_sut')).toMatchObject({ tur: 'uyari', onay: true });
  });

  it('büyük bakiye uyarı; geçmiş aylarda süt kaydı varsa uyarı; hesabı önceden başlamış kooperatife bakiye hata (yalnız üye yüklenebilir)', () => {
    const b = acilisDenetle(dosya([['101', 'Ahmet Yılmaz', null, null, '1.500.000']]), durum({ sut: [{ uyeId: 'a', tarih: '2026-11-20', kg: 30 }] }));
    expect(kodlar(b, 'uyari')).toEqual(['buyuk', 'eski_sut']);
    const f: FinansVeri = { baslangic: '2026-10-01', baslangicAyarli: true, cari: [{ uyeId: 'a', tur: 'tahsilat', toplam: 100, adet: 1, son: '2026-10-05' }], sut: [] };
    const h = acilisDenetle(dosya([['101', 'Ahmet Yılmaz', null, null, 100]]), durum({ finans: f }));
    expect(kodlar(h, 'hata')).toEqual(['hesap_baslamis']);
    const yalnizUye = acilisDenetle(dosya([['101', 'Ahmet Yılmaz'], ['500', 'Yeni Üye']]), durum({ finans: f }));
    expect(yalnizUye.hataVar).toBe(false);
    const ekYok = acilisDenetle(dosya([['101', 'Ahmet Yılmaz', null, null, 100]]), durum({ finans: null }));
    expect(kodlar(ekYok, 'hata')).toEqual(['ek_yok']);
  });

  it('yem sayfası: listede olmayan yem, eksi/okunamayan miktar, aynı yem iki kez hata; boş miktar atlanır', () => {
    const s = acilisDenetle(dosya([], [['Mısır silajı', 'kg', 100], ['Arpa ezmesi', 'torba', -1], ['Süt yemi 21 protein', 'torba', 'on'], ['Arpa ezmesi', 'torba', null],
      ['Süt yemi 21 protein', 'torba', 10], ['süt yemi 21 protein', 'torba', 12]]), durum());
    const y = s.bulgular.find((b) => b.kod === 'yem')!;
    expect(y.ayrinti).toHaveLength(4);
    expect(y.ayrinti[0]).toMatch(/"Mısır silajı" uygulamadaki yem listesinde yok/);
    expect(y.ayrinti[3]).toMatch(/iki kez var \(satır 6 ve 7\)/);
  });

  it('dosya düzeyi: Üyeler sayfası yok, sütunlar yok, hiç bilgi yok; sütun sırası ve başlık satırı yeri değişebilir', () => {
    expect(kodlar(acilisDenetle([{ ad: 'Sayfa1', satirlar: [['a', 'b']] }], durum()), 'hata')).toEqual(['sayfa']);
    expect(acilisDenetle([{ ad: 'Üyeler', satirlar: [['İsim']] }], durum()).bulgular[0].baslik).toMatch(/sütunları bulunamadı/);
    expect(kodlar(acilisDenetle(dosya([]), durum()), 'hata')).toEqual(['bos']);
    const s = acilisDenetle([{ ad: 'Liste', satirlar: [['Kooperatif üye listesi'], [], ['Ad Soyad', 'Alacağı', 'Üye No'], ['Yeni Kişi', 75, 900]] }], durum());
    expect(s.hataVar).toBe(false);
    expect(s.satirlar[0]).toMatchObject({ satir: 4, no: '900', ad: 'Yeni Kişi', bakiye: 75 });
  });
});
