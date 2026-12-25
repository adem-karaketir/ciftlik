/**
 * Haftalık özet (Sürüm 5.24): her pazartesi sabahı 07:30 bildirimine geçen haftanın sütü ve bu haftanın doğumları eklenir.
 * Yeni sunucu görevi yoktur; var olan bildirim planının pazartesi satırına yazılır. Yalnız sahip ve yönetici planına eklenir.
 */
import { addDays, isoD, nf } from '../lib/format';
import type { BildirimGun } from './bildirimPlan';
import { uremeBilgi } from './hayvan';
import type { Hayvan, SutGun } from './types';

export interface HaftaOzeti { pazartesi: Date; litre: number; gun: number; oncekiLitre: number; oncekiGun: number; dogum: number; kuru: number }
export interface HaftaKaynak { sut: Record<string, SutGun | null>; hayvanlar: Hayvan[] }

/** d gününü içeren haftanın pazartesisi */
export const pazartesiBul = (d: Date) => addDays(new Date(d.getFullYear(), d.getMonth(), d.getDate()), -((d.getDay() + 6) % 7));

/** `pazartesi` sabahı okunacak özet: önceki 7 gün, ondan önceki 7 gün ve önündeki 7 gün */
export function haftaOzeti(v: HaftaKaynak, pazartesi: Date): HaftaOzeti {
  const hafta = (bas: Date) => { const L = Array.from({ length: 7 }, (_, i) => v.sut[isoD(addDays(bas, i))]?.total ?? 0).filter((x) => x > 0); return { l: L.reduce((x, y) => x + y, 0), n: L.length }; };
  const a = hafta(addDays(pazartesi, -7)), b = hafta(addDays(pazartesi, -14)), son = addDays(pazartesi, 6);
  let dogum = 0, kuru = 0;
  for (const h of v.hayvanlar) {
    if (h.yasam !== 'Aktif') continue;
    const u = uremeBilgi(h, pazartesi);
    if (u?.durum !== 'Gebe') continue;
    if (u.dogum <= son) dogum++;
    if (h.lakt === 'Sağmal' && u.kuru >= pazartesi && u.kuru <= son) kuru++;
  }
  return { pazartesi, litre: a.l, gun: a.n, oncekiLitre: b.l, oncekiGun: b.n, dogum, kuru };
}

/** Sütü yarıdan fazla yazılmamış hafta için toplam söylenmez */
const YETER_GUN = 5;
export function haftaYazisi(o: HaftaOzeti): { baslik: string; parcalar: string[] } | null {
  const P: string[] = [];
  let baslik = '';
  if (o.gun >= YETER_GUN) {
    baslik = `Geçen hafta ${nf(o.litre)} litre süt`;
    if (o.gun < 7) P.push(`${7 - o.gun} gün yazılmamış`);
    else if (o.oncekiGun === 7) { const f = Math.round(o.litre - o.oncekiLitre); P.push(f === 0 ? 'Önceki haftayla aynı' : `Önceki haftadan ${nf(Math.abs(f))} litre ${f > 0 ? 'fazla' : 'az'}`); }
  }
  const is = [o.dogum ? `${o.dogum} doğum` : '', o.kuru ? `${o.kuru} kuruya çıkarma` : ''].filter(Boolean).join(', ');
  if (is) P.push(`Bu hafta ${is}`);
  if (!baslik && !is) return null;
  return { baslik: baslik || 'Bu haftanın işleri', parcalar: P };
}

/** En yakın pazartesinin (bugün pazartesiyse bugünün) bildirim satırına özeti ekler. Acil iş varsa başlık acil işte kalır. */
export function haftalikEkle(P: BildirimGun[], v: HaftaKaynak, T: Date): BildirimGun[] {
  const p = T.getDay() === 1 ? T : addDays(pazartesiBul(T), 7), y = haftaYazisi(haftaOzeti(v, p));
  if (!y) return P;
  const gun = isoD(p), var_ = P.find((x) => x.gun === gun), oz = y.parcalar.join(' • ');
  if (!var_) return [...P, { gun, baslik: y.baslik, metin: oz, hedef: '/onumuz' }].sort((a, b) => a.gun.localeCompare(b.gun));
  const yeni: BildirimGun = / acil iş/.test(var_.baslik)
    ? { ...var_, metin: [y.baslik, oz, var_.metin].filter(Boolean).join(' • ').slice(0, 400) }
    : { gun, baslik: y.baslik, metin: [oz, var_.metin].filter(Boolean).join(' • ').slice(0, 400), hedef: var_.hedef };
  return P.map((x) => (x === var_ ? yeni : x));
}
