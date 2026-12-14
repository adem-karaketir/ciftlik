/**
 * Sürüm 4.09: internet yokken girilen süt kayıtları telefonda bekletilir ve internet gelince sırayla gönderilir.
 * Yalnız günlük süt (tank) ve hayvan bazlı sağım kayıtları bekletilir: ikisi de "aynı gün/sağım için son yazılan geçerli"
 * biçiminde yazıldığından iki kez gönderilmesi zarar vermez. Liste kullanıcıya ve işletmeye özeldir (localStorage).
 */
import { store } from '../lib/storage';
import { bekleyenAyarla } from '../lib/baglanti';
import { AG_MESAJI, yazici, type InekSutGirdi, type SutGirdi } from './yaz';
import type { Veri } from './kaynak';

export type BekleyenIslem = { tur: 'sut'; g: SutGirdi } | { tur: 'inekSut'; g: InekSutGirdi };
export type Bekleyen = BekleyenIslem & { id: string; zaman: number };

const anahtar = (kim: string, farm: string) => `bekleyen_${kim}_${farm}`;
/** JSON'da tarih metne döner; okurken yeniden Date yapılır */
const coz = (b: Bekleyen): Bekleyen => ({ ...b, g: { ...b.g, tarih: new Date(b.g.tarih as unknown as string) } } as Bekleyen);

export function bekleyenler(kim: string, farm: string): Bekleyen[] {
  const L = store.get<Bekleyen[]>(anahtar(kim, farm), []);
  return Array.isArray(L) ? L.map(coz) : [];
}
function kaydet(kim: string, farm: string, L: Bekleyen[]) {
  store.set(anahtar(kim, farm), L);
  bekleyenAyarla(L.length);
}
export function bekleyenEkle(kim: string, farm: string, op: BekleyenIslem) {
  kaydet(kim, farm, [...bekleyenler(kim, farm), { ...op, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), zaman: Date.now() }]);
}
/** Ekrandaki sayaç için: bu kullanıcı ve işletmenin bekleyen kayıt sayısı */
export const bekleyenSayisiniGuncelle = (kim: string, farm: string) => bekleyenAyarla(bekleyenler(kim, farm).length);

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
 * telefondan girilmiş olabilir). İnternet yine giderse kalanlar bekler. Sunucunun reddettiği kayıt listeden çıkarılır ve mesajı döner.
 */
export async function bekleyenleriGonder(kim: string, farm: string, getir: () => Promise<Veri>): Promise<{ gonderilen: number; hatalar: string[]; kaldi: number } | null> {
  if (gonderimde || !bekleyenler(kim, farm).length) return null;
  gonderimde = true;
  let gonderilen = 0;
  const hatalar: string[] = [];
  try {
    let v = await getir();
    for (const op of bekleyenler(kim, farm)) {
      const y = yazici(v, () => undefined, async () => { v = await getir(); });
      const r = op.tur === 'sut' ? await y.sutKaydet(op.g) : await y.inekSutKaydet(op.g);
      if (r === AG_MESAJI) break;
      kaydet(kim, farm, bekleyenler(kim, farm).filter((x) => x.id !== op.id));
      if (r) hatalar.push(r); else gonderilen++;
    }
  } catch { /* internet yine gitti: kalanlar bekler */ }
  finally { gonderimde = false; }
  return { gonderilen, hatalar, kaldi: bekleyenler(kim, farm).length };
}
