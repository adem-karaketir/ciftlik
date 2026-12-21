/**
 * Mimari koruma testleri (Sürüm 4.47). Bir değişiklik başka yeri bozmasın diye kaynak kodun kurallarını denetler:
 * 1) Sütün birimi: ekranda süt için "kg" / "₺/kg" yazılmaz (Sürüm 4.46: süt yalnız litre, Bölüm 9).
 * 2) Katmanlar: veri (src/data) ve hesap (src/domain) katmanı sayfaları (src/pages) içe aktarmaz.
 * 3) Kuruş yuvarlama ve süt birimi tek yerde (lib/format.ts): yerel kopyası yazılmaz.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { nf, r2, SUT_BIRIM, sutYaz } from './format';

const KOK = join(__dirname, '..');
function dosyalar(dir: string): string[] {
  return readdirSync(dir).flatMap((a) => {
    const p = join(dir, a);
    if (statSync(p).isDirectory()) return dosyalar(p);
    return /\.(ts|tsx)$/.test(a) && !/\.test\./.test(a) ? [p] : [];
  });
}
const HEPSI = dosyalar(KOK).map((p) => ({ p: p.slice(KOK.length + 1), s: readFileSync(p, 'utf8') }));

describe('süt birimi (litre)', () => {
  it('sutYaz ve r2', () => {
    expect(SUT_BIRIM).toBe('L');
    expect(sutYaz(120)).toBe(nf(120) + ' L');
    expect(sutYaz(92.5)).toBe('92,5 L');
    expect(r2(1.005 * 1000) / 1000).toBeCloseTo(1.005, 3);
    expect(r2(19.256)).toBe(19.26);
  });
  it('süt satırlarında "kg" birimi yazılmaz', () => {
    // Satırda süt geçip yem/rasyon/ağırlık geçmiyorsa ve tırnak içinde " kg" / "₺/kg" / "(kg)" varsa hata
    const YEM = /yem|Yem|YEM|torba|Torba|rasyon|Rasyon|ağırlık|Ağırlık|agirlik|tartı|Tartı|besi|Besi|karkas|kesim|canlı|600 kg|kuru madde|MJ/;
    const SUT = /süt|Süt|SÜT/;
    const KG = /['"`][^'"`\n]*(\d kg\b|\} kg\b|\(kg\)|₺\/kg|₺ \/ kg|kg\/gün)[^'"`\n]*['"`]/;
    const bulunan: string[] = [];
    for (const { p, s } of HEPSI) s.split('\n').forEach((l, i) => {
      if (SUT.test(l) && !YEM.test(l) && KG.test(l)) bulunan.push(`${p}:${i + 1}`);
    });
    expect(bulunan).toEqual([]);
  });
  it('süt başına yem maliyeti kartında birim litre (Sürüm 4.49)', () => {
    // Bu kartta satırlarda "yem" geçtiği için yukarıdaki genel denetim atlıyordu ("₺21,40 / kg" kaçmıştı)
    const s = HEPSI.find((x) => x.p.endsWith('pages/YemRasyon.tsx'))!.s; // Sürüm 4.59: kart Yem.tsx'ten YemRasyon.tsx'e taşındı
    const i = s.indexOf('function SutMaliyetKarti');
    const kart = s.slice(i, s.indexOf('\n}\n', i));
    expect(i).toBeGreaterThan(0);
    expect(kart.match(/\/ kg\b|₺\/kg|₺ \/ kg/g) ?? []).toEqual([]);
  });
  it('kooperatif ekranlarında süt fiyatı "/ kg" veya "kilo başına" yazılmaz (Sürüm 4.48)', () => {
    // 4.46'da kaçan "₺21,40 / kg" ve "süt kilosu başına" gibi satırlarda "süt" kelimesi geçmiyordu; kooperatif dosyalarında her satıra bakılır
    const YEM = /yem|Yem|YEM|torba|Torba|rasyon|Rasyon|ağırlık|Ağırlık|tartı|Tartı|karkas|kesim|canlı/;
    const KG = /\} \/ kg\b|₺\/kg|₺ \/ kg|kilo başına|kilosu başına/;
    const bulunan: string[] = [];
    for (const { p, s } of HEPSI.filter(({ p }) => /(^|\/)(Koop|koop|Kooperatif)/.test(p.split('/').pop()!))) s.split('\n').forEach((l, i) => {
      if (!YEM.test(l) && !/^\s*(\/\/|\*|\/\*)/.test(l) && KG.test(l)) bulunan.push(`${p}:${i + 1}`);
    });
    expect(bulunan).toEqual([]);
  });
});

describe('katmanlar', () => {
  it('src/data ve src/domain sayfaları ve bileşenleri içe aktarmaz (sayfa → veri tek yönlü)', () => {
    // İzin: yalnız tip içe aktarımı (import type) ve React sağlayıcısının (.tsx) yükleniyor iskeleti
    const kotu = HEPSI.filter(({ p }) => /^(data|domain)\//.test(p))
      .filter(({ p, s }) => s.split('\n').some((l) => /^import (?!type )[^;]*from '\.\.\/(pages|components|layout)\//.test(l)
        && !(p.endsWith('.tsx') && /SayfaIskeleti/.test(l)))).map(({ p }) => p);
    expect(kotu).toEqual([]);
  });
  it('kuruş yuvarlaması (r2) yerel olarak yeniden yazılmaz', () => {
    const kotu = HEPSI.filter(({ p }) => p !== 'lib/format.ts')
      .filter(({ s }) => /const (r2|yuvarla) = \(n: number\) => Math\.round\(n \* 100\) \/ 100/.test(s)).map(({ p }) => p);
    expect(kotu).toEqual([]);
  });
});
