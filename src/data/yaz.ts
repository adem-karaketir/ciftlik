/**
 * Yazma işlemleri (Aşama 3a). Supabase bağlıysa veritabanına yazar; deneme modunda bellekteki veriyi günceller.
 * Her işlem hata yoksa null, varsa kullanıcıya gösterilecek Türkçe mesaj döndürür.
 */
import { supabase } from '../lib/supabase';
import type { SupabaseClient } from '@supabase/supabase-js';
import { hayvanTuret, type Veri } from './kaynak';
import type { Hayvan } from '../domain/types';
import { type PgHata, hataMesaji, type YaziciBaglam } from './yazOrtak';
import { sutYazici } from './yazSut';
import { hayvanYazici } from './yazHayvan';
import { yemYazici } from './yazYem';
import { finansYazici } from './yazFinans';
import { ayarYazici } from './yazAyar';

// Sürüm 4.59: tanımlar yazOrtak.ts'te, işlemler konu dosyalarında (yazSut, yazHayvan, yazYem, yazFinans, yazAyar); dışarıya aynı adlarla açılır
export { DOGUM_EK, SOY_EK, SAGIM_EK, GG_EK, PROFIL_EK, OLCUM_AYAR_EK, BESI_HEDEF_EK, PERSONEL_CIKIS_EK, BESI_AYAR_EK, TARTIM_EK, ASI_EK, URUN_DB, AG_MESAJI, HAYVAN_RASYON_EK, hataMesaji, ayKapaliMi, sutOrtalama } from './yazOrtak';
export type { InekSutGirdi, AsiGirdi, TartimGirdi, SutGirdi, TeslimGirdi, HayvanGirdi, CikisGirdi, UremeGirdi, YemAlimGirdi, YemKartGirdi, KoopGirdi, KurulumGirdi, GorevGirdi, FiyatGirdi, TedaviGirdi, GGGirdi, YaziciBaglam } from './yazOrtak';

export function yazici(veri: Veri, setVeri: (v: Veri | ((eski: Veri) => Veri)) => void, tazele: (sessiz?: boolean) => Promise<void>, sbVer: SupabaseClient | null = supabase) {
  const sb = sbVer;
  const farm = veri.isletme.id;
  /** Supabase işlemini çalıştırır, sonra verileri yeniler */
  const calistir = async (fn: () => PromiseLike<{ error: PgHata | null }>) => {
    try {
      const { error } = await fn();
      if (error) return hataMesaji(error);
    } catch (e) { return hataMesaji(e as PgHata); }
    // Sürüm 4.92: kayıt yazıldıktan sonra ekranın yenilenememesi "kaydedilemedi" değildir (yoksa aynı kayıt ikinci kez girilir)
    try { await tazele(); } catch { /* ekran sonra yenilenir (VeriContext uyarır) */ }
    return null;
  };
  // Deneme modunda ardışık işlemler (ör. hayvan ekle + fotoğraf) birbirini ezmesin diye güncel veri üzerinden değiştirilir
  const hayvanDegistir = (id: string, f: (a: Hayvan) => Hayvan) => setVeri((v) => ({ ...v, hayvanlar: v.hayvanlar.map((a) => (a.id === id ? f(a) : a)) }));
  /** Deneme modunda hayvanın türetilen alanlarını yeniden hesaplar (yalnız kendi kayıtları olan hayvanlarda) */
  const yenidenTuret = (a: Hayvan): Hayvan => {
    if (a.isDemo && !a.olaylar?.length && !a.tedaviler?.length) return a;
    const r = hayvanTuret({ ...a, saglikKolon: 'Sağlıklı' });
    return a.fotoYolu ? { ...r, foto: a.foto } : r;
  };

  const c: YaziciBaglam = { veri, setVeri, tazele, sb, farm, calistir, hayvanDegistir, yenidenTuret };
  return { ...sutYazici(c), ...hayvanYazici(c), ...yemYazici(c), ...finansYazici(c), ...ayarYazici(c) };
}
export type Yazici = ReturnType<typeof yazici>;
