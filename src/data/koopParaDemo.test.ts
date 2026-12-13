import { describe, expect, it } from 'vitest';
import { addDays, isoD, today } from '../lib/format';
import { demoKoopVeri } from '../domain/kooperatif';
import { cariOzetleri, depoSeyri, depoStok, odemeListesi } from '../domain/koopPara';
import { demoParaKaynak, demoSutFiyatlari, demoTankPaylas } from './koopParaDemo';
import { PARA_EK, paraHata } from './koopPara';

// Deneme modu veritabanındaki kuralları uygular (Node'da tarayıcı belleği yok: modül içinde tutulur)
const K = demoParaKaynak(() => demoKoopVeri().sut);
const bugun = isoD(today());
const stok = async (yemId: string) => (await K.depoOzet())!.find((k) => k.yemId === yemId)!.stok;
const hataKodu = async (p: Promise<unknown>) => { try { await p; return 'yok'; } catch (e) { return (e as { code?: string }).code ?? 'kodsuz'; } };

describe('deneme modu: depo, yem satışı ve cari', () => {
  it('örnek geçmişte hiçbir yemin stoğu eksiye düşmez; cari iki ay önce başlar', async () => {
    const O = (await K.depoOzet())!;
    expect(O.length).toBeGreaterThan(3);
    for (const k of O) {
      const H = await K.hareketler(k.yemId);
      expect(depoSeyri(H).every((x) => x.kalan >= 0)).toBe(true);
      expect(depoStok(H, k.yemId)).toBe(k.stok);
    }
    const f = (await K.finans())!;
    const T = today();
    expect(f.baslangic).toBe(isoD(new Date(T.getFullYear(), T.getMonth() - 2, 1)));
  });
  it('cariye satış stoğu düşürür ve üyeye borç yazar; iptal ikisini de geri alır', async () => {
    const s0 = await stok('y1');
    const c0 = (await K.cari('u3')).length;
    await K.sat({ uyeId: 'u3', yemId: 'y1', miktar: 4, birimFiyat: 800, tarih: bugun, odeme: 'cari', teslim: 'depo' });
    expect(await stok('y1')).toBe(s0 - 4);
    const C = await K.cari('u3');
    expect(C).toHaveLength(c0 + 1);
    const yem = C[C.length - 1];
    expect(yem).toMatchObject({ tur: 'yem', tutar: -3200 });
    expect(await hataKodu(K.cariIptal(yem.id, 'deneme'))).toBe('22023'); // yem satırı Satışlar'dan iptal edilir
    const satis = (await K.satislar()).find((x) => x.id === yem.satisId)!;
    expect(await hataKodu(K.satisIptal(satis.id, ' '))).toBe('22023'); // gerekçesiz iptal yok
    await K.satisIptal(satis.id, 'Yanlış üye');
    expect(await stok('y1')).toBe(s0);
    expect((await K.cari('u3')).find((x) => x.id === yem.id)?.iptal).toBe(true);
    expect(await hataKodu(K.satisIptal(satis.id, 'Yanlış üye'))).toBe('22023');
  });
  it('peşin satış cariye yazılmaz; ileri tarihe satış yok', async () => {
    const c0 = (await K.cari('u4')).length;
    await K.sat({ uyeId: 'u4', yemId: 'y2', miktar: 1, birimFiyat: 0, tarih: bugun, odeme: 'pesin', teslim: 'depo' });
    expect((await K.cari('u4')).length).toBe(c0);
    expect(await hataKodu(K.sat({ uyeId: 'u4', yemId: 'y2', miktar: 1, birimFiyat: 0, tarih: isoD(addDays(today(), 1)), odeme: 'pesin', teslim: 'depo' }))).toBe('22023');
  });
  it('sayım stoğu sayılan miktara getirir; fire düşer; düzeltme gerekçesiz olmaz', async () => {
    await K.hareketEkle({ yemId: 'y3', tur: 'sayim', miktar: 25, tarih: bugun });
    expect(await stok('y3')).toBe(25);
    await K.hareketEkle({ yemId: 'y3', tur: 'fire', miktar: 2, tarih: bugun });
    expect(await stok('y3')).toBe(23);
    expect(await hataKodu(K.hareketEkle({ yemId: 'y3', tur: 'duzeltme', miktar: 1, tarih: bugun }))).toBe('22023');
    const fire = (await K.hareketler('y3')).find((x) => x.tur === 'fire' && x.tarih === bugun)!;
    await K.hareketIptal(fire.id, 'Yanlış girildi');
    expect(await stok('y3')).toBe(25);
  });
  it('devreden bakiye üye başına bir kez; ödeme listesi "ödendi" sonrası sıfırlanır', async () => {
    expect(await hataKodu(K.cariEkle('acilis', bugun, 'tekrar', [{ uyeId: 'u3', tutar: 5 }]))).toBe('23505');
    expect(paraHata({ code: '23505', message: 'duplicate key value violates unique constraint "kooperatif_cari_acilis_tek"' })).toMatch(/devreden bakiyesi zaten var/);
    const T = today(), fiyat = demoSutFiyatlari(T);
    const gecen = isoD(new Date(T.getFullYear(), T.getMonth() - 1, 1)).slice(0, 7);
    const uyeler = demoKoopVeri(T).uyeler;
    let f = (await K.finans())!;
    let L = odemeListesi(cariOzetleri(uyeler, f, fiyat, T), f, fiyat, gecen);
    const odenecek = L.satirlar.filter((s) => s.odenecek > 0);
    expect(odenecek.length).toBeGreaterThan(5);
    expect(L.satirlar.some((s) => s.uye.id === 'u11' && s.borc > 0)).toBe(true); // örnekteki borçlu üye
    expect(await K.cariEkle('odeme', bugun, 'Süt ödemesi', odenecek.map((s) => ({ uyeId: s.uye.id, tutar: s.odenecek })))).toBe(odenecek.length);
    f = (await K.finans())!;
    L = odemeListesi(cariOzetleri(uyeler, f, fiyat, T), f, fiyat, gecen);
    expect(L.odenecek).toBe(0);
  });
  it('tank: çiftçi paylaşınca listede, kapatınca yok', async () => {
    demoTankPaylas(true, { litre: 900, kapasite: 1200 });
    expect((await K.tanklar())!.find((t) => t.uyeId === 'u1')).toMatchObject({ litre: 900, kapasite: 1200 });
    demoTankPaylas(false);
    expect((await K.tanklar())!.some((t) => t.uyeId === 'u1')).toBe(false);
  });
});

describe('para hataları', () => {
  it('eksik SQL dosyası, bağlı kayıt ve tekrar eden kayıt Türkçe anlatılır', () => {
    expect(paraHata({ code: 'PGRST202', message: 'Could not find the function public.koop_finans(p_koop) in the schema cache' })).toBe(PARA_EK);
    expect(paraHata({ code: 'PGRST205', message: "Could not find the table 'public.kooperatif_depo_hareket' in the schema cache" })).toBe(PARA_EK);
    expect(paraHata({ code: '23503', message: 'update or delete on table violates foreign key constraint' })).toMatch(/bağlı hareketleri/);
    expect(paraHata({ code: '22023', message: 'İleri bir tarihe kayıt girilemez.' })).toBe('İleri bir tarihe kayıt girilemez.');
  });
});
