/**
 * Sürüm 3.95: kooperatife bağlı çiftlikte süt ve yem fiyatını kooperatif belirler; çiftçi bu kalemleri yalnız görür.
 * Kilitli kalemler veritabanından (39. dosya: ciftci_fiyat_kilitleri) okunur. Dosya çalıştırılmadıysa kooperatifin
 * yem listesinden çıkarılır (yalnız yem; süt kilitlenmez). Deneme (örnek) modunda kooperatif fiyatlarını fiyat
 * listesine bu dosya yazar (Supabase'te veritabanı yazar).
 */
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { today } from '../lib/format';
import { useVeri } from './VeriContext';
import { useCanli } from './canli';
import { ciftciYemleri, useKoopUyelik } from './koopCiftci';
import { demoYemListesi, KOOP_DEMO_OLAY } from './koopDemo';
import { koopFiyatlariGetir } from './koopKaynak';
import { URUN_KOD } from '../domain/fiyat';
import { DEMO_KOOP } from '../domain/kooperatif';
import { koopFiyatEsitle, yemKilitleri } from '../domain/fiyatKilidi';
import type { FiyatKod } from '../domain/types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ekYok = (e: any) => ['PGRST202', '42883'].includes(e?.code) || /could not find the function|does not exist/i.test(e?.message ?? '');

/** Bağlı çiftlikte kooperatifin belirlediği kalemler (bağlı değilse çağrılmaz) */
export async function fiyatKilitleriGetir(farmId: string, demo: boolean): Promise<FiyatKod[]> {
  if (demo || !supabase) {
    const sut = Object.keys((await koopFiyatlariGetir(DEMO_KOOP.id, true)).fiyat).length > 0;
    return [...(sut ? ['sut' as FiyatKod] : []), ...yemKilitleri(demoYemListesi())];
  }
  const r = await supabase.rpc('ciftci_fiyat_kilitleri', { p_farm: farmId });
  if (!r.error) return ((r.data ?? []) as string[]).map((u) => URUN_KOD[u]).filter(Boolean);
  if (!ekYok(r.error)) throw r.error;
  return yemKilitleri((await ciftciYemleri(false)) ?? []);
}

export interface FiyatKilidi { koop: string | null; kilitli: ReadonlySet<FiyatKod> }
const BOS: ReadonlySet<FiyatKod> = new Set();

/** Kooperatifin belirlediği (çiftçinin değiştiremeyeceği) fiyat kalemleri; bağlı değilse boş */
export function useFiyatKilidi(): FiyatKilidi {
  const { veri } = useVeri();
  const demo = veri.kaynak !== 'supabase';
  const d = useKoopUyelik(veri.isletme.id, demo);
  const uyelik = d.durum === 'tamam' ? d.uyelikler[0] : undefined;
  const [kilit, setKilit] = useState<{ uye: string; liste: FiyatKod[] } | null>(null);
  const [surum, setSurum] = useState(0);
  useEffect(() => {
    if (!uyelik) { setKilit(null); return; }
    let iptal = false;
    fiyatKilitleriGetir(veri.isletme.id, demo).then((l) => { if (!iptal) setKilit({ uye: uyelik.uyeId, liste: l }); }, () => undefined);
    return () => { iptal = true; };
    // Fiyat listesi yenilenince (kooperatif fiyatı yazınca canlı gelir) kilitler de yeniden okunur
  }, [uyelik?.uyeId, veri.isletme.id, demo, surum, veri.fiyatlar]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!demo) return;
    const f = () => setSurum((x) => x + 1);
    window.addEventListener(KOOP_DEMO_OLAY, f);
    return () => window.removeEventListener(KOOP_DEMO_OLAY, f);
  }, [demo]);
  useCanli('fiyat-kilidi', [{ tablo: 'kooperatif_yem_fiyatlari' }], () => setSurum((x) => x + 1), !!uyelik && !demo, 500);
  if (!uyelik || !kilit || kilit.uye !== uyelik.uyeId || !kilit.liste.length) return { koop: uyelik?.kooperatif ?? null, kilitli: BOS };
  return { koop: uyelik.kooperatif, kilitli: new Set(kilit.liste) };
}

/**
 * Deneme modu: örnek kooperatife bağlıyken kooperatifin süt ve yem fiyatlarını çiftliğin fiyat listesine yazar
 * (Supabase'te bunu 39. veritabanı dosyası yapar). Uygulama kabuğunda yalnız deneme modunda bir kez yerleştirilir.
 */
export function DemoKoopFiyatEsitle(): null {
  const { veri, yaz } = useVeri();
  const demo = veri.kaynak !== 'supabase';
  const d = useKoopUyelik(veri.isletme.id, demo);
  const uyelik = demo && d.durum === 'tamam' ? d.uyelikler[0] : undefined;
  const [surum, setSurum] = useState(0);
  useEffect(() => {
    if (!demo) return;
    const f = () => setSurum((x) => x + 1);
    window.addEventListener(KOOP_DEMO_OLAY, f);
    return () => window.removeEventListener(KOOP_DEMO_OLAY, f);
  }, [demo]);
  useEffect(() => {
    if (!uyelik) return;
    let iptal = false;
    void koopFiyatlariGetir(DEMO_KOOP.id, true).then(({ fiyat }) => {
      if (iptal) return;
      yaz.demoFiyatlariAyarla((f) => koopFiyatEsitle(f, uyelik.kooperatif, demoYemListesi(), fiyat, today()));
    });
    return () => { iptal = true; };
  }, [uyelik?.uyeId, surum]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
