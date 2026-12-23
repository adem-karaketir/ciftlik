import { beforeEach, describe, expect, it, vi } from 'vitest';
const s = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('../lib/supabase', () => ({ supabase: { rpc: s.rpc } }));
import { paraHata, supabaseParaKaynak } from './koopPara';
import { sonucBelirsizMi, tekSefer } from './tekSefer';
import { koopBilgisiGetir, koopBilgisiYenile } from './koopKaynak';

const bellek = new Map<string, string>();
beforeEach(() => { bellek.clear(); s.rpc.mockReset();
  vi.stubGlobal('localStorage', { getItem: (k: string) => bellek.get(k) ?? null, setItem: (k: string, v: string) => void bellek.set(k, v), removeItem: (k: string) => void bellek.delete(k) }); });

/** 75. dosyadaki koop_cari_ekle_tek davranışı; cevap: false → yazar ama cevap kaybolur */
function sunucu() {
  const defter: number[] = [], islem = new Map<string, number>(), d = { cevap: true, yeni: true };
  s.rpc.mockImplementation(async (fn: string, a: { p_islem?: string; p_satirlar: { tutar: number }[] }) => {
    if (fn === 'koop_cari_ekle_tek' && !d.yeni) return { data: null, error: { code: 'PGRST202', message: 'Could not find the function' } };
    if (!a.p_islem || !islem.has(a.p_islem)) { defter.push(...a.p_satirlar.map((x) => x.tutar)); if (a.p_islem) islem.set(a.p_islem, a.p_satirlar.length); }
    return d.cevap ? { data: a.p_satirlar.length, error: null } : { data: null, error: { code: '', message: 'TypeError: Failed to fetch' } };
  });
  return { defter, d };
}
const ode = (tutar = 500) => supabaseParaKaynak('k1').cariEkle('odeme', '2026-12-23', 'Kasım ödemesi', [{ uyeId: 'u1', tutar }]);

describe('çift ödeme (Sürüm 4.92)', () => {
  it('[hata tekrarı] cevap kaybolunca yeniden Kaydet: ödeme bir kez yazılır', async () => {
    const { defter, d } = sunucu(); d.cevap = false;
    const e = await ode().catch((x) => x);
    expect(paraHata(e)).toMatch(/kayıt yazılmış olabilir/); expect(sonucBelirsizMi(e)).toBe(true);
    d.cevap = true; await expect(ode()).resolves.toBe(1);
    expect(defter).toEqual([500]);
  });
  it('bilerek girilen ikinci aynı ödeme ve farklı tutar ayrı kayıttır', async () => {
    const { defter } = sunucu(); await ode(); await ode(); await ode(600); expect(defter).toEqual([500, 500, 600]);
  });
  it('75. dosya yokken eski işlevle çalışır', async () => { const { defter, d } = sunucu(); d.yeni = false; await expect(ode()).resolves.toBe(1); expect(defter).toEqual([500]); });
  it('kesin ret numarayı bırakır; telefonda tutar bilgisi tutulmaz', async () => {
    s.rpc.mockResolvedValue({ data: null, error: { code: '22023', message: 'Tutarı yazın.' } });
    await expect(ode()).rejects.toMatchObject({ message: 'Tutarı yazın.' }); expect(bellek.size).toBe(0);
    const no: string[] = [];
    await tekSefer('cari', 'gizli-500', async (i) => { no.push(i); expect([...bellek.entries()].join()).not.toContain('gizli'); });
    expect(no[0]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});

describe('kooperatif bilgisi sunucu hatasında (Sürüm 4.92)', () => {
  const HATA = { data: null, error: { code: '57014', message: 'canceling statement due to statement timeout' } }, KOOP = { data: { id: 'k1', ad: 'K', rol: 'yonetici' }, error: null };
  it('[hata tekrarı] yönetici çiftçi sayılmaz; hata önbelleğe yazılmaz', async () => {
    s.rpc.mockResolvedValue(KOOP); expect((await koopBilgisiGetir('u1'))?.id).toBe('k1');
    s.rpc.mockResolvedValue(HATA); expect((await koopBilgisiYenile('u1'))?.id).toBe('k1');
    s.rpc.mockResolvedValue(HATA); expect(await koopBilgisiGetir('u2')).toBeNull();
    s.rpc.mockResolvedValue(KOOP); expect((await koopBilgisiGetir('u2'))?.id).toBe('k1');
  });
  it('kooperatif eki kurulu değilse çiftçidir', async () => { s.rpc.mockResolvedValue({ data: null, error: { code: 'PGRST202', message: 'yok' } }); expect(await koopBilgisiGetir('u3')).toBeNull(); });
});
