import type { Skin } from '../state/AppContext';

/** Tema seçenekleri (çiftlikte Ayarlar, kooperatifte Hesabım aynı listeyi kullanır) */
export const SKINS: { k: Skin; ad: string; d: string; pv: [string, string, string, string] }[] = [
  { k: 'sistem', ad: 'Sistem', d: 'Telefonun açık/koyu ayarını izler', pv: ['#F7F3EA', '#FFFFFF', '#2E6B3A', '#13120E'] },
  { k: 'klasik', ad: 'Klasik Çiftlik', d: 'Krem zemin, çiftlik yeşili', pv: ['#F7F3EA', '#FFFFFF', '#2E6B3A', '#7A5230'] },
  { k: 'gece', ad: 'Gece', d: 'Koyu, gözü yormaz; sabah/akşam sağımı', pv: ['#13120E', '#1D1B16', '#74C083', '#D6A97E'] },
  { k: 'gunes', ad: 'Güneş', d: 'En yüksek kontrast; güneş altında', pv: ['#FFFFFF', '#FFFFFF', '#145A1E', '#000000'] },
  { k: 'dogal', ad: 'Doğal', d: 'Toprak ve zeytin yeşili tonları', pv: ['#EFE8DA', '#FBF7EE', '#4E6B2E', '#8B5A2B'] },
  { k: 'vadi', ad: 'Yeşil Vadi', d: 'Koyu yeşil menü, fotoğraflı (varsayılan)', pv: ['#EEF4EC', '#FFFFFF', '#287836', '#123A22'] },
  { k: 'panorama', ad: 'Yeşil Vadi – Geniş', d: 'Bilgisayarda: hava sağ üstte, fiyatlar sağda sütun', pv: ['#EEF4EC', '#287836', '#FFFFFF', '#123A22'] },
  // Sürüm 5.9: Yeşil Vadi yerleşimi üstüne yeni tema (kısa, yumuşak hareketli)
  { k: 'cayir', ad: 'Çayır', d: 'Yeni: sade, yuvarlak hatlı, telefon ayarları gibi', pv: ['#F1F3F5', '#FFFFFF', '#006149', '#205B94'] },
  // Sürüm 4.38–4.39: yeni "Sakin" temalar – ekranların yerleşimi aynı, yalnız renk ve yazı sade
  { k: 'sakin', ad: 'Sakin Çiftlik', d: 'Bej zemin, beyaz kartlar, gölgesiz ve ferah', pv: ['#F2F0EA', '#FFFFFF', '#2E6B3A', '#1F1E1B'] },
  { k: 'sakin-gece', ad: 'Sakin Gece', d: 'Sakin temanın koyu hâli; gözü yormaz', pv: ['#141412', '#1E1E1B', '#6FBF7E', '#ECEAE3'] },
];
