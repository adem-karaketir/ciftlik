/**
 * Örnek moddaki Agrovia AI: internete ve yapay zekâya bağlanmadan, aynı arama ve aynı ilaç/doz kuralıyla bilgi bankasından cevap verir.
 * Yalnız örnek modda, soru sorulunca yüklenir.
 */
import type { Belge } from '../../supabase/functions/asistan/arama.ts';
import { temizle } from '../../supabase/functions/asistan/gizlilik.ts';
import type { Soran } from '../../supabase/functions/asistan/kapsam.ts';
import { onKarar } from '../../supabase/functions/asistan/karar.ts';
import { hazirMetin } from '../../supabase/functions/asistan/talimat.ts';
import { bilgiUret } from './asistanBilgi';

let hepsi: Belge[] | null = null;
export interface OrnekCevap { metin: string; tur: 'cevap' | 'hazir' | 'ilac' | 'teshis' | 'bulunamadi'; kaynaklar: { baslik: string; adres: string }[] }

export function ornekCevap(ham: string, onceki: string[] = [], soran: Soran = 'ciftlik'): OrnekCevap {
  hepsi ??= bilgiUret();
  const k = onKarar(hepsi, soran, temizle(ham).metin, onceki.map((q) => temizle(q).metin)), L = k.bulgu;
  if (k.hazir) return { ...k.hazir, tur: k.hazir.tur as OrnekCevap['tur'] };
  if (k.kayit) return { metin: k.acil + hazirMetin(soran)[k.kayit], tur: 'hazir', kaynaklar: L.slice(0, 1).map((x) => ({ baslik: x.belge.baslik, adres: x.belge.adres })) };
  if (!L.length) return { metin: k.acil + hazirMetin(soran).bulunamadi, tur: 'bulunamadi', kaynaklar: [] };
  const b = L[0].belge;
  const satir = b.bolumler[0].metin.split('\n').filter(Boolean).slice(0, 5);
  const metin = [b.ozet, ...(satir.length > 1 ? satir.map((s, i) => (b.tur === 'bilgi' ? '- ' : `${i + 1}. `) + s) : satir)].filter(Boolean).join('\n');
  return { metin: k.acil + metin + (k.ek && '\n' + k.ek), tur: 'cevap', kaynaklar: L.map((x) => ({ baslik: x.belge.baslik, adres: x.belge.adres })) };
}
