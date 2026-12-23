/**
 * Sürüm 4.09: internet yokken girilen süt kayıtları telefonda bekletilir ve internet gelince sırayla gönderilir.
 * Yalnız günlük süt (tank) ve hayvan bazlı sağım kayıtları bekletilir: ikisi de sunucudaki güncel kayıtla birleştirilerek
 * yazıldığından (domain/sutBirlestir) iki kez gönderilmesi zarar vermez. Liste kullanıcıya ve işletmeye özeldir (localStorage).
 *
 * Hiçbir kayıt sessizce silinmez (4.92). Sürüm 4.93: her kayıt TEK listede durur; sunucunun kabul etmediği kayıt aynı satırda
 * `neden` alanıyla işaretlenir. Her durum değişikliği tek bir yazma işlemidir: ya tamamı olur ya hiçbiri, aynı kayıt iki yerde kalamaz.
 *   agrovia_bekleyen_…  neden yok: gönderilmeyi bekliyor · neden var: kullanıcının kararını bekliyor, kendiliğinden gönderilmez
 *   agrovia_bozuk_…     okunamayan ham metinler; sağlam kayıtların gönderilmesini engellemez
 *   agrovia_sorunlu_…   4.92 deneme sürümünün ikinci listesi; görülürse tek listeye alınıp silinir
 */

import { bekleyenAyarla, sorunluAyarla } from '../lib/baglanti';
import { cakismaSatirlari } from '../domain/sutBirlestir';
import { AG_MESAJI, yazici, type InekSutGirdi, type SutGirdi } from './yaz';
import type { Veri } from './kaynak';

export type BekleyenIslem = { tur: 'sut'; g: SutGirdi } | { tur: 'inekSut'; g: InekSutGirdi };
export type Bekleyen = BekleyenIslem & { id: string; zaman: number; /** sunucunun kabul etmeme nedeni */ neden?: string };
export type Sorunlu = Bekleyen & { neden: string };

const anahtar = (kim: string, farm: string, liste: 'bekleyen' | 'sorunlu' | 'bozuk' = 'bekleyen') => `agrovia_${liste}_${kim}_${farm}`;
/** JSON'da tarih metne döner; okurken yeniden Date yapılır */
const coz = (b: Bekleyen): Bekleyen => ({ ...b, g: { ...b.g, tarih: new Date(b.g.tarih as unknown as string) } } as Bekleyen);

/* Okunan satırın bütün alanları denetlenir: yapısı bozuk bir satır sıradaki sağlam kayıtları durdurmasın (Sürüm 4.93) */
type Nesne = Record<string, unknown>;
const nesne = (x: unknown): x is Nesne => !!x && typeof x === 'object' && !Array.isArray(x);
const miktar = (x: unknown) => typeof x === 'number' && Number.isFinite(x) && x >= 0;
const bosMiktar = (x: unknown) => x == null || miktar(x);
const yok = (x: unknown, tur: string) => x == null || typeof x === tur;
const ayrim = (g: Nesne) => miktar(g.buzagi) && miktar(g.harici) && miktar(g.dokulen) && typeof g.ilacliOnay === 'boolean' && yok(g.not, 'string');
const gunDegeri = (g: Nesne) => bosMiktar(g.sabah) && bosMiktar(g.aksam) && miktar(g.toplam) && miktar(g.ilacli) && typeof g.tek === 'boolean' && ayrim(g);
const olcumGecerli = (o: unknown) => nesne(o) && typeof o.hayvanId === 'string' && !!o.hayvanId && bosMiktar(o.litre) && bosMiktar(o.onceki) && typeof o.ilacli === 'boolean' && yok(o.ilacliOnceki, 'boolean');
function gecerli(b: unknown): b is Bekleyen {
  if (!nesne(b) || typeof b.id !== 'string' || !b.id || !nesne(b.g) || !yok(b.neden, 'string')) return false;
  const g = b.g;
  if (typeof g.tarih !== 'string' || !Number.isFinite(Date.parse(g.tarih)) || !(g.onceki == null || (nesne(g.onceki) && gunDegeri(g.onceki)))) return false;
  if (!(g.onay == null || (Array.isArray(g.onay) && g.onay.every((x) => typeof x === 'string')))) return false;
  if (b.tur === 'sut') return gunDegeri(g) && bosMiktar(g.buzagiOneri);
  return b.tur === 'inekSut' && ['sabah', 'aksam', 'tek'].includes(g.sagim as string) && ayrim(g) && Array.isArray(g.olcumler) && g.olcumler.every(olcumGecerli);
}

/** Yazar ve geri okuyup denetler (dolu alan ya da engelli depolama sessizce kayıp yaratmasın) */
function yazDenetle(k: string, L: unknown[]): boolean {
  try {
    const metin = JSON.stringify(L);
    localStorage.setItem(k, metin);
    return localStorage.getItem(k) === metin;
  } catch { return false; }
}
function bozuklar(kim: string, farm: string): string[] | null {
  const k = anahtar(kim, farm, 'bozuk');
  let ham: string | null;
  try { ham = localStorage.getItem(k); } catch { return null; }
  if (ham === null) return [];
  try { const L = JSON.parse(ham); if (Array.isArray(L)) return L.map(String); } catch { /* ayrılan liste de bozulmuş: olduğu gibi tek parça saklanır */ }
  return [ham];
}

/** Ham metni sağlam kayıtlara ve okunamayan parçalara ayırır */
function ayikla(ham: string | null): { L: Bekleyen[]; kotu: string[] } {
  if (ham === null) return { L: [], kotu: [] };
  try {
    const j: unknown = JSON.parse(ham);
    if (Array.isArray(j)) return { L: j.filter(gecerli), kotu: j.filter((x) => !gecerli(x)).map((x) => JSON.stringify(x)) };
  } catch { /* bütünü okunamıyor */ }
  return { L: [], kotu: [ham] };
}

/**
 * Listeyi okur; okunamayan parçaları silmeden ayrı yere alır, sağlam olanlar çalışmaya devam eder.
 * yazilabilir=false: telefonun belleği okunamıyor ya da bozuk parça ayrılamıyor (bu durumda listenin üzerine yazılmaz).
 */
function oku(kim: string, farm: string): { L: Bekleyen[]; yazilabilir: boolean } {
  const k = anahtar(kim, farm), ek = anahtar(kim, farm, 'sorunlu');
  let ham: string | null, eskiHam: string | null;
  try { ham = localStorage.getItem(k); eskiHam = localStorage.getItem(ek); } catch { return { L: [], yazilabilir: false }; }
  const a = ayikla(ham), e = ayikla(eskiHam);
  // 4.92 deneme sürümünün ikinci listesi: kayıt iki yerdeyse hangisinin geçerli olduğu bilinmez, kullanıcıya sorulur
  const eski = e.L.map((x) => ({ ...x, neden: x.neden || 'Bu kaydın gönderilip gönderilmediği bilinmiyor.' }));
  const L = [...a.L.filter((x) => !eski.some((y) => y.id === x.id)), ...eski], kotu = [...a.kotu, ...e.kotu];
  const cozulen = L.map(coz);
  if (!kotu.length && eskiHam === null) return { L: cozulen, yazilabilir: true };
  const b = bozuklar(kim, farm);
  // Önce ayrı yere yazılır, sonra listeden çıkarılır: arada kapanırsa en fazla iki yerde durur, kaybolmaz
  let tamam = !!b && (!kotu.length || yazDenetle(anahtar(kim, farm, 'bozuk'), [...b, ...kotu.filter((x) => !b.includes(x))])) && yazDenetle(k, L);
  if (tamam && eskiHam !== null) try { localStorage.removeItem(ek); } catch { tamam = false; }
  return { L: cozulen, yazilabilir: tamam };
}
const sorunluMu = (b: Bekleyen): b is Sorunlu => !!b.neden;
export const bekleyenler = (kim: string, farm: string): Bekleyen[] => oku(kim, farm).L.filter((x) => !sorunluMu(x));
export const sorunlular = (kim: string, farm: string): Sorunlu[] => oku(kim, farm).L.filter(sorunluMu);
/** Okunamadığı için ayrılan kayıtların ham metinleri */
export const okunamayanlar = (kim: string, farm: string): string[] => bozuklar(kim, farm) ?? [];

/** Ekrandaki sayaçlar için: bu kullanıcı ve işletmenin bekleyen ve bakılması gereken kayıt sayıları */
export function bekleyenSayisiniGuncelle(kim: string, farm: string) {
  const { L } = oku(kim, farm), s = L.filter(sorunluMu).length;
  bekleyenAyarla(L.length - s);
  sorunluAyarla(s + okunamayanlar(kim, farm).length);
}
/** Listeyi tek yazma işlemiyle değiştirir; yazılamazsa eski hâli aynen kalır */
function kaydet(kim: string, farm: string, f: (L: Bekleyen[]) => Bekleyen[]): boolean {
  if (!kim || !farm) return false;
  const o = oku(kim, farm);
  const tamam = o.yazilabilir && yazDenetle(anahtar(kim, farm), f(o.L));
  bekleyenSayisiniGuncelle(kim, farm);
  return tamam;
}
const degistir = (kim: string, farm: string, id: string, f: (b: Bekleyen) => Bekleyen) => kaydet(kim, farm, (L) => L.map((x) => (x.id === id ? f(x) : x)));
const cikar = (kim: string, farm: string, id: string) => kaydet(kim, farm, (L) => L.filter((x) => x.id !== id));
const yeniId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const bekleyenEkle = (kim: string, farm: string, op: BekleyenIslem): boolean =>
  kaydet(kim, farm, (L) => [...L, { ...op, id: yeniId(), zaman: Date.now() }]);

/**
 * Sorunlu kaydı yeniden sıraya koyar. onayla: kullanıcı ekrandaki çakışma satırlarını gördü ve "Benimkini yaz" dedi; yalnız o satırlar
 * onaylanır. Kayıtlı değer bu arada yeniden değiştiyse kayıt geri döner ve yeni değerle tekrar sorulur (Sürüm 4.93).
 */
export function sorunluGonder(kim: string, farm: string, id: string, onayla: boolean): boolean {
  if (!sorunlular(kim, farm).some((x) => x.id === id)) return false;
  return degistir(kim, farm, id, ({ neden, ...op }) => (onayla ? { ...op, g: { ...op.g, onay: [...(op.g.onay ?? []), ...cakismaSatirlari(neden)] } } as Bekleyen : op as Bekleyen));
}
export const sorunluSil = (kim: string, farm: string, id: string): boolean => cikar(kim, farm, id);
export function okunamayanSil(kim: string, farm: string, metin: string): boolean {
  const L = bozuklar(kim, farm);
  const tamam = !!L && yazDenetle(anahtar(kim, farm, 'bozuk'), L.filter((x) => x !== metin));
  bekleyenSayisiniGuncelle(kim, farm);
  return tamam;
}

/** Bir işlemi yalnız bellekteki veriye uygular (sunucuya gitmez). Geçersizse hata mesajı döner. */
export async function yereldeUygula(v: Veri, op: BekleyenIslem): Promise<{ veri: Veri; hata: string | null }> {
  let cur = v;
  const y = yazici(v, (x) => { cur = typeof x === 'function' ? x(cur) : x; }, async () => undefined, null);
  const hata = op.tur === 'sut' ? await y.sutKaydet(op.g) : await y.inekSutKaydet(op.g);
  return { veri: hata ? v : cur, hata };
}
/** Sunucudan gelen veriye henüz gönderilmemiş kayıtlar eklenir (ekranda kaybolmasınlar). Uygulanamayan kayıt ötekileri durdurmaz. */
export async function bekleyenleriUygula(v: Veri, L: Bekleyen[]): Promise<Veri> {
  let cur = v;
  for (const op of L) try { cur = (await yereldeUygula(cur, op)).veri; } catch { /* gönderilirken nedeniyle birlikte ayrılır */ }
  return cur;
}

let gonderimde = false;
/**
 * Bekleyenleri sırayla gönderir. Her işlem sunucudaki güncel veriyle yeniden hesaplanır (aynı günün başka sağımı başka
 * telefondan girilmiş olabilir). İnternet yine giderse kalanlar bekler. Sunucunun reddettiği kayıt
 * silinmez: nedeniyle işaretlenir, sıradakiler gönderilmeye devam eder (Sürüm 4.92).
 */
export async function bekleyenleriGonder(kim: string, farm: string, getir: () => Promise<Veri>): Promise<{ gonderilen: number; hatalar: string[]; kaldi: number } | null> {
  if (gonderimde || !bekleyenler(kim, farm).length) return null;
  gonderimde = true;
  let gonderilen = 0;
  const hatalar: string[] = [];
  try {
    let v = await getir();
    for (const { id } of bekleyenler(kim, farm)) {
      // Sıra bu arada değişmiş olabilir (başka sekme gönderdi ya da kullanıcı sildi): kayıt gönderilmeden hemen önce yeniden okunur
      const op = bekleyenler(kim, farm).find((x) => x.id === id);
      if (!op) continue;
      if (v.isletme.id !== farm) {
        hatalar.push('İşletme değişti. Bekleyen kayıtlar eski işletmede saklandı.');
        break;
      }
      if (v.benId !== kim) {
        hatalar.push('Oturum değişti. Bekleyen kayıtlar önceki kullanıcı için saklandı.');
        break;
      }
      const y = yazici(v, () => undefined, async () => { v = await getir(); });
      let r: string | null;
      try { r = op.tur === 'sut' ? await y.sutKaydet(op.g) : await y.inekSutKaydet(op.g); } catch { r = 'Bu kayıt işlenemedi. Günü açıp yeniden girin.'; }
      if (r === AG_MESAJI) break;
      if (r) {
        const neden = r;
        hatalar.push(neden); // işaretlenemezse sırada kalır, bir sonraki bağlantıda yeniden denenir
        degistir(kim, farm, id, (x) => ({ ...x, neden }));
        continue;
      }
      if (!cikar(kim, farm, id)) {
        hatalar.push('Telefondaki sıra güncellenemedi. Yeniden girmeden önce sunucudaki kaydı kontrol edin.');
        break;
      }
      gonderilen++;
    }
  } catch { /* internet yine gitti: kalanlar bekler */ }
  finally { gonderimde = false; }
  return { gonderilen, hatalar, kaldi: bekleyenler(kim, farm).length };
}
