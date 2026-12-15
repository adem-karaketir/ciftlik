/**
 * Telefona bildirim planı (Sürüm 4.37).
 * Hatırlatmalar telefonda (uygulamadaki aynı kurallarla) önümüzdeki günler için hesaplanır ve sunucuya "plan" olarak yazılır;
 * sunucu her sabah yalnız o günün satırını telefona gönderir. Böylece bildirim, ekrandaki hatırlatmalarla birebir aynıdır.
 * Bir gün bildirim yalnız yeni bir hatırlatma başladıysa veya acil hatırlatma varsa gönderilir (her sabah aynı yazı gelmesin).
 */
import { addDays, isoD } from '../lib/format';
import type { Hatirlatma } from './hatirlatma';

export interface BildirimGun { gun: string; baslik: string; metin: string; hedef: string }
export const PLAN_GUN = 14;

/**
 * hesapla(d): o gün görünecek hatırlatmalar (role göre süzülmüş). Bugünden başlayarak `gunSay` gün için plan üretir.
 * İlk gün dünle karşılaştırılır; dün de yeniyse yalnız "yeni" olanlar sayılmaz, hepsi gösterilir.
 */
export function bildirimPlani(hesapla: (d: Date) => Hatirlatma[], T: Date, gunSay = PLAN_GUN): BildirimGun[] {
  const P: BildirimGun[] = [];
  let onceki = new Set(hesapla(addDays(T, -1)).map((h) => h.anahtar));
  for (let i = 0; i < gunSay; i++) {
    const d = addDays(T, i);
    const L = hesapla(d);
    const yeni = L.filter((h) => !onceki.has(h.anahtar));
    const acil = L.filter((h) => h.oncelik === 'acil');
    onceki = new Set(L.map((h) => h.anahtar));
    if (!yeni.length && !acil.length) continue;
    // Önce acil, sonra yeni, sonra diğerleri; en çok 3 başlık
    const sira = [...acil, ...yeni.filter((h) => h.oncelik !== 'acil'), ...L.filter((h) => h.oncelik !== 'acil' && onceki.has(h.anahtar) && !yeni.includes(h))];
    const bas = [...new Map(sira.map((h) => [h.anahtar, h])).values()];
    const ilk = bas.slice(0, 3).map((h) => h.baslik);
    const kalan = L.length - ilk.length;
    P.push({
      gun: isoD(d),
      baslik: acil.length ? `Bugün ${acil.length} acil iş${L.length > acil.length ? `, toplam ${L.length} hatırlatma` : ''}` : `Bugün ${L.length} hatırlatma`,
      metin: (ilk.join(' • ') + (kalan > 0 ? ` • ve ${kalan} tane daha` : '')).slice(0, 400),
      hedef: ilk.length === 1 && L.length === 1 ? L[0].hedef : '/gorevler',
    });
  }
  return P;
}
