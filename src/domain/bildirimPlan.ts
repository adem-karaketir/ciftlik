/**
 * Telefona bildirim planı (Sürüm 4.37).
 * Hatırlatmalar telefonda (uygulamadaki aynı kurallarla) önümüzdeki günler için hesaplanır ve sunucuya "plan" olarak yazılır;
 * sunucu her sabah yalnız o günün satırını telefona gönderir. Böylece bildirim, ekrandaki hatırlatmalarla birebir aynıdır.
 * Bir gün bildirim yalnız yeni bir hatırlatma başladıysa veya acil hatırlatma varsa gönderilir (her sabah aynı yazı gelmesin).
 */
import { addDays, isoD } from '../lib/format';
import type { Hatirlatma } from './hatirlatma';

export interface BildirimGun { gun: string; baslik: string; metin: string; hedef: string }
/** Sürüm 4.52: 14 → 31 gün (sunucunun kabul ettiği en uzun plan); işletmede kim uygulamayı açarsa herkesinki yenilenir */
export const PLAN_GUN = 31;
/** Plan bitmeden (son 3. gün) "uygulamayı bir kez açın" hatırlatması */
export const PLAN_SONU = 'Hatırlatmalar birkaç gün sonra duracak: güncellemek için Agrovia\'yı bir kez açın.';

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
  // Sürüm 4.52: kimse uygulamayı açmazsa plan biter; bitmeden 3 gün önce uyarı (o gün bildirim varsa sonuna eklenir)
  if (gunSay >= 7) {
    const g = isoD(addDays(T, gunSay - 3)), v = P.find((x) => x.gun === g);
    if (v) v.metin = (v.metin + ' • ' + PLAN_SONU).slice(0, 400);
    else P.push({ gun: g, baslik: 'Agrovia hatırlatmaları', metin: PLAN_SONU, hedef: '/gorevler' });
  }
  return P;
}
