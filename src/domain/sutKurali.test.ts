/** Sürüm 4.93 – telefonun hesabı ve testlerdeki sahte sunucu, veritabanıyla (76. dosya) aynı örneklerle denetlenir: supabase/tests/kayit_kaybi_2_testleri.sql */
import { describe, expect, it } from 'vitest';
import ornekler from '../../supabase/tests/sut_kurali_ornekleri.json';
import { gunHesapla, type InekSut } from './inekSut';

const T = new Date(2026, 11, 1), t = '2026-12-01';
const tablo = (once: unknown[][], tarih = t): InekSut[] => once.map(([h, sagim, litre, ilacli]) => ({ hayvanId: 'h' + h, tarih, sagim, litre, ilacli }) as InekSut);
describe('süt günü kuralı ortak örnekleri', () => {
  it('gunHesapla', () => {
    expect(ornekler.length).toBeGreaterThan(100);
    ornekler.forEach((c, i) => {
      const once = tablo(c.once), son = [...once.filter((k) => !(k.sagim === c.sagim && c.kayit.some((x) => 'h' + x[0] === k.hayvanId))), ...tablo(c.kayit.filter((x) => x[1] != null).map(([h, l, il]) => [h, c.sagim, l, il]))];
      const e = c.eski && { total: c.eski.toplam, sold: 0, calf: 0, ext: 0, dokulen: 0, ilacli: c.eski.ilacli, sabah: c.eski.sabah, aksam: c.eski.aksam, tek: c.eski.tek };
      expect(gunHesapla(once, son, T, c.sagim as InekSut['sagim'], e), `örnek ${i + 1}`).toMatchObject(c.sonuc);
    });
  });
  it('testlerdeki sahte sunucu', async () => {
    const { sahteSunucu } = await import('../data/sahteSunucu'), su = sahteSunucu();
    ornekler.forEach((c, i) => {
      su.sifirla();
      su.olcumYaz(c.once.map(([h, sagim, litre, ilacli]) => ({ animal_id: 'h' + h, tarih: t, sagim, litre, ilacli })));
      if (c.eski) su.gunYaz({ tarih: t, sabah_l: c.eski.sabah, aksam_l: c.eski.aksam, toplam_l: c.eski.toplam, ilacli_l: c.eski.ilacli, tek_giris: c.eski.tek });
      expect(su.inekYaz({ p_tarih: t, p_sagim: c.sagim, p_olcumler: c.kayit.map(([h, litre, ilacli]) => ({ animal_id: 'h' + h, litre, ilacli })), p_buzagi: 0, p_harici: 0, p_dokulen: 0, p_ilacli_onay: false, p_not: null }), `örnek ${i + 1}`).toMatchObject(c.sonuc);
    });
  });
});
