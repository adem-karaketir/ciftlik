import { describe, expect, it } from 'vitest';
import { ciftlikDavetMetni, merkezKutulari, type MerkezVeri } from './yonetimDurum';

const ozet = { isletme: 3, kullanici: 7, aktif_7: 2, yeni_isletme_30: 1, abonelik: { beta: 2, aktif: 1 } };
const ai: MerkezVeri['ai'] = { durum: 'acik', onayli: false, soru7: 4, hata7: 0, servisGun: 10, servisSinir: 100 };
const k = (v: MerkezVeri, id: string) => merkezKutulari(v).find((x) => x.id === id)!;

describe('yönetim ana sayfası kutuları', () => {
  it('bilgi gelmezse hiçbir kutu "iyi" demez', () => {
    expect(merkezKutulari({}).map((x) => x.durum)).toEqual(Array(6).fill('bilinmiyor'));
  });
  it('ölçülmeyen mobil ve kurulmayan yedek, her şey yolundayken de "iyi" görünmez', () => {
    const v = { ozet, ai, sorun: { acik: 0, hata: 0 } };
    expect(merkezKutulari(v).map((x) => [x.id, x.durum])).toEqual([['yazilim', 'iyi'], ['veritabani', 'dikkat'], ['yapayzeka', 'iyi'], ['mobil', 'bilinmiyor'], ['abonelik', 'iyi'], ['destek', 'iyi']]);
  });
  it('açık sorun, yazılım hatası ve süresi biten işletme dikkat ister', () => {
    const v = { ozet: { ...ozet, abonelik: { sona_erdi: 2, gecikmede: 1 } }, sorun: { acik: 3, hata: 1 } };
    expect(k(v, 'destek')).toMatchObject({ durum: 'dikkat', deger: '3 açık bildirim' });
    expect(k(v, 'yazilim').durum).toBe('dikkat');
    expect(k(v, 'abonelik')).toMatchObject({ durum: 'dikkat', deger: '3 işletme bekliyor' });
  });
  it('yapay zekâ "Herkes" ayarında olsa da onaylar yoksa yalnız yöneticiye açık yazar; hak azalınca uyarır', () => {
    expect(k({ ai }, 'yapayzeka').deger).toBe('Yalnız size açık');
    expect(k({ ai: { ...ai!, onayli: true } }, 'yapayzeka').deger).toBe('Herkese açık');
    expect(k({ ai: { ...ai!, servisGun: 80 } }, 'yapayzeka').durum).toBe('dikkat');
    expect(k({ ai: { ...ai!, hata7: 1 } }, 'yapayzeka').durum).toBe('dikkat');
  });
  it('çiftlik daveti kayıt adresini verir, isim boşken de düzgündür', () => {
    expect(ciftlikDavetMetni('', 'https://x')).toContain('Merhaba, çiftliğiniz');
    expect(ciftlikDavetMetni(' Ali ', 'https://x')).toMatch(/^Merhaba Ali, [\s\S]*https:\/\/x\/kayit/);
  });
});
