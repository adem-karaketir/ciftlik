import { beforeEach, describe, expect, it } from 'vitest';
import { mapDepo } from '../data/sahteDepo';
import { cikisBitsin, cikisTamamla, cikisYarim } from './cikis';
import { KOPYA_GUN, kopyaGecerli } from './kopya';

const depo = new Map<string, string>();
beforeEach(() => {
  depo.clear();
  (globalThis as { localStorage?: unknown }).localStorage = mapDepo(depo);
});
/** Supabase istemcisinin davranışı: 'global' sunucuya ulaşamazsa oturum yerinde kalır, 'local' her durumda siler */
const istemci = (internet: boolean, patlar = false) => {
  const d = { oturum: true, cagri: [] as string[] };
  return { d, auth: { signOut: async (o?: { scope: 'global' | 'local' }) => {
    const s = o?.scope ?? 'global'; d.cagri.push(s); await Promise.resolve();
    if (s === 'local') { d.oturum = false; return { error: null }; }
    if (internet) { d.oturum = false; return { error: null }; }
    if (patlar) throw new Error('ağ');
    return { error: { name: 'AuthRetryableFetchError' } };
  } } };
};

describe('çıkış (Sürüm 4.94)', () => {
  it('internet varken bütün cihazlardan çıkar', async () => { const { d, auth } = istemci(true); await cikisTamamla(auth); expect(d).toEqual({ oturum: false, cagri: ['global'] }); expect(cikisYarim()).toBe(false); });
  it('internet yokken bu telefondaki oturum yine silinir', async () => { for (const p of [false, true]) { const { d, auth } = istemci(false, p); await cikisTamamla(auth); expect(d.oturum).toBe(false); expect(cikisYarim()).toBe(false); } });
  it('çıkış sürerken işaret durur; uygulama kapanırsa açılışta tamamlanır; yeni giriş bekletilir', async () => {
    const { d, auth } = istemci(false); const p = cikisTamamla(auth); expect(cikisYarim()).toBe(true);
    let bitti = false; void p.then(() => { bitti = true; }); await cikisBitsin(); await Promise.resolve(); expect(bitti).toBe(true); expect(d.oturum).toBe(false);
    depo.set('agrovia_cikis', '1'); const y = istemci(false); await cikisTamamla(y.auth, 'local'); expect(y.d.cagri).toEqual(['local']); expect(cikisYarim()).toBe(false);
  });
});

describe('Sürüm 4.98: işaret, oturum gerçekten silinince kalkar', () => {
  const bozuk = { signOut: async () => ({ error: { name: 'AuthUnknownError' } }) }, OTURUM = 'sb-x-auth-token';
  it('[hata tekrarı] Supabase iki yoldan da silemezse kayıtlı oturum doğrudan silinir', async () => { depo.set(OTURUM, '{}'); depo.set(OTURUM + '.0', '{}'); await cikisTamamla(bozuk); expect([...depo.keys()]).toEqual([]); });
  it('[hata tekrarı] oturum hiç silinemiyorsa işaret durur: eski oturum açılmaz', async () => {
    depo.set(OTURUM, '{}'); (globalThis as { localStorage?: unknown }).localStorage = mapDepo(depo, { removeItem: (k: string) => { if (k !== OTURUM) depo.delete(k); } }); await cikisTamamla(bozuk); expect(depo.has(OTURUM)).toBe(true); expect(cikisYarim()).toBe(true);
  });
});

it(`telefondaki kopya ${KOPYA_GUN} gün geçerlidir; saati ileri alınmış kopya açılmaz`, () => {
  const g = 86_400_000, T = Date.UTC(2026, 11, 23);
  expect(kopyaGecerli(T - 30 * g, T)).toBe(true); expect(kopyaGecerli(T - 30 * g - 1, T)).toBe(false);
  expect(kopyaGecerli(T + g, T)).toBe(true); expect(kopyaGecerli(T + 2 * g, T)).toBe(false); expect(kopyaGecerli(NaN, T)).toBe(false);
});
