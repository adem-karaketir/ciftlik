/**
 * Yazma işlemleri (Aşama 3a). Supabase bağlıysa veritabanına yazar; deneme modunda bellekteki veriyi günceller.
 * Her işlem hata yoksa null, varsa kullanıcıya gösterilecek Türkçe mesaj döndürür.
 */
import { supabase } from '../lib/supabase';
import type { SupabaseClient } from '@supabase/supabase-js';
import { fotoKucult, kareFoto } from '../lib/foto';
import { isoD, today, addDays } from '../lib/format';
import { hayvanFoto, hayvanTuret, type IsletmeAyar, type IsletmeTipi, type Konum, type SutAlici, type Veri, type YemTedarik } from './kaynak';
import { isimAnahtar, kupeAnahtar, kupeBuyuk, uremeAyarNormal, uremeAyarUygula, type UremeAyar } from '../domain/hayvan';
import { listeAnahtar } from '../domain/edevletListe';
import { ozettenOlaylar } from '../domain/ureme';
import { soyKontrol } from '../domain/soy';
import { dogumBabasi, dogumKontrol, dogumNotu, geciciKupeler, type DogumGirdi } from '../domain/dogum';
import { sonrakiTarih } from '../domain/gorev';
import { gunToplami, kayitlariBirlestir, type Sagim } from '../domain/inekSut';
import type { Asi, AsiTuru } from '../domain/asi';
import { tartimHatasi, type Tartim, type TartimYontem } from '../domain/besi';
import type { Cinsiyet, FiyatKod, GelirGider, Gorev, GorevTekrar, Hayvan, KoopHareket, KoopTur, SutGun, UremeOlayTuru, YasamDurumu, YemHareket } from '../domain/types';
import { URUN_KOD } from './kaynak';

/** Hayvan bazlı bir sağımın girişi (Bölüm 25.2). olcumler: litre = null → ölçülmedi */
export interface InekSutGirdi { tarih: Date; sagim: Sagim; olcumler: { hayvanId: string; litre: number | null; ilacli: boolean }[]; buzagi: number; harici: number; dokulen: number; ilacliOnay: boolean; not?: string }
/** Toplu aşı: seçilen her hayvana ayrı kayıt (Bölüm 12.1) */
export interface AsiGirdi { turId?: string; ad: string; tarih: Date; hayvanIds: string[]; doz?: string; lot?: string; uygulayan?: string; sonraki?: Date; notlar?: string }
export const DOGUM_EK = 'Doğumu ertelemek için Supabase\'de 20261218000001_dogum.sql dosyasının çalıştırılması gerekiyor.';
export const SOY_EK = 'Babayı işletmedeki bir hayvana bağlamak için Supabase\'de 20261217000001_soy.sql dosyasının çalıştırılması gerekiyor.';
export const SAGIM_EK = 'Sağım sırasını kaydetmek için Supabase\'de 20261216000001_sagim_sirasi.sql dosyasının çalıştırılması gerekiyor.';
export const GG_EK = 'Gelir-gider kaydı ve tutar alanları için Supabase\'de 20261219000001_gelir_gider.sql dosyasının çalıştırılması gerekiyor.';
export const PROFIL_EK = 'Profil fotoğrafı için Supabase\'de 20261227000001_profil_foto.sql dosyasının çalıştırılması gerekiyor.';
export const OLCUM_AYAR_EK = 'Bu ayarın kaydedilmesi için Supabase\'de 20270124000001_sut_olcum_ayar.sql dosyasının çalıştırılması gerekiyor.';
export const BESI_HEDEF_EK = 'Hedef ağırlığın kaydedilmesi için Supabase\'de 20270125000001_besi_hedef.sql dosyasının çalıştırılması gerekiyor.';
/** Sürüm 4.50 (H18): personelin sürüden çıkarma ayarı için gereken veritabanı dosyası */
export const PERSONEL_CIKIS_EK = 'Bu ayarın kaydedilmesi için Supabase\'te 20270201000001_personel_cikis.sql dosyası çalıştırılmalı.';
export const BESI_AYAR_EK = 'Besi takibini açmak için Supabase\'de 20261225000001_besi_ayar.sql dosyasının çalıştırılması gerekiyor.';
export const TARTIM_EK = 'Tartım kaydı için Supabase\'de 20261224000001_tartim.sql dosyasının çalıştırılması gerekiyor.';
/** Bir günde bir veya birçok hayvanın tartımı (Sürüm 3.57) */
export interface TartimGirdi { tarih: Date; yontem: TartimYontem; olcumler: { hayvanId: string; kg: number }[]; notlar?: string }
export const ASI_EK = 'Aşı kaydı için Supabase\'de 20261215000001_asi.sql dosyasının çalıştırılması gerekiyor.';
export interface SutGirdi { tarih: Date; sabah: number | null; aksam: number | null; toplam: number; buzagi: number; harici: number; dokulen: number; ilacli: number; tek: boolean; ilacliOnay: boolean; not?: string }
/** koop: yalnız deneme modunda, bağlı süt modunun kendiliğinden yazdığı teslimatı taklit eder (Sürüm 3.88) */
export interface TeslimGirdi { tarih: Date; teslimKg: number; kabulKg: number; bf: number; koop?: boolean }
export interface HayvanGirdi {
  kupe: string; kupeGecici: boolean; isim: string; cins: Cinsiyet; dob: Date; dogumTahmini: boolean; irk: string;
  giris: 'İşletmede doğdu' | 'Satın alındı'; alisFiyati?: number; alisTarihi?: Date; anne?: string; baba?: string; anneMetin?: string; babaMetin?: string; amac?: 'Süt' | 'Besi' | 'Damızlık'; lakt?: 'Sağmal' | 'Kuru'; notlar?: string; kupeGerekce?: string;
}
export interface CikisGirdi { yasam: Exclude<YasamDurumu, 'Aktif'>; tarih: Date; neden?: string; not?: string; tutar?: number }
export interface UremeGirdi { olay: UremeOlayTuru; tarih: Date; sonuc?: string; boga?: string; yontem?: string; notlar?: string; /** hayvan başına masraf (₺) */ maliyet?: number }
export interface YemAlimGirdi { feedId: string; tarih: Date; kg: number; torba?: number; torbaFiyat?: number; kgFiyat?: number; tedarikci: string; not?: string; fiyatListesine?: boolean }
export interface YemKartGirdi { ad: string; grup: string; torbaKg?: number; balyaKg?: number; fiyatKod?: FiyatKod; minStokKg?: number; besin?: { km?: number; hp?: number; me?: number; ca?: number; p?: number; ndf?: number } }
export interface KoopGirdi { tur: Exclude<KoopTur, 'sut' | 'yem'>; tarih: Date; tutar: number; aciklama: string }
/** Kurulum sihirbazının topladığı bilgiler; boş olanlar değiştirilmez */
export interface KurulumGirdi { ad: string; konum: Konum; tipi?: IsletmeTipi; tankKapasite?: number; sutTakip?: 'tank' | 'hayvan'; yemTakip?: 'grup' | 'hayvan'; sutAlici?: SutAlici; yemTedarik?: YemTedarik; sutFiyati?: number; acilisBakiye?: number }
/** Görev verme / düzenleme (Bölüm 14) */
export interface GorevGirdi { baslik: string; aciklama?: string; atanan?: string; hayvanId?: string; baslangic: Date; sonTarih?: Date; oncelik: 'normal' | 'acil'; tekrar: GorevTekrar }
export interface FiyatGirdi { kod: FiyatKod; fiyat: number; tarih: Date; not?: string; kaynak?: 'elle' | 'ukon' }
/** FiyatKod → veritabanındaki ürün adı */
export const URUN_DB = Object.fromEntries(Object.entries(URUN_KOD).map(([db, k]) => [k, db])) as Record<FiyatKod, string>;
export interface TedaviGirdi { ilac: string; baslangic: Date; bitis?: Date; sutBitis?: Date; etBitis?: Date; notlar?: string; maliyet?: number }
/** Elle gelir/gider (Bölüm 11.2) */
export type GGGirdi = Omit<GelirGider, 'id' | 'isDemo'>;

type PgHata = { code?: string; message: string; details?: string | null };
/** Sunucuya ulaşılamadığında dönen mesaj (Sürüm 4.09: süt kayıtları bu durumda telefonda bekletilir) */
export const AG_MESAJI = 'İnternet bağlantısı yok gibi görünüyor. Bağlantıyı kontrol edip tekrar deneyin.';
/** Sürüm 4.49: hayvana özel rasyon için gereken veritabanı dosyası */
export const HAYVAN_RASYON_EK = 'Hayvana özel rasyonun kaydedilmesi için Supabase\'te 20270131000001_hayvan_rasyon.sql dosyası çalıştırılmalı.';
/** Veritabanı hatasını çiftçinin anlayacağı dile çevirir */
export function hataMesaji(e: PgHata): string {
  const m = e.message ?? '';
  if (e.code === '23505') return /kupe/.test(m + e.details) ? 'Bu küpe numarası zaten kayıtlı. Başka bir numara girin.'
    : /feeds_farm_id_ad/.test(m) ? 'Bu adla bir yem zaten var.' : /vaccine_types_(farm_id_ad|ad_tekil)/.test(m) ? 'Bu adla bir aşı zaten var.' : /stock_ters_tekil/.test(m) ? 'Bu kayıt zaten iptal edilmiş.' : 'Bu kayıt zaten var.';
  if (/koop_ay_kapat|koop_ay_ac/.test(m) || (e.code === 'PGRST202' && /koop/.test(m))) return 'Finans eki (SQL) henüz çalıştırılmamış. Supabase\'te finans SQL dosyasını çalıştırın.';
  if ((e.code === 'PGRST202' || e.code === 'PGRST205') && /gorev|tasks/.test(m)) return GOREV_EK;
  if (e.code === 'PGRST205' && /vaccin/.test(m)) return ASI_EK;
  if (/rasyon_hayvan_kaydet/.test(m)) return HAYVAN_RASYON_EK;
  if (e.code === 'PGRST202' || e.code === 'PGRST204' || /torba_adet|rasyon_kaydet|yem_tuketim_isle/.test(m)) return 'Yem eki (SQL) henüz çalıştırılmamış. Supabase\'te yem SQL dosyasını çalıştırın.';
  if (e.code === 'X') return m;
  if (e.code === '42501' || /permission|row-level/i.test(m)) return 'Bu işlem için yetkiniz yok. İşletme sahibiyle görüşün.';
  if (e.code === 'P0001') return m;
  if (e.code === '23514') {
    if (/^(Anne|Baba) /.test(m)) return m;
    if (/sonraki/.test(m)) return 'Sonraki aşı tarihi, uygulama tarihinden sonra olmalı.';
    if (/tarih/.test(m)) return 'Tarih ileri bir gün olamaz.';
    if (/milk_days_check|toplam/.test(m)) return 'Ayrılan süt toplamı, günün toplam sütünden fazla olamaz.';
    if (/kabul/.test(m)) return 'Kabul edilen miktar teslim edilenden fazla olamaz.';
    return 'Girilen değerlerden biri geçersiz. Kontrol edip tekrar deneyin.';
  }
  if (/fetch|network|Failed/i.test(m)) return AG_MESAJI;
  return 'Kaydedilemedi: ' + m;
}

/** Sürüm 4.30: çağrılan veritabanı fonksiyonu yok mu (ilgili SQL dosyası henüz çalıştırılmamış) */
const fonksiyonYok = (e: PgHata | null) => !!e && (e.code === 'PGRST202' || e.code === '42883');
const d = (x?: Date) => (x ? isoD(x) : null);
const bos = (s?: string) => (s && s.trim() ? s.trim() : null);

/** sbVer: null verilirse işlem yalnız bellekteki veriye uygulanır (deneme modu; Sürüm 4.09'da bekleyen kayıtların ekrana yansıtılması) */
export function yazici(veri: Veri, setVeri: (v: Veri | ((eski: Veri) => Veri)) => void, tazele: () => Promise<void>, sbVer: SupabaseClient | null = supabase) {
  const sb = sbVer;
  const farm = veri.isletme.id;
  /** Supabase işlemini çalıştırır, sonra verileri yeniler */
  const calistir = async (fn: () => PromiseLike<{ error: PgHata | null }>) => {
    try {
      const { error } = await fn();
      if (error) return hataMesaji(error);
      await tazele();
      return null;
    } catch (e) { return hataMesaji(e as PgHata); }
  };
  // Deneme modunda ardışık işlemler (ör. hayvan ekle + fotoğraf) birbirini ezmesin diye güncel veri üzerinden değiştirilir
  const hayvanDegistir = (id: string, f: (a: Hayvan) => Hayvan) => setVeri((v) => ({ ...v, hayvanlar: v.hayvanlar.map((a) => (a.id === id ? f(a) : a)) }));
  /** Deneme modunda hayvanın türetilen alanlarını yeniden hesaplar (yalnız kendi kayıtları olan hayvanlarda) */
  const yenidenTuret = (a: Hayvan): Hayvan => {
    if (a.isDemo && !a.olaylar?.length && !a.tedaviler?.length) return a;
    const r = hayvanTuret({ ...a, saglikKolon: 'Sağlıklı' });
    return a.fotoYolu ? { ...r, foto: a.foto } : r;
  };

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

    /** Yeni hayvan (id yoksa) veya düzenleme. Başarılıysa yeni/var olan id döner. */
    async hayvanKaydet(g: HayvanGirdi, id?: string): Promise<{ hata: string | null; id?: string }> {
      const satir = {
        kupe: kupeBuyuk(g.kupe.trim()) as string, kupe_gecici: g.kupeGecici, isim: bos(g.isim), cinsiyet: g.cins, dogum_tarihi: isoD(g.dob), dogum_tahmini: g.dogumTahmini,
        irk: g.irk.trim() || 'Melez', giris: g.giris, anne_id: g.anne ?? null, amac: g.amac ?? null, laktasyon: g.cins === 'D' ? g.lakt ?? null : null, notlar: bos(g.notlar),
        anne_metin: g.anne ? null : bos(g.anneMetin), baba_metin: g.baba ? null : bos(g.babaMetin),
      } as Record<string, unknown>;
      const eski0 = id ? veri.hayvanlar.find((a) => a.id === id) : undefined;
      // baba_id yalnız gerektiğinde gönderilir: soy eki çalıştırılmadıysa diğer kayıtlar bozulmasın
      if (g.baba || eski0?.baba) satir.baba_id = g.baba ?? null;
      // alış fiyatı/tarihi yalnız girildiyse ya da önceden varsa gönderilir (gelir-gider eki çalıştırılmadıysa diğer kayıtlar bozulmasın)
      const alis = g.giris === 'Satın alındı' && g.alisFiyati ? g.alisFiyati : undefined;
      if (alis || eski0?.alisFiyati) { satir.alis_fiyati = alis ?? null; satir.alis_tarihi = alis ? d(g.alisTarihi) : null; }
      const soyHata = soyKontrol(veri.hayvanlar, { id, cins: g.cins, dob: g.dob, anne: g.anne, baba: g.baba });
      if (soyHata) return { hata: soyHata };
      const kupeVar = veri.hayvanlar.some((a) => a.id !== id && kupeAnahtar(a.kupe) === kupeAnahtar(satir.kupe as string));
      if (kupeVar) return { hata: 'Bu küpe numarası zaten kayıtlı. Başka bir numara girin.' };
      const isimVar = !!satir.isim && veri.hayvanlar.some((a) => a.id !== id && a.yasam === 'Aktif' && !!a.isim && isimAnahtar(a.isim) === isimAnahtar(satir.isim as string));
      if (isimVar) return { hata: 'Bu isimde bir hayvan zaten var. Farklı bir isim verin.' };
      const eski = id ? veri.hayvanlar.find((a) => a.id === id) : undefined;
      if (!sb) {
        const yeniId = id ?? 'y' + Date.now();
        const ortak = { kupe: satir.kupe as string, kupeGecici: g.kupeGecici, isim: g.isim.trim(), cins: g.cins, dob: g.dob, dogumTahmini: g.dogumTahmini, irk: satir.irk as string, giris: g.giris, anne: g.anne, baba: g.baba,
          anneMetin: (satir.anne_metin as string | null) ?? undefined, babaMetin: (satir.baba_metin as string | null) ?? undefined, amac: g.amac, lakt: (satir.laktasyon as Hayvan['lakt'] | null) ?? undefined, notlar: bos(g.notlar) ?? undefined,
          alisFiyati: alis, alisTarihi: alis ? g.alisTarihi : undefined };
        if (eski) hayvanDegistir(eski.id, (a) => yenidenTuret({ ...a, ...ortak }));
        else setVeri({ ...veri, hayvanlar: [...veri.hayvanlar, hayvanTuret({ id: yeniId, yasam: 'Aktif', saglikKolon: 'Sağlıklı', isDemo: false, olaylar: [], tedaviler: [], ...ortak })] });
        return { hata: null, id: yeniId };
      }
      let yeniId = id;
      const hata = await calistir(async () => {
        if (eski) {
          const r = await sb.from('animals').update(satir).eq('id', eski.id);
          if (r.error && /baba_id/.test(r.error.message)) return { error: { code: 'X', message: SOY_EK } };
          if (r.error && /alis_/.test(r.error.message)) return { error: { code: 'X', message: GG_EK } };
          if (r.error) return r;
          if (eski.kupe !== satir.kupe) await sb.from('ear_tag_history').insert({ farm_id: farm, animal_id: eski.id, eski: eski.kupe, yeni: satir.kupe, gerekce: bos(g.kupeGerekce) });
          return { error: null };
        }
        const r = await sb.from('animals').insert({ farm_id: farm, ...satir }).select('id').single();
        if (r.error && /baba_id/.test(r.error.message)) return { error: { code: 'X', message: SOY_EK } };
        if (r.error && /alis_/.test(r.error.message)) return { error: { code: 'X', message: GG_EK } };
        if (!r.error) yeniId = r.data.id as string;
        return r;
      });
      return { hata, id: yeniId };
    },

    /**
     * Sürüm 4.16: e-Devlet hayvan listesinden toplu ekleme. Kayıtlı küpeler atlanır. Anne küpesi sürüde (ya da aynı listede) varsa
     * anne bağı kurulur ve hayvan "İşletmede doğdu" sayılır; yoksa annenin küpesi not olarak yazılır ve "Satın alındı" sayılır.
     */
    async hayvanTopluEkle(L: { kupe: string; dob: Date; cins: Cinsiyet; irk?: string; anneKupe?: string }[]): Promise<{ hata: string | null; eklenen: number }> {
      const mevcut = new Set(veri.hayvanlar.map((a) => listeAnahtar(a.kupe)));
      const gorulen = new Set<string>();
      const yeni = L.filter((h) => { const k = listeAnahtar(h.kupe); if (mevcut.has(k) || gorulen.has(k)) return false; gorulen.add(k); return true; });
      if (!yeni.length) return { hata: null, eklenen: 0 };
      const listede = new Map(yeni.map((h) => [listeAnahtar(h.kupe), h]));
      const surude = new Map(veri.hayvanlar.map((a) => [listeAnahtar(a.kupe), a]));
      // Anne dişi ve yavrudan en az 300 gün büyük olmalı (soy kontrolüyle aynı mantık)
      const anneUygun = (h: (typeof yeni)[number]) => {
        if (!h.anneKupe) return false;
        const k = listeAnahtar(h.anneKupe), a = surude.get(k), b = listede.get(k);
        const cins = a?.cins ?? b?.cins, dob = a?.dob ?? b?.dob;
        return cins === 'D' && !!dob && (h.dob.getTime() - dob.getTime()) / 864e5 >= 300;
      };
      const not = 'e-Devlet listesinden eklendi';
      const satir = (h: (typeof yeni)[number]) => ({
        kupe: kupeBuyuk(h.kupe.trim()), kupe_gecici: false, isim: null, cinsiyet: h.cins, dogum_tarihi: isoD(h.dob), dogum_tahmini: false,
        irk: h.irk?.trim() || 'Melez', giris: anneUygun(h) ? 'İşletmede doğdu' : 'Satın alındı', anne_id: null, amac: null, laktasyon: null, notlar: not,
        anne_metin: h.anneKupe ?? null,
      });
      if (!sb) {
        const idler = new Map<string, string>();
        const eklenen = yeni.map((h, i) => {
          const id = 'ye' + Date.now() + i; idler.set(listeAnahtar(h.kupe), id);
          return { h, id };
        });
        const hayvanlar = eklenen.map(({ h, id }) => {
          const r = satir(h), anneK = h.anneKupe ? listeAnahtar(h.anneKupe) : '';
          const anne = anneUygun(h) ? surude.get(anneK)?.id ?? idler.get(anneK) : undefined;
          return hayvanTuret({ id, yasam: 'Aktif', saglikKolon: 'Sağlıklı', isDemo: false, olaylar: [], tedaviler: [], kupe: r.kupe, kupeGecici: false, isim: '', cins: h.cins, dob: h.dob,
            dogumTahmini: false, irk: r.irk, giris: r.giris as HayvanGirdi['giris'], anne, anneMetin: anne ? undefined : h.anneKupe, notlar: not });
        });
        setVeri((v) => ({ ...v, hayvanlar: [...v.hayvanlar, ...hayvanlar] }));
        return { hata: null, eklenen: yeni.length };
      }
      let eklenen = 0;
      const hata = await calistir(async () => {
        const r = await sb.from('animals').insert(yeni.map((h) => ({ farm_id: farm, ...satir(h) }))).select('id, kupe');
        if (r.error) return r;
        eklenen = r.data.length;
        const idler = new Map<string, string>([...veri.hayvanlar.map((a) => [listeAnahtar(a.kupe), a.id] as [string, string]), ...r.data.map((x) => [listeAnahtar(x.kupe as string), x.id as string] as [string, string])]);
        const yeniId = new Map(r.data.map((x) => [listeAnahtar(x.kupe as string), x.id as string]));
        for (const h of yeni.filter(anneUygun)) {
          const anne = idler.get(listeAnahtar(h.anneKupe!)), id = yeniId.get(listeAnahtar(h.kupe));
          if (anne && id) await sb.from('animals').update({ anne_id: anne, anne_metin: null }).eq('id', id);
        }
        return { error: null };
      });
      return { hata, eklenen };
    },

    /** Fotoğraf yükle / değiştir: küçültülür, işletme klasörüne yüklenir, eskisi silinir */
    async fotoYukle(id: string, dosya: File): Promise<string | null> {
      let blob: Blob;
      try { blob = await fotoKucult(dosya); } catch (e) { return (e as Error).message; }
      if (!sb) { hayvanDegistir(id, (a) => ({ ...a, foto: URL.createObjectURL(blob), fotoYolu: 'yerel' })); return null; }
      const eski = veri.hayvanlar.find((a) => a.id === id)?.fotoYolu;
      const yol = `${farm}/${id}/${Date.now()}.jpg`;
      return calistir(async () => {
        const up = await sb.storage.from('hayvan-foto').upload(yol, blob, { contentType: 'image/jpeg', upsert: false });
        if (up.error) return { error: { code: 'P0001', message: fotoHatasi(up.error.message) } };
        const r = await sb.from('animals').update({ foto_yolu: yol }).eq('id', id);
        if (r.error) { await sb.storage.from('hayvan-foto').remove([yol]); return r; }
        if (eski) await sb.storage.from('hayvan-foto').remove([eski]);
        return { error: null };
      });
    },

    /** Kendi profil fotoğrafını yükle / değiştir (Sürüm 3.60): kare kırpılır, kendi klasörüne yüklenir, eskisi silinir */
    async profilFotoYukle(dosya: File): Promise<string | null> {
      let blob: Blob;
      try { blob = await kareFoto(dosya); } catch (e) { return (e as Error).message; }
      const ben = veri.benId;
      if (!sb) { setVeri((v) => ({ ...v, uyeler: v.uyeler.map((u) => (u.id === ben ? { ...u, foto: URL.createObjectURL(blob), fotoYolu: 'yerel' } : u)) })); return null; }
      if (!veri.profilEki) return PROFIL_EK;
      const eski = veri.uyeler.find((u) => u.id === ben)?.fotoYolu;
      const yol = `${ben}/${Date.now()}.jpg`;
      return calistir(async () => {
        const up = await sb.storage.from('profil-foto').upload(yol, blob, { contentType: 'image/jpeg', upsert: false });
        if (up.error) return { error: { code: 'P0001', message: /bucket not found/i.test(up.error.message) ? PROFIL_EK : fotoHatasi(up.error.message) } };
        const r = await sb.from('user_preferences').upsert({ user_id: ben, profil_foto: yol, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
        if (r.error) { await sb.storage.from('profil-foto').remove([yol]); return /profil_foto/.test(r.error.message) ? { error: { code: 'P0001', message: PROFIL_EK } } : r; }
        if (eski) await sb.storage.from('profil-foto').remove([eski]);
        return { error: null };
      });
    },

    /** Sürüm 4.40: kişi kendi adını değiştirir (59. veritabanı dosyası: adimi_degistir) */
    async adimiDegistir(ad: string): Promise<string | null> {
      const ben = veri.benId, temiz = ad.trim().replace(/\s+/g, ' ');
      if (temiz.length < 2) return 'Adınızı ve soyadınızı yazın.';
      if (!sb) { setVeri((v) => ({ ...v, uyeler: v.uyeler.map((u) => (u.id === ben ? { ...u, ad: temiz } : u)) })); return null; }
      return calistir(async () => {
        const r = await sb.rpc('adimi_degistir', { p_ad: temiz });
        if (r.error && (r.error.code === 'PGRST202' || /adimi_degistir/.test(r.error.message)))
          return { error: { code: 'P0001', message: 'Ad değiştirmek için Supabase\'te 20270127000001_adimi_degistir.sql dosyası çalıştırılmalı.' } };
        return r;
      });
    },

    async profilFotoKaldir(): Promise<string | null> {
      const ben = veri.benId;
      const eski = veri.uyeler.find((u) => u.id === ben)?.fotoYolu;
      if (!sb) { setVeri((v) => ({ ...v, uyeler: v.uyeler.map((u) => (u.id === ben ? { ...u, foto: undefined, fotoYolu: undefined } : u)) })); return null; }
      return calistir(async () => {
        const r = await sb.from('user_preferences').update({ profil_foto: null, updated_at: new Date().toISOString() }).eq('user_id', ben);
        if (!r.error && eski) await sb.storage.from('profil-foto').remove([eski]);
        return r;
      });
    },

    async fotoKaldir(id: string): Promise<string | null> {
      const a = veri.hayvanlar.find((h) => h.id === id);
      if (!sb) { hayvanDegistir(id, (h) => ({ ...h, foto: hayvanFoto(h.id, h.irk, h.dob), fotoYolu: undefined })); return null; }
      return calistir(async () => {
        const r = await sb.from('animals').update({ foto_yolu: null }).eq('id', id);
        if (!r.error && a?.fotoYolu) await sb.storage.from('hayvan-foto').remove([a.fotoYolu]);
        return r;
      });
    },

    /**
     * Sürüm 4.25: Sağmal / Kuru toplu ayarı. Sağmaldan kuruya geçen inek için "Kuruya çıkarma" olayı yazılır (geçmiş tutulur);
     * bilgisi olmayan inekte yalnız laktasyon alanı değişir.
     */
    async laktasyonToplu(L: { id: string; lakt: 'Sağmal' | 'Kuru' }[]): Promise<string | null> {
      const H = new Map(veri.hayvanlar.map((a) => [a.id, a]));
      const kuruyaCik = L.filter((x) => x.lakt === 'Kuru' && H.get(x.id)?.lakt === 'Sağmal').map((x) => x.id);
      const sadeKuru = L.filter((x) => x.lakt === 'Kuru' && !kuruyaCik.includes(x.id)).map((x) => x.id);
      const sagmal = L.filter((x) => x.lakt === 'Sağmal').map((x) => x.id);
      const T = today();
      if (!sb) {
        setVeri((v) => ({ ...v, hayvanlar: v.hayvanlar.map((a) => {
          if (kuruyaCik.includes(a.id)) return yenidenTuret({ ...a, lakt: 'Kuru', isDemo: false, olaylar: [...(a.olaylar?.length || !a.isDemo ? a.olaylar ?? [] : ozettenOlaylar(a)), { id: 'k' + Date.now() + a.id, olay: 'kuruya_cikarma', tarih: T, notlar: 'Sağmal / Kuru ekranından' }] });
          if (sadeKuru.includes(a.id)) return { ...a, lakt: 'Kuru' };
          if (sagmal.includes(a.id)) return { ...a, lakt: 'Sağmal' };
          return a;
        }) }));
        return null;
      }
      return calistir(async () => {
        if (kuruyaCik.length) {
          const r = await sb.from('breeding_events').insert(kuruyaCik.map((id) => ({ farm_id: farm, animal_id: id, olay: 'kuruya_cikarma', tarih: isoD(T), notlar: 'Sağmal / Kuru ekranından' })));
          if (r.error) return r;
        }
        for (const [ids, lakt] of [[[...kuruyaCik, ...sadeKuru], 'Kuru'], [sagmal, 'Sağmal']] as const) {
          if (!ids.length) continue;
          const r = await sb.from('animals').update({ laktasyon: lakt }).in('id', ids);
          if (r.error) return r;
        }
        return { error: null };
      });
    },

    async hayvanCikis(id: string, c: CikisGirdi): Promise<string | null> {
      const tutar = (c.yasam === 'Satıldı' || c.yasam === 'Kesildi') && c.tutar && c.tutar > 0 ? Math.round(c.tutar * 100) / 100 : undefined;
      if (!sb) { hayvanDegistir(id, (a) => ({ ...a, yasam: c.yasam, cikis: { tarih: c.tarih, neden: c.neden, not: c.not, tutar } })); return null; }
      const satir: Record<string, unknown> = { yasam: c.yasam, cikis_tarihi: isoD(c.tarih), cikis_nedeni: bos(c.neden), cikis_notu: bos(c.not) };
      if (tutar || veri.ggEki) satir.cikis_tutari = tutar ?? null;
      return calistir(async () => {
        const r = await sb.from('animals').update(satir).eq('id', id);
        return r.error && /cikis_tutari/.test(r.error.message) ? { error: { code: 'X', message: GG_EK } } : r;
      });
    },

    /**
     * Sürüm 3.84: yanlış/çift girilmiş hayvanı kalıcı siler (3.86'dan beri işletme sahibi ve yönetici; veritabanı dosyası 33).
     * Süt, üreme, tedavi, aşı, tartım kayıtları da silinir; gelir-gider satırları kalır (hayvan bağı kalkar).
     * Başka hayvanın annesi olarak kayıtlıysa silinmez. Satılan/ölen hayvan için "Sürüden çıkar" kullanılır.
     */
    async hayvanSil(id: string): Promise<string | null> {
      const a = veri.hayvanlar.find((h) => h.id === id);
      if (veri.hayvanlar.some((h) => h.anne === id)) return 'Bu hayvan başka hayvanların annesi olarak kayıtlı, silinemez. Önce yavrularının anne bilgisini değiştirin.';
      if (!sb) {
        setVeri((v) => ({ ...v, hayvanlar: v.hayvanlar.filter((h) => h.id !== id).map((h) => (h.baba === id ? { ...h, baba: undefined } : h)), asilar: v.asilar.filter((x) => x.hayvanId !== id) }));
        return null;
      }
      try {
        // Sürüm 4.14: görevdeki hayvan bağı veritabanında kendiliğinden boşalır (50. dosya). Eski veritabanında görev bağı
        // silmeyi engellerse bağ kaldırılıp yeniden denenir (önceden bağ silmeden önce kaldırılıyordu; silme olmazsa görev bağsız kalıyordu).
        let r = await sb.from('animals').delete().eq('id', id).select('id');
        if (r.error?.code === '23503' && /tasks/.test(r.error.message + (r.error.details ?? ''))) {
          await sb.from('tasks').update({ animal_id: null }).eq('animal_id', id);
          r = await sb.from('animals').delete().eq('id', id).select('id');
        }
        if (r.error) return r.error.code === '23503' ? 'Bu hayvana bağlı başka kayıtlar olduğu için silinemedi. Satıldı/öldüyse "Sürüden çıkar"ı kullanın.' : hataMesaji(r.error);
        if (!r.data?.length) return veri.isletme.rol === 'yonetici' ? 'Silme yetkiniz henüz açılmadı: işletme sahibinin 33. veritabanı dosyasını (hayvan silme) çalıştırması gerekiyor.' : 'Bu hayvanı silme yetkiniz yok.';
        if (a?.fotoYolu) await sb.storage.from('hayvan-foto').remove([a.fotoYolu]);
        await tazele();
        return null;
      } catch (e) { return hataMesaji(e as PgHata); }
    },

    async hayvanGeriAl(id: string): Promise<string | null> {
      if (!sb) { hayvanDegistir(id, (a) => ({ ...a, yasam: 'Aktif', cikis: undefined })); return null; }
      return calistir(() => sb.from('animals').update({ yasam: 'Aktif', cikis_tarihi: null, cikis_nedeni: null, cikis_notu: null, ...(veri.ggEki ? { cikis_tutari: null } : {}) }).eq('id', id));
    },

    async uremeEkle(id: string, o: UremeGirdi): Promise<string | null> {
      const lakt = o.olay === 'dogum' ? 'Sağmal' : o.olay === 'kuruya_cikarma' ? 'Kuru' : undefined;
      if (!sb) {
        hayvanDegistir(id, (a) => yenidenTuret({ ...a, lakt: lakt ?? a.lakt, isDemo: false, olaylar: [...(a.olaylar?.length || !a.isDemo ? a.olaylar ?? [] : ozettenOlaylar(a)), { id: 'y' + Date.now() + id, olay: o.olay, tarih: o.tarih, sonuc: o.sonuc, boga: o.boga, yontem: o.yontem, notlar: o.notlar, maliyet: o.maliyet }] }));
        return null;
      }
      return calistir(async () => {
        const r = await sb.from('breeding_events').insert({ farm_id: farm, animal_id: id, olay: o.olay, tarih: isoD(o.tarih), sonuc: o.sonuc ?? null, boga: bos(o.boga), yontem: o.yontem ?? null, notlar: bos(o.notlar), maliyet: o.maliyet && o.maliyet > 0 ? o.maliyet : null });
        if (r.error || !lakt) return r;
        return sb.from('animals').update({ laktasyon: lakt }).eq('id', id);
      });
    },

    /**
     * Doğum ekranı (Bölüm 15.8): doğum olayı + yavrular (ikiz/üçüz, ölü yavru arşive) + anne güncellemesi
     * (Sağmal) ya da anne kaybı (Öldü). Hepsi tek seferde; deneme modunda tek güncellemeyle.
     */
    async dogumKaydet(anneId: string, g: DogumGirdi): Promise<{ hata: string | null; yavruIds: string[] }> {
      const anne = veri.hayvanlar.find((h) => h.id === anneId);
      if (!anne) return { hata: 'Anne bulunamadı.', yavruIds: [] };
      const kontrol = dogumKontrol(anne, g, veri.hayvanlar, today());
      if (kontrol) return { hata: kontrol, yavruIds: [] };
      const baba = dogumBabasi(anne, veri.hayvanlar);
      const kayit = g.yavrular.filter((v) => v.canli || v.kaydet);
      const gecici = geciciKupeler(anne, veri.hayvanlar, kayit.filter((v) => !v.kupe.trim()).length);
      const satirlar = kayit.map((v) => {
        const kupe = v.kupe.trim() ? kupeBuyuk(v.kupe.trim()) : gecici.shift()!;
        return { kupe, kupe_gecici: !v.kupe.trim(), isim: bos(v.isim), cinsiyet: v.cins, dogum_tarihi: isoD(g.tarih), irk: v.irk.trim() || 'Melez', giris: 'İşletmede doğdu',
          anne_id: anne.id, baba_metin: baba.id ? null : baba.ad ?? null, ...(baba.id ? { baba_id: baba.id } : {}),
          notlar: v.agirlik ? `Doğum ağırlığı: ${String(v.agirlik).replace('.', ',')} kg` : null,
          ...(v.canli ? {} : { yasam: 'Öldü' as const, cikis_tarihi: isoD(g.tarih), cikis_nedeni: 'Ölü doğum' }) };
      });
      const yavruVar = g.yavrular.length > 0;
      const olay = { olay: 'dogum' as const, tarih: g.tarih, sonuc: g.sonuc === 'olu' || (yavruVar && g.yavrular.every((v) => !v.canli)) ? 'olu_dogum' : g.sonuc === 'anne_oldu' ? 'anne_oldu' : undefined,
        notlar: dogumNotu(g) || undefined };
      if (!sb) {
        const ids = satirlar.map((_, i) => 'y' + Date.now() + '-' + i);
        setVeri((v) => ({ ...v, hayvanlar: [...v.hayvanlar.map((a) => {
          if (a.id !== anne.id) return a;
          const olaylar = [...(a.olaylar?.length || !a.isDemo ? a.olaylar ?? [] : ozettenOlaylar(a)), ...(yavruVar || g.sonuc !== 'anne_oldu' ? [{ id: 'y' + Date.now() + a.id, ...olay }] : [])];
          const yeni = yenidenTuret({ ...a, isDemo: false, olaylar, lakt: g.sonuc === 'anne_oldu' ? a.lakt : 'Sağmal' });
          return g.sonuc === 'anne_oldu' ? { ...yeni, yasam: 'Öldü' as const, cikis: { tarih: g.tarih, neden: g.anneNeden?.trim() || 'Doğumda öldü' } } : yeni;
        }), ...satirlar.map((r, i) => {
          const h = hayvanTuret({ id: ids[i], kupe: r.kupe, kupeGecici: r.kupe_gecici, isim: r.isim ?? '', cins: r.cinsiyet, dob: g.tarih, irk: r.irk, yasam: r.yasam ?? 'Aktif', giris: 'İşletmede doğdu',
            anne: anne.id, baba: baba.id, babaMetin: r.baba_metin ?? undefined, notlar: r.notlar ?? undefined, saglikKolon: 'Sağlıklı', isDemo: false, olaylar: [], tedaviler: [] });
          return r.yasam ? { ...h, cikis: { tarih: g.tarih, neden: 'Ölü doğum' } } : h;
        })] }));
        return { hata: null, yavruIds: ids.filter((_, i) => !satirlar[i].yasam) };
      }
      const yavruIds: string[] = [];
      const hata = await calistir(async () => {
        // Sürüm 4.30 (rapor 4, H-03): doğum olayı, yavrular ve annenin durumu tek işlemde; yarıda kesilirse hiçbiri yazılmaz.
        // 54. dosya henüz çalıştırılmadıysa eski yoldan (adım adım) devam edilir.
        const rpc = await sb.rpc('dogum_kaydet', { p_farm: farm, p_anne: anne.id, p_tarih: isoD(g.tarih), p_olay: yavruVar || g.sonuc !== 'anne_oldu',
          p_sonuc: olay.sonuc ?? null, p_notlar: olay.notlar ?? null, p_yavrular: satirlar, p_anne_oldu: g.sonuc === 'anne_oldu', p_anne_neden: g.anneNeden?.trim() || null });
        if (!fonksiyonYok(rpc.error)) {
          if (!rpc.error && Array.isArray(rpc.data)) yavruIds.push(...(rpc.data as string[]));
          return rpc;
        }
        if (yavruVar || g.sonuc !== 'anne_oldu') {
          const e = await sb.from('breeding_events').insert({ farm_id: farm, animal_id: anne.id, olay: 'dogum', tarih: isoD(g.tarih), sonuc: olay.sonuc ?? null, notlar: olay.notlar ?? null });
          if (e.error) return e;
        }
        for (const r of satirlar) {
          let x = await sb.from('animals').insert({ farm_id: farm, ...r }).select('id').single();
          // soy eki yoksa babayı adıyla yaz
          if (x.error && /baba_id/.test(x.error.message)) { const { baba_id: _b, ...r2 } = r as typeof r & { baba_id?: string }; void _b; x = await sb.from('animals').insert({ farm_id: farm, ...r2, baba_metin: baba.ad ?? null }).select('id').single(); }
          if (x.error) return x;
          if (!r.yasam) yavruIds.push(x.data.id as string);
        }
        return g.sonuc === 'anne_oldu'
          ? sb.from('animals').update({ yasam: 'Öldü', cikis_tarihi: isoD(g.tarih), cikis_nedeni: g.anneNeden?.trim() || 'Doğumda öldü' }).eq('id', anne.id)
          : sb.from('animals').update({ laktasyon: 'Sağmal' }).eq('id', anne.id);
      });
      return { hata, yavruIds };
    },

    /** "Henüz doğmadı": doğum uyarısını 1–3 gün ertele (Bölüm 15.8) */
    async dogumErtele(id: string, gun: 1 | 2 | 3): Promise<string | null> {
      const o = { olay: 'dogum_erteleme' as const, tarih: today(), sonuc: String(gun) };
      if (!sb) {
        hayvanDegistir(id, (a) => yenidenTuret({ ...a, isDemo: false, olaylar: [...(a.olaylar?.length || !a.isDemo ? a.olaylar ?? [] : ozettenOlaylar(a)), { id: 'y' + Date.now() + id, ...o }] }));
        return null;
      }
      return calistir(async () => {
        const r = await sb.from('breeding_events').insert({ farm_id: farm, animal_id: id, olay: o.olay, tarih: isoD(o.tarih), sonuc: o.sonuc });
        if (r.error && /dogum_erteleme|invalid input value for enum/.test(r.error.message)) return { error: { code: 'X', message: DOGUM_EK } };
        return r;
      });
    },

    /** Toplu kızgınlık / tohumlama (Bölüm 15.3–15.4): her hayvana ayrı olay */
    async uremeTopluEkle(ids: string[], o: UremeGirdi): Promise<string | null> {
      if (!ids.length) return 'En az bir hayvan seçin.';
      if (!sb) {
        for (const id of ids) hayvanDegistir(id, (a) => yenidenTuret({ ...a, isDemo: false, olaylar: [...(a.olaylar?.length || !a.isDemo ? a.olaylar ?? [] : ozettenOlaylar(a)), { id: 'y' + Date.now() + id, olay: o.olay, tarih: o.tarih, sonuc: o.sonuc, boga: o.boga, yontem: o.yontem, notlar: o.notlar, maliyet: o.maliyet }] }));
        return null;
      }
      return calistir(() => sb.from('breeding_events').insert(ids.map((id) => ({ farm_id: farm, animal_id: id, olay: o.olay, tarih: isoD(o.tarih), sonuc: o.sonuc ?? null, boga: bos(o.boga), yontem: o.yontem ?? null, notlar: bos(o.notlar), maliyet: o.maliyet && o.maliyet > 0 ? o.maliyet : null }))));
    },

    async tedaviEkle(id: string, t: TedaviGirdi): Promise<string | null> {
      if (!sb) {
        // örnek hayvanın üreme özeti olaylara çevrilir; yoksa yeniden türetmede son doğum kaybolur ve inek "Düve"ye döner (Sürüm 3.50)
        hayvanDegistir(id, (a) => yenidenTuret({ ...a, isDemo: false, olaylar: a.olaylar?.length || !a.isDemo ? a.olaylar : ozettenOlaylar(a), tedaviler: [{ id: 'y' + Date.now(), ...t }, ...(a.tedaviler ?? [])] }));
        return null;
      }
      return calistir(() => sb.from('treatments').insert({ farm_id: farm, animal_id: id, ilac: t.ilac.trim(), baslangic: isoD(t.baslangic), bitis: d(t.bitis),
        sut_bekleme_bitis: d(t.sutBitis), et_bekleme_bitis: d(t.etBitis), notlar: bos(t.notlar), maliyet: t.maliyet && t.maliyet > 0 ? t.maliyet : null }));
    },

    /* ---------- Gelir-gider (Bölüm 11; Sürüm 3.32) – yalnız sahip/yönetici ---------- */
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
    async asiKaydet(g: AsiGirdi): Promise<string | null> {
      if (!g.hayvanIds.length) return 'En az bir hayvan seçin.';
      if (!sb) {
        const yeni: Asi[] = g.hayvanIds.map((h, i) => ({ id: 'ya' + Date.now() + i, hayvanId: h, turId: g.turId, ad: g.ad.trim(), tarih: g.tarih, doz: g.doz, lot: g.lot, uygulayan: g.uygulayan, sonraki: g.sonraki, notlar: g.notlar }));
        setVeri((v) => ({ ...v, asilar: [...yeni, ...v.asilar] }));
        return null;
      }
      if (!veri.asiEki) return ASI_EK;
      return calistir(() => sb.from('vaccinations').insert(g.hayvanIds.map((h) => ({ farm_id: farm, animal_id: h, vaccine_type_id: g.turId ?? null, asi_adi: g.ad.trim(), tarih: isoD(g.tarih),
        doz: bos(g.doz), lot: bos(g.lot), uygulayan: bos(g.uygulayan), sonraki_tarih: d(g.sonraki), notlar: bos(g.notlar) }))));
    },
    async asiSil(id: string): Promise<string | null> {
      if (!sb) { setVeri((v) => ({ ...v, asilar: v.asilar.filter((x) => x.id !== id) })); return null; }
      return calistir(() => sb.from('vaccinations').delete().eq('id', id));
    },
    /** Aşı türü ekle/düzelt (yalnız yönetici/sahip) */
    async asiTuruKaydet(t: Omit<AsiTuru, 'id'> & { id?: string }): Promise<string | null> {
      const ad = t.ad.trim().toLocaleLowerCase('tr-TR');
      if (veri.asiTurleri.some((x) => x.id !== t.id && x.ad.trim().toLocaleLowerCase('tr-TR') === ad)) return 'Bu adla bir aşı zaten var.';
      if (!sb) {
        setVeri((v) => ({ ...v, asiTurleri: t.id ? v.asiTurleri.map((x) => (x.id === t.id ? { ...x, ...t, id: x.id } : x)) : [...v.asiTurleri, { ...t, id: 'yt' + Date.now() }] }));
        return null;
      }
      if (!veri.asiEki) return ASI_EK;
      const satir = { farm_id: farm, ad: t.ad.trim(), tekrar_gun: t.tekrarGun ?? null, hatirlatma_gun: t.hatirlatmaGun, kimlere: t.kimlere, notlar: bos(t.notlar), aktif: t.aktif };
      return calistir(() => (t.id ? sb.from('vaccine_types').update(satir).eq('id', t.id) : sb.from('vaccine_types').insert(satir)));
    },
    async onerilenAsilariEkle(L: Omit<AsiTuru, 'id'>[]): Promise<string | null> {
      const var_ = new Set(veri.asiTurleri.map((t) => t.ad.toLocaleLowerCase('tr-TR')));
      const yeni = L.filter((t) => !var_.has(t.ad.toLocaleLowerCase('tr-TR')));
      if (!yeni.length) return null;
      if (!sb) { setVeri((v) => ({ ...v, asiTurleri: [...v.asiTurleri, ...yeni.map((t, i) => ({ ...t, id: 'yt' + Date.now() + i }))] })); return null; }
      if (!veri.asiEki) return ASI_EK;
      return calistir(() => sb.from('vaccine_types').insert(yeni.map((t) => ({ farm_id: farm, ad: t.ad, tekrar_gun: t.tekrarGun ?? null, hatirlatma_gun: t.hatirlatmaGun, kimlere: t.kimlere, notlar: bos(t.notlar), aktif: t.aktif }))));
    },

    /* ---------- Yem ---------- */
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
        setVeri((v) => { const r = { ...v.rasyon }; if (Object.keys(temiz).length) r[grup] = temiz; else delete r[grup]; return { ...v, rasyon: r }; });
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
        setVeri((v) => { const r = { ...(v.hayvanRasyon ?? {}) }; if (Object.keys(temiz).length) r[hayvanId] = temiz; else delete r[hayvanId]; return { ...v, hayvanRasyon: r }; });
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
    async ayarKaydet(p: Partial<Omit<IsletmeAyar, 'ek'>>): Promise<string | null> {
      if (!sb) { setVeri((v) => ({ ...v, isletme: { ...v.isletme, ayar: { ...v.isletme.ayar, ...p } } })); return null; }
      const satir: Record<string, unknown> = {};
      if (p.sutTakip) satir.sut_takip = p.sutTakip;
      if (p.yemTakip) satir.yem_takip = p.yemTakip;
      if (p.gorev !== undefined) satir.gorev_acik = p.gorev;
      if (p.gorevFoto) satir.gorev_foto = p.gorevFoto;
      if (p.besi !== undefined) satir.besi_acik = p.besi;
      if (p.personelCikis !== undefined) satir.personel_cikis = p.personelCikis;
      if (p.sagimSayisi) satir.sagim_sayisi = p.sagimSayisi;
      if (p.olcumGunu !== undefined) satir.olcum_gunu = p.olcumGunu;
      if (p.besiHedef !== undefined) satir.besi_hedef_kg = p.besiHedef;
      return calistir(async () => {
        const r = await sb.from('farm_settings').update(satir).eq('farm_id', farm).select('farm_id');
        if (r.error && /besi_acik/.test(r.error.message)) return { error: { code: 'X', message: BESI_AYAR_EK } };
        if (r.error && /personel_cikis/.test(r.error.message)) return { error: { code: 'X', message: PERSONEL_CIKIS_EK } };
        if (r.error && /besi_hedef/.test(r.error.message)) return { error: { code: 'X', message: BESI_HEDEF_EK } };
        if (r.error && /sagim_sayisi|olcum_gunu/.test(r.error.message)) return { error: { code: 'X', message: OLCUM_AYAR_EK } };
        if (r.error && /gorev_acik|gorev_foto/.test(r.error.message)) return { error: { code: 'X', message: AYAR_EK } };
        if (!r.error && !r.data?.length) return { error: { code: '42501', message: 'permission' } };
        return r;
      });
    },

    /** Üreme süreleri (Bölüm 15.1; Sürüm 3.31) – yalnız sahip/yönetici. Hayvanların üreme durumu yeni sürelerle yeniden hesaplanır. */
    async uremeAyarKaydet(u: UremeAyar): Promise<string | null> {
      const n = uremeAyarNormal(u);
      if (!sb) {
        uremeAyarUygula(n);
        setVeri((v) => ({ ...v, isletme: { ...v.isletme, ayar: { ...v.isletme.ayar, ureme: { ...n } } }, hayvanlar: v.hayvanlar.map(yenidenTuret) }));
        return null;
      }
      return calistir(async () => {
        const r = await sb.from('farm_settings').update({ ureme: n }).eq('farm_id', farm).select('farm_id');
        if (!r.error && !r.data?.length) return { error: { code: '42501', message: 'permission' } };
        return r;
      });
    },

    /* ---------- Besi ve tartım (Sürüm 3.57) ---------- */
    /** Tartım kaydeder; aynı hayvana aynı gün ikinci ölçüm öncekini günceller */
    async tartimKaydet(g: TartimGirdi): Promise<string | null> {
      if (!g.olcumler.length) return 'En az bir hayvanın ağırlığını girin.';
      if (g.tarih > today()) return 'İleri bir tarihe tartım girilemez.';
      for (const o of g.olcumler) { const h = tartimHatasi(o.kg); if (h) return h; }
      const notlar = bos(g.notlar) ?? undefined;
      if (!sb) {
        const t = isoD(g.tarih);
        setVeri((v) => {
          const ids = new Set(g.olcumler.map((o) => o.hayvanId));
          const kalan = v.tartimlar.filter((x) => !(ids.has(x.hayvanId) && isoD(x.tarih) === t));
          const yeni: Tartim[] = g.olcumler.map((o, i) => ({ id: 'yw' + Date.now() + i, hayvanId: o.hayvanId, tarih: g.tarih, kg: o.kg, yontem: g.yontem, notlar }));
          return { ...v, tartimlar: [...kalan, ...yeni] };
        });
        return null;
      }
      if (!veri.tartimEki) return TARTIM_EK;
      return calistir(() => sb.from('weighings').upsert(g.olcumler.map((o) => ({ farm_id: farm, animal_id: o.hayvanId, tarih: isoD(g.tarih), kg: o.kg, yontem: g.yontem, notlar: notlar ?? null })),
        { onConflict: 'animal_id,tarih' }));
    },
    async tartimSil(id: string): Promise<string | null> {
      if (!sb) { setVeri((v) => ({ ...v, tartimlar: v.tartimlar.filter((x) => x.id !== id) })); return null; }
      return calistir(async () => {
        const r = await sb.from('weighings').delete().eq('id', id).select('id');
        if (!r.error && !r.data?.length) return { error: { code: '42501', message: 'permission' } };
        return r;
      });
    },
    /** Karkas randımanı (%), yalnız sahip/yönetici */
    async karkasRandimanKaydet(n: number): Promise<string | null> {
      if (!Number.isFinite(n) || n < 40 || n > 75) return 'Karkas randımanı %40 ile %75 arasında olmalı.';
      const r1 = Math.round(n * 10) / 10;
      if (!sb) { setVeri((v) => ({ ...v, isletme: { ...v.isletme, ayar: { ...v.isletme.ayar, karkasRandiman: r1 } } })); return null; }
      if (!veri.tartimEki) return TARTIM_EK;
      return calistir(async () => {
        const r = await sb.from('farm_settings').update({ karkas_randiman: r1 }).eq('farm_id', farm).select('farm_id');
        if (!r.error && !r.data?.length) return { error: { code: '42501', message: 'permission' } };
        return r;
      });
    },

    /** Hayvan bazlı süt girişinde sağım sırası (Sürüm 3.26) – yalnız sahip/yönetici */
    async sagimSirasiKaydet(ids: string[]): Promise<string | null> {
      if (!sb) { setVeri((v) => ({ ...v, isletme: { ...v.isletme, ayar: { ...v.isletme.ayar, sagimSirasi: ids } } })); return null; }
      if (!veri.isletme.ayar.sagimEki) return SAGIM_EK;
      return calistir(async () => {
        const r = await sb.from('farm_settings').update({ sagim_sirasi: ids }).eq('farm_id', farm).select('farm_id');
        if (r.error && /sagim_sirasi/.test(r.error.message)) return { error: { code: 'X', message: SAGIM_EK } };
        if (!r.error && !r.data?.length) return { error: { code: '42501', message: 'permission' } };
        return r;
      });
    },

    /* ---------- İşletme kurulumu ---------- */
    /** Genişletilmiş kurulum sihirbazının sonunda tek seferde kaydeder (Sürüm 3.10). Boş bırakılan adımlar varsayılanda kalır. */
    async kurulumTamamla(g: KurulumGirdi): Promise<string | null> {
      const temizAd = g.ad.trim().replace(/\s+/g, ' ');
      if (!sb) {
        setVeri((v) => ({ ...v, isletme: { ...v.isletme, ad: temizAd, konum: g.konum, kurulumTamam: true, tipi: g.tipi ?? v.isletme.tipi, sutAlici: g.sutAlici ?? v.isletme.sutAlici, yemTedarik: g.yemTedarik ?? v.isletme.yemTedarik,
          ayar: { ...v.isletme.ayar, sutTakip: g.sutTakip ?? v.isletme.ayar.sutTakip, yemTakip: g.yemTakip ?? v.isletme.ayar.yemTakip } },
          tank: g.tankKapasite ? { ...v.tank, kapasite: g.tankKapasite } : v.tank }));
      } else {
        const EK = 'Kayıt eki (SQL) henüz çalıştırılmamış. Supabase\'te kayıt SQL dosyasını çalıştırın.';
        const e1 = await calistir(async () => {
          const r = await sb.from('farms').update({ ad: temizAd, ulke: g.konum.ulke, il: g.konum.il ?? null, ilce: bos(g.konum.ilce), mahalle: bos(g.konum.mahalle),
            enlem: g.konum.enlem ?? null, boylam: g.konum.boylam ?? null, kurulum_tamam: true, ...(g.tipi ? { isletme_tipi: g.tipi } : {}) }).eq('id', farm).select('id');
          if (r.error) return /isletme_tipi/.test(r.error.message) ? { error: { code: 'X', message: EK } }
            : /ulke|mahalle|enlem|kurulum_tamam/.test(r.error.message) ? { error: { code: 'X', message: 'Kurulum eki (SQL) henüz çalıştırılmamış. Supabase\'te kurulum SQL dosyasını çalıştırın.' } } : r;
          if (!r.data?.length) return { error: { code: '42501', message: 'permission' } };
          return r;
        });
        if (e1) return e1;
        const ayar: Record<string, unknown> = {};
        if (g.tankKapasite) ayar.tank_kapasite_l = g.tankKapasite;
        if (g.sutTakip) ayar.sut_takip = g.sutTakip;
        if (g.yemTakip) ayar.yem_takip = g.yemTakip;
        if (g.sutAlici) ayar.sut_alici = g.sutAlici;
        if (g.yemTedarik) ayar.yem_tedarik = g.yemTedarik;
        if (Object.keys(ayar).length) {
          const e2 = await calistir(async () => {
            const r = await sb.from('farm_settings').update(ayar).eq('farm_id', farm).select('farm_id');
            if (r.error && /sut_alici|yem_tedarik/.test(r.error.message)) return { error: { code: 'X', message: EK } };
            return r;
          });
          if (e2) return 'İşletme kaydedildi ama ayarlar kaydedilemedi: ' + e2;
        }
      }
      if (g.sutFiyati) { const e = await this.fiyatGir({ kod: 'sut', fiyat: g.sutFiyati, tarih: today(), not: 'Kurulumda girildi' }); if (e) return 'Süt fiyatı kaydedilemedi: ' + e; }
      if (g.acilisBakiye) { const e = await this.koopEkle({ tur: 'acilis', tarih: today(), tutar: g.acilisBakiye, aciklama: 'Açılış bakiyesi (kurulum)' }); if (e) return 'Açılış bakiyesi kaydedilemedi: ' + e; }
      return null;
    },

    /* ---------- Görevler (Bölüm 14) ---------- */
    async gorevKaydet(g: GorevGirdi, id?: string): Promise<string | null> {
      const satir = { baslik: g.baslik.trim().replace(/\s+/g, ' '), aciklama: bos(g.aciklama), atanan: g.atanan ?? null, animal_id: g.hayvanId ?? null,
        baslangic: isoD(g.baslangic), son_tarih: g.sonTarih ? isoD(g.sonTarih) : null, oncelik: g.oncelik, tekrar: g.tekrar };
      if (!sb) {
        const yeni: Partial<Gorev> = { baslik: satir.baslik, aciklama: satir.aciklama ?? undefined, atanan: g.atanan, hayvanId: g.hayvanId, baslangic: g.baslangic, sonTarih: g.sonTarih, oncelik: g.oncelik, tekrar: g.tekrar };
        setVeri((v) => ({ ...v, gorevler: id ? v.gorevler.map((x) => (x.id === id ? { ...x, ...yeni } : x))
          : [...v.gorevler, { ...(yeni as Gorev), id: 'y' + Date.now(), durum: 'bekliyor', olusturan: v.benId, olusturma: new Date() }] }));
        return null;
      }
      return calistir(async () => {
        const r = id ? await sb.from('tasks').update(satir).eq('id', id).select('id') : await sb.from('tasks').insert({ farm_id: farm, ...satir }).select('id');
        if (r.error && (r.error.code === '42P01' || /relation .*tasks|tasks.* does not exist|schema cache/i.test(r.error.message))) return { error: { code: 'X', message: GOREV_EK } };
        if (!r.error && !r.data?.length) return { error: { code: '42501', message: 'permission' } };
        return r;
      });
    },
    /** Görevi tamamlar; fotoğraf verilirse küçültülüp işletmenin görev klasörüne yüklenir (Sürüm 3.18) */
    async gorevTamamla(g: Gorev, not?: string, foto?: File): Promise<string | null> {
      let blob: Blob | undefined;
      if (foto) { try { blob = await fotoKucult(foto); } catch (e) { return (e as Error).message; } }
      if (!sb) {
        setVeri((v) => {
          const L = v.gorevler.map((x) => (x.id === g.id ? { ...x, durum: 'yapildi' as const, yapan: v.benId, yapildiZaman: new Date(), yapildiNot: bos(not) ?? undefined,
            yapildiFoto: blob ? URL.createObjectURL(blob) : undefined } : x));
          const s2 = sonrakiTarih(g);
          if (s2 && !L.some((x) => x.id === g.id + '-s')) {
            const sure = g.sonTarih ? Math.round((g.sonTarih.getTime() - g.baslangic.getTime()) / 86400000) : null;
            L.push({ ...g, id: g.id + '-s', baslangic: s2, sonTarih: sure == null ? undefined : addDays(s2, sure), durum: 'bekliyor', yapan: undefined, yapildiZaman: undefined, yapildiNot: undefined });
          }
          return { ...v, gorevler: L };
        });
        return null;
      }
      if (!blob) return calistir(() => sb.rpc('gorev_tamamla', { p_id: g.id, p_not: bos(not) }));
      const yol = `${farm}/${g.id}/${Date.now()}.jpg`;
      return calistir(async () => {
        const up = await sb.storage.from('gorev-foto').upload(yol, blob, { contentType: 'image/jpeg', upsert: false });
        if (up.error) return { error: { code: 'P0001', message: /bucket not found/i.test(up.error.message) ? AYAR_EK : fotoHatasi(up.error.message) } };
        const r = await sb.rpc('gorev_tamamla', { p_id: g.id, p_not: bos(not), p_foto: yol });
        if (r.error) await sb.storage.from('gorev-foto').remove([yol]);
        return r;
      });
    },
    /** Tamamlanmış görevin fotoğrafını göstermek için geçici adres */
    async gorevFotoAdres(g: Gorev): Promise<string | null> {
      if (!g.yapildiFoto) return null;
      if (!sb) return g.yapildiFoto;
      const { data } = await sb.storage.from('gorev-foto').createSignedUrl(g.yapildiFoto, 3600);
      return data?.signedUrl ?? null;
    },
    async gorevGeriAl(g: Gorev): Promise<string | null> {
      if (!sb) { setVeri((v) => ({ ...v, gorevler: v.gorevler.map((x) => (x.id === g.id ? { ...x, durum: 'bekliyor', yapan: undefined, yapildiZaman: undefined, yapildiNot: undefined, yapildiFoto: undefined } : x)) })); return null; }
      return calistir(() => sb.rpc('gorev_geri_al', { p_id: g.id }));
    },
    async gorevIptal(g: Gorev, gerekce?: string): Promise<string | null> {
      if (!sb) { setVeri((v) => ({ ...v, gorevler: v.gorevler.map((x) => (x.id === g.id ? { ...x, durum: 'iptal', iptalGerekce: bos(gerekce) ?? undefined } : x)) })); return null; }
      return calistir(() => sb.rpc('gorev_iptal', { p_id: g.id, p_gerekce: bos(gerekce) }));
    },

    /* ---------- Fiyat listesi ---------- */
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
export type Yazici = ReturnType<typeof yazici>;

const GOREV_EK = 'Görev eki (SQL) henüz çalıştırılmamış. Supabase\'te görev SQL dosyasını çalıştırın.';
const AYAR_EK = 'Gelişmiş ayar eki (SQL) henüz çalıştırılmamış. Supabase\'te 20261213000001_gelismis_ayar.sql dosyasını çalıştırın.';
const ayBasi = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);
/** Tarihin ayı kapatılmışsa kullanıcıya gösterilecek mesaj */
export function ayKapaliMi(v: Veri, d: Date): string | null {
  const k = v.kapanislar.find((x) => isoD(x.ay) === isoD(ayBasi(d)));
  return k?.durum === 'kapali' ? `${d.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })} kapatılmış. Önce ayı yeniden açın.` : null;
}

/** Deneme modunda fiyat listesine kayıt ekler (aynı tarihte varsa değiştirir) */
function fiyatEkleDemo(v: Veri, f: { kod: FiyatKod; fiyat: number; tarih: Date; not?: string }): Veri {
  const L = v.fiyatlar[f.kod].filter((x) => isoD(x.d) !== isoD(f.tarih));
  L.push({ d: f.tarih, p: f.fiyat, not: f.not });
  L.sort((a, b) => a.d.getTime() - b.d.getTime());
  return { ...v, fiyatlar: { ...v.fiyatlar, [f.kod]: L } };
}

/** Son n günün ortalama toplam sütü (bugün hariç, kayıtlı günler) */
export function sutOrtalama(sut: Veri['sut'], ref = today(), n = 7) {
  let t = 0, k = 0;
  for (let i = 1; i <= n; i++) { const g = sut[isoD(addDays(ref, -i))]; if (g) { t += g.total; k++; } }
  return k ? t / k : 0;
}

/** Depolama (fotoğraf) hatalarını anlaşılır mesaja çevirir; asıl metni de sonuna ekler (destek için) */
function fotoHatasi(m: string) {
  const neden = /bucket not found/i.test(m) ? 'Fotoğraf alanı henüz kurulmamış (hayvan_foto SQL eki çalıştırılmalı).'
    : /row-level|unauthorized|403|permission/i.test(m) ? 'Fotoğraf yükleme izni yok (erişim kuralı).'
    : /mime|type/i.test(m) ? 'Bu dosya türü kabul edilmiyor.'
    : /size|exceed|large/i.test(m) ? 'Fotoğraf çok büyük.'
    : /fetch|network|failed/i.test(m) ? 'İnternet bağlantısı kesildi.'
    : 'Fotoğraf yüklenemedi.';
  return `${neden} [${m}]`;
}
