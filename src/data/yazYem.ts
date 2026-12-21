/** Yem alımı, sayım, iptal, rasyon ve yem kartı – yazma işlemleri (Sürüm 4.59'da yaz.ts'ten ayrıldı). */
import { isoD, today } from '../lib/format';
import { type Veri } from './kaynak';
import { isimAnahtar } from '../domain/hayvan';
import { rasyonDonemiYaz } from '../domain/karlilik';
import type { YemHareket } from '../domain/types';
import { type YemAlimGirdi, type YemKartGirdi, URUN_DB, bos, fiyatEkleDemo, type YaziciBaglam } from './yazOrtak';

export function yemYazici(c: YaziciBaglam) {
  const { veri, setVeri, sb, farm, calistir } = c;
  return {
    async yemAlim(g: YemAlimGirdi): Promise<string | null> {
      const y = veri.yemler.find((x) => x.id === g.feedId);
      if (!y) return 'Yem bulunamadı.';
      const kgFiyat = g.kgFiyat ?? (g.torba && g.torbaFiyat ? (g.torba * g.torbaFiyat) / g.kg : undefined);
      const tutar = g.torba && g.torbaFiyat ? g.torba * g.torbaFiyat : kgFiyat ? g.kg * kgFiyat : 0;
      if (g.tedarikci === 'Kooperatif' && !(tutar > 0)) return 'Kooperatiften alınan yemin fiyatını girin (cariye borç yazılacak).';
      const fiyatKaydi = g.fiyatListesine && y.fiyatKod && g.torbaFiyat ? { kod: y.fiyatKod, fiyat: g.torbaFiyat, tarih: g.tarih } : null;
      if (!sb) {
        const id = 'y' + Date.now();
        setVeri((v) => {
          let x: Veri = { ...v, yemler: v.yemler.map((f) => (f.id === g.feedId ? { ...f, kg: f.kg + g.kg, ortKgFiyat: kgFiyat ?? f.ortKgFiyat } : f)),
            yemHareket: [{ id, feedId: g.feedId, d: g.tarih, tur: 'alim', kg: g.kg, torba: g.torba, torbaFiyat: g.torbaFiyat, kgFiyat, tedarikci: g.tedarikci, not: g.not, zaman: new Date() }, ...v.yemHareket] };
          if (g.tedarikci === 'Kooperatif')
            x = { ...x, koop: [...x.koop, { id: Date.now(), otomatik: true, d: g.tarih, tur: 'yem', ac: `Yem alımı – ${y.ad}${g.torba ? ` (${g.torba} torba)` : ''}`, mik: g.torba ?? g.kg,
              birim: g.torba ? 'torba' : 'kg', bf: g.torbaFiyat ?? kgFiyat, tutar: -Math.round(tutar * 100) / 100, yemKod: y.fiyatKod }] };
          if (fiyatKaydi) x = fiyatEkleDemo(x, fiyatKaydi);
          return x;
        });
        return null;
      }
      return calistir(async () => {
        const r = await sb.from('stock_movements').insert({ farm_id: farm, feed_id: g.feedId, tarih: isoD(g.tarih), tur: 'alim', kg: g.kg,
          torba_adet: g.torba ?? null, torba_fiyat: g.torbaFiyat ?? null, birim_fiyat_kg: kgFiyat == null ? null : Math.round(kgFiyat * 1000) / 1000,
          tedarikci: g.tedarikci, aciklama: bos(g.not) });
        if (r.error || !fiyatKaydi) return r;
        return sb.from('price_entries').upsert({ farm_id: farm, urun: URUN_DB[fiyatKaydi.kod], torba_kg: y.torbaKg ?? null, fiyat: fiyatKaydi.fiyat,
          gecerlilik: isoD(fiyatKaydi.tarih), kaynak: 'yem_alimi' }, { onConflict: 'farm_id,urun,gecerlilik' });
      });
    },

    /** Stok sayımı: sayılan miktar ile kayıttaki stok arasındaki fark düzeltme olarak yazılır */
    async yemSayim(feedId: string, sayilanKg: number, not?: string): Promise<string | null> {
      const y = veri.yemler.find((x) => x.id === feedId);
      if (!y) return 'Yem bulunamadı.';
      const fark = Math.round((sayilanKg - y.kg) * 10) / 10;
      if (fark === 0) return null;
      if (!sb) {
        setVeri((v) => ({ ...v, yemler: v.yemler.map((f) => (f.id === feedId ? { ...f, kg: sayilanKg } : f)),
          yemHareket: [{ id: 'y' + Date.now(), feedId, d: today(), tur: 'duzeltme', kg: fark, not: bos(not) ?? 'Stok sayımı', zaman: new Date() }, ...v.yemHareket] }));
        return null;
      }
      return calistir(() => sb.from('stock_movements').insert({ farm_id: farm, feed_id: feedId, tarih: isoD(today()), tur: 'duzeltme', kg: fark,
        kaynak: 'sayim', aciklama: bos(not) ?? 'Stok sayımı' }));
    },

    /** Alım veya düzeltmeyi iptal eder: ters kayıt atılır (kooperatif alımında cariden de düşer) */
    async yemIptal(h: YemHareket): Promise<string | null> {
      if (!sb) {
        setVeri((v) => {
          const y = v.yemler.find((f) => f.id === h.feedId);
          let x: Veri = { ...v, yemler: v.yemler.map((f) => (f.id === h.feedId ? { ...f, kg: f.kg - h.kg } : f)),
            yemHareket: [{ ...h, id: 'y' + Date.now(), d: today(), kg: -h.kg, torba: h.torba == null ? undefined : -h.torba, tersId: h.id, iptal: false, zaman: new Date() },
              ...v.yemHareket.map((m) => (m.id === h.id ? { ...m, iptal: true } : m))] };
          if (h.tur === 'alim' && h.tedarikci === 'Kooperatif') {
            const tutar = h.torba && h.torbaFiyat ? h.torba * h.torbaFiyat : h.kg * (h.kgFiyat ?? 0);
            x = { ...x, koop: [...x.koop, { id: Date.now(), d: today(), tur: 'yem', ac: `İptal: Yem alımı – ${y?.ad ?? ''}`, mik: -(h.torba ?? h.kg), birim: h.torba ? 'torba' : 'kg', bf: h.torbaFiyat, tutar: Math.round(tutar * 100) / 100 }] };
          }
          return x;
        });
        return null;
      }
      return calistir(() => sb.from('stock_movements').insert({ farm_id: farm, feed_id: h.feedId, tarih: isoD(today()), tur: h.tur, kg: 0, ters_kayit_id: h.id }));
    },

    /** Grubun rasyonu (kg/baş/gün). Boş kalem listesi rasyonu kaldırır. Yeni rasyon bugünden geçerlidir. */
    async rasyonKaydet(grup: string, kalemler: Record<string, number>): Promise<string | null> {
      const temiz = Object.fromEntries(Object.entries(kalemler).filter(([, kg]) => kg > 0));
      if (!sb) {
        setVeri((v) => { const r = { ...v.rasyon }; if (Object.keys(temiz).length) r[grup] = temiz; else delete r[grup];
          return { ...v, rasyon: r, rasyonGecmis: rasyonDonemiYaz(v.rasyonGecmis ?? [], 'grup', grup, temiz, isoD(today())) }; });
        return null;
      }
      return calistir(() => sb.rpc('rasyon_kaydet', { p_farm: farm, p_grup: grup, p_kalemler: Object.entries(temiz).map(([feed_id, kg]) => ({ feed_id, kg })) }));
    },

    /**
     * Sürüm 4.49 (Bölüm 25.4): hayvana özel rasyon (kg/baş/gün). Boş kalem listesi özel rasyonu kaldırır, hayvan grubunun rasyonuna döner.
     * Yeni rasyon bugünden geçerlidir; geçmiş tüketim değişmez.
     */
    async hayvanRasyonKaydet(hayvanId: string, kalemler: Record<string, number>): Promise<string | null> {
      const temiz = Object.fromEntries(Object.entries(kalemler).filter(([, kg]) => kg > 0));
      if (!sb) {
        setVeri((v) => { const r = { ...(v.hayvanRasyon ?? {}) }; if (Object.keys(temiz).length) r[hayvanId] = temiz; else delete r[hayvanId];
          return { ...v, hayvanRasyon: r, rasyonGecmis: rasyonDonemiYaz(v.rasyonGecmis ?? [], 'hayvan', hayvanId, temiz, isoD(today())) }; });
        return null;
      }
      return calistir(() => sb.rpc('rasyon_hayvan_kaydet', { p_farm: farm, p_animal: hayvanId, p_kalemler: Object.entries(temiz).map(([feed_id, kg]) => ({ feed_id, kg })) }));
    },

    async yemKartKaydet(g: YemKartGirdi, id?: string): Promise<string | null> {
      const ad = g.ad.trim().replace(/\s+/g, ' ');
      if (veri.yemler.some((y) => y.id !== id && isimAnahtar(y.ad) === isimAnahtar(ad))) return 'Bu adla bir yem zaten var.';
      if (!sb) {
        setVeri((v) => {
          const alan = { ad, grup: g.grup, torbaKg: g.torbaKg, balyaKg: g.balyaKg, fiyatKod: g.fiyatKod, minStokKg: g.minStokKg, besin: g.besin };
          return { ...v, yemler: id ? v.yemler.map((y) => (y.id === id ? { ...y, ...alan } : y)) : [...v.yemler, { id: 'y' + Date.now(), kg: 0, ortKgFiyat: 0, ...alan }] };
        });
        return null;
      }
      const satir = { ad, grup: g.grup, torba_kg: g.torbaKg ?? null, balya_kg: g.balyaKg ?? null, fiyat_urunu: g.fiyatKod ? URUN_DB[g.fiyatKod] : null, min_stok_kg: g.minStokKg ?? null,
        // besin sütunu yalnız ek çalıştırıldıysa yazılır (Sürüm 3.68)
        ...(veri.besinEki ? { besin: g.besin && Object.values(g.besin).some((v) => v != null) ? g.besin : null } : {}) };
      return calistir(async () => {
        const r = id ? await sb.from('feeds').update(satir).eq('id', id).select('id') : await sb.from('feeds').insert({ farm_id: farm, ...satir }).select('id');
        if (!r.error && !r.data?.length) return { error: { code: '42501', message: 'permission' } };
        return r;
      });
    },


    /* ---------- Kooperatif carisi ---------- */
  };
}
