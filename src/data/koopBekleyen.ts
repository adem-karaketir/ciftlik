/**
 * Sürüm 5.21: süt toplayıcının internetsiz kayıtları. "Kaydet" denen her üyenin sütü (ve "süt yok" işareti) önce telefona yazılır,
 * sonra gönderilir; Kaydet'e basılmamış sayılar da telefonda durur.
 *   agrovia_koopbekleyen_<kişi>_<kooperatif>#<gün>|<sağım>|<üye>   bir üyenin bir sağımı: tek kayıt, düzeltilince üstüne yazılır
 *   agrovia_kooptaslak_<kişi>_<kooperatif>#<gün>|<sağım>|<üye>     yazılıp kaydedilmemiş sayı
 * Çiftlik sırasından (bekleyen.ts) sade olabilmesinin nedeni sunucudur: aynı miktar ikinci kez gelirse atlanır (77. ve 45. dosya), farklı
 * miktar toplayıcıdan kabul edilmez. Bu yüzden iki kez gönderim zarar vermez; cevabı yolda kaybolan kayıt yeniden gönderilebilir.
 * Kabul edilmeyen kayıt silinmez: nedeniyle durur, kararı kişi verir. Tarih sütün alındığı gündür.
 */
import { agHatasiMi } from '../lib/baglanti';
import { sahiplen } from '../lib/sahiplik';
import type { KoopSut } from '../domain/kooperatif';
import { koopHata } from './koopHata';
import type { KoopSagim, SutToplama, Vardiya } from './koopSagim';

export interface KoopBekleyen { tur: 'sut' | 'yok'; uyeId: string; /** listede artık olmayan üye de tanınsın */ ad: string; tarih: string; v: Vardiya | null; kg: number; zaman: number;
  /** sunucunun kabul etmeme nedeni; kullanıcının kararını bekler */ neden?: string; /** miktarı okunamıyor: gönderilemez */ bozuk?: boolean }
export type YeniKayit = Omit<KoopBekleyen, 'zaman'>;

const kok = (kim: string, koop: string) => `agrovia_koopbekleyen_${kim}_${koop}#`;
const taslakKok = (kim: string, koop: string) => `agrovia_kooptaslak_${kim}_${koop}#`;
/** Kaydın ve taslağın ortak kimliği: gün | sağım ('' günlük) | üye */
export const kayitNo = (x: Pick<KoopBekleyen, 'tarih' | 'v' | 'uyeId'>) => `${x.tarih}|${x.v ?? ''}|${x.uyeId}`;
const yuvarla = (n: number) => Math.round(n * 10) / 10;

function yazDenetle(k: string, metin: string): boolean { try { localStorage.setItem(k, metin); return localStorage.getItem(k) === metin; } catch { return false; } }
function kaldir(k: string): boolean { try { localStorage.removeItem(k); return localStorage.getItem(k) === null; } catch { return false; } }
function satirlar(onek: string): [string, string][] {
  const L: [string, string][] = [];
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k?.startsWith(onek)) L.push([k, localStorage.getItem(k) ?? '']); } } catch { /* depo kapalı */ }
  return L;
}
function coz(no: string, ham: string): KoopBekleyen {
  const [tarih, s, ...u] = no.split('|'), kimlik = { tarih, v: s === 'sabah' || s === 'aksam' ? s : null, uyeId: u.join('|') } as const;
  try {
    const j = JSON.parse(ham) as Partial<KoopBekleyen> | null;
    if (j && (j.tur === 'yok' || (j.tur === 'sut' && typeof j.kg === 'number' && j.kg > 0 && j.kg < 100000)))
      return { ...kimlik, tur: j.tur, ad: String(j.ad ?? ''), kg: j.tur === 'yok' ? 0 : j.kg!, zaman: Number(j.zaman) || 0, neden: typeof j.neden === 'string' && j.neden ? j.neden : undefined };
  } catch { /* aşağıda */ }
  return { ...kimlik, tur: 'sut', ad: '', kg: 0, zaman: 0, bozuk: true, neden: 'Telefondaki bu kaydın miktarı okunamadı. Defterinize bakıp yöneticinize haber verin.' };
}
const oku = (onek: string) => satirlar(onek).map(([k, ham]) => ({ k, ham, x: coz(k.slice(onek.length), ham) })).sort((a, b) => a.x.zaman - b.x.zaman || (a.k < b.k ? -1 : 1));

/** Giriş sırasıyla bütün kayıtlar (bekleyenler ve kabul edilmeyenler) */
export const koopBekleyenler = (kim: string, koop: string): KoopBekleyen[] => (kim && koop ? oku(kok(kim, koop)).map((r) => r.x) : []);
/** Kişinin bu telefondaki bütün kayıtları, kooperatife bakmadan (hesabı kapatılan toplayıcı sayıları yöneticisine okuyabilsin) */
export const kisininBekleyenleri = (kim: string): KoopBekleyen[] => (kim ? satirlar(`agrovia_koopbekleyen_${kim}_`).map(([k, ham]) => coz(k.slice(k.indexOf('#') + 1), ham)) : []);
/** Giriş ekranı için yalnız sayı: oturumu kapanan toplayıcı kaydının durduğunu bilsin */
export const telefondakiKoopSayisi = (): number => satirlar('agrovia_koopbekleyen_').length;
/** Telefona yazar; yazılamayanları (yer yok) döner. Aynı üyenin aynı sağımı varsa yenisi geçerlidir */
export function koopBekleyenEkle(kim: string, koop: string, L: YeniKayit[]): YeniKayit[] {
  const simdi = Date.now();
  return L.filter((x, i) => !kim || !koop || !yazDenetle(kok(kim, koop) + kayitNo(x), JSON.stringify({ tur: x.tur, ad: x.ad, kg: yuvarla(x.kg), zaman: simdi + i, neden: x.neden })));
}
/** Kabul edilmeyen kaydı yeniden sıraya koyar */
export function koopYenidenSirala(kim: string, koop: string, no: string): boolean {
  const k = kok(kim, koop) + no, r = oku(kok(kim, koop)).find((y) => y.k === k);
  return !!r && !r.x.bozuk && yazDenetle(k, JSON.stringify({ tur: r.x.tur, ad: r.x.ad, kg: r.x.kg, zaman: r.x.zaman }));
}
/** gonderiliyor: sıra şu an yolda (bu ya da başka pencerede); silindi demek yanıltır */
export async function koopBekleyenSil(kim: string, koop: string, no: string): Promise<'silindi' | 'gonderiliyor' | 'silinemedi'> {
  const r = await sahiplen(kok(kim, koop), async () => kaldir(kok(kim, koop) + no), true);
  return r.durum !== 'bizde' ? 'gonderiliyor' : r.sonuc ? 'silindi' : 'silinemedi';
}

// ---------------- Sunucudaki kayıtla karşılaştırma ----------------
export interface SunucuSutu { sut: KoopSut[]; sagim: KoopSagim[]; sutYok: Set<string> }
/** Bu üyenin bu sağımda sunucudaki miktarı (sabah/akşam düzeni günlük kayıtla karışmışsa günün toplamı) */
export function kayitliMiktar(s: SunucuSutu, x: Pick<KoopBekleyen, 'tarih' | 'v' | 'uyeId'>): number | undefined {
  const ayni = (y: { uyeId: string; tarih: string }) => y.uyeId === x.uyeId && y.tarih === x.tarih;
  if (x.v) { const g = s.sagim.filter(ayni); return g.length ? g.find((y) => y.vardiya === x.v)?.kg : s.sut.find(ayni)?.kg; }
  return s.sut.find(ayni)?.kg;
}
const sunucudaVar = (s: SunucuSutu, x: KoopBekleyen) => {
  if (x.bozuk) return false;
  if (x.tur === 'yok') return s.sutYok.has(`${x.uyeId}|${x.tarih}|${x.v ?? 'gun'}`);
  return x.v ? s.sagim.some((y) => y.uyeId === x.uyeId && y.tarih === x.tarih && y.vardiya === x.v && y.kg === x.kg) : s.sut.some((y) => y.uyeId === x.uyeId && y.tarih === x.tarih && y.kg === x.kg);
};
/** Sunucuda aynı miktarla duran kayıtlar telefondan kaldırılır (cevabı kaybolmuş gönderim ya da yöneticinin elle girdiği aynı sayı). Yalnız taze veriyle çağrılır */
export function koopYazilmislariKaldir(kim: string, koop: string, s: SunucuSutu): number {
  return oku(kok(kim, koop)).filter((r) => sunucudaVar(s, r.x) && kaldir(r.k)).length;
}
/** Özet ve rota ilerlemesi için: bekleyenler alınmış sayılır. Sunucudaki kayıt önceliklidir */
export function koopBekleyenKat(s: SunucuSutu, L: KoopBekleyen[]): SunucuSutu {
  const ek = L.filter((x) => !x.neden);
  if (!ek.length) return s;
  const sagim = [...s.sagim], sutYok = new Set(s.sutYok), gun = new Map<string, { uyeId: string; tarih: string; kg: number }>();
  for (const x of ek) {
    if (x.tur === 'yok') { sutYok.add(`${x.uyeId}|${x.tarih}|${x.v ?? 'gun'}`); continue; }
    if (kayitliMiktar(s, x) != null) continue;
    if (x.v) sagim.push({ uyeId: x.uyeId, tarih: x.tarih, vardiya: x.v, kg: x.kg });
    const k = x.uyeId + '|' + x.tarih, o = gun.get(k)?.kg ?? s.sut.find((y) => y.uyeId === x.uyeId && y.tarih === x.tarih)?.kg ?? 0;
    gun.set(k, { uyeId: x.uyeId, tarih: x.tarih, kg: yuvarla(o + x.kg) });
  }
  return { sut: [...s.sut.filter((y) => !gun.has(y.uyeId + '|' + y.tarih)), ...gun.values()], sagim, sutYok };
}

// ---------------- Sunucuya geçen kayıtları ekrandaki ve telefondaki listeye işleme ----------------
const gunNo = (x: { uyeId: string; tarih: string }) => x.uyeId + '|' + x.tarih;
/** Günün toplamı. sagimOnce: işlemeden önceki sağımlar; aynı sağımın listede duran miktarı iki kez sayılmaz (cevabı kaybolmuş gönderim) */
export function sutIsle(sut: KoopSut[], sagimOnce: KoopSagim[], L: KoopBekleyen[]): KoopSut[] {
  const S = L.filter((x) => x.tur === 'sut'), m = new Map(sut.map((y) => [gunNo(y), y]));
  for (const x of S) {
    const eski = x.v ? sagimOnce.find((y) => gunNo(y) === gunNo(x) && y.vardiya === x.v)?.kg ?? 0 : 0;
    m.set(gunNo(x), { uyeId: x.uyeId, tarih: x.tarih, kg: x.v ? yuvarla((m.get(gunNo(x))?.kg ?? 0) - eski + x.kg) : x.kg });
  }
  return S.length ? [...m.values()] : sut;
}
export function sagimIsle(sagim: KoopSagim[], L: KoopBekleyen[]): KoopSagim[] {
  const V = L.filter((x) => x.tur === 'sut' && x.v);
  return V.length ? [...sagim.filter((y) => !V.some((x) => gunNo(x) === gunNo(y) && x.v === y.vardiya)), ...V.map((x) => ({ uyeId: x.uyeId, tarih: x.tarih, vardiya: x.v!, kg: x.kg }))] : sagim;
}
export function yokIsle(yok: Set<string>, L: KoopBekleyen[]): Set<string> {
  const Y = L.filter((x) => x.tur === 'yok');
  return Y.length ? new Set([...yok, ...Y.map((x) => `${x.uyeId}|${x.tarih}|${x.v ?? 'gun'}`)]) : yok;
}

// ---------------- Gönderme ----------------
export interface KoopSunucu {
  /** oturumdaki kişi; oturum yoksa null */ kimim: () => Promise<string | null>;
  duzen: () => Promise<SutToplama>;
  sut: (tarih: string, L: { uyeId: string; kg: number }[]) => Promise<void>;
  sagim: (tarih: string, v: Vardiya, L: { uyeId: string; kg: number }[]) => Promise<void>;
  yok: (uyeId: string, tarih: string, v: Vardiya | null) => Promise<void>;
}
/** Sunucu kaydı kesin olarak kabul etmedi (yeniden denemek sonucu değiştirmez). Öteki hatalarda kayıt sırada kalır */
const kesinRet = (e: unknown) => !agHatasiMi(e) && ['42501', '22023', '22P02', 'P0001', 'P0002', '23503', '23514'].includes((e as { code?: string })?.code ?? '');
export const DUZEN_DEGISTI = 'Kooperatifin süt toplama düzeni bu kayıttan sonra değişti. Miktarı yöneticinize bildirin, uygun kaydı o girer.';

/** Bekleyenleri gönderir. null: şu an bu ya da başka pencerede gönderiliyor. yazilan: sunucuya geçenler; kaldi: hâlâ sırada bekleyen sayısı */
export async function koopBekleyenGonder(kim: string, koop: string, s: KoopSunucu): Promise<{ yazilan: KoopBekleyen[]; reddedilen: number; kaldi: number } | null> {
  const onek = kok(kim, koop), sirada = () => oku(onek).filter((r) => !r.x.neden);
  const r = await sahiplen(onek, async () => {
    const yazilan: KoopBekleyen[] = [];
    let reddedilen = 0;
    type Satir = ReturnType<typeof sirada>[number];
    // Gönderim sırasında düzeltilen kayıt eski hâliyle kapatılmaz: yeni miktar telefonda kalır ve ayrıca gönderilir
    const yazildi = (r: Satir) => { yazilan.push(r.x); if (localStorage.getItem(r.k) === r.ham) kaldir(r.k); };
    const ayir = (r: Satir, neden: string) => { if (localStorage.getItem(r.k) === r.ham && yazDenetle(r.k, JSON.stringify({ ...JSON.parse(r.ham), neden }))) reddedilen++; };
    const gonder = (L: Satir[]) => { const { tur, tarih, v, uyeId } = L[0].x, S = L.map((r) => ({ uyeId: r.x.uyeId, kg: r.x.kg })); return tur === 'yok' ? s.yok(uyeId, tarih, v) : v ? s.sagim(tarih, v, S) : s.sut(tarih, S); };
    try {
      if (await s.kimim() !== kim) return { yazilan, reddedilen, kaldi: sirada().length };
      const ikiSagim = await s.duzen() === 'sabah_aksam';
      const L = sirada(), grup = new Map<string, Satir[]>();
      for (const r of L) {
        if (!!r.x.v !== ikiSagim) { ayir(r, DUZEN_DEGISTI); continue; }
        const g = r.x.tur === 'yok' ? r.k : `${r.x.tarih}|${r.x.v}`;
        grup.set(g, [...(grup.get(g) ?? []), r]);
      }
      for (const G of grup.values()) {
        // Önce hepsi birlikte (hızlı). Sunucu birini kabul etmezse listenin tamamını yazmaz: o zaman üye üye gönderilir
        if (G.length > 1) try { await gonder(G); G.forEach(yazildi); continue; } catch (e) { if (!kesinRet(e)) throw e; }
        for (const r of G) try { await gonder([r]); yazildi(r); } catch (e) { if (!kesinRet(e)) throw e; ayir(r, koopHata(e)); }
      }
    } catch { /* internet gitti ya da sunucu cevap vermiyor: kalanlar bekler */ }
    return { yazilan, reddedilen, kaldi: sirada().length };
  }, true);
  return r.durum === 'bizde' ? r.sonuc : null;
}

// ---------------- Kaydedilmemiş sayılar ----------------
export type Taslak = Record<string, string>;
export const koopTaslakOku = (kim: string, koop: string): Taslak => (kim && koop ? Object.fromEntries(satirlar(taslakKok(kim, koop)).map(([k, v]) => [k.slice(taslakKok(kim, koop).length), v])) : {});
/** Yalnız değişen satırlara dokunur (öteki pencerenin yazdığı ezilmesin) */
export function koopTaslakYaz(kim: string, koop: string, once: Taslak, simdi: Taslak): void {
  const o = taslakKok(kim, koop);
  for (const k of new Set([...Object.keys(once), ...Object.keys(simdi)])) if (once[k] !== simdi[k]) { if (simdi[k] === undefined) kaldir(o + k); else yazDenetle(o + k, simdi[k]); }
}
/**
 * Artık kutusunda duramayan taslaklar: günü geçmiş (toplayıcı o güne giremez) ya da üyenin sütü bu arada başkasınca kaydedilmiş.
 * Aynı sayı kayıtlıysa taslak gereksizdir; farklıysa sessizce kaybolmaz, "gönderilemeyenler"e ayrılır.
 */
export function koopTaslakAyikla(t: Taslak, s: SunucuSutu, enEski: string, miktar: (m: string) => number, ad: (id: string) => string): { biten: string[]; ayrilan: YeniKayit[] } {
  const biten: string[] = [], ayrilan: YeniKayit[] = [];
  for (const [no, metin] of Object.entries(t)) {
    const [tarih, sv, ...u] = no.split('|'), x = { tarih, v: sv === 'sabah' || sv === 'aksam' ? sv : null, uyeId: u.join('|') } as const;
    // Sabah/akşamda yalnız o sağıma bakılır: günün toplamı öteki sağımdan gelmiş olabilir
    const ayni = (y: { uyeId: string; tarih: string }) => y.uyeId === x.uyeId && y.tarih === x.tarih;
    const var_ = x.v ? s.sagim.find((y) => ayni(y) && y.vardiya === x.v)?.kg : s.sut.find(ayni)?.kg, eski = tarih < enEski;
    if (var_ == null && !eski) continue;
    biten.push(no);
    const kg = miktar(metin);
    if (kg > 0 && kg < 100000 && kg !== var_) ayrilan.push({ ...x, tur: 'sut', ad: ad(x.uyeId), kg, neden: var_ != null ? 'Bu sayıyı yazdınız ama Kaydet\'e basmadan üyenin sütü kaydedilmiş.' : 'Bu sayıyı yazdınız ama Kaydet\'e basmadınız; günü de geçti. Yöneticinize bildirin, o girer.' });
  }
  return { biten, ayrilan };
}
