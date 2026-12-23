/**
 * Süt düşüşü uyarısı (Sürüm 4.91): ineğin son bir günlük sütü, kendi son günlerdeki olağan sütüyle karşılaştırılır.
 * Kurallar:
 *  - Yalnız ölçülen sağımlar kullanılır; ölçülmeyen sağım düşüş sayılmaz (Bölüm 25.2).
 *  - Sabah sabahla, akşam akşamla karşılaştırılır; "olağan" değer aynı sağımın önceki ölçümlerinin ortancasıdır.
 *  - Tek sağım farkı uyarı üretmez: son iki sağım (günlük toplam girilende son gün) birlikte %20 ve en az 2 L düşük olmalı.
 *  - Nedeni belli düşüşler sayılmaz: ilaç/tedavi, kuru inek, kuruya çıkmasına 14 gün kalan, doğumun ilk 5 günü.
 *  - Sürünün büyük kısmı birlikte düştüyse inek inek değil tek uyarı verilir (yem, su, sıcak veya ölçüm sorunu olabilir).
 * Teşhis koymaz; bakılacak yerleri hatırlatır.
 */
import { addDays, diffDays, isoD, nf, today } from '../lib/format';
import { beklemeAktif, sagilir, UREME_AYAR, uremeBilgi } from './hayvan';
import type { Hatirlatma } from './hatirlatma';
import type { InekSut } from './inekSut';
import { kupeKisa } from './kupeOku';
import type { Hayvan } from './types';

export const DUSUS_ORAN = 0.2, DUSUS_ACIL = 0.35, DUSUS_EN_AZ_L = 2;
/** Olağan değer için geriye bakılan gün ve gereken en az ölçüm: her gün ölçen / haftada bir ölçen işletme */
const GUNLUK = { pencere: 14, enAz: 3, taze: 1 }, HAFTALIK = { pencere: 42, enAz: 2, taze: 6 };
/** Doğumdan sonraki ilk günlerin (ağız sütü) ölçümleri karşılaştırmaya girmez */
const AGIZ_SUTU_GUN = 5;
/** Kuruya çıkmadan önce süt zaten azalır / azaltılır */
const KURU_ONCE_GUN = 14;
/** Bu kadar inek ve ölçülenlerin en az bu payı birlikte düştüyse sürü uyarısı */
const SURU_EN_AZ = 3, SURU_PAY = 0.4, SURU_FARK = 0.2;

export interface SutDusus { a: Hayvan; /** son sağımların toplamı (L) */ son: number; /** aynı sağımların olağan toplamı (L) */ olagan: number; /** 0,25 = %25 düşük */ oran: number; tarih: Date; acil: boolean }
/** İşletme ayarı: uyarı yalnız inek inek süt takibi açıkken çalışır */
export interface SutTakipAyar { sutTakip: 'hayvan' | 'tank'; olcumGunu: number | null }
export interface SuruDusus { olculen: number; dusen: number; oran: number }

const ortanca = (L: number[]) => { const s = [...L].sort((x, y) => x - y), n = s.length >> 1; return s.length % 2 ? s[n] : (s[n - 1] + s[n]) / 2; };
const gun = (iso: string) => new Date(iso + 'T00:00');
const SIRA = { sabah: 0, tek: 1, aksam: 2 } as const;

/** Bu inekte düşüş aranır mı (nedeni zaten bilinen durumlar dışarıda) */
function aranir(a: Hayvan, T: Date, S = UREME_AYAR): boolean {
  if (a.yasam !== 'Aktif' || !sagilir(a, T) || beklemeAktif(a, T) || a.saglik === 'Tedavide') return false;
  const u = uremeBilgi(a, T, S);
  return !(u?.durum === 'Gebe' && diffDays(T, u.kuru) <= KURU_ONCE_GUN);
}

/** Tek ineğin değerlendirmesi; karşılaştıracak yeterli ölçüm yoksa null */
function degerlendir(K: InekSut[], a: Hayvan, T: Date, haftalik: boolean, taze?: number): SutDusus | null {
  const P = haftalik ? HAFTALIK : GUNLUK;
  const bas = isoD(a.sonDogum && addDays(a.sonDogum, AGIZ_SUTU_GUN) > addDays(T, -P.pencere) ? addDays(a.sonDogum, AGIZ_SUTU_GUN) : addDays(T, -P.pencere));
  // İlaçlı günlerin sütü olağan değeri aşağı çekmesin
  const L = K.filter((k): k is InekSut & { litre: number } => k.litre != null && !k.ilacli && k.tarih >= bas && k.tarih <= isoD(T))
    .sort((x, y) => y.tarih.localeCompare(x.tarih) || SIRA[y.sagim] - SIRA[x.sagim]);
  if (!L.length || diffDays(gun(L[0].tarih), T) > (taze ?? P.taze)) return null;
  const son = L[0].sagim === 'tek' ? L.slice(0, 1) : L.slice(0, 2);
  if (L[0].sagim !== 'tek') {
    if (son.length < 2 || son[1].sagim === 'tek') return null;
    // Son iki sağım birbirine yakın olmalı: her gün ölçende en çok 1 gün; haftada bir ölçende aynı gün (yalnız bir sağım ölçülüyorsa bir hafta)
    const enCok = !haftalik ? 1 : son[0].sagim === son[1].sagim ? 7 : 0;
    if (diffDays(gun(son[1].tarih), gun(son[0].tarih)) > enCok) return null;
  }
  let olagan = 0;
  for (const s of son) {
    const once = L.filter((k) => k.sagim === s.sagim && !son.includes(k)).map((k) => k.litre);
    if (once.length < P.enAz) return null;
    olagan += ortanca(once);
  }
  const top = son.reduce((t, k) => t + k.litre, 0);
  const oran = olagan > 0 ? (olagan - top) / olagan : 0;
  return { a, son: Math.round(top * 10) / 10, olagan: Math.round(olagan * 10) / 10, oran, tarih: gun(L[0].tarih), acil: oran >= DUSUS_ACIL - 1e-9 };
}

/** Sütü belirgin düşen inekler (en çok düşen önce) ve varsa sürü geneli düşüş */
export function sutDususleri(K: InekSut[], hayvanlar: Hayvan[], ayar: SutTakipAyar, T = today(), S = UREME_AYAR, taze?: number): { inekler: SutDusus[]; suru: SuruDusus | null } {
  if (ayar.sutTakip !== 'hayvan') return { inekler: [], suru: null };
  const grup = new Map<string, InekSut[]>();
  const enEski = isoD(addDays(T, -HAFTALIK.pencere));
  for (const k of K) { if (k.tarih < enEski) continue; const m = grup.get(k.hayvanId); if (m) m.push(k); else grup.set(k.hayvanId, [k]); }
  const D = hayvanlar.filter((a) => grup.has(a.id) && aranir(a, T, S)).map((a) => degerlendir(grup.get(a.id)!, a, T, ayar.olcumGunu != null, taze)).filter((x): x is SutDusus => !!x);
  const dusen = D.filter((x) => x.oran >= DUSUS_ORAN - 1e-9 && x.olagan - x.son >= DUSUS_EN_AZ_L - 1e-9).sort((p, q) => q.oran - p.oran);
  if (dusen.length < SURU_EN_AZ || dusen.length < D.length * SURU_PAY) return { inekler: dusen, suru: null };
  const oran = ortanca(dusen.map((x) => x.oran));
  // Sürüden belirgin fazla düşen inek ayrıca gösterilir
  return { inekler: dusen.filter((x) => x.oran >= oran + SURU_FARK), suru: { olculen: D.length, dusen: dusen.length, oran } };
}

const yuzde = (o: number) => '%' + nf(Math.round(o * 100));
const lt = (n: number) => nf(n, Number.isInteger(n) ? 0 : 1);
export const dususYazi = (d: SutDusus) => `Son ölçülen süt ${lt(d.son)} L; son ölçümlerdeki olağanı ${lt(d.olagan)} L (${yuzde(d.oran)} düşük).`;
export const DUSUS_BAK = 'Memeye (sıcaklık, şişlik, pıhtılı süt), iştahına, ateşine ve ayaklarına bakın. Kızgınlık da sütü kısa süre düşürebilir. Belirti varsa veterineri arayın.';
/** Hatırlatma listesinde kısa hali; uzunu ineğin kartında */
export const DUSUS_KISA = 'Memesine, iştahına ve ateşine bakın; kızgınlık da olabilir.';
export const suruYazi = (s: SuruDusus) => `Ölçülen ${s.olculen} ineğin ${s.dusen} tanesinde süt birlikte düştü (yaklaşık ${yuzde(s.oran)}).`;
export const SURU_BAK = 'Su, yem değişikliği, sıcak hava ve sağım makinesini kontrol edin; ölçümler yanlış girilmiş de olabilir.';

/** Zil, "Bugün" kartı, Görevler ve telefon bildirimi için hatırlatmalar */
export function sutDususHatirlatmalari(K: InekSut[], hayvanlar: Hayvan[], ayar: SutTakipAyar, T = today(), S = UREME_AYAR, taze?: number): Hatirlatma[] {
  const r = sutDususleri(K, hayvanlar, ayar, T, S, taze);
  const L: Hatirlatma[] = r.inekler.map((d) => ({ anahtar: `sutDusus:${d.a.id}`, tur: 'sutDusus', hayvanId: d.a.id, hedef: '/hayvanlar/' + d.a.id, vade: T, oncelik: d.acil ? 'acil' : 'normal',
    baslik: `Sütü düştü: ${kupeKisa(d.a.kupe)}${d.a.isim ? ` (${d.a.isim})` : ''}`, aciklama: `${dususYazi(d)} ${DUSUS_KISA}` }));
  if (r.suru) L.unshift({ anahtar: 'sutDusus:suru', tur: 'sutDusus', hedef: '/sut', vade: T, oncelik: r.suru.oran >= DUSUS_ACIL ? 'acil' : 'normal',
    baslik: 'Sürü genelinde süt düştü', aciklama: `${suruYazi(r.suru)} ${SURU_BAK}` });
  return L;
}

/**
 * Telefon bildirim planı için: sabah bildirimi, bir önceki gün ölçülen sütteki düşüşü haber verir (ölçüm sabah bildiriminden
 * sonra girilir). Eski ölçüm ileriki günlerde yeniden bildirilmez.
 */
export const sutDususPlani = (K: InekSut[], hayvanlar: Hayvan[], ayar: SutTakipAyar, d: Date): Hatirlatma[] =>
  sutDususHatirlatmalari(K, hayvanlar, ayar, addDays(d, -1), UREME_AYAR, 0);
