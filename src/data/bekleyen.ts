/**
 * Sürüm 4.09: internet yokken girilen süt kayıtları telefonda bekletilir ve internet gelince sırayla gönderilir.
 * Yalnız günlük süt (tank) ve hayvan bazlı sağım kayıtları bekletilir: ikisi de "aynı gün/sağım için son yazılan geçerli"
 * biçiminde yazıldığından iki kez gönderilmesi zarar vermez. Liste kullanıcıya ve işletmeye özeldir (localStorage).
 */

import { bekleyenAyarla } from '../lib/baglanti';
import { AG_MESAJI, yazici, type InekSutGirdi, type SutGirdi } from './yaz';
import type { Veri } from './kaynak';

export type BekleyenIslem = { tur: 'sut'; g: SutGirdi } | { tur: 'inekSut'; g: InekSutGirdi };
export type Bekleyen = BekleyenIslem & { id: string; zaman: number };

const anahtar = (kim: string, farm: string) => `agrovia_bekleyen_${kim}_${farm}`;
/** JSON'da tarih metne döner; okurken yeniden Date yapılır */
const coz = (b: Bekleyen): Bekleyen => ({ ...b, g: { ...b.g, tarih: new Date(b.g.tarih as unknown as string) } } as Bekleyen);

// Okunamayan liste boş sayılarak üzerine yazılmamalı.
function oku(kim: string, farm: string): Bekleyen[] | null {
  try {
    const ham = localStorage.getItem(anahtar(kim, farm));
    if (ham === null) return [];
    const L: Bekleyen[] = JSON.parse(ham);
    if (!Array.isArray(L) || !L.every(b => b?.id && (b.tur === 'sut' || b.tur === 'inekSut') && b.g?.tarih && Number.isFinite(Date.parse(String(b.g.tarih))))) return null;
    return L.map(coz);
  } catch { return null; }
}
export function bekleyenler(kim: string, farm: string): Bekleyen[] {
  return oku(kim, farm) ?? [];
}
function kaydet(kim: string, farm: string, L: Bekleyen[]): boolean {
  try {
    const k = anahtar(kim, farm), metin = JSON.stringify(L);
    localStorage.setItem(k, metin);
    if (localStorage.getItem(k) !== metin) return false;
  } catch { return false; }
  bekleyenAyarla(L.length);
  return true;
}
export function bekleyenEkle(kim: string, farm: string, op: BekleyenIslem): boolean {
  const L = oku(kim, farm);
  if (!L || !kim || !farm) return false;
  return kaydet(kim, farm, [...L, { ...op, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), zaman: Date.now() }]);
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
      const L = oku(kim, farm);
      if (!L || !kaydet(kim, farm, L.filter((x) => x.id !== op.id))) {
        hatalar.push('Telefondaki sıra güncellenemedi. Yeniden girmeden önce sunucudaki kaydı kontrol edin.');
        break;
      }
      if (r) hatalar.push(r); else gonderilen++;
    }
  } catch { /* internet yine gitti: kalanlar bekler */ }
  finally { gonderimde = false; }
  return { gonderilen, hatalar, kaldi: bekleyenler(kim, farm).length };
}
