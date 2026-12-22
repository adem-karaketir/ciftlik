import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { koopHata } from './koopHata';
import { hayvanYazici } from './yazHayvan';
import { hataMesaji, KAYIT_DEGISMEDI, satirDenetle, type PgHata, type YaziciBaglam } from './yazOrtak';

/** Her zincirleme çağrıya aynı sonucu veren küçük sahte sunucu */
function sahte(sonuc: { data: unknown[] | null; error: PgHata | null }) {
  const cagri: string[] = [];
  const silinen: string[] = [];
  const q: Record<string, unknown> = { then: (ok: (x: unknown) => unknown) => Promise.resolve(sonuc).then(ok) };
  for (const ad of ['update', 'delete', 'insert', 'eq', 'in', 'select']) q[ad] = () => { cagri.push(ad); return q; };
  const tazele = vi.fn(async () => {});
  const sb = { from: () => q, storage: { from: () => ({ remove: async (L: string[]) => { silinen.push(...L); return {}; } }) } };
  const veri = { benId: 'u1', ggEki: true, asiEki: true, asiTurleri: [], uyeler: [{ id: 'u1', fotoYolu: 'p.jpg' }], hayvanlar: [{ id: 'h1', fotoYolu: 'h.jpg' }], isletme: { rol: 'personel' } };
  const calistir = async (fn: () => PromiseLike<{ error: PgHata | null }>) => { const { error } = await fn(); if (error) return hataMesaji(error); await tazele(); return null; };
  const y = hayvanYazici({ veri, sb, farm: 'f1', calistir, tazele, setVeri: vi.fn(), hayvanDegistir: vi.fn(), yenidenTuret: (a: unknown) => a } as unknown as YaziciBaglam);
  return { y, cagri, silinen, tazele };
}
type Y = ReturnType<typeof sahte>['y'];
const ISLEM: [string, (y: Y) => Promise<string | null>][] = [
  ['aşı silme', (y) => y.asiSil('a1')],
  ['sürüden çıkarma', (y) => y.hayvanCikis('h1', { yasam: 'Öldü', tarih: new Date(2026, 11, 1) })],
  ['sürüye geri alma', (y) => y.hayvanGeriAl('h1')],
  ['hayvan fotoğrafını kaldırma', (y) => y.fotoKaldir('h1')],
  ['profil fotoğrafını kaldırma', (y) => y.profilFotoKaldir()],
  ['aşı türü düzeltme', (y) => y.asiTuruKaydet({ id: 't1', ad: 'Şap', hatirlatmaGun: 7, kimlere: 'hepsi', aktif: true } as never)],
];

describe('Sürüm 4.71 – 0 satır etkilenen kayıt "kaydedildi" sayılmaz', () => {
  it.each(ISLEM)('%s: 0 satırda uyarı verir, dosya silinmez', async (_ad, f) => {
    const s = sahte({ data: [], error: null });
    expect(await f(s.y)).toBe(KAYIT_DEGISMEDI);
    expect(s.silinen).toEqual([]);
    expect(s.tazele).not.toHaveBeenCalled();
  });
  it.each(ISLEM)('%s: satır etkilendiyse başarılı', async (_ad, f) => {
    const s = sahte({ data: [{ id: 'x' }], error: null });
    expect(await f(s.y)).toBeNull();
    expect(s.cagri).toContain('select');
  });
  it('asıl hata korunur; toplu işlemde eksik satır yakalanır', () => {
    const hata = { code: '42501', message: 'permission' };
    expect(satirDenetle({ data: null, error: hata }).error).toBe(hata);
    expect(satirDenetle({ data: [1], error: null }, 2).error?.message).toBe(KAYIT_DEGISMEDI);
    expect(satirDenetle({ data: [1, 2], error: null }, 2).error).toBeNull();
  });
  it('kooperatif: satır yoksa İngilizce hata değil Türkçe uyarı', () => {
    expect(koopHata({ code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned' })).toMatch(/^Kaydedilmedi\./);
  });
  it('veri katmanında her güncelleme etkilenen satırı ister (.select)', () => {
    // Bilinçli dışta: hayvan ekledikten sonraki ikincil anne bağı, silmeden önce görev bağını boşaltma (0 satır normal)
    const izinli = [/anne_id: anne, anne_metin: null/, /from\('tasks'\)\.update\(\{ animal_id: null \}\)/, /const q = u\.id \?/];
    const eksik = readdirSync('src/data').filter((f) => /\.tsx?$/.test(f) && !/\.test\./.test(f)).flatMap((f) => readFileSync('src/data/' + f, 'utf8').split('\n')
      .map((s, i, L) => (s.trimEnd().endsWith(',') ? s + L[i + 1] : s)) // iki satıra bölünmüş çağrı
      .filter((s) => /(sb|supabase)\.from\([^)]*\)\.update\(/.test(s) && !s.includes('.select(') && !izinli.some((r) => r.test(s))).map((s) => f + ': ' + s.trim()));
    expect(eksik).toEqual([]);
  });
});
