/**
 * Ana panel düzeninin saklanması (Sürüm 3.23).
 * Önce cihazda (localStorage) tutulur; SQL eki (panel_duzen sütunu) çalıştırılmışsa kullanıcının hesabına da yazılır,
 * böylece başka cihazda aynı düzen gelir. Her kullanıcı yalnız kendi düzenini okur/yazar (user_preferences RLS).
 */
import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import { store } from './storage';
import type { Duzenler } from '../domain/panelDuzen';

const ANAHTAR = 'panelDuzen';
export type KayitYeri = 'hesap' | 'cihaz';

export function usePanelDuzenleri(kullanici?: string) {
  const [duzenler, setDuzenler] = useState<Duzenler>(() => store.get<Duzenler>(ANAHTAR, {}));
  /** hesapta saklanabiliyor mu (SQL eki çalıştırılmış mı); null = henüz bilinmiyor */
  const [hesapta, setHesapta] = useState<boolean | null>(supabase && kullanici ? null : false);

  useEffect(() => {
    const sb = supabase;
    if (!sb || !kullanici) return;
    let iptal = false;
    void sb.from('user_preferences').select('panel_duzen').eq('user_id', kullanici).maybeSingle().then(({ data, error }) => {
      if (iptal) return;
      if (error) { setHesapta(false); return; } // sütun yok: yalnız cihazda saklanır
      setHesapta(true);
      const d = (data as { panel_duzen?: Duzenler | null } | null)?.panel_duzen;
      if (d && typeof d === 'object') { setDuzenler(d); store.set(ANAHTAR, d); }
    });
    return () => { iptal = true; };
  }, [kullanici]);

  const kaydet = async (yeni: Duzenler): Promise<{ yer: KayitYeri; hata?: string }> => {
    setDuzenler(yeni);
    store.set(ANAHTAR, yeni);
    const sb = supabase;
    if (!sb || !kullanici || hesapta === false) return { yer: 'cihaz' };
    const { error } = await sb.from('user_preferences').upsert({ user_id: kullanici, panel_duzen: yeni }, { onConflict: 'user_id' });
    if (error) {
      if (/panel_duzen/.test(error.message)) { setHesapta(false); return { yer: 'cihaz' }; }
      return { yer: 'cihaz', hata: 'Düzen bu cihazda saklandı ama hesabınıza yazılamadı. İnternet bağlantınızı kontrol edip yeniden kaydedin.' };
    }
    setHesapta(true);
    return { yer: 'hesap' };
  };

  return { duzenler, kaydet, hesapta };
}
