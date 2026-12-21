/** Gelir-gider, kooperatif carisi, ay kapatma ve fiyatlar – yazma işlemleri (Sürüm 4.59'da yaz.ts'ten ayrıldı). */
import { isoD, today } from '../lib/format';
import { type Veri } from './kaynak';
import type { KoopHareket } from '../domain/types';
import { GG_EK, type KoopGirdi, type FiyatGirdi, URUN_DB, type GGGirdi, bos, ayBasi, ayKapaliMi, fiyatEkleDemo, type YaziciBaglam } from './yazOrtak';

export function finansYazici(c: YaziciBaglam) {
  const { veri, setVeri, sb, farm, calistir } = c;
  return {
    async ggKaydet(g: GGGirdi, id?: string): Promise<string | null> {
      if (!(g.tutar > 0)) return 'Tutarı girin.';
      if (g.d > today()) return 'Tarih ileri bir gün olamaz.';
      const temiz = { ...g, kategori: g.kategori.trim(), tutar: Math.round(g.tutar * 100) / 100, ac: bos(g.ac) ?? undefined, tedarikci: bos(g.tedarikci) ?? undefined };
      if (!sb) {
        setVeri((v) => ({ ...v, gelirGider: id ? v.gelirGider.map((x) => (x.id === id ? { ...x, ...temiz } : x)) : [{ id: 'ygg' + Date.now(), ...temiz }, ...v.gelirGider] }));
        return null;
      }
      if (!veri.ggEki) return GG_EK;
      const satir = { tarih: isoD(temiz.d), tur: temiz.tur, kategori: temiz.kategori, tutar: temiz.tutar, aciklama: temiz.ac ?? null, animal_id: temiz.hayvanId ?? null, tedarikci: temiz.tedarikci ?? null };
      return calistir(async () => {
        const r = id ? await sb.from('finance_entries').update(satir).eq('id', id).select('id') : await sb.from('finance_entries').insert({ farm_id: farm, ...satir }).select('id');
        if (!r.error && !r.data?.length) return { error: { code: '42501', message: 'permission' } };
        return r;
      });
    },
    async ggSil(id: string): Promise<string | null> {
      if (!sb) { setVeri((v) => ({ ...v, gelirGider: v.gelirGider.filter((x) => x.id !== id) })); return null; }
      if (!veri.ggEki) return GG_EK;
      return calistir(async () => {
        const r = await sb.from('finance_entries').delete().eq('id', id).select('id');
        if (!r.error && !r.data?.length) return { error: { code: '42501', message: 'permission' } };
        return r;
      });
    },

    /* ---------- Aşı (Sürüm 3.24) ---------- */
    /** Elle cari hareketi. tutar işaretli gelir: + alacağı artırır, − azaltır. */
    async koopEkle(g: KoopGirdi): Promise<string | null> {
      const kapali = ayKapaliMi(veri, g.tarih);
      if (kapali) return kapali;
      if (!sb) {
        setVeri((v) => ({ ...v, koop: [...v.koop, { id: Date.now(), uid: 'y' + Date.now(), d: g.tarih, tur: g.tur, ac: g.aciklama.trim(), tutar: Math.round(g.tutar * 100) / 100 }] }));
        return null;
      }
      return calistir(() => sb.from('coop_ledger').insert({ farm_id: farm, tarih: isoD(g.tarih), tur: g.tur, aciklama: g.aciklama.trim(), tutar: Math.round(g.tutar * 100) / 100 }));
    },

    /** Elle girilmiş hareketi iptal eder (ters kayıt bugünün tarihiyle atılır) */
    async koopIptal(h: KoopHareket): Promise<string | null> {
      const kapali = ayKapaliMi(veri, today());
      if (kapali) return kapali;
      if (!sb) {
        setVeri((v) => ({ ...v, koop: [...v.koop.map((x) => (x.uid === h.uid ? { ...x, iptal: true } : x)),
          { id: Date.now(), uid: 'y' + Date.now(), d: today(), tur: h.tur, ac: 'İptal: ' + h.ac, tutar: -h.tutar, mik: h.mik == null ? undefined : -h.mik, birim: h.birim, tersId: h.uid }] }));
        return null;
      }
      // Asıl değerler veritabanında asıl kayıttan yeniden alınır; burada gönderilenler yalnız yedektir
      return calistir(() => sb.from('coop_ledger').insert({ farm_id: farm, tarih: isoD(today()), tur: h.tur, aciklama: 'İptal: ' + h.ac, tutar: -h.tutar,
        miktar: h.mik == null ? null : -h.mik, birim: h.birim ?? null, ters_kayit_id: h.uid }));
    },

    async ayKapat(ay: Date, kapanis: number): Promise<string | null> {
      if (!sb) {
        setVeri((v) => ({ ...v, kapanislar: [...v.kapanislar.filter((k) => isoD(k.ay) !== isoD(ayBasi(ay))), { ay: ayBasi(ay), durum: 'kapali', kapanis, zaman: new Date() }] }));
        return null;
      }
      return calistir(() => sb.rpc('koop_ay_kapat', { p_farm: farm, p_ay: isoD(ay) }));
    },

    async ayAc(ay: Date, gerekce: string): Promise<string | null> {
      if (!sb) {
        setVeri((v) => ({ ...v, kapanislar: v.kapanislar.map((k) => (isoD(k.ay) === isoD(ayBasi(ay)) ? { ...k, durum: 'yeniden_acik', gerekce } : k)) }));
        return null;
      }
      return calistir(() => sb.rpc('koop_ay_ac', { p_farm: farm, p_ay: isoD(ay), p_gerekce: gerekce }));
    },


    /* ---------- Gelişmiş ayarlar (işletme geneli; Sürüm 3.18) ---------- */
    /** Deneme modu: kooperatifin fiyatlarını fiyat listesine uygular (Supabase'te bunu veritabanı yapar; Sürüm 3.95) */
    demoFiyatlariAyarla(fn: (f: Veri['fiyatlar']) => Veri['fiyatlar']): void {
      if (sb) return;
      setVeri((v) => { const n = fn(v.fiyatlar); return n === v.fiyatlar ? v : { ...v, fiyatlar: n }; });
    },
    async fiyatGir(f: FiyatGirdi): Promise<string | null> {
      if (!sb) { setVeri((v) => fiyatEkleDemo(v, f)); return null; }
      const torba = f.kod === 'sutyem' || f.kod === 'besiyem' || f.kod === 'buzyem'
        ? veri.yemler.find((y) => y.fiyatKod === f.kod && y.torbaKg)?.torbaKg ?? 50 : null;
      return calistir(() => sb.from('price_entries').upsert({ farm_id: farm, urun: URUN_DB[f.kod], torba_kg: torba, fiyat: f.fiyat, gecerlilik: isoD(f.tarih),
        kaynak: f.kaynak ?? 'elle', aciklama: bos(f.not) }, { onConflict: 'farm_id,urun,gecerlilik' }));
    },
  };
}
