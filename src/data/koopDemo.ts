/**
 * Deneme modu için kooperatif ile çiftçinin ortak örnek durumu (Sürüm 3.79): kayıt geçmişi, düzeltmeler ve itirazlar.
 * Kooperatif paneli ile çiftlik uygulaması aynı sekmede bu bellekteki durumu paylaşır; sayfa yenilenince başa döner.
 */
import { addDays, isoD, today } from '../lib/format';
import { DEMO_CALISANLAR, demoGecmis, demoIlkAtama, demoKoopVeri, demoYemGecmisTohum, demoYemler, gunAnahtar, type ItirazSebep, type KoopCalisan, type KoopGecmis, type KoopItiraz, type KoopRol, type KoopSut, type KoopUye, type KoopYem, type YemFiyatNokta } from '../domain/kooperatif';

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
    // Sürüm 4.48 (dış test raporu 6, H17): itiraz yalnız Agrovia'ya bağlı üyeden gelir; örnekte de bağlı üye (Mustafa Çelik) itiraz eder,
    // düzeltmede gerekçe sorulur (önceden bağlı olmayan Hüseyin Arslan'daydı)
    itiraz: [{ id: 'i-demo-1', uyeId: 'u4', tarih: t5, sebep: 'miktar', aciklama: 'O gün 110 L verdim, eksik yazılmış.', durum: 'acik', olusturma: t5 + 'T19:20:00' }],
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
export function demoSutYaz(satirlar: { uyeId: string; tarih: string; eski?: number; yeni: number; gerekce?: string; ek?: boolean }[]) {
  const s = durum();
  const z = new Date().toISOString();
  for (const r of satirlar) {
    // ek: sabahın üstüne akşam (veya tersi) eklendi – düzeltme sayılmaz (Sürüm 4.02)
    const islem = r.eski == null || (r.ek && r.yeni > 0) ? 'ekle' : r.yeni > 0 ? 'duzelt' : 'sil';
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
  const g = demoYemGecmisi();
  if (y.id) {
    const eski = l.find((x) => x.id === y.id);
    if (eski && eski.fiyat !== y.fiyat) gecmisYaz({ ...g, [y.id]: [...(g[y.id] ?? []), { t: z, p: y.fiyat }] });
    yemYaz(l.map((x) => (x.id === y.id ? { ...x, ...y, onceki: y.fiyat !== x.fiyat ? x.fiyat : x.onceki, guncelleme: y.fiyat !== x.fiyat ? z : x.guncelleme, guncelleyen: y.fiyat !== x.fiyat ? 'deneme@kooperatif' : x.guncelleyen } : x)));
  } else {
    const id = 'y' + Date.now();
    gecmisYaz({ ...g, [id]: [{ t: z, p: y.fiyat }] });
    yemYaz([...l, { ...y, id, guncelleme: z, guncelleyen: 'deneme@kooperatif', sira: l.length + 1 }]);
  }
  return null;
}
export function demoYemSil(id: string) { const g = { ...demoYemGecmisi() }; delete g[id]; gecmisYaz(g); yemYaz(demoYemListesi().filter((x) => x.id !== id)); }
/** Sürüm 4.07: örnek kooperatifin yem fiyat geçmişi (bu tarayıcıda; ilk açılışta örnek geçmiş) */
const GECMIS_ANAHTAR = 'agrovia_demo_koop_yem_gecmis';
export function demoYemGecmisi(): Record<string, YemFiyatNokta[]> {
  try { const j = localStorage.getItem(GECMIS_ANAHTAR); if (j) return JSON.parse(j) as Record<string, YemFiyatNokta[]>; } catch { /* yok say */ }
  return demoYemGecmisTohum(demoYemListesi());
}
function gecmisYaz(g: Record<string, YemFiyatNokta[]>) { try { localStorage.setItem(GECMIS_ANAHTAR, JSON.stringify(g)); } catch { /* yok say */ } }
/** Başka penceredeki değişiklik (storage olayı) bu pencerede de duyurulur */
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === YEM_ANAHTAR || e.key?.startsWith('agrovia_koop_fiyat_')) haber(); }); // süt ay fiyatı: Sürüm 3.95

/**
 * Sürüm 3.91: örnek kooperatifin çalışanları ve üye ataması (uyeId → çalışan id). Bu tarayıcıda saklanır.
 * Deneme modunda çalışan giriş yapamaz; yönetici "Ekranını önizle" ile toplayıcının gördüğünü görür.
 */
const CALISAN_ANAHTAR = 'agrovia_demo_koop_calisan';
const ATAMA_ANAHTAR = 'agrovia_demo_koop_atama';
type DemoCalisan = Omit<KoopCalisan, 'uyeSayisi' | 'bugunUye' | 'bugunKg'>;
const oku = <T,>(k: string, v: () => T): T => { try { const j = localStorage.getItem(k); if (j) return JSON.parse(j) as T; } catch { /* yok say */ } return v(); };
const yaz = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* yok say */ } haber(); };
const calisanlar = () => oku<DemoCalisan[]>(CALISAN_ANAHTAR, () => DEMO_CALISANLAR.map((c) => ({ ...c })));
/** Örnek çalışanın adı (yoksa boş) */
export const demoCalisanAdi = (id: string | undefined) => (id ? calisanlar().find((c) => c.id === id)?.ad : undefined);
export const demoAtamalar = (): Record<string, string> => oku(ATAMA_ANAHTAR, () => demoIlkAtama(demoKoopVeri().uyeler));
/** Örnek çalışan listesi; atanan üye ve bugün girilen süt sayıları verilen üyelerden ve sütten hesaplanır */
export function demoCalisanListesi(uyeler: KoopUye[], sut: KoopSut[]): KoopCalisan[] {
  const a = demoAtamalar(), bugun = isoD(today());
  return calisanlar().map((c) => {
    const benim = new Set(uyeler.filter((u) => u.aktif && a[u.id] === c.id).map((u) => u.id));
    const b = sut.filter((s) => s.tarih === bugun && benim.has(s.uyeId));
    return { ...c, uyeSayisi: benim.size, bugunUye: b.length, bugunKg: b.reduce((t, s) => t + s.kg, 0) };
  });
}
export function demoCalisanEkle(c: { ad: string; kadi: string; telefon?: string; rol: KoopRol }): string | null {
  const l = calisanlar();
  if (l.some((x) => x.kullaniciAdi === c.kadi)) return 'Bu kullanıcı adı alınmış. Başka bir ad deneyin.';
  yaz(CALISAN_ANAHTAR, [...l, { id: 'c' + Date.now(), ad: c.ad, telefon: c.telefon || undefined, rol: c.rol, aktif: true, ana: false, kullaniciAdi: c.kadi, ben: false }]);
  return null;
}
export function demoCalisanGuncelle(id: string, d: { ad?: string; telefon?: string; rol: KoopRol; aktif: boolean }): string | null {
  const l = calisanlar(), c = l.find((x) => x.id === id);
  if (!c) return 'Çalışan bulunamadı.';
  if ((d.rol !== c.rol || d.aktif !== c.aktif) && c.ana) return 'Ana yöneticinin rolü ve durumu değiştirilemez (platform yönetimi değiştirir).';
  if ((d.rol !== c.rol || d.aktif !== c.aktif) && c.ben) return 'Kendi rolünüzü veya durumunuzu değiştiremezsiniz.';
  yaz(CALISAN_ANAHTAR, l.map((x) => (x.id === id ? { ...x, ad: d.ad || x.ad, telefon: d.telefon || undefined, rol: d.rol, aktif: d.aktif } : x)));
  return null;
}
export function demoCalisanSil(id: string): string | null {
  const c = calisanlar().find((x) => x.id === id);
  if (!c) return 'Çalışan bulunamadı.';
  if (c.ana) return 'Ana yönetici kaldırılamaz (platform yönetimi değiştirir).';
  if (c.ben) return 'Kendinizi kaldıramazsınız.';
  yaz(ATAMA_ANAHTAR, Object.fromEntries(Object.entries(demoAtamalar()).filter(([, v]) => v !== id)));
  yaz(CALISAN_ANAHTAR, calisanlar().filter((x) => x.id !== id));
  return null;
}
/** Toplayıcının üye listesini ayarlar (veritabanındaki koop_uye_ata ile aynı kural) */
export function demoUyeAta(toplayici: string | null, uyeler: string[]): number {
  const a = { ...demoAtamalar() }; let n = 0;
  if (toplayici == null) { for (const u of uyeler) if (a[u]) { delete a[u]; n++; } }
  else {
    const L = new Set(uyeler);
    for (const [u, c] of Object.entries(a)) if (c === toplayici && !L.has(u)) { delete a[u]; n++; }
    for (const u of uyeler) if (a[u] !== toplayici) { a[u] = toplayici; n++; }
  }
  yaz(ATAMA_ANAHTAR, a);
  return n;
}
export function demoUyeToplayici(uyeId: string, toplayici: string | null) {
  const a = { ...demoAtamalar() };
  if (toplayici) a[uyeId] = toplayici; else delete a[uyeId];
  yaz(ATAMA_ANAHTAR, a);
}
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === CALISAN_ANAHTAR || e.key === ATAMA_ANAHTAR) haber(); });
