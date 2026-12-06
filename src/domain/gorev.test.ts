import { describe, expect, it } from 'vitest';
import { filtrele, gecikti, sonrakiTarih, vadeMetni } from './gorev';
import type { Gorev } from './types';

const T = new Date(2026, 11, 4); // Cuma
const d = (g: number) => new Date(2026, 11, 4 + g);
const G = (o: Partial<Gorev>): Gorev => ({ id: Math.random().toString(), baslik: 'İş', baslangic: T, oncelik: 'normal', tekrar: 'yok', durum: 'bekliyor', ...o });

describe('görevler', () => {
  const L = [
    G({ id: 'gec', baslik: 'Geciken', baslangic: d(-3), sonTarih: d(-1) }),
    G({ id: 'bug', baslik: 'Bugün', baslangic: T }),
    G({ id: 'acil', baslik: 'Acil', baslangic: T, oncelik: 'acil' }),
    G({ id: 'yarin', baslik: 'Yarın', baslangic: d(1) }),
    G({ id: 'sonra', baslik: 'Sonra', baslangic: d(10) }),
    G({ id: 'bitti', durum: 'yapildi', yapildiZaman: new Date() }),
    G({ id: 'iptal', durum: 'iptal' }),
  ];
  it('bugün: başlamış bekleyen işler; geciken ve acil önce', () => expect(filtrele(L, 'bugun', T).map((g) => g.id)).toEqual(['gec', 'acil', 'bug']));
  it('bu hafta: 7 gün içinde başlayanlar', () => expect(filtrele(L, 'hafta', T).map((g) => g.id)).toEqual(['gec', 'acil', 'bug', 'yarin']));
  it('geciken ve tamamlanan', () => {
    expect(filtrele(L, 'geciken', T).map((g) => g.id)).toEqual(['gec']);
    expect(filtrele(L, 'tamamlanan', T).map((g) => g.id)).toEqual(['bitti']);
  });
  it('son tarihi olmayan görev gecikmez; vade metni', () => {
    expect(gecikti(G({ baslangic: d(-5) }), T)).toBe(false);
    expect(vadeMetni(L[0], T)).toBe('1 gün gecikti');
    expect(vadeMetni(L[1], T)).toBe('Bugün');
    expect(vadeMetni(G({ tekrar: 'gunluk', baslangic: new Date(T.getFullYear(), T.getMonth(), T.getDate() - 3) }), T)).toBe('3 gündür bekliyor');
    expect(vadeMetni(L[3], T)).toBe('Yarın');
  });
  it('tekrarlayan görevin sonraki tarihi bugünden sonra', () => {
    expect(sonrakiTarih(G({ tekrar: 'gunluk', baslangic: d(-3) }), T)).toEqual(d(1));
    expect(sonrakiTarih(G({ tekrar: 'haftalik', baslangic: d(-1) }), T)).toEqual(d(6));
    expect(sonrakiTarih(G({ tekrar: 'aylik', baslangic: new Date(2026, 10, 20) }), T)).toEqual(new Date(2026, 11, 20));
    expect(sonrakiTarih(G({}), T)).toBeNull();
  });
});
