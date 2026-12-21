/** Kooperatif Depo'nun ortak yardımcıları (Sürüm 4.59'da KoopDepo.tsx'ten ayrıldı). */
import { addDays, ayAd, fmtD, isoD, nf, today } from '../lib/format';
import { type Ton } from '../components/ui';
import { type DepoDurum } from '../domain/koopPara';

export const DURUM_TON: Record<DepoDurum, Ton> = { yok: 'neutral', eksi: 'danger', bitti: 'danger', kritik: 'warn', yeterli: 'ok' };
export const gun = (t: string) => fmtD(new Date(t + 'T00:00:00'));
export const mk = (n: number, b: string) => nf(n, Number.isInteger(n) ? 0 : 2) + ' ' + b;
export const ayKey = (t: string) => t.slice(0, 7);
export const ayAdi = (a: string) => ayAd(new Date(Number(a.slice(0, 4)), Number(a.slice(5, 7)) - 1, 1));

/** Planlanan gün: Bugün / Yarın / 15 Ara; geçmişse "gecikti" */
export function planGun(t: string): { yazi: string; gec: boolean } {
  const T = isoD(today()), Y = isoD(addDays(today(), 1));
  if (t === T) return { yazi: 'Bugün', gec: false };
  if (t === Y) return { yazi: 'Yarın', gec: false };
  return { yazi: gun(t), gec: t < T };
}
