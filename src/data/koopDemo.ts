/**
 * Deneme modu için kooperatif ile çiftçinin ortak örnek durumu (Sürüm 3.79): kayıt geçmişi, düzeltmeler ve itirazlar.
 * Kooperatif paneli ile çiftlik uygulaması aynı sekmede bu bellekteki durumu paylaşır; sayfa yenilenince başa döner.
 */
import { addDays, isoD, today } from '../lib/format';
import { demoGecmis, demoKoopVeri, demoYemler, gunAnahtar, type ItirazSebep, type KoopGecmis, type KoopItiraz, type KoopSut, type KoopYem } from '../domain/kooperatif';

interface Durum { gecmis: KoopGecmis[]; itiraz: KoopItiraz[]; duzelt: Map<string, number | null>; ayri: Set<string> }
let d: Durum | null = null;
const OLAY = 'agrovia-koop-demo';

function durum(): Durum {
  if (d) return d;
  const T = today();
  const { gecmis } = demoGecmis(demoKoopVeri(T).sut, T);
  const t5 = isoD(addDays(T, -5));
  d = {
    gecmis,
    itiraz: [{ id: 'i-demo-1', uyeId: 'u6', tarih: t5, sebep: 'miktar', aciklama: 'O gün 250 kg verdim, eksik yazılmış.', durum: 'acik', olusturma: t5 + 'T19:20:00' }],
    duzelt: new Map(),
    ayri: new Set(),
  };
  return d;
}
const haber = () => { try { window.dispatchEvent(new Event(OLAY)); } catch { /* yok say */ } };
export const KOOP_DEMO_OLAY = OLAY;

/** Örnek süt listesine bu oturumdaki düzeltmeleri uygular (null: silindi) */
export function demoSutUygula(sut: KoopSut[]): KoopSut[] {
  const m = durum().duzelt;
  if (!m.size) return sut;
  const out = sut.filter((s) => !m.has(gunAnahtar(s.uyeId, s.tarih))).slice();
  for (const [k, kg] of m) { if (kg == null) continue; const [uyeId, tarih] = k.split('|'); out.push({ uyeId, tarih, kg }); }
  return out;
}
export const demoGecmisi = () => durum().gecmis;
export const demoItirazlari = () => durum().itiraz;

/** Kooperatifin örnek kaydetmesi: geçmişe yazar, düzeltmede o günün açık itirazını kapatır */
export function demoSutYaz(satirlar: { uyeId: string; tarih: string; eski?: number; yeni: number; gerekce?: string }[]) {
  const s = durum();
  const z = new Date().toISOString();
  for (const r of satirlar) {
    const islem = r.eski == null ? 'ekle' : r.yeni > 0 ? 'duzelt' : 'sil';
    if (r.eski == null && !(r.yeni > 0)) continue;
    s.gecmis.push({ uyeId: r.uyeId, tarih: r.tarih, islem, eskiKg: r.eski, yeniKg: r.yeni > 0 ? r.yeni : undefined, gerekce: r.gerekce, zaman: z, yapan: 'deneme@kooperatif' });
    s.duzelt.set(gunAnahtar(r.uyeId, r.tarih), r.yeni > 0 ? r.yeni : null);
    if (islem !== 'ekle') s.itiraz = s.itiraz.map((i) => (i.uyeId === r.uyeId && i.tarih === r.tarih && i.durum === 'acik' ? { ...i, durum: 'duzeltildi', cevap: r.gerekce ?? i.cevap, sonuc: z } : i));
  }
  haber();
}
export function demoItirazEkle(uyeId: string, tarih: string, sebep: ItirazSebep, aciklama?: string): string | null {
  const s = durum();
  if (s.itiraz.some((i) => i.uyeId === uyeId && i.tarih === tarih && i.durum === 'acik')) return 'Bu gün için açık bir itirazınız zaten var.';
  s.itiraz.push({ id: 'i-' + Date.now(), uyeId, tarih, sebep, aciklama: aciklama?.trim() || undefined, durum: 'acik', olusturma: new Date().toISOString() });
  haber();
  return null;
}
export function demoItirazCevapla(id: string, cevap?: string) {
  const s = durum();
  s.itiraz = s.itiraz.map((i) => (i.id === id && i.durum === 'acik' ? { ...i, durum: 'dogru', cevap: cevap?.trim() || undefined, sonuc: new Date().toISOString() } : i));
  haber();
}

/** Sürüm 3.88: çiftçinin "ayrı tutulan süt var" bildirimi (anahtar: uyeId|tarih) */
export const demoAyriSut = () => durum().ayri;
export function demoAyriSutYaz(uyeId: string, tarih: string, varMi: boolean) {
  const s = durum();
  if (varMi) s.ayri.add(gunAnahtar(uyeId, tarih)); else s.ayri.delete(gunAnahtar(uyeId, tarih));
  haber();
}

/**
 * Sürüm 3.90: örnek kooperatifin yem fiyat listesi. Bu cihazdaki tarayıcıda saklanır; aynı tarayıcıda açık başka
 * pencere (ör. bir pencerede kooperatif, diğerinde çiftçi) değişikliği anında görür.
 */
const YEM_ANAHTAR = 'agrovia_demo_koop_yem';
export function demoYemListesi(): KoopYem[] {
  try { const j = localStorage.getItem(YEM_ANAHTAR); if (j) return JSON.parse(j) as KoopYem[]; } catch { /* yok say */ }
  return demoYemler();
}
function yemYaz(l: KoopYem[]) { try { localStorage.setItem(YEM_ANAHTAR, JSON.stringify(l)); } catch { /* yok say */ } haber(); }
export function demoYemKaydet(y: Omit<KoopYem, 'id' | 'guncelleme' | 'onceki' | 'sira'> & { id?: string }): string | null {
  const l = demoYemListesi();
  if (y.urun && l.some((x) => x.urun === y.urun && x.id !== y.id)) return 'Bu yem türü listede zaten var.';
  const z = new Date().toISOString();
  if (y.id) yemYaz(l.map((x) => (x.id === y.id ? { ...x, ...y, onceki: y.fiyat !== x.fiyat ? x.fiyat : x.onceki, guncelleme: y.fiyat !== x.fiyat ? z : x.guncelleme, guncelleyen: y.fiyat !== x.fiyat ? 'deneme@kooperatif' : x.guncelleyen } : x)));
  else yemYaz([...l, { ...y, id: 'y' + Date.now(), guncelleme: z, guncelleyen: 'deneme@kooperatif', sira: l.length + 1 }]);
  return null;
}
export function demoYemSil(id: string) { yemYaz(demoYemListesi().filter((x) => x.id !== id)); }
/** Başka penceredeki değişiklik (storage olayı) bu pencerede de duyurulur */
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === YEM_ANAHTAR) haber(); });
