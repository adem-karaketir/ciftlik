/** Görev listesi hesapları (Bölüm 14): filtreler, gecikme, sıralama */
import type { Gorev } from './types';
import { addDays, isoD, today } from '../lib/format';

export type GorevFiltre = 'bugun' | 'hafta' | 'geciken' | 'tamamlanan';
export const TEKRAR_AD = { yok: 'Tekrar yok', gunluk: 'Her gün', haftalik: 'Her hafta', aylik: 'Her ay' } as const;

const gun = (d: Date) => isoD(d);
/** Son tarihi geçmiş ve hâlâ bekleyen görev */
export const gecikti = (g: Gorev, T = today()) => g.durum === 'bekliyor' && !!g.sonTarih && gun(g.sonTarih) < gun(T);
/** Görevin "yapılması gereken" günü: son tarih, yoksa başlangıç */
export const vade = (g: Gorev) => g.sonTarih ?? g.baslangic;

/** Kişiye ait mi: kendisine veya herkese verilmiş */
export const benim = (g: Gorev, ben?: string) => !g.atanan || g.atanan === ben;

export function filtrele(L: Gorev[], f: GorevFiltre, T = today()): Gorev[] {
  const t = gun(T), hs = gun(addDays(T, 6));
  if (f === 'tamamlanan') return L.filter((g) => g.durum === 'yapildi')
    .sort((a, b) => (b.yapildiZaman?.getTime() ?? 0) - (a.yapildiZaman?.getTime() ?? 0));
  const bekleyen = L.filter((g) => g.durum === 'bekliyor');
  const R = f === 'geciken' ? bekleyen.filter((g) => gecikti(g, T))
    // Bugün: başlamış (başlangıcı bugün veya önce) bekleyen her iş; gecikenler de dahil
    : f === 'bugun' ? bekleyen.filter((g) => gun(g.baslangic) <= t)
    : bekleyen.filter((g) => gun(g.baslangic) <= hs);
  return R.sort(sirala(T));
}

/** Geciken → acil → vadesi yakın → başlık */
export const sirala = (T = today()) => (a: Gorev, b: Gorev) =>
  Number(gecikti(b, T)) - Number(gecikti(a, T)) || Number(b.oncelik === 'acil') - Number(a.oncelik === 'acil')
  || vade(a).getTime() - vade(b).getTime() || a.baslik.localeCompare(b.baslik, 'tr');

/** Vade metni: "Bugün", "Yarın", "2 gün gecikti", "12 Ara" */
export function vadeMetni(g: Gorev, T = today()): string {
  const d = vade(g);
  const fark = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - new Date(T.getFullYear(), T.getMonth(), T.getDate()).getTime()) / 86400000);
  if (g.sonTarih && fark < 0 && g.durum === 'bekliyor') return `${-fark} gün gecikti`;
  if (fark === 0) return 'Bugün';
  if (fark === 1) return 'Yarın';
  if (fark === -1) return 'Dün';
  // son tarihi olmayan, başlayıp yapılmamış iş (ör. yapılmamış günlük iş): kaç gündür beklediği yazar (Sürüm 3.50)
  if (fark < -1 && g.durum === 'bekliyor') return `${-fark} gündür bekliyor`;
  if (fark > 1 && fark < 7) return d.toLocaleDateString('tr-TR', { weekday: 'long' });
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
}

/** Tekrarlayan görevin bir sonraki başlangıcı (veritabanındaki _gorev_sonraki ile aynı kural; deneme modu için) */
export function sonrakiTarih(g: Gorev, T = today()): Date | null {
  if (g.tekrar === 'yok') return null;
  let v = new Date(g.baslangic);
  do {
    v = g.tekrar === 'gunluk' ? addDays(v, 1) : g.tekrar === 'haftalik' ? addDays(v, 7) : new Date(v.getFullYear(), v.getMonth() + 1, v.getDate());
  } while (gun(v) <= gun(T));
  return v;
}
