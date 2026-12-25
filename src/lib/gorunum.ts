/**
 * Tema (Sürüm 5.18: on seçenek dörde indi). Seçim kişinin hesabındaki "skin" tercihidir; burada <html> özniteliklerine çevrilir:
 * Ekrandaki adlar (components/temalar.ts): vadi = Yayla, cayir = Çayır, kehribar = Kehribar, gece = Mehtap, gunes = Gün Işığı; kayıtlı kodlar değişmez.
 * - data-skin: vadi | gece | gunes (renkler src/styles/app.css)
 * - data-tema="cayir": Yayla yerleşiminin üstüne binen Çayır (src/styles/tokens/cayir.css)
 * - data-tema="kehribar": Kehribar (Sürüm 5.20; src/styles/tokens/kehribar.css). Panelde sıradaki iş, tuşlu süt girişi ve hayvanın hayatı da bu temayla gelir
 * - data-duzen="panorama": Yayla'nin bilgisayardaki geniş ana paneli
 * - data-theme: light | dark
 * Aynı kurallar index.html'deki ilk boyama betiğinde de var (açılışta yanlış tema bir an bile görünmesin).
 */
import { store } from './storage';
import { tercihAl } from './tercih';

export type Tema = 'vadi' | 'panorama' | 'cayir' | 'kehribar' | 'gece' | 'gunes';
export const TEMALAR: readonly Tema[] = ['vadi', 'panorama', 'cayir', 'kehribar', 'gece', 'gunes'];
const ANAHTAR = 'gorunum';

/** Kaldırılan temayı seçmiş olan en yakın temada açılır; hesaptaki kayıt silinmez ve değiştirilmez */
const ESKI: ReadonlyMap<string, Tema> = new Map([['sakin', 'cayir'], ['sakin-gece', 'gece'], ['sistem', 'vadi'], ['klasik', 'vadi'], ['dogal', 'vadi']]);
export function temaCevir(skin: unknown): Tema {
  if (typeof skin !== 'string') return 'vadi';
  if ((TEMALAR as readonly string[]).includes(skin)) return skin as Tema;
  return ESKI.get(skin) ?? 'vadi';
}

export function temaOznitelik(t: Tema): { skin: 'vadi' | 'gece' | 'gunes'; theme: 'light' | 'dark'; tema: 'cayir' | 'kehribar' | null; duzen: 'panorama' | null } {
  return {
    skin: t === 'gece' || t === 'gunes' ? t : 'vadi',
    theme: t === 'gece' ? 'dark' : 'light',
    tema: t === 'cayir' || t === 'kehribar' ? t : null,
    duzen: t === 'panorama' ? t : null,
  };
}

/** Temayı uygular ve açılışta doğru rengi boyamak için bu cihazda saklar */
export function temaUygula(t: Tema) {
  store.set(ANAHTAR, t);
  if (typeof document === 'undefined') return;
  const r = document.documentElement, o = temaOznitelik(t);
  r.setAttribute('data-gorunum', 'klasik');
  r.setAttribute('data-theme', o.theme);
  r.setAttribute('data-skin', o.skin);
  if (o.tema) r.setAttribute('data-tema', o.tema); else r.removeAttribute('data-tema');
  if (o.duzen) r.setAttribute('data-duzen', o.duzen); else r.removeAttribute('data-duzen');
  // Başlık yazı tipi
  if (t === 'kehribar') import('@fontsource-variable/figtree/index.css').catch(() => undefined);
  else {
    import('@fontsource/space-grotesk/600.css').catch(() => undefined);
    import('@fontsource/space-grotesk/700.css').catch(() => undefined);
  }
  const bg = typeof getComputedStyle === 'function' && document.body ? getComputedStyle(document.body).backgroundColor : '';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg || '#2E6B3A');
}

/** Açılışta: cihazdaki son tema */
export const uygula = () => temaUygula(temaCevir(tercihAl('skin')));
