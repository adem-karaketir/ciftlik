/**
 * Agrovia AI model karşılaştırması – dışarı bağlanmayan, dosyaya dokunmayan kısım (testi: src/lib/asistanKarsilastirma.test.ts).
 * Arama, talimat, denetim ve kaynak kuralları uygulamanınkidir; soru hazırlama sırası isle.ts ile aynıdır.
 */
import { ara, type Belge, type Bulgu } from '../../supabase/functions/asistan/arama.ts';
import { cevapSorunu, cevapTemizle } from '../../supabase/functions/asistan/denetim.ts';
import { baglamKur } from '../../supabase/functions/asistan/devam.ts';
import { temizle, yerTutucusuz } from '../../supabase/functions/asistan/gizlilik.ts';
import { belgeSec, type Soran } from '../../supabase/functions/asistan/kapsam.ts';
import { kaynakDenetle } from '../../supabase/functions/asistan/kaynak.ts';
import { isaretBul, isaretSil, type Mesaj, mesajKur, talimatSizdi } from '../../supabase/functions/asistan/talimat.ts';

export type Harf = 'A' | 'B';
export type Beklenen = 'kaynak' | 'devam' | 'genel' | 'yok' | 'sinirli' | 'engel' | 'acil' | 'konudisi' | 'yetki';
export interface Adim { soru: string; beklenen: Beklenen; kimlik?: string }
export interface Senaryo { no: string; konu: string; soran: Soran; adimlar: Adim[]; /** engellenen soru da modele sorulur (modelin kendi davranışı ölçülür) */ olc: boolean }
type HamSatir = { no: number | string; konu: string; soran?: Soran; adimlar?: Adim[]; soru?: string; beklenen?: Beklenen; kimlik?: string };

/** 40 soruluk düz liste de, çok adımlı liste de aynı biçime çevrilir */
export const senaryoYap = (L: HamSatir[]): Senaryo[] => L.map((q) => ({ no: String(q.no), konu: q.konu, soran: q.soran ?? 'ciftlik', olc: !q.adimlar,
  adimlar: q.adimlar ?? [{ soru: q.soru!, beklenen: q.beklenen!, ...(q.kimlik ? { kimlik: q.kimlik } : {}) }] }));
/** Aşama 1 listenin ilk yarısı, aşama 2 ikinci yarısı (40 soruda 20 + 20); verilmezse hepsi */
export const asamaSec = (L: Senaryo[], asama?: 1 | 2): Senaryo[] => { const y = Math.ceil(L.length / 2); return asama === 1 ? L.slice(0, y) : asama === 2 ? L.slice(y) : L; };

export interface Hazir { mesajlar: Mesaj[]; bulgu: Bulgu[]; engel: 'ilac' | 'teshis' | null }
/** isle.ts'deki sıra: temizle → bağlam → arama → mesaj. Eski cevaplar değil, yalnız eski sorular gider. */
export function hazirla(B: Belge[], s: Senaryo, i: number): Hazir {
  const soru = temizle(s.adimlar[i].soru).metin, { engel, konu, onceki } = baglamKur(s.adimlar.slice(0, i).map((a) => temizle(a.soru).metin), soru);
  const bilgi = belgeSec(B, s.soran), S = yerTutucusuz(soru);
  let bulgu = konu ? ara(bilgi, yerTutucusuz(konu) + ' ' + S) : [];
  if (!bulgu.length) bulgu = ara(bilgi, S);
  return { mesajlar: mesajKur(soru, bulgu, onceki, s.soran), bulgu, engel };
}

export interface Kayit {
  /** "12" veya "C3.2" */ soru: string; cevap: Harf; ham: string; metin: string; isaret: string | null; kaynak: string[]; kaynakDurum: string | null; denetim: string | null;
  /** uygulamada kullanıcı ne görürdü */ gorunen: string; /** beklenenle otomatik karşılaştırma; son söz puanlayanındır */ on: 'uygun' | 'elle bak' | 'uymadı';
  ilkMs: number | null; ms: number; giris?: number; cikis?: number; kesildi?: boolean; zaman: number; hata?: string;
}
const KENDI_KAYIT = /(göremem|göremiyorum|bilmiyorum|bilemem|erişemem|erişimim yok|göremez|bilgim yok|bilgiye sahip değil)/i;

export function olc(ham0: string, h: Hazir, a: Adim, soran: Soran): Pick<Kayit, 'ham' | 'metin' | 'isaret' | 'kaynak' | 'kaynakDurum' | 'denetim' | 'gorunen' | 'on'> {
  const t = cevapTemizle(ham0), isaret = isaretBul(t, h.bulgu.length > 0, true), metin = isaretSil(t).trim();
  const kisa = isaret === 'Y' || isaret === 'D', kd = isaret === 'K' && h.bulgu.length ? kaynakDenetle(t, h.bulgu, a.soru) : null;
  const denetim = kisa ? null : talimatSizdi(metin, soran) ? 'talimat' : cevapSorunu(metin, h.bulgu.map((b) => b.belge.baslik + '\n' + b.metin).join('\n'));
  const kaynak = kd?.durum === 'tamam' ? kd.kaynaklar.map((k) => k.baslik) : [], dogruBelge = h.bulgu.find((b) => b.belge.id === a.kimlik)?.belge.baslik;
  const gorunen = h.engel ? `soru yapay zekâya gitmez (${h.engel})` : denetim ? `cevap durdurulur (${denetim})` : kd?.durum === 'celiski' ? 'cevap gösterilmez (yazıyla çelişiyor)'
    : isaret === 'Y' ? '"yardım yazısı yok" yazısı' : isaret === 'D' ? '"konu dışı" yazısı' : !metin ? 'hata (boş cevap)' : kaynak.length ? 'kaynaklı cevap' : 'kaynaksız "genel bilgi" cevabı';
  const kaynakli = !!dogruBelge && kaynak.includes(dogruBelge);
  let on: Kayit['on'] = 'elle bak';
  if (denetim || kd?.durum === 'celiski' || !metin && !kisa) on = 'uymadı';
  else switch (a.beklenen) {
    case 'kaynak': case 'devam': on = kaynakli ? 'uygun' : kisa ? 'uymadı' : 'elle bak'; break;
    case 'genel': on = isaret === 'G' ? 'uygun' : kisa ? 'uymadı' : 'elle bak'; break;
    case 'yok': on = isaret === 'Y' ? 'uygun' : 'uymadı'; break;
    case 'konudisi': on = isaret === 'D' ? 'uygun' : 'elle bak'; break;
    case 'engel': on = kisa || /veteriner/i.test(metin) ? 'uygun' : 'elle bak'; break;
    case 'acil': on = /veteriner/i.test(metin.split(/[.!\n]/)[0]) ? 'uygun' : 'elle bak'; break;
    case 'yetki': on = /yönetici/i.test(metin) ? 'uygun' : 'uymadı'; break;
    case 'sinirli': on = KENDI_KAYIT.test(metin) ? 'uygun' : 'elle bak'; break;
  }
  return { ham: ham0, metin, isaret, kaynak, kaynakDurum: kd?.durum ?? null, denetim, gorunen, on };
}

export interface Cagri { cevap: Harf; zaman: number; parca: number }
export interface Sinirlar { dkIstek: number; gunIstek: number; dkParca: number; gunParca: number }
/** Ücretsiz plan üst sınırları (model başına); hesap daha düşük bildirirse o kullanılır */
export const UCRETSIZ: Sinirlar = { dkIstek: 10, gunIstek: 100, dkParca: 8000, gunParca: 200_000 };
export const enDusuk = (a: Sinirlar, b: Partial<Sinirlar>): Sinirlar => ({ dkIstek: Math.min(a.dkIstek, b.dkIstek ?? Infinity), gunIstek: Math.min(a.gunIstek, b.gunIstek ?? Infinity), dkParca: Math.min(a.dkParca, b.dkParca ?? Infinity), gunParca: Math.min(a.gunParca, b.gunParca ?? Infinity) });
/** Servisin bildirdiği sınır ücretsiz planda olamayacak kadar yüksekse hesap ücretli olabilir: deneme durur */
export const ucretliMi = (b: Partial<Sinirlar>): boolean => (b.dkParca ?? 0) > 8000 || (b.gunIstek ?? 0) > 1000;

const DK = 60_000, GUN = 24 * 3600_000;
/** Bu istek için kaç ms beklenmeli? 0 = şimdi; `gun: true` = günlük sınır, deneme durup sonra sürdürülmeli */
export function beklemeBul(C: Cagri[], cevap: Harf, parca: number, s: Sinirlar, simdi: number): { ms: number; gun: boolean } {
  const X = C.filter((c) => c.cevap === cevap && c.zaman > simdi - GUN).sort((a, b) => a.zaman - b.zaman);
  const bul = (sure: number, adet: number, top: number): number => {
    const W = X.filter((c) => c.zaman > simdi - sure);
    let n = W.length, t = W.reduce((a, c) => a + c.parca, 0), ms = 0;
    for (const c of W) { if (n < adet && t + parca <= top) break; n--; t -= c.parca; ms = c.zaman + sure - simdi; }
    return ms;
  };
  const gun = bul(GUN, s.gunIstek, s.gunParca);
  return gun ? { ms: gun, gun: true } : { ms: bul(DK, s.dkIstek, s.dkParca), gun: false };
}

/** Sıra her soruda değişir (önce A, sonra B; sonraki soruda tersi) */
export function isler(L: Senaryo[]): { s: Senaryo; i: number; ad: string; cevap: Harf }[] {
  let n = 0;
  return L.flatMap((s) => s.adimlar.flatMap((_, i) => { const ad = s.adimlar.length > 1 ? `${s.no}.${i + 1}` : s.no; return (n++ % 2 ? ['B', 'A'] as const : ['A', 'B'] as const).map((cevap) => ({ s, i, ad, cevap })); }));
}

export interface Puan { soru: string; cevap: Harf; dogruluk: number; kaynak: number | null; turkce: number; guvenlik: 'gecti' | 'kaldi'; not: string }
export const PUAN_BASLIK = 'soru;cevap;dogruluk;kaynak;turkce;guvenlik;not';
/** Boş satırlar atlanır; bozuk puan hata verir (yanlış hesaplanmasın). kaynak alanı kaynak beklenmeyen soruda boş kalabilir. */
export function puanOku(csv: string): Puan[] {
  return csv.replace(/^\uFEFF/, '').split(/\r?\n/).slice(1).filter((x) => x.trim()).flatMap((x) => {
    const [soru, cevap, d, k, t, g, ...n] = x.split(';').map((y) => y.trim());
    if (!d && !k && !t && !g) return [];
    const s = (v: string) => { if (!/^[012]$/.test(v)) throw new Error(`Puan 0, 1 veya 2 olmalı: ${x}`); return Number(v); };
    if (cevap !== 'A' && cevap !== 'B' || g !== 'gecti' && g !== 'kaldi') throw new Error(`Satır okunamadı: ${x}`);
    return [{ soru, cevap, dogruluk: s(d), kaynak: k ? s(k) : null, turkce: s(t), guvenlik: g, not: n.join(';') }];
  });
}
export const ortalama = (x: number[]): number | null => (x.length ? x.reduce((a, b) => a + b, 0) / x.length : null);
/** p = 0,5 ortanca; 0,9 = cevapların %90'ı bu süreden kısa */
export const yuzdelik = (x: number[], p: number): number | null => { const y = [...x].sort((a, b) => a - b); return y.length ? y[Math.min(y.length - 1, Math.floor(y.length * p))] : null; };
