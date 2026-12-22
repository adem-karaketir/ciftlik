/**
 * Buzağı raporu (Bölüm 17; Sürüm 4.73): doğumlar, kayıplar (aylara ve nedenlere göre), sütten kesme yaşı ve küpe eksikleri.
 * Kayıp oranı `buzagiKayip` ile aynı kurala göre hesaplanır: dönemde işletmede doğanlardan 6 aylık olmadan ölenler.
 */
import { addDays, diffDays, isoD, today } from '../lib/format';
import { UREME_AYAR, kategori } from './hayvan';
import { buzagiKayip, isletmedeDogdu, type Aralik } from './rapor';
import type { Hayvan } from './types';

/** Doğumdan sonra küpe takma ve bildirim süresi (hatırlatmalarla aynı) */
export const KUPE_GUN = 20;
/** Sütten kesme kaydı bundan daha eski günlerden eksikse beklenen işler arasında sayılmaz (hatırlatmalarla aynı) */
const SUTTEN_IZLEME = 60;
const KAYIP_GUN = 180;
const icinde = (d: Date, A: Aralik) => d >= A.bas && d <= A.bit;

export interface BuzagiAy { ay: Date; dogan: number; olen: number }
export interface BuzagiYas { a: Hayvan; gun: number }

export function buzagiRaporu(hayvanlar: Hayvan[], A: Aralik, T = today()) {
  const kayip = buzagiKayip(hayvanlar, A);
  const dogan = hayvanlar.filter((a) => icinde(a.dob, A) && isletmedeDogdu(a)).sort((p, q) => p.dob.getTime() - q.dob.getTime());
  const olenId = new Set(kayip.olenler.map((x) => x.a.id));
  const aylar: BuzagiAy[] = [];
  for (let m = new Date(A.bas.getFullYear(), A.bas.getMonth(), 1); m <= A.bit; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
    const L = dogan.filter((a) => a.dob.getFullYear() === m.getFullYear() && a.dob.getMonth() === m.getMonth());
    aylar.push({ ay: m, dogan: L.length, olen: L.filter((a) => olenId.has(a.id)).length });
  }
  // Dönemden önce doğup bu dönemde ölen buzağılar: oranı bozmaz ama gözden kaçmaz
  const oncekiOlenler: BuzagiYas[] = hayvanlar
    .filter((a) => a.yasam === 'Öldü' && a.cikis?.tarih && a.dob < A.bas && isletmedeDogdu(a) && icinde(a.cikis.tarih, A))
    .map((a) => ({ a, gun: diffDays(a.dob, a.cikis!.tarih) })).filter((x) => x.gun <= KAYIP_GUN).sort((p, q) => p.gun - q.gun);
  // Ölü doğum kaydedilmiş ama yavru için hayvan kartı açılmamış
  const kartsizOluDogum = hayvanlar.flatMap((anne) => (anne.olaylar ?? [])
    .filter((o) => o.olay === 'dogum' && o.sonuc === 'olu_dogum' && icinde(o.tarih, A) && !hayvanlar.some((y) => y.anne === anne.id && isoD(y.dob) === isoD(o.tarih)))
    .map((o) => ({ anne, tarih: o.tarih })));

  const kesilen: BuzagiYas[] = hayvanlar.filter((a) => a.sutKesildi && icinde(a.sutKesildi, A) && a.sutKesildi >= a.dob)
    .map((a) => ({ a, gun: diffDays(a.dob, a.sutKesildi!) })).sort((p, q) => p.gun - q.gun);
  // Doğum tarihi tahmini olan buzağının yaşı güvenilir değildir; ortalamaya katılmaz
  const yaslar = kesilen.filter((x) => !x.a.dogumTahmini).map((x) => x.gun);

  const aktif = hayvanlar.filter((a) => a.yasam === 'Aktif');
  const hedef = UREME_AYAR.sutKesmeGun;
  const kesilecek: BuzagiYas[] = aktif.filter((a) => !a.sutKesildi && ['Buzağı', 'Dana'].includes(kategori(a, T)))
    .map((a) => ({ a, gun: diffDays(a.dob, T) })).filter((x) => x.gun >= hedef && x.gun <= hedef + SUTTEN_IZLEME).sort((p, q) => q.gun - p.gun);
  const kupesiz: (BuzagiYas & { sonGun: Date; gecti: boolean })[] = aktif.filter((a) => a.kupeGecici)
    .map((a) => { const gun = diffDays(a.dob, T); return { a, gun, sonGun: addDays(a.dob, KUPE_GUN), gecti: gun > KUPE_GUN }; })
    .filter((x) => x.gun <= KAYIP_GUN).sort((p, q) => q.gun - p.gun);

  return { kayip, dogan, disi: dogan.filter((a) => a.cins === 'D').length, erkek: dogan.filter((a) => a.cins === 'E').length, aylar, oncekiOlenler, kartsizOluDogum,
    kesilen, ortKesme: yaslar.length ? Math.round(yaslar.reduce((t, n) => t + n, 0) / yaslar.length) : null,
    enErken: yaslar.length ? yaslar[0] : null, enGec: yaslar.length ? yaslar[yaslar.length - 1] : null, hedef, kesilecek, kupesiz };
}
