import type { Tema } from '../lib/gorunum';

/** Tema seçenekleri (çiftlikte Ayarlar, kooperatifte Hesabım aynı listeyi kullanır). "panorama" ayrı tema değil, Yayla'nin geniş panel düğmesidir */
export const SKINS: { k: Exclude<Tema, 'panorama'>; ad: string; d: string; pv: [string, string, string, string] }[] = [
  { k: 'vadi', ad: 'Yayla', d: 'Yeşil zemin, koyu yeşil menü', pv: ['#EEF4EC', '#FFFFFF', '#287836', '#123A22'] },
  { k: 'cayir', ad: 'Çayır', d: 'Sade ve yuvarlak hatlı', pv: ['#F6F5EF', '#FFFFFF', '#006149', '#D9F3E9'] },
  { k: 'kehribar', ad: 'Kehribar', d: 'Yeni tasarım: sade, büyük yazılı', pv: ['#F1F4F1', '#FFFFFF', '#FFD02E', '#10261D'] },
  { k: 'gece', ad: 'Mehtap', d: 'Koyu renk; gece gözü yormaz', pv: ['#13120E', '#1D1B16', '#74C083', '#D6A97E'] },
  { k: 'gunes', ad: 'Gün Işığı', d: 'Güneş altında kolay okunur', pv: ['#FFFFFF', '#F3F3F3', '#145A1E', '#000000'] },
];
