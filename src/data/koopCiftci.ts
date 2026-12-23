/**
 * Çiftçinin kooperatif bağlantısı (Sürüm 3.77; 20261231000002_kooperatif_2.sql).
 * Çiftlik sahibi kooperatifin verdiği davet koduyla bağlanır; kooperatifin onun için girdiği süt okunur.
 * SQL eki çalıştırılmadıysa 'ek-yok' döner ve arayüz "yakında" gösterir. Deneme modunda örnek kooperatifle çalışır.
 */
import { ciftciToplamaKalite } from './koopToplamaKalite';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { addDays, isoD, today } from '../lib/format';
import { davetKoduDuzelt, demoKoopVeri, DEMO_KOOP, type ItirazSebep, type KoopGecmis, type KoopGelen, type KoopItiraz, type KoopUyelik, type KoopYem, type YemFiyatNokta } from '../domain/kooperatif';
import { demoAyriSut, demoAyriSutYaz, demoGecmisi, demoItirazEkle, demoItirazlari, demoSutUygula, demoYemGecmisi, demoYemListesi } from './koopDemo';
import { demoTankPaylas, demoTankPaylasiyor } from './koopParaDemo';
import { ciftciTankPaylasRpc } from './koopPara';
import { gecmisCevir, itirazCevir, yemCevir } from './koopKaynak';
import { sagimGetir, type KoopSagim } from './koopSagim';
import { hepsiniAl } from './sayfala';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ekYok = (e: any) => ['PGRST202', '42883', 'PGRST205', '42P01'].includes(e?.code) || /could not find the function|does not exist/i.test(e?.message ?? '');
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function koopCiftciHata(e: any): string {
  const m = String(e?.message ?? '');
  if (ekYok(e)) return 'Kooperatif bağlantısı henüz açılmadı.';
  if (/davet kodu|çiftlik sahibi|Davet kodu|Çok fazla|itiraz|İtiraz|açıklayın|kooperatif kaydı|Bu kooperatif kaydı|zaten|kooperatif girdi|Yalnız dün|bildirimi/.test(m)) return m;
  if (/fetch|network/i.test(m)) return 'İnternet bağlantısı yok gibi görünüyor. Tekrar deneyin.';
  return 'İşlem yapılamadı. Biraz sonra tekrar deneyin.';
}

// Deneme modu: örnek kooperatife bağlanma (bellekte)
let demoBagli = false;
let demoBagliSut = true;
const DEMO_UYELIK: KoopUyelik = { uyeId: 'u1', kooperatif: DEMO_KOOP.ad, il: DEMO_KOOP.il, ilce: DEMO_KOOP.ilce, uyeNo: '101', ad: 'Örnek Üye' };

const OLAY = 'agrovia-koop-uyelik';
const yenile = () => window.dispatchEvent(new Event(OLAY));

export type UyelikDurum = { durum: 'bekle' } | { durum: 'ek-yok' } | { durum: 'hata'; mesaj: string } | { durum: 'tamam'; uyelikler: KoopUyelik[] };

export async function uyeliklerimGetir(farmId: string, demo: boolean): Promise<UyelikDurum> {
  if (demo || !supabase) return { durum: 'tamam', uyelikler: demoBagli ? [{ ...DEMO_UYELIK, bagliSut: demoBagliSut, tankPaylas: demoTankPaylasiyor() }] : [] };
  const r = await supabase.rpc('ciftci_kooperatiflerim', { p_farm: farmId });
  if (r.error) return ekYok(r.error) ? { durum: 'ek-yok' } : { durum: 'hata', mesaj: koopCiftciHata(r.error) };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { durum: 'tamam', uyelikler: (r.data ?? []).map((x: any) => ({ uyeId: x.uye_id, kooperatif: x.kooperatif, il: x.il ?? '', ilce: x.ilce ?? '', uyeNo: x.uye_no, ad: x.ad, bagliSut: typeof x.bagli_sut === 'boolean' ? x.bagli_sut : undefined,
    tankPaylas: typeof x.tank_paylas === 'boolean' ? x.tank_paylas : undefined })) };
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

export type CiftlikDurumu = { durum: 'sahip' | 'personel'; ad: string } | { durum: 'yok' | 'hata' };
/** Davet kodunu bağlamadan önce: kişinin çiftliği var mı ve sahibi mi. Bağlanacak çiftliği yine sunucu (kooperatif_baglan) belirler. */
export async function ciftlikDurumu(uid: string | undefined, demo: boolean): Promise<CiftlikDurumu> {
  if (demo || !supabase) return { durum: 'sahip', ad: 'Yeşilova' };
  const r = await supabase.from('farm_members').select('rol, farms(ad)').eq('user_id', uid ?? '').eq('aktif', true);
  if (r.error) return { durum: 'hata' };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const L = (r.data ?? []) as any[], s = L.find((x) => x.rol === 'sahip') ?? L[0];
  return s ? { durum: s.rol === 'sahip' ? 'sahip' : 'personel', ad: s.farms?.ad ?? 'İşletmeniz' } : { durum: 'yok' };
}

/** Davet koduyla bağlanır; dönüş: hata mesajı ya da null */
export async function koopBaglan(kod: string, demo: boolean): Promise<{ hata?: string; kooperatif?: string; bagliSut?: boolean }> {
  const k = davetKoduDuzelt(kod);
  if (!k) return { hata: 'Davet kodu 6 karakterdir (ör. K7M-4PX).' };
  if (demo || !supabase) { demoBagli = true; demoBagliSut = true; yenile(); return { kooperatif: DEMO_KOOP.ad, bagliSut: true }; }
  const r = await supabase.rpc('kooperatif_baglan', { p_kod: k });
  if (r.error) return { hata: koopCiftciHata(r.error) };
  if (r.data?.hata) return { hata: String(r.data.hata) }; // yanlış kod (deneme sayılır)
  yenile();
  return { kooperatif: r.data?.kooperatif, bagliSut: r.data?.bagli_sut === true };
}

export async function koopAyril(uyeId: string, demo: boolean): Promise<string | null> {
  if (demo || !supabase) { demoBagli = false; demoTankPaylas(false); yenile(); return null; }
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
    return demoSutUygula(demoKoopVeri().sut).filter((s) => s.uyeId === 'u1' && s.tarih >= bas).sort((a, b) => a.tarih.localeCompare(b.tarih)).map((s) => ({ tarih: s.tarih, kg: s.kg, fiyat: 18.5, uyeId: 'u1' }));
  }
  const r = await supabase.rpc('ciftci_kooperatif_sut', { p_farm: farmId, p_bas: bas });
  if (r.error) throw r.error;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (r.data ?? []).map((x: any) => ({ tarih: x.tarih, kg: Number(x.kg), fiyat: x.fiyat == null ? undefined : Number(x.fiyat), uyeId: x.uye_id ?? undefined }));
}

/** Sürüm 4.02 (simülasyon): kooperatifin sabah/akşam ayrı ölçümleri (45. dosya); dosya yoksa veya ayrı toplanmıyorsa boş */
export async function koopGelenSagim(farmId: string, demo: boolean, gun = 45): Promise<KoopSagim[]> {
  const bas = isoD(addDays(today(), -gun));
  if (demo || !supabase) return demoBagli ? (await sagimGetir(DEMO_KOOP.id, bas, true)).filter((s) => s.uyeId === 'u1') : [];
  const r = await supabase.rpc('ciftci_kooperatif_sagim', { p_farm: farmId, p_bas: bas });
  if (r.error) { if (ekYok(r.error)) return []; throw r.error; }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (r.data ?? []).map((x: any) => ({ uyeId: String(x.uye_id), tarih: String(x.tarih), vardiya: x.vardiya === 'aksam' ? 'aksam' as const : 'sabah' as const, kg: Number(x.kg) }));
}

/** Sürüm 4.58: kooperatifin toplamada girdiği kalite kayıtları (sıcaklık, alkol testi, numune) ve sıcaklık sınırı */
export function koopGelenKalite(farmId: string, demo: boolean) {
  return ciftciToplamaKalite(farmId, demo, demoBagli);
}

/** Kooperatifin bu çiftlik için girdiği kayıtların geçmişi (Sürüm 3.79); SQL eki yoksa null */
export async function koopGecmisCiftci(farmId: string, demo: boolean, gun = 60): Promise<KoopGecmis[] | null> {
  const bas = isoD(addDays(today(), -gun));
  if (demo || !supabase) return demoBagli ? demoGecmisi().filter((g) => g.uyeId === 'u1' && g.tarih >= bas).map((g) => ({ ...g, yapan: undefined })) : [];
  const r = await supabase.rpc('ciftci_kooperatif_sut_gecmis', { p_farm: farmId, p_bas: bas });
  if (r.error) { if (ekYok(r.error)) return null; throw r.error; }
  return (r.data ?? []).map(gecmisCevir);
}
export async function koopItirazlarim(farmId: string, demo: boolean, gun = 60): Promise<KoopItiraz[] | null> {
  const bas = isoD(addDays(today(), -gun));
  if (demo || !supabase) return demoBagli ? demoItirazlari().filter((i) => i.uyeId === 'u1') : [];
  const r = await supabase.rpc('ciftci_itirazlarim', { p_farm: farmId, p_bas: bas });
  if (r.error) { if (ekYok(r.error)) return null; throw r.error; }
  return (r.data ?? []).map(itirazCevir);
}
/** İtiraz gönderir; dönüş: hata mesajı ya da null */
export async function koopItirazEt(farmId: string, uyeId: string, tarih: string, sebep: ItirazSebep, aciklama: string, demo: boolean): Promise<string | null> {
  if (sebep === 'diger' && aciklama.trim().length < 3) return 'Lütfen kısaca açıklayın.';
  if (demo || !supabase) return demoItirazEkle(uyeId, tarih, sebep, aciklama);
  const r = await supabase.rpc('ciftci_itiraz_et', { p_farm: farmId, p_uye: uyeId, p_tarih: tarih, p_sebep: sebep, p_aciklama: aciklama.trim() || null });
  return r.error ? koopCiftciHata(r.error) : null;
}

/** Sürüm 3.88: bağlı süt modunu açar/kapatır (yalnız çiftlik sahibi). Açılınca son 60 günün kooperatif kayıtları karneye yazılır. */
export async function koopBagliSut(uyeId: string, acik: boolean, demo: boolean): Promise<string | null> {
  if (demo || !supabase) { demoBagliSut = acik; yenile(); return null; }
  const r = await supabase.rpc('kooperatif_bagli_sut', { p_uye: uyeId, p_acik: acik });
  if (r.error) return koopCiftciHata(r.error);
  yenile();
  return null;
}

/** Sürüm 3.88: kooperatife bildirilmiş "ayrı tutulan süt" günleri (dünden itibaren); SQL eki yoksa null */
export async function ayriSutGunleri(farmId: string, demo: boolean): Promise<string[] | null> {
  if (demo || !supabase) return demoBagli ? [...demoAyriSut()].filter((k) => k.startsWith('u1|')).map((k) => k.split('|')[1]) : [];
  const r = await supabase.rpc('ciftci_ayri_sut_gunleri', { p_farm: farmId });
  if (r.error) { if (ekYok(r.error)) return null; throw r.error; }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (r.data ?? []).map((x: any) => String(x.tarih ?? x));
}
/** "Bugün ayrı tutulan süt var" bildirir (varMi=false: geri alır). Yalnız bilgi gider; hayvan/ilaç bilgisi gitmez. */
export async function ayriSutBildir(farmId: string, tarih: string, varMi: boolean, demo: boolean): Promise<string | null> {
  if (demo || !supabase) { demoAyriSutYaz('u1', tarih, varMi); return null; }
  const r = await supabase.rpc('ciftci_ayri_sut_bildir', { p_farm: farmId, p_tarih: tarih, p_var: varMi });
  return r.error ? koopCiftciHata(r.error) : null;
}

/** Sürüm 3.90: bağlı olunan kooperatifin yem fiyat listesi (yalnız satıştaki kalemler); SQL eki yoksa null */
export async function ciftciYemleri(demo: boolean): Promise<KoopYem[] | null> {
  if (demo || !supabase) return demoBagli ? demoYemListesi().filter((y) => y.aktif) : [];
  const r = await supabase.from('kooperatif_yem_fiyatlari').select('*').eq('aktif', true).order('sira').order('ad');
  if (r.error) { if (ekYok(r.error)) return null; throw r.error; }
  return (r.data ?? []).map(yemCevir);
}

/**
 * Sürüm 4.07: kooperatifin yem fiyat geçmişi (yem id → değişiklikler, eskiden yeniye), son 13 ay.
 * 46. veritabanı dosyası çalıştırılmadıysa boş döner (yalnız güncel fiyat görünür).
 */
export async function koopYemGecmisi(demo: boolean): Promise<Record<string, YemFiyatNokta[]>> {
  if (demo || !supabase) return demoBagli ? demoYemGecmisi() : {};
  const r = await hepsiniAl((a, b) => supabase!.from('kooperatif_yem_fiyat_gecmisi').select('yem_id,fiyat,zaman').gte('zaman', addDays(today(), -400).toISOString()).order('zaman').order('id').range(a, b), 3000);
  if (r.error) { if (ekYok(r.error)) return {}; throw r.error; }
  const g: Record<string, YemFiyatNokta[]> = {};
  for (const x of r.data ?? []) (g[x.yem_id] ??= []).push({ t: String(x.zaman), p: Number(x.fiyat) });
  return g;
}

/**
 * Sürüm 3.94: "Tank doluluğumu kooperatif görsün" (yalnız çiftlik sahibi). Kooperatif yalnız tahmini tank litresini,
 * kapasiteyi ve son kayıt zamanını görür; hayvan, ilaç veya diğer kayıtlar gitmez. anlik: deneme modunda çiftliğin tank tahmini.
 */
export async function koopTankPaylas(uyeId: string, acik: boolean, demo: boolean, anlik?: { litre: number; kapasite: number }): Promise<string | null> {
  if (demo || !supabase) { demoTankPaylas(acik, anlik); yenile(); return null; }
  const h = await ciftciTankPaylasRpc(uyeId, acik);
  if (!h) yenile();
  return h;
}
