/**
 * Sürüm 4.19: WhatsApp destek hattı (53. dosya: 20270121000001_whatsapp_destek.sql).
 * Numarayı platform yöneticisi Yönetim › Ayarlar'dan yazar; boşsa düğmeler görünmez.
 * Numara tarayıcıda bir kez okunur ve oturum boyunca saklanır.
 */
import { useEffect, useState } from 'react';
import { supabase } from './supabase';

export interface Destek { whatsapp?: string; saatler?: string }
let onbellek: Promise<Destek> | null = null;

export function destekGetir(yenile = false): Promise<Destek> {
  if (!supabase) return Promise.resolve({});
  if (!onbellek || yenile) {
    const sb = supabase;
    onbellek = Promise.resolve(sb.rpc('destek_bilgisi')).then(({ data, error }) => {
      if (error || !data) return {};
      const d = data as { whatsapp?: string | null; saatler?: string | null };
      return { whatsapp: d.whatsapp || undefined, saatler: d.saatler || undefined };
    }, () => ({}));
  }
  return onbellek;
}

export function useDestek(): Destek {
  const [d, setD] = useState<Destek>({});
  useEffect(() => { let iptal = false; void destekGetir().then((x) => { if (!iptal) setD(x); }); return () => { iptal = true; }; }, []);
  return d;
}

export const DESTEK_METNI = 'Merhaba, Agrovia hakkında yardım istiyorum.';
/** wa.me bağlantısı; numara yalnız rakam (ör. 905321234567) */
export const waBag = (numara: string, metin = DESTEK_METNI) => `https://wa.me/${numara.replace(/\D/g, '')}?text=${encodeURIComponent(metin)}`;
/** 905321234567 → "+90 532 123 45 67" */
export function numaraGoster(n: string): string {
  const d = n.replace(/\D/g, '');
  const m = /^90(\d{3})(\d{3})(\d{2})(\d{2})$/.exec(d);
  return m ? `+90 ${m[1]} ${m[2]} ${m[3]} ${m[4]}` : '+' + d;
}

export async function destekAyarla(whatsapp: string, saatler: string): Promise<Destek> {
  if (!supabase) throw new Error('Sunucu yok');
  const { data, error } = await supabase.rpc('destek_ayarla', { p_whatsapp: whatsapp, p_saatler: saatler });
  if (error) throw error;
  const d = data as { whatsapp?: string | null; saatler?: string | null };
  const x = { whatsapp: d.whatsapp || undefined, saatler: d.saatler || undefined };
  onbellek = Promise.resolve(x);
  return x;
}
