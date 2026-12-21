import { describe, expect, it } from 'vitest';
import { bildirimPlani, PLAN_GUN, PLAN_SONU } from './bildirimPlan';
import type { Hatirlatma } from './hatirlatma';
import { isoD } from '../lib/format';

const T = new Date(2026, 11, 15);
const h = (anahtar: string, oncelik: 'normal' | 'acil' = 'normal', hedef = '/hayvanlar/' + anahtar): Hatirlatma =>
  ({ anahtar, tur: 'dogum', baslik: 'İş ' + anahtar, aciklama: '', vade: T, oncelik, hedef });

describe('bildirim planı (Sürüm 4.37)', () => {
  it('yalnız yeni hatırlatma başlayan veya acil olan günlerde bildirim', () => {
    // dün: a; bugün: a (değişiklik yok); yarın: a + b (yeni); 2. gün: a + b; 3. gün: c acil
    const gunler: Record<string, Hatirlatma[]> = {
      [isoD(new Date(2026, 11, 14))]: [h('a')], [isoD(T)]: [h('a')], [isoD(new Date(2026, 11, 16))]: [h('a'), h('b')],
      [isoD(new Date(2026, 11, 17))]: [h('a'), h('b')], [isoD(new Date(2026, 11, 18))]: [h('c', 'acil')],
    };
    const P = bildirimPlani((d) => gunler[isoD(d)] ?? [], T, 5);
    expect(P.map((p) => p.gun)).toEqual(['2026-12-16', '2026-12-18']);
    expect(P[0].baslik).toBe('Bugün 2 hatırlatma');
    expect(P[0].metin).toBe('İş b • İş a');
    expect(P[0].hedef).toBe('/gorevler');
    expect(P[1].baslik).toBe('Bugün 1 acil iş');
    expect(P[1].hedef).toBe('/hayvanlar/c');
  });

  it('çok hatırlatmada ilk 3 başlık ve "ve N tane daha"; acil olan önce', () => {
    const L = [h('a'), h('b'), h('c'), h('d', 'acil'), h('e')];
    const P = bildirimPlani((d) => (isoD(d) === isoD(T) ? L : []), T, 1);
    expect(P[0].baslik).toBe('Bugün 1 acil iş, toplam 5 hatırlatma');
    expect(P[0].metin).toBe('İş d • İş a • İş b • ve 2 tane daha');
  });
  it('Sürüm 4.52: plan 31 gün; bitmeden 3 gün önce "uygulamayı açın" uyarısı (o gün bildirim varsa sonuna eklenir)', () => {
    expect(PLAN_GUN).toBe(31);
    const bos = bildirimPlani(() => [], T);
    expect(bos).toEqual([{ gun: isoD(new Date(2026, 11, 15 + 28)), baslik: 'Agrovia hatırlatmaları', metin: PLAN_SONU, hedef: '/gorevler' }]);
    const g = new Date(2026, 11, 15 + 28);
    const dolu = bildirimPlani((d) => (isoD(d) === isoD(g) ? [h('x', 'acil')] : []), T);
    expect(dolu).toHaveLength(1);
    expect(dolu[0].metin).toBe('İş x • ' + PLAN_SONU);
  });
});
