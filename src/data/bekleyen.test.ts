import { beforeEach, describe, expect, it } from 'vitest';
import { demoVeri } from './kaynak';
import { bekleyenEkle, bekleyenleriGonder, bekleyenleriUygula, bekleyenler, okunamayanlar, yereldeUygula } from './bekleyen';
import { baglantiDurumu } from '../lib/baglanti';
import { isoD, today } from '../lib/format';

const bellek = new Map<string, string>();
beforeEach(() => {
  bellek.clear();
  globalThis.localStorage = { getItem: (k: string) => bellek.get(k) ?? null, setItem: (k: string, v: string) => { bellek.set(k, v); }, removeItem: (k: string) => { bellek.delete(k); }, clear: () => bellek.clear(), key: () => null, length: 0 } as Storage;
});

describe('bekleyen süt kayıtları (Sürüm 4.09)', () => {
  it('tank kaydı ekrana uygulanır, liste tarihleri geri Date olur, sayaç güncellenir', async () => {
    const v = demoVeri('Deneme');
    const g = { tarih: today(), sabah: 20, aksam: 18, toplam: 38, buzagi: 0, harici: 0, dokulen: 0, ilacli: 0, tek: false, ilacliOnay: false };
    bekleyenEkle('k1', 'f1', { tur: 'sut', g });
    const L = bekleyenler('k1', 'f1');
    expect(L).toHaveLength(1);
    expect(L[0].g.tarih).toBeInstanceOf(Date);
    expect(isoD(L[0].g.tarih)).toBe(isoD(today()));
    expect(baglantiDurumu().bekleyen).toBe(1);
    const u = await bekleyenleriUygula(v, L);
    expect(u.sut[isoD(today())]?.total).toBe(38);
    expect(v.sut[isoD(today())]?.total).not.toBe(38); // asıl veri değişmez
  });

  it('hayvan bazlı sağım uygulanır; geçersiz kayıt hata döner ve veri değişmez', async () => {
    const v = demoVeri('Deneme');
    const inek = v.hayvanlar.find((a) => a.cins === 'D' && a.yasam === 'Aktif')!;
    const ok = await yereldeUygula(v, { tur: 'inekSut', g: { tarih: today(), sagim: 'sabah', olcumler: [{ hayvanId: inek.id, litre: 12.5, ilacli: false }], buzagi: 0, harici: 0, dokulen: 0, ilacliOnay: false } });
    expect(ok.hata).toBeNull();
    expect(ok.veri.inekSut.some((k) => k.hayvanId === inek.id && k.tarih === isoD(today()) && k.sagim === 'sabah' && k.litre === 12.5)).toBe(true);
    const kotu = await yereldeUygula(ok.veri, { tur: 'inekSut', g: { tarih: today(), sagim: 'sabah', olcumler: [{ hayvanId: inek.id, litre: 1, ilacli: false, onceki: 12.5 }], buzagi: 999, harici: 0, dokulen: 0, ilacliOnay: false } });
    expect(kotu.hata).toMatch(/fazla olamaz/);
    expect(kotu.veri).toBe(ok.veri);
  });

  it('gönderim sırayla yapılır, gönderilenler listeden çıkar', async () => {
    const g = { tarih: today(), sabah: null, aksam: null, toplam: 30, buzagi: 0, harici: 0, dokulen: 0, ilacli: 0, tek: true, ilacliOnay: false };
    bekleyenEkle('k1', 'f1', { tur: 'sut', g });
    bekleyenEkle('k1', 'f1', { tur: 'sut', g: { ...g, toplam: 31 } });
    let getirilen = 0;
    const s = await bekleyenleriGonder('k1', 'f1', async () => { getirilen++; const v = demoVeri('Deneme'); v.isletme.id = 'f1'; v.benId = 'k1'; return v; });
    expect(s).toEqual({ gonderilen: 2, hatalar: [], kaldi: 0 });
    expect(getirilen).toBeGreaterThan(0);
    expect(bekleyenler('k1', 'f1')).toHaveLength(0);
    expect(await bekleyenleriGonder('k1', 'f1', async () => demoVeri('Deneme'))).toBeNull();
  });

  it('veri alınamazsa (internet yine yok) kayıtlar bekler', async () => {
    const g = { tarih: today(), sabah: null, aksam: null, toplam: 30, buzagi: 0, harici: 0, dokulen: 0, ilacli: 0, tek: true, ilacliOnay: false };
    bekleyenEkle('k2', 'f1', { tur: 'sut', g });
    const s = await bekleyenleriGonder('k2', 'f1', async () => { throw new TypeError('Failed to fetch'); });
    expect(s?.kaldi).toBe(1);
    expect(bekleyenler('k2', 'f1')).toHaveLength(1);
  });
});

describe('Çevrimdışı kayıt bütünlüğü', () => {
  const op = () => ({ tur: 'sut' as const, g: { tarih: today(), sabah: null, aksam: null, toplam: 38, buzagi: 0, harici: 0, dokulen: 0, ilacli: 0, tek: true, ilacliOnay: false } });
  it('depolama doluysa ikinci kayıt için başarı bildirmez', () => {
    expect(bekleyenEkle('k', 'f', op())).toBe(true);
    localStorage.setItem = () => { throw new DOMException('Dolu', 'QuotaExceededError'); };
    expect(bekleyenEkle('k', 'f', op())).toBe(false);
    expect(baglantiDurumu().bekleyen).toBe(1);
    expect(bekleyenler('k', 'f')).toHaveLength(1);
  });
  it('bozuk listeyi silmeden ayırır, yeni kayıt engellenmez, başka işletmeye taşımaz', async () => {
    bellek.set('agrovia_bekleyen_k_f', '{');
    expect(bekleyenEkle('k', 'f', op())).toBe(true); // Sürüm 4.92: bozuk metin ayrı yere alınır, yeni kayıt kabul edilir
    expect(okunamayanlar('k', 'f')).toEqual(['{']);
    expect(bekleyenler('k', 'f')).toHaveLength(1);
    expect(bekleyenEkle('k', 'f2', op())).toBe(true);
    const s = await bekleyenleriGonder('k', 'f2', async () => demoVeri('Deneme'));
    expect(s).toMatchObject({ gonderilen: 0, kaldi: 1 });
    expect(s?.hatalar[0]).toContain('İşletme');
  });
  it('aynı işletmedeki başka oturumla göndermez', async () => {
    expect(bekleyenEkle('k', 'demo', op())).toBe(true);
    const s = await bekleyenleriGonder('k', 'demo', async () => demoVeri('Deneme'));
    expect(s).toMatchObject({ gonderilen: 0, kaldi: 1 });
    expect(s?.hatalar[0]).toContain('Oturum');
  });
  it('sessiz yazma hatası ve okuma engelinde kabul etmez', () => {
    localStorage.setItem = () => {};
    expect(bekleyenEkle('k', 'f', op())).toBe(false);
    localStorage.getItem = () => { throw new Error('izin yok'); };
    expect(bekleyenEkle('k', 'f', op())).toBe(false);
  });
});
