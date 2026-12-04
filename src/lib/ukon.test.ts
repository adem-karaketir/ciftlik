import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { bolgeBul, trSayi, ukonOku } from '../../api/ukon';

// UKON sayfasından alınmış gerçek tablo (03.12.2026)
const ORNEK = readFileSync(new URL('./ukon.ornek.html', import.meta.url), 'utf-8');

describe('UKON dana bıçak okuyucu', () => {
  it('rapor tarihini ve İç Anadolu dana bıçak fiyatını okur', () => {
    const r = ukonOku(ORNEK);
    expect(r.raporTarihi).toBe('2026-12-03');
    expect(r.satirlar.length).toBeGreaterThan(5);
    const ic = bolgeBul(r.satirlar, 'İç Anadolu Bölgesi');
    expect(ic?.bolge).toMatch(/^İç Anadolu/);
    expect(ic?.dana).toBeGreaterThan(50);
    expect(bolgeBul(r.satirlar, 'Ege Bölgesi')?.dana).toBe(601.7);
  });
  it('Türkçe sayı; sayı değilse null', () => {
    expect(trSayi('594,50')).toBe(594.5);
    expect(trSayi('1.594,50')).toBe(1594.5);
    expect(trSayi('-')).toBeNull();
    expect(trSayi('')).toBeNull();
  });
  it('sayfa düzeni değişirse yanlış veri yerine hata verir', () => {
    expect(() => ukonOku('<html><table><tr><td>Ege</td><td>600</td></tr></table></html>')).toThrow(/başlığı/);
    expect(() => ukonOku('<h3>Dana ve Kuzu Fiyatları (TL/KG) - 03.12.2026</h3><p>yok</p>')).toThrow();
  });
});

import { ukonYeniFiyat } from './ukon';
import { demoVeri } from '../data/kaynak';
describe('UKON fiyatının listeye eklenmesi', () => {
  const u = { kaynak: 'UKON' as const, url: '', raporTarihi: '2026-12-03', satirlar: [{ bolge: 'İç Anadolu Bölgesi', dana: 596.8 }, { bolge: 'Ege Bölgesi', dana: 601.7 }] };
  it('yeni rapor işletmenin bölgesinden eklenir; eski veya aynı rapor eklenmez', () => {
    const v = demoVeri('Test');
    const f = ukonYeniFiyat(v, u);
    expect(f).toMatchObject({ kod: 'dana', fiyat: 596.8, kaynak: 'ukon' });
    expect(f!.not).toContain('İç Anadolu Bölgesi');
    expect(ukonYeniFiyat({ ...v, fiyatlar: { ...v.fiyatlar, dana: [{ d: new Date(2026, 11, 3), p: 596.8 }] } }, u)).toBeNull();
    // Fiyat işletmenin konumundaki ilin bölgesinden alınır
    const izmir = { ...v, isletme: { ...v.isletme, konum: { ulke: 'Türkiye', il: 'İzmir' } } };
    expect(ukonYeniFiyat(izmir, u)?.fiyat).toBe(601.7);
    // Konum sonradan değiştiyse aynı rapor doğru bölgeninkiyle değiştirilir; doğru bölgeden alınmışsa dokunulmaz
    const ica = ukonYeniFiyat(v, u)!;
    expect(ukonYeniFiyat({ ...izmir, fiyatlar: { ...v.fiyatlar, dana: [{ d: ica.tarih, p: ica.fiyat, not: ica.not }] } }, u)?.fiyat).toBe(601.7);
    expect(ukonYeniFiyat({ ...v, fiyatlar: { ...v.fiyatlar, dana: [{ d: ica.tarih, p: ica.fiyat, not: ica.not }] } }, u)).toBeNull();
    // Konum yoksa varsayılan İç Anadolu
    expect(ukonYeniFiyat({ ...v, isletme: { ...v.isletme, konum: undefined } }, u)?.fiyat).toBe(596.8);
  });
});
