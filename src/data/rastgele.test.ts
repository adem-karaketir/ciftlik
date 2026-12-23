/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Sürüm 4.93 (öz inceleme) – rastgele denemeler (sabit tohumla, her koşuda aynı):
 *  - Süt: iki telefonun karışık değişiklikleri birleşince kimsenin kaydı sessizce kaybolmaz, onaydan sonra yeniden sorulmaz.
 *  - Ödeme: istekler kopsa, yazıldıktan sonra kopsa ya da sonradan gelse de aynı niyet tam bir kez yazılır.
 */
import { expect, it, vi } from 'vitest';
const s = vi.hoisted(() => ({ rpc: null as any }));
vi.mock('../lib/supabase', () => ({ supabase: { rpc: (...a: any[]) => s.rpc(...a) } }));
import { dosya82, mapDepo, kilitler, sahteIdb } from './sahteDepo';
import { supabaseParaKaynak } from './koopPara';
import { OncekiKayit, sonucBelirsizMi } from './tekSefer';
import { formTekMi, gunBirlestir, type SutOnceki } from '../domain/sutBirlestir';
let seed = 7; const R = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648, sec = <T,>(L: T[]) => L[Math.floor(R() * L.length)];
it('süt: sessiz kayıp yok (40.000 deneme)', () => {
  const say = { cak: 0, ok: 0 }, kotu: string[] = [];
  const V = [null, 0, 10, 20, 30];
  const gun = (): SutOnceki => { const tek = R() < .25, sb = tek ? null : sec(V), ak = tek ? null : sec(V); return { sabah: sb, aksam: ak, toplam: tek ? sec([20, 30, 40]) : (sb ?? 0) + (ak ?? 0), buzagi: sec([0, 2, 3]), harici: sec([0, 1]), dokulen: sec([0, 1]), ilacli: sec([0, 4]), tek, ilacliOnay: R() < .5, not: sec(['', 'a', 'b', 'a / b']) }; };
  for (let i = 0; i < 40000; i++) {
    const bas = R() < .2 ? null : gun();
    // öteki telefon: birkaç alan değişir
    const deg = (x: SutOnceki | null): SutOnceki => { const y = gun(); if (!x) return y; const z = { ...x }; if (R() < .4) Object.assign(z, { sabah: y.sabah, aksam: y.aksam, toplam: y.toplam, tek: y.tek }); (['buzagi', 'harici', 'dokulen', 'ilacli', 'not'] as const).forEach((k) => { if (R() < .2) (z as any)[k] = y[k]; }); return z; };
    const su = R() < .3 && bas ? bas : deg(bas);
    // benim form: açılış → isteğe bağlı değişiklik
    const tek = bas ? formTekMi(bas) : false; const f = { tek, sabah: bas?.sabah ?? 0, aksam: bas?.aksam ?? 0, toplam: bas?.toplam ?? 0 };
    const sagimDokundu = R() < .5; if (sagimDokundu) { if (R() < .2) f.tek = !f.tek; if (f.tek) f.toplam = sec([20, 30, 40]); else if (R() < .5) f.sabah = sec([0, 10, 20]); else f.aksam = sec([0, 10, 20]); }
    const benim: any = { sabah: f.tek ? null : f.sabah, aksam: f.tek ? null : f.aksam, toplam: f.tek ? f.toplam : f.sabah + f.aksam, tek: f.tek };
    (['buzagi', 'harici', 'dokulen', 'ilacli', 'not'] as const).forEach((k) => { benim[k] = R() < .2 ? gun()[k] : bas?.[k] ?? (k === 'not' ? '' : 0); }); benim.ilacliOnay = bas?.ilacliOnay ?? false;
    if (!(benim.toplam > 0) || !(su.toplam > 0) || (bas && !(bas.toplam > 0))) continue;
    const r = gunBirlestir(su, { ...benim, onceki: bas }), B: any = bas ?? { sabah: null, aksam: null, toplam: 0, buzagi: 0, harici: 0, dokulen: 0, ilacli: 0, not: '' };
    if (r.cakisma.length) { say.cak++; const son = gunBirlestir(su, { ...benim, onceki: bas, onay: r.cakisma.map((x) => x.onay) }); if (son.cakisma.length) kotu.push('onaydan sonra yine çakışma ' + JSON.stringify([bas, su, benim, son.cakisma])); continue; }
    say.ok++; const y = r.yeni as any, Z = (x: any) => x ?? 0;
    for (const k of ['buzagi', 'harici', 'dokulen', 'ilacli']) { const bekle = benim[k] === B[k] ? (su as any)[k] : benim[k]; if (y[k] !== bekle) kotu.push(k + JSON.stringify([bas, su, benim, y])); }
    if (!sagimDokundu && (y.toplam !== su.toplam || Z(y.sabah) !== Z(su.sabah) || Z(y.aksam) !== Z(su.aksam) || y.tek !== su.tek)) kotu.push('dokunulmadan değişti ' + JSON.stringify([bas, su, benim, y]));
    // başkasının değiştirdiği sağım sessizce ezilmez
    const suDeg = Z(su.sabah) !== Z(B.sabah) || Z(su.aksam) !== Z(B.aksam) || su.toplam !== B.toplam;
    if (suDeg && !f.tek && !su.tek && (su.sabah != null || su.aksam != null)) for (const k of ['sabah', 'aksam']) if (Z((su as any)[k]) !== Z(B[k]) && Z(y[k]) !== Z((su as any)[k])) kotu.push('ezildi ' + k + JSON.stringify([bas, su, benim, y]));
    if (suDeg && f.tek && (y.toplam !== su.toplam)) kotu.push('toplam ezildi ' + JSON.stringify([bas, su, benim, y]));
    if (sagimDokundu && !suDeg && !f.tek && (y.toplam !== benim.toplam)) kotu.push('benimki yazılmadı ' + JSON.stringify([bas, su, benim, y]));
    if (su.tek === false && y.tek === false && Math.abs(Z(y.sabah) + Z(y.aksam) - y.toplam) > .01 && !(y.sabah == null && y.aksam == null)) kotu.push('toplam tutmuyor ' + JSON.stringify([bas, su, benim, y]));
  }
  expect(kotu.slice(0, 3)).toEqual([]); expect(say.cak).toBeGreaterThan(1000); expect(say.ok).toBeGreaterThan(10000);
});
it('ödeme: aynı niyet tam bir kez yazılır (1.500 deneme)', async () => {
  let kotu = 0, tamam = 0, takildi = 0; const orn: string[] = [];
  for (let n = 0; n < 1500; n++) {
    const bel = new Map<string, string>(); vi.stubGlobal('localStorage', mapDepo(bel)); vi.stubGlobal('navigator', { locks: kilitler() }); vi.stubGlobal('indexedDB', sahteIdb());
    let defter = 0; const isl = new Map<string, number | null>(), hal = new Map<string, string>(), yolda: string[] = [], iz: string[] = [];
    const yazS = (id: string) => { if (isl.has(id)) return isl.get(id) === null ? { data: null, error: { code: '22023', message: 'Bu işlem numarası başka bir kayıt için kullanılmış.' }, status: 400 } : { data: 1, error: null, status: 200 }; isl.set(id, 1); defter++; return { data: 1, error: null, status: 200 }; };
    const KOP = () => sec([{ data: null, error: { code: '', message: 'Failed to fetch' }, status: 0 }, { data: null, error: { message: 'x' }, status: 502 }, { data: null, error: { code: 'PGRST003', message: 'x' }, status: 504 }, { data: null, error: { code: '57P01', message: 'x' }, status: 500 }]);
    s.rpc = dosya82(async (fn: string, a: any) => {
      if (yolda.length && R() < .5) { yazS(yolda.shift()!); iz.push('geciken'); }
      const z = R(); iz.push(fn.slice(5, 11) + z.toFixed(2));
      if (fn === 'koop_islem_sonuc') { if (z < .3) return KOP(); if (!isl.has(a.p_islem)) isl.set(a.p_islem, null); const c = isl.get(a.p_islem); if (c == null && !hal.has(a.p_islem)) hal.set(a.p_islem, crypto.randomUUID());
        return z < .45 ? KOP() : { data: { islem: a.p_islem, ...(c == null ? { durum: 'kapatildi', halef: hal.get(a.p_islem) } : { durum: 'yazildi', sonuc: c }) }, error: null, status: 200 }; }
      if (z < .15) return KOP(); if (z < .35) { yolda.push(a.p_islem); return KOP(); } if (z < .55) { yazS(a.p_islem); return KOP(); } if (z < .6) return { data: null, error: { code: '42501', message: 'x' }, status: 403 };
      return yazS(a.p_islem);
    }, (i) => typeof isl.get(i) === 'number');
    let bitti = false; for (let d = 0; d < 40 && !bitti; d++) try { await supabaseParaKaynak('k', 'm').cariEkle('odeme', '2026-12-23', '', [{ uyeId: 'u', tutar: 5 }]); bitti = true; } catch (e) { if (e instanceof OncekiKayit) { e.onayla(); bitti = true; } else sonucBelirsizMi(e); }
    yolda.splice(0).forEach(yazS);
    if (!bitti) takildi++; else if (defter !== 1) { kotu++; orn.push(iz.join(' ') + ' =' + defter); } else tamam++;
  }
  expect({ orn: orn.slice(0, 3), kotu, takildi, tamam }).toEqual({ orn: [], kotu: 0, takildi: 0, tamam: 1500 });
});
