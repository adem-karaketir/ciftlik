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
