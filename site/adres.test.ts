/**
 * Sürüm 4.95: uygulama ve site adresi beş ayrı yerde geçer (uygulama, tanıtım sitesi, yönlendirmeler, Android kabuğu, hata sayfası).
 * Adres değişirken biri unutulursa bu test düşer. Android paket kimliği değişirse kurulu uygulamalar güncellenemez; o da sabittir.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SITE, UYGULAMA, UYGULAMA_AD } from './src/ayar';
import { UYGULAMA_ALAN } from '../src/lib/adres';

const KOK = join(import.meta.dirname, '..');
const oku = (p: string) => readFileSync(join(KOK, p), 'utf8');
const dosyalar = (d: string): string[] => readdirSync(join(KOK, d)).flatMap((a) => {
  const p = `${d}/${a}`;
  return statSync(join(KOK, p)).isDirectory() ? dosyalar(p) : /\.tsx?$/.test(a) && !a.includes('.test.') ? [p] : [];
});

describe('adresler birbirini tutar', () => {
  it('uygulama, site ve Android kabuğu aynı uygulama adresini kullanır', () => {
    expect(UYGULAMA_AD).toBe(UYGULAMA_ALAN);
    expect(JSON.parse(oku('mobil/capacitor.config.json')).server.url).toBe(UYGULAMA);
    expect(oku('mobil/www/hata.html')).toContain(`'${UYGULAMA}/'`);
  });
  it('site ve uygulama aynı alan adındadır, ikisi de https', () => {
    expect(new URL(UYGULAMA).protocol + new URL(SITE).protocol).toBe('https:https:');
    expect(new URL(SITE).hostname.replace(/^www\./, '')).toBe(new URL(UYGULAMA).hostname.replace(/^app\./, ''));
  });
  it('Android paket kimliği değişmez', () => {
    expect(JSON.parse(oku('mobil/capacitor.config.json')).appId).toBe('tr.com.agrovia.app');
    expect(oku('mobil/android/app/build.gradle')).toContain('applicationId "tr.com.agrovia.app"');
  });
  it('adres koda elle yazılmaz; yalnız ayar dosyalarında durur', () => {
    const izinli = new Set(['src/lib/adres.ts', 'site/src/ayar.ts']);
    const bulunan = [...dosyalar('src'), ...dosyalar('site/src')].filter((p) => !izinli.has(p) && oku(p).includes(UYGULAMA_ALAN));
    expect(bulunan).toEqual([]);
  });
});
