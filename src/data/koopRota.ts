/**
 * Sürüm 3.99: süt toplama rotaları – veri katmanı.
 * Gerçek sitede Supabase (42. veritabanı dosyası), deneme modunda bu tarayıcı (örnek rotalar).
 * 42. dosya çalıştırılmamışsa okuma null döner; ekranlar "dosya bekleniyor" notu gösterir, Süt alımı eskisi gibi çalışır.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import { addDays, isoD, today } from '../lib/format';
import type { Rota, RotaGirdi, RotaSefer, RotaVeri } from '../domain/rota';
import { demoAtamalar, demoUyeToplayici, KOOP_DEMO_OLAY } from './koopDemo';
import { demoMesai, demoNoktalar, KONUM_OLAY } from './koopKonum';
import { KONUM_RENK } from '../domain/konum';
import type { KoopCalisan } from '../domain/kooperatif';
import { useCanli } from './canli';
import { hepsiniAl } from './sayfala';
import { agHatasiMi } from '../lib/baglanti';
import { koopKopyaEkle, koopKopyaRotasi } from './koopKopya';

export const ROTA_EK = 'Rotalar için Supabase SQL Editor\'de 20270110000001_kooperatif_rota.sql (42. dosya) çalıştırılmalı.';
const OLAY = 'agrovia-koop-rota';
const DEMO = 'agrovia_demo_koop_rota';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ekYok = (e: any) => ['PGRST202', '42883', 'PGRST205', '42P01'].includes(e?.code) || /could not find the function|does not exist|schema cache/i.test(e?.message ?? '');
const haber = () => { try { window.dispatchEvent(new Event(OLAY)); } catch { /* yok say */ } };
const hataMetni = (e: unknown) => agHatasiMi(e) ? 'İnternet bağlantısı yok. Bağlantı gelince yeniden deneyin.' : (e as { message?: string })?.message || 'Kaydedilemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.';

// ---------------- Deneme modu ----------------
type DemoDurum = { rotalar: Rota[]; seferler: { rotaId: string; calisanId?: string; tarih: string; basla: string; bitis?: string }[] };
function demoIlk(): DemoDurum {
  const b = isoD(today());
  return {
    rotalar: [
      { id: 'r1', ad: 'Yeşilova merkez', calisanId: 'c1', vakit: 'sabah', siklik: 'her_gun', gunler: [1, 2, 3, 4, 5, 6, 7], baslangic: b, aktif: true, duraklar: ['u1', 'u2', 'u4', 'u8'] },
      { id: 'r2', ad: 'Yeşilova yayla', calisanId: 'c1', vakit: 'gun', siklik: 'iki_gunde', gunler: [1, 2, 3, 4, 5, 6, 7], baslangic: b, aktif: true, duraklar: ['u11', 'u14'] },
      { id: 'r3', ad: 'Karapınar', calisanId: 'c2', vakit: 'sabah', siklik: 'her_gun', gunler: [1, 2, 3, 4, 5, 6, 7], baslangic: b, aktif: true, duraklar: ['u3', 'u6', 'u9', 'u12'] },
    ],
    seferler: [{ rotaId: 'r1', calisanId: 'c1', tarih: b, basla: new Date(Date.now() - 2 * 3600e3).toISOString() }],
  };
}
function demoOku(): DemoDurum {
  try { const j = localStorage.getItem(DEMO); if (j) return JSON.parse(j) as DemoDurum; } catch { /* yok say */ }
  return demoIlk();
}
function demoYaz(d: DemoDurum) { try { localStorage.setItem(DEMO, JSON.stringify(d)); } catch { /* yok say */ } haber(); }
/** Çalışanlar sayfasından başka toplayıcıya atanan üye rotadan düşer (veritabanındaki tetikleyicinin aynısı) */
function demoVeri(): RotaVeri {
  const d = demoOku(), a = demoAtamalar();
  return {
    rotalar: d.rotalar.map((r) => ({ ...r, duraklar: r.duraklar.filter((u) => !a[u] || !r.calisanId || a[u] === r.calisanId) })),
    seferler: d.seferler.map((s) => ({ ...s, basla: new Date(s.basla), bitis: s.bitis ? new Date(s.bitis) : undefined })),
  };
}
/** Örnek rota haritası için: toplama noktası olmayan örnek üyelere güzergâh üzerinde yer */
const DEMO_EK_NOKTA: Record<string, [number, number]> = { u11: [37.5431, 34.1349], u14: [37.5352, 34.1262], u12: [37.5168, 33.9771] };

// ---------------- Okuma ----------------
/** null → 42. dosya yok. p_bas: bu tarihten bugüne seferler */
export async function rotalarGetir(koopId: string, demo: boolean, bas = addDays(today(), -30)): Promise<RotaVeri | null> {
  if (demo || !supabase) return demoVeri();
  const { data, error } = await supabase.rpc('koop_rotalar', { p_koop: koopId, p_bas: isoD(bas) });
  if (error) { if (ekYok(error)) return null; throw error; }
  if (!data || typeof data !== 'object' || !('rotalar' in data)) return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const j = data as any;
  return {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rotalar: ((j.rotalar ?? []) as any[]).map((r): Rota => ({ id: String(r.id), ad: String(r.ad ?? ''), calisanId: r.calisan_id ? String(r.calisan_id) : undefined,
      vakit: r.vakit === 'sabah' || r.vakit === 'aksam' ? r.vakit : 'gun', siklik: ['iki_gunde', 'gunler', 'serbest'].includes(r.siklik) ? r.siklik : 'her_gun',
      gunler: Array.isArray(r.gunler) ? r.gunler.map(Number) : [1, 2, 3, 4, 5, 6, 7], baslangic: String(r.baslangic ?? isoD(today())).slice(0, 10),
      aktif: r.aktif !== false, duraklar: Array.isArray(r.duraklar) ? r.duraklar.map(String) : [] })),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    seferler: ((j.seferler ?? []) as any[]).map((s): RotaSefer => ({ rotaId: String(s.rota_id), calisanId: s.calisan_id ? String(s.calisan_id) : undefined,
      tarih: String(s.tarih).slice(0, 10), basla: new Date(s.basla), bitis: s.bitis ? new Date(s.bitis) : undefined })),
  };
}

export type UyeYeri = { lat: number; lng: number; onay: boolean };
/** Üyelerin toplama noktaları (41. dosya); yoksa boş */
export async function uyeYerleriGetir(koopId: string, demo: boolean): Promise<Map<string, UyeYeri>> {
  if (demo || !supabase) {
    const m = new Map<string, UyeYeri>(demoNoktalar(demoMesai()).map((u) => [u.id, { lat: u.lat, lng: u.lng, onay: u.onay }]));
    for (const [id, [lat, lng]] of Object.entries(DEMO_EK_NOKTA)) if (!m.has(id)) m.set(id, { lat, lng, onay: true });
    return m;
  }
  const { data, error } = await hepsiniAl((a, b) => supabase!.from('kooperatif_uyeleri').select('id,nokta_lat,nokta_lng,nokta_onay').eq('kooperatif_id', koopId).not('nokta_lat', 'is', null).order('id').range(a, b), 5000);
  if (error || !Array.isArray(data)) return new Map();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return new Map((data as any[]).filter((u) => u.nokta_lat != null && u.nokta_lng != null && Number.isFinite(Number(u.nokta_lat)) && Number.isFinite(Number(u.nokta_lng)))
    .map((u) => [String(u.id), { lat: Number(u.nokta_lat), lng: Number(u.nokta_lng), onay: u.nokta_onay === true }]));
}

// ---------------- Yazma (hatada metin döner, başarıda null) ----------------
export async function rotaKaydet(koopId: string, r: RotaGirdi, demo: boolean): Promise<{ id?: string; hata?: string }> {
  if (demo || !supabase) {
    const d = demoOku();
    const eski = r.id ? d.rotalar.find((x) => x.id === r.id) : undefined;
    if (r.id && !eski) return { hata: 'Rota bulunamadı.' };
    const id = r.id ?? 'r' + Date.now();
    const yeni: Rota = { ...(eski ?? { duraklar: [] }), ...r, ad: r.ad.trim().slice(0, 60), id };
    if (eski && eski.calisanId !== r.calisanId) for (const u of eski.duraklar) demoUyeToplayici(u, r.calisanId ?? null);
    demoYaz({ ...d, rotalar: eski ? d.rotalar.map((x) => (x.id === id ? yeni : x)) : [...d.rotalar, yeni] });
    return { id };
  }
  const { data, error } = await supabase.rpc('koop_rota_kaydet', { p_koop: koopId, p_id: r.id ?? null, p_ad: r.ad.trim(), p_calisan: r.calisanId ?? null,
    p_vakit: r.vakit, p_siklik: r.siklik, p_gunler: r.gunler, p_baslangic: r.baslangic, p_aktif: r.aktif });
  if (error) return { hata: ekYok(error) ? ROTA_EK : hataMetni(error) };
  haber();
  return { id: String(data) };
}

export async function rotaSil(koopId: string, id: string, demo: boolean): Promise<string | null> {
  if (demo || !supabase) { const d = demoOku(); demoYaz({ rotalar: d.rotalar.filter((r) => r.id !== id), seferler: d.seferler.filter((s) => s.rotaId !== id) }); return null; }
  const { error } = await supabase.rpc('koop_rota_sil', { p_koop: koopId, p_id: id });
  if (error) return ekYok(error) ? ROTA_EK : hataMetni(error);
  haber();
  return null;
}

/** Rotanın durak listesi (sırasıyla). Başka rotadaki üye buraya taşınır; üyelerin toplayıcısı rotanınki olur. */
export async function rotaDuraklar(koopId: string, rotaId: string, uyeler: string[], demo: boolean): Promise<string | null> {
  if (demo || !supabase) {
    const d = demoOku(), r = d.rotalar.find((x) => x.id === rotaId);
    if (!r) return 'Rota bulunamadı.';
    const L = [...new Set(uyeler)], S = new Set(L);
    for (const u of L) demoUyeToplayici(u, r.calisanId ?? null);
    demoYaz({ ...d, rotalar: d.rotalar.map((x) => (x.id === rotaId ? { ...x, duraklar: L } : { ...x, duraklar: x.duraklar.filter((u) => !S.has(u)) })) });
    return null;
  }
  const { error } = await supabase.rpc('koop_rota_duraklar', { p_koop: koopId, p_rota: rotaId, p_uyeler: uyeler });
  if (error) return ekYok(error) ? ROTA_EK : hataMetni(error);
  haber();
  return null;
}

/** Toplayıcı: bugün "Toplamaya başla" (true) / "Bitir" (false) */
export async function seferYaz(koopId: string, rotaId: string, basla: boolean, demo: boolean, calisanId?: string): Promise<string | null> {
  if (demo || !supabase) {
    const d = demoOku(), t = isoD(today()), simdi = new Date().toISOString();
    const var_ = d.seferler.find((s) => s.rotaId === rotaId && s.tarih === t);
    const seferler = var_
      ? d.seferler.map((s) => (s === var_ ? { ...s, bitis: basla ? undefined : s.bitis ?? simdi } : s))
      : [...d.seferler, { rotaId, calisanId, tarih: t, basla: simdi, bitis: basla ? undefined : simdi }];
    demoYaz({ ...d, seferler });
    return null;
  }
  const { error } = await supabase.rpc('koop_sefer', { p_koop: koopId, p_rota: rotaId, p_basla: basla });
  if (error) return ekYok(error) ? ROTA_EK : hataMetni(error);
  haber();
  return null;
}

// ---------------- Kanca: rotalar + üye yerleri, canlı yenilenir ----------------
/** veri: undefined yükleniyor, null 42. dosya yok */
export function useRotalar(koopId: string | undefined, demo: boolean, acik = true) {
  const [veri, setVeri] = useState<RotaVeri | null | undefined>(undefined);
  const [yerler, setYerler] = useState<Map<string, UyeYeri>>(new Map());
  const [hata, setHata] = useState('');
  const yukle = useCallback(() => {
    if (!koopId || !acik) return;
    void rotalarGetir(koopId, demo).then((v) => { setVeri(v); setHata(''); if (!demo && v) void koopKopyaEkle({ rota: v }); }).catch(async (e: unknown) => {
      // Sürüm 5.21: internet yokken toplayıcının rotası telefondaki kopyadan gelir
      const k = !demo && agHatasiMi(e) ? await koopKopyaRotasi(koopId) : null;
      if (k) setVeri((v) => v ?? k); else setHata('Rotalar alınamadı. İnternet bağlantınızı kontrol edin.');
    });
    void uyeYerleriGetir(koopId, demo).then(setYerler);
  }, [koopId, demo, acik]);
  useEffect(() => { yukle(); }, [yukle]);
  useEffect(() => {
    const ev = [OLAY, KONUM_OLAY, KOOP_DEMO_OLAY];
    ev.forEach((e) => window.addEventListener(e, yukle));
    return () => ev.forEach((e) => window.removeEventListener(e, yukle));
  }, [yukle]);
  const f = koopId ? `kooperatif_id=eq.${koopId}` : undefined;
  useCanli('koop-rota', [{ tablo: 'kooperatif_rota', filtre: f }, { tablo: 'kooperatif_rota_durak', filtre: f }, { tablo: 'kooperatif_sefer', filtre: f }], yukle, !demo && !!koopId && acik && !!veri, 1000);
  return { veri, yerler, hata, yenile: yukle };
}

/** Toplayıcı rengi (konum haritasıyla aynı sıra) */
export function useToplayiciRengi(calisanlar: KoopCalisan[] | null) {
  return useMemo(() => {
    const ids = (calisanlar ?? []).filter((c) => c.rol === 'personel').map((c) => c.id);
    return (id?: string) => (id ? KONUM_RENK[Math.max(0, ids.indexOf(id)) % KONUM_RENK.length] : '#64748b');
  }, [calisanlar]);
}
