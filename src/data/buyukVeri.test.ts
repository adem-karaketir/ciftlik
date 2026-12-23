/** Sürüm 4.94: sunucu bir istekte en çok 1000 satır verir; 1000'den çok üyede prim "işlenmemiş" görünüp ikinci kez yazılmamalı. */
import { describe, expect, it, vi } from 'vitest';

const sunucu = vi.hoisted(() => ({ satirlar: [] as { id: string; uye_id: string }[] }));
vi.mock('../lib/supabase', () => {
  const sorgu = () => {
    let a = 0; let b = Infinity;
    const q: Record<string, unknown> = {};
    for (const ad of ['select', 'eq', 'order']) q[ad] = () => q;
    q.limit = (n: number) => { b = n - 1; return q; };
    q.range = (x: number, y: number) => { a = x; b = y; return q; };
    // Gerçek sunucu gibi: ne istenirse istensin en çok 1000 satır
    q.then = (tamam: (r: unknown) => unknown) => Promise.resolve({ data: sunucu.satirlar.slice(a, Math.min(b + 1, a + 1000)), error: null, count: sunucu.satirlar.length }).then(tamam);
    return q;
  };
  return { supabase: { from: sorgu } };
});

import { primIslenenler } from './koopKalite';

describe('1000 satır sınırı', () => {
  it('[hata tekrarı] 1.350 üyenin hepsinin primi işlenmiş görünür', async () => {
    sunucu.satirlar = Array.from({ length: 1350 }, (_, i) => ({ id: String(i).padStart(5, '0'), uye_id: `u${i}` }));
    const s = await primIslenenler('k1', false, 'Kalite primi – Kasım 2026');
    expect(s.size).toBe(1350);
    expect(s.has('u1349')).toBe(true);
  });
});
