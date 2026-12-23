import { beforeEach, describe, expect, it, vi } from 'vitest';
const s = vi.hoisted(() => ({ cagri: [] as [string, Record<string, unknown>][], cevap: { data: null as unknown, error: null as unknown } }));
vi.mock('../lib/supabase', () => ({ supabase: { rpc: (f: string, a: Record<string, unknown>) => { s.cagri.push([f, a]); return Promise.resolve(s.cevap); } } }));
import { mapDepo } from './sahteDepo';
import { sutcuDavetBak, sutcuDavetKullan, sutcuDavetleri, sutcuDavetVer } from './sutcuDavet';
import { davetKoduCoz } from '../domain/kooperatif';

beforeEach(() => { s.cagri = []; s.cevap = { data: null, error: null }; vi.stubGlobal('localStorage', mapDepo(new Map())); });
const YOK = { code: 'PGRST202', message: 'Could not find the function' };

describe('davet kodunun türü uzunluğundan anlaşılır', () => {
  it('6 karakter üretici, 8 karakter sütçü; gerisi kod değil', () => {
    expect(davetKoduCoz(' k7m 4px ')).toEqual({ tur: 'uretici', kod: 'K7M-4PX' });
    expect(davetKoduCoz('k7m4 pxrt')).toEqual({ tur: 'sutcu', kod: 'K7M4-PXRT' });
    for (const k of ['', 'K7M4PXR', 'K7M4PXRT9', 'çğı']) expect(davetKoduCoz(k)).toBeNull();
  });
});
describe('sütçü davet kodu', () => {
  it('80. dosya kurulu değilse yönetici kod seçeneğini görmez, sütçü nedenini okur', async () => {
    s.cevap = { data: null, error: YOK };
    expect(await sutcuDavetleri('k1', false)).toBeNull();
    expect(await sutcuDavetBak('K7M4-PXRT')).toEqual({ hata: expect.stringContaining('henüz kullanıma açılmadı') });
  });
  it('başka hatada liste yok sayılmaz', async () => {
    s.cevap = { data: null, error: { message: 'Failed to fetch' } };
    await expect(sutcuDavetleri('k1', false)).rejects.toBeTruthy();
  });
  it('hesap açarken görev ve kooperatif gönderilmez; sunucunun söylediği hata gösterilir', async () => {
    s.cevap = { data: { tamam: true }, error: null };
    expect(await sutcuDavetKullan('K7M4-PXRT', 'ali.sutcu', 'sifrem123', 'Ali')).toEqual({});
    expect(s.cagri[0]).toEqual(['sutcu_davet_kullan', { p_kod: 'K7M4-PXRT', p_kullanici: 'ali.sutcu', p_sifre: 'sifrem123' }]);
    s.cevap = { data: { hata: 'Bu kullanıcı adı alınmış.' }, error: null };
    expect(await sutcuDavetKullan('K7M4-PXRT', 'ali.sutcu', 'sifrem123', 'Ali')).toEqual({ hata: 'Bu kullanıcı adı alınmış.' });
  });
  it('cevap kaybolursa sonuç belirsiz sayılır; boş cevap başarı sayılmaz', async () => {
    s.cevap = { data: null, error: { message: 'TypeError: Failed to fetch', code: '' } };
    expect((await sutcuDavetKullan('K7M4-PXRT', 'ali', 'sifrem123', 'Ali')).belirsiz).toBe(true);
    s.cevap = { data: null, error: null };
    expect((await sutcuDavetKullan('K7M4-PXRT', 'ali', 'sifrem123', 'Ali')).hata).toBeTruthy();
  });
  it('deneme modu sunucuya gitmez; yenilenen davet çoğalmaz, süresi 3 gündür', async () => {
    const a = await sutcuDavetVer('demo', { ad: 'Ali Sütçü' }, true);
    const l = await sutcuDavetleri('demo', true);
    expect(l).toHaveLength(1); expect(JSON.stringify(l)).not.toContain((a as { kod: string }).kod);
    expect(Math.round((new Date(l![0].bitis).getTime() - Date.now()) / 86400000)).toBe(3);
    const b = await sutcuDavetVer('demo', { ad: 'Ali Sütçü', id: l![0].id }, true);
    expect((b as { kod: string }).kod).not.toBe((a as { kod: string }).kod);
    expect(await sutcuDavetleri('demo', true)).toHaveLength(1); expect(s.cagri).toHaveLength(0);
  });
});
