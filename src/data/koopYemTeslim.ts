/**
 * Sürüm 4.00: yem teslimi (20270111000001_kooperatif_yem_teslim.sql) – çalışan ve çiftçi tarafı.
 * Çalışan kendisine atanan götürülecek yemleri görür (fiyatsız) ve "Teslim ettim" der; çiftçi kooperatiften
 * yolda olan ve teslim edilen yemi görür. Yönetici tarafı ParaKaynak'tadır (gonder, gonderiAta, teslimEt).
 * Deneme modunda koopParaDemo'daki örnek gönderilerle çalışır.
 */
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { addDays, isoD, today } from '../lib/format';
import type { CiftciYemTeslim, YemGorev } from '../domain/koopPara';
import type { Yem } from '../domain/types';
import { URUN_KOD } from '../domain/fiyat';
import { demoCiftciTeslimleri, demoGorevlerim, demoTeslimEt, demoTeslimFoto } from './koopParaDemo';
import { KOOP_DEMO_OLAY } from './koopDemo';
import { paraHata, teslimKaydet, TESLIM_FOTO_ALAN } from './koopPara';
import { fotoKucult } from '../lib/foto';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ekYok = (e: any) => ['PGRST202', '42883', 'PGRST205', '42P01'].includes(e?.code) || /could not find the function|does not exist|schema cache/i.test(e?.message ?? '');
const OLAY = 'agrovia-yem-teslim';
const haber = () => { try { window.dispatchEvent(new Event(OLAY)); } catch { /* yok say */ } };

/* eslint-disable @typescript-eslint/no-explicit-any */
const sayiYa = (v: any) => (v == null ? undefined : Number(v));
const gorevCevir = (x: any): YemGorev => ({ id: x.id, uyeId: x.uye_id, uyeAd: x.uye_ad ?? 'Üye', uyeNo: x.uye_no ?? undefined, koy: x.koy ?? undefined, yemAd: x.yem_ad, birim: x.birim,
  torbaKg: sayiYa(x.torba_kg), miktar: Number(x.miktar), tarih: String(x.tarih), durum: x.durum === 'teslim' ? 'teslim' : 'bekliyor', teslimZaman: x.teslim_zaman ?? undefined, aciklama: x.aciklama ?? undefined });
const teslimCevir = (x: any): CiftciYemTeslim => ({ id: x.id, kooperatif: x.kooperatif ?? 'Kooperatif', yemAd: x.yem_ad, urun: x.urun ?? undefined, birim: x.birim, torbaKg: sayiYa(x.torba_kg),
  miktar: Number(x.miktar), birimFiyat: Number(x.birim_fiyat), tutar: Number(x.tutar), odeme: x.odeme === 'pesin' ? 'pesin' : 'cari', durum: x.durum === 'teslim' ? 'teslim' : 'bekliyor',
  tarih: String(x.tarih), teslimZaman: x.teslim_zaman ?? undefined, getiren: x.getiren ?? undefined, teslimFoto: x.teslim_foto ?? undefined });
/* eslint-enable @typescript-eslint/no-explicit-any */

/** Bana atanan bekleyen teslimler ve son 7 günde teslim ettiklerim; null: SQL eki (43. dosya) yok */
export async function gorevlerimGetir(koopId: string, demo: boolean, calisanId?: string): Promise<YemGorev[] | null> {
  const bas = isoD(addDays(today(), -7));
  if (demo || !supabase) return calisanId ? demoGorevlerim(calisanId, bas) : [];
  const r = await supabase.rpc('koop_yem_gorevlerim', { p_koop: koopId, p_bas: bas });
  if (r.error) { if (ekYok(r.error)) return null; throw r.error; }
  return ((r.data ?? []) as unknown[]).map(gorevCevir);
}

/** Teslim fotoğrafını hazırlar (en uzun kenar 1280 px, JPEG); dönüş: küçültülmüş fotoğraf veya hata metni */
export async function teslimFotoHazirla(f: File): Promise<Blob | string> {
  try { return await fotoKucult(f); } catch (e) { return (e as Error).message; }
}

/** "Teslim ettim" (Sürüm 4.01: bırakılan yerin fotoğrafıyla); dönüş: hata metni veya null */
export async function yemTeslimEt(id: string, demo: boolean, calisanId: string | undefined, koopId: string, foto?: Blob): Promise<string | null> {
  try {
    if (demo || !supabase) await demoTeslimEt(id, calisanId ?? 'c0', foto);
    else await teslimKaydet(koopId, id, foto);
    haber();
    return null;
  } catch (e) { return paraHata(e); }
}

/** Teslim fotoğrafını göstermek için adres (gerçek sitede 1 saatlik geçici adres); açılamazsa null */
export async function teslimFotoAdres(yol: string, demo: boolean): Promise<string | null> {
  if (yol.startsWith('demo:') || yol.startsWith('ornek:')) return demoTeslimFoto(yol);
  if (demo || !supabase) return null;
  const { data } = await supabase.storage.from(TESLIM_FOTO_ALAN).createSignedUrl(yol, 3600);
  return data?.signedUrl ?? null;
}

/** Çalışanın teslim listesi; sayfa açıkken 90 saniyede bir ve sekmeye dönünce yenilenir (fiyat içermediği için canlı tablo dinlenmez) */
export function useYemGorevlerim(koopId: string, demo: boolean, calisanId: string | undefined, acik = true) {
  const [liste, setListe] = useState<YemGorev[] | null | undefined>(undefined);
  const yukle = useCallback(() => {
    if (!acik || !koopId) return;
    void gorevlerimGetir(koopId, demo, calisanId).then(setListe).catch(() => { /* eski liste kalır */ });
  }, [koopId, demo, calisanId, acik]);
  useEffect(() => { yukle(); }, [yukle]);
  useEffect(() => {
    const ev = [OLAY, KOOP_DEMO_OLAY];
    ev.forEach((e) => window.addEventListener(e, yukle));
    const gor = () => { if (document.visibilityState === 'visible') yukle(); };
    document.addEventListener('visibilitychange', gor);
    const t = demo ? undefined : window.setInterval(gor, 90_000);
    return () => { ev.forEach((e) => window.removeEventListener(e, yukle)); document.removeEventListener('visibilitychange', gor); if (t) window.clearInterval(t); };
  }, [yukle, demo]);
  return { liste, yenile: yukle };
}

export type TeslimDurum = { durum: 'bekle' } | { durum: 'ek-yok' } | { durum: 'hata' } | { durum: 'tamam'; liste: CiftciYemTeslim[] };

/** Çiftçi: kooperatiften yolda olan ve son 30 günde teslim edilen yem */
export async function ciftciTeslimleriGetir(farmId: string, demo: boolean): Promise<TeslimDurum> {
  if (demo || !supabase) return { durum: 'tamam', liste: demoCiftciTeslimleri() };
  const r = await supabase.rpc('ciftci_yem_teslimleri', { p_farm: farmId, p_bas: isoD(addDays(today(), -30)) });
  if (r.error) return ekYok(r.error) ? { durum: 'ek-yok' } : { durum: 'hata' };
  return { durum: 'tamam', liste: ((r.data ?? []) as unknown[]).map(teslimCevir) };
}

/** acik: çiftlik bir kooperatife bağlı mı (değilse sorgu yapılmaz) */
export function useCiftciTeslimleri(farmId: string, demo: boolean, acik: boolean): TeslimDurum {
  const [d, setD] = useState<TeslimDurum>({ durum: 'bekle' });
  useEffect(() => {
    if (!acik) { setD({ durum: 'tamam', liste: [] }); return; }
    let iptal = false;
    const al = () => { void ciftciTeslimleriGetir(farmId, demo).then((x) => { if (!iptal) setD(x); }); };
    al();
    const ev = [OLAY, KOOP_DEMO_OLAY];
    ev.forEach((e) => window.addEventListener(e, al));
    const gor = () => { if (document.visibilityState === 'visible') al(); };
    document.addEventListener('visibilitychange', gor);
    return () => { iptal = true; ev.forEach((e) => window.removeEventListener(e, al)); document.removeEventListener('visibilitychange', gor); };
  }, [farmId, demo, acik]);
  return d;
}

/** Çiftçinin yem stoğuna eklenen kooperatif teslimini tanımak için not etiketi (ör. "koop:1a2b3c4d") */
export const teslimEtiketi = (id: string) => 'koop:' + id.replace(/-/g, '').slice(0, 8);

/** Alım formunun teslimden doldurulan alanları */
export interface AlimIlk { feedId?: string; tarih?: Date; birim?: 'torba' | 'balya' | 'kg'; miktar?: number; fiyat?: number; tedarikci?: 'Kooperatif' | 'Diğer'; bayi?: string; etiket?: string }

const kucuk = (s: string) => s.toLocaleLowerCase('tr-TR');

/** Teslimi çiftliğin yemine eşler: önce fiyat kalemi (süt yemi…), sonra ad benzerliği */
export function teslimYemi(t: Pick<CiftciYemTeslim, 'urun' | 'yemAd'>, yemler: Yem[]): Yem | undefined {
  const kod = t.urun ? URUN_KOD[t.urun] : undefined;
  return (kod ? yemler.find((y) => y.fiyatKod === kod) : undefined)
    ?? yemler.find((y) => kucuk(t.yemAd).includes(kucuk(y.ad)) || kucuk(y.ad).includes(kucuk(t.yemAd)));
}

/** Teslimden alım formu alanları: aynı ağırlıkta torbaysa torba, değilse kilogram */
export function alimIlk(t: CiftciYemTeslim, y: Yem | undefined): AlimIlk {
  const ortak = { feedId: y?.id, tarih: new Date(t.tarih + 'T00:00:00'), tedarikci: t.odeme === 'cari' ? 'Kooperatif' as const : 'Diğer' as const,
    bayi: t.odeme === 'cari' ? undefined : t.kooperatif, etiket: `Kooperatif teslimi (${teslimEtiketi(t.id)})` };
  if (t.birim === 'torba' && y?.torbaKg && (!t.torbaKg || t.torbaKg === y.torbaKg)) return { ...ortak, birim: 'torba', miktar: t.miktar, fiyat: t.birimFiyat };
  if (t.birim === 'balya' && y?.balyaKg) return { ...ortak, birim: 'balya', miktar: t.miktar, fiyat: t.birimFiyat };
  const kgBas = t.birim === 'kg' ? 1 : t.birim === 'torba' ? t.torbaKg : undefined;
  if (kgBas) return { ...ortak, birim: 'kg', miktar: Math.round(t.miktar * kgBas * 10) / 10, fiyat: Math.round((t.birimFiyat / kgBas) * 100) / 100 };
  return ortak;
}

