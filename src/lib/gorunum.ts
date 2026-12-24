/**
 * Görünüm tercihi (tasarım v2): üç bağımsız eksen <html> etiketine yazılır.
 * - data-gorunum: klasik (varsayılan, bugüne kadarki arayüz) | sakin | toprak | net
 * - data-theme: light | dark ("Sistem" seçiliyse cihazdan okunur)
 * - data-gunes: on | off (güneşte daha net okunur; her temada çalışır)
 * Klasik görünümde ayrıca eski "Renk" seçimi (data-skin) sürer: Klasik Çiftlik, Doğal, Yeşil Vadi, Yeşil Vadi – Geniş.
 * Tercih yalnız bu cihazda saklanır (localStorage); veritabanına yazılmaz.
 * Aynı kurallar index.html'deki ilk boyama betiğinde de var (açılışta yanlış tema bir an bile görünmesin).
 */
import { useSyncExternalStore } from 'react';
import { store } from './storage';
import { tercihAl } from './tercih';

export type GorunumAdi = 'sakin' | 'toprak' | 'net' | 'klasik';
export type Mod = 'sistem' | 'acik' | 'koyu';
export type KlasikRenk = 'klasik' | 'dogal' | 'vadi' | 'panorama' | 'cayir' | 'harman';
export interface GorunumTercihi { gorunum: GorunumAdi; mod: Mod; gunes: boolean; renk: KlasikRenk }

const ANAHTAR = 'gorunum';
export const GORUNUMLER: readonly GorunumAdi[] = ['sakin', 'toprak', 'net', 'klasik'];
/** Seçicide şu an açık olan görünümler (Toprak ve Net hazır olunca eklenir) */
export const SECILEBILIR: readonly GorunumAdi[] = ['sakin', 'klasik'];
const MODLAR: readonly Mod[] = ['sistem', 'acik', 'koyu'];
const RENKLER: readonly KlasikRenk[] = ['klasik', 'dogal', 'vadi', 'panorama', 'cayir', 'harman'];
export const VARSAYILAN: GorunumTercihi = { gorunum: 'klasik', mod: 'acik', gunes: false, renk: 'vadi' };

/**
 * Geçiş kuralı (sahibin kararı: yeni görünümler seçenektir, varsayılan Klasik kalır): herkes Klasik'te,
 * kendi renginde devam eder. Hiç seçmemiş → Yeşil Vadi (eski varsayılan); "Sistem" → Klasik Çiftlik + cihazın açık/koyu ayarı;
 * Gece → Klasik + Koyu; Güneş → Klasik + Güneş modu.
 */
export function eskidenGecis(skin: string | undefined): GorunumTercihi {
  if (!skin) return { ...VARSAYILAN };
  if (skin === 'sakin') return { gorunum: 'sakin', mod: 'acik', gunes: false, renk: 'vadi' };
  if (skin === 'sakin-gece') return { gorunum: 'sakin', mod: 'koyu', gunes: false, renk: 'vadi' };
  if (skin === 'sistem') return { gorunum: 'klasik', mod: 'sistem', gunes: false, renk: 'klasik' };
  if (skin === 'gece') return { gorunum: 'klasik', mod: 'koyu', gunes: false, renk: 'klasik' };
  if (skin === 'gunes') return { gorunum: 'klasik', mod: 'acik', gunes: true, renk: 'klasik' };
  return { gorunum: 'klasik', mod: 'acik', gunes: false, renk: (RENKLER as readonly string[]).includes(skin) ? (skin as KlasikRenk) : 'vadi' };
}

/** Kayıtlı değeri doğrular; eksik alan varsayılanla tamamlanır */
export function gorunumDuzelt(x: unknown): GorunumTercihi | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Partial<Record<keyof GorunumTercihi, unknown>>;
  if (!GORUNUMLER.includes(o.gorunum as GorunumAdi)) return null;
  return {
    gorunum: o.gorunum as GorunumAdi,
    mod: MODLAR.includes(o.mod as Mod) ? (o.mod as Mod) : 'sistem',
    gunes: o.gunes === true,
    renk: RENKLER.includes(o.renk as KlasikRenk) ? (o.renk as KlasikRenk) : 'vadi',
  };
}

const koyuSistem = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-color-scheme: dark)').matches;

let G: GorunumTercihi = gorunumDuzelt(store.get<unknown>(ANAHTAR, null)) ?? eskidenGecis(tercihAl('skin'));
let kayitli = gorunumDuzelt(store.get<unknown>(ANAHTAR, null)) != null;
let sistemKoyu = koyuSistem();
const dinleyen = new Set<() => void>();
const bildir = () => dinleyen.forEach((f) => f());

/** Etkin açık/koyu (Sistem seçiliyse cihazınki) */
export const etkinKoyu = (g: GorunumTercihi = G) => (g.mod === 'sistem' ? sistemKoyu : g.mod === 'koyu');

/** Klasik görünümde eski tema özniteliği: koyu → Gece, güneş → Güneş, yoksa seçilen renk */
export function klasikSkin(g: GorunumTercihi, koyu: boolean): string {
  if (g.gunes) return 'gunes';
  if (koyu) return 'gece';
  return g.renk === 'klasik' || g.renk === 'dogal' ? g.renk : 'vadi';
}

/** Yeşil Vadi'nin üstüne binen temalar (Sürüm 5.9): Çayır ve Harman; kuralları src/styles/tokens/ altında, yalnız data-tema varken çalışır */
const ekTema = (g: GorunumTercihi, koyu: boolean) => (g.gorunum === 'klasik' && !koyu && !g.gunes && (g.renk === 'cayir' || g.renk === 'harman') ? g.renk : null);

/** Tercihi <html> etiketine uygular */
export function uygula(g: GorunumTercihi = G) {
  if (typeof document === 'undefined') return;
  const r = document.documentElement;
  const koyu = etkinKoyu(g);
  r.setAttribute('data-gorunum', g.gorunum);
  r.setAttribute('data-theme', koyu ? 'dark' : 'light');
  r.setAttribute('data-gunes', g.gunes ? 'on' : 'off');
  const ek = ekTema(g, koyu);
  if (ek) r.setAttribute('data-tema', ek); else r.removeAttribute('data-tema');
  if (g.gorunum === 'klasik') {
    r.setAttribute('data-skin', klasikSkin(g, koyu));
    if (g.renk === 'panorama') r.setAttribute('data-duzen', 'panorama'); else r.removeAttribute('data-duzen');
    // Klasik görünümün başlık yazı tipi yalnız bu görünüm seçiliyken iner
    import('@fontsource/space-grotesk/600.css').catch(() => undefined);
    import('@fontsource/space-grotesk/700.css').catch(() => undefined);
  } else {
    r.removeAttribute('data-skin');
    r.removeAttribute('data-duzen');
  }
  const bg = typeof getComputedStyle === 'function' && document.body ? getComputedStyle(document.body).backgroundColor : '';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg || '#2E6B3A');
}

export function gorunumAl(): GorunumTercihi { return G; }
/** Kullanıcı hiç seçim yapmadıysa (kayıt yok) geçiş kuralı her açılışta yeniden hesaplanır */
export const gorunumKayitli = () => kayitli;

export function gorunumYaz(p: Partial<GorunumTercihi>) {
  G = { ...G, ...p };
  kayitli = true;
  store.set(ANAHTAR, G);
  uygula();
  bildir();
}

/**
 * Ayarlar › Görünüm ve tema'da seçilen tema (hesaba kayıtlı "skin" tercihi; Sakin Çiftlik ve Sakin Gece dahil)
 * görünüm özniteliklerine çevrilip uygulanır. Bu cihazdaki kopya, açılışta doğru rengi boyamak için saklanır.
 */
export function temaUygula(skin: string | undefined) {
  const g = eskidenGecis(skin);
  kayitli = true;
  store.set(ANAHTAR, g);
  if (JSON.stringify(g) !== JSON.stringify(G)) { G = g; uygula(); bildir(); }
}

if (typeof window !== 'undefined' && window.matchMedia) {
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const degisti = () => { sistemKoyu = mq.matches; if (G.mod === 'sistem') { uygula(); bildir(); } };
  if (mq.addEventListener) mq.addEventListener('change', degisti);
}

const abone = (f: () => void) => { dinleyen.add(f); return () => dinleyen.delete(f); };
let onceki = G, oncekiKoyu = etkinKoyu(), anlik = { ...G, koyu: oncekiKoyu };
const al = () => { const k = etkinKoyu(); if (G !== onceki || k !== oncekiKoyu) { onceki = G; oncekiKoyu = k; anlik = { ...G, koyu: k }; } return anlik; };

/**
 * Geçerli görünüm. Ekran yapısını temaya göre değiştirmek YALNIZ dört yerde serbesttir (tasarım v2, Bölüm 5):
 * gezinme, Ana Panel blok düzeni, Süt girişi sayı alanları, Hayvanlar listesi. Diğer her yer yalnız token kullanır.
 */
export function useGorunum(): GorunumTercihi & { koyu: boolean } {
  return useSyncExternalStore(abone, al, al);
}

/** Testler için: durumu sıfırlar */
export function _gorunumSifirla(g: GorunumTercihi | null) { G = g ?? { ...VARSAYILAN }; kayitli = g != null; bildir(); }
