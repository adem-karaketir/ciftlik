/**
 * Sürüm 4.25: Sağmal / Kuru ekranı için öneri (Bölüm 7.3).
 * - Sağmal olup doğumuna kuruOnce gün (varsayılan 60) kalmış gebe inek: "kuruya çıkarılmalı", öneri Kuru.
 * - Sağmal/Kuru bilgisi olmayan inek (ör. e-Devlet'ten toplu eklenen): son doğumu 305 günden yeniyse Sağmal, değilse Kuru;
 *   kuruya çıkma zamanı gelmiş gebe ise Kuru.
 */
import { diffDays, today } from '../lib/format';
import { kategori, uremeBilgi, UREME_AYAR } from './hayvan';
import type { Hayvan } from './types';

export const SAGIM_GUN = 305;
export type LaktGrup = 'kuruyaCik' | 'eksik' | 'diger';
export interface LaktSatir { a: Hayvan; grup: LaktGrup; oneri: 'Sağmal' | 'Kuru'; neden: string }

export function laktasyonListesi(H: Hayvan[], T = today(), S = UREME_AYAR): LaktSatir[] {
  const L: LaktSatir[] = [];
  for (const a of H) {
    if (a.yasam !== 'Aktif' || a.cins !== 'D' || kategori(a, T) !== 'İnek') continue;
    const u = uremeBilgi(a, T, S);
    const gebe = u?.durum === 'Gebe' ? u : null;
    const kuruKalan = gebe ? diffDays(T, gebe.kuru) : null;
    const dogumGun = a.sonDogum ? diffDays(a.sonDogum, T) : null;
    const dogumYazi = dogumGun !== null ? `doğumdan ${dogumGun} gün geçti` : 'doğum tarihi kayıtlı değil';
    if (a.lakt === 'Sağmal' && gebe && kuruKalan !== null && kuruKalan <= 3) {
      L.push({ a, grup: 'kuruyaCik', oneri: 'Kuru', neden: `Gebe, doğumuna ${gebe.kalan} gün var` });
    } else if (!a.lakt) {
      const oneri = gebe && kuruKalan !== null && kuruKalan <= 0 ? 'Kuru' : dogumGun !== null && dogumGun <= SAGIM_GUN ? 'Sağmal' : 'Kuru';
      L.push({ a, grup: 'eksik', oneri, neden: gebe ? `Gebe, doğumuna ${gebe.kalan} gün var` : dogumYazi[0].toLocaleUpperCase('tr-TR') + dogumYazi.slice(1) });
    } else {
      L.push({ a, grup: 'diger', oneri: a.lakt, neden: gebe ? `Gebe, doğumuna ${gebe.kalan} gün var` : dogumYazi[0].toLocaleUpperCase('tr-TR') + dogumYazi.slice(1) });
    }
  }
  const sira: Record<LaktGrup, number> = { kuruyaCik: 0, eksik: 1, diger: 2 };
  return L.sort((x, z) => sira[x.grup] - sira[z.grup] || (z.a.sonDogum?.getTime() ?? 0) - (x.a.sonDogum?.getTime() ?? 0) || x.a.kupe.localeCompare(z.a.kupe, 'tr'));
}

/** Süt sayfasındaki uyarı için sayılar */
export function laktasyonOzet(H: Hayvan[], T = today()) {
  const L = laktasyonListesi(H, T);
  return { kuruyaCik: L.filter((x) => x.grup === 'kuruyaCik').length, eksik: L.filter((x) => x.grup === 'eksik').length };
}
