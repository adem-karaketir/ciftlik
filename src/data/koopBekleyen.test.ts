import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sahteDepo, sahteIdb } from './sahteDepo';
import { DUZEN_DEGISTI, kayitliMiktar, kisininBekleyenleri, koopBekleyenEkle, koopBekleyenGonder, koopBekleyenKat, koopBekleyenler, koopBekleyenSil, koopTaslakAyikla, koopTaslakOku, koopTaslakYaz, koopYazilmislariKaldir, koopYenidenSirala, sagimIsle, sutIsle, telefondakiKoopSayisi, yokIsle, type KoopSunucu, type SunucuSutu, type YeniKayit } from './koopBekleyen';
import { sadeUye } from './koopKopya';

const D = sahteDepo();
const G = '2026-12-25', bos = (): SunucuSutu => ({ sut: [], sagim: [], sutYok: new Set() });
const kayit = (uyeId: string, kg: number, o: Partial<YeniKayit> = {}): YeniKayit => ({ tur: 'sut', uyeId, ad: uyeId.toUpperCase(), tarih: G, v: null, kg, ...o });
const kopuk = () => new TypeError('Failed to fetch');
const ret = (message = 'Bu üye size atanmamış.') => Object.assign(new Error(message), { code: '42501' });
/** Gerçek sunucunun kuralı: aynı miktar atlanır, farklı miktar reddedilir, bir satır reddedilirse listenin tamamı yazılmaz */
function sunucu(o: Partial<KoopSunucu> = {}, reddet: string[] = []) {
  const m = new Map<string, number>(), cagri: string[][] = [];
  const s: KoopSunucu = {
    kimim: async () => 'a', duzen: async () => 'gunluk',
    sut: async (t, L) => { cagri.push(L.map((x) => x.uyeId)); if (L.some((x) => reddet.includes(x.uyeId) || (m.has(x.uyeId + t) && m.get(x.uyeId + t) !== x.kg))) throw ret(); L.forEach((x) => m.set(x.uyeId + t, x.kg)); },
    sagim: async (t, v, L) => { L.forEach((x) => m.set(x.uyeId + t + v, x.kg)); },
    yok: async (u, t) => { m.set('yok' + u + t, 0); }, ...o };
  return { m, cagri, s };
}
beforeEach(() => { D.sifirla(); vi.stubGlobal('localStorage', D.depo); vi.stubGlobal('indexedDB', sahteIdb()); });

describe('süt toplayıcının telefondaki sırası (Sürüm 5.21)', () => {
  it('kayıt telefona yazılır, uygulama yeniden açılınca durur; aynı üyenin düzeltilen sayısı tek kayıttır', () => {
    koopBekleyenEkle('a', 'k', [kayit('u1', 20), kayit('u2', 15.25)]);
    koopBekleyenEkle('a', 'k', [kayit('u1', 22)]);
    expect(koopBekleyenler('a', 'k').map((x) => [x.uyeId, x.kg]).sort()).toEqual([['u1', 22], ['u2', 15.3]]);
    expect(telefondakiKoopSayisi()).toBe(2);
  });
  it('başka kişi ya da başka kooperatif bu kayıtları görmez', () => {
    koopBekleyenEkle('a', 'k', [kayit('u1', 20)]);
    expect(koopBekleyenler('b', 'k')).toEqual([]);
    expect(koopBekleyenler('a', 'k2')).toEqual([]);
    expect(kisininBekleyenleri('a')).toHaveLength(1);
    expect(kisininBekleyenleri('b')).toEqual([]);
  });
  it('telefonda yer yoksa alınamayanı söyler, kaydettim demez', () => {
    D.ayar.yaz = (k) => { if (k.includes('u2')) throw new Error('QuotaExceededError'); };
    expect(koopBekleyenEkle('a', 'k', [kayit('u1', 20), kayit('u2', 5)]).map((x) => x.uyeId)).toEqual(['u2']);
  });
  it('gönderilenler telefondan kalkar', async () => {
    const x = sunucu(); koopBekleyenEkle('a', 'k', [kayit('u1', 20), kayit('u2', 0, { tur: 'yok' })]);
    const r = await koopBekleyenGonder('a', 'k', x.s);
    expect(r).toMatchObject({ reddedilen: 0, kaldi: 0 }); expect(r!.yazilan).toHaveLength(2);
    expect(koopBekleyenler('a', 'k')).toEqual([]);
    expect([...x.m.keys()].sort()).toEqual(['u1' + G, 'yoku2' + G]);
  });
  it('internet yoksa hiçbiri kaybolmaz; cevabı yolda kaybolan yeniden gönderilir, sunucuda tek kalır', async () => {
    const x = sunucu(); koopBekleyenEkle('a', 'k', [kayit('u1', 20)]);
    expect(await koopBekleyenGonder('a', 'k', { ...x.s, duzen: async () => { throw kopuk(); } })).toMatchObject({ kaldi: 1, reddedilen: 0 });
    const yazdiAmaKoptu = { ...x.s, sut: async (t: string, L: { uyeId: string; kg: number }[]) => { await x.s.sut(t, L); throw kopuk(); } };
    expect(await koopBekleyenGonder('a', 'k', yazdiAmaKoptu)).toMatchObject({ kaldi: 1, yazilan: [] });
    expect(koopBekleyenler('a', 'k')[0].neden).toBeUndefined();
    expect(await koopBekleyenGonder('a', 'k', x.s)).toMatchObject({ kaldi: 0 });
    expect([...x.m]).toEqual([['u1' + G, 20]]);
  });
  it('sunucu arızası (500, 429, oturum süresi) kesin ret sayılmaz, kayıt bekler', async () => {
    for (const code of ['500', '57014', 'PGRST301', '']) {
      koopBekleyenEkle('a', 'k', [kayit('u1', 20)]);
      const r = await koopBekleyenGonder('a', 'k', sunucu({ sut: async () => { throw Object.assign(new Error('x'), { code }); } }).s);
      expect(r).toMatchObject({ kaldi: 1, reddedilen: 0 });
    }
  });
  it('biri kabul edilmezse ötekiler yine yazılır; kabul edilmeyen nedeniyle durur ve kendiliğinden yeniden gönderilmez', async () => {
    const x = sunucu({}, ['u2']); koopBekleyenEkle('a', 'k', [kayit('u1', 20), kayit('u2', 5), kayit('u3', 7)]);
    expect(await koopBekleyenGonder('a', 'k', x.s)).toMatchObject({ reddedilen: 1, kaldi: 0 });
    expect(koopBekleyenler('a', 'k')).toMatchObject([{ uyeId: 'u2', kg: 5, neden: 'Bu üye size atanmamış.' }]);
    const n = x.cagri.length; await koopBekleyenGonder('a', 'k', x.s); expect(x.cagri).toHaveLength(n);
    expect(koopYenidenSirala('a', 'k', `${G}||u2`)).toBe(true);
    expect(koopBekleyenler('a', 'k')[0].neden).toBeUndefined();
  });
  it('gönderim sürerken düzeltilen sayı kaybolmaz: yeni miktar telefonda kalır', async () => {
    koopBekleyenEkle('a', 'k', [kayit('u1', 20)]);
    const x = sunucu({ sut: async () => { koopBekleyenEkle('a', 'k', [kayit('u1', 25)]); } });
    await koopBekleyenGonder('a', 'k', x.s);
    expect(koopBekleyenler('a', 'k')).toMatchObject([{ uyeId: 'u1', kg: 25 }]);
  });
  it('telefona başka biri girdiyse öncekinin kaydı onun adıyla gönderilmez', async () => {
    const x = sunucu({ kimim: async () => 'b' }); koopBekleyenEkle('a', 'k', [kayit('u1', 20)]);
    expect(await koopBekleyenGonder('a', 'k', x.s)).toMatchObject({ kaldi: 1 }); expect(x.cagri).toEqual([]);
  });
  it('toplama düzeni değiştiyse kayıt yanlış yere yazılmaz', async () => {
    const x = sunucu({ duzen: async () => 'sabah_aksam' }); koopBekleyenEkle('a', 'k', [kayit('u1', 20), kayit('u2', 9, { v: 'sabah' })]);
    expect(await koopBekleyenGonder('a', 'k', x.s)).toMatchObject({ reddedilen: 1 });
    expect(koopBekleyenler('a', 'k')).toMatchObject([{ uyeId: 'u1', neden: DUZEN_DEGISTI }]);
    expect([...x.m]).toEqual([['u2' + G + 'sabah', 9]]);
  });
  it('iki pencere aynı anda göndermez; yoldaki kayıt silindi denmez', async () => {
    let birak = () => undefined as void; const bekle = new Promise<void>((c) => { birak = c; });
    const x = sunucu(); koopBekleyenEkle('a', 'k', [kayit('u1', 20)]);
    const ilk = koopBekleyenGonder('a', 'k', { ...x.s, sut: async (t, L) => { await bekle; await x.s.sut(t, L); } });
    await new Promise((c) => setTimeout(c, 20));
    expect(await koopBekleyenGonder('a', 'k', x.s)).toBeNull();
    expect(await koopBekleyenSil('a', 'k', `${G}||u1`)).toBe('gonderiliyor');
    birak(); await ilk; expect(x.cagri).toHaveLength(1);
    koopBekleyenEkle('a', 'k', [kayit('u1', 20)]); expect(await koopBekleyenSil('a', 'k', `${G}||u1`)).toBe('silindi');
  });
  it('okunamayan kayıt gizlenmez ve gönderilmez', async () => {
    D.m.set(`agrovia_koopbekleyen_a_k#${G}||u1`, '{bozuk'); const x = sunucu();
    await koopBekleyenGonder('a', 'k', x.s);
    expect(x.cagri).toEqual([]); expect(koopBekleyenler('a', 'k')[0]).toMatchObject({ uyeId: 'u1', bozuk: true }); expect(koopYenidenSirala('a', 'k', `${G}||u1`)).toBe(false);
  });
});

describe('sunucudaki kayıtla karşılaştırma', () => {
  it('aynı miktar kayıtlıysa telefondan kalkar, farklıysa kalır', () => {
    koopBekleyenEkle('a', 'k', [kayit('u1', 20), kayit('u2', 5)]);
    expect(koopYazilmislariKaldir('a', 'k', { ...bos(), sut: [{ uyeId: 'u1', tarih: G, kg: 20 }, { uyeId: 'u2', tarih: G, kg: 6 }] })).toBe(1);
    expect(koopBekleyenler('a', 'k').map((x) => x.uyeId)).toEqual(['u2']);
  });
  it('bekleyenler toplama katılır; sunucudaki kayıt önceliklidir, kabul edilmeyen sayılmaz, sabah ve akşam toplanır', () => {
    const L = (y: YeniKayit) => ({ ...y, zaman: 0 });
    const s = koopBekleyenKat({ ...bos(), sut: [{ uyeId: 'u1', tarih: G, kg: 20 }] }, [L(kayit('u1', 99)), L(kayit('u2', 5)), L(kayit('u3', 8, { neden: 'x' })), L(kayit('u4', 0, { tur: 'yok' })), L(kayit('u5', 6, { v: 'sabah' })), L(kayit('u5', 4.5, { v: 'aksam' }))]);
    expect(Object.fromEntries(s.sut.map((x) => [x.uyeId, x.kg]))).toEqual({ u1: 20, u2: 5, u5: 10.5 });
    expect(s.sagim).toHaveLength(2); expect([...s.sutYok]).toEqual([`u4|${G}|gun`]);
  });
  it('gönderilen kayıt listeye bir kez işlenir; aynı sağım yeniden gelirse gün toplamı şişmez', () => {
    const L = [{ ...kayit('u1', 6, { v: 'aksam' }), zaman: 0 }, { ...kayit('u2', 0, { tur: 'yok' }), zaman: 0 }], sut = [{ uyeId: 'u1', tarih: G, kg: 8 }], sagim = [{ uyeId: 'u1', tarih: G, vardiya: 'sabah' as const, kg: 8 }];
    const s1 = sutIsle(sut, sagim, L), g1 = sagimIsle(sagim, L);
    expect(s1).toEqual([{ uyeId: 'u1', tarih: G, kg: 14 }]); expect(g1).toHaveLength(2);
    expect(sutIsle(s1, g1, L)).toEqual(s1); expect(sagimIsle(g1, L)).toHaveLength(2); expect([...yokIsle(new Set(), L)]).toEqual([`u2|${G}|gun`]);
  });
  it('kayitliMiktar sabah/akşamda ilgili sağıma bakar', () => {
    const s = { ...bos(), sagim: [{ uyeId: 'u1', tarih: G, vardiya: 'sabah' as const, kg: 7 }], sut: [{ uyeId: 'u1', tarih: G, kg: 7 }] };
    expect(kayitliMiktar(s, { uyeId: 'u1', tarih: G, v: 'sabah' })).toBe(7); expect(kayitliMiktar(s, { uyeId: 'u1', tarih: G, v: 'aksam' })).toBeUndefined();
  });
});

describe('kaydedilmemiş sayılar', () => {
  it('telefonda durur, yalnız değişen satır yazılır', () => {
    koopTaslakYaz('a', 'k', {}, { [`${G}||u1`]: '12,5' });
    D.m.set(`agrovia_kooptaslak_a_k#${G}||u9`, '3'); // öteki pencere
    koopTaslakYaz('a', 'k', { [`${G}||u1`]: '12,5' }, { [`${G}||u2`]: '4' });
    expect(koopTaslakOku('a', 'k')).toEqual({ [`${G}||u2`]: '4', [`${G}||u9`]: '3' });
  });
  it('günü geçen ya da başkasının kaydettiği taslak sessizce kaybolmaz', () => {
    const t = { [`${G}||u1`]: '10', [`${G}||u2`]: '11', '2026-12-20||u3': '5', [`${G}||u4`]: '6', '2026-12-20||u5': '', [`${G}|aksam|u6`]: '4' };
    const s = { ...bos(), sut: [{ uyeId: 'u1', tarih: G, kg: 10 }, { uyeId: 'u2', tarih: G, kg: 12 }, { uyeId: 'u6', tarih: G, kg: 8 }], sagim: [{ uyeId: 'u6', tarih: G, vardiya: 'sabah' as const, kg: 8 }] };
    const r = koopTaslakAyikla(t, s, '2026-12-23', (m) => Number(m.replace(',', '.')) || 0, (id) => id);
    expect(r.biten.sort()).toEqual(['2026-12-20||u3', '2026-12-20||u5', `${G}||u1`, `${G}||u2`]);
    expect(r.ayrilan.map((x) => [x.uyeId, x.kg])).toEqual([['u2', 11], ['u3', 5]]);
    expect(r.ayrilan.every((x) => x.neden)).toBe(true);
  });
});
it('telefondaki üye listesinde telefon numarası ve davet kodu yoktur', () => {
  expect(JSON.stringify(sadeUye({ id: 'u', no: '1', ad: 'A', telefon: '0533', aktif: true, bagli: false, davetKodu: 'GIZLI' }))).not.toMatch(/0533|GIZLI/);
});
