// Tanıtım sitesinin Vercel'de yalnız gerektiğinde yayınlanması (site/yayin-denetim.sh)
// izlenen-dosyalar.txt listesine dayanır. Site yeni bir dosyaya bağımlı olursa bu test uyarır.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

const izlenen = readFileSync('site/izlenen-dosyalar.txt', 'utf8')
  .split('\n')
  .map((s) => s.trim())
  .filter(Boolean);

const kapsar = (dosya: string) => izlenen.some((y) => dosya === y || dosya.startsWith(y + '/'));

describe('tanıtım sitesi yayın denetimi', () => {
  it('sitenin derlemede kullandığı her dosya izlenen listede', async () => {
    const sonuc = await build({
      entryPoints: ['site/src/olustur.tsx'],
      bundle: true,
      platform: 'node',
      format: 'esm',
      packages: 'external',
      jsx: 'automatic',
      write: false,
      metafile: true,
      logLevel: 'silent',
    });
    const eksik = Object.keys(sonuc.metafile!.inputs).filter((d) => !kapsar(d));
    expect(eksik).toEqual([]);
  });

  it('kök klasörden kopyalanan marka dosyaları izleniyor', () => {
    const olustur = readFileSync('site/src/olustur.tsx', 'utf8');
    expect(olustur).toContain("'public/brand'");
    expect(kapsar('public/brand/logo.webp')).toBe(true);
  });
});
