/**
 * Az kazandıran inekler (Sürüm 5.24): son 90 günün kayıtlarından nedenleriyle sıralanır. Karar vermez, yalnız rakamı gösterir.
 * Kurudaki gebe inek listelenmez (süt vermemesi olağandır). Alış ve satış tutarı hesaba katılmaz.
 */
import { addDays, diffDays, today } from '../lib/format';
import { kategori, uremeBilgi } from './hayvan';
import { inekOrtalama } from './hayvanAnaliz';
import { karlilikHesapla, type KarKaynak } from './karlilik';
import type { Hayvan } from './types';

export const DONEM_GUN = 90, AZ_SUT_ORAN = 0.6, UZUN_BOS_GUN = 150, COK_TOHUM = 3;
export type KazancNeden = { tur: 'zarar'; tutar: number } | { tur: 'sut'; litre: number; suru: number } | { tur: 'bos'; gun: number } | { tur: 'tohum'; n: number };
export interface AzKazanan { a: Hayvan; nedenler: KazancNeden[]; /** dönemdeki süt geliri ve masraf (yem, tedavi, tohumlama…) */ gelir: number; gider: number; net: number; gebeGun?: number; gebeDogum?: Date }
export interface AzKazancSonuc { liste: AzKazanan[]; inek: number; /** hesaba katılan gün (kayıt yeni başladıysa 90'dan az) */ gun: number;
  /** kâr hesabı yapılabildi mi (süt geliri ve rasyon var) */ karVar: boolean; /** inek inek süt ölçümü var mı */ olcumVar: boolean }

/** Doğumdan bu yana kaç kez tohumlandı (gebe kalmadıysa) */
const tohumSayisi = (a: Hayvan) => (a.olaylar ?? []).filter((o) => o.olay === 'tohumlama' && (!a.sonDogum || o.tarih > a.sonDogum)).length;

export function azKazananlar(v: KarKaynak, T = today()): AzKazancSonuc {
  const bit = addDays(T, -1), R = karlilikHesapla(v, addDays(T, -DONEM_GUN), bit, T);
  const inekler = v.hayvanlar.filter((a) => a.yasam === 'Aktif' && kategori(a, T) === 'İnek');
  const ort = inekOrtalama(v.inekSut, T), olculen = inekler.filter((a) => a.lakt !== 'Kuru' && ort.has(a.id));
  const suru = olculen.length >= 3 ? olculen.reduce((t, a) => t + ort.get(a.id)!, 0) / olculen.length : 0;
  let karVar = false, gun = 0;
  const liste: AzKazanan[] = [];
  for (const a of inekler) {
    const k = R.get(a.id), u = uremeBilgi(a, T);
    const L = (k?.kalemler ?? []).filter((x) => !/^(Hayvan alımı|Hayvan satışı|Kesim geliri)/.test(x.ad));
    const gelir = L.filter((x) => x.tutar > 0).reduce((t, x) => t + x.tutar, 0), gider = -L.filter((x) => x.tutar < 0).reduce((t, x) => t + x.tutar, 0);
    const net = gelir - gider;
    gun = Math.max(gun, k?.gun ?? 0);
    const hesapli = !!k && k.gun >= 30 && (k.yemGun ?? 0) >= k.gun * 0.5 && gelir > 0;
    if (hesapli) karVar = true;
    if (a.lakt === 'Kuru' && u?.durum === 'Gebe') continue;
    const nedenler: KazancNeden[] = [];
    if (hesapli && net < 0) nedenler.push({ tur: 'zarar', tutar: -net });
    if (suru > 0 && a.lakt !== 'Kuru' && ort.has(a.id) && ort.get(a.id)! < suru * AZ_SUT_ORAN) nedenler.push({ tur: 'sut', litre: ort.get(a.id)!, suru: suru });
    if (u?.durum !== 'Gebe') {
      const bos = a.sonDogum ? diffDays(a.sonDogum, T) : 0;
      if (bos >= UZUN_BOS_GUN) nedenler.push({ tur: 'bos', gun: bos });
      const n = tohumSayisi(a);
      if (n >= COK_TOHUM) nedenler.push({ tur: 'tohum', n });
    }
    if (nedenler.length) liste.push({ a, nedenler, gelir, gider, net, ...(u?.durum === 'Gebe' ? { gebeGun: u.gun, gebeDogum: u.dogum } : {}) });
  }
  liste.sort((x, y) => y.nedenler.length - x.nedenler.length || x.net - y.net);
  return { liste, inek: inekler.length, gun, karVar, olcumVar: suru > 0 };
}
