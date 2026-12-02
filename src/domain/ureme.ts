import { diffDays } from '../lib/format';
import { UREME_AYAR } from './hayvan';
import type { UremeKaydi, UremeOlay } from './types';

/**
 * Üreme durumu kayıtlardan türetilir, elle tutulmaz (Bölüm 15.2).
 * Son doğumdan (yoksa başlangıçtan) sonraki olaylara bakılır:
 *  - son tohumlamadan sonra "gebe" sonuçlu kontrol varsa → Gebe
 *  - son olay tohumlamaysa (ardından kızgınlık/olumsuz kontrol yoksa) → Tohumlandı
 *  - doğumdan sonra dinlenme süresi dolmadıysa → Dinlenmede
 *  - hiç doğum yapmamış ve tohumlama yaşına gelmemişse → Genç
 *  - aksi hâlde → Boş (son kızgınlık tarihi ve bu dönemdeki tohumlama sayısıyla); 3+ tutmayan tohumlama → sorunlu
 */
export function uremeTuret(olaylar: UremeOlay[], dob: Date, ref: Date, S = UREME_AYAR): { kayit: UremeKaydi; sonDogum?: Date; sutKesildi?: Date } {
  const sirali = [...olaylar].sort((a, b) => a.tarih.getTime() - b.tarih.getTime());
  const dogumlar = sirali.filter((o) => o.olay === 'dogum' || o.olay === 'yavru_atma');
  const sonDogumOlayi = dogumlar.length ? dogumlar[dogumlar.length - 1] : undefined;
  const sonDogum = [...sirali].reverse().find((o) => o.olay === 'dogum')?.tarih;
  const sutKesildi = [...sirali].reverse().find((o) => o.olay === 'sutten_kesme')?.tarih;
  const donem = sonDogumOlayi ? sirali.filter((o) => o.tarih > sonDogumOlayi.tarih) : sirali;
  const tohumlar = donem.filter((o) => o.olay === 'tohumlama');
  const sonTohum = tohumlar[tohumlar.length - 1];
  const n = tohumlar.length;
  if (sonTohum) {
    const sonra = donem.filter((o) => o.tarih >= sonTohum.tarih && o !== sonTohum);
    const gebe = sonra.find((o) => o.olay === 'gebelik_kontrol' && o.sonuc === 'gebe');
    const olumsuz = sonra.find((o) => (o.olay === 'gebelik_kontrol' && o.sonuc === 'gebe_degil') || o.olay === 'kizginlik');
    if (gebe && !olumsuz) return { kayit: { d: 'gebe', t: sonTohum.tarih, n, baba: sonTohum.boga ?? undefined }, sonDogum, sutKesildi };
    if (!olumsuz && sonTohum.sonuc !== 'tutmadi') return { kayit: { d: 'tohum', t: sonTohum.tarih, n, baba: sonTohum.boga ?? undefined }, sonDogum, sutKesildi };
  }
  if (sonDogumOlayi && diffDays(sonDogumOlayi.tarih, ref) < S.dinlenme) return { kayit: { d: 'dinlen' }, sonDogum, sutKesildi };
  if (!sonDogum && diffDays(dob, ref) < S.tohumYasAy * 30.44 && !n) return { kayit: { d: 'genc' }, sonDogum, sutKesildi };
  const kizginliklar = donem.filter((o) => o.olay === 'kizginlik');
  const tutmayan = tohumlar.filter((t) => t.sonuc === 'tutmadi' || donem.some((o) => o.tarih > t.tarih && (o.olay === 'kizginlik' || (o.olay === 'gebelik_kontrol' && o.sonuc === 'gebe_degil')))).length;
  const muayene = donem.some((o) => o.olay === 'veteriner_muayene' && (!sonTohum || o.tarih > sonTohum.tarih));
  return { kayit: { d: 'bos', kizginlik: kizginliklar[kizginliklar.length - 1]?.tarih, n, sorunlu: tutmayan >= 3 && !muayene }, sonDogum, sutKesildi };
}
