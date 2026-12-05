/**
 * Hayvanlar > Analiz sekmesi (Sürüm 3.43): kullanıcının isteğe göre eklediği grafiklerin hesapları.
 * Grafikler kayıtlardan hesaplanır; hiçbir hesap veritabanına yazılmaz.
 */
import type { Hayvan, SutGun } from './types';
import type { InekSut } from './inekSut';
import type { Asi } from './asi';
import { kategori, uremeBilgi, yemGrubu, type YemGrubu } from './hayvan';
import { addDays, diffDays, isoD } from '../lib/format';

/** Eklenebilir grafikler. gerek: 'hayvanSut' = Gelişmiş ayarlarda hayvan bazlı süt takibi; 'finans' = yalnız sahip/yönetici */
export type WidgetId = 'ozet' | 'yapi' | 'ureme' | 'dogum' | 'laktasyon' | 'sutSira' | 'yas' | 'suru' | 'saglik' | 'irk' | 'kar';
export interface WidgetTanim { id: WidgetId; ad: string; aciklama: string; gerek?: 'hayvanSut' | 'finans'; genis?: boolean }
export const WIDGETLAR: WidgetTanim[] = [
  { id: 'ozet', ad: 'Özet rakamlar', aciklama: 'Aktif hayvan, sağmal/kuru, gebelik oranı, tohumlama ve süt ortalaması', genis: true },
  { id: 'yapi', ad: 'Sürü yapısı', aciklama: 'Kategoriye göre aktif hayvan sayısı' },
  { id: 'ureme', ad: 'Üreme durumu', aciklama: 'İnek ve düvelerin gebe, tohumlandı, boş, sorunlu dağılımı' },
  { id: 'dogum', ad: 'Doğum takvimi', aciklama: 'Önümüzdeki 6 ayda beklenen doğumlar ve inekler' },
  { id: 'laktasyon', ad: 'Laktasyon eğrisi', aciklama: 'Her inek bir nokta: doğumdan beri geçen gün ve günlük süt', gerek: 'hayvanSut', genis: true },
  { id: 'sutSira', ad: 'Süt sıralaması', aciklama: 'En çok ve en az süt veren inekler (son 7 gün)', gerek: 'hayvanSut' },
  { id: 'yas', ad: 'Yaş dağılımı', aciklama: 'Kaç hayvan hangi yaşta' },
  { id: 'suru', ad: 'Sürü büyüklüğü (12 ay)', aciklama: 'Ay ay giren, çıkan ve toplam hayvan', genis: true },
  { id: 'saglik', ad: 'Sağlık', aciklama: 'Son 6 ayın tedavi ve aşı sayısı, en sık ilaçlar' },
  { id: 'irk', ad: 'Irk dağılımı', aciklama: 'Aktif hayvanların ırkı' },
  { id: 'kar', ad: 'Hayvan başı kâr (12 ay)', aciklama: 'En kârlı ve zararda olan hayvanlar', gerek: 'finans' },
];
export const VARSAYILAN_WIDGET: WidgetId[] = ['ozet', 'yapi', 'ureme', 'dogum', 'laktasyon', 'sutSira'];

/** Kayıtlı seçim metnini ("ozet,yapi,…") geçerli listeye çevirir; bilinmeyen/tekrarlı olanlar atılır */
export function widgetListesi(ham: string | undefined): WidgetId[] {
  if (ham == null) return [...VARSAYILAN_WIDGET];
  const gecerli = new Set(WIDGETLAR.map((w) => w.id));
  const L: WidgetId[] = [];
  for (const x of ham.split(',')) if (gecerli.has(x as WidgetId) && !L.includes(x as WidgetId)) L.push(x as WidgetId);
  return L;
}

const aktifler = (H: Hayvan[]) => H.filter((a) => a.yasam === 'Aktif');

export const YAPI_SIRA: YemGrubu[] = ['Sağmal İnek', 'Kuru İnek', 'Düve', 'Tosun', 'Dana', 'Buzağı'];
export function suruYapisi(H: Hayvan[], T: Date): { ad: YemGrubu; n: number }[] {
  const A = aktifler(H);
  return YAPI_SIRA.map((ad) => ({ ad, n: A.filter((a) => yemGrubu(a, T) === ad).length }));
}

export type UremeDilim = 'Gebe' | 'Tohumlandı' | 'Dinlenmede' | 'Boş' | 'Sorunlu';
export function uremeDagilimi(H: Hayvan[], T: Date): Record<UremeDilim, number> {
  const r: Record<UremeDilim, number> = { Gebe: 0, Tohumlandı: 0, Dinlenmede: 0, Boş: 0, Sorunlu: 0 };
  for (const a of aktifler(H)) {
    const u = uremeBilgi(a, T);
    if (!u || u.durum === 'Genç') continue;
    if (u.durum === 'Boş') r[u.sorunlu ? 'Sorunlu' : 'Boş']++;
    else r[u.durum]++;
  }
  return r;
}

/** Önümüzdeki 6 ay (bu ay dahil) beklenen doğumlar; geçmiş tahminler bu aya yazılır */
export function dogumTakvimi(H: Hayvan[], T: Date, ay = 6): { ay: Date; hayvanlar: { a: Hayvan; dogum: Date }[] }[] {
  const out = Array.from({ length: ay }, (_, i) => ({ ay: new Date(T.getFullYear(), T.getMonth() + i, 1), hayvanlar: [] as { a: Hayvan; dogum: Date }[] }));
  for (const a of aktifler(H)) {
    const u = uremeBilgi(a, T);
    if (u?.durum !== 'Gebe') continue;
    const i = Math.max(0, (u.dogum.getFullYear() - T.getFullYear()) * 12 + u.dogum.getMonth() - T.getMonth());
    if (i < ay) out[i].hayvanlar.push({ a, dogum: u.dogum });
  }
  out.forEach((x) => x.hayvanlar.sort((p, q) => +p.dogum - +q.dogum));
  return out;
}

/** İneğin son 7 gündeki ortalama günlük sütü (kayıtlı günler üzerinden); kayıt yoksa null */
export function inekOrtalama(K: InekSut[], T: Date, gun = 7): Map<string, number> {
  const bas = isoD(addDays(T, -gun)), bit = isoD(T);
  const top = new Map<string, Map<string, number>>();
  for (const k of K) {
    if (k.litre == null || k.tarih < bas || k.tarih > bit) continue;
    const m = top.get(k.hayvanId) ?? new Map<string, number>();
    m.set(k.tarih, (m.get(k.tarih) ?? 0) + k.litre);
    top.set(k.hayvanId, m);
  }
  const r = new Map<string, number>();
  top.forEach((m, id) => { const v = [...m.values()]; if (v.length) r.set(id, v.reduce((s, x) => s + x, 0) / v.length); });
  return r;
}

/** Wood laktasyon eğrisi biçimi (y = a·d^b·e^(−c·d)); a sürünün ortalamasına göre ölçeklenir */
const WOOD_B = 0.2, WOOD_C = 0.004;
export const woodSekli = (d: number) => Math.pow(Math.max(d, 1), WOOD_B) * Math.exp(-WOOD_C * Math.max(d, 1));

export interface LaktNokta { a: Hayvan; gun: number; litre: number; beklenen: number; dusuk: boolean }
/** Sağmal ineklerin laktasyon günü ve günlük sütü; beklenenin %85'inin altı "düşük" */
export function laktasyonNoktalari(H: Hayvan[], K: InekSut[], T: Date): { noktalar: LaktNokta[]; olcek: number } {
  const ort = inekOrtalama(K, T);
  const ham = aktifler(H).filter((a) => a.lakt === 'Sağmal' && a.sonDogum && ort.has(a.id))
    .map((a) => ({ a, gun: Math.max(1, diffDays(a.sonDogum!, T)), litre: ort.get(a.id)! }));
  if (!ham.length) return { noktalar: [], olcek: 0 };
  const olcek = ham.reduce((s, x) => s + x.litre, 0) / ham.reduce((s, x) => s + woodSekli(x.gun), 0);
  return { olcek, noktalar: ham.map((x) => { const beklenen = olcek * woodSekli(x.gun); return { ...x, beklenen, dusuk: x.litre < beklenen * 0.85 }; }) };
}

export function sutSiralamasi(H: Hayvan[], K: InekSut[], T: Date): { a: Hayvan; litre: number }[] {
  const ort = inekOrtalama(K, T);
  return aktifler(H).filter((a) => ort.has(a.id)).map((a) => ({ a, litre: ort.get(a.id)! })).sort((p, q) => q.litre - p.litre);
}

export const YAS_DILIM: [string, number, number][] = [['0–6 ay', 0, 6], ['6–12 ay', 6, 12], ['1–2 yaş', 12, 24], ['2–3 yaş', 24, 36], ['3–5 yaş', 36, 60], ['5+ yaş', 60, 9999]];
export function yasDagilimi(H: Hayvan[], T: Date): number[] {
  const r = YAS_DILIM.map(() => 0);
  for (const a of aktifler(H)) {
    const ay = diffDays(a.dob, T) / 30.44;
    const i = YAS_DILIM.findIndex(([, b, s]) => ay >= b && ay < s);
    if (i >= 0) r[i]++;
  }
  return r;
}

/** Hayvanın işletmeye giriş tarihi: satın alındıysa alış tarihi, yoksa doğum */
const giris = (a: Hayvan) => (a.giris === 'Satın alındı' && a.alisTarihi ? a.alisTarihi : a.dob);

export function suruBuyuklugu(H: Hayvan[], T: Date): { ay: Date; toplam: number; giren: number; cikan: number }[] {
  const out = [];
  for (let k = 11; k >= 0; k--) {
    const bas = new Date(T.getFullYear(), T.getMonth() - k, 1), son = new Date(T.getFullYear(), T.getMonth() - k + 1, 0);
    const ayIci = (d?: Date) => !!d && d >= bas && d < addDays(son, 1) && d <= T;
    const sonGun = k === 0 ? T : son;
    out.push({
      ay: bas,
      toplam: H.filter((a) => giris(a) <= sonGun && !(a.yasam !== 'Aktif' && a.cikis && a.cikis.tarih <= sonGun)).length,
      giren: H.filter((a) => ayIci(giris(a))).length,
      cikan: H.filter((a) => a.yasam !== 'Aktif' && ayIci(a.cikis?.tarih)).length,
    });
  }
  return out;
}

export function saglikOzeti(H: Hayvan[], asilar: Asi[], T: Date): { aylar: { ay: Date; tedavi: number; asi: number }[]; sik: [string, number][] } {
  const aylar = Array.from({ length: 6 }, (_, i) => ({ ay: new Date(T.getFullYear(), T.getMonth() - 5 + i, 1), tedavi: 0, asi: 0 }));
  const idx = (d: Date) => (d.getFullYear() - aylar[0].ay.getFullYear()) * 12 + d.getMonth() - aylar[0].ay.getMonth();
  const say = new Map<string, number>();
  for (const a of H) for (const t of a.tedaviler ?? []) {
    const i = idx(t.baslangic);
    if (i >= 0 && i < 6 && t.baslangic <= T) { aylar[i].tedavi++; say.set(t.ilac, (say.get(t.ilac) ?? 0) + 1); }
  }
  for (const x of asilar) { const i = idx(x.tarih); if (i >= 0 && i < 6 && x.tarih <= T) aylar[i].asi++; }
  return { aylar, sik: [...say.entries()].sort((p, q) => q[1] - p[1]).slice(0, 3) };
}

export function irkDagilimi(H: Hayvan[]): { ad: string; n: number }[] {
  const m = new Map<string, number>();
  for (const a of aktifler(H)) { const k = a.irk?.trim() || 'Belirtilmemiş'; m.set(k, (m.get(k) ?? 0) + 1); }
  return [...m.entries()].map(([ad, n]) => ({ ad, n })).sort((p, q) => q.n - p.n);
}

export interface Ozet { aktif: number; sagmal: number; kuru: number; gebelikOrani: number | null; tohumBasina: number | null; aralik: number | null; sagmalBasiSut: number | null }
export function ozetRakamlar(H: Hayvan[], sut: Record<string, SutGun | null>, T: Date): Ozet {
  const A = aktifler(H);
  const inek = A.filter((a) => kategori(a, T) === 'İnek');
  const sagmal = inek.filter((a) => a.lakt === 'Sağmal').length;
  const u = uremeDagilimi(H, T);
  const uremede = u.Gebe + u.Tohumlandı + u.Boş + u.Sorunlu + u.Dinlenmede;
  const gebeler = A.filter((a) => a.ureme?.d === 'gebe').map((a) => (a.ureme as { n: number }).n).filter((n) => n > 0);
  // buzağılama aralığı: olay geçmişindeki ardışık doğumlar
  const araliklar: number[] = [];
  for (const a of A) {
    const D = (a.olaylar ?? []).filter((o) => o.olay === 'dogum').map((o) => o.tarih).sort((p, q) => +p - +q);
    for (let i = 1; i < D.length; i++) araliklar.push(diffDays(D[i - 1], D[i]));
  }
  let top = 0, gun = 0;
  for (let i = 1; i <= 7; i++) { const g = sut[isoD(addDays(T, -i))]; if (g) { top += g.total; gun++; } }
  return {
    aktif: A.length, sagmal, kuru: inek.length - sagmal,
    gebelikOrani: uremede ? u.Gebe / uremede : null,
    tohumBasina: gebeler.length ? gebeler.reduce((s, n) => s + n, 0) / gebeler.length : null,
    aralik: araliklar.length ? araliklar.reduce((s, n) => s + n, 0) / araliklar.length : null,
    sagmalBasiSut: gun && sagmal ? top / gun / sagmal : null,
  };
}
