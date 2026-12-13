import { describe, expect, it } from 'vitest';
import { addDays, isoD, today } from '../lib/format';
import { demoKoopVeri } from '../domain/kooperatif';
import { satisGecerli, type CiftciYemTeslim } from '../domain/koopPara';
import type { Yem } from '../domain/types';
import { demoCiftciTeslimleri, demoGorevlerim, demoParaKaynak, demoTeslimEt, demoTeslimFoto } from './koopParaDemo';
import { alimIlk, teslimEtiketi, teslimYemi } from './koopYemTeslim';
import { paraHata, TESLIM_EK } from './koopPara';

const K = demoParaKaynak(() => demoKoopVeri().sut);
const bugun = isoD(today());
const hafta = isoD(addDays(today(), -7));
const stok = async (yemId: string) => (await K.depoOzet())!.find((k) => k.yemId === yemId)!.stok;
const hataKodu = async (f: () => unknown) => { try { await f(); return 'yok'; } catch (e) { return (e as { code?: string }).code ?? 'kodsuz'; } };
const foto = () => new Blob([new Uint8Array([255, 216, 255, 217])], { type: 'image/jpeg' });

describe('Sürüm 4.00: yem teslimi (deneme modu)', () => {
  it('örnek gönderiler bekler; Satışlar özetine ve depoya girmez', async () => {
    const S = await K.satislar();
    const B = S.filter((s) => s.durum === 'bekliyor');
    expect(B.map((s) => s.uyeId).sort()).toEqual(['u1', 'u2', 'u3', 'u9']);
    expect(B.every((s) => !satisGecerli(s))).toBe(true);
    const H = await K.hareketler('y1');
    expect(H.some((h) => B.some((b) => b.id === h.satisId))).toBe(false);
  });
  it('çalışan yalnız kendisine atananları görür, fiyatsız', () => {
    const L = demoGorevlerim('c1', hafta).filter((g) => g.durum === 'bekliyor');
    expect(L.map((g) => g.uyeAd).sort()).toEqual(['Ahmet Yılmaz', 'Mehmet Kaya']);
    expect(Object.keys(L[0])).not.toContain('birimFiyat');
    expect(demoGorevlerim('c2', hafta).filter((g) => g.durum === 'bekliyor').map((g) => g.uyeAd)).toEqual(['Ayşe Demir']);
  });
  it('başkasının teslimi yapılamaz; teslimde depodan düşer, cariye yazılır, ikinci kez teslim edilmez', async () => {
    const g = (await K.satislar()).find((s) => s.durum === 'bekliyor' && s.uyeId === 'u3')!;
    expect(await hataKodu(() => demoTeslimEt(g.id, 'c1', foto()))).toBe('42501');
    expect(await hataKodu(() => demoTeslimEt(g.id, 'c2'))).toBe('22023');
    const s0 = await stok('y1'), c0 = (await K.cari('u3')).filter((c) => !c.iptal).length;
    await demoTeslimEt(g.id, 'c2', foto());
    expect(await stok('y1')).toBe(s0 - 8);
    const C = (await K.cari('u3')).filter((c) => !c.iptal);
    expect(C.length).toBe(c0 + 1);
    expect(C.find((c) => c.satisId === g.id)!.tutar).toBe(-6280);
    const s = (await K.satislar()).find((x) => x.id === g.id)!;
    expect([s.durum, s.tarih, s.teslimEdenAd, s.teslimFoto]).toEqual(['teslim', bugun, 'Cemal Uçar', 'demo:' + g.id]);
    expect(demoTeslimFoto(s.teslimFoto!)).toMatch(/^data:image\/jpeg;base64,/);
    expect(await hataKodu(() => demoTeslimEt(g.id, 'c2', foto()))).toBe('22023');
    expect(demoGorevlerim('c2', hafta).find((x) => x.id === g.id)?.durum).toBe('teslim');
  });
  it('yönetici gönderir, kişiyi değiştirir ve iptal eder; iptal edilen teslim edilemez', async () => {
    await K.gonder({ uyeId: 'u5', yemId: 'y2', miktar: 2, birimFiyat: 0, tarih: bugun, odeme: 'pesin', calisanId: null });
    const g = (await K.satislar()).find((s) => s.durum === 'bekliyor' && s.uyeId === 'u5')!;
    expect([g.birimFiyat, g.teslim, g.teslimCalisanId]).toEqual([690, 'arac', undefined]);
    await K.gonderiAta(g.id, 'c2');
    expect(demoGorevlerim('c2', hafta).some((x) => x.id === g.id)).toBe(true);
    await expect(K.gonder({ uyeId: 'u5', yemId: 'y2', miktar: 2, birimFiyat: 0, tarih: isoD(addDays(today(), 90)), odeme: 'cari', calisanId: null })).rejects.toThrow(/60 gün/);
    await K.satisIptal(g.id, 'Üye vazgeçti');
    expect(await hataKodu(() => demoTeslimEt(g.id, 'c0'))).toBe('22023');
  });
  it('çiftçi (u1) yolda olanı ve son 30 günün teslimlerini görür; kim getirecek yazar', () => {
    const L = demoCiftciTeslimleri('u1');
    expect(L[0]).toMatchObject({ durum: 'bekliyor', miktar: 5, urun: 'sut_yemi', getiren: 'Serkan Aksoy', odeme: 'cari' });
    expect(L.filter((t) => t.durum === 'teslim').every((t) => t.tarih >= isoD(addDays(today(), -30)))).toBe(true);
  });
  it('Sürüm 4.01: çalışan fotoğrafsız teslim edemez, yönetici edebilir; örnek teslimlerde örnek fotoğraf var', async () => {
    const g = (await K.satislar()).find((s) => s.durum === 'bekliyor' && s.uyeId === 'u2')!;
    expect(await hataKodu(() => demoTeslimEt(g.id, 'c1'))).toBe('22023');
    await K.teslimEt(g.id);
    expect((await K.satislar()).find((x) => x.id === g.id)!.teslimFoto).toBeUndefined();
    const o = (await K.satislar()).find((s) => s.teslim === 'arac' && s.teslimFoto?.startsWith('ornek:'))!;
    expect(demoTeslimFoto(o.teslimFoto!)).toMatch(/^data:image\/svg\+xml/);
    expect(demoCiftciTeslimleri('u1').some((t) => t.durum === 'teslim' && !!t.teslimFoto)).toBe(true);
  });
  it('43. dosya yokken hata dosyayı söyler', () => {
    expect(paraHata({ code: 'PGRST202', message: 'Could not find the function public.koop_yem_gonder' })).toBe(TESLIM_EK);
  });
});

describe('Sürüm 4.00: teslimi çiftçinin stoğuna ekleme', () => {
  const yem = (x: Partial<Yem>): Yem => ({ id: 'x', ad: 'Yem', grup: 'Süt yemi', kg: 0, ortKgFiyat: 0, ...x });
  const Y = [yem({ id: '1', ad: 'Süt yemi 19 HP', torbaKg: 50, fiyatKod: 'sutyem' }), yem({ id: '2', ad: 'Arpa ezmesi', grup: 'Diğer' }), yem({ id: '3', ad: 'Yonca', balyaKg: 25 })];
  const t = (x: Partial<CiftciYemTeslim>): CiftciYemTeslim => ({ id: 'abcd1234-ef', kooperatif: 'Yeşilova Koop', yemAd: 'Süt yemi 19 protein', urun: 'sut_yemi', birim: 'torba', torbaKg: 50,
    miktar: 5, birimFiyat: 785, tutar: 3925, odeme: 'cari', durum: 'teslim', tarih: '2026-12-10', ...x });
  it('yem önce fiyat kalemiyle, sonra adla eşlenir', () => {
    expect(teslimYemi(t({}), Y)?.id).toBe('1');
    expect(teslimYemi(t({ urun: undefined, yemAd: 'Arpa ezmesi (kırma)' }), Y)?.id).toBe('2');
    expect(teslimYemi(t({ urun: undefined, yemAd: 'Pamuk tohumu' }), Y)).toBeUndefined();
  });
  it('aynı ağırlıkta torba torbayla; farklı torba kilogramla; peşinde bayi kooperatif adı; etiket ile tanınır', () => {
    expect(alimIlk(t({}), Y[0])).toMatchObject({ feedId: '1', birim: 'torba', miktar: 5, fiyat: 785, tedarikci: 'Kooperatif', etiket: 'Kooperatif teslimi (koop:abcd1234)' });
    expect(alimIlk(t({ torbaKg: 40, birimFiyat: 820 }), Y[0])).toMatchObject({ birim: 'kg', miktar: 200, fiyat: 20.5 });
    expect(alimIlk(t({ odeme: 'pesin' }), Y[0])).toMatchObject({ tedarikci: 'Diğer', bayi: 'Yeşilova Koop' });
    expect(alimIlk(t({ birim: 'balya', torbaKg: undefined, miktar: 4, birimFiyat: 340 }), Y[2])).toMatchObject({ birim: 'balya', miktar: 4, fiyat: 340 });
    expect(teslimEtiketi('1a2b3c4d-5e6f')).toBe('koop:1a2b3c4d');
  });
});
