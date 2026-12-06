import { diffDays } from '../lib/format';
import { UREME_AYAR, isimAnahtar, kupeAnahtar } from './hayvan';
import type { Hayvan } from './types';

/**
 * Soy ağacı (Bölüm 8). Eksik bilgi tahmin edilmez:
 *  - anne: işletmedeki hayvan (anne) → yoksa elle yazılmış işletme dışı ad (anneMetin) → yoksa "Bilinmiyor"
 *  - baba: işletmedeki erkek (baba) → elle yazılmış ad (babaMetin) → annenin bu doğuma denk gelen
 *    tohumlama kaydındaki boğa/sperma adı (kayıtlı bilgi, tahmin değil) → "Bilinmiyor".
 *    Tohumlama kaydındaki ad işletmedeki bir erkeğin küpe no'su veya ismiyse o hayvana bağlanır.
 */
export type Rol = 'anne' | 'baba';
export type SoyDugum =
  | { tur: 'hayvan'; a: Hayvan }
  | { tur: 'dis'; ad: string; rol: Rol; kaynak: 'elle' | 'tohumlama' }
  | { tur: 'yok'; rol: Rol };

export type SoyDurum = 'aktif' | 'oldu' | 'kesildi' | 'satildi' | 'dis';
export const SOY_DURUM: Record<SoyDurum, string> = { aktif: 'Aktif', oldu: 'Öldü', kesildi: 'Kesildi', satildi: 'Satıldı', dis: 'İşletme dışı / bilinmiyor' };

export function soyDurum(n: SoyDugum): SoyDurum {
  if (n.tur !== 'hayvan') return 'dis';
  return ({ Aktif: 'aktif', Öldü: 'oldu', Kesildi: 'kesildi', Satıldı: 'satildi' } as const)[n.a.yasam];
}

/** Yavrunun anne ile arasında olması gereken en az yaş farkı (gün) – biyolojik denetim */
export const EN_AZ_FARK = 300;

type Dizin = Map<string, Hayvan>;
const dizin = (H: Hayvan[]): Dizin => new Map(H.map((h) => [h.id, h]));

/** Boğa adı işletmedeki bir erkeğin küpe numarası ya da ismiyse o hayvan */
export function bogaHayvani(ad: string, H: Hayvan[]): Hayvan | undefined {
  const k = kupeAnahtar(ad), i = isimAnahtar(ad);
  const erkek = H.filter((h) => h.cins === 'E');
  // Tohumlama formunda listeden seçilen tosun "küpe • isim" olarak yazılır (Sürüm 3.47)
  const k2 = kupeAnahtar(ad.split(' • ')[0]);
  return erkek.find((h) => kupeAnahtar(h.kupe) === k) ?? erkek.find((h) => kupeAnahtar(h.kupe) === k2) ?? erkek.find((h) => !!h.isim && isimAnahtar(h.isim) === i);
}

/** Annenin, yavrunun doğumuna denk gelen (gebelik süresi ± 25 gün önce) son tohumlamasındaki boğa adı */
export function tohumlamaBabasi(anne: Hayvan, dob: Date, S = UREME_AYAR): string | undefined {
  const uygun = (anne.olaylar ?? []).filter((o) => o.olay === 'tohumlama' && o.boga && o.boga.trim() && Math.abs(diffDays(o.tarih, dob) - S.gebelik) <= 25)
    .sort((x, y) => y.tarih.getTime() - x.tarih.getTime());
  return uygun[0]?.boga?.trim();
}

export function anneBul(a: Hayvan, H: Hayvan[] | Dizin): SoyDugum {
  const D = H instanceof Map ? H : dizin(H);
  const x = a.anne ? D.get(a.anne) : undefined;
  if (x) return { tur: 'hayvan', a: x };
  if (a.anneMetin?.trim()) return { tur: 'dis', ad: a.anneMetin.trim(), rol: 'anne', kaynak: 'elle' };
  return { tur: 'yok', rol: 'anne' };
}

export function babaBul(a: Hayvan, H: Hayvan[] | Dizin): SoyDugum {
  const D = H instanceof Map ? H : dizin(H);
  const x = a.baba ? D.get(a.baba) : undefined;
  if (x) return { tur: 'hayvan', a: x };
  if (a.babaMetin?.trim()) return { tur: 'dis', ad: a.babaMetin.trim(), rol: 'baba', kaynak: 'elle' };
  const anne = a.anne ? D.get(a.anne) : undefined;
  const boga = anne ? tohumlamaBabasi(anne, a.dob) : undefined;
  if (boga) {
    const h = bogaHayvani(boga, [...D.values()]);
    if (h && diffDays(h.dob, a.dob) >= EN_AZ_FARK) return { tur: 'hayvan', a: h };
    return { tur: 'dis', ad: boga, rol: 'baba', kaynak: 'tohumlama' };
  }
  return { tur: 'yok', rol: 'baba' };
}

/**
 * Atalar: satır 0 = hayvanın kendisi, satır 1 = [anne, baba], satır 2 = [anneanne, annenin babası, babaanne, babanın babası] …
 * Ebeveyni bilinmeyen/işletme dışı olan kartın üstü boş (null) kalır; uydurulmaz.
 */
export function atalar(a: Hayvan, H: Hayvan[], nesil = 3): (SoyDugum | null)[][] {
  const D = dizin(H);
  const satirlar: (SoyDugum | null)[][] = [[{ tur: 'hayvan', a }]];
  for (let n = 1; n < nesil; n++) {
    const onceki = satirlar[n - 1];
    satirlar.push(onceki.flatMap((d) => (d && d.tur === 'hayvan' ? [anneBul(d.a, D), babaBul(d.a, D)] : [null, null])));
  }
  return satirlar;
}

/** Hayvanın yavruları (anne ya da baba olarak), doğum sırasıyla */
export function yavrular(id: string, H: Hayvan[]): Hayvan[] {
  const D = dizin(H);
  const ben = D.get(id);
  if (!ben) return [];
  return H.filter((h) => h.id !== id && (ben.cins === 'D' ? h.anne === id : (() => { const b = babaBul(h, D); return b.tur === 'hayvan' && b.a.id === id; })()))
    .sort((x, y) => x.dob.getTime() - y.dob.getTime());
}

/** Yavrular ve onların yavruları (en fazla `derinlik` kuşak) */
export interface Soy { a: Hayvan; yavrular: Soy[] }
export function torunlar(id: string, H: Hayvan[], derinlik = 2): Soy[] {
  const gez = (x: string, d: number, yol: Set<string>): Soy[] => d <= 0 ? [] :
    yavrular(x, H).filter((y) => !yol.has(y.id)).map((y) => ({ a: y, yavrular: gez(y.id, d - 1, new Set([...yol, y.id])) }));
  return gez(id, derinlik, new Set([id]));
}

/** Ağaçta bilinen akraba sayısı: varsayılan hayvanı seçmek için */
export function akrabaSayisi(a: Hayvan, H: Hayvan[]): number {
  const yukari = atalar(a, H, 3).slice(1).flat().filter((d) => d && d.tur !== 'yok').length;
  const asagi = (L: Soy[]): number => L.reduce((t, s) => t + 1 + asagi(s.yavrular), 0);
  return yukari + asagi(torunlar(a.id, H, 2));
}

export function varsayilanMerkez(H: Hayvan[]): Hayvan | undefined {
  const aktif = H.filter((h) => h.yasam === 'Aktif');
  let en: Hayvan | undefined, enN = -1;
  for (const h of aktif) { const n = akrabaSayisi(h, H); if (n > enN || (n === enN && en && h.kupe.localeCompare(en.kupe, 'tr') < 0)) { en = h; enN = n; } }
  return en;
}

/**
 * Anne/baba seçimi denetimi (Bölüm 8): kendisi olamaz, anne dişi / baba erkek olmalı,
 * ebeveyn yavrudan en az ~10 ay önce doğmuş olmalı (bu şart döngüyü de engeller).
 * Var olan hayvanın doğum tarihi değişirse kendi yavrularıyla da karşılaştırılır.
 */
export function soyKontrol(H: Hayvan[], g: { id?: string; cins: 'D' | 'E'; dob: Date; anne?: string; baba?: string }): string | null {
  const D = dizin(H);
  for (const [rol, pid, cins] of [['Anne', g.anne, 'D'], ['Baba', g.baba, 'E']] as const) {
    if (!pid) continue;
    if (pid === g.id) return `${rol} olarak hayvanın kendisi seçilemez.`;
    const p = D.get(pid);
    if (!p) return `${rol} kaydı bulunamadı.`;
    if (p.cins !== cins) return rol === 'Anne' ? 'Anne olarak dişi bir hayvan seçilmeli.' : 'Baba olarak erkek bir hayvan seçilmeli.';
    if (diffDays(p.dob, g.dob) < EN_AZ_FARK) return `${rol}, yavrudan en az 10 ay önce doğmuş olmalı. Doğum tarihlerini kontrol edin.`;
  }
  if (g.id) {
    const ben = D.get(g.id);
    const cocuk = ben ? H.filter((h) => h.anne === g.id || h.baba === g.id) : [];
    if (cocuk.some((c) => diffDays(g.dob, c.dob) < EN_AZ_FARK)) return 'Bu hayvanın kayıtlı bir yavrusu bu doğum tarihine göre çok erken doğmuş görünüyor. Doğum tarihini kontrol edin.';
    if (ben && ben.cins !== g.cins && cocuk.length) return 'Yavrusu kayıtlı bir hayvanın cinsiyeti değiştirilemez; önce yavruların anne/baba bilgisini düzeltin.';
  }
  return null;
}

/**
 * Bütün işletmenin soy ağacı (Sürüm 3.29): inek aileleri anne çizgisiyle (anne → yavru → torun …) kurulur.
 * Kök: annesi işletmede kayıtlı olmayan ve en az bir yavrusu olan hayvan. Babalar her yavrunun yanında yazılır.
 * Hiç anne/yavru bağlantısı olmayanlar ayrı listelenir.
 */
export interface Aile { a: Hayvan; yavrular: Aile[]; boy: number; aktif: number; kusak: number }
export function aileler(H: Hayvan[]): { aileler: Aile[]; baglantisiz: Hayvan[] } {
  const D = dizin(H);
  const cocuk = new Map<string, Hayvan[]>();
  for (const h of H) if (h.anne && D.has(h.anne) && h.anne !== h.id) { const L = cocuk.get(h.anne) ?? []; L.push(h); cocuk.set(h.anne, L); }
  const kur = (a: Hayvan, yol: Set<string>): Aile => {
    const y = (cocuk.get(a.id) ?? []).filter((c) => !yol.has(c.id)).sort((x, z) => x.dob.getTime() - z.dob.getTime())
      .map((c) => kur(c, new Set([...yol, c.id])));
    return { a, yavrular: y, boy: 1 + y.reduce((t, s) => t + s.boy, 0), aktif: (a.yasam === 'Aktif' ? 1 : 0) + y.reduce((t, s) => t + s.aktif, 0),
      kusak: 1 + Math.max(0, ...y.map((s) => s.kusak)) };
  };
  const kokMu = (h: Hayvan) => !(h.anne && D.has(h.anne));
  const liste = H.filter((h) => kokMu(h) && cocuk.has(h.id)).map((h) => kur(h, new Set([h.id])))
    .sort((x, y) => y.boy - x.boy || x.a.kupe.localeCompare(y.a.kupe, 'tr'));
  const baglantisiz = H.filter((h) => kokMu(h) && !cocuk.has(h.id))
    .sort((x, y) => (x.yasam === 'Aktif' ? 0 : 1) - (y.yasam === 'Aktif' ? 0 : 1) || x.kupe.localeCompare(y.kupe, 'tr'));
  return { aileler: liste, baglantisiz };
}
