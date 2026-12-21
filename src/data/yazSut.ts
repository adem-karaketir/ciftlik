/** Süt, teslimat ve tank – yazma işlemleri (Sürüm 4.59'da yaz.ts'ten ayrıldı). */
import { isoD } from '../lib/format';
import { gunToplami, kayitlariBirlestir } from '../domain/inekSut';
import type { SutGun } from '../domain/types';
import { type InekSutGirdi, type SutGirdi, type TeslimGirdi, fonksiyonYok, bos, type YaziciBaglam } from './yazOrtak';

export function sutYazici(c: YaziciBaglam) {
  const { veri, setVeri, sb, farm, calistir } = c;
  return {
    async sutKaydet(g: SutGirdi): Promise<string | null> {
      const sold = g.toplam - g.buzagi - g.harici - g.dokulen - g.ilacli;
      if (!sb) {
        const eski = veri.sut[isoD(g.tarih)];
        const yeni: SutGun = { total: g.toplam, sold, calf: g.buzagi, ext: g.harici, dokulen: g.dokulen, ilacli: g.ilacli, sabah: g.sabah, aksam: g.aksam, tek: g.tek, ilacliOnay: g.ilacliOnay, not: g.not };
        setVeri({ ...veri, sut: { ...veri.sut, [isoD(g.tarih)]: yeni }, tank: { ...veri.tank, litre: veri.tank.litre + sold - (eski?.sold ?? 0) } });
        return null;
      }
      return calistir(() => sb.from('milk_days').upsert({
        farm_id: farm, tarih: isoD(g.tarih), sabah_l: g.sabah, aksam_l: g.aksam, toplam_l: g.toplam, buzagi_l: g.buzagi, harici_l: g.harici,
        dokulen_l: g.dokulen, ilacli_l: g.ilacli, tek_giris: g.tek, ilacli_ayri_onay: g.ilacliOnay, notlar: bos(g.not),
      }, { onConflict: 'farm_id,tarih' }));
    },

    /** Hayvan bazlı sağım: her inek için ayrı kayıt (cow_milk_records), günün toplamı milk_days'e yeniden hesaplanarak yazılır */
    async inekSutKaydet(g: InekSutGirdi): Promise<string | null> {
      const t = isoD(g.tarih);
      const yeniK = kayitlariBirlestir(veri.inekSut, g.tarih, g.sagim, g.olcumler);
      const mevcut = veri.sut[t];
      const gt = gunToplami(yeniK, g.tarih, mevcut);
      if (gt.toplam < g.buzagi + g.harici + g.dokulen + gt.ilacli) return 'Ayrılan süt toplamı, günün toplam sütünden fazla olamaz.';
      const sold = gt.toplam - g.buzagi - g.harici - g.dokulen - gt.ilacli;
      const gun: SutGun = { total: gt.toplam, sold, calf: g.buzagi, ext: g.harici, dokulen: g.dokulen, ilacli: gt.ilacli, sabah: gt.sabah, aksam: gt.aksam, tek: false, ilacliOnay: g.ilacliOnay, not: g.not };
      if (!sb) {
        setVeri((v) => ({ ...v, inekSut: yeniK, sut: { ...v.sut, [t]: gun }, tank: { ...v.tank, litre: v.tank.litre + sold - (v.sut[t]?.sold ?? 0) } }));
        return null;
      }
      // Önceden ölçülmüş ama şimdi boş bırakılan inek "ölçülmedi" (litre boş) olarak güncellenir; silme yetkisi gerekmez
      // Yalnız değişen ölçümler yazılır (İşlem geçmişi her kayıtta 15 satır dolmasın)
      const onceki = new Map(veri.inekSut.filter((k) => k.tarih === t && k.sagim === g.sagim).map((k) => [k.hayvanId, k]));
      const satirlar = g.olcumler.filter((o) => { const e = onceki.get(o.hayvanId); return e ? e.litre !== o.litre || e.ilacli !== o.ilacli : o.litre != null; })
        .map((o) => ({ farm_id: farm, animal_id: o.hayvanId, tarih: t, sagim: g.sagim, litre: o.litre, ilacli: o.ilacli }));
      return calistir(async () => {
        // Sürüm 4.30 (rapor 4, H-01): günün toplamı veritabanında hesaplanır; iki telefon aynı anda girse de toplam bozulmaz.
        // 54. dosya henüz çalıştırılmadıysa eski yoldan (toplamı telefon hesaplar) devam edilir.
        const rpc = await sb.rpc('inek_sut_kaydet', { p_farm: farm, p_tarih: t, p_sagim: g.sagim,
          p_olcumler: satirlar.map((x) => ({ animal_id: x.animal_id, litre: x.litre, ilacli: x.ilacli })),
          p_buzagi: g.buzagi, p_harici: g.harici, p_dokulen: g.dokulen, p_ilacli_onay: g.ilacliOnay, p_not: bos(g.not) });
        if (!fonksiyonYok(rpc.error)) return rpc;
        if (satirlar.length) {
          const r = await sb.from('cow_milk_records').upsert(satirlar, { onConflict: 'animal_id,tarih,sagim' });
          if (r.error) return r;
        }
        return sb.from('milk_days').upsert({
          farm_id: farm, tarih: t, sabah_l: gt.sabah, aksam_l: gt.aksam, toplam_l: gt.toplam, buzagi_l: g.buzagi, harici_l: g.harici,
          dokulen_l: g.dokulen, ilacli_l: gt.ilacli, tek_giris: false, ilacli_ayri_onay: g.ilacliOnay, notlar: bos(g.not),
        }, { onConflict: 'farm_id,tarih' });
      });
    },

    async teslimEt(t: TeslimGirdi): Promise<string | null> {
      if (!sb) {
        const tutar = Math.round(t.kabulKg * t.bf * 100) / 100;
        // işlevsel güncelleme: art arda birkaç teslimat (kooperatiften karneye aktarma) birbirini ezmez
        const no = Date.now() + Math.random();
        setVeri((v) => ({ ...v, teslimatlar: [{ id: 'y' + no, d: t.tarih, teslimKg: t.teslimKg, kabulKg: t.kabulKg, bf: t.bf, tutar, kgL: v.kgL, koop: t.koop || undefined }, ...v.teslimatlar].sort((a, b) => b.d.getTime() - a.d.getTime()),
          koop: [...v.koop, { id: no, d: t.tarih, tur: 'sut', ac: 'Süt teslimatı (Kooperatif)', mik: t.kabulKg, birim: 'L', bf: t.bf, tutar }],
          tank: { ...v.tank, litre: v.tank.litre - t.teslimKg / v.kgL } }));
        return null;
      }
      return calistir(() => sb.from('milk_deliveries').insert({ farm_id: farm, tarih: isoD(t.tarih), teslim_kg: t.teslimKg, kabul_kg: t.kabulKg, kg_l: 1, birim_fiyat: t.bf }));
    },

    async teslimatSil(id: string): Promise<string | null> {
      if (!sb) {
        const t = veri.teslimatlar.find((x) => x.id === id);
        if (!t) return null;
        setVeri({ ...veri, teslimatlar: veri.teslimatlar.filter((x) => x.id !== id),
          koop: [...veri.koop, { id: Date.now(), d: t.d, tur: 'sut', ac: 'Süt teslimatı iptali', mik: -t.kabulKg, birim: 'L', bf: t.bf, tutar: -t.tutar }],
          tank: { ...veri.tank, litre: veri.tank.litre + t.teslimKg / t.kgL } });
        return null;
      }
      return calistir(async () => {
        const r = await sb.from('milk_deliveries').delete().eq('id', id).select('id');
        if (!r.error && !r.data?.length) return { error: { code: '42501', message: 'permission' } };
        return r;
      });
    },

    async tankSay(litre: number): Promise<string | null> {
      if (!sb) { setVeri({ ...veri, tank: { ...veri.tank, litre, sayim: new Date() } }); return null; }
      return calistir(async () => {
        const r = await sb.from('farm_settings').update({ tank_sayim_zamani: new Date().toISOString(), tank_sayim_l: litre }).eq('farm_id', farm).select('farm_id');
        if (r.error) return r;
        if (!r.data?.length) return { error: { code: '42501', message: 'permission' } };
        await sb.from('configuration_history').insert({ farm_id: farm, ayar: 'Tank sayımı', eski_deger: String(veri.tank.litre), yeni_deger: String(litre) });
        return { error: null };
      });
    },

    /** Tank kapasitesi (L) ve süt yoğunluğu (kg/L) — yalnız sahip ve yönetici */
    async tankAyarKaydet(kapasite: number, kgL: number): Promise<string | null> {
      if (!sb) { setVeri({ ...veri, tank: { ...veri.tank, kapasite }, kgL }); return null; }
      return calistir(async () => {
        const r = await sb.from('farm_settings').update({ tank_kapasite_l: kapasite, kg_l: 1 }).eq('farm_id', farm).select('farm_id');
        if (r.error) return r;
        if (!r.data?.length) return { error: { code: '42501', message: 'permission' } };
        const gecmis = [] as { farm_id: string; ayar: string; eski_deger: string; yeni_deger: string }[];
        if (kapasite !== veri.tank.kapasite) gecmis.push({ farm_id: farm, ayar: 'Tank kapasitesi (L)', eski_deger: String(veri.tank.kapasite), yeni_deger: String(kapasite) });
        if (gecmis.length) await sb.from('configuration_history').insert(gecmis);
        return { error: null };
      });
    },
  };
}
