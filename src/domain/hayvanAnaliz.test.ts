import { describe, expect, it } from 'vitest';
import { dogumTakvimi, laktasyonNoktalari, ozetRakamlar, sutSiralamasi, suruBuyuklugu, suruYapisi, uremeDagilimi, widgetListesi, yasDagilimi, VARSAYILAN_WIDGET } from './hayvanAnaliz';
import type { Hayvan } from './types';
import type { InekSut } from './inekSut';
import { addDays, isoD } from '../lib/format';

const T = new Date(2026, 11, 5);
let n = 0;
const H = (o: Partial<Hayvan>): Hayvan => ({ id: 'h' + ++n, kupe: 'TR' + n, isim: 'H' + n, cins: 'D', dob: new Date(2020, 0, 1), irk: 'Holstein', yasam: 'Aktif', saglik: 'Sağlıklı', foto: '', isDemo: false, ...o } as Hayvan);

describe('hayvan analizi', () => {
  it('widget seçimi: varsayılan, bilinmeyen ve tekrar atılır, boş seçim korunur', () => {
    expect(widgetListesi(undefined)).toEqual(VARSAYILAN_WIDGET);
    expect(widgetListesi('irk,xx,yapi,irk')).toEqual(['irk', 'yapi']);
    expect(widgetListesi('')).toEqual([]);
  });
  it('sürü yapısı, üreme dağılımı ve doğum takvimi', () => {
    const L = [
      H({ sonDogum: addDays(T, -100), lakt: 'Sağmal', ureme: { d: 'gebe', t: addDays(T, -250), n: 2 } }),
      H({ sonDogum: addDays(T, -300), lakt: 'Kuru', ureme: { d: 'bos', n: 3, sorunlu: true } }),
      H({ sonDogum: addDays(T, -30), lakt: 'Sağmal', ureme: { d: 'dinlen' } }),
      H({ dob: addDays(T, -60) }),
      H({ yasam: 'Satıldı' as Hayvan['yasam'] }),
    ];
    expect(suruYapisi(L, T).map((x) => x.n)).toEqual([2, 1, 0, 0, 0, 1]);
    expect(uremeDagilimi(L, T)).toEqual({ Gebe: 1, Tohumlandı: 0, Dinlenmede: 1, Boş: 0, Sorunlu: 1 });
    const D = dogumTakvimi(L, T);
    expect(D).toHaveLength(6);
    expect(D.reduce((s, x) => s + x.hayvanlar.length, 0)).toBe(1);
    expect(D[1].hayvanlar[0].a.id).toBe(L[0].id); // 250. gün → 33 gün sonra, Ocak
    const o = ozetRakamlar(L, { [isoD(addDays(T, -1))]: { total: 60, sold: 55, calf: 5 } } as never, T);
    expect(o).toMatchObject({ aktif: 4, sagmal: 2, kuru: 1, tohumBasina: 2, aralik: null, sagmalBasiSut: 30 });
    expect(o.gebelikOrani).toBeCloseTo(1 / 3);
  });
  it('laktasyon: beklenenin çok altındaki inek işaretlenir; süt sıralaması', () => {
    const a = H({ sonDogum: addDays(T, -60), lakt: 'Sağmal' }), b = H({ sonDogum: addDays(T, -60), lakt: 'Sağmal' }), c = H({ sonDogum: addDays(T, -60), lakt: 'Sağmal' });
    const K: InekSut[] = [];
    for (let i = 1; i <= 3; i++) for (const [h, l] of [[a, 30], [b, 30], [c, 12]] as [Hayvan, number][]) K.push({ hayvanId: h.id, tarih: isoD(addDays(T, -i)), sagim: 'sabah', litre: l, ilacli: false });
    const L = laktasyonNoktalari([a, b, c], K, T);
    expect(L.noktalar.map((x) => x.dusuk)).toEqual([false, false, true]);
    expect(sutSiralamasi([a, b, c], K, T).map((x) => x.a.id)).toEqual([a.id, b.id, c.id]);
  });
  it('yaş dağılımı ve sürü büyüklüğü (giren/çıkan)', () => {
    const L = [H({ dob: addDays(T, -30) }), H({ dob: addDays(T, -400) }), H({ dob: new Date(2018, 0, 1), yasam: 'Satıldı' as Hayvan['yasam'], cikis: { tarih: new Date(2026, 9, 10) } })];
    expect(yasDagilimi(L, T)).toEqual([1, 0, 1, 0, 0, 0]);
    const S = suruBuyuklugu(L, T);
    expect(S).toHaveLength(12);
    expect(S[9]).toMatchObject({ cikan: 1, toplam: 1 }); // Ekim: satılan çıktı, buzağı henüz doğmadı
    expect(S[8].toplam).toBe(2);
    expect(S[10].giren).toBe(1); // Kasım doğumu
  });
});
