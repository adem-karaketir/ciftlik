/**
 * Kooperatif depo, yem satışı, üye carisi ve tank doluluğu – veri katmanı (Sürüm 3.94; 20270106000001_kooperatif_para.sql).
 * Gerçek sitede Supabase işlevleri çağrılır (yalnız kooperatif yöneticisi; tank listesini toplayıcı da görür),
 * deneme modunda koopParaDemo bu tarayıcıda örnek verilerle aynı kuralları uygular.
 */
import { supabase } from '../lib/supabase';
import { addDays, isoD, today } from '../lib/format';
import type { CariGirisTur, CariSatir, DepoGirisTur, DepoHareket, DepoKalem, FinansVeri, GonderiGirdi, KrediLimit, SatisGirdi, UyeTank, YemSatis } from '../domain/koopPara';
import { koopHata } from './koopHata';
import { hepsiniAl } from './sayfala';
import { BenzerKayit, NUMARA, SirayaKonamaz, tekSefer, type IslemSonucu } from './tekSefer';
import { CARI_TUR_AD } from '../domain/koopPara';

export const PARA_EK = "Depo ve finans için Supabase SQL Editor'de 20270106000001_kooperatif_para.sql (38. dosya) çalıştırılmalı.";
export const LIMIT_EK = "Kredi limiti için Supabase SQL Editor'de 20270204000001_koop_kredi_limiti.sql (67. dosya) çalıştırılmalı.";
export const TESLIM_EK = "Yem teslimi için Supabase SQL Editor'de 20270111000001_kooperatif_yem_teslim.sql (43. dosya) çalıştırılmalı.";

export interface HareketGirdi { yemId: string; tur: DepoGirisTur; miktar: number; tarih: string; birimMaliyet?: number; aciklama?: string }
/** Kooperatif panelinin para işlemleri; hatada fırlatır (paraHata ile Türkçeye çevrilir) */
export interface ParaKaynak {
  /** null: SQL eki (38. dosya) çalıştırılmamış */
  depoOzet(): Promise<DepoKalem[] | null>;
  hareketler(yemId: string): Promise<DepoHareket[]>;
  hareketEkle(g: HareketGirdi): Promise<void>;
  hareketIptal(id: string, gerekce: string): Promise<void>;
  kritik(yemId: string, kritik: number | null): Promise<void>;
  /** son bir yılın satışları (yeniden eskiye) */
  satislar(): Promise<YemSatis[]>;
  /** Sürüm 5.28: yalnız götürülecek (bekleyen) gönderiler; Özet'teki iş listesi bütün yılı indirmesin */
  bekleyenler(): Promise<YemSatis[]>;
  sat(g: SatisGirdi): Promise<void>;
  satisIptal(id: string, gerekce: string): Promise<void>;
  /** Sürüm 4.00: götürülecek yem yazar (bekler; teslimde depodan düşer ve cariye yazılır) */
  gonder(g: GonderiGirdi): Promise<void>;
  /** bekleyen gönderiyi götürecek kişiyi değiştirir (null: kimse) */
  gonderiAta(id: string, calisanId: string | null): Promise<void>;
  /** "Teslim edildi": bugünün tarihiyle depodan düşer, cariye ise borç yazılır; foto: bırakılan yerin fotoğrafı (Sürüm 4.01, küçültülmüş) */
  teslimEt(id: string, foto?: Blob): Promise<void>;
  /** null: SQL eki yok */
  finans(): Promise<FinansVeri | null>;
  /** bir üyenin bütün cari kayıtları (iptaller dahil, eskiden yeniye) */
  cari(uyeId: string): Promise<CariSatir[]>;
  /** satirlar: tahsilat/ödeme/avans/kesinti için pozitif, devreden ve düzeltme için işaretli tutar */
  cariEkle(tur: CariGirisTur, tarih: string, aciklama: string, satirlar: { uyeId: string; tutar: number }[]): Promise<number>;
  cariIptal(id: string, gerekce: string): Promise<void>;
  baslangic(tarih: string): Promise<void>;
  /** Tank doluluğunu paylaşan üyeler (toplayıcıda yalnız atanan üyeler); null: SQL eki yok */
  tanklar(): Promise<UyeTank[] | null>;
  /** Sürüm 4.56: kredi limitleri (yalnız yönetici); null: SQL eki (67. dosya) yok */
  limitler(): Promise<KrediLimit | null>;
  /** uyeId null: genel limit; limit null: kaldır (üyede genel limite döner) */
  limitAyarla(uyeId: string | null, limit: number | null): Promise<void>;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ekYok = (e: any) => ['PGRST202', '42883', 'PGRST205', '42P01'].includes(e?.code) || /could not find the (function|table)|does not exist|schema cache/i.test(e?.message ?? '');

/** Para işlemlerinin hatasını Türkçe yazar */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function paraHata(e: any): string {
  const m = String(e?.message ?? '');
  if (ekYok(e) && /koop_kredi|kooperatif_kredi/.test(m)) return LIMIT_EK;
  if (ekYok(e) && /koop_yem_(gonder|teslim|gorev)|ciftci_yem_teslim|teslim_calisan/.test(m)) return TESLIM_EK;
  if (ekYok(e) && /koop_(depo|yem_sat|cari|finans|uye_tank)|kooperatif_(cari|yem_satis|depo|ayarlari)/.test(m)) return PARA_EK;
  if (e?.code === '23505' && /acilis/.test(m)) return 'Bu üyenin devreden bakiyesi zaten var. Değiştirmek için önce eskisini iptal edin.';
  if (e?.code === '23505' && /mustahsil/.test(m)) return 'Bu ayın müstahsil kesintisi bazı üyelere zaten yazılmış. Sayfayı yenileyip yeniden bakın.';
  if (e?.code === '23505') return 'Bu kayıt zaten var.';
  if (e?.code === '23503') return 'Bu kaydın bağlı hareketleri var; silinemez.';
  return koopHata(e);
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const sayiYa = (v: any) => (v == null ? undefined : Number(v));
const hareketCevir = (x: any): DepoHareket => ({ id: x.id, yemId: x.yem_id, tarih: String(x.tarih), tur: x.tur, miktar: Number(x.miktar), sayilan: sayiYa(x.sayilan), birimMaliyet: sayiYa(x.birim_maliyet),
  aciklama: x.aciklama ?? undefined, satisId: x.satis_id ?? undefined, olusturanAd: x.olusturan_ad ?? undefined, zaman: String(x.zaman), iptal: !!x.iptal,
  iptalGerekce: x.iptal_gerekce ?? undefined, iptalEdenAd: x.iptal_eden_ad ?? undefined, iptalZaman: x.iptal_zaman ?? undefined });
const satisCevir = (x: any): YemSatis => ({ id: x.id, uyeId: x.uye_id, yemId: x.yem_id, yemAd: x.yem_ad, birim: x.birim, torbaKg: sayiYa(x.torba_kg), tarih: String(x.tarih), miktar: Number(x.miktar),
  birimFiyat: Number(x.birim_fiyat), tutar: Number(x.tutar), odeme: x.odeme === 'pesin' ? 'pesin' : 'cari', teslim: x.teslim === 'arac' ? 'arac' : 'depo', aciklama: x.aciklama ?? undefined,
  durum: x.durum, olusturanAd: x.olusturan_ad ?? undefined, zaman: String(x.zaman), iptalGerekce: x.iptal_gerekce ?? undefined, iptalEdenAd: x.iptal_eden_ad ?? undefined, iptalZaman: x.iptal_zaman ?? undefined,
  teslimCalisanId: x.teslim_calisan_id ?? undefined, teslimZaman: x.teslim_zaman ?? undefined, teslimEdenAd: x.teslim_eden_ad ?? undefined, teslimFoto: x.teslim_foto ?? undefined });
const cariCevir = (x: any): CariSatir => ({ id: x.id, uyeId: x.uye_id, tarih: String(x.tarih), tur: x.tur, tutar: Number(x.tutar), aciklama: x.aciklama ?? undefined, satisId: x.satis_id ?? undefined,
  olusturanAd: x.olusturan_ad ?? undefined, zaman: String(x.zaman), iptal: !!x.iptal, iptalGerekce: x.iptal_gerekce ?? undefined, iptalEdenAd: x.iptal_eden_ad ?? undefined, iptalZaman: x.iptal_zaman ?? undefined });
const kalemCevir = (x: any): DepoKalem => ({ yemId: x.yem_id, stok: Number(x.stok ?? 0), kritik: sayiYa(x.kritik_stok), sayimTarih: x.sayim_tarih ?? undefined, sayimMiktar: sayiYa(x.sayim_miktar),
  sonAlis: x.son_alis ?? undefined, son30Satis: Number(x.son30_satis ?? 0), hareket: Number(x.hareket ?? 0) });
const tankCevir = (x: any): UyeTank => ({ uyeId: x.uye_id, litre: Number(x.tank_l ?? 0), kapasite: Number(x.kapasite_l ?? 0), sayimZamani: x.sayim_zamani ?? undefined, sonKayit: x.son_kayit ?? undefined, sonGun: x.son_gun ?? undefined });
export const finansCevir = (j: any): FinansVeri => ({
  baslangic: String(j?.baslangic ?? isoD(today())).slice(0, 10), baslangicAyarli: !!j?.baslangic_ayarli,
  cari: ((j?.cari ?? []) as any[]).map((c) => ({ uyeId: c.uye_id, tur: c.tur, toplam: Number(c.toplam), adet: Number(c.adet), son: String(c.son) })),
  sut: ((j?.sut ?? []) as any[]).map((s) => ({ uyeId: s.uye_id, ay: String(s.ay), kg: Number(s.kg) })),
});
/* eslint-enable @typescript-eslint/no-explicit-any */

async function rpc<T = unknown>(fn: string, arg: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('Sunucu yok');
  const r = await supabase.rpc(fn, arg);
  if (r.error) throw Object.assign(r.error, { status: r.status }); // HTTP durumu: sonuç kesin mi (tekSefer)
  return r.data as T;
}
async function tablo<T>(q: PromiseLike<{ data: unknown[] | null; error: unknown }>, cevir: (x: unknown) => T): Promise<T[]> {
  const r = await q;
  if (r.error) throw r.error;
  return (r.data ?? []).map(cevir);
}

/** Sürüm 4.01: teslim fotoğraflarının Supabase Storage alanı (<kooperatif_id>/<kayıt_id>/<dosya>.jpg) */
export const TESLIM_FOTO_ALAN = 'koop-teslim-foto';
const fotoHata = (m: string) => Object.assign(new Error(/row-level security|unauthorized|403/i.test(m) ? 'Bu teslime fotoğraf ekleme izniniz yok.' : 'Fotoğraf yüklenemedi. İnternet bağlantınızı kontrol edip yeniden deneyin.'), { code: 'P0001' });

/**
 * Teslimi kaydeder (gerçek site). Fotoğraf verilirse önce yüklenir, sonra yolu teslim kaydına yazılır; kayıt
 * başarısız olursa yüklenen dosya silinir. 44. dosya çalıştırılmamışsa (fotoğraf alanı yok) fotoğrafsız kaydedilir.
 */
export async function teslimKaydet(koopId: string, id: string, foto?: Blob): Promise<void> {
  if (!supabase) throw new Error('Sunucu yok');
  const sb = supabase;
  if (!foto) { await rpc('koop_yem_teslim', { p_id: id }); return; }
  const yol = `${koopId}/${id}/${Date.now()}.jpg`;
  const up = await sb.storage.from(TESLIM_FOTO_ALAN).upload(yol, foto, { contentType: 'image/jpeg', upsert: false });
  if (up.error) {
    if (/bucket not found/i.test(up.error.message)) { await rpc('koop_yem_teslim', { p_id: id }); return; }
    throw fotoHata(up.error.message);
  }
  const r = await sb.rpc('koop_yem_teslim', { p_id: id, p_foto: yol });
  if (r.error) { await sb.storage.from(TESLIM_FOTO_ALAN).remove([yol]); throw r.error; }
}

/** Yalnız bu işlev veritabanında yoksa (başka bir şeyin eksik olması eski işleve geçiş nedeni değildir) */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const islevYok = (e: any, ad: string) => ['PGRST202', '42883'].includes(e?.code) && String(e?.message ?? '').includes(ad);

/** 78. dosyanın cevabı bütün alanlarıyla doğrulanır; boş, eksik ya da başka numaraya ait cevap "yazılmadı" sayılmaz (Sürüm 4.97) */
function islemSonucu(islem: string, r: unknown): IslemSonucu {
  const x = (r && typeof r === 'object' ? r : {}) as { islem?: unknown; durum?: unknown; sonuc?: unknown; halef?: unknown };
  if (x.islem === islem) {
    if (x.durum === 'yazildi' && Number.isInteger(x.sonuc) && Number(x.sonuc) > 0) return { durum: 'yazilmis' };
    if (x.durum === 'kapatildi' && typeof x.halef === 'string' && NUMARA.test(x.halef) && x.halef !== islem) return { durum: 'yok', halef: x.halef };
  }
  throw new Error('Sunucunun cevabı doğrulanamadı');
}

/** Gerçek sitenin para kaynağı. kim: oturumdaki kullanıcı (sonucu bilinmeyen kayıtlar kullanıcıya özel tutulur) */
export function supabaseParaKaynak(koopId: string, kim = ''): ParaKaynak {
  const sb = () => { if (!supabase) throw new Error('Sunucu yok'); return supabase; };
  return {
    async depoOzet() {
      if (!supabase) return null;
      const r = await supabase.rpc('koop_depo_ozet', { p_koop: koopId });
      if (r.error) { if (ekYok(r.error)) return null; throw r.error; }
      return ((r.data ?? []) as unknown[]).map(kalemCevir);
    },
    hareketler: (yemId) => tablo(hepsiniAl((a, b) => sb().from('kooperatif_depo_hareket').select('*', { count: 'exact' }).eq('kooperatif_id', koopId).eq('yem_id', yemId)
      .order('tarih', { ascending: false }).order('zaman', { ascending: false }).order('id').range(a, b), 2000), hareketCevir),
    hareketEkle: async (g) => { await rpc('koop_depo_hareket_ekle', { p_koop: koopId, p_yem: g.yemId, p_tur: g.tur, p_miktar: g.miktar, p_tarih: g.tarih, p_birim_maliyet: g.birimMaliyet ?? null, p_aciklama: g.aciklama || null }); },
    hareketIptal: async (id, gerekce) => { await rpc('koop_depo_hareket_iptal', { p_id: id, p_gerekce: gerekce }); },
    kritik: async (yemId, kritik) => { await rpc('koop_depo_kritik', { p_yem: yemId, p_kritik: kritik }); },
    satislar: () => tablo(hepsiniAl((a, b) => sb().from('kooperatif_yem_satis').select('*', { count: 'exact' }).eq('kooperatif_id', koopId).gte('tarih', isoD(addDays(today(), -366)))
      .order('tarih', { ascending: false }).order('zaman', { ascending: false }).order('id').range(a, b), 3000), satisCevir),
    bekleyenler: async () => (await tablo(hepsiniAl((a, b) => sb().from('kooperatif_yem_satis').select('*', { count: 'exact' }).eq('kooperatif_id', koopId).eq('durum', 'bekliyor').order('tarih').order('id').range(a, b)), satisCevir))
      .filter((s) => s.durum === 'bekliyor'),
    sat: async (g) => {
      await rpc('koop_yem_sat', { p_koop: koopId, p_uye: g.uyeId, p_yem: g.yemId, p_miktar: g.miktar, p_birim_fiyat: g.birimFiyat, p_tarih: g.tarih, p_odeme: g.odeme, p_teslim: g.teslim, p_aciklama: g.aciklama || null });
    },
    satisIptal: async (id, gerekce) => { await rpc('koop_yem_satis_iptal', { p_id: id, p_gerekce: gerekce }); },
    gonder: async (g) => {
      await rpc('koop_yem_gonder', { p_koop: koopId, p_uye: g.uyeId, p_yem: g.yemId, p_miktar: g.miktar, p_birim_fiyat: g.birimFiyat, p_tarih: g.tarih, p_odeme: g.odeme, p_calisan: g.calisanId, p_aciklama: g.aciklama || null });
    },
    gonderiAta: async (id, calisanId) => { await rpc('koop_yem_gonderi_ata', { p_id: id, p_calisan: calisanId }); },
    teslimEt: (id, foto) => teslimKaydet(koopId, id, foto),
    async finans() {
      if (!supabase) return null;
      const r = await supabase.rpc('koop_finans', { p_koop: koopId });
      if (r.error) { if (ekYok(r.error)) return null; throw r.error; }
      return finansCevir(r.data);
    },
    cari: (uyeId) => tablo(hepsiniAl((a, b) => sb().from('kooperatif_cari').select('*', { count: 'exact' }).eq('kooperatif_id', koopId).eq('uye_id', uyeId).order('tarih').order('zaman').order('id').range(a, b)), cariCevir),
    // Sürüm 4.92–4.97: cevap yolda kaybolursa aynı kayıt ikinci kez yazılmasın diye her kayıt bir işlem numarasıyla gider (75. ve 78. dosya)
    cariEkle: (tur, tarih, aciklama, satirlar) => {
      const arg = { p_koop: koopId, p_tur: tur, p_tarih: tarih, p_aciklama: aciklama || null, 
        // Üye sırası ödemenin anlamını değiştirmez: aynı liste ters sırada girilse de aynı kayıt sayılsın (Sürüm 5.1)
        p_satirlar: satirlar.map((s) => ({ uye_id: s.uyeId, tutar: s.tutar })).sort((a, b) => (a.uye_id < b.uye_id ? -1 : a.uye_id > b.uye_id ? 1 : 0)) };
      // Yalnız beklenen satır sayısı "yazıldı" demektir; boş ya da başka bir cevap belirsizdir (durumsuz hata → sonucKesinMi false)
      const denetle = (n: unknown) => { if (n !== satirlar.length || !satirlar.length) throw new Error('Sunucunun cevabı doğrulanamadı'); return n as number; };
      return tekSefer({ kim, koop: koopId }, `${CARI_TUR_AD[tur]}, ${satirlar.length} üye`, async (islem) => {
        try { return islemSonucu(islem, await rpc('koop_islem_sonuc', { p_koop: koopId, p_islem: islem })); }
        catch (e) { if (islevYok(e, 'koop_islem_sonuc')) return { durum: 'bilinmiyor' }; throw e; }
      }, async (islem, b) => {
        const numaraDolu = (e: unknown) => Object.assign(e as object, { numaraDolu: (e as { code?: string }).code === '22023' && /işlem numarası/.test(String((e as Error).message)) });
        // 82. dosya: iki sekme ayrı numaralarla aynı kaydı gönderse de veritabanı birini yazar, ötekini "benzer" diye geri çevirir
        try {
          const y = await rpc('koop_cari_ekle_tekil', { ...arg, p_islem: islem, p_bilinen: b.bilinen }) as { durum?: unknown; sonuc?: unknown; islem?: unknown; zaman?: unknown } | null;
          if (y?.durum === 'benzer' && typeof y.islem === 'string' && NUMARA.test(y.islem) && y.islem !== islem) throw new BenzerKayit(y.islem, Date.parse(String(y.zaman)) || 0);
          return denetle(y?.durum === 'yazildi' ? y.sonuc : null);
        } catch (e) { if (!islevYok(e, 'koop_cari_ekle_tekil')) throw e instanceof BenzerKayit ? e : numaraDolu(e); }
        if (!b.sirali) throw new SirayaKonamaz();
        let n: unknown;
        try { n = await rpc('koop_cari_ekle_tek', { ...arg, p_islem: islem }); }
        catch (e) {
          if (!islevYok(e, 'koop_cari_ekle_tek')) throw numaraDolu(e);
          b.numarasizGonderiliyor();
          n = await rpc('koop_cari_ekle', arg);
        }
        return denetle(n);
      }, JSON.stringify(arg));
    },
    cariIptal: async (id, gerekce) => { await rpc('koop_cari_iptal', { p_id: id, p_gerekce: gerekce }); },
    baslangic: async (tarih) => { await rpc('koop_cari_baslangic', { p_koop: koopId, p_tarih: tarih }); },
    async tanklar() {
      if (!supabase) return null;
      const r = await supabase.rpc('koop_uye_tanklari', { p_koop: koopId });
      if (r.error) { if (ekYok(r.error)) return null; throw r.error; }
      return ((r.data ?? []) as unknown[]).map(tankCevir);
    },
    async limitler() {
      if (!supabase) return null;
      const r = await supabase.rpc('koop_kredi_limitleri', { p_koop: koopId });
      if (r.error) { if (ekYok(r.error)) return null; throw r.error; }
      return limitCevir(r.data);
    },
    limitAyarla: async (uyeId, limit) => { await rpc('koop_kredi_limit_ayarla', { p_koop: koopId, p_uye: uyeId, p_limit: limit }); },
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const limitCevir = (j: any): KrediLimit => ({ genel: j?.genel != null ? Number(j.genel) : null,
  uyeler: Object.fromEntries(Object.entries((j?.uyeler ?? {}) as Record<string, unknown>).map(([k, v]) => [k, Number(v)]).filter(([, v]) => (v as number) > 0)) });

/** Çiftçi tarafı: tank doluluğunu kooperatifle paylaş (yalnız çiftlik sahibi); dönüş: hata metni veya null */
export async function ciftciTankPaylasRpc(uyeId: string, acik: boolean): Promise<string | null> {
  if (!supabase) return null;
  const r = await supabase.rpc('ciftci_tank_paylas', { p_uye: uyeId, p_acik: acik });
  if (!r.error) return null;
  if (ekYok(r.error)) return 'Bu özellik henüz açılmadı (kooperatif SQL eki çalıştırılmamış).';
  const m = String(r.error.message ?? '');
  return /çiftlik sahibi|çiftliğinize bağlı/.test(m) ? m : 'İşlem yapılamadı. Biraz sonra tekrar deneyin.';
}
