/**
 * Ana Panel blok düzeni (tasarım v2, Bölüm 5.2): her görünüm ortak blokları kendi sırasıyla dizer.
 * Toprak ve Net blokları Aşama 2 ve 3'te eklenecek. Klasik görünüm bugünkü, kullanıcının düzenleyebildiği kart düzenini kullanır.
 */
import type { GorunumAdi } from '../../lib/gorunum';

export type PanelBlok =
  | 'selam' | 'sutOzeti' | 'tankVeKooperatif' | 'bugun' | 'havaSatiri'
  | 'ustCubuk' | 'havaKahraman' | 'sutVeTankKutulari' | 'kooperatifKutusu'
  | 'baslikVeTarih' | 'ozetSeridi' | 'sutGrafigi';

export const panelDuzeni: Record<Exclude<GorunumAdi, 'klasik'>, readonly PanelBlok[]> & { klasik: null } = {
  sakin: ['selam', 'sutOzeti', 'tankVeKooperatif', 'bugun', 'havaSatiri'],
  toprak: ['ustCubuk', 'havaKahraman', 'sutVeTankKutulari', 'kooperatifKutusu', 'bugun'],
  net: ['ustCubuk', 'baslikVeTarih', 'ozetSeridi', 'sutGrafigi', 'bugun'],
  klasik: null,
} as const;
