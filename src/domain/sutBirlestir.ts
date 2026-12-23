/**
 * Süt kayıtlarının birleştirilmesi (Sürüm 4.92). Aynı günü iki telefon doldurduğunda (ya da biri internetsizken) kimsenin
 * kaydı sessizce kaybolmasın diye her kayıt, formun AÇILIRKEN gösterdiği değerlerle (`onceki`) birlikte gelir:
 *  - Kullanıcının dokunmadığı alan sunucudaki (ekrandaki) güncel değerinde kalır; boş kutu "sil" demek değildir.
 *  - Yalnız kullanıcının değiştirdiği alan yazılır.
 *  - Aynı alanı iki kişi farklı değiştirdiyse kayıt yazılmaz, çakışma olarak döner; karar kullanıcınındır (`zorla`).
 * Bütün yazma yolları (sunucu, internetsiz ekran, deneme modu) bu dosyayı kullanır.
 */
import { isoD, sutYaz } from '../lib/format';
import type { InekSut, Sagim } from './inekSut';
import type { SutGun } from './types';

/** Günün tanka gitmeyen süt, onay ve not alanları */
export interface AyrimAlanlari { buzagi: number; harici: number; dokulen: number; ilacliOnay: boolean; not: string }
/** Formun açılırken gösterdiği gün kaydı; o gün kayıt yoksa null */
export interface SutOnceki extends AyrimAlanlari { sabah: number | null; aksam: number | null; toplam: number; ilacli: number; tek: boolean }
/** Birleştirilecek gün değerleri (SutGirdi bunu karşılar) */
export interface SutDeger extends Omit<SutOnceki, 'not'> { not?: string }

const r1 = (n: number) => Math.round(n * 10) / 10;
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

/** Tek bir sayının birleşimi; çakışma varsa listeye yazılır */
function sayiBirlestir(ad: string, girdi: number, bas: number, sunucu: number, zorla: boolean, cakisma: string[], oneri?: number): number {
  if (esit(girdi, bas) || esit(girdi, sunucu)) return sunucu;
  if (esit(sunucu, bas) || zorla) return girdi;
  // Kutudaki sayı kullanıcının değil dünkü değerin önerisiyse, başkasının yazdığı geçerlidir
  if (oneri != null && esit(girdi, oneri)) return sunucu;
  cakisma.push(`${ad}: sizinki ${sutYaz(girdi)}, kayıtlı olan ${sutYaz(sunucu)}`);
  return sunucu;
}
function notBirlestir(girdi: string | undefined, bas: string, sunucu: string): string {
  const g = metin(girdi), b = metin(bas), s = metin(sunucu);
  if (g === b || g === s) return s;
  if (s === b || !s) return g;
  return !g || s.includes(g) ? s : `${s} / ${g}`; // iki not da korunur
}

export interface AyrimGirdi { buzagi: number; harici: number; dokulen: number; ilacliOnay: boolean; not?: string; onceki?: AyrimAlanlari | null; zorla?: boolean; buzagiOneri?: number }
export function ayrimBirlestir(sunucu: AyrimAlanlari | null, g: AyrimGirdi): { yeni: AyrimAlanlari; cakisma: string[] } {
  if (!sunucu) return { yeni: { buzagi: g.buzagi, harici: g.harici, dokulen: g.dokulen, ilacliOnay: g.ilacliOnay, not: metin(g.not) }, cakisma: [] };
  const b = g.onceki ?? BOS, z = !!g.zorla, cakisma: string[] = [];
  return { cakisma, yeni: {
    buzagi: sayiBirlestir('Buzağılara', g.buzagi, b.buzagi, sunucu.buzagi, z, cakisma, g.buzagiOneri),
    harici: sayiBirlestir('Ev / harici', g.harici, b.harici, sunucu.harici, z, cakisma),
    dokulen: sayiBirlestir('Dökülen', g.dokulen, b.dokulen, sunucu.dokulen, z, cakisma),
    ilacliOnay: g.ilacliOnay === b.ilacliOnay ? sunucu.ilacliOnay : g.ilacliOnay,
    not: notBirlestir(g.not, b.not, sunucu.not),
  } };
}

/** Günlük (tank) süt kaydının birleşimi. sunucu: günün şu anki kaydı, yoksa null */
export function gunBirlestir(sunucu: SutOnceki | null, g: SutDeger & AyrimGirdi & { onceki?: SutOnceki | null }): { yeni: SutOnceki; cakisma: string[]; ayni: boolean } {
  const ay = ayrimBirlestir(sunucu, g);
  if (!sunucu) return { yeni: { ...ay.yeni, sabah: g.sabah, aksam: g.aksam, toplam: g.toplam, ilacli: g.ilacli, tek: g.tek }, cakisma: [], ayni: false };
  const b = g.onceki ?? BOS, z = !!g.zorla, cakisma: string[] = [];
  const sagimlar = { sabah: sunucu.sabah, aksam: sunucu.aksam, toplam: sunucu.toplam, tek: sunucu.tek };
  const benim = { sabah: g.sabah, aksam: g.aksam, toplam: g.toplam, tek: g.tek };
  const sunucuDegismemis = esit(sunucu.toplam, b.toplam) && esitSagim(sunucu.sabah, b.sabah) && esitSagim(sunucu.aksam, b.aksam);
  let sut = sagimlar;
  const toplamCakisti = () => cakisma.push(`Günün toplamı: sizinki ${sutYaz(g.toplam)}, kayıtlı olan ${sutYaz(sunucu.toplam)}`);
  if (g.tek) {
    if (!esit(g.toplam, b.toplam) && !esit(g.toplam, sunucu.toplam)) { if (sunucuDegismemis || z) sut = benim; else toplamCakisti(); }
  } else if (!esitSagim(g.sabah, b.sabah) || !esitSagim(g.aksam, b.aksam)) {
    if (yalnizToplam(sunucu)) { if (sunucuDegismemis || z) sut = benim; else toplamCakisti(); }
    else {
      const sec = (ad: string, gv: number | null, bv: number | null, sv: number | null) => {
        if (esitSagim(gv, bv) || esitSagim(gv, sv)) return sv;
        if (esitSagim(sv, bv) || z) return gv;
        cakisma.push(`${ad}: sizinki ${sutYaz(gv ?? 0)}, kayıtlı olan ${sutYaz(sv ?? 0)}`);
        return sv;
      };
      const sabah = sec('Sabah', g.sabah, b.sabah, sunucu.sabah), aksam = sec('Akşam', g.aksam, b.aksam, sunucu.aksam);
      sut = { sabah, aksam, toplam: r1((sabah ?? 0) + (aksam ?? 0)), tek: false };
    }
  }
  const ilacli = sayiBirlestir('İlaçlı süt', g.ilacli, b.ilacli, sunucu.ilacli, z, cakisma);
  const yeni: SutOnceki = { ...ay.yeni, ...sut, ilacli };
  const ayni = (Object.keys(yeni) as (keyof SutOnceki)[]).every((k) => (typeof yeni[k] === 'number' || yeni[k] == null ? esitBos(yeni[k] as number | null, sunucu[k] as number | null) : k === 'not' ? metin(yeni.not) === metin(sunucu.not) : yeni[k] === sunucu[k]));
  return { yeni, cakisma: [...cakisma, ...ay.cakisma], ayni };
}

export interface Olcum { hayvanId: string; litre: number | null; ilacli: boolean; /** formun açılırken gösterdiği değer (null: boştu) */ onceki?: number | null }
/** Bir sağımın ölçümlerini günün kayıtlarıyla birleştirir. degisen: yazılması gereken ölçümler (litre null = kullanıcı sildi) */
export function olcumBirlestir(K: InekSut[], tarih: Date, sagim: Sagim, olcumler: Olcum[], zorla = false): { kayitlar: InekSut[]; degisen: { hayvanId: string; litre: number | null; ilacli: boolean }[]; cakisma: { hayvanId: string; benim: number | null; kayitli: number | null }[] } {
  const t = isoD(tarih);
  const simdi = new Map(K.filter((k) => k.tarih === t && k.sagim === sagim).map((k) => [k.hayvanId, k]));
  const degisen: { hayvanId: string; litre: number | null; ilacli: boolean }[] = [], cakisma: { hayvanId: string; benim: number | null; kayitli: number | null }[] = [];
  olcumler.forEach((o) => {
    const e = simdi.get(o.hayvanId), kayitli = e?.litre ?? null, bas = o.onceki ?? null;
    if (esitBos(o.litre, kayitli)) { if (e && o.litre != null && e.ilacli !== o.ilacli) degisen.push({ hayvanId: o.hayvanId, litre: e.litre, ilacli: o.ilacli }); return; }
    if (esitBos(o.litre, bas)) return; // dokunulmamış: başka telefonun ölçümü olduğu gibi kalır
    if (!esitBos(kayitli, bas) && !zorla) { cakisma.push({ hayvanId: o.hayvanId, benim: o.litre, kayitli }); return; }
    degisen.push({ hayvanId: o.hayvanId, litre: o.litre, ilacli: o.ilacli });
  });
  const d = new Set(degisen.map((x) => x.hayvanId));
  const kayitlar = [...K.filter((k) => !(k.tarih === t && k.sagim === sagim && d.has(k.hayvanId))), ...degisen.filter((x) => x.litre != null).map((x) => ({ ...x, tarih: t, sagim }))];
  return { kayitlar, degisen, cakisma };
}

/** Çakışma mesajının değişmeyen bölümü (ekran "Benimkini yaz" düğmesini buna göre gösterir) */
export const CAKISMA = 'siz formu açtıktan sonra değişmiş';
export const cakismaMi = (m: string | null | undefined) => !!m && m.includes(CAKISMA);
export function cakismaMesaji(L: string[]): string {
  const ilk = L.slice(0, 4).join('; '), ek = L.length > 4 ? ` ve ${L.length - 4} değer daha` : '';
  return `Bu günün kaydı ${CAKISMA} (başka bir telefondan girilmiş olabilir). ${ilk}${ek}. Hiçbir şey silinmedi; sizin kaydınız henüz yazılmadı.`;
}
