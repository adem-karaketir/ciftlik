import { describe, expect, it } from 'vitest';
import { addDays } from '../../lib/format';
import type { Hatirlatma, HatirlatmaTur } from '../hatirlatma';
import { bugununIsleri } from './bugununIsleri';

const T = new Date(2026, 11, 23);
const h = (tur: HatirlatmaTur, id: string, oncelik: 'normal' | 'acil' = 'normal', gun = 0): Hatirlatma => ({ anahtar: `${tur}:${id}`, tur, baslik: `${tur} ${id}`, aciklama: '', vade: addDays(T, gun), oncelik, hayvanId: id, hedef: '/hayvanlar/' + id });

describe('Bugünün üç işi', () => {
  it('aynı iş tek satırda toplanır, hiçbir hatırlatma sessizce kaybolmaz', () => {
    const r = bugununIsleri([h('gebelik', '1'), h('gebelik', '2'), h('gebelik', '3'), h('kizginlik', '4'), h('sutten', '5'), h('sorunlu', '6'), h('kuru', '7')], 3, T);
    expect(r.isler.map((i) => i.baslik)).toEqual(['kuru 7', 'kizginlik 4', '3 hayvanın gebelik kontrolü']); expect(r).toMatchObject({ kalan: 2, toplam: 7 }); expect(r.isler[2].hayvanIdler).toEqual(['1', '2', '3']);
  });
  it('acil iş, türü geride olsa da öne geçer; aciller arasında can güvenliği önce', () => {
    const r = bugununIsleri([h('dogum', '1', 'normal', 10), h('kupe', '2', 'acil', -5), h('yem', 'y', 'acil', 2), h('dogumSonrasi', '3', 'acil')], 3, T);
    expect(r.isler.map((i) => i.tur)).toEqual(['dogumSonrasi', 'yem', 'kupe']); expect(r.kalan).toBe(1);
  });
  it('geçen doğum tarihi nedeninde söylenir; en erken vade başta', () => { const r = bugununIsleri([h('dogum', '1', 'acil', 2), h('dogum', '2', 'acil', -4)], 3, T); expect(r.isler[0].neden).toBe('Beklenen doğum tarihi geçti.'); expect(r.isler[0].ayrinti[0].ad).toBe('dogum 2'); });
  it('sıra girdi sırasından etkilenmez; iş yoksa boş; para sözü yok', () => {
    const L = [h('yem', 'a', 'acil'), h('asi', 'b'), h('kupe', 'c'), h('gebelik', 'd')], a = bugununIsleri(L, 3, T); expect(bugununIsleri([...L].reverse(), 3, T)).toEqual(a);
    expect(bugununIsleri([], 3, T)).toEqual({ isler: [], kalan: 0, toplam: 0 }); expect(JSON.stringify(a)).not.toMatch(/₺|TL|kazan/);
  });
});
