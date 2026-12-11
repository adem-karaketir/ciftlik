/**
 * Çiftçinin kooperatif bağlantısı (Sürüm 3.77; 20261231000002_kooperatif_2.sql).
 * Çiftlik sahibi kooperatifin verdiği davet koduyla bağlanır; kooperatifin onun için girdiği süt okunur.
 * SQL eki çalıştırılmadıysa 'ek-yok' döner ve arayüz "yakında" gösterir. Deneme modunda örnek kooperatifle çalışır.
 */
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { addDays, isoD, today } from '../lib/format';
import { davetKoduDuzelt, demoKoopVeri, DEMO_KOOP, type KoopGelen, type KoopUyelik } from '../domain/kooperatif';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ekYok = (e: any) => ['PGRST202', '42883', 'PGRST205', '42P01'].includes(e?.code) || /could not find the function|does not exist/i.test(e?.message ?? '');
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function koopCiftciHata(e: any): string {
  const m = String(e?.message ?? '');
  if (ekYok(e)) return 'Kooperatif bağlantısı henüz açılmadı.';
  if (/davet kodu|çiftlik sahibi|Davet kodu|Çok fazla/.test(m)) return m;
  if (/fetch|network/i.test(m)) return 'İnternet bağlantısı yok gibi görünüyor. Tekrar deneyin.';
  return 'İşlem yapılamadı. Biraz sonra tekrar deneyin.';
}

// Deneme modu: örnek kooperatife bağlanma (bellekte)
let demoBagli = false;
const DEMO_UYELIK: KoopUyelik = { uyeId: 'u1', kooperatif: DEMO_KOOP.ad, il: DEMO_KOOP.il, ilce: DEMO_KOOP.ilce, uyeNo: '101', ad: 'Örnek Üye' };

const OLAY = 'agrovia-koop-uyelik';
const yenile = () => window.dispatchEvent(new Event(OLAY));

export type UyelikDurum = { durum: 'bekle' } | { durum: 'ek-yok' } | { durum: 'hata'; mesaj: string } | { durum: 'tamam'; uyelikler: KoopUyelik[] };

export async function uyeliklerimGetir(farmId: string, demo: boolean): Promise<UyelikDurum> {
  if (demo || !supabase) return { durum: 'tamam', uyelikler: demoBagli ? [DEMO_UYELIK] : [] };
  const r = await supabase.rpc('ciftci_kooperatiflerim', { p_farm: farmId });
  if (r.error) return ekYok(r.error) ? { durum: 'ek-yok' } : { durum: 'hata', mesaj: koopCiftciHata(r.error) };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { durum: 'tamam', uyelikler: (r.data ?? []).map((x: any) => ({ uyeId: x.uye_id, kooperatif: x.kooperatif, il: x.il ?? '', ilce: x.ilce ?? '', uyeNo: x.uye_no, ad: x.ad })) };
}

export function useKoopUyelik(farmId: string, demo: boolean): UyelikDurum {
  const [d, setD] = useState<UyelikDurum>({ durum: 'bekle' });
  useEffect(() => {
    let iptal = false;
    const al = () => { void uyeliklerimGetir(farmId, demo).then((x) => { if (!iptal) setD(x); }); };
    al(); window.addEventListener(OLAY, al);
    return () => { iptal = true; window.removeEventListener(OLAY, al); };
  }, [farmId, demo]);
  return d;
}

/** Davet koduyla bağlanır; dönüş: hata mesajı ya da null */
export async function koopBaglan(kod: string, demo: boolean): Promise<{ hata?: string; kooperatif?: string }> {
  const k = davetKoduDuzelt(kod);
  if (!k) return { hata: 'Davet kodu 6 karakterdir (ör. K7M-4PX).' };
  if (demo || !supabase) { demoBagli = true; yenile(); return { kooperatif: DEMO_KOOP.ad }; }
  const r = await supabase.rpc('kooperatif_baglan', { p_kod: k });
  if (r.error) return { hata: koopCiftciHata(r.error) };
  if (r.data?.hata) return { hata: String(r.data.hata) }; // yanlış kod (deneme sayılır)
  yenile();
  return { kooperatif: r.data?.kooperatif };
}

export async function koopAyril(uyeId: string, demo: boolean): Promise<string | null> {
  if (demo || !supabase) { demoBagli = false; yenile(); return null; }
  const r = await supabase.rpc('kooperatif_ayril', { p_uye: uyeId });
  if (r.error) return koopCiftciHata(r.error);
  yenile();
  return null;
}

/** Kooperatifin bu çiftlik için girdiği süt (son `gun` gün) */
export async function koopGelenSut(farmId: string, demo: boolean, gun = 45): Promise<KoopGelen[]> {
  const bas = isoD(addDays(today(), -gun));
  if (demo || !supabase) {
    if (!demoBagli) return [];
    // örnek: kooperatifin 101 numaralı üyesinin kayıtları, kg fiyatı ₺18,50
    return demoKoopVeri().sut.filter((s) => s.uyeId === 'u1' && s.tarih >= bas).map((s) => ({ tarih: s.tarih, kg: s.kg, fiyat: 18.5 }));
  }
  const r = await supabase.rpc('ciftci_kooperatif_sut', { p_farm: farmId, p_bas: bas });
  if (r.error) throw r.error;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (r.data ?? []).map((x: any) => ({ tarih: x.tarih, kg: Number(x.kg), fiyat: x.fiyat == null ? undefined : Number(x.fiyat) }));
}
