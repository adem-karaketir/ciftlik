/** Sürüm 5.22 – yanlış girilen süt gününü silme (gerçek kurallar: supabase/tests/sut_gunu_sil_testleri.sql) */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { sahteSunucu } from './sahteSunucu';
const s = vi.hoisted(() => ({ su: null as unknown as ReturnType<typeof sahteSunucu> }));
vi.mock('../lib/supabase', async () => { const m = await import('./sahteSunucu'); s.su ??= m.sahteSunucu(); return { supabase: s.su.istemci }; });
import { demoVeri, type Veri } from './kaynak';
import { yazici } from './yaz';
import { isoD, today } from '../lib/format';

const T = today(), t = isoD(T);
const gun = { total: 200, sold: 200, calf: 0, ext: 0, ilacli: 0, dokulen: 0, sabah: 200, aksam: null, tek: false, ilacliOnay: false, not: '' };
const veri = (): Veri => { const v = demoVeri('D'); v.isletme.id = 'f'; v.sut[t] = { ...gun }; v.tank = { ...v.tank, litre: 250 }; v.teslimatlar = []; v.inekSut = [{ hayvanId: 'a', tarih: t, sagim: 'sabah', litre: 9, ilacli: false }, { hayvanId: 'a', tarih: '2020-01-01', sagim: 'sabah', litre: 8, ilacli: false }]; return v; };
beforeEach(() => s.su.sifirla());

describe('Süt günü silme', () => {
  const demo = async (v: Veri) => { let son = v; const h = await yazici(v, (x) => { son = typeof x === 'function' ? (x as (y: Veri) => Veri)(son) : x as Veri; }, async () => undefined, null).sutSil(T, 200); return { h, son }; };
  it('deneme modu: gün ve ölçümleri silinir, tank düşer, başka günler durur', async () => {
    const { h, son } = await demo(veri());
    expect(h).toBeNull(); expect(son.sut[t]).toBeUndefined(); expect(son.tank.litre).toBe(50); expect(son.inekSut.map((x) => x.tarih)).toEqual(['2020-01-01']);
  });
  it('personel silemez, teslim edilmiş süt ve kapalı ay silinmez', async () => {
    const p = veri(); p.isletme = { ...p.isletme, rol: 'personel' }; expect((await demo(p)).h).toContain('yalnız işletme sahibi');
    const q = veri(); q.tank = { ...q.tank, litre: 100 }; const r = await demo(q); expect(r.h).toContain('teslim edilmiş'); expect(r.son.sut[t]).toBeDefined();
    const k = veri(); k.kapanislar = [{ ...k.kapanislar[0], ay: new Date(T.getFullYear(), T.getMonth(), 1), durum: 'kapali' }]; expect((await demo(k)).h).toContain('kapatılmış');
  });
  const sunucu = (gorulen: number, tazele = vi.fn(async () => undefined)) => yazici(veri(), () => undefined, tazele).sutSil(T, gorulen);
  it('sunucu: görülen miktar tutuyorsa silinir; başka telefon değiştirdiyse silinmez ve ekran yenilenir', async () => {
    s.su.gunYaz({ tarih: t, sabah_l: 180, toplam_l: 180 }); const tazele = vi.fn(async () => undefined);
    expect(await sunucu(200, tazele)).toContain('bu arada değişti'); expect(tazele).toHaveBeenCalled(); expect(s.su.gun).toHaveLength(1);
    expect(await sunucu(180)).toBeNull(); expect(s.su.gun).toHaveLength(0);
  });
  it('89. dosya çalıştırılmamışsa açıkça söyler, kayıt durur', async () => {
    s.su.ayar.kural89 = false; s.su.gunYaz({ tarih: t, toplam_l: 200 }); expect(await sunucu(200)).toContain('89. dosya'); expect(s.su.gun).toHaveLength(1);
  });
});
