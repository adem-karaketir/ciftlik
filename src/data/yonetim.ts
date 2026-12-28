/** Agrovia Yönetim ana sayfasının sayıları (Sürüm 5.11). Biri alınamazsa diğerleri yine gelir; alınamayan "bilinmiyor" görünür. */
import { supabase } from '../lib/supabase';
import type { MerkezVeri } from '../domain/yonetimDurum';
import { aiOzetGetir } from './asistan';
import { gelenler } from './sorun';
import { platformKoopHesaplari } from './koopOnay';
import { platformKoopIstekleri } from './koopTeklif';

export async function merkezGetir(): Promise<MerkezVeri> {
  if (!supabase) return {};
  const [o, s, a, k, i] = await Promise.allSettled([supabase.rpc('platform_ozet'), gelenler(), aiOzetGetir(), platformKoopHesaplari(), platformKoopIstekleri()]);
  const kapali = (d: string) => d === 'cozuldu' || d === 'kapandi';
  const x = a.status === 'fulfilled' ? a.value : null;
  return {
    koopOnay: k.status === 'fulfilled' ? [...k.value.values()].filter((h) => h.onay === 'bekliyor').length : undefined,
    koopIstek: i.status === 'fulfilled' ? i.value.size : undefined,
    ozet: o.status === 'fulfilled' && !o.value.error && o.value.data ? (o.value.data as MerkezVeri['ozet']) : undefined,
    sorun: s.status === 'fulfilled' ? { acik: s.value.bildirim.find((b) => !kapali(b.durum))?.toplam ?? 0, hata: s.value.hata.length } : undefined,
    ai: x ? { durum: x.ayar.durum, onayli: x.ayar.saglayici === 'taklit' || !!(x.ayar.zdr_onay && x.ayar.sinir_onay), soru7: x.hafta.soru, hata7: x.hafta.hata,
      servisGun: x.servis?.gun_istek, servisSinir: x.ayar.servis_gun_istek } : undefined,
  };
}
