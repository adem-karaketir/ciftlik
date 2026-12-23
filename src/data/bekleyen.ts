/**
 * Sürüm 4.09: internet yokken girilen süt kayıtları telefonda bekletilir ve internet gelince sırayla gönderilir.
 * Yalnız günlük süt (tank) ve hayvan bazlı sağım kayıtları bekletilir: ikisi de sunucudaki güncel kayıtla birleştirilerek
 * yazıldığından (domain/sutBirlestir) iki kez gönderilmesi zarar vermez. Liste kullanıcıya ve işletmeye özeldir (localStorage).
 *
 * Hiçbir kayıt sessizce silinmez (4.92). Sürüm 4.97: HER KAYIT KENDİ ANAHTARINDA durur. Önceden bütün kayıtlar tek listedeydi; iki sekme aynı
 * listeyi okuyup geri yazınca birinin eklediği kayboluyordu. Artık ekleme, silme ve işaretleme listeyi hiç geri yazmaz, bu yüzden sekmeler
 * birbirinin kaydını ezemez (kilit gerekmez; tarayıcı bir anahtarı ya bütünüyle yazar ya hiç yazmaz).
 *   agrovia_bekleyen_<kişi>_<işletme>#<no>   kaydın kendisi; bir kez yazılır, sonra değişmez
 *   agrovia_bekleyen_<kişi>_<işletme>@<no>   durumu: neden (sunucu kabul etmedi, kullanıcının kararını bekliyor), sorulan ve onaylanan değişiklikler
 *   agrovia_bozuk_<kişi>_<işletme>#<özet>    okunamayan ham metin; sağlam kayıtların gönderilmesini engellemez
 * Eski sürümün listeleri (sonunda # ya da @ olmayan anahtarlar) görülünce tek tek bu düzene kopyalanır; kopyalanamazsa yerinden okunur.
 * Sürüm 4.98: eski liste HİÇ SİLİNMEZ ve değiştirilmez. Henüz yenilenmemiş eski bir sekme o listeye her an kayıt ekleyebilir; "baktım,
 * değişmemiş" ile "sil" arasına giren kayıt kayboluyordu. Kopyalanan kayıt gönderilince ya da silinince kendi anahtarına BITTI yazılır:
 * eski listede dursa da yeniden sıraya girmez. Kopyalanıp kopyalanmadığı da bu anahtardan anlaşılır.
 * Sürüm 5.1: "bitti" bilgisi AYRI bir anahtardadır (agrovia_bitti_<kaydın anahtarı>); geç kalan bir kopyalama onun üstüne yazamaz. Bu işaret
 * telefona yazılamıyorsa (yer yok) eski liste yine DEĞİŞTİRİLMEZ: kayıt çıkarılamadı sayılır, kullanıcıya yer açması söylenir.
 * Sürüm 5.3: işaretin anahtarı ve değeri kısadır (agrovia_b…, '1'); kaydın kopyası telefona sığdıysa işareti de sığar. Karar YALNIZ bu ortak
 * işarettir; hiçbir şey tek sekmenin kendi belleğine ya da sessionStorage'a bağlı değildir:
 *   - Silme: önce işaret yazılır. Sığmıyorsa hiçbir şey değişmemiş sayılır, "silinemedi" denir, kayıt bütün sekmelerde görünmeye devam eder.
 * Sürüm 5.4: silme ve gönderme kayıt başına ATOMİK sahiplikle sıralanır (lib/sahiplik; 5.5: karar hep IndexedDB'de). İkisi aynı anda olamaz:
 *   - Gönderen, sahipliği istek bitene ve kayıt kapanana kadar tutar. O sırada silmek isteyene "gönderiliyor" denir, silindi denmez.
 *   - Sahipliği alan önce ortak işarete yeniden bakar: silinmiş ya da gönderilmiş kayıt gönderilmez. Sahiplik alınamıyorsa GÖNDERİLMEZ ve SİLİNMEZ (5.5).
 *   - '1' işaretine gönderen hiçbir zaman başka değer yazmaz. Bitişin sığacağı yer ayrı bir anahtarla (agrovia_y…) önceden ayrılır; eski
 *     listedeki kayıt için ayrılamıyorsa kayıt gönderilmez, yer açılması istenir.
 * 5.0–5.2'den kalan "bitti" izleri (yerinde duran ve uzun anahtarlı olan) tanınmaya devam eder.
 */

import { bekleyenAyarla, sorunluAyarla } from '../lib/baglanti';
import { AG_MESAJI, yazici, type InekSutGirdi, type SutGirdi } from './yaz';
import type { Veri } from './kaynak';
import { sahiplen, type Hala } from '../lib/sahiplik';

export type BekleyenIslem = { tur: 'sut'; g: SutGirdi } | { tur: 'inekSut'; g: InekSutGirdi };
export type Bekleyen = BekleyenIslem & { id: string; zaman: number; /** sunucunun kabul etmeme nedeni */ neden?: string; /** çakışma mesajında sorulan değişikliklerin kimlikleri */ sorulan?: string[] };
export type Sorunlu = Bekleyen & { neden: string };

const anahtar = (kim: string, farm: string, liste: 'bekleyen' | 'sorunlu' | 'bozuk' = 'bekleyen') => `agrovia_${liste}_${kim}_${farm}`;
/** JSON'da tarih metne döner; okurken yeniden Date yapılır */
const coz = (b: Bekleyen): Bekleyen => ({ ...b, g: { ...b.g, tarih: new Date(b.g.tarih as unknown as string) } } as Bekleyen);

/* Okunan satırın bütün alanları denetlenir: yapısı bozuk bir satır sıradaki sağlam kayıtları durdurmasın (Sürüm 4.93) */
type Nesne = Record<string, unknown>;
const nesne = (x: unknown): x is Nesne => !!x && typeof x === 'object' && !Array.isArray(x);
const miktar = (x: unknown) => typeof x === 'number' && Number.isFinite(x) && x >= 0;
const bosMiktar = (x: unknown) => x == null || miktar(x);
const yok = (x: unknown, tur: string) => x == null || typeof x === tur;
const ayrim = (g: Nesne) => miktar(g.buzagi) && miktar(g.harici) && miktar(g.dokulen) && typeof g.ilacliOnay === 'boolean' && yok(g.not, 'string');
const gunDegeri = (g: Nesne) => bosMiktar(g.sabah) && bosMiktar(g.aksam) && miktar(g.toplam) && miktar(g.ilacli) && typeof g.tek === 'boolean' && ayrim(g);
const olcumGecerli = (o: unknown) => nesne(o) && typeof o.hayvanId === 'string' && !!o.hayvanId && bosMiktar(o.litre) && bosMiktar(o.onceki) && typeof o.ilacli === 'boolean' && yok(o.ilacliOnceki, 'boolean');
function gecerli(b: unknown): b is Bekleyen {
  if (!nesne(b) || typeof b.id !== 'string' || !b.id || !nesne(b.g) || !yok(b.neden, 'string')) return false;
  const g = b.g;
  if (typeof g.tarih !== 'string' || !Number.isFinite(Date.parse(g.tarih)) || !(g.onceki == null || (nesne(g.onceki) && gunDegeri(g.onceki)))) return false;
  if (!(g.onay == null || (Array.isArray(g.onay) && g.onay.every((x) => typeof x === 'string')))) return false;
  if (b.tur === 'sut') return gunDegeri(g) && bosMiktar(g.buzagiOneri);
  return b.tur === 'inekSut' && ['sabah', 'aksam', 'tek'].includes(g.sagim as string) && ayrim(g) && Array.isArray(g.olcumler) && g.olcumler.every(olcumGecerli);
}

/** Yazar ve geri okuyup denetler (dolu alan ya da engelli depolama sessizce kayıp yaratmasın) */
function yazDenetle(k: string, metin: string): boolean {
  try { localStorage.setItem(k, metin); return localStorage.getItem(k) === metin; } catch { return false; }
}
function kaldir(...L: string[]): boolean {
  try { L.forEach((k) => localStorage.removeItem(k)); return L.every((k) => localStorage.getItem(k) === null); } catch { return false; }
}
/** Verilen önekle başlayan anahtarlar. Depo okunamıyorsa hata fırlatır */
function anahtarlar(onek: string): string[] {
  const L: string[] = [];
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k?.startsWith(onek)) L.push(k); }
  return L;
}
/** Kaydın değişen durumu */
interface Durum { neden?: string; /** çakışma mesajında gösterilen değişiklikler */ sorulan?: string[]; onay?: string[] }
const metinler = (x: unknown): string[] => (Array.isArray(x) ? x.filter((y): y is string => typeof y === 'string') : []);
function durumOku(k: string): Durum {
  const ham = localStorage.getItem(k);
  if (ham === null) return {};
  try { const j: unknown = JSON.parse(ham); if (nesne(j) && yok(j.neden, 'string')) return { neden: (j.neden as string) || undefined, sorulan: metinler(j.sorulan), onay: metinler(j.onay) }; } catch { /* aşağıda */ }
  return { neden: 'Bu kaydın gönderilip gönderilmediği bilinmiyor.' }; // durumu okunamayan kayıt kendiliğinden gönderilmez
}

/** Gönderilmiş ya da silinmiş kaydın anahtarında duran değer (yalnız eski liste varken bırakılır) */
const BITTI = '"bitti"';
/** 5.1 ve 5.2'nin uzun işaret anahtarı; yalnız okunur */
const eskiIsaret = (a: string) => `agrovia_bitti_${a}`;
/** Kaydın ortak ve kısa işareti: '1' bitti; başka değer yazılmaz. Kaydın anahtarına sonradan ne yazılırsa yazılsın geçerlidir */
const isaret = (a: string, tur: 'b' | 'y' = 'b') => { const n = a.indexOf('#'); return `agrovia_${tur}${ozet(a.slice(0, n))}${a.slice(n)}`; };
/** Gönderim sürerken bitiş işaretinin yerini tutan, onunla aynı boydaki anahtar. Karar için okunmaz */
const yerTutan = (a: string) => isaret(a, 'y');
const isaretliMi = (a: string) => localStorage.getItem(isaret(a)) === '1' || localStorage.getItem(eskiIsaret(a)) !== null;
const bittiMi = (a: string) => isaretliMi(a) || localStorage.getItem(a) === BITTI;
/**
 * Kaydı bitmiş sayar; true ancak ortak işaret yazılıp okunabildiyse. Sığmıyorsa ve kayıt eski listede de duruyorsa (kaynakta) kopyası
 * kaldırılıp yeniden denenir; o da olmazsa kayıt eski listede durur ve görünür kalır. Yerindeki "bitti" yalnız 4.98–5.0 sekmeleri içindir
 */
function bitmisYap(a: string, kaynakta: boolean): boolean {
  let tamam = yazDenetle(isaret(a), '1');
  if (!tamam && kaynakta && localStorage.getItem(a) !== null) { kaldir(a); tamam = yazDenetle(isaret(a), '1'); }
  if (tamam) yazDenetle(a, BITTI);
  else if (!kaynakta) return kaldir(a); // eski listede olmayan kaydın tek kopyası budur: kalkınca biter
  return tamam;
}
const eskiVar = (kim: string, farm: string) => localStorage.getItem(anahtar(kim, farm)) !== null || localStorage.getItem(anahtar(kim, farm, 'sorunlu')) !== null;

/** 5.0–5.2'nin yalnız yerinde "bitti" bıraktığı, ortak işareti olmayan anahtarlar (yalnız eski liste varken önemlidir) */
function yarimKalan(kim: string, farm: string): string[] {
  if (!eskiVar(kim, farm)) return [];
  const O = [anahtar(kim, farm) + '#', anahtar(kim, farm, 'bozuk') + '#'];
  return O.flatMap(anahtarlar).filter((a) => localStorage.getItem(a) === BITTI && !isaretliMi(a));
}

/** Metnin kısa özeti: aynı metin iki sekmede de aynı anahtara yazılır, çoğalmaz */
function ozet(s: string): string {
  let h = 5381, g = 52711;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h = Math.imul(h, 33) ^ c; g = Math.imul(g, 31) + c | 0; }
  return `${s.length.toString(36)}-${(h >>> 0).toString(36)}${(g >>> 0).toString(36)}`;
}
/** Okunamayan metni silmeden ayrı yere yazar */
function bozukAyir(kim: string, farm: string, metin: string): boolean {
  const k = `${anahtar(kim, farm, 'bozuk')}#${ozet(metin)}`;
  for (let i = 0; i < 9; i++) { const v = localStorage.getItem(k + '+'.repeat(i)); if (v === metin || bittiMi(k + '+'.repeat(i))) return true; if (v === null) return yazDenetle(k + '+'.repeat(i), metin); }
  return false;
}
/** Ham metni sağlam kayıtlara ve okunamayan parçalara ayırır */
function ayikla(ham: string | null): { L: Bekleyen[]; kotu: string[] } {
  if (ham === null) return { L: [], kotu: [] };
  try {
    const j: unknown = JSON.parse(ham);
    if (Array.isArray(j)) return { L: j.filter(gecerli), kotu: j.filter((x) => !gecerli(x)).map((x) => JSON.stringify(x)) };
  } catch { /* bütünü okunamıyor */ }
  return { L: [], kotu: [ham] };
}
/** Eski sürümün listeleri. 4.92 denemesinin ikinci listesindeki kaydın hangi hâlinin geçerli olduğu bilinmez, kullanıcıya sorulur */
function eskiOku(kim: string, farm: string) {
  const ham = localStorage.getItem(anahtar(kim, farm)), ek = localStorage.getItem(anahtar(kim, farm, 'sorunlu')), a = ayikla(ham), e = ayikla(ek);
  const s = e.L.map((x) => ({ ...x, neden: x.neden || 'Bu kaydın gönderilip gönderilmediği bilinmiyor.' }));
  let z = 0; // sıra korunur: aynı anda girilmiş görünenler birer artar
  const L = [...a.L.filter((x) => !s.some((y) => y.id === x.id)), ...s].map((x) => ({ ...x, zaman: z = Math.max(Number.isFinite(x.zaman) ? x.zaman : 0, z + 1) }));
  return { L, kotu: [...a.kotu, ...e.kotu] };
}
/** Eski listelerdeki, henüz kopyalanmamış kayıtları yeni düzene kopyalar. İki sekme aynı anda yaparsa aynı numarayla aynı yere yazarlar */
function eskiyiTasi(kim: string, farm: string): void {
  const k = anahtar(kim, farm);
  yarimKalan(kim, farm).forEach((a) => yazDenetle(isaret(a), '1')); // yer varsa tamamlanır; yoksa yerindeki iz durur
  const e = eskiOku(kim, farm);
  e.kotu.forEach((x) => bozukAyir(kim, farm, x));
  for (const { neden, ...x } of e.L) {
    if (localStorage.getItem(`${k}#${x.id}`) !== null || bittiMi(`${k}#${x.id}`)) continue;
    // Durum önce yazılır: "kabul edilmedi" işareti olmadan bir an bile sırada görünmesin
    if ((neden && !yazDenetle(`${k}@${x.id}`, JSON.stringify({ neden }))) || !yazDenetle(`${k}#${x.id}`, JSON.stringify(x))) break;
  }
  // Yalnız 4.93 denemesinde yazılmış ayrı liste; canlıdaki eski sekme buraya yazmaz
  const bk = anahtar(kim, farm, 'bozuk'), ham = localStorage.getItem(bk);
  if (ham !== null && eskiBozuk(ham).every((x) => bozukAyir(kim, farm, x))) kaldir(bk);
}
function eskiBozuk(ham: string | null): string[] {
  if (ham === null) return [];
  try { const L = JSON.parse(ham); if (Array.isArray(L)) return L.map(String); } catch { /* tek parça saklanır */ }
  return [ham];
}

/** Bütün kayıtlar, giriş sırasıyla. null: telefonun deposu okunamıyor */
function oku(kim: string, farm: string): Bekleyen[] | null {
  if (!kim || !farm) return [];
  const k = anahtar(kim, farm);
  try {
    eskiyiTasi(kim, farm);
    const L: Bekleyen[] = [], no = new Set<string>();
    const ekle = (x: Bekleyen, d: Durum) => {
      if (no.has(x.id)) return;
      no.add(x.id);
      L.push(coz({ ...x, neden: d.neden ?? x.neden, sorulan: d.sorulan, g: d.onay?.length ? { ...x.g, onay: [...(x.g.onay ?? []), ...d.onay] } : x.g } as Bekleyen));
    };
    for (const a of anahtarlar(k + '#')) {
      const ham = localStorage.getItem(a);
      if (ham === null || ham === BITTI) continue; // silindi ya da gönderildi
      if (bittiMi(a)) { yazDenetle(a, BITTI); continue; } // başka sekme, bittikten sonra eski listeden yeniden kopyalamış
      let j: unknown = null;
      try { j = JSON.parse(ham); } catch { /* bozuk */ }
      if (gecerli(j) && a === `${k}#${j.id}`) ekle(j, durumOku(`${k}@${j.id}`));
      else if (bozukAyir(kim, farm, ham)) kaldir(a);
    }
    const e = eskiOku(kim, farm).L.filter((x) => !bittiMi(`${k}#${x.id}`)); // kopyalanamadıysa (yer yok) yerinden okunur
    e.forEach((x) => ekle(x, durumOku(`${k}@${x.id}`)));
    // Kaydı silinmiş durum satırları temizlenir (kopyalanmakta olanınki değil: durum kayıttan önce yazılır)
    anahtarlar(k + '@').forEach((a) => { const id = a.slice(k.length + 1); if (bittiMi(`${k}#${id}`) || (localStorage.getItem(`${k}#${id}`) === null && !e.some((x) => x.id === id))) kaldir(a); });
    return L.sort((a, b) => a.zaman - b.zaman || (a.id < b.id ? -1 : 1));
  } catch { return null; }
}
const sorunluMu = (b: Bekleyen): b is Sorunlu => !!b.neden;
export const bekleyenler = (kim: string, farm: string): Bekleyen[] => (oku(kim, farm) ?? []).filter((x) => !sorunluMu(x));
export const sorunlular = (kim: string, farm: string): Sorunlu[] => (oku(kim, farm) ?? []).filter(sorunluMu);
/** Yer olmadığı için ayrı yere taşınamamış okunamayan kayıtlar (kendi anahtarında duranlar) */
const yerindeBozuk = (k: string) => anahtarlar(k + '#').map((a) => [a, localStorage.getItem(a)] as const).filter(([a, ham]) => {
  if (ham === null || bittiMi(a)) return false;
  try { const j: unknown = JSON.parse(ham); return !gecerli(j) || a !== `${k}#${j.id}`; } catch { return true; }
}) as [string, string][];
/** Okunamayan kayıtların ham metinleri: ayrılmış olanlar ve yer olmadığı için yerinde kalanlar */
export function okunamayanlar(kim: string, farm: string): string[] {
  const k = anahtar(kim, farm, 'bozuk');
  try {
    return [...new Set([...anahtarlar(k + '#').filter((a) => !bittiMi(a)).map((a) => localStorage.getItem(a)), ...eskiBozuk(localStorage.getItem(k)), ...eskiOku(kim, farm).kotu.filter((x) => !bittiMi(`${k}#${ozet(x)}`)), ...yerindeBozuk(anahtar(kim, farm)).map((x) => x[1])])].filter((x): x is string => x !== null);
  } catch { return []; }
}

/** Gönderilmiş ya da silinmiş ama telefonda yer olmadığı için kapatılması tamamlanmamış kayıt sayısı: yalnız 5.0–5.2'den kalanlar */
export function tamamlanmayanSayisi(kim: string, farm: string): number { try { return yarimKalan(kim, farm).length; } catch { return 0; } }

/** Ekrandaki sayaçlar için: bu kullanıcı ve işletmenin bekleyen ve bakılması gereken kayıt sayıları */
export function bekleyenSayisiniGuncelle(kim: string, farm: string) {
  const L = oku(kim, farm) ?? [], s = L.filter(sorunluMu).length;
  bekleyenAyarla(L.length - s);
  sorunluAyarla(s + okunamayanlar(kim, farm).length + tamamlanmayanSayisi(kim, farm));
}
const sonra = (kim: string, farm: string, tamam: boolean) => { bekleyenSayisiniGuncelle(kim, farm); return tamam; };
/** Kaydın durumunu yazar. Kayıt bu arada silindiyse silinmiş kalır: durum satırı tek başına kayıt sayılmaz */
const durumYaz = (kim: string, farm: string, id: string, d: Durum): boolean => sonra(kim, farm, yazDenetle(`${anahtar(kim, farm)}@${id}`, JSON.stringify(d)));
function cikar(kim: string, farm: string, id: string): boolean {
  const k = anahtar(kim, farm);
  if (oku(kim, farm) === null) return sonra(kim, farm, false);
  // Eski liste varken "bitti" işareti şarttır; yazılamazsa kayıt görünür kalır (eski liste geri yazılmaz: eski sekmenin az önce eklediğini silebilir)
  try {
    if (!eskiVar(kim, farm)) return sonra(kim, farm, kaldir(`${k}#${id}`, `${k}@${id}`));
    return sonra(kim, farm, bitmisYap(`${k}#${id}`, eskiOku(kim, farm).L.some((x) => x.id === id)) && kaldir(`${k}@${id}`));
  } catch { return sonra(kim, farm, false); }
}
const yeniId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
let sonZaman = 0;
/** true ancak kayıt telefona yazılıp geri okunabildiyse döner; başka sekmelerin aynı anda eklediği kayıtlara dokunmaz */
export function bekleyenEkle(kim: string, farm: string, op: BekleyenIslem): boolean {
  if (!kim || !farm) return false;
  const id = yeniId();
  sonZaman = Math.max(Date.now(), sonZaman + 1); // aynı anda girilenler de giriş sırasıyla gönderilir
  return sonra(kim, farm, yazDenetle(`${anahtar(kim, farm)}#${id}`, JSON.stringify({ ...op, id, zaman: sonZaman })));
}

/**
 * Sorunlu kaydı yeniden sıraya koyar. onayla: kullanıcı ekrandaki çakışma satırlarını gördü ve "Benimkini yaz" dedi; yalnız o
 * değişiklikler onaylanır. Kayıtlı değer bu arada yeniden değiştiyse kayıt geri döner ve yeni değerle tekrar sorulur (Sürüm 4.93).
 */
export function sorunluGonder(kim: string, farm: string, id: string, onayla: boolean): boolean {
  const x = sorunlular(kim, farm).find((y) => y.id === id);
  return !!x && durumYaz(kim, farm, id, { onay: [...(x.g.onay ?? []), ...(onayla ? x.sorulan ?? [] : [])] });
}
/** Öteki sekmenin az önce yazdığı da görülsün: sahiplik alınınca ortak depo kısa bir aradan sonra okunur */
const yayilsin = () => new Promise<void>((c) => setTimeout(c, 40));
/** gonderiliyor: istek yolda, silinmedi. yok: başka sekme bu arada göndermiş ya da silmiş. silinemedi: telefonda yer yok, kayıt duruyor. sahipsiz: başka sekmenin göndermediği bilinemiyor, kayıt duruyor */
export type SilmeSonucu = 'silindi' | 'gonderiliyor' | 'yok' | 'silinemedi' | 'sahipsiz';
/** zorla: ortak karar verilemiyor ama kullanıcı başka Agrovia penceresi açık olmadığını onayladı */
export async function sorunluSil(kim: string, farm: string, id: string, zorla = false): Promise<SilmeSonucu> {
  const sil = async (): Promise<SilmeSonucu> => {
    await yayilsin();
    const L = oku(kim, farm);
    if (L && !L.some((x) => x.id === id)) { bekleyenSayisiniGuncelle(kim, farm); return 'yok'; }
    return L && cikar(kim, farm, id) ? 'silindi' : 'silinemedi';
  };
  const r = await sahiplen(`${anahtar(kim, farm)}#${id}`, sil, zorla);
  return r.durum === 'bizde' ? r.sonuc : r.durum === 'mesgul' ? 'gonderiliyor' : 'sahipsiz'; // bu sekmede alınamaması ötekinin göndermediğini göstermez
}
export function okunamayanSil(kim: string, farm: string, metin: string): boolean {
  const k = anahtar(kim, farm, 'bozuk');
  try {
    oku(kim, farm);
    const L = anahtarlar(k + '#').filter((a) => localStorage.getItem(a) === metin), yer = yerindeBozuk(anahtar(kim, farm)).filter((x) => x[1] === metin).map((x) => x[0]);
    const tamam = eskiVar(kim, farm) ? L.every((a) => bitmisYap(a, eskiOku(kim, farm).kotu.includes(metin))) && kaldir(...yer) : kaldir(...L, ...yer);
    return sonra(kim, farm, tamam && !okunamayanlar(kim, farm).includes(metin));
  } catch { return sonra(kim, farm, false); }
}

/** Bir işlemi yalnız bellekteki veriye uygular (sunucuya gitmez). Geçersizse hata mesajı döner. */
export async function yereldeUygula(v: Veri, op: BekleyenIslem): Promise<{ veri: Veri; hata: string | null }> {
  let cur = v;
  const y = yazici(v, (x) => { cur = typeof x === 'function' ? x(cur) : x; }, async () => undefined, null);
  const hata = op.tur === 'sut' ? await y.sutKaydet(op.g) : await y.inekSutKaydet(op.g);
  return { veri: hata ? v : cur, hata };
}
/** Sunucudan gelen veriye henüz gönderilmemiş kayıtlar eklenir (ekranda kaybolmasınlar). Uygulanamayan kayıt ötekileri durdurmaz. */
export async function bekleyenleriUygula(v: Veri, L: Bekleyen[]): Promise<Veri> {
  let cur = v;
  for (const op of L) try { cur = (await yereldeUygula(cur, op)).veri; } catch { /* gönderilirken nedeniyle birlikte ayrılır */ }
  return cur;
}

let gonderimde = false;
/** Bu sayfa açıkken sunucuya yazılmış ama telefonun sırasından çıkarılamamış kayıtlar */
const yazilan = new Set<string>();
const CIKARILAMADI = 'Telefonda yer yok: gönderilen kayıt telefondaki sıradan çıkarılamadı. Yeniden girmeyin; telefonda yer açın.';
export const YER_YOK = 'Telefonda yer yok: bekleyen süt kaydı gönderilmedi, telefonda duruyor. Yeniden girmeyin; telefonda yer açın, kendiliğinden gönderilir.';
export const SAHIP_YOK = 'Bekleyen süt kaydı gönderilmedi, telefonda duruyor: tarayıcı aynı kaydın iki kez gitmesini önleyecek kilidi vermedi. Yeniden girmeyin; uygulamayı kapatıp açın, sürerse tarayıcıyı güncelleyin.';
/**
 * Bekleyenleri sırayla gönderir. Her işlem sunucudaki güncel veriyle yeniden hesaplanır (aynı günün başka sağımı başka
 * telefondan girilmiş olabilir). İnternet yine giderse kalanlar bekler. Sunucunun reddettiği kayıt
 * silinmez: nedeniyle işaretlenir, sıradakiler gönderilmeye devam eder (Sürüm 4.92).
 */
export async function bekleyenleriGonder(kim: string, farm: string, getir: () => Promise<Veri>, zorla = false): Promise<{ gonderilen: number; hatalar: string[]; kaldi: number } | null> {
  if (gonderimde || !bekleyenler(kim, farm).length) return null;
  gonderimde = true;
  let gonderilen = 0;
  const hatalar: string[] = [];
  try {
    let v0: Veri | null = null; // sunucu verisi ancak sahiplik alınınca istenir (Sürüm 5.5)
    /** Sahipliği alınmış tek kayıt. false: sıra durur */
    const birini = async (id: string, no: string, hala: Hala): Promise<boolean> => {
      // Sunucuya yazıldı ama telefonun sırasından çıkarılamadı (yer yok): yeniden GÖNDERİLMEZ, yalnız çıkarılması yeniden denenir (Sürüm 5.1)
      if (yazilan.has(no)) { if (cikar(kim, farm, id)) yazilan.delete(no); else hatalar.push(CIKARILAMADI); return true; }
      let v = v0 ??= await getir();
      // Veri beklenirken sekme donmuş, sahiplik başkasına geçmiş olabilir: yazmadan hemen önce yeniden sorulur (Sürüm 5.5)
      if (!await hala()) return true;
      // Sıra bu arada değişmiş olabilir (başka sekme gönderdi ya da kullanıcı sildi): sahiplik alındıktan sonra yeniden okunur
      await yayilsin();
      const op = bekleyenler(kim, farm).find((x) => x.id === id);
      if (!op) return true;
      if (v.isletme.id !== farm) { hatalar.push('İşletme değişti. Bekleyen kayıtlar eski işletmede saklandı.'); return false; }
      if (v.benId !== kim) { hatalar.push('Oturum değişti. Bekleyen kayıtlar önceki kullanıcı için saklandı.'); return false; }
      // Eski listedeki kaydın bitişi ancak işaretle anlaşılır: yeri şimdiden ayrılamıyorsa gönderilmez. Yeni kayıtta kendi anahtarının kalkması yeter
      if (eskiOku(kim, farm).L.some((x) => x.id === id) && !yazDenetle(yerTutan(no), '1')) { hatalar.push(YER_YOK); return false; }
      const y = yazici(v, () => undefined, async () => { v = v0 = await getir(); });
      let r: string | null, sorulan: string[] = [];
      const ek = { sorulan: (S: string[]) => { sorulan = S; } };
      try { r = op.tur === 'sut' ? await y.sutKaydet({ ...op.g, ...ek }) : await y.inekSutKaydet({ ...op.g, ...ek }); } catch { r = 'Bu kayıt işlenemedi. Günü açıp yeniden girin.'; }
      kaldir(yerTutan(no));
      if (r === AG_MESAJI) return false;
      if (r) {
        hatalar.push(r); // işaretlenemezse sırada kalır, bir sonraki bağlantıda yeniden denenir
        durumYaz(kim, farm, id, { neden: r, sorulan, onay: op.g.onay });
      } else if (!cikar(kim, farm, id)) { yazilan.add(no); hatalar.push(CIKARILAMADI); } else gonderilen++;
      return true;
    };
    for (const { id } of bekleyenler(kim, farm)) {
      const no = `${anahtar(kim, farm)}#${id}`, s = await sahiplen(no, (hala) => birini(id, no, hala), zorla);
      if (s.durum === 'mesgul') continue; // başka sekme şu an gönderiyor ya da siliyor
      if (s.durum === 'yok') { hatalar.push(SAHIP_YOK); break; }
      if (!s.sonuc) break;
    }
  } catch { /* internet yine gitti: kalanlar bekler */ }
  finally { gonderimde = false; }
  return { gonderilen, hatalar, kaldi: bekleyenler(kim, farm).length };
}
