import { beforeEach, describe, expect, it, vi } from 'vitest';
const s = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('../lib/supabase', () => ({ supabase: { rpc: s.rpc } }));
import { dosya82, kilitler, mapDepo } from './sahteDepo';
import { paraHata, supabaseParaKaynak } from './koopPara';
import { OncekiKayit, sonucBelirsizMi } from './tekSefer';
import { koopBilgisiGetir, koopBilgisiYenile } from './koopKaynak';

const bellek = new Map<string, string>();
beforeEach(() => { bellek.clear(); s.rpc.mockReset(); vi.useRealTimers();
  vi.stubGlobal('localStorage', mapDepo(bellek)); vi.stubGlobal('navigator', { locks: kilitler() }); });

type Cevap = { data: unknown; error: unknown; status?: number };
const KOPUK: Cevap = { data: null, error: { code: '', message: 'TypeError: Failed to fetch' }, status: 0 };
/** 75, 76 ve 78. dosyanın davranışı (d78 kapalıyken sonucu söyleyen işlev yoktur). sonra: ödeme YAZILDIKTAN sonra dönen cevap; once: yazılmadan dönen cevap; sor: sorgunun cevabı (birer kez) */
function sunucu() {
  const defter: number[] = [], islem = new Map<string, number | null>(), halef = new Map<string, string>();
  const d = { sonra: null as Cevap | null, once: null as Cevap | null, sor: null as Cevap | null, d75: true, d78: true, d82: false, no: [] as string[] };
  const al = (k: 'sonra' | 'once' | 'sor') => { const x = d[k]; d[k] = null; return x; };
  const yok = (fn: string): Cevap => ({ data: null, error: { code: 'PGRST202', message: `Could not find the function public.${fn}` }, status: 404 });
  s.rpc.mockImplementation(dosya82(async (fn: string, a: { p_islem: string; p_satirlar: { tutar: number }[] }): Promise<Cevap> => {
    if (fn === 'koop_islem_sonuc') {
      const c = al('sor'); if (c) return c; if (!d.d78) return yok(fn);
      if (!islem.has(a.p_islem)) islem.set(a.p_islem, null);
      const n = islem.get(a.p_islem); if (n == null && !halef.has(a.p_islem)) halef.set(a.p_islem, crypto.randomUUID());
      return { data: { islem: a.p_islem, ...(n == null ? { durum: 'kapatildi', halef: halef.get(a.p_islem) } : { durum: 'yazildi', sonuc: n }) }, error: null, status: 200 };
    }
    if (fn === 'koop_cari_ekle_tek') {
      if (!d.d75) return yok(fn);
      d.no.push(a.p_islem); const c = al('once'); if (c) return c;
      if (islem.get(a.p_islem) === null) return { data: null, error: { code: '22023', message: 'Bu işlem numarası başka bir kayıt için kullanılmış.' }, status: 400 };
      if (!islem.has(a.p_islem)) { defter.push(...a.p_satirlar.map((x) => x.tutar)); islem.set(a.p_islem, a.p_satirlar.length); }
    } else defter.push(...a.p_satirlar.map((x) => x.tutar));
    return al('sonra') ?? { data: a.p_satirlar.length, error: null, status: 200 };
  }, (i) => typeof islem.get(i) === 'number', () => d.d82));
  return { defter, islem, d };
}
const ode = (satir: [string, number][] = [['u1', 500]], aciklama = 'Kasım ödemesi', kim = 'm1', tarih = '2026-12-23') => supabaseParaKaynak('k1', kim).cariEkle('odeme', tarih, aciklama, satir.map(([uyeId, tutar]) => ({ uyeId, tutar })));
const hata = (p: Promise<unknown>) => p.then(() => null, (e) => e);

describe('Ö1 · sonucu kesin olmayan ödeme ikinci kez yazılmaz (Sürüm 4.93)', () => {
  const BELIRSIZ: [string, Cevap][] = [
    ['bağlantı koptu', KOPUK], ['503', { data: null, error: { message: 'Service Unavailable' }, status: 503 }], ['500', { data: null, error: { message: 'Internal Server Error' }, status: 500 }],
    ['yarım cevap', { data: null, error: { message: 'Unexpected end of JSON input' }, status: 200 }], ['zaman aşımı', { data: null, error: { code: 'ETIMEDOUT', message: 'upstream timeout' }, status: 504 }],
    ['istek iptal', { data: null, error: { code: 'ABORT_ERR', message: 'aborted' } }], ['veritabanı bağlantısı koptu', { data: null, error: { code: '57P01', message: 'terminating connection' }, status: 500 }],
  ];
  for (const [ad, c] of BELIRSIZ) it(`[hata tekrarı] yazıldı ama cevap: ${ad}`, async () => {
    const { defter, d } = sunucu(); d.sonra = c;
    const e = await hata(ode()); expect(paraHata(e)).toMatch(/kayıt yazılmış olabilir/); expect(sonucBelirsizMi(e)).toBe(true);
    expect(await hata(ode())).toBeInstanceOf(OncekiKayit); // önceki yazılmış: kullanıcıya sorulur
    expect(defter).toEqual([500]);
  });
  it('[hata tekrarı] yazılmadan kopmuşsa numara kapanır, yeni kayıt yazılır; geciken eski istek artık yazamaz', async () => {
    const { defter, d } = sunucu(); d.once = KOPUK; await hata(ode()); await expect(ode()).resolves.toBe(1); expect(defter).toEqual([500]);
    const r = await s.rpc('koop_cari_ekle_tek', { p_islem: d.no[0], p_satirlar: [{ tutar: 500 }] }); expect(r.error.code).toBe('22023'); expect(defter).toEqual([500]);
  });
  it('[hata tekrarı] belirsizlikten sonra gelen ret numarayı düşürmez: önceki ödeme yine sorulur', async () => {
    const { defter, d } = sunucu(); d.sonra = KOPUK; await hata(ode());
    d.sor = { data: null, error: { code: '42501', message: 'yetki yok' }, status: 403 }; d.once = { data: null, error: { code: '42501', message: 'yetki yok' }, status: 403 };
    expect(await hata(ode())).toMatchObject({ code: '42501' });
    expect(await hata(ode())).toBeInstanceOf(OncekiKayit); expect(defter).toEqual([500]);
  });
  it('[hata tekrarı] sonuç öğrenilemezse (internet yok) yeni ödeme hiç gönderilmez', async () => {
    const { defter, d } = sunucu(); d.sonra = KOPUK; await hata(ode()); d.sor = KOPUK;
    expect(paraHata(await hata(ode()))).toMatch(/bu kayıt gönderilmedi/); expect(d.no).toHaveLength(1); expect(defter).toEqual([500]);
  });
  it('kesin ret (22023) iz bırakmaz', async () => { const { d } = sunucu(); d.once = { data: null, error: { code: '22023', message: 'Tutarı yazın.' }, status: 400 }; await expect(ode()).rejects.toMatchObject({ message: 'Tutarı yazın.' }); expect(bellek.size).toBe(0); });
});

describe('Ö2 · aynı ödeme her durumda tanınır, bilerek ikinci ödeme engellenmez (Sürüm 4.93)', () => {
  const kopar = async () => { const x = sunucu(); x.d.sonra = KOPUK; await hata(ode([['u1', 500], ['u2', 300]])); return x; };
  it('[hata tekrarı] üye sırası ve açıklama boşluğu değişse de önceki ödeme sorulur', async () => { const { defter } = await kopar(); expect(await hata(ode([['u2', 300], ['u1', 500]], ' Kasım  ödemesi'))).toBeInstanceOf(OncekiKayit); expect(defter).toEqual([500, 300]); });
  it('[hata tekrarı] üç günden sonra da sorulur', async () => {
    const { defter } = await kopar(); vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(Date.now() + 10 * 86400_000);
    expect(await hata(ode([['u1', 500], ['u2', 300]]))).toBeInstanceOf(OncekiKayit); expect(defter).toEqual([500, 300]);
  });
  it('[hata tekrarı] kullanıcı "ayrı kayıt" derse ikinci aynı ödeme gerçekten yazılır', async () => {
    const { defter, d } = sunucu(); d.sonra = KOPUK; await hata(ode()); const e = await hata(ode()); expect(e).toBeInstanceOf(OncekiKayit); e.onayla();
    await expect(ode()).resolves.toBe(1); expect(defter).toEqual([500, 500]);
  });
  it('[hata tekrarı] soru yanıtlanmadan uygulama kapanırsa bir sonraki kayıtta yeniden sorulur', async () => { const { defter } = await kopar(); await hata(ode([['u1', 500], ['u2', 300]])); expect(await hata(ode([['u1', 9]]))).toBeInstanceOf(OncekiKayit); expect(defter).toEqual([500, 300]); });
  it('aynı telefondaki başka yönetici, öncekinin işlemini görmez ve kapatmaz', async () => { const { d } = await kopar(); await expect(ode([['u1', 500]], 'x', 'm2')).resolves.toBe(1); expect(d.no).toHaveLength(2); expect(bellek.get(`agrovia_islem_m1_k1#${d.no[0]}`)).not.toContain('bitti'); expect([...bellek.keys()]).toEqual([`agrovia_islem_m1_k1#${d.no[0]}`, `agrovia_islem_m2_k1#${d.no[1]}`]); });
  it('telefonda üye ve tutar bilgisi tutulmaz', async () => { await kopar(); const x = [...bellek.values()].join().replace(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/g, '').replace(/"zaman":\d{13}/g, ''); /* rastgele numara ve saatte tesadüfen 500 geçebilir */ expect(x).toContain('Ödeme, 2 üye'); expect(x).not.toMatch(/500|u1|Kasım/); });
  it('telefonun belleği kapalıysa sayfa açıkken yine tanınır ve kullanıcı uyarılır', async () => {
    vi.stubGlobal('localStorage', mapDepo(new Map(), { setItem: () => { throw new Error('kapalı'); } }));
    const { defter, d } = sunucu(); const ilk = await hata(ode(undefined, 'a', 'm3')); expect(ilk).toBeInstanceOf(OncekiKayit); expect(defter).toEqual([]); (ilk as OncekiKayit).onayla(); // 5.1: iz tutulamıyorsa göndermeden önce sorulur
    d.sonra = KOPUK; expect(paraHata(await hata(ode(undefined, 'a', 'm3')))).toMatch(/kaydı hatırlayamıyor/);
    expect(await hata(ode(undefined, 'a', 'm3'))).toBeInstanceOf(OncekiKayit); expect(defter).toEqual([500]);
  });
  it('istek giderken sayfa kapanırsa numara telefonda kalmıştır', async () => { sunucu(); s.rpc.mockImplementation(() => new Promise(() => undefined)); void ode(); await Promise.resolve(); await Promise.resolve(); expect([...bellek.values()].join()).toMatch(/"id":"[0-9a-f-]{36}"/); });
});

describe('veritabanı dosyaları henüz çalıştırılmamışken', () => {
  it('[hata tekrarı] 75 yokken eski işlevle çalışır; belirsiz kalırsa yeniden denemede kullanıcıya sorulur', async () => {
    const { defter, d } = sunucu(); d.d75 = d.d78 = false; await expect(ode()).resolves.toBe(1);
    d.sonra = KOPUK; await hata(ode([['u1', 700]])); expect(await hata(ode([['u1', 700]]))).toMatchObject({ bilinmeyen: [{ numarasiz: true }] }); expect(defter).toEqual([500, 700]);
  });
  it('yalnız 78 yokken de önceki belirsiz ödeme sorulmadan ikinci kez yazılmaz', async () => { const { defter, d } = sunucu(); d.d78 = false; d.sonra = KOPUK; await hata(ode()); expect(await hata(ode())).toMatchObject({ yazilmis: [], bilinmeyen: [{}] }); expect(defter).toEqual([500]); });
  it('[hata tekrarı] başka bir şeyin eksikliği (genel şema hatası) eski işleve geçirmez', async () => {
    const { d, defter } = sunucu(); d.once = { data: null, error: { code: '42883', message: 'function digest(text) does not exist' }, status: 404 };
    expect(await hata(ode())).toMatchObject({ code: '42883' }); expect(defter).toEqual([]);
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
  it('[hata tekrarı] geç gelen eski cevap yeni rolü ezmez (Sürüm 5.10)', async () => {
    let eski!: (x: unknown) => void; s.rpc.mockReturnValueOnce(new Promise((c) => { eski = c; })); const ilk = koopBilgisiGetir('u9');
    s.rpc.mockResolvedValue({ data: { id: 'k1', ad: 'K', rol: 'personel' }, error: null }); expect((await koopBilgisiYenile('u9'))?.rol).toBe('personel');
    eski(KOOP); expect((await ilk)?.rol).toBe('personel'); expect((await koopBilgisiGetir('u9'))?.rol).toBe('personel');
  });
  it('kooperatif eki kurulu değilse çiftçidir', async () => { s.rpc.mockResolvedValue({ data: null, error: { code: 'PGRST202', message: 'yok' } }); expect(await koopBilgisiGetir('u3')).toBeNull(); });
});

describe('Bozulmuş işlem izi (Sürüm 4.93, öz inceleme)', () => {
  const K = 'agrovia_islem_m1_k1';
  for (const [ad, ham] of [['okunamayan metin', '[{"id":"yar'], ['numarasız satır', '[{"tanim":"Ödeme, 1 üye"}]'], ['geçersiz numara', '[{"id":"x","zaman":1,"tanim":"Ödeme, 1 üye"}]']] as const)
    it(`${ad}: sessizce atılmaz, sorulur; yanıttan sonra ödeme kilitli kalmaz`, async () => {
      const { defter, d } = sunucu(); d.sor = { data: null, error: { code: '22P02', message: 'invalid input syntax for type uuid' }, status: 400 };
      bellek.set(K, ham);
      const e = await hata(ode()); expect(e).toBeInstanceOf(OncekiKayit); expect(e.bilinmeyen).toHaveLength(1); expect(defter).toEqual([]);
      e.onayla(); await expect(ode()).resolves.toBe(1); expect(defter).toEqual([500]); expect(bellek.has(K)).toBe(false);
    });
  it('sağlam iz ile bozuk iz birlikteyse ikisi de sonuçlanır', async () => {
    const { defter } = sunucu(); bellek.set(K, JSON.stringify([{ tanim: 'A' }, { id: '00000000-0000-4000-8000-000000000001', zaman: 1, tanim: 'B' }]));
    const e = await hata(ode()); expect(e.bilinmeyen).toHaveLength(1); e.onayla(); await expect(ode()).resolves.toBe(1); expect(defter).toEqual([500]); expect(bellek.has(K)).toBe(false);
  });
});
