import { describe, expect, it } from 'vitest';
import { demoVeri } from '../data/kaynak';
import { addDays, isoD, today } from '../lib/format';
import { beklemeAktif, etBeklemeAktif } from './hayvan';
import { dosyaMetni, veterinerDosyasi } from './veterinerDosya';

const v = demoVeri('Örnek'), T = today();
describe('veteriner dosyası', () => {
  it('her hayvanda açılır; para, teşhis, bozuk değer yazmaz; ekranla kopyalanan metin aynıdır', () => {
    for (const a of v.hayvanlar) {
      const d = veterinerDosyasi(a, v), m = dosyaMetni(d); expect(m).not.toMatch(/₺|TL\b|undefined|NaN|Invalid|null/); expect(m).toContain('teşhis içermez');
      for (const b of d.bolumler) for (const s of b.satirlar) expect(m).toContain(s);
    }
  });
  it('kayıt yoksa sıfır ya da "sağlıklı" demez, kayıt yok der', () => {
    const d = veterinerDosyasi({ ...v.hayvanlar[0], olaylar: [], tedaviler: [] }, { hayvanlar: v.hayvanlar, inekSut: [], asilar: [], tartimlar: [] });
    expect(dosyaMetni(d)).toMatch(/tedavi kaydı yok/); expect(dosyaMetni(d)).toMatch(/süt ölçümü yok/); expect(dosyaMetni(d)).not.toMatch(/sağlıklı|0 L/i);
  });
  it('bekleme süresindeki ya da tedavideki hayvan için "tedavi kaydı yok" demez', () => {
    const b = v.hayvanlar.filter((a) => a.yasam === 'Aktif' && (beklemeAktif(a, T) || etBeklemeAktif(a, T) || a.saglik === 'Tedavide')); expect(b.length).toBeGreaterThan(0);
    for (const a of b) { const m = dosyaMetni(veterinerDosyasi({ ...a, tedaviler: [] }, v)); expect(m).toMatch(/İlaç bekleme süresinde|tedavide görünüyor/); expect(m).not.toMatch(/tedavi kaydı yok/); expect(m).toMatch(/Ayrıntılı tedavi kaydı girilmemiş/); }
  });
  it('ölçülmeyen gün ortalamayı düşürmez; 90 günden eski kayıt girmez, süren bekleme girer; maliyet yazılmaz', () => {
    const a = { ...v.hayvanlar[0], tedaviler: [{ id: '1', ilac: 'Eski ilaç', baslangic: addDays(T, -200), bitis: addDays(T, -195) }, { id: '2', ilac: 'Uzun beklemeli', baslangic: addDays(T, -95), bitis: addDays(T, -94), etBitis: addDays(T, 5), maliyet: 987654 }] };
    const g = (n: number, litre: number) => ({ hayvanId: a.id, tarih: isoD(addDays(T, -n)), sagim: 'tek' as const, litre, ilacli: false }), m = dosyaMetni(veterinerDosyasi(a, { ...v, inekSut: [g(1, 20), g(3, 10), g(91, 99)] }));
    expect(m).toMatch(/günde ortalama 15(,0)? L \(2 gün ölçüldü\)/); expect(m).not.toMatch(/99|Eski ilaç|987/); expect(m).toMatch(/Uzun beklemeli.*et bekleme sonu/);
  });
  it('elle yazılan not istenmedikçe metne girmez, kaç not olduğu bilinir', () => {
    const a = { ...v.hayvanlar[0], tedaviler: [{ id: '1', ilac: 'X', baslangic: addDays(T, -3), notlar: 'Veteriner Ahmet 450 lira aldı' }], olaylar: [{ olay: 'kizginlik' as const, tarih: addDays(T, -5), notlar: 'komşu gördü' }] }, d = veterinerDosyasi(a, v);
    expect(d.notSayi).toBe(2); expect(dosyaMetni(d)).not.toMatch(/Ahmet|450|komşu/); expect(dosyaMetni(veterinerDosyasi(a, v, true))).toMatch(/Ahmet[\s\S]*komşu/);
  });
  it('aşı notu da sayılır ve gizlenir', () => { const a = { ...v.hayvanlar[0], tedaviler: [], olaylar: [] }, w = { ...v, tartimlar: [], asilar: [{ id: 's', hayvanId: a.id, ad: 'Şap', tarih: addDays(T, -9), notlar: 'Ayşe yaptı' }] }; expect(veterinerDosyasi(a, w).notSayi).toBe(1); expect(dosyaMetni(veterinerDosyasi(a, w))).not.toMatch(/Ayşe/); expect(dosyaMetni(veterinerDosyasi(a, w, true))).toMatch(/Ayşe/); });
  it('bir sağımı eksik gün günlük ortalama sayılmaz', () => { const a = v.hayvanlar[0], k = (n: number, sagim: 'sabah' | 'aksam', litre: number) => ({ hayvanId: a.id, tarih: isoD(addDays(T, -n)), sagim, litre, ilacli: false }), m = dosyaMetni(veterinerDosyasi(a, { ...v, inekSut: [k(1, 'sabah', 12), k(2, 'sabah', 12), k(2, 'aksam', 10)] })); expect(m).toMatch(/ortalama 22(,0)? L \(1 gün/); expect(m).toMatch(/Bir sağımı eksik 1 gün/); });
});
