import { describe, expect, it } from 'vitest';
import { ayKalite, kademeDurum, kuralHatasi, kuralNormal, primHesap, primTutar, VARSAYILAN_KURAL as K } from './kalite';

describe('süt kalitesi primi', () => {
  it('ay ortalaması yalnız o ayın ve o üyenin tahlillerinden; eksik değer ortalamaya girmez', () => {
    const L = [{ uyeId: 'a', tarih: '2026-11-03', yag: 3.8, shs: 200 }, { uyeId: 'a', tarih: '2026-11-17', yag: 4.0, protein: 3.4 },
      { uyeId: 'a', tarih: '2026-10-20', yag: 2.0 }, { uyeId: 'b', tarih: '2026-11-03', yag: 5 }];
    expect(ayKalite(L, 'a', '2026-11')).toEqual({ yag: 3.9, protein: 3.4, shs: 200, bakteri: undefined, adet: 2 });
    expect(ayKalite(L, 'a', '2026-09')).toBeNull();
  });
  it('yağ/protein her tam 0,1 puan için; kademeler iyi/arası/kesinti', () => {
    // yağ 3,84 → 2 adım × 0,10 = +0,20; protein 3,05 → −1 adım × 0,15 = −0,15; SHS 600 > 500 → −0,50; bakteri 30 ≤ 50 → +0,20
    const p = primHesap({ yag: 3.84, protein: 3.05, shs: 600, bakteri: 30, adet: 1 }, K);
    expect(p).toEqual({ yag: 0.2, protein: -0.15, shs: -0.5, bakteri: 0.2, toplam: -0.25 });
    expect(primHesap({ yag: 3.9, adet: 1 }, K).toplam).toBe(0.3); // kayan nokta: 3 adım, 2 değil
    expect(primHesap({ shs: 300, bakteri: 100, adet: 1 }, K).toplam).toBe(0); // sınırda kesinti yok
    expect(primTutar(-0.25, 1234.5)).toBe(-308.63);
  });
  it('kural tamamlama ve denetim', () => {
    expect(kuralNormal({ yagRef: 3.5, shs: { iyi: 200 } })).toMatchObject({ yagRef: 3.5, proteinRef: 3.2, shs: { iyi: 200, sinir: 500 } });
    expect(kuralNormal(null)).toEqual(K);
    expect(kuralHatasi(K)).toBeNull();
    expect(kuralHatasi({ ...K, shs: { ...K.shs, sinir: 100 } })).toMatch(/Somatik/);
    expect(kuralHatasi({ ...K, yagTL: -1 })).toMatch(/eksi/);
    expect(kademeDurum(600, K.shs)).toBe('kotu'); expect(kademeDurum(undefined, K.shs)).toBeUndefined();
  });
});
