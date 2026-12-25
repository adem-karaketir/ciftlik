/** Süt, teslimat ve tank – yazma işlemleri (Sürüm 4.59'da yaz.ts'ten ayrıldı). */
import { isoD, r1, sutYaz } from '../lib/format';
import { gunHesapla, type InekSut, type Sagim, sagimAdi, type TopluDegisim } from '../domain/inekSut';
import { ayrimBirlestir, azalmaYap, type Cakisma, cakismaMesaji, cakismaMi, cakismaYap, gunBirlestir, gunOnceki, olcumBirlestir, olcumdenAz, type OlcumCakisma, type SutOnceki } from '../domain/sutBirlestir';
import { hayvanAdi } from '../domain/kupeOku';
import type { SutGun } from '../domain/types';
import { hepsiniAl } from './sayfala';
import { type InekSutGirdi, type PgHata, type SutGirdi, type SutOrtak, type TeslimGirdi, ayKapaliMi, fonksiyonYok, kilitlendiMi, bos, KAYIT_DEGISMEDI, type YaziciBaglam } from './yazOrtak';

const AYRIM_FAZLA = 'Ayrılan süt toplamı, günün toplam sütünden fazla olamaz.';
const SIL_YETKI = 'Süt kaydını yalnız işletme sahibi veya yönetici silebilir.';
const TESLIM_EDILMIS = 'Bu süt teslim edilmiş görünüyor; silinirse teslimatlar girilen sütten fazla kalır. Önce teslimatı iptal edin ya da bu günün miktarını düzeltin.';
const SUT_SIL_EK = "Süt kaydını silmek için Supabase'te 20270301000001_sut_gunu_sil.sql (89. dosya) çalıştırılmalı.";
const ayrilan = (g: SutOnceki) => g.buzagi + g.harici + g.dokulen + g.ilacli;
const farkli = (a: unknown, b: number | null) => Math.abs(Number(a ?? 0) - (b ?? 0)) > 0.05;
const gunYap = (g: SutOnceki): SutGun => ({ total: g.toplam, sold: g.toplam - ayrilan(g), calf: g.buzagi, ext: g.harici, dokulen: g.dokulen, ilacli: g.ilacli, sabah: g.sabah, aksam: g.aksam, tek: g.tek, ilacliOnay: g.ilacliOnay, not: g.not });

/** Onaylar işletmeye, güne ve sağıma bağlıdır: başka yer için verilmiş onay geçmez (Sürüm 4.97) */
const onaylar = (g: SutOrtak, yer: string) => (g.onay ?? []).filter((x) => x.startsWith(yer)).map((x) => x.slice(yer.length));
const sor = (g: SutOrtak, yer: string, L: Cakisma[]) => { g.sorulan?.(L.map((x) => yer + x.onay)); return cakismaMesaji(L); };

export function sutYazici(c: YaziciBaglam) {
  const { veri, setVeri, tazele, sb, farm, calistir } = c;
  /** Günü okur, `yaz` ile birleştirip yazar; araya başka bir kayıt girdiyse ('yeniden') baştan okur (Sürüm 4.92) */
  const surumluYaz = async (t: string, yaz: (s: { gun: SutOnceki | null; surum: number }) => Promise<{ error: PgHata | null } | 'yeniden'>): Promise<{ error: PgHata | null }> => {
    let onceki = -1;
    for (let i = 0; i < 5; i++) {
      const o = await sb!.from('milk_days').select('sabah_l, aksam_l, toplam_l, buzagi_l, harici_l, dokulen_l, ilacli_l, tek_giris, ilacli_ayri_onay, notlar, version').eq('farm_id', farm).eq('tarih', t).limit(1);
      if (o.error) return o;
      const x = o.data?.[0], n = (v: unknown) => (v == null ? null : Number(v));
      const gun: SutOnceki | null = x ? { sabah: n(x.sabah_l), aksam: n(x.aksam_l), toplam: Number(x.toplam_l), buzagi: Number(x.buzagi_l), harici: Number(x.harici_l), dokulen: Number(x.dokulen_l),
        ilacli: Number(x.ilacli_l), tek: !!x.tek_giris, ilacliOnay: !!x.ilacli_ayri_onay, not: x.notlar ?? '' } : null;
      const surum = x ? Number(x.version ?? 1) : 0;
      if (surum === onceki) break; // sürüm aynı ama satır yazılamıyor: yetki engeli
      onceki = surum;
      const r = await yaz({ gun, surum });
      if (r === 'yeniden') continue;
      // Kilitlenmede bütün işlem geri alınmıştır: kısa ve rastgele bir aradan sonra gün baştan okunup yazılır, en çok 5 kez (Sürüm 5.3)
      if (kilitlendiMi(r.error) && i < 4) { onceki = -1; await new Promise((c) => setTimeout(c, 60 + Math.random() * 200)); continue; }
      // Çakışmada ekrandaki veri de yenilensin ki "Kayıtlı olanı göster" güncel değeri getirsin
      if (cakismaMi(r.error?.message)) await tazele(true).catch(() => undefined);
      return r;
    }
    return { error: { code: 'X', message: KAYIT_DEGISMEDI } };
  };
  /** Günün bütün ölçümleri. Bir istekte en çok 1000 satır döner: sonuna kadar okunur, tamamı okunduğu bilinmiyorsa hata döner (eksik okunan inek "boş" sanılmasın) */
  const gunOlcumleri = async (t: string): Promise<{ error: PgHata | null; L: InekSut[] }> => {
    const k = await hepsiniAl((a, b) => sb!.from('cow_milk_records').select('animal_id, sagim, litre, ilacli', { count: 'exact' }).eq('farm_id', farm).eq('tarih', t).order('sagim').order('animal_id').range(a, b), undefined, true);
    return { error: k.error, L: (k.data ?? []).map((x) => ({ hayvanId: String(x.animal_id), tarih: t, sagim: x.sagim as Sagim, litre: x.litre == null ? null : Number(x.litre), ilacli: !!x.ilacli })) };
  };
  return {
    /** Günün sütü (tank). Yalnız kullanıcının değiştirdiği alanlar yazılır; araya başka telefonun kaydı girdiyse yeniden birleştirilir (Sürüm 4.92) */
    async sutKaydet(g: SutGirdi): Promise<string | null> {
      const t = isoD(g.tarih), yer = `${farm}|${t}|gun|`;
      const birlestir = (sunucu: SutOnceki | null) => gunBirlestir(sunucu, { ...g, onay: onaylar(g, yer) });
      /** ölçüm: günün ineklerinde ölçülmüş ilaçlı süt; elle yazılan bunun altına inemez (Sürüm 4.98) */
      const denetle = (r: ReturnType<typeof birlestir>, istenen: number, K: InekSut[]) => {
        const olcum = r1(K.filter((x) => x.tarih === t && x.ilacli).reduce((a, x) => a + (x.litre ?? 0), 0));
        if (istenen < olcum - 0.05) return olcumdenAz(olcum);
        return r.cakisma.length ? sor(g, yer, r.cakisma) : ayrilan(r.yeni) > r.yeni.toplam + 0.001 ? AYRIM_FAZLA : null;
      };
      /** İlaçlı süt kayıtlı olandan aşağı mı isteniyor (onaylanmış ya da daha sorulacak) */
      const azalan = (sunucu: SutOnceki | null, r: ReturnType<typeof birlestir>) => !!sunucu && (sunucu.ilacli - r.yeni.ilacli > 0.05 || r.cakisma.some((x) => x.azalma));
      /** Kullanıcı ilaçlı sütü değiştirmediyse kayıtlı miktar geçerlidir; o da ölçümün altındaysa (eskiden kalmış gün) kaydederken söylenir (Sürüm 5.2) */
      const istenen = (sunucu: SutOnceki | null, r: ReturnType<typeof birlestir>) => (!sunucu || azalan(sunucu, r) ? r1(g.ilacli) : r.yeni.ilacli);
      if (!sb) {
        const eski = veri.sut[t], sunucu = gunOnceki(eski), r = birlestir(sunucu), hata = denetle(r, istenen(sunucu, r), veri.inekSut);
        if (hata) return hata;
        const yeni = gunYap(r.yeni);
        setVeri({ ...veri, sut: { ...veri.sut, [t]: yeni }, tank: { ...veri.tank, litre: veri.tank.litre + yeni.sold - (eski?.sold ?? 0) } });
        g.kaydedilen?.(r.yeni);
        return null;
      }
      return calistir(() => surumluYaz(t, async (s) => {
        const r = birlestir(s.gun), azaliyor = azalan(s.gun, r);
        // Sürüm 5.2: ölçümlere her kayıtta bakılır (5.1'de yalnız yeni gün ve azalma); gün ölçülmüş ilaçlı sütün altında kaydedilmez
        const k = await gunOlcumleri(t);
        if (k.error) return k;
        const hata = denetle(r, istenen(s.gun, r), k.L);
        if (hata) return { error: { code: 'X', message: hata } };
        g.kaydedilen?.(r.yeni);
        if (r.ayni) return { error: null }; // aynı kayıt ikinci kez gönderildi ya da değişiklik yok
        const n = r.yeni, satir = { sabah_l: n.sabah, aksam_l: n.aksam, toplam_l: n.toplam, buzagi_l: n.buzagi, harici_l: n.harici,
          dokulen_l: n.dokulen, ilacli_l: n.ilacli, tek_giris: n.tek, ilacli_ayri_onay: n.ilacliOnay, notlar: bos(n.not) };
        if (!s.gun) {
          const i = await sb.from('milk_days').insert({ farm_id: farm, tarih: t, ...satir });
          return i.error?.code === '23505' ? 'yeniden' : i;
        }
        if (azaliyor) { // 79. dosya: onaylanan azalma ayrı işlevle yazılır; doğrudan güncellemede veritabanı eski miktarı korur
          const o = await sb.rpc('gun_sut_kaydet_onayli', { p_farm: farm, p_tarih: t, p_surum: s.surum, p_sabah: n.sabah, p_aksam: n.aksam, p_toplam: n.toplam, p_buzagi: n.buzagi, p_harici: n.harici,
            p_dokulen: n.dokulen, p_ilacli: n.ilacli, p_tek: n.tek, p_ilacli_onay: n.ilacliOnay, p_not: bos(n.not) });
          if (o.error?.code === 'PT409') return 'yeniden';
          if (!fonksiyonYok(o.error)) return o;
        }
        const u = await sb.from('milk_days').update(satir).eq('farm_id', farm).eq('tarih', t).eq('version', s.surum).select('id');
        return u.error || u.data?.length ? u : 'yeniden';
      }));
    },

    /** Hayvan bazlı sağım: her inek için ayrı kayıt (cow_milk_records), günün toplamı milk_days'e yeniden hesaplanarak yazılır */
    async inekSutKaydet(g: InekSutGirdi): Promise<string | null> {
      const t = isoD(g.tarih), yer = `${farm}|${t}|${g.sagim}|`, onay = onaylar(g, yer);
      const l = (n: number | null) => (n == null ? 'boş' : sutYaz(n));
      const satir = (c: OlcumCakisma) => { const h = veri.hayvanlar.find((x) => x.id === c.hayvanId); 
        // Ekranda aynı görünen iki inek karışmasın: tam küpe numarası da yazılır (onay zaten hayvanın kimliğiyledir)
        const ad = !h ? 'İnek' : veri.hayvanlar.some((x) => x.id !== h.id && hayvanAdi(x) === hayvanAdi(h)) ? `${hayvanAdi(h)} (${h.kupe})` : hayvanAdi(h);
        return cakismaYap(`${ad}: sizinki ${l(c.benim)}, kayıtlı olan ${l(c.kayitli)}`, 'Ölçüm', c.kayitli, c.benim, c.hayvanId); };
      const degisim = (d: TopluDegisim) => cakismaYap(`${d.ad}: sizinki ${l(d.yeni)}, kayıtlı olan ${sutYaz(d.kayitli)}`, d.ad, d.kayitli, d.yeni);
      const birlestir = (sunucu: SutOnceki | null, K: InekSut[]) => {
        const o = olcumBirlestir(K, g.tarih, g.sagim, g.olcumler, (c) => onay.includes(satir(c).onay)), a = ayrimBirlestir(sunucu, { ...g, onay });
        const hesap = (azalt: boolean) => gunHesapla(K, o.kayitlar, g.tarih, g.sagim, sunucu && gunYap(sunucu), azalt), on = hesap(false);
        // Ayrılmış ilaçlı süt azalacaksa (toplam aynı kalsa bile) ayrıca sorulur; onaylanmadan satışa geçmez (4.97; 4.98'de her azalmada)
        const dusen = on.ilacliDusen && azalmaYap(g.tarih, sagimAdi(g.sagim), on.ilacliDusen.kayitli, on.ilacliDusen.yeni ?? 0), azalt = !!dusen && onay.includes(dusen.onay), gt = azalt ? hesap(true) : on;
        // Sürüm 4.93: toplu girilmiş miktarın yerine ölçümler ancak kullanıcı iki miktarı görüp onaylarsa geçer (80 L sessizce 12 L olmasın)
        const toplu = [...[on.toplu, on.silinen].flatMap((x) => (x ? [degisim(x)] : [])), ...(dusen ? [dusen] : [])].filter((x) => !onay.includes(x.onay));
        const cakisma = [...o.cakisma.map(satir), ...toplu, ...a.cakisma];
        const yeni: SutOnceki = { ...a.yeni, sabah: gt.sabah, aksam: gt.aksam, toplam: gt.toplam, ilacli: gt.ilacli, tek: gt.tek };
        return { o, yeni, azalt, hata: cakisma.length ? sor(g, yer, cakisma) : ayrilan(yeni) > yeni.toplam + 0.001 ? AYRIM_FAZLA : null };
      };
      if (!sb) {
        const r = birlestir(gunOnceki(veri.sut[t]), veri.inekSut);
        if (r.hata) return r.hata;
        const gun = gunYap(r.yeni);
        setVeri((v) => ({ ...v, inekSut: r.o.kayitlar, sut: { ...v.sut, [t]: gun }, tank: { ...v.tank, litre: v.tank.litre + gun.sold - (v.sut[t]?.sold ?? 0) } }));
        g.kaydedilen?.(r.yeni, r.o.kayitlar);
        return null;
      }
      return calistir(() => surumluYaz(t, async (s) => {
        const k = await gunOlcumleri(t);
        if (k.error) return k;
        const r = birlestir(s.gun, k.L);
        if (r.hata) return { error: { code: 'X', message: r.hata } };
        // Önceden ölçülmüş ama kullanıcının sildiği inek "ölçülmedi" (litre boş) olur; yalnız değişen ölçümler yazılır
        const satirlar = r.o.degisen.map((o) => ({ animal_id: o.hayvanId, litre: o.litre, ilacli: o.ilacli }));
        const arg = { p_farm: farm, p_tarih: t, p_sagim: g.sagim, p_olcumler: satirlar, p_buzagi: r.yeni.buzagi, p_harici: r.yeni.harici, p_dokulen: r.yeni.dokulen,
          p_ilacli_onay: r.yeni.ilacliOnay, p_not: bos(r.yeni.not) };
        /**
         * 76. dosya çalışıyorsa günün toplamını veritabanı bu dosyayla aynı kuralla kurmuştur. Yoksa 54. dosyanın eski kuralı son ölçüm
         * silinince toplamı bırakır, "günlük toplam"ı ezer: fark varsa gün, az önce yazılan sürüm koşuluyla düzeltilir.
         */
        const bitir = async (y: { error: PgHata | null; data?: unknown }): Promise<{ error: PgHata | null }> => {
          if (y.error) return y;
          const d = (y.data ?? {}) as { sabah?: number | null; aksam?: number | null; toplam?: number; ilacli?: number; tek?: boolean; kural?: number }, n = r.yeni;
          if (d.kural) g.kaydedilen?.({ ...n, sabah: d.sabah ?? null, aksam: d.aksam ?? null, toplam: Number(d.toplam), ilacli: Number(d.ilacli), tek: !!d.tek }, r.o.kayitlar);
          else {
            if (d.toplam != null && (n.tek || farkli(d.toplam, n.toplam) || farkli(d.sabah, n.sabah) || farkli(d.aksam, n.aksam) || farkli(d.ilacli, n.ilacli))) {
              const u = await sb.from('milk_days').update({ sabah_l: n.sabah, aksam_l: n.aksam, toplam_l: n.toplam, ilacli_l: n.ilacli, tek_giris: n.tek }).eq('farm_id', farm).eq('tarih', t).eq('version', s.surum + 1).select('id');
              if (u.error) return u;
              if (!u.data?.length) return { error: { code: 'X', message: 'İneklerin ölçümleri yazıldı ama günün toplamı bu arada başka bir telefondan değişti. Günü açıp toplamı kontrol edin.' } };
            }
            g.kaydedilen?.(n, r.o.kayitlar);
          }
          return y;
        };
        // 75. dosya: gün okunduktan sonra değiştiyse veritabanı yazmaz (PT409), yeniden okunup birleştirilir
        // 79. dosya: onaylanan ilaçlı süt miktarı ayrı işlevle söylenir; söylenmeyen azalma yazılmaz. Dosya yoksa 76 zaten ölçümlerdekini yazar
        const o = r.azalt ? await sb.rpc('inek_sut_kaydet_onayli', { ...arg, p_surum: s.surum, p_ilacli: r.yeni.ilacli }) : null;
        const y = o && !fonksiyonYok(o.error) ? o : await sb.rpc('inek_sut_kaydet_surumlu', { ...arg, p_surum: s.surum });
        if (y.error?.code === 'PT409') return 'yeniden';
        if (!fonksiyonYok(y.error)) return bitir(y);
        // Sürüm 4.30 (rapor 4, H-01): 75. dosya yoksa 54. dosyadaki işlev; o da yoksa eski yol (toplamı telefon hesaplar)
        const rpc = await sb.rpc('inek_sut_kaydet', arg);
        if (!fonksiyonYok(rpc.error)) return bitir(rpc);
        if (satirlar.length) {
          const c = await sb.from('cow_milk_records').upsert(satirlar.map((x) => ({ ...x, farm_id: farm, tarih: t, sagim: g.sagim })), { onConflict: 'animal_id,tarih,sagim' });
          if (c.error) return c;
        }
        g.kaydedilen?.(r.yeni, r.o.kayitlar);
        return sb.from('milk_days').upsert({
          farm_id: farm, tarih: t, sabah_l: r.yeni.sabah, aksam_l: r.yeni.aksam, toplam_l: r.yeni.toplam, buzagi_l: r.yeni.buzagi, harici_l: r.yeni.harici,
          dokulen_l: r.yeni.dokulen, ilacli_l: r.yeni.ilacli, tek_giris: r.yeni.tek, ilacli_ayri_onay: r.yeni.ilacliOnay, notlar: bos(r.yeni.not),
        }, { onConflict: 'farm_id,tarih' });
      }));
    },

    /** Yanlış girilen günü ve o günün inek ölçümlerini siler (Sürüm 5.22, 89. dosya). `gorulen`: ekranda yazan toplam; bu arada değiştiyse silinmez */
    async sutSil(tarih: Date, gorulen: number): Promise<string | null> {
      const t = isoD(tarih), kapali = ayKapaliMi(veri, tarih);
      if (kapali) return kapali;
      if (!sb) {
        const g = veri.sut[t];
        if (!g) return null;
        if (veri.isletme.rol === 'personel') return SIL_YETKI;
        // Deneme tankı tarih sırasıyla hesaplanmaz: o günden sonra teslimat varsa süt verilmiş sayılır
        if (g.sold > veri.tank.litre + 0.05 || veri.teslimatlar.some((x) => isoD(x.d) >= t)) return TESLIM_EDILMIS;
        const sut = Object.fromEntries(Object.entries(veri.sut).filter(([k]) => k !== t));
        setVeri({ ...veri, sut, inekSut: veri.inekSut.filter((x) => x.tarih !== t), tank: { ...veri.tank, litre: veri.tank.litre - g.sold } });
        return null;
      }
      return calistir(async () => {
        const r = await sb.rpc('gun_sut_sil', { p_farm: farm, p_tarih: t, p_toplam: gorulen });
        if (fonksiyonYok(r.error)) return { error: { code: 'X', message: SUT_SIL_EK } };
        if (r.error?.code === 'PT409') { await tazele(true).catch(() => undefined); return { error: { code: 'X', message: r.error.message } }; }
        return r;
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
