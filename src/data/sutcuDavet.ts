/**
 * Süt toplayıcı (sütçü) davet kodu – 80. veritabanı dosyası. Yönetici kod verir, yeniler, iptal eder; sütçü koda bakar ve kendi şifresiyle
 * hesabını açar. Dosya kurulu değilse yönetici listesi null döner ve kod seçeneği hiç görünmez. Kod hiçbir yere yazılmaz, günlüğe düşmez.
 */
import { supabase } from '../lib/supabase';
import { DEMO_KOOP, davetKoduCoz, SUTCU_DAVET_GUN } from '../domain/kooperatif';
import { demoCalisanEkle } from './koopDemo';
import { koopHata } from './koopHata';

export interface SutcuDavet { id: string; ad: string; telefon?: string; bitis: string; gecerli: boolean }
export interface VerilenKod { ad: string; telefon?: string; kod: string }
type Sonuc<T> = { hata: string } | T;

const AG = 'İnternet bağlantısı yok gibi görünüyor. Bağlantı gelince yeniden deneyin.';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const yok = (e: any) => e?.code === 'PGRST202' || e?.code === '42883' || /could not find the function/i.test(e?.message ?? '');
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const hataMetni = (e: any) => (yok(e) ? 'Sütçü kodu henüz kullanıma açılmadı. Yöneticinizin açtığı kullanıcı adı ve şifreyle girin.' : koopHata(e));

// ---- Deneme modu: bu tarayıcıda. Kod burada düz durur; gerçek sistemde yalnız özeti saklanır.
const D = 'agrovia_demo_koop_sutcu_davet';
type DemoDavet = SutcuDavet & { kod: string };
const demoOku = (): DemoDavet[] => { try { const j: unknown = JSON.parse(localStorage.getItem(D) ?? '[]'); return Array.isArray(j) ? (j as DemoDavet[]) : []; } catch { return []; } };
const demoYaz = (l: DemoDavet[]) => { try { localStorage.setItem(D, JSON.stringify(l)); } catch { /* yok say */ } };
const HARF = 'ACDEFGHJKMNPRTUVWXY34679';
const demoKod = () => { const r = crypto.getRandomValues(new Uint32Array(8)), k = Array.from(r, (x) => HARF[x % HARF.length]).join(''); return k.slice(0, 4) + '-' + k.slice(4); };

/** Bekleyen davetler; null: 80. dosya kurulu değil (kod seçeneği gösterilmez) */
export async function sutcuDavetleri(koopId: string, demo: boolean): Promise<SutcuDavet[] | null> {
  if (demo || !supabase) return demoOku().map(({ id, ad, telefon, bitis }) => ({ id, ad, telefon, bitis, gecerli: new Date(bitis) > new Date() }));
  const r = await supabase.rpc('koop_sutcu_davetleri', { p_koop: koopId });
  if (r.error) { if (yok(r.error)) return null; throw r.error; }
  if (!Array.isArray(r.data)) return null;
  return (r.data as { id: string; ad: string; telefon: string | null; bitis: string; gecerli: boolean }[]).map((x) => ({ id: x.id, ad: x.ad, telefon: x.telefon ?? undefined, bitis: x.bitis, gecerli: x.gecerli }));
}
/** id verilirse o davetin kodu yenilenir. Kod yalnız bu cevapta gelir. */
export async function sutcuDavetVer(koopId: string, d: { ad: string; telefon?: string; id?: string }, demo: boolean): Promise<Sonuc<VerilenKod>> {
  if (demo || !supabase) {
    const kod = demoKod(), bitis = new Date(Date.now() + SUTCU_DAVET_GUN * 86400000).toISOString();
    demoYaz([{ id: d.id ?? 'd' + Date.now(), ad: d.ad, telefon: d.telefon, bitis, gecerli: true, kod }, ...demoOku().filter((x) => x.id !== d.id)]);
    return { ad: d.ad, telefon: d.telefon, kod };
  }
  const r = await supabase.rpc('koop_sutcu_davet_ver', { p_koop: koopId, p_ad: d.ad, p_telefon: d.telefon || null, p_id: d.id ?? null });
  return r.error ? { hata: hataMetni(r.error) } : { ad: String(r.data.ad), telefon: d.telefon, kod: String(r.data.kod) };
}
export async function sutcuDavetIptal(koopId: string, id: string, demo: boolean): Promise<string | null> {
  if (demo || !supabase) { demoYaz(demoOku().filter((x) => x.id !== id)); return null; }
  const r = await supabase.rpc('koop_sutcu_davet_iptal', { p_koop: koopId, p_id: id });
  return r.error ? hataMetni(r.error) : null;
}

/** Sütçü (giriş yapmadan): kod kimin ve hangi kooperatifin? */
export async function sutcuDavetBak(kod: string): Promise<Sonuc<{ kooperatif: string; ad: string }>> {
  if (!supabase) {
    // Sunucusuz örnekte sözdizimi doğru her kod açılır; verilmiş bir kodsa üzerindeki ad gelir
    return { kooperatif: DEMO_KOOP.ad, ad: demoOku().find((x) => davetKoduCoz(x.kod)?.kod === kod)?.ad ?? 'Kemal Aydın' };
  }
  const r = await supabase.rpc('sutcu_davet_bak', { p_kod: kod });
  if (r.error) return { hata: hataMetni(r.error) };
  return r.data?.hata ? { hata: String(r.data.hata) } : { kooperatif: String(r.data.kooperatif), ad: String(r.data.ad) };
}
/** Hesabı açar. belirsiz: cevap gelmedi, hesap açılmış olabilir (kod tek kullanımlıktır; aynı kodla yeniden denemek yanıltır) */
export async function sutcuDavetKullan(kod: string, kullanici: string, sifre: string, ad: string): Promise<{ hata?: string; belirsiz?: boolean }> {
  if (!supabase) {
    const hata = demoCalisanEkle({ ad, kadi: kullanici, rol: 'personel' });
    if (!hata) demoYaz(demoOku().filter((x) => x.kod !== kod));
    return hata ? { hata } : {};
  }
  const r = await supabase.rpc('sutcu_davet_kullan', { p_kod: kod, p_kullanici: kullanici, p_sifre: sifre });
  if (r.error) return /fetch|network|failed|load/i.test(r.error.message ?? '') && !r.error.code ? { hata: AG, belirsiz: true } : { hata: hataMetni(r.error) };
  if (r.data?.hata) return { hata: String(r.data.hata) };
  return r.data?.tamam === true ? {} : { hata: 'Beklenmeyen bir cevap geldi. Biraz sonra yeniden deneyin.' };
}
