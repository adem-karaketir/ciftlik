/**
 * Süt kayıtlarının birleştirilmesi (Sürüm 4.92). Aynı günü iki telefon doldurduğunda (ya da biri internetsizken) kimsenin
 * kaydı sessizce kaybolmasın diye her kayıt, formun AÇILIRKEN gösterdiği değerlerle (`onceki`) birlikte gelir:
 *  - Kullanıcının dokunmadığı alan sunucudaki (ekrandaki) güncel değerinde kalır; boş kutu "sil" demek değildir.
 *  - Yalnız kullanıcının değiştirdiği alan yazılır.
 *  - Aynı alanı iki kişi farklı değiştirdiyse kayıt yazılmaz, çakışma satırı olarak döner; karar kullanıcınındır (`onay`).
 *  - Onay, kullanıcının GÖRDÜĞÜ değişikliktir. Sürüm 4.97: ekrandaki metin değil, yapılı kimliktir (hayvan, alan, yerine geçilecek
 *    kayıtlı değerler, yazılacak değerler; işletme, gün ve sağım yazSut'ta eklenir). Bunlardan biri değişirse eski onay geçmez, yeniden
 *    sorulur; ilgisiz bir alanın (ör. not) değişmesi onayı bozmaz.
 * Bütün yazma yolları (sunucu, internetsiz ekran, deneme modu) bu dosyayı kullanır.
 */
import { fmtD, isoD, r1, sutYaz } from '../lib/format';
import type { InekSut, Sagim } from './inekSut';
import type { SutGun } from './types';

/** Günün tanka gitmeyen süt, onay ve not alanları */
export interface AyrimAlanlari { buzagi: number; harici: number; dokulen: number; ilacliOnay: boolean; not: string }
/** Formun açılırken gösterdiği gün kaydı; o gün kayıt yoksa null */
export interface SutOnceki extends AyrimAlanlari { sabah: number | null; aksam: number | null; toplam: number; ilacli: number; tek: boolean }
/** Birleştirilecek gün değerleri (SutGirdi bunu karşılar) */
export interface SutDeger extends Omit<SutOnceki, 'not'> { not?: string }

/** Veritabanı 0,1 L'ye yuvarlar; o kadar fark değişiklik sayılmaz */
const esit = (a: number, b: number) => Math.abs(a - b) < 0.06;
const esitBos = (a: number | null | undefined, b: number | null | undefined) => (a == null || b == null ? (a ?? null) === (b ?? null) : esit(a, b));
/** Sabah/akşam kutusunda boş ile 0 aynı şeydir ("bu sağım girilmedi") */
const esitSagim = (a: number | null | undefined, b: number | null | undefined) => esit(a ?? 0, b ?? 0);
const metin = (s?: string | null) => (s ?? '').trim();

export const gunOnceki = (g: SutGun | null | undefined): SutOnceki | null => (g
  ? { sabah: g.sabah ?? null, aksam: g.aksam ?? null, toplam: g.total, buzagi: g.calf, harici: g.ext, dokulen: g.dokulen, ilacli: g.ilacli, tek: !!g.tek, ilacliOnay: !!g.ilacliOnay, not: g.not ?? '' }
  : null);

const BOS: SutOnceki = { sabah: null, aksam: null, toplam: 0, buzagi: 0, harici: 0, dokulen: 0, ilacli: 0, tek: false, ilacliOnay: false, not: '' };
/** Kayıtta sabah/akşam ayrımı yok, yalnız günün toplamı var */
const yalnizToplam = (s: SutOnceki) => s.tek || (s.sabah == null && s.aksam == null && s.toplam > 0);

/** Form "günlük toplam" olarak mı açılır? Yalnız akşamı (ya da yalnız sabahı) girilmiş gün sabah/akşam olarak açılır; yoksa
 *  kullanıcı yalnız notu değiştirse bile o sağımın bilgisi silinirdi (Sürüm 4.93) */
export const formTekMi = (g: Pick<SutGun, 'sabah' | 'aksam' | 'tek'>): boolean => !!g.tek || (g.sabah == null && g.aksam == null);

/** satir: kullanıcıya gösterilen metin; onay: "Benimkini yaz" denirse onaylanan değişikliğin kimliği */
export interface Cakisma { satir: string; onay: string; /** ilaçlı diye ayrılan süt azalıyor (başka telefonun kaydı söz konusu olmayabilir) */ azalma?: boolean }
export const cakismaYap = (satir: string, alan: string, kayitli: unknown, yeni: unknown, hayvan?: string): Cakisma => ({ satir, onay: JSON.stringify({ hayvan, alan, kayitli: kayitli ?? null, yeni: yeni ?? null }) });
/** Sürüm 4.98: ayrılmış ilaçlı süt azalırsa, hangi yoldan olursa olsun, gün ve iki miktar gösterilip sorulur; azalan kısım satışa geçebilir */
export const azalmaYap = (tarih: Date | undefined, sagim: string, kayitli: number, yeni: number): Cakisma => ({
  ...cakismaYap(`İlaçlı süt (${tarih ? fmtD(tarih) + ', ' : ''}${sagim}): sizinki ${sutYaz(yeni)}, kayıtlı olan ${sutYaz(kayitli)}. Aradaki süt satılabilir sayılır`, 'İlaçlı süt', kayitli, yeni), azalma: true });
export const olcumdenAz = (olcum: number) => `Bu günün inek ölçümlerinde ${sutYaz(olcum)} ilaçlı süt var; ilaçlı süt bundan az yazılamaz. Önce ineklerin ölçümünü düzeltin.`;
/** Kullanıcının onayladığı değişikliklerin kimlikleri (Cakisma.onay) */
type Onay = readonly string[] | undefined;
const onayli = (z: Onay, c: Cakisma) => !!z?.includes(c.onay);

/** Tek bir sayının birleşimi; çakışma varsa listeye yazılır */
function sayiBirlestir(ad: string, girdi: number, bas: number, sunucu: number, onay: Onay, cakisma: Cakisma[], oneri?: number): number {
  girdi = r1(girdi);
  if (esit(girdi, bas) || esit(girdi, sunucu)) return sunucu;
  if (esit(sunucu, bas)) return girdi;
  // Kutudaki sayı kullanıcının değil dünkü değerin önerisiyse, başkasının yazdığı geçerlidir
  if (oneri != null && esit(girdi, oneri)) return sunucu;
  const c = cakismaYap(`${ad}: sizinki ${sutYaz(girdi)}, kayıtlı olan ${sutYaz(sunucu)}`, ad, sunucu, girdi);
  if (onayli(onay, c)) return girdi;
  cakisma.push(c);
  return sunucu;
}
/** Not, " / " ile ayrılmış parçalardır (iki telefonun notu böyle birleşir); parçalar tam eşleşmeyle karşılaştırılır */
const parcala = (s: string) => s.split(' / ').map((x) => x.trim()).filter(Boolean);
function notBirlestir(girdi: string | undefined, bas: string, sunucu: string, onay: Onay, cakisma: Cakisma[]): string {
  const g = metin(girdi), b = metin(bas), s = metin(sunucu);
  if (g === b || g === s) return s;
  if (s === b || !s) return g;
  const G = parcala(g), B = parcala(b), X = parcala(s);
  const eklenen = G.filter((x) => !B.includes(x) && !X.includes(x)), silinen = B.filter((x) => !G.includes(x));
  // Kullanıcı yalnız sildi ama o not başka telefonda değişmiş: sessizce geçilmez
  if (!eklenen.length && silinen.some((x) => !X.includes(x)) && !G.some((x) => !B.includes(x))) {
    const c = cakismaYap(`Not: siz sildiniz, kayıtlı olan "${s.replace(/\s+/g, ' ')}"`, 'Not', s, g);
    if (onayli(onay, c)) return g;
    cakisma.push(c);
    return s;
  }
  return [...X.filter((x) => !silinen.includes(x)), ...eklenen].join(' / '); // iki telefonun notu da kalır
}

export interface AyrimGirdi { buzagi: number; harici: number; dokulen: number; ilacliOnay: boolean; not?: string; onceki?: AyrimAlanlari | null; onay?: string[]; buzagiOneri?: number }
export function ayrimBirlestir(sunucu: AyrimAlanlari | null, g: AyrimGirdi): { yeni: AyrimAlanlari; cakisma: Cakisma[] } {
  if (!sunucu) return { yeni: { buzagi: r1(g.buzagi), harici: r1(g.harici), dokulen: r1(g.dokulen), ilacliOnay: g.ilacliOnay, not: metin(g.not) }, cakisma: [] };
  const b = g.onceki ?? BOS, z = g.onay, cakisma: Cakisma[] = [];
  return { cakisma, yeni: {
    buzagi: sayiBirlestir('Buzağılara', g.buzagi, b.buzagi, sunucu.buzagi, z, cakisma, g.buzagiOneri),
    harici: sayiBirlestir('Ev / harici', g.harici, b.harici, sunucu.harici, z, cakisma),
    dokulen: sayiBirlestir('Dökülen', g.dokulen, b.dokulen, sunucu.dokulen, z, cakisma),
    ilacliOnay: g.ilacliOnay === b.ilacliOnay ? sunucu.ilacliOnay : g.ilacliOnay,
    not: notBirlestir(g.not, b.not, sunucu.not, z, cakisma),
  } };
}

/** Günlük (tank) süt kaydının birleşimi. sunucu: günün şu anki kaydı, yoksa null */
export function gunBirlestir(sunucu: SutOnceki | null, girdi: SutDeger & AyrimGirdi & { tarih?: Date; onceki?: SutOnceki | null }): { yeni: SutOnceki; cakisma: Cakisma[]; ayni: boolean } {
  // Her miktar veritabanı gibi önce yuvarlanır, sonra toplanır (10,04 + 10,04 = 20,0)
  const g = { ...girdi, sabah: girdi.sabah == null ? null : r1(girdi.sabah), aksam: girdi.aksam == null ? null : r1(girdi.aksam), toplam: r1(girdi.toplam), ilacli: r1(girdi.ilacli) };
  if (!g.tek && (g.sabah != null || g.aksam != null)) g.toplam = r1((g.sabah ?? 0) + (g.aksam ?? 0));
  const ay = ayrimBirlestir(sunucu, g);
  if (!sunucu) return { yeni: { ...ay.yeni, sabah: g.sabah, aksam: g.aksam, toplam: g.toplam, ilacli: g.ilacli, tek: g.tek }, cakisma: [], ayni: false };
  const b = g.onceki ?? BOS, z = g.onay, cakisma: Cakisma[] = [];
  const sagimlar = { sabah: sunucu.sabah, aksam: sunucu.aksam, toplam: sunucu.toplam, tek: sunucu.tek };
  const benim = { sabah: g.sabah, aksam: g.aksam, toplam: g.toplam, tek: g.tek };
  const sunucuDegismemis = esit(sunucu.toplam, b.toplam) && esitSagim(sunucu.sabah, b.sabah) && esitSagim(sunucu.aksam, b.aksam);
  let sut = sagimlar;
  /** Onaylandıysa kullanıcınınki yazılır, yoksa çakışmadır. Onay, silinecek sabah/akşam ayrımını da kapsar: 14 + 20 onayı 15 + 19'a geçmez (Sürüm 4.97) */
  const sor = (satir: string) => { const c = cakismaYap(satir, 'Günün sütü', sagimlar, benim); if (onayli(z, c)) sut = benim; else cakisma.push(c); };
  const ayrinti = (x: typeof sagimlar) => (x.sabah == null && x.aksam == null ? '' : ` (sabah ${sutYaz(x.sabah ?? 0)}, akşam ${sutYaz(x.aksam ?? 0)})`);
  const toplamSor = () => sor(`Günün toplamı: sizinki ${sutYaz(g.toplam)}${ayrinti(benim)}, kayıtlı olan ${sutYaz(sunucu.toplam)}${ayrinti(sagimlar)}`);
  if (g.tek) {
    // Sürüm 4.93: "sabah + akşam" kaydını "günlük toplam"a çevirmek, toplam aynı kalsa da bir değişikliktir
    const bicim = !!g.onceki && !yalnizToplam(b);
    const toplamAyni = esit(g.toplam, sunucu.toplam);
    if ((bicim || !esit(g.toplam, b.toplam)) && !(toplamAyni && (yalnizToplam(sunucu) || !bicim))) {
      if (sunucuDegismemis) sut = benim;
      else if (toplamAyni) sor(`Giriş şekli: sizinki günlük toplam, kayıtlı olan sabah ${sutYaz(sunucu.sabah ?? 0)} ve akşam ${sutYaz(sunucu.aksam ?? 0)}`);
      else toplamSor();
    }
  } else if (!esitSagim(g.sabah, b.sabah) || !esitSagim(g.aksam, b.aksam)) {
    if (yalnizToplam(sunucu)) { if (sunucuDegismemis) sut = benim; else toplamSor(); }
    else {
      const sec = (ad: string, gv: number | null, bv: number | null, sv: number | null) => {
        if (esitSagim(gv, bv) || esitSagim(gv, sv)) return sv;
        if (esitSagim(sv, bv)) return gv;
        const c = cakismaYap(`${ad}: sizinki ${sutYaz(gv ?? 0)}, kayıtlı olan ${sutYaz(sv ?? 0)}`, ad, sv, gv);
        if (onayli(z, c)) return gv;
        cakisma.push(c);
        return sv;
      };
      const sabah = sec('Sabah', g.sabah, b.sabah, sunucu.sabah), aksam = sec('Akşam', g.aksam, b.aksam, sunucu.aksam);
      sut = { sabah, aksam, toplam: r1((sabah ?? 0) + (aksam ?? 0)), tek: false };
    }
  }
  let ilacli = sayiBirlestir('İlaçlı süt', g.ilacli, b.ilacli, sunucu.ilacli, z, cakisma);
  if (sunucu.ilacli - ilacli > 0.05) { // Sürüm 4.98: kayıt başka telefondan değişmemiş olsa da azalma ayrıca onaylanır
    const c = azalmaYap(g.tarih, 'günlük kayıt', sunucu.ilacli, ilacli);
    if (!onayli(z, c)) { cakisma.push(c); ilacli = sunucu.ilacli; }
  }
  const yeni: SutOnceki = { ...ay.yeni, ...sut, ilacli };
  const ayni = (Object.keys(yeni) as (keyof SutOnceki)[]).every((k) => (typeof yeni[k] === 'number' || yeni[k] == null ? esitBos(yeni[k] as number | null, sunucu[k] as number | null) : k === 'not' ? metin(yeni.not) === metin(sunucu.not) : yeni[k] === sunucu[k]));
  return { yeni, cakisma: [...cakisma, ...ay.cakisma], ayni };
}

export interface Olcum { hayvanId: string; litre: number | null; ilacli: boolean; /** formun açılırken gösterdiği değer (null: boştu) */ onceki?: number | null; /** açılıştaki kaydın "ilaçlı" işareti (null: kayıt yoktu) */ ilacliOnceki?: boolean | null }
export interface OlcumCakisma { hayvanId: string; benim: number | null; kayitli: number | null }
/**
 * "İlaçlı" işareti kullanıcının yazdığı bir alan değildir, telefondaki tedavi bilgisinden gelir ve o bilgi eski olabilir. Bu yüzden
 * (Sürüm 4.93) işaret ancak telefon onu ilaçlı görmüş ve artık ilaçlı saymıyorsa kalkar; başka telefonun koyduğu işaret kalır.
 * Son sözü veritabanı söyler: o gün süren tedavi varsa işareti kendisi koyar (76. dosya).
 */
function ilacliBirlestir(benim: boolean, bas: boolean | null | undefined, kayitli: boolean | undefined): boolean {
  if (kayitli === undefined) return benim;
  if (benim === bas) return kayitli;
  return benim || (bas === true ? false : kayitli);
}
/** Bir sağımın ölçümlerini günün kayıtlarıyla birleştirir. degisen: yazılması gereken ölçümler (litre null = kullanıcı sildi) */
export function olcumBirlestir(K: InekSut[], tarih: Date, sagim: Sagim, olcumler: Olcum[], onayli: (c: OlcumCakisma) => boolean = () => false): { kayitlar: InekSut[]; degisen: { hayvanId: string; litre: number | null; ilacli: boolean }[]; cakisma: OlcumCakisma[] } {
  const t = isoD(tarih);
  const simdi = new Map(K.filter((k) => k.tarih === t && k.sagim === sagim).map((k) => [k.hayvanId, k]));
  const degisen: { hayvanId: string; litre: number | null; ilacli: boolean }[] = [], cakisma: OlcumCakisma[] = [];
  olcumler.forEach((ham) => {
    const o = { ...ham, litre: ham.litre == null ? null : r1(ham.litre) }; // veritabanına yazılacak değer
    const e = simdi.get(o.hayvanId), kayitli = e?.litre ?? null, bas = o.onceki ?? null;
    const ilacli = ilacliBirlestir(o.ilacli, o.ilacliOnceki, kayitli == null ? undefined : e?.ilacli);
    if (esitBos(o.litre, kayitli) || esitBos(o.litre, bas)) { // litreye dokunulmamış: başka telefonun ölçümü olduğu gibi kalır
      if (e && kayitli != null && e.ilacli !== ilacli) degisen.push({ hayvanId: o.hayvanId, litre: kayitli, ilacli });
      return;
    }
    const c = { hayvanId: o.hayvanId, benim: o.litre, kayitli };
    if (!esitBos(kayitli, bas) && !onayli(c)) { cakisma.push(c); return; }
    degisen.push({ hayvanId: o.hayvanId, litre: o.litre, ilacli });
  });
  const d = new Set(degisen.map((x) => x.hayvanId));
  const kayitlar = [...K.filter((k) => !(k.tarih === t && k.sagim === sagim && d.has(k.hayvanId))), ...degisen.filter((x) => x.litre != null).map((x) => ({ ...x, tarih: t, sagim }))];
  return { kayitlar, degisen, cakisma };
}

/** Çakışma mesajının değişmeyen bölümü (ekran "Benimkini yaz" düğmesini buna göre gösterir) */
export const CAKISMA = 'kaydıyla sizinki uyuşmuyor';
const MADDE = '\n• ';
export const cakismaMi = (m: string | null | undefined) => !!m && m.includes(CAKISMA);
/** Bütün satırlar gösterilir: kullanıcı görmediği bir çakışmayı onaylamış olmaz (Sürüm 4.93) */
export const cakismaMesaji = (L: Cakisma[]): string =>
  `Bu günün ${CAKISMA}${L.every((x) => x.azalma) ? ': ilaçlı diye ayrılan süt azalıyor' : '; başka bir telefondan girilmiş olabilir'}. Hiçbir şey silinmedi, sizin kaydınız henüz yazılmadı.${L.map((x) => MADDE + x.satir).join('')}`;
