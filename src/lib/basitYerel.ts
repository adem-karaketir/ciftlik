/**
 * Basit görünümün yalnız bu telefonda duran bilgileri (Sürüm 5.25): aranacak kişiler ve bugün "Gördüm" denilenler.
 * Kişiye özel anahtarla tutulur; sunucuya gönderilmez (telefon numaraları başkasınındır).
 */
import { useState } from 'react';
import { isoD, today } from './format';
import { store } from './storage';
import { aktifKisi } from './tercih';

export interface Yakin { ad: string; tel: string }
export const EN_COK_YAKIN = 5;
const anahtar = (k: string) => `${k}_${aktifKisi() || 'ornek'}`;

export function useYakinlar(): [Yakin[], (L: Yakin[]) => void] {
  const [L, set] = useState(() => store.get<Yakin[]>(anahtar('basitYakin'), []));
  return [L, (y) => { store.set(anahtar('basitYakin'), y); set(y); }];
}

/** Bugün "Gördüm" denilen işler; ertesi gün iş sürüyorsa yeniden çıkar */
export function useGorulen(): [string[], (k: string) => void] {
  const gun = isoD(today());
  const [s, set] = useState(() => store.get<{ gun: string; L: string[] }>(anahtar('basitGorulen'), { gun, L: [] }));
  const L = s.gun === gun ? s.L : [];
  return [L, (k) => { const y = { gun, L: [...L, k] }; store.set(anahtar('basitGorulen'), y); set(y); }];
}
