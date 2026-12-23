/** Merkezi hesap özetini sunucudan okur (83. dosya). Hiçbir ekran kullanmaz; geçiş adımları docs/ortak/platform_1_asama.md'dedir. */
import { hesapCevir, type HesapOzeti } from '../domain/hesap';
import { supabase } from '../lib/supabase';

/** 'yok': dosya çalıştırılmamış veya cevap tanınmıyor → bugünkü yol kullanılır • 'ulasilamadi': internet yok, sonra yeniden denenir */
export type HesapSonuc = { durum: 'tamam'; ozet: HesapOzeti } | { durum: 'yok' } | { durum: 'ulasilamadi' };

export async function hesapGetir(): Promise<HesapSonuc> {
  if (!supabase) return { durum: 'yok' };
  try {
    // Kimlik gönderilmez; işlev kişiyi oturumdan bilir. Geç gelen cevap başka hesaba yazılmasın diye önceki ve sonraki kişi karşılaştırılır.
    const kim = async () => (await supabase!.auth.getSession()).data.session?.user.id ?? null;
    const once = await kim();
    if (!once) return { durum: 'yok' };
    const { data, error, status } = await supabase.rpc('hesabim');
    if (await kim() !== once) return { durum: 'ulasilamadi' };
    if (error) return { durum: status && status < 500 ? 'yok' : 'ulasilamadi' };
    const ozet = hesapCevir(data);
    return ozet ? { durum: 'tamam', ozet } : { durum: 'yok' };
  } catch { return { durum: 'ulasilamadi' }; }
}
