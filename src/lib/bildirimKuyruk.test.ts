/** Sunucu işlevinin gönderim sırası (supabase/functions/bildirim/kuyruk.ts, Sürüm 5.10) */
import { describe, expect, it } from 'vitest';
import { kuyrukGonder, type Sonuc } from '../../supabase/functions/bildirim/kuyruk';

/** Sahte tablo: işaretli satır yeniden alınamaz. cevap: telefonun sıradaki denemelerinin sonucu (bitince 'tamam') */
function kur(satirlar: string[], cevap: Record<string, Sonuc[]> = {}, telefon: Record<string, string[]> = {}) {
  const isaret = new Set<string>(), giden: string[] = [], bekleme: string[][] = [];
  const k = {
    satirlar, giden, isaret, bekleme,
    sahiplen: async (p: string): Promise<string | null> => (isaret.has(p) ? null : (isaret.add(p), p)),
    birak: async (p: string) => { isaret.delete(p); },
    telefonlar: (p: string) => telefon[p] ?? [p + '-tel'],
    yolla: async (_: string, a: string): Promise<Sonuc> => { const s = cevap[a]?.shift() ?? 'tamam'; if (s === 'tamam') giden.push(a); return s; },
    bekle: async () => { bekleme.push([...isaret]); },
  };
  return k;
}

describe('bildirim kuyruğu', () => {
  it('[hata tekrarı] geçici hatada yeniden denenir; ara verilirken satır beklemede durur', async () => {
    const k = kur(['a', 'b'], { 'a-tel': ['hata'] });
    expect(await kuyrukGonder(k)).toEqual({ alinan: 2, tamam: 2, silindi: 0, hata: 0, yeniden: 0, birakilamadi: 0 });
    expect(k.giden).toEqual(['b-tel', 'a-tel']); expect(k.bekleme).toEqual([['b']]); expect([...k.isaret].sort()).toEqual(['a', 'b']);
  });
  it('iki denemede de ulaşmayan satır sonraki çağrıya kalır', async () => {
    const k = kur(['a'], { 'a-tel': ['hata', 'hata'] });
    expect(await kuyrukGonder(k)).toMatchObject({ tamam: 0, hata: 1, yeniden: 1 }); expect(k.isaret.size).toBe(0);
  });
  it('ulaşan telefona ikinci kez gönderilmez; yalnız ulaşmayan denenir', async () => {
    const k = kur(['a'], { t2: ['hata', 'hata'] }, { a: ['t1', 't2'] });
    expect(await kuyrukGonder(k)).toMatchObject({ tamam: 1, hata: 1, yeniden: 0 }); expect(k.giden).toEqual(['t1']); expect(k.isaret.has('a')).toBe(true);
  });
  it('[hata tekrarı] iş yarıda kesilirse sıradaki satırlar gönderildi görünmez', async () => {
    const k = kur(['a', 'b', 'c']); const dur = new Promise<Sonuc>(() => undefined);
    void kuyrukGonder({ ...k, yolla: (p, a) => (p === 'b' ? dur : k.yolla(p, a)) });
    await new Promise((c) => setTimeout(c, 10));
    expect(k.giden).toEqual(['a-tel']); expect(k.isaret.has('c')).toBe(false);
  });
  it('aynı anda iki çağrı aynı satırı iki kez göndermez; ara sırasında başkası aldıysa bırakılır', async () => {
    const k = kur(['a', 'b', 'c']); await Promise.all([kuyrukGonder(k), kuyrukGonder(k)]); expect(k.giden.sort()).toEqual(['a-tel', 'b-tel', 'c-tel']);
    const m = kur(['a'], { 'a-tel': ['hata'] }); expect(await kuyrukGonder({ ...m, bekle: async () => { m.isaret.add('a'); } })).toMatchObject({ tamam: 0 }); expect(m.giden).toEqual([]);
  });
  it('[hata tekrarı] ara sırasında içeriği yenilenen satırın eskisi değil yenisi gönderilir', async () => {
    let metin = 'eski'; const giden: string[] = []; const cevap: Sonuc[] = ['hata', 'tamam'];
    await kuyrukGonder({ satirlar: [{ metin }], sahiplen: async () => ({ metin }), birak: async () => undefined, telefonlar: () => ['t'],
      yolla: async (p) => { const s = cevap.shift()!; if (s === 'tamam') giden.push(p.metin); return s; }, bekle: async () => { metin = 'yeni'; } });
    expect(giden).toEqual(['yeni']);
  });
  it('[hata tekrarı] işaret bir kez kaldırılamazsa yeniden denenir; hiç kaldırılamazsa sayılır', async () => {
    const k = kur(['a'], { 'a-tel': ['hata', 'hata'] }); let n = 0;
    expect((await kuyrukGonder({ ...k, birak: async (p) => { if (n++ === 0) throw new Error('503'); return k.birak(p); } })).birakilamadi).toBe(0); expect(k.isaret.size).toBe(0);
    const m = kur(['a'], { 'a-tel': ['hata', 'hata'] }); expect((await kuyrukGonder({ ...m, birak: async () => { throw new Error('503'); } })).birakilamadi).toBe(1);
  });
  it('bir satırdaki hata öbürlerini durdurmaz; kapanmış telefon yeniden denenmez', async () => {
    const k = kur(['a', 'b', 'c'], { 'c-tel': ['silindi'] });
    const s = await kuyrukGonder({ ...k, sahiplen: async (p) => { if (p === 'a') throw new Error('503'); return k.sahiplen(p); } });
    expect(s).toEqual({ alinan: 2, tamam: 1, silindi: 1, hata: 0, yeniden: 0, birakilamadi: 0 }); expect(k.bekleme).toEqual([]);
  });
});
