/**
 * Yem besin değerleri ve rasyonun kuru madde / enerji / protein hesabı (Sürüm 3.68).
 *
 * Birimler:
 *  - KM: kuru madde, yemin yüzde kaçı (%). Rasyon kuru madde kg'ı = verilen kg × KM / 100.
 *  - NEL: net enerji laktasyon, MJ / kg KM (süt sığırında kullanılan enerji birimi).
 *  - HP: ham protein, kuru maddenin yüzde kaçı (% KM).
 * Değerler Türkiye'de yaygın yemlerin ortalama (tablo) değerleridir; analiz yerine geçmez.
 * Kullanıcı yem kartına etiketteki değerleri (KM, ham protein %, metabolik enerji kcal/kg) girerse onlar kullanılır.
 */
import type { Yem } from './types';
import type { YemGrubu } from './hayvan';

export type BesinSinif = 'kaba' | 'kesif' | 'diger';
export interface BesinDeger { km: number; nel: number; hp: number; sinif: BesinSinif; /** değerin nereden geldiği (ekranda gösterilir) */ kaynak: string }
/** Yem kartında elle girilen etiket değerleri (yem hâlinde): KM %, HP %, ME kcal/kg */
export interface BesinGirdi { km?: number; hp?: number; me?: number }

/** Tablo değerleri (KM %, NEL MJ/kg KM, HP % KM) */
export const BESIN_TABLO: Record<string, Omit<BesinDeger, 'kaynak'> & { ad: string }> = {
  sutyem: { ad: 'Süt yemi (%18–19 HP)', km: 88, nel: 7.4, hp: 21, sinif: 'kesif' },
  besiyem: { ad: 'Besi yemi (%14 HP)', km: 88, nel: 7.2, hp: 16, sinif: 'kesif' },
  buzyem: { ad: 'Buzağı başlangıç yemi (%19–20 HP)', km: 88, nel: 7.8, hp: 22, sinif: 'kesif' },
  saman: { ad: 'Buğday / arpa samanı', km: 90, nel: 3.5, hp: 3.5, sinif: 'kaba' },
  misirSilaj: { ad: 'Mısır silajı', km: 32, nel: 6.4, hp: 8, sinif: 'kaba' },
  otSilaj: { ad: 'Çayır otu silajı', km: 35, nel: 5.6, hp: 14, sinif: 'kaba' },
  yoncaSilaj: { ad: 'Yonca silajı', km: 35, nel: 5.4, hp: 19, sinif: 'kaba' },
  yonca: { ad: 'Yonca kuru otu', km: 89, nel: 5.3, hp: 18, sinif: 'kaba' },
  cayir: { ad: 'Çayır kuru otu', km: 88, nel: 5.0, hp: 11, sinif: 'kaba' },
  fig: { ad: 'Fiğ kuru otu', km: 88, nel: 5.0, hp: 16, sinif: 'kaba' },
  kuruOt: { ad: 'Kuru ot (karışık)', km: 88, nel: 5.1, hp: 13, sinif: 'kaba' },
  kaba: { ad: 'Diğer kaba yem', km: 88, nel: 4.5, hp: 8, sinif: 'kaba' },
  arpa: { ad: 'Arpa (ezme / kırma)', km: 88, nel: 8.1, hp: 12.5, sinif: 'kesif' },
  misir: { ad: 'Mısır (dane / kırma)', km: 88, nel: 8.4, hp: 9.5, sinif: 'kesif' },
  bugday: { ad: 'Buğday (kırma)', km: 88, nel: 8.5, hp: 14, sinif: 'kesif' },
  kepek: { ad: 'Buğday kepeği', km: 88, nel: 6.6, hp: 17, sinif: 'kesif' },
  soya: { ad: 'Soya küspesi', km: 89, nel: 8.6, hp: 50, sinif: 'kesif' },
  aycicek: { ad: 'Ayçiçeği küspesi', km: 90, nel: 5.9, hp: 33, sinif: 'kesif' },
  pamuk: { ad: 'Pamuk tohumu küspesi', km: 90, nel: 6.5, hp: 30, sinif: 'kesif' },
  kuruPosa: { ad: 'Kuru şeker pancarı posası', km: 90, nel: 7.4, hp: 10, sinif: 'kesif' },
  yasPosa: { ad: 'Yaş şeker pancarı posası', km: 22, nel: 7.4, hp: 10, sinif: 'kesif' },
  mineral: { ad: 'Mineral / katkı', km: 98, nel: 0, hp: 0, sinif: 'diger' },
};

const kucuk = (s: string) => s.toLocaleLowerCase('tr');
const icerir = (s: string, ...k: string[]) => k.some((x) => s.includes(x));

/** Yemin adından tablo satırını bulur (ör. "Arpa ezmesi" → arpa) */
function anahtarAdla(ad: string): string | null {
  const a = kucuk(ad);
  if (icerir(a, 'soya')) return 'soya';
  if (icerir(a, 'ayçiçe', 'aycice')) return 'aycicek';
  if (icerir(a, 'pamuk', 'çiğit', 'cigit')) return 'pamuk';
  if (icerir(a, 'posa')) return icerir(a, 'yaş', 'yas ') ? 'yasPosa' : 'kuruPosa';
  if (icerir(a, 'kepek')) return 'kepek';
  if (icerir(a, 'samanı', 'saman')) return 'saman';
  if (icerir(a, 'silaj')) return icerir(a, 'yonca') ? 'yoncaSilaj' : icerir(a, 'çayır', 'ot silaj', 'otu silaj') ? 'otSilaj' : 'misirSilaj';
  if (icerir(a, 'yonca')) return 'yonca';
  if (icerir(a, 'fiğ', 'fig ')) return 'fig';
  if (icerir(a, 'çayır', 'cayir')) return 'cayir';
  if (icerir(a, 'arpa')) return 'arpa';
  if (icerir(a, 'mısır', 'misir')) return 'misir';
  if (icerir(a, 'buğday', 'bugday')) return 'bugday';
  if (icerir(a, 'mineral', 'tuz', 'yalama', 'vitamin', 'premiks', 'kireç', 'mermer', 'soda')) return 'mineral';
  return null;
}

/** Yem türüne (ve adına) göre tablo satırı; bilinmiyorsa null */
export function tabloAnahtari(y: Pick<Yem, 'ad' | 'grup'>): string | null {
  const g = y.grup;
  if (g === 'Süt yemi') return 'sutyem';
  if (g === 'Besi yemi') return 'besiyem';
  if (g === 'Buzağı yemi') return 'buzyem';
  if (g === 'Saman') return 'saman';
  const a = kucuk(y.ad);
  if (g === 'Silaj') return icerir(a, 'yonca') ? 'yoncaSilaj' : icerir(a, 'çayır', 'ot silaj', 'otu', 'ot ') ? 'otSilaj' : 'misirSilaj';
  if (g === 'Kuru ot / yonca') return icerir(a, 'yonca') ? 'yonca' : icerir(a, 'fiğ', 'fig') ? 'fig' : icerir(a, 'çayır', 'cayir') ? 'cayir' : 'kuruOt';
  if (g === 'Mineral / katkı') return 'mineral';
  return anahtarAdla(y.ad) ?? (g === 'Kaba yem' ? 'kaba' : null);
}

/** Addaki ham protein oranı (ör. "Süt yemi 19 HP", "%21 protein") – yem hâlinde % */
export function adHp(ad: string): number | undefined {
  const m = kucuk(ad).match(/(?:%\s*)?(\d{1,2}(?:[.,]\d)?)\s*(?:%\s*)?(?:hp|protein|ham protein)\b/) ?? kucuk(ad).match(/(?:hp|protein)\s*%?\s*(\d{1,2}(?:[.,]\d)?)/);
  if (!m) return undefined;
  const v = Number(m[1].replace(',', '.'));
  return v >= 5 && v <= 60 ? v : undefined;
}

const yuvar = (n: number, k = 1) => Math.round(n * 10 ** k) / 10 ** k;
/** Etiketteki metabolik enerjiyi (kcal/kg, yem hâlinde) NEL'e (MJ/kg KM) çevirir: NEL ≈ 0,6 × ME */
export const meNel = (me: number, km: number) => (0.6 * me * 4.184) / 1000 / (km / 100);

/** Yemin besin değeri: önce kartta girilen etiket değerleri, sonra addaki HP, sonra tablo. Bilinmiyorsa null. */
export function besinDegeri(y: Pick<Yem, 'ad' | 'grup'> & { besin?: BesinGirdi }): BesinDeger | null {
  const k = tabloAnahtari(y);
  const t = k ? BESIN_TABLO[k] : null;
  const o = y.besin ?? {};
  const elle = o.km != null || o.hp != null || o.me != null;
  if (!t && !elle) return null;
  const km = o.km ?? t?.km ?? 88;
  const hpYem = o.hp ?? adHp(y.ad);
  const hp = hpYem != null ? yuvar((hpYem / km) * 100) : t?.hp;
  const nel = o.me != null ? yuvar(meNel(o.me, km), 2) : t?.nel;
  if (hp == null || nel == null) return null; // elle yalnız biri girildi ve tablo yok
  const sinif: BesinSinif = t?.sinif ?? (y.grup === 'Kaba yem' ? 'kaba' : 'kesif');
  const kaynak = elle ? 'Etiket (sizin girdiğiniz)' + (t ? ` + tablo: ${t.ad}` : '') : hpYem != null ? `Addaki HP + tablo: ${t!.ad}` : `Tablo: ${t!.ad}`;
  return { km, nel, hp, sinif, kaynak };
}

/* ---------- Gruba göre tavsiye edilen değerler ---------- */
export interface Hedef {
  /** baş başına günlük kuru madde (kg) */
  km: [number, number];
  /** enerji yoğunluğu, MJ NEL / kg KM */
  nel: [number, number];
  /** ham protein, % KM */
  hp: [number, number];
  /** kaba yemin kuru maddedeki payı (%) */
  kaba: [number, number];
  /** kısa açıklama */
  not: string;
  /** önerilen öğün sayısı */
  ogun: string;
}
export const HEDEF: Record<YemGrubu, Hedef> = {
  'Sağmal İnek': { km: [16, 24], nel: [6.6, 7.2], hp: [15, 17.5], kaba: [40, 65], ogun: 'Günde en az 2 öğün kesif yem (sağımla birlikte); kaba yem önünde sürekli bulunsun. Kesif yem 3 kg\'dan fazlaysa öğünlere bölün (bir öğünde en çok 3–3,5 kg).', not: '600 kg canlı ağırlık için. Verim arttıkça kuru madde ve enerji ihtiyacı artar.' },
  'Kuru İnek': { km: [10, 14], nel: [5.3, 6.2], hp: [12, 14], kaba: [65, 100], ogun: 'Ağırlıklı kaba yem, günde 2 öğün. Doğuma son 2–3 hafta kala kesif yem yavaş yavaş 2–3 kg\'a çıkarılır (geçiş dönemi).', not: 'Yağlanmasın; kondisyon 3–3,5 hedeflenir.' },
  'Düve': { km: [7, 11], nel: [5.6, 6.4], hp: [13, 15], kaba: [60, 90], ogun: 'Kaliteli kaba yem serbest, kesif yem günde 1,5–2,5 kg, 1–2 öğün.', not: '15 ayda tohumlamaya hazır olması için günde yaklaşık 0,7–0,8 kg artış hedeflenir.' },
  'Tosun': { km: [8, 12], nel: [6.6, 7.4], hp: [12, 14], kaba: [15, 40], ogun: 'Besi yemi günde 2–3 öğüne bölünür; kaba yem (saman, silaj) her zaman bulunsun ki işkembe asitlenmesin.', not: 'Besi danası/tosun için (yaklaşık 350–500 kg, günde 1,2–1,5 kg artış).' },
  'Dana': { km: [4, 7], nel: [6.4, 7.2], hp: [14, 17], kaba: [20, 50], ogun: 'Günde 2 öğün; kaliteli kuru ot ve yonca önünde bulunsun, temiz su sürekli.', not: '6–12 aylık genç hayvanlar için.' },
  'Buzağı': { km: [0.5, 3], nel: [7.2, 8.2], hp: [18, 22], kaba: [0, 15], ogun: 'Asıl besin süt (günde vücut ağırlığının yaklaşık %10–15\'i, 2 öğün). Başlangıç yemi 1. haftadan önüne konur, her gün tazelenir; su sürekli.', not: 'Buzağının asıl besini süttür; buradaki hesap yalnız başlangıç yemi ve kaba yemi kapsar.' },
};

/** Sağmal inek için: yaşama payı (600 kg) ve 1 kg süt (%4 yağ) için gereken enerji ve protein */
export const SUT_IHTIYAC = { yasamaNel: 37, kgSutNel: 3.2, yasamaHp: 450, kgSutHp: 90 };

export type Durum = 'az' | 'uygun' | 'fazla';
const durumu = (v: number, [a, b]: [number, number]): Durum => (v < a ? 'az' : v > b ? 'fazla' : 'uygun');

export interface RasyonBesin {
  /** baş başına günlük kuru madde (kg) */
  kmKg: number;
  /** baş başına günlük toplam enerji (MJ NEL) */
  nelMJ: number;
  /** enerji yoğunluğu (MJ NEL / kg KM) */
  nelYog: number;
  /** baş başına günlük ham protein (g) */
  hpG: number;
  /** ham protein, % KM */
  hpYuzde: number;
  /** kaba yemin kuru maddedeki payı (0–1) */
  kabaPay: number;
  /** besin değeri bilinmeyen yemler (hesaba katılmadı) */
  bilinmeyen: string[];
  /** her yemin payı */
  kalemler: { id: string; kg: number; km: number; nel: number; hp: number; d: BesinDeger }[];
  durum: { km: Durum; nel: Durum; hp: Durum; kaba: Durum } | null;
  /** sağmal inekte: enerjinin ve proteinin yettiği süt (kg/gün) */
  sut?: { enerji: number; protein: number };
  /** sağmal inekte hedef süt verilmişse: o süt için ihtiyaç */
  ihtiyac?: { sutKg: number; nel: number; hp: number; km: [number, number] };
}

/** Sağmal inekte kuru madde tüketim kapasitesi (600 kg; NRC'ye yakın basit formül) */
export const kmKapasite = (sutKg: number) => 11.1 + 0.305 * sutKg;
/** Sağmal inekte hedef süte göre ihtiyaç (Sürüm 3.69) */
export const sagmalIhtiyac = (sutKg: number) => ({ nel: SUT_IHTIYAC.yasamaNel + SUT_IHTIYAC.kgSutNel * sutKg, hp: SUT_IHTIYAC.yasamaHp + SUT_IHTIYAC.kgSutHp * sutKg, km: [kmKapasite(sutKg) - 1.5, kmKapasite(sutKg) + 1.5] as [number, number] });

/**
 * Bir grubun rasyonunun (kg/baş/gün) kuru madde, enerji ve protein hesabı.
 * sutKg verilirse (sağmal inekte sürünün ortalama sütü) kuru madde aralığı ve enerji/protein yeterliği o verime göre değerlendirilir (Sürüm 3.69).
 */
export function rasyonBesin(kalem: Record<string, number>, yemler: (Yem & { besin?: BesinGirdi })[], grup?: YemGrubu, sutKg?: number): RasyonBesin {
  const Y = new Map(yemler.map((y) => [y.id, y]));
  let kmKg = 0, nelMJ = 0, hpG = 0, kabaKm = 0;
  const bilinmeyen: string[] = [];
  const kalemler: RasyonBesin['kalemler'] = [];
  for (const [id, kg] of Object.entries(kalem)) {
    if (!(kg > 0)) continue;
    const y = Y.get(id);
    const d = y ? besinDegeri(y) : null;
    if (!d) { bilinmeyen.push(id); continue; }
    const km = (kg * d.km) / 100, nel = km * d.nel, hp = km * d.hp * 10;
    kmKg += km; nelMJ += nel; hpG += hp;
    if (d.sinif === 'kaba') kabaKm += km;
    kalemler.push({ id, kg, km, nel, hp, d });
  }
  const nelYog = kmKg ? nelMJ / kmKg : 0, hpYuzde = kmKg ? hpG / kmKg / 10 : 0, kabaPay = kmKg ? kabaKm / kmKg : 0;
  const h = grup ? HEDEF[grup] : undefined;
  let durum = h && kmKg > 0 ? { km: durumu(kmKg, h.km), nel: durumu(nelYog, h.nel), hp: durumu(hpYuzde, h.hp), kaba: durumu(kabaPay * 100, h.kaba) } : null;
  const ih = grup === 'Sağmal İnek' && sutKg && sutKg > 0 ? sagmalIhtiyac(sutKg) : undefined;
  if (durum && ih && h) durum = { km: durumu(kmKg, ih.km), nel: nelMJ < ih.nel * 0.98 ? 'az' : nelYog > h.nel[1] + 0.1 ? 'fazla' : 'uygun', hp: hpG < ih.hp * 0.98 ? 'az' : hpYuzde > h.hp[1] + 0.5 ? 'fazla' : 'uygun', kaba: durum.kaba };
  const S = SUT_IHTIYAC;
  const sut = grup === 'Sağmal İnek' && kmKg > 0
    ? { enerji: Math.max(0, (nelMJ - S.yasamaNel) / S.kgSutNel), protein: Math.max(0, (hpG - S.yasamaHp) / S.kgSutHp) } : undefined;
  return { kmKg, nelMJ, nelYog, hpG, hpYuzde, kabaPay, bilinmeyen, kalemler, durum, sut, ihtiyac: ih && sutKg ? { sutKg, ...ih } : undefined };
}

/** Rasyon için kısa, anlaşılır öneriler */
export function besinOnerileri(r: RasyonBesin, grup: YemGrubu): string[] {
  if (!r.durum) return [];
  const h = HEDEF[grup], L: string[] = [];
  const f = (n: number, k = 1) => n.toLocaleString('tr-TR', { maximumFractionDigits: k });
  const km = r.ihtiyac?.km ?? h.km;
  if (r.ihtiyac && r.durum.nel === 'az') L.push(`Enerji ${f(r.ihtiyac.sutKg, 0)} litre süt için yetmiyor (${f(r.nelMJ, 0)} / ${f(r.ihtiyac.nel, 0)} MJ). Kesif yem, silaj veya tahıl (arpa, mısır) ile artırılabilir.`);
  if (r.ihtiyac && r.durum.hp === 'az') L.push(`Protein ${f(r.ihtiyac.sutKg, 0)} litre süt için yetmiyor (${f(r.hpG, 0)} / ${f(r.ihtiyac.hp, 0)} g). Yonca, proteinli süt yemi veya küspe ile artırılabilir.`);
  if (r.durum.km === 'az') L.push(`Kuru madde az (${f(r.kmKg)} kg). Bu grup için günde ${f(km[0], 0)}–${f(km[1], 0)} kg kuru madde önerilir: kaba yemi artırın.`);
  if (r.durum.km === 'fazla') L.push(`Kuru madde yüksek (${f(r.kmKg)} kg). Hayvan bu kadarını yiyemeyebilir; artan yemi kontrol edin.`);
  if (!r.ihtiyac && r.durum.nel === 'az') L.push(`Enerji yoğunluğu düşük (${f(r.nelYog, 2)} MJ/kg KM). ${grup === 'Kuru İnek' || grup === 'Düve' ? 'Kaliteli kuru ot veya silaj ekleyin.' : 'Kesif yem, silaj veya tahıl (arpa, mısır) ile artırılabilir.'}`);
  if (r.durum.nel === 'fazla') L.push(`Enerji yoğunluğu yüksek (${f(r.nelYog, 2)} MJ/kg KM). ${grup === 'Kuru İnek' || grup === 'Düve' ? 'Hayvan yağlanabilir; kesif yemi azaltın.' : 'İşkembe asitlenmesi riskine dikkat; kaba yem payını koruyun.'}`);
  if (!r.ihtiyac && r.durum.hp === 'az') L.push(`Protein düşük (%${f(r.hpYuzde)}). Yonca, proteinli yem (ör. %19–21 HP süt yemi) veya küspe ile artırılabilir.`);
  if (r.durum.hp === 'fazla') L.push(`Protein yüksek (%${f(r.hpYuzde)}). Fazla protein boşa gider ve pahalıdır; gebe kalmayı da zorlaştırabilir.`);
  if (r.durum.kaba === 'az') L.push(`Kaba yem payı düşük (%${f(r.kabaPay * 100, 0)}). En az %${h.kaba[0]} olmalı; aksi hâlde işkembe asitlenmesi, ishal, süt yağı düşüşü görülebilir.`);
  if (r.durum.kaba === 'fazla' && grup !== 'Kuru İnek') L.push(`Kaba yem payı yüksek (%${f(r.kabaPay * 100, 0)}); verim için enerji yetmeyebilir.`);
  if (r.sut && Math.abs(r.sut.enerji - r.sut.protein) > 4) L.push(r.sut.enerji < r.sut.protein ? `Enerji proteinden önce bitiyor (enerji ${f(r.sut.enerji, 0)} L, protein ${f(r.sut.protein, 0)} L süte yetiyor): enerjiyi artırmak daha verimli olur.` : `Protein enerjiden önce bitiyor (protein ${f(r.sut.protein, 0)} kg, enerji ${f(r.sut.enerji, 0)} kg süte yetiyor): proteini artırmak daha verimli olur.`);
  return L;
}
