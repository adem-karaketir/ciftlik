import { describe, expect, it } from 'vitest';
import { geriTusuKur, type Pencere } from './geriTusu';

type Kayit = { state: unknown; url: string };
/** Tarayıcı geçmişinin küçük taklidi: go/back sonradan gerçekleşir, popstate dinleyicileri sırayla çağrılır */
function sahte(ilk: Kayit[]) {
  const L = ilk.map((x) => ({ ...x })); let i = L.length - 1;
  const D: ((e: unknown) => void)[] = [];
  const go = (n: number) => void setTimeout(() => {
    if (!L[i + n]) return;
    i += n; let dur = false;
    for (const d of D) if (!dur) d({ stopImmediatePropagation: () => { dur = true; } });
  }, 0);
  const w = {
    history: {
      get state() { return L[i].state; }, go, back: () => go(-1),
      pushState: (state: unknown, _: string, url = L[i].url) => { L.splice(i + 1, L.length, { state, url }); i++; },
      replaceState: (state: unknown, _: string, url = L[i].url) => { L[i] = { state, url }; },
    },
    location: { get href() { return L[i].url; } },
    addEventListener: (_: string, f: (e: unknown) => void) => D.push(f),
    setTimeout,
  } as unknown as Pencere;
  const g = geriTusuKur(w); const gorulen: string[] = [];
  w.addEventListener('popstate', () => { gorulen.push(L[i].url); g.adresDegisti(); }); // React Router'ın yerine
  const bekle = () => new Promise((r) => setTimeout(r, 25));
  return { w, g, gorulen, bekle, geri: async () => { go(-1); await bekle(); }, url: () => L[i].url };
}
const A = { state: { idx: 0 }, url: '/' }, B = { state: { idx: 1 }, url: '/sut' };

describe('telefonun geri tuşu', () => {
  it('açık panelde sayfa değişmez, her basışta panele sorulur; kapanınca tek basışta önceki sayfaya döner', async () => {
    const t = sahte([A, B]); let sor = 0;
    const cik = t.g.katmanEkle(() => { sor++; }); await t.bekle();
    await t.geri(); await t.geri();
    expect([sor, t.url(), t.gorulen]).toEqual([2, '/sut', []]);
    cik(); await t.geri();
    expect([sor, t.url(), t.gorulen]).toEqual([2, '/', ['/']]);
  });
  it('üst üste iki panelde önce üstteki kapanır', async () => {
    const t = sahte([A, B]); const s: string[] = [];
    const c1 = t.g.katmanEkle(() => { s.push('form'); c1(); }), c2 = t.g.katmanEkle(() => { s.push('soru'); c2(); }); await t.bekle();
    await t.geri(); await t.geri();
    expect([s, t.url()]).toEqual([['soru', 'form'], '/sut']);
  });
  it('kapanırken başka sayfaya geçilirse geçiş bozulmaz; dönüşte fazladan basış gerekmez', async () => {
    const t = sahte([A, B]); const cik = t.g.katmanEkle(() => undefined); await t.bekle();
    cik(); t.w.history.pushState({ idx: 2 }, '', '/hayvanlar'); t.g.adresDegisti(); await t.bekle();
    expect(t.url()).toBe('/hayvanlar');
    await t.geri(); expect(t.url()).toBe('/sut');
    await t.geri(); expect(t.url()).toBe('/');
  });
  it('panel adresi temizlerse geri basınca eski adres paneli yeniden açmaz', async () => {
    const t = sahte([A, { state: { idx: 1 }, url: '/saglik?asi=1' }]); const cik = t.g.katmanEkle(() => undefined); await t.bekle();
    cik(); t.w.history.replaceState({ idx: 1 }, '', '/saglik'); t.g.adresDegisti();
    await t.geri(); expect([t.url(), t.gorulen]).toEqual(['/', ['/']]);
  });
  it('geçmiş kaydı boş olsa da korur; ilk sayfada panel yoksa bir şey bozulmaz', async () => {
    const t = sahte([{ state: null, url: '/' }]); let sor = 0;
    const cik = t.g.katmanEkle(() => { sor++; }); await t.bekle();
    await t.geri(); cik(); await t.geri();
    expect([sor, t.url(), t.gorulen]).toEqual([1, '/', []]);
  });
});
