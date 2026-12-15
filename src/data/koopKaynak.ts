/**
 * Kooperatif paneli veri katmanı (Sürüm 3.75). Gerçek sitede Supabase'ten (20261231000001_kooperatif.sql),
 * deneme modunda örnek verilerden çalışır. Kooperatif yetkilisi yalnız kendi kooperatifinin kayıtlarını görür (RLS).
 */
import { agHatasiMi } from '../lib/baglanti';
import { store } from '../lib/storage';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { addDays, isoD, today } from '../lib/format';
import { DEMO_KOOP, type ItirazSebep, type Kooperatif, type KoopCalisan, type KoopGecmis, type KoopItiraz, type KoopRol, type KoopSut, type KoopUye, type KoopYem, type UyeSatiri } from '../domain/kooperatif';
import { demoSutFiyatlari } from './koopParaDemo';
import { KOOP_DEMO_OLAY } from './koopDemo';
import type { Oturum } from '../state/AppContext';
import { hepsiniAl } from './sayfala';

export const KOOP_EK = 'Kooperatif eki (SQL) henüz çalıştırılmamış. Supabase SQL Editor\'de 20261231000001_kooperatif.sql dosyasını çalıştırın.';
export const CALISAN_EK = 'Çalışan hesapları için Supabase SQL Editor\'de 20270105000001_kooperatif_calisan.sql (37. dosya) çalıştırılmalı.';
/** Çiftlik uygulamasına geçmek isteyen kooperatif yetkilisi için (bu sekmede yönlendirme yapılmaz) */
export const KOOP_ATLA = 'agrovia_koop_atla';
export const koopAtlandi = () => { try { return sessionStorage.getItem(KOOP_ATLA) === '1'; } catch { return false; } };
export const koopAtla = (v: boolean) => { try { if (v) sessionStorage.setItem(KOOP_ATLA, '1'); else sessionStorage.removeItem(KOOP_ATLA); } catch { /* yok say */ } };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const koopCevir = (j: any): Kooperatif | null => {
  if (!j || typeof j !== 'object') return null;
  // Sürüm 3.91: pasifleştirilmiş çalışan
  if (j.kapali) return { id: '', ad: String(j.ad ?? ''), il: '', ilce: '', rol: 'personel', kapali: true };
  if (!j.id) return null;
  return { id: String(j.id), ad: String(j.ad ?? ''), il: String(j.il ?? ''), ilce: String(j.ilce ?? ''), rol: j.rol === 'personel' ? 'personel' : 'yonetici',
    calisanId: j.calisan_id ? String(j.calisan_id) : undefined, calisanAd: j.calisan_ad ? String(j.calisan_ad) : undefined, ana: j.ana == null ? undefined : !!j.ana };
};

const onbellek = new Map<string, Kooperatif | null>();
/** Oturumdaki kişi bir kooperatifin yetkilisi mi? (sayfa başına bir kez sorulur) */
export async function koopBilgisiGetir(uid: string): Promise<Kooperatif | null> {
  if (onbellek.has(uid)) return onbellek.get(uid)!;
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('kooperatif_bilgisi');
  // Sürüm 4.09: internet yokken son bilinen durum kullanılır (kooperatif yetkilisi çiftçi ekranına düşmesin); önbelleğe yazılmaz, internet gelince yeniden sorulur
  if (error && agHatasiMi(error)) return store.get<Kooperatif | null>(KOOP_SON + uid, null);
  const k = error ? null : koopCevir(data);
  onbellek.set(uid, k);
  if (!error) store.set(KOOP_SON + uid, k);
  return k;
}
const KOOP_SON = 'koopSon_';
export const koopOnbellek = (uid?: string) => (uid && onbellek.has(uid) ? onbellek.get(uid)! : undefined);
/** Rol veya durum değişince (canlı ekran) bilgiyi yeniden sorar */
export async function koopBilgisiYenile(uid: string): Promise<Kooperatif | null> { onbellek.delete(uid); return koopBilgisiGetir(uid); }

type KoopDurum = 'bekle' | 'koop' | 'kapali' | 'ciftci';
const durumu = (k: Kooperatif | null): KoopDurum => (!k ? 'ciftci' : k.kapali ? 'kapali' : 'koop');
/** Girişte: 'bekle' | 'koop' | 'kapali' (pasif çalışan) | 'ciftci' (deneme modunda ve sunucu yokken her zaman 'ciftci') */
export function useKoopDurum(oturum: Oturum | null): KoopDurum {
  const uid = oturum && !oturum.demo && supabase ? oturum.id : undefined;
  const [d, setD] = useState<KoopDurum>(() => (!uid ? 'ciftci' : onbellek.has(uid) ? durumu(onbellek.get(uid)!) : 'bekle'));
  useEffect(() => {
    if (!uid) { setD('ciftci'); return; }
    let iptal = false;
    if (!onbellek.has(uid)) setD('bekle');
    void koopBilgisiGetir(uid).then((k) => { if (!iptal) setD(durumu(k)); });
    return () => { iptal = true; };
  }, [uid]);
  return d;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const uyeCevir = (r: any): KoopUye => ({ id: r.id, no: r.uye_no, ad: r.ad, telefon: r.telefon ?? undefined, koy: r.koy ?? undefined, aktif: r.aktif !== false, bagli: !!r.farm_id, davetKodu: r.davet_kodu,
  toplayiciId: r.toplayici_id ?? undefined });
// Sürüm 4.14: davet kodu sütunu doğrudan okunmaz (toplayıcı görmesin); yönetici koop_davet_kodlari ile alır
const UYE_SUTUN = 'id,uye_no,ad,telefon,koy,aktif,farm_id';

interface DavetBilgi { kod: string; bitis?: string }
/** Üyelerin davet kodları (yalnız kooperatif yöneticisine döner; toplayıcıya boş). Sürüm 4.33: önce süreli koop_davet_bilgi (55. dosya),
 *  yoksa koop_davet_kodlari (50. dosya), o da yoksa sütun okunur. */
async function davetKodlari(koopId: string): Promise<Map<string, DavetBilgi>> {
  const m = new Map<string, DavetBilgi>();
  if (!supabase) return m;
  const b = await supabase.rpc('koop_davet_bilgi', { p_koop: koopId });
  if (!b.error) { for (const x of (b.data ?? []) as { uye_id: string; davet_kodu: string; davet_bitis: string | null }[]) m.set(x.uye_id, { kod: x.davet_kodu, bitis: x.davet_bitis ?? undefined }); return m; }
  const r = await supabase.rpc('koop_davet_kodlari', { p_koop: koopId });
  if (!r.error) { for (const x of (r.data ?? []) as { uye_id: string; davet_kodu: string }[]) m.set(x.uye_id, { kod: x.davet_kodu }); return m; }
  {  // fonksiyon yok (50. dosya çalıştırılmadı) veya okunamadı: eski yoldan
    const s = await hepsiniAl((a, b) => supabase!.from('kooperatif_uyeleri').select('id,davet_kodu').eq('kooperatif_id', koopId).order('id').range(a, b), 5000);
    for (const x of (s.data ?? []) as { id: string; davet_kodu: string }[]) m.set(x.id, { kod: x.davet_kodu });
  }
  return m;
}
const davetEkle = (u: KoopUye, d?: DavetBilgi): KoopUye => ({ ...u, davetKodu: d?.kod ?? '', davetBitis: d?.bitis });
export const DAVET_EK = 'Davet kodunu yenilemek için Supabase\'te 20270123000001_davet_kodu_suresi.sql dosyasının çalıştırılması gerekir.';
/** Sürüm 4.33: bağlanmamış üyenin davet kodunu yeniler (yeni kod, 30 gün) */
export async function koopDavetYenile(uyeId: string): Promise<{ kod: string; bitis: string }> {
  if (!supabase) throw new Error('Sunucu yok');
  const r = await supabase.rpc('koop_davet_yenile', { p_uye: uyeId });
  if (r.error) throw r.error;
  const j = r.data as { davet_kodu: string; davet_bitis: string };
  return { kod: j.davet_kodu, bitis: j.davet_bitis };
}
/** calisanEki: 37. dosya çalıştırılmış (toplayıcı sütunu var) */
const uyeSutun = (calisanEki?: boolean) => (calisanEki ? UYE_SUTUN + ',toplayici_id' : UYE_SUTUN);

/** Üyeler ve son 70 günün süt alımı (bu ay + geçen ayın aynı dönemi + 30 gün grafiği için yeter). Toplayıcı yalnız kendisine atanan üyeleri alır (RLS). */
export async function koopVeriGetir(koopId: string, calisanEki?: boolean): Promise<{ uyeler: KoopUye[]; sut: KoopSut[]; bas: string }> {
  if (!supabase) return { uyeler: [], sut: [], bas: '9999-12-31' };
  const u = await hepsiniAl((a, b) => supabase!.from('kooperatif_uyeleri').select(uyeSutun(calisanEki)).eq('kooperatif_id', koopId).order('uye_no').order('id').range(a, b), 5000);
  if (u.error) throw u.error;
  const bas = isoD(addDays(new Date(today().getFullYear(), today().getMonth() - 1, 1), -10));
  const sut = await koopSutAralik(koopId, bas);
  const kod = await davetKodlari(koopId);
  const uyeler = (u.data ?? []).map((r) => { const x = uyeCevir(r); return davetEkle(x, kod.get(x.id)); }).sort((a, b) => a.no.localeCompare(b.no, 'tr', { numeric: true }));
  return { uyeler, sut, bas };
}

/** [bas, bit) aralığındaki süt alımı (bit verilmezse bugüne kadar), 1000'erli sayfalarla */
export async function koopSutAralik(koopId: string, bas: string, bit?: string): Promise<KoopSut[]> {
  if (!supabase) return [];
  const sut: KoopSut[] = [];
  for (let i = 0; ; i += 1000) {
    let q = supabase.from('kooperatif_sut').select('uye_id,tarih,kg').eq('kooperatif_id', koopId).gte('tarih', bas);
    if (bit) q = q.lt('tarih', bit);
    const s = await q.order('tarih').order('uye_id').range(i, i + 999);
    if (s.error) throw s.error;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    sut.push(...(s.data ?? []).map((r: any) => ({ uyeId: r.uye_id, tarih: r.tarih, kg: Number(r.kg) })));
    if ((s.data ?? []).length < 1000) break;
  }
  return sut;
}

// ---------------- Aylık fiyat (20261231000002_kooperatif_2.sql; yoksa bu cihazda) ----------------
const yerelAnahtar = (koopId: string) => 'agrovia_koop_fiyat_' + koopId;
const yerelFiyat = (koopId: string): Record<string, number> => {
  try {
    const j = localStorage.getItem(yerelAnahtar(koopId));
    // Sürüm 3.94: örnek kooperatif geçmiş iki ayın fiyatıyla başlar (Finans ekranı boş görünmesin); bu ayın fiyatı ay sonunda girilir
    if (j == null && koopId === DEMO_KOOP.id) { const f = demoSutFiyatlari(); localStorage.setItem(yerelAnahtar(koopId), JSON.stringify(f)); return f; }
    return JSON.parse(j ?? '{}');
  } catch { return {}; }
};
/** Ay ('YYYY-MM') → kg fiyatı. yerel: SQL eki çalıştırılmamış, fiyatlar yalnız bu cihazda tutuluyor */
export async function koopFiyatlariGetir(koopId: string, demo: boolean): Promise<{ fiyat: Record<string, number>; yerel: boolean }> {
  if (demo || !supabase) return { fiyat: yerelFiyat(koopId), yerel: true };
  const r = await supabase.from('kooperatif_fiyatlari').select('ay,fiyat').eq('kooperatif_id', koopId);
  if (r.error) return { fiyat: yerelFiyat(koopId), yerel: true };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { fiyat: Object.fromEntries((r.data ?? []).map((x: any) => [String(x.ay).slice(0, 7), Number(x.fiyat)])), yerel: false };
}
export async function koopFiyatKaydet(koopId: string, ay: string, fiyat: number | null, yerel: boolean) {
  if (yerel || !supabase) {
    const f = yerelFiyat(koopId); if (fiyat) f[ay] = fiyat; else delete f[ay];
    try { localStorage.setItem(yerelAnahtar(koopId), JSON.stringify(f)); } catch { /* yok say */ }
    // Sürüm 3.95: deneme modunda bağlı çiftliğin fiyat listesi de güncellensin
    try { window.dispatchEvent(new Event(KOOP_DEMO_OLAY)); } catch { /* yok say */ }
    return;
  }
  const q = fiyat ? supabase.from('kooperatif_fiyatlari').upsert({ kooperatif_id: koopId, ay: ay + '-01', fiyat }, { onConflict: 'kooperatif_id,ay' })
    : supabase.from('kooperatif_fiyatlari').delete().eq('kooperatif_id', koopId).eq('ay', ay + '-01');
  const { error } = await q;
  if (error) throw error;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ekYok = (e: any) => ['PGRST202', '42883', 'PGRST205', '42P01'].includes(e?.code) || /could not find the function|does not exist|schema cache/i.test(e?.message ?? '');

/**
 * Bir günün süt alımını kaydeder: kg > 0 olanlar yazılır, 0/boş olanlar silinir.
 * 20261231000003_kooperatif_3.sql varsa gerekçeyle birlikte koop_sut_kaydet ile (geçmiş tutulur); yoksa eski yolla.
 */
export async function koopSutKaydet(koopId: string, tarih: string, satirlar: { uyeId: string; kg: number; gerekce?: string }[]) {
  if (!supabase || !satirlar.length) return;
  const r = await supabase.rpc('koop_sut_kaydet', { p_koop: koopId, p_tarih: tarih, p_satirlar: satirlar.map((x) => ({ uye_id: x.uyeId, kg: x.kg > 0 ? x.kg : null, gerekce: x.gerekce ?? null })) });
  if (!r.error) return;
  if (!ekYok(r.error)) throw r.error;
  const yaz = satirlar.filter((x) => x.kg > 0), sil = satirlar.filter((x) => !(x.kg > 0)).map((x) => x.uyeId);
  if (yaz.length) {
    const { error } = await supabase.from('kooperatif_sut').upsert(yaz.map((x) => ({ kooperatif_id: koopId, uye_id: x.uyeId, tarih, kg: x.kg })), { onConflict: 'uye_id,tarih' });
    if (error) throw error;
  }
  if (sil.length) {
    const { error } = await supabase.from('kooperatif_sut').delete().eq('kooperatif_id', koopId).eq('tarih', tarih).in('uye_id', sil);
    if (error) throw error;
  }
}

/** Süt kayıtlarının geçmişi (bas tarihinden itibaren); SQL eki yoksa null */
export async function koopGecmisGetir(koopId: string, bas: string): Promise<KoopGecmis[] | null> {
  if (!supabase) return null;
  const out: KoopGecmis[] = [];
  for (let i = 0; ; i += 1000) {
    const r = await supabase.from('kooperatif_sut_gecmis').select('uye_id,tarih,islem,eski_kg,yeni_kg,gerekce,zaman,yapan_eposta').eq('kooperatif_id', koopId).gte('tarih', bas).order('id').range(i, i + 999);
    if (r.error) { if (ekYok(r.error)) return null; throw r.error; }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    out.push(...(r.data ?? []).map((x: any) => gecmisCevir(x)));
    if ((r.data ?? []).length < 1000) break;
  }
  return out;
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const gecmisCevir = (x: any): KoopGecmis => ({ uyeId: x.uye_id, tarih: String(x.tarih), islem: x.islem, eskiKg: x.eski_kg == null ? undefined : Number(x.eski_kg),
  yeniKg: x.yeni_kg == null ? undefined : Number(x.yeni_kg), gerekce: x.gerekce ?? undefined, zaman: String(x.zaman), yapan: x.yapan_eposta ?? undefined });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const itirazCevir = (x: any): KoopItiraz => ({ id: x.id, uyeId: x.uye_id, tarih: String(x.tarih), sebep: x.sebep as ItirazSebep, aciklama: x.aciklama ?? undefined,
  durum: x.durum, cevap: x.cevap ?? undefined, olusturma: String(x.olusturma), sonuc: x.sonuc_zaman ?? undefined });

/** Sürüm 3.88: üyelerin "ayrı tutulan süt var" bildirimleri (bas tarihinden itibaren; anahtar uyeId|tarih); SQL eki yoksa boş */
export async function koopAyriSutGetir(koopId: string, bas: string): Promise<Set<string>> {
  if (!supabase) return new Set();
  const r = await hepsiniAl((a, b) => supabase!.from('kooperatif_ayri_sut').select('uye_id,tarih').eq('kooperatif_id', koopId).gte('tarih', bas).order('id').range(a, b), 5000);
  if (r.error) return new Set();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return new Set((r.data ?? []).map((x: any) => x.uye_id + '|' + String(x.tarih)));
}

/** Açık itirazlar ve son 90 günde cevaplananlar; SQL eki yoksa null */
export async function koopItirazlarGetir(koopId: string): Promise<KoopItiraz[] | null> {
  if (!supabase) return null;
  const bas = isoD(addDays(today(), -90));
  const r = await hepsiniAl((a, b) => supabase!.from('kooperatif_itirazlar').select('id,uye_id,tarih,sebep,aciklama,durum,cevap,olusturma,sonuc_zaman').eq('kooperatif_id', koopId)
    .or(`durum.eq.acik,olusturma.gte.${bas}`).order('olusturma').order('id').range(a, b), 2000);
  if (r.error) { if (ekYok(r.error)) return null; throw r.error; }
  return (r.data ?? []).map(itirazCevir);
}
export async function koopItirazCevapla(id: string, cevap: string) {
  if (!supabase) return;
  const { error } = await supabase.rpc('koop_itiraz_cevapla', { p_id: id, p_cevap: cevap || null });
  if (error) throw error;
}

/** toplayiciId: undefined → dokunma (37. dosya yoksa da böyle), null → atamayı kaldır */
export async function koopUyeKaydet(koopId: string, u: { id?: string; no: string; ad: string; telefon?: string; koy?: string; aktif: boolean; toplayiciId?: string | null }, calisanEki?: boolean): Promise<KoopUye | null> {
  if (!supabase) return null;
  const satir: Record<string, unknown> = { uye_no: u.no.trim(), ad: u.ad.trim(), telefon: u.telefon?.trim() || null, koy: u.koy?.trim() || null, aktif: u.aktif };
  if (calisanEki && u.toplayiciId !== undefined) satir.toplayici_id = u.toplayiciId;
  const q = u.id ? supabase.from('kooperatif_uyeleri').update(satir).eq('id', u.id) : supabase.from('kooperatif_uyeleri').insert({ ...satir, kooperatif_id: koopId });
  const { data, error } = await q.select(uyeSutun(calisanEki)).single();
  if (error) throw error;
  const y = uyeCevir(data);
  return davetEkle(y, (await davetKodlari(koopId)).get(y.id));
}

/** Toplu üye ekleme: aynı üye no zaten varsa o satır atlanır */
export async function koopUyeTopluEkle(koopId: string, satirlar: UyeSatiri[]): Promise<number> {
  if (!supabase || !satirlar.length) return 0;
  const { data, error } = await supabase.from('kooperatif_uyeleri')
    .upsert(satirlar.map((s) => ({ kooperatif_id: koopId, uye_no: s.no, ad: s.ad, telefon: s.telefon ?? null, koy: s.koy ?? null })), { onConflict: 'kooperatif_id,uye_no', ignoreDuplicates: true })
    .select('id');
  if (error) throw error;
  return (data ?? []).length;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function koopHata(e: any): string {
  const m = String(e?.message ?? '');
  if (/koop_calisan|koop_uye_ata|toplayici_id/.test(m) && (e?.code === 'PGRST202' || e?.code === '42703' || /does not exist|schema cache|could not find/i.test(m))) return CALISAN_EK;
  if (e?.code === 'PGRST202' || e?.code === 'PGRST205' || /kooperatif_/.test(m) && /does not exist|schema cache/.test(m)) return KOOP_EK;
  if (/gerekçe|İtiraz bulunamadı/.test(m)) return m;
  if (e?.code === '23505') return 'Bu üye no zaten kayıtlı. Başka bir numara yazın.';
  if (/row-level|permission denied/i.test(m)) return 'Bu işlem için yetkiniz yok.';
  // Veritabanının Türkçe açıklamalı hataları olduğu gibi gösterilir (Sürüm 3.91: toplayıcı ve çalışan kuralları)
  if (['42501', 'P0001', 'P0002', '22023', '23503', '54000'].includes(e?.code) && m && !/violates|constraint|function|column/i.test(m)) return m;
  if (e?.code === '42501') return 'Bu işlem için yetkiniz yok.';
  if (e?.code === '23514') return 'Değer geçersiz (ör. kilo 0\'dan büyük olmalı, tarih ileri olamaz).';
  if (/fetch|network/i.test(m)) return 'İnternet bağlantısı yok. Bağlantı gelince yeniden deneyin.';
  return m || 'Beklenmeyen bir hata oldu.';
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const yemCevir = (x: any): KoopYem => ({ id: x.id, ad: x.ad, urun: x.urun ?? undefined, birim: x.birim, torbaKg: x.torba_kg != null ? Number(x.torba_kg) : undefined,
  fiyat: Number(x.fiyat), onceki: x.onceki_fiyat != null ? Number(x.onceki_fiyat) : undefined, guncelleme: String(x.guncelleme), guncelleyen: x.guncelleyen ?? undefined, aktif: !!x.aktif, sira: x.sira ?? 0 });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const tabloYok = (e: any) => ['PGRST205', '42P01'].includes(e?.code) || /does not exist|could not find the table/i.test(e?.message ?? '');

/** Sürüm 3.90: kooperatifin yem fiyat listesi; SQL eki (36. dosya) yoksa null */
export async function koopYemGetir(koopId: string): Promise<KoopYem[] | null> {
  if (!supabase) return null;
  const r = await supabase.from('kooperatif_yem_fiyatlari').select('*').eq('kooperatif_id', koopId).order('sira').order('ad');
  if (r.error) { if (tabloYok(r.error)) return null; throw r.error; }
  return (r.data ?? []).map(yemCevir);
}
export async function koopYemKaydet(koopId: string, y: { id?: string; ad: string; urun?: string; birim: string; torbaKg?: number; fiyat: number; aktif: boolean }) {
  if (!supabase) return;
  const satir = { ad: y.ad.trim(), urun: y.urun || null, birim: y.birim, torba_kg: y.birim === 'torba' ? y.torbaKg ?? null : null, fiyat: y.fiyat, aktif: y.aktif };
  const r = y.id ? await supabase.from('kooperatif_yem_fiyatlari').update(satir).eq('id', y.id)
    : await supabase.from('kooperatif_yem_fiyatlari').insert({ ...satir, kooperatif_id: koopId });
  if (r.error) throw r.error;
}
export async function koopYemSil(id: string) {
  if (!supabase) return;
  const r = await supabase.from('kooperatif_yem_fiyatlari').delete().eq('id', id);
  if (r.error) throw r.error;
}

// ---------------- Sürüm 3.91: çalışanlar ve üye ataması (20270105000001_kooperatif_calisan.sql) ----------------
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const calisanCevir = (x: any): KoopCalisan => ({ id: x.id, ad: x.ad ?? undefined, telefon: x.telefon ?? undefined, rol: x.rol === 'yonetici' ? 'yonetici' : 'personel', aktif: !!x.aktif, ana: !!x.ana,
  kullaniciAdi: x.kullanici_adi ?? undefined, eposta: x.eposta ?? undefined, sonGiris: x.son_giris ?? undefined, uyeSayisi: Number(x.uye_sayisi ?? 0), bugunUye: Number(x.bugun_uye ?? 0),
  bugunKg: Number(x.bugun_kg ?? 0), sonKayit: x.son_kayit ?? undefined, ben: !!x.ben });
/** Çalışan listesi (yalnız yönetici); SQL eki yoksa null */
export async function koopCalisanlarGetir(koopId: string): Promise<KoopCalisan[] | null> {
  if (!supabase) return null;
  const r = await supabase.rpc('koop_calisanlar', { p_koop: koopId });
  if (r.error) { if (ekYok(r.error)) return null; throw r.error; }
  return ((r.data ?? []) as unknown[]).map(calisanCevir);
}
async function rpc<T = unknown>(fn: string, arg: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('Sunucu yok');
  const r = await supabase.rpc(fn, arg);
  if (r.error) throw r.error;
  return r.data as T;
}
export const koopCalisanAc = (koopId: string, c: { kadi: string; ad: string; telefon?: string; rol: KoopRol; sifre: string }) =>
  rpc<string>('koop_calisan_ac', { p_koop: koopId, p_kullanici: c.kadi, p_ad: c.ad, p_telefon: c.telefon || null, p_rol: c.rol, p_sifre: c.sifre });
export const koopCalisanGuncelle = (koopId: string, id: string, c: { ad?: string; telefon?: string; rol: KoopRol; aktif: boolean }) =>
  rpc('koop_calisan_guncelle', { p_koop: koopId, p_id: id, p_ad: c.ad || null, p_telefon: c.telefon || null, p_rol: c.rol, p_aktif: c.aktif });
export const koopCalisanSifre = (koopId: string, id: string, sifre: string) => rpc('koop_calisan_sifre', { p_koop: koopId, p_id: id, p_sifre: sifre });
export const koopCalisanSil = (koopId: string, id: string) => rpc('koop_calisan_sil', { p_koop: koopId, p_id: id });
/** Toplayıcının üye listesini ayarlar (toplayici null: listedeki üyelerin ataması kalkar) */
export const koopUyeAta = (koopId: string, toplayici: string | null, uyeler: string[]) => rpc<number>('koop_uye_ata', { p_koop: koopId, p_toplayici: toplayici, p_uyeler: uyeler });
