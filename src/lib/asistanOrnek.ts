/**
 * Örnek moddaki Agrovia AI: internete ve yapay zekâya bağlanmadan, aynı arama ve aynı ilaç/doz kuralıyla bilgi bankasından cevap verir.
 * Yalnız örnek modda, soru sorulunca yüklenir.
 */
import { ara, type Belge } from '../../supabase/functions/asistan/arama.ts';
import { baglamKur } from '../../supabase/functions/asistan/devam.ts';
import { temizle } from '../../supabase/functions/asistan/gizlilik.ts';
import { belgeSec, type Soran, yoneticiIsiMi } from '../../supabase/functions/asistan/kapsam.ts';
import { hazirMetin, selamMi } from '../../supabase/functions/asistan/talimat.ts';
import { bilgiUret } from './asistanBilgi';

let hepsi: Belge[] | null = null;
export interface OrnekCevap { metin: string; tur: 'cevap' | 'hazir' | 'ilac' | 'teshis' | 'bulunamadi'; kaynaklar: { baslik: string; adres: string }[] }

export function ornekCevap(ham: string, onceki: string[] = [], soran: Soran = 'ciftlik'): OrnekCevap {
  hepsi ??= bilgiUret();
  const bilgi = belgeSec(hepsi, soran), HAZIR = hazirMetin(soran);
  const soru = temizle(ham).metin, { engel, konu } = baglamKur(onceki, soru);
  if (selamMi(soru)) return { metin: HAZIR.selam, tur: 'hazir', kaynaklar: [] };
  if (engel === 'ilac') return { metin: HAZIR.ilac, tur: 'ilac', kaynaklar: bilgi.filter((b) => b.id === 'bilgi-bekleme').map((b) => ({ baslik: b.baslik, adres: b.adres })) };
  if (engel === 'teshis') return { metin: HAZIR.teshis, tur: 'teshis', kaynaklar: [] };
  if (yoneticiIsiMi(hepsi, soran, soru, konu)) return { metin: HAZIR.yonetici, tur: 'hazir', kaynaklar: [] };
  let L = konu ? ara(bilgi, konu + ' ' + soru) : [];
  if (!L.length) L = ara(bilgi, soru);
  if (!L.length) return { metin: HAZIR.bulunamadi, tur: 'bulunamadi', kaynaklar: [] };
  const b = L[0].belge;
  const satir = b.bolumler[0].metin.split('\n').filter(Boolean).slice(0, 5);
  const metin = [b.ozet, ...(satir.length > 1 ? satir.map((s, i) => (b.tur === 'bilgi' ? '- ' : `${i + 1}. `) + s) : satir)].filter(Boolean).join('\n');
  return { metin, tur: 'cevap', kaynaklar: L.map((x) => ({ baslik: x.belge.baslik, adres: x.belge.adres })) };
}
