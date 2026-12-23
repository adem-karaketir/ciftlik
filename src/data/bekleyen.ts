/**
 * Sürüm 4.09: internet yokken girilen süt kayıtları telefonda bekletilir ve internet gelince sırayla gönderilir.
 * Yalnız günlük süt (tank) ve hayvan bazlı sağım kayıtları bekletilir: ikisi de sunucudaki güncel kayıtla birleştirilerek
 * yazıldığından (domain/sutBirlestir) iki kez gönderilmesi zarar vermez. Liste kullanıcıya ve işletmeye özeldir (localStorage).
 *
 * Sürüm 4.92 – hiçbir kayıt sessizce silinmez; üç ayrı liste vardır:
 *   agrovia_bekleyen_…  gönderilmeyi bekleyenler (biçimi eski sürümlerle aynı)
 *   agrovia_sorunlu_…   sunucunun kabul etmedikleri, nedeniyle birlikte; kullanıcı yeniden gönderir ya da siler
 *   agrovia_bozuk_…     okunamayan ham metinler; sağlam kayıtların gönderilmesini engellemez
 */

import { bekleyenAyarla, sorunluAyarla } from '../lib/baglanti';
import { AG_MESAJI, yazici, type InekSutGirdi, type SutGirdi } from './yaz';
import type { Veri } from './kaynak';

export type BekleyenIslem = { tur: 'sut'; g: SutGirdi } | { tur: 'inekSut'; g: InekSutGirdi };
export type Bekleyen = BekleyenIslem & { id: string; zaman: number };
export type Sorunlu = Bekleyen & { neden: string };

type Liste = 'bekleyen' | 'sorunlu' | 'bozuk';
const anahtar = (kim: string, farm: string, liste: Liste = 'bekleyen') => `agrovia_${liste}_${kim}_${farm}`;
/** JSON'da tarih metne döner; okurken yeniden Date yapılır */
const coz = <T extends Bekleyen>(b: T): T => ({ ...b, g: { ...b.g, tarih: new Date(b.g.tarih as unknown as string) } });
const gecerli = (b: Bekleyen | null | undefined) => !!b?.id && (b.tur === 'sut' || (b.tur === 'inekSut' && Array.isArray(b.g?.olcumler))) && !!b.g?.tarih && Number.isFinite(Date.parse(String(b.g.tarih)));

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

/**
 * Listeyi okur; okunamayan parçaları silmeden ayrı yere alır, sağlam olanlar çalışmaya devam eder.
 * null: telefonun belleği okunamıyor ya da bozuk parça ayrılamıyor (bu durumda listenin üzerine yazılmaz).
 */
function oku<T extends Bekleyen>(kim: string, farm: string, liste: 'bekleyen' | 'sorunlu'): { L: T[]; yazilabilir: boolean } {
  const k = anahtar(kim, farm, liste);
  let ham: string | null;
  try { ham = localStorage.getItem(k); } catch { return { L: [], yazilabilir: false }; }
  if (ham === null) return { L: [], yazilabilir: true };
  let L: T[] = [], kotu: string[] = [];
  try {
    const j: unknown = JSON.parse(ham);
    if (Array.isArray(j)) { L = j.filter(gecerli); kotu = j.filter((x) => !gecerli(x)).map((x) => JSON.stringify(x)); } else kotu = [ham];
  } catch { kotu = [ham]; }
  const cozulen = L.map(coz);
  if (!kotu.length) return { L: cozulen, yazilabilir: true };
  const eski = bozuklar(kim, farm);
  // Önce ayrı yere yazılır, sonra listeden çıkarılır: arada kapanırsa en fazla iki yerde durur, kaybolmaz
  const tamam = !!eski && yazDenetle(anahtar(kim, farm, 'bozuk'), [...eski, ...kotu.filter((x) => !eski.includes(x))]) && yazDenetle(k, L);
  return { L: cozulen, yazilabilir: tamam };
}
export const bekleyenler = (kim: string, farm: string): Bekleyen[] => oku<Bekleyen>(kim, farm, 'bekleyen').L;
export const sorunlular = (kim: string, farm: string): Sorunlu[] => oku<Sorunlu>(kim, farm, 'sorunlu').L;
/** Okunamadığı için ayrılan kayıtların ham metinleri */
export const okunamayanlar = (kim: string, farm: string): string[] => bozuklar(kim, farm) ?? [];

/** Ekrandaki sayaçlar için: bu kullanıcı ve işletmenin bekleyen ve bakılması gereken kayıt sayıları */
export function bekleyenSayisiniGuncelle(kim: string, farm: string) {
  bekleyenAyarla(bekleyenler(kim, farm).length);
  sorunluAyarla(sorunlular(kim, farm).length + okunamayanlar(kim, farm).length);
}
function kaydet(kim: string, farm: string, liste: 'bekleyen' | 'sorunlu', f: (L: Bekleyen[]) => Bekleyen[]): boolean {
  if (!kim || !farm) return false;
  const o = oku(kim, farm, liste);
  const tamam = o.yazilabilir && yazDenetle(anahtar(kim, farm, liste), f(o.L));
  bekleyenSayisiniGuncelle(kim, farm);
  return tamam;
}
const yeniId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const bekleyenEkle = (kim: string, farm: string, op: BekleyenIslem): boolean =>
  kaydet(kim, farm, 'bekleyen', (L) => [...L, { ...op, id: yeniId(), zaman: Date.now() }]);

/** Sorunlu kaydı yeniden sıraya koyar. zorla: başka telefonla çakışan alanlarda kullanıcının değeri yazılır */
export function sorunluGonder(kim: string, farm: string, id: string, zorla: boolean): boolean {
  const s = sorunlular(kim, farm).find((x) => x.id === id);
  if (!s) return false;
  const { neden: _neden, ...op } = s;
  void _neden;
  const yeni = { ...op, g: { ...op.g, zorla: zorla || op.g.zorla } } as Bekleyen;
  return kaydet(kim, farm, 'bekleyen', (L) => [...L.filter((x) => x.id !== id), yeni]) && kaydet(kim, farm, 'sorunlu', (L) => L.filter((x) => x.id !== id));
}
export const sorunluSil = (kim: string, farm: string, id: string): boolean => kaydet(kim, farm, 'sorunlu', (L) => L.filter((x) => x.id !== id));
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
/** Sunucudan gelen veriye henüz gönderilmemiş kayıtlar eklenir (ekranda kaybolmasınlar) */
export async function bekleyenleriUygula(v: Veri, L: Bekleyen[]): Promise<Veri> {
  let cur = v;
  for (const op of L) cur = (await yereldeUygula(cur, op)).veri;
  return cur;
}

let gonderimde = false;
/**
 * Bekleyenleri sırayla gönderir. Her işlem sunucudaki güncel veriyle yeniden hesaplanır (aynı günün başka sağımı başka
 * telefondan girilmiş olabilir). İnternet yine giderse kalanlar bekler. Sunucunun reddettiği kayıt
 * silinmez: nedeniyle birlikte "sorunlu" listesine alınır, sıradakiler gönderilmeye devam eder (Sürüm 4.92).
 */
export async function bekleyenleriGonder(kim: string, farm: string, getir: () => Promise<Veri>): Promise<{ gonderilen: number; hatalar: string[]; kaldi: number } | null> {
  if (gonderimde || !bekleyenler(kim, farm).length) return null;
  gonderimde = true;
  let gonderilen = 0;
  const hatalar: string[] = [];
  try {
    let v = await getir();
    for (const op of bekleyenler(kim, farm)) {
      if (v.isletme.id !== farm) {
        hatalar.push('İşletme değişti. Bekleyen kayıtlar eski işletmede saklandı.');
        break;
      }
      if (v.benId !== kim) {
        hatalar.push('Oturum değişti. Bekleyen kayıtlar önceki kullanıcı için saklandı.');
        break;
      }
      const y = yazici(v, () => undefined, async () => { v = await getir(); });
      const r = op.tur === 'sut' ? await y.sutKaydet(op.g) : await y.inekSutKaydet(op.g);
      if (r === AG_MESAJI) break;
      // Reddedilen kayıt önce sorunlu listesine yazılır, sonra sıradan çıkar
      if (r && !kaydet(kim, farm, 'sorunlu', (L) => [...L.filter((x) => x.id !== op.id), { ...op, neden: r } as Sorunlu])) {
        hatalar.push(r); // ayrı listeye yazılamadı: sırada kalır, bir sonraki bağlantıda yeniden denenir
        continue;
      }
      if (!kaydet(kim, farm, 'bekleyen', (L) => L.filter((x) => x.id !== op.id))) {
        hatalar.push('Telefondaki sıra güncellenemedi. Yeniden girmeden önce sunucudaki kaydı kontrol edin.');
        break;
      }
      if (r) hatalar.push(r); else gonderilen++;
    }
  } catch { /* internet yine gitti: kalanlar bekler */ }
  finally { gonderimde = false; }
  return { gonderilen, hatalar, kaldi: bekleyenler(kim, farm).length };
}
