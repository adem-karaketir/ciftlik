import { useTercih } from './tercih';
import { FIYAT_KUTU_GORUNUMLER, FIYAT_KUTU_VARSAYILAN, type FiyatKutuGorunum } from '../domain/urunGorsel';

/** Kişinin seçtiği fiyat kutusu görünümü (Ayarlar › Görünüm ve tema) */
export const useFiyatKutu = () => useTercih<FiyatKutuGorunum>('fiyatKutu', FIYAT_KUTU_VARSAYILAN, FIYAT_KUTU_GORUNUMLER);

/** Fiyat kutusuna (.tick) eklenecek sınıf */
export const tickSinif = (g: FiyatKutuGorunum) => (g === 'sade' ? '' : ' tgs-' + g);
