import { describe, expect, it } from 'vitest';
import { ORNEK_RASYON, ornekBesin, ornegiEsle, sanalAnahtar } from './ornekRasyon';
import type { Yem } from './types';

describe('örnek rasyonlar', () => {
  it('her yem tablo anahtarıyla doğru eşlenir', () => {
    for (const o of ORNEK_RASYON) for (const x of o.kalem) expect(sanalAnahtar(x.k)).toBe(x.k);
  });
  it.each(ORNEK_RASYON.map((o) => [o.id, o] as const))('%s önerilen aralıklarda', (_, o) => {
    const b = ornekBesin(o);
    expect(b.bilinmeyen).toEqual([]);
    expect(b.durum).toEqual({ km: 'uygun', nel: 'uygun', hp: 'uygun', kaba: 'uygun', ndf: 'uygun' });
    // Sürüm 4.57: örnek rasyonlar kalsiyum, fosfor ve oranda da uygun; mineral takviyesi gerekmez
    expect(b.mineral.durum).toEqual({ ca: 'uygun', p: 'uygun', oran: 'uygun' });
    expect(b.mineral.takviye).toEqual({ kirecG: 0, dcpG: 0 });
  });
  it('işletme yemlerine eşler, benzerini kullanır, eksiği söyler', () => {
    const y = (id: string, ad: string, grup: string): Yem => ({ id, ad, grup, kg: 0, ortKgFiyat: 1 });
    const e = ornegiEsle(ORNEK_RASYON.find((o) => o.id === 'sagmal-silaj')!, [y('a', 'Süt yemi 19', 'Süt yemi'), y('b', 'Çayır otu', 'Kuru ot / yonca'), y('c', 'Buğday samanı', 'Saman'), y('d', 'Buğday kırma', 'Diğer')]);
    expect(e.kalem).toEqual({ a: 7, b: 4.5, c: 1, d: 1.5 });
    expect(e.yerine.map((x) => x.yem)).toEqual(['Çayır otu', 'Buğday kırma']);
    expect(e.eksik).toEqual(['Mısır silajı']);
  });
});
