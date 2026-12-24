/**
 * Bir para kaydının iki kez yazılmasını önler (Sürüm 4.92; 4.93'te yeniden yazıldı, 4.97'de iki sekme ve doğrulanamayan cevaplar eklendi).
 * İnternet, sunucu kaydı yazdıktan sonra ama cevap gelmeden koparsa kullanıcı "olmadı" sanıp yeniden kaydeder. Bu yüzden:
 *  - Her kayıt bir işlem numarasıyla gider; numara istekten ÖNCE telefona yazılır, ancak kesin cevap gelince silinir.
 *  - Sonucu bilinmeyen numara varken yeni kayıt gönderilmez: önce sunucuya o numara sorulur ve numara kapatılır (78. dosya).
 *    Yazılmamışsa geç kalan eski istek artık yazamaz; yeni kayıt, sunucunun o numaraya bağladığı TEK halef numarayla gider. İki sekme aynı eski
 *    numarayı sorarsa ikisi de aynı halefi alır: aynı ödeme bir kez yazılır, farklıysa ikincisi kullanıcıya sorulur.
 *    Yazılmışsa karar kullanıcınındır (OncekiKayit).
 *  - Yazılan kaydın izi silinmez; AYNI anahtarın üstüne "bitti" yazılır (arada izin olmadığı an yoktur) ve 10 dakika durur. "Bitti"
 *    yazılamazsa eski "sonucu bilinmiyor" izi kalır. Aynı form başka sekmede de açıksa orada Kaydet'e basılınca önce sorulur: yeniden
 *    gönderilmiş kayıtta her zaman, ilk denemede yazılmışta yalnız içerik aynıysa. Aynı sekmede bilerek girilen ikinci kayıt sorulmaz (4.98).
 *  - Cevap doğrulanamıyorsa (boş, eksik, beklenmeyen) ya da telefondaki izler okunamıyorsa "yazılmadı" sayılmaz; durulur ve sorulur.
 *  - İçeriğe bakılmaz: tarih, üye sırası ya da açıklama değişse de, aradan günler geçse de önceki deneme sorulur.
 *  - İki sekme aynı anda İLK KEZ gönderirse ikisi de öncekinin izini göremezdi (5.1): kayıtlar tarayıcı kilidiyle (Web Locks) sıraya girer. Kilit
 *    yoksa iz yazıldıktan sonra yeniden bakılır; başka sekmenin yeni izi görülürse bu kayıt gönderilmez. İz telefona yazılamıyorsa önce sorulur.
 *  - Sürüm 5.2: son söz veritabanınındır (82. dosya): aynı yöneticinin aynı içerikli kaydı başka numarayla az önce yazılmışsa ikincisi yazılmaz,
 *    kullanıcıya sorulur. Tarayıcı kilidi yoksa ve o dosya da çalıştırılmamışsa kayıt GÖNDERİLMEZ, önce kullanıcıya sorulur.
 *  - Sürüm 5.3: uyarıyı GÖRMEK onay değildir. "Vazgeç" (ya da pencereyi kapatmak) hiçbir izin bırakmaz: aynı kayıt yeniden kaydedilirse yeniden
 *    sorulur. "Evet, yeni kayıt" yalnız sorulan içeriğin tek gönderimi içindir; gönderim bitince, reddedilince ya da bağlantı kopunca harcanır.
 *    Sorulmadan geçen tek şey, bu sekmenin kendi yazdığı kaydın ardından bilerek girilen ikinci kayıttır.
 *  - Numaralar kullanıcıya ve kooperatife özeldir. Her numara kendi anahtarındadır (iki sekme birbirininkini ezmez). Telefonda üye adı ve tutar tutulmaz.
 */
const K = 'agrovia_islem_';
/** numarasiz: işlem numarası tanımayan eski işlevle gönderildi, sonucu sunucudan öğrenilemez */
export interface Islem { id: string; zaman: number; tanim: string; numarasiz?: boolean; /** yazıldığı an */ bitti?: number; /** ilk denemede yazıldı: yalnız bu özetle aynı içerik sorulur */ ozet?: string }
const BITTI_SURESI = 10 * 60_000;

/** crypto.randomUUID yalnız https'te vardır; getRandomValues her yerde */
export function uuid(): string {
  const x = crypto.getRandomValues(new Uint8Array(16));
  x[6] = (x[6] & 15) | 64; x[8] = (x[8] & 63) | 128;
  const h = [...x].map((n) => n.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

// Telefonun belleği kapalıysa sayfa açık kaldığı sürece buradaki kopya kullanılır
const bellek = new Map<string, Islem[]>();
const biten = new Set<string>();
/** Bu sekmenin kendi yazdığı kayıtlar: ardından bilerek girilen aynı kayıt sorulmaz */
const yazdigim = new Set<string>();
/** Kullanıcının "evet, yeni kayıt" dediği uyarılar: yalnız o içeriğin TEK gönderimi içindir, gönderim başlarken harcanır */
interface Izin { icerik: string; ids: Set<string> }
const izinler = new Map<string, Izin>();
/** Yazıldığı bu sekmede söylenmiş kayıtlar, hangi içerik için sorulduğuyla: aynı içerik yeniden sorulur, başkası bir daha sorulmaz */
const sorulan = new Map<string, Set<string>>();
const OKUNAMADI = 'okunamadi', SIRASIZ = 'sirasiz';
export const NUMARA = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
/** Bozulmuş iz sunucuya sorulamaz: sessizce atılmaz, "sonucu bilinmiyor" diye kullanıcıya sorulur; yeni ödemeyi de kilitlemez */
function duzelt(x: unknown): Islem {
  const i = (x && typeof x === 'object' ? x : {}) as Partial<Islem>;
  const tanim = typeof i.tanim === 'string' && i.tanim ? i.tanim : 'Ayrıntısı okunamayan kayıt', zaman = Number.isFinite(i.zaman) ? i.zaman! : 0;
  if (typeof i.id === 'string' && i.id.startsWith('bozuk:')) return { id: i.id, zaman, tanim, numarasiz: true };
  return typeof i.id === 'string' && NUMARA.test(i.id) ? { id: i.id, zaman, tanim, ...(i.numarasiz ? { numarasiz: true } : {}), ...(Number.isFinite(i.bitti) ? { bitti: i.bitti } : {}), ...(typeof i.ozet === 'string' ? { ozet: i.ozet } : {}) } : { id: `bozuk:${JSON.stringify(x)}`, zaman, tanim, numarasiz: true };
}
const coz = (ham: string): Islem[] => { try { const j: unknown = JSON.parse(ham); return Array.isArray(j) ? j.map(duzelt) : [duzelt(j)]; } catch { return [duzelt(ham)]; } };
function yazIz(k: string, i: Islem): boolean {
  try { const s = JSON.stringify(i); localStorage.setItem(`${k}#${i.id}`, s); return localStorage.getItem(`${k}#${i.id}`) === s; } catch { return false; }
}
/** okundu=false: telefondaki izler okunamadı; "iz yok" demek değildir */
function oku(k: string, gizli: (id: string) => boolean = (id) => biten.has(id)): { L: Islem[]; okundu: boolean } {
  let L: Islem[] = [], okundu = true;
  const eskiyen: string[] = [];
  try {
    // 4.93 deneme sürümünün tek listesi numara numara ayrılır
    const eski = localStorage.getItem(k);
    if (eski !== null) { L = coz(eski); if (L.filter((x) => !biten.has(x.id)).every((x) => yazIz(k, x)) && localStorage.getItem(k) === eski) localStorage.removeItem(k); }
    for (let n = 0; n < localStorage.length; n++) {
      const a = localStorage.key(n);
      const ham = a?.startsWith(k + '#') ? localStorage.getItem(a) : null;
      if (ham === null) continue;
      const no = a!.slice(k.length + 1), i = coz(ham)[0];
      if (i?.id === no && i.bitti && Math.abs(Date.now() - i.bitti) > BITTI_SURESI) { eskiyen.push(a!); continue; }
      L.push(i?.id === no ? i : NUMARA.test(no) ? { id: no, zaman: 0, tanim: 'Ayrıntısı okunamayan kayıt' } : { ...duzelt(ham), id: no, numarasiz: true });
    }
    eskiyen.forEach((a) => localStorage.removeItem(a));
  } catch { okundu = false; }
  const m = new Map([...L, ...(bellek.get(k) ?? [])].map((x) => [x.id, x])); // aynı numarada bellekteki geçerlidir
  return { L: [...m.values()].filter((x) => !gizli(x.id)).sort((a, b) => a.zaman - b.zaman || (a.id < b.id ? -1 : 1)), okundu };
}
function ekle(k: string, i: Islem): boolean {
  const kalici = yazIz(k, i);
  bellek.set(k, [...(bellek.get(k) ?? []).filter((x) => x.id !== i.id), ...(kalici ? [] : [{ ...i }])]);
  return kalici;
}
function sil(k: string, id: string) {
  biten.add(id);
  bellek.set(k, (bellek.get(k) ?? []).filter((x) => x.id !== id));
  try { localStorage.removeItem(`${k}#${id}`); } catch { /* bu sayfada bir daha sorulmaz */ }
}

/** Kayıt yazıldı: iz aynı anahtarda "bitti" olur, önce silinmez. Yazılamazsa eski iz kalır; başka sekme yine sorar. Bu sekmede bir daha sorulmaz */
function bitir(k: string, i: Islem): boolean {
  const tamam = yazIz(k, { ...i, bitti: Date.now() });
  biten.add(i.id); yazdigim.add(i.id);
  bellek.set(k, (bellek.get(k) ?? []).filter((x) => x.id !== i.id));
  return tamam;
}
/** İçeriğin özeti; işlem numarasıyla karıştırılır. Yalnız "aynısı mı" karşılaştırması içindir: telefonda üye ve tutar yazmaz */
function ozetle(id: string, icerik: string): string {
  let a = 5381, b = 52711;
  for (const c of id + icerik) { const n = c.codePointAt(0)!; a = Math.imul(a, 33) ^ n; b = Math.imul(b, 31) + n | 0; }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}

/**
 * Sunucudan kesin cevap geldi mi? Yalnız isteğin reddedildiğini söyleyen 4xx kesindir (veritabanının kendi reddi de 4xx gelir, işlem geri
 * alınmıştır). HTTP durumu hata kodundan önce gelir: 504 ile gelen "50400" ya da 408 ile gelen "PGRST…" kesin değildir (Sürüm 4.97).
 * Diğer her şey (5xx, zaman aşımı, yarım cevap, kopan bağlantı, durumu bilinmeyen) belirsizdir: kayıt yazılmış olabilir.
 */
export function sonucKesinMi(e: unknown): boolean {
  const x = (e ?? {}) as { code?: unknown; status?: unknown }, kod = String(x.code ?? ''), durum = Number(x.status) || 0;
  if (/^(08|57P)/.test(kod) || kod === '40003' || /^PGRST0/.test(kod)) return false; // veritabanı bağlantısı koptu
  return durum >= 400 && durum < 500 && durum !== 408 && durum !== 499;
}
export const sonucBelirsizMi = (e: unknown): boolean => (e as { belirsiz?: boolean } | null)?.belirsiz === true;
export const BELIRSIZ_MESAJ = 'Bağlantı koptu; kayıt yazılmış olabilir. Önce üyenin hesabına bakın. Orada yoksa yeniden kaydedin; önceki deneme önce sunucuya sorulur.';
const HATIRLANMAZ = ' Bu tarayıcı kaydı hatırlayamıyor; sayfayı kapatmadan önce hesabı kontrol edin.';

/** Önceki denemenin durumu: yazılmış ya da öğrenilemiyor. Yeni kayıt GÖNDERİLMEDİ. Kullanıcı "evet, yeni kayıt" derse onayla(), vazgeçerse
 *  vazgec() çağrılır; ikisi de çağrılmazsa izin yoktur, bir sonraki kayıtta yeniden sorulur. */
export class OncekiKayit extends Error {
  constructor(public yazilmis: Islem[], public bilinmeyen: Islem[], public onayla: () => void, public vazgec: () => void) { super('Önceki kayıt'); }
}
/** Numarayı sorar ve kapatır. 'yok': yazılmamış, artık yazılamaz; yeni kayıt `halef` numarasıyla gider. 'bilinmiyor': sunucuda bu işlev yok.
 *  Bağlantı hatasında ya da cevap doğrulanamazsa fırlatır */
export type IslemSonucu = { durum: 'yazilmis' } | { durum: 'yok'; halef: string } | { durum: 'bilinmiyor' };
export type IslemSor = (id: string) => Promise<IslemSonucu>;
/** Sunucu yazmadı: aynı içerik az önce başka numarayla yazılmış (82. dosya) */
export class BenzerKayit extends Error { constructor(public islem: string, public yazildigi: number) { super('Aynı kayıt az önce yazılmış'); } }
/** Hiçbir şey gönderilmedi: ne tarayıcı ne sunucu iki sekmeyi sıraya koyabiliyor */
export class SirayaKonamaz extends Error { constructor() { super('Kayıtlar sıraya konamıyor'); } }
/** sirali: aynı anda başka sekmeden gönderilemez (ya da kullanıcı soruldu ve onayladı). bilinen: bu ekranın yazdığı ya da kullanıcının bu gönderim için onayladığı numaralar */
export interface GonderBilgi { numarasizGonderiliyor: () => void; sirali: boolean; bilinen: string[] }
/** gonder: numara başka bir kayıtta kullanılmış ya da kapatılmışsa hataya numaraDolu=true ekler; yazılmadığı kesinse BenzerKayit ya da SirayaKonamaz fırlatır */
type Gonder<T> = (islem: string, b: GonderBilgi) => Promise<T>;

const BASKA_SEKME = 'Bu kayıt başka bir sekmeden de gönderiliyor. Öteki sekmeyi kapatıp yeniden deneyin; bu kayıt gönderilmedi.';
const KILIT_BEKLE = 30_000;
/** Aynı yöneticinin para kayıtlarını bütün sekmelerde sıraya koyar. Kilit kullanılamıyorsa is(false) */
async function sirayla<T>(ad: string, is: (kilitli: boolean) => Promise<T>): Promise<T> {
  const kilitler = globalThis.navigator?.locks;
  if (!kilitler?.request) return is(false);
  const dur = new AbortController(), z = setTimeout(() => dur.abort(), KILIT_BEKLE);
  let alindi = false;
  try {
    return await (kilitler.request(ad, { signal: dur.signal }, () => { alindi = true; clearTimeout(z); return is(true); }) as Promise<T>);
  } catch (e) {
    if (alindi) throw e;
    if (dur.signal.aborted) throw Object.assign(new Error(BASKA_SEKME), { code: 'P0001' });
    return is(false); // tarayıcı kilide izin vermiyor
  } finally { clearTimeout(z); }
}

export async function tekSefer<T>(sahip: { kim: string; koop: string }, tanim: string, sor: IslemSor, gonder: Gonder<T>, icerik = tanim): Promise<T> {
  const k = `${K}${sahip.kim}_${sahip.koop}`, z = izinler.get(k);
  izinler.delete(k); // onay burada harcanır: sonuç ne olursa olsun ikinci bir kayda geçmez
  // Sırada beklerken biten kayıtlar (Kaydet'e iki kez basılması dahil) bu sekmenin de olsa sorulur; yalnız önceden bilinenler sorulmaz
  const bilinen = new Set(biten);
  return sirayla(k, (kilitli) => gonderTek(k, kilitli, (id) => bilinen.has(id) && biten.has(id), tanim, sor, gonder, icerik, z?.icerik === icerik ? z.ids : new Set()));
}

async function gonderTek<T>(k: string, kilitli: boolean, gizli: (id: string) => boolean, tanim: string, sor: IslemSor, gonder: Gonder<T>, icerik: string, onayli: Set<string>): Promise<T> {
  const sorDenetle = async (i: Islem): Promise<IslemSonucu> => {
    try { return i.numarasiz ? { durum: 'bilinmiyor' } : await sor(i.id); } catch (e) {
      if (sonucKesinMi(e)) throw e;
      throw Object.assign(new Error('Önceki kaydınızın sonucu sunucudan öğrenilemedi. Çift kayıt olmasın diye bu kayıt gönderilmedi; bağlantı düzelince yeniden deneyin.'), { code: 'P0001' });
    }
  };
  /** Yazıldığı söylenen kayıt telefonda "bitti" diye durur (silinmez, izin sayılmaz); bilinmeyenin izi olduğu gibi kalır */
  const goruldu = (L: Islem[]) => L.forEach((i) => { sorulan.set(i.id, new Set([...(sorulan.get(i.id) ?? []), ozetle(i.id, icerik)])); ekle(k, i.bitti ? i : { ...i, bitti: Date.now() }); });
  const onceki = (yazilmis: Islem[], bilinmeyen: Islem[]) => new OncekiKayit(yazilmis, bilinmeyen,
    () => { goruldu(yazilmis); izinler.set(k, { icerik, ids: new Set([...onayli, ...yazilmis.map((i) => i.id), ...bilinmeyen.map((i) => i.id)]) }); },
    () => { goruldu(yazilmis); izinler.delete(k); yazilmis.forEach((i) => { biten.delete(i.id); yazdigim.delete(i.id); }); }); // kendi yazdığı da olsa vazgeçilen kayıt yeniden sorulur
  const { L, okundu } = oku(k, gizli), izler = new Set(L.map((x) => x.id)), izinli = onayli.has(OKUNAMADI), yazilmis: Islem[] = [], bilinmeyen: Islem[] = [], onaylanan: Islem[] = [];
  let kapanan: Islem[] = [], halef: string | null = null;
  if (!okundu && !izinli) bilinmeyen.push({ id: OKUNAMADI, zaman: 0, tanim: 'telefondaki kayıt izleri okunamadı', numarasiz: true });
  for (const i of L) {
    if (onayli.has(i.id)) { if (!i.bitti) onaylanan.push(i); continue; }
    const o = ozetle(i.id, icerik), once = sorulan.get(i.id);
    if (i.bitti) { if (i.ozet === o || (once ? once.has(o) : !i.ozet)) yazilmis.push(i); continue; }
    const s = await sorDenetle(i);
    if (s.durum === 'yazilmis') yazilmis.push(i);
    else if (s.durum === 'bilinmiyor') bilinmeyen.push(i);
    else { halef ??= s.halef; kapanan.push(i); } // en eskisinin halefi: aynı izleri gören sekmeler aynı numarayı seçer
  }
  if (yazilmis.length || bilinmeyen.length) throw onceki(yazilmis, bilinmeyen);
  for (let tur = 0; tur < 5; tur++) {
    const i: Islem = { id: halef ?? uuid(), zaman: Date.now(), tanim };
    biten.delete(i.id);
    let kalici = ekle(k, i); // istekten önce: sayfa bu sırada kapansa da numara kalır
    if (!kalici && !halef && !izinli) { // başka sekme bu kaydı göremeyecek: çift ödeme olmasın diye önce kullanıcıya sorulur
      sil(k, i.id);
      throw onceki([], [{ id: OKUNAMADI, zaman: 0, tanim: 'telefonda yer olmadığı için kayıt izi tutulamıyor; aynı kayıt başka sekmeden girilmiş olabilir', numarasiz: true }]);
    }
    const son = kilitli ? null : oku(k);
    if (son && !son.okundu && !izinli) { // iz yazıldı ama öteki sekmenin izi okunamıyor: "başka kayıt yok" denemez (Sürüm 5.2)
      if (!halef) sil(k, i.id);
      throw onceki([], [{ id: OKUNAMADI, zaman: 0, tanim: 'telefondaki kayıt izleri okunamadı', numarasiz: true }]);
    }
    if (son?.L.some((x) => x.id !== i.id && !izler.has(x.id) && (!x.bitti || !x.ozet || x.ozet === ozetle(x.id, icerik)))) {
      if (!halef) sil(k, i.id);
      throw Object.assign(new Error(BASKA_SEKME), { code: 'P0001' });
    }
    if (kalici) kapanan.forEach((x) => sil(k, x.id)); // ancak yeni numara telefona yazıldıysa; yazılamadıysa eskisi durur (sunucu aynı halefi verir)
    try {
      const r = await gonder(i.id, { numarasizGonderiliyor: () => { i.numarasiz = true; kalici = ekle(k, i); }, sirali: kilitli || onayli.has(SIRASIZ),
        bilinen: [...[...yazdigim].filter(gizli), ...onayli].filter((x) => NUMARA.test(x)).slice(-500) });
      onaylanan.forEach((x) => sil(k, x.id)); // sonucu öğrenilemeyen eski iz, ancak onaylanan kayıt yazılınca kalkar
      if (!halef) i.ozet = ozetle(i.id, icerik);
      if (bitir(k, i)) kapanan.forEach((x) => sil(k, x.id)); else kapanan.forEach((x) => biten.add(x.id));
      return r;
    } catch (e) {
      if (e instanceof BenzerKayit || e instanceof SirayaKonamaz) { // yazılmadığı kesin; karar kullanıcının
        if (!halef) sil(k, i.id);
        throw e instanceof BenzerKayit ? onceki([{ id: e.islem, zaman: e.yazildigi, tanim, bitti: Date.now(), ozet: ozetle(e.islem, icerik) }], [])
          : onceki([], [{ id: SIRASIZ, zaman: 0, tanim: 'bu tarayıcı açık sekmeleri sıraya koyamıyor; aynı kayıt başka sekmeden de gönderiliyor olabilir', numarasiz: true }]);
      }
      if (!sonucKesinMi(e)) throw Object.assign(new Error(BELIRSIZ_MESAJ + (kalici ? '' : HATIRLANMAZ)), { code: 'P0001', belirsiz: true });
      if (!(e as { numaraDolu?: boolean }).numaraDolu) {
        if (!halef) sil(k, i.id); // halefi başka sekme de kullanıyor olabilir: iz kalır, bir sonraki kayıtta sorulur
        throw e;
      }
      // İstek yoldayken başka sekme numarayı kapatmış ya da halefi başka içerikle kullanmış
      const s = await sorDenetle(i);
      if (s.durum !== 'yok') throw onceki(s.durum === 'yazilmis' ? [i] : [], s.durum === 'bilinmiyor' ? [i] : []);
      kapanan = [i]; halef = s.halef;
    }
  }
  throw Object.assign(new Error(BASKA_SEKME), { code: 'P0001' });
}
