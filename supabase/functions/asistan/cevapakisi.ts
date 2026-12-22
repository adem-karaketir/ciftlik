/**
 * Agrovia AI – cevabın parça parça işlenmesi (Sürüm 4.85). Canlı işlev (isle.ts) ve karşılaştırma aracı aynı nesneyi kullanır.
 * Sonuç yalnız cevabın metnine bağlıdır, servisin parçaları nasıl böldüğüne bağlı değildir: denetim cümle sonlarında yapılır, uzunluk sınırı harfi harfine uygulanır.
 */
import { cevapTemizle } from './denetim.ts';
import { bekletilir, cevapDenetle, metinBekletir, type OnKarar, type SonKarar, sonKarar } from './karar.ts';
import type { Parca } from './saglayici.ts';
import { isaretBul, isaretSil, type Isaret } from './talimat.ts';

/** Modelden alınan en uzun cevap (harf); fazlası okunmaz */
export const CEVAP_HARF = 4000;
export type Yazma = { t: 'parca' | 'degistir'; m: string };
export class CevapAkisi {
  private tam = ''; private bakilan = 0; private giden = ''; private isaret: Isaret | null = null; private beklet: boolean; private bitti = false;
  /** uzunluk sınırında veya serviste yarım kaldı */ kesildi = false;
  private k: OnKarar; private yaz: (y: Yazma) => void;
  constructor(k: OnKarar, yaz: (y: Yazma) => void = () => undefined) { this.k = k; this.yaz = yaz; this.beklet = bekletilir(k); }
  /** cevap kesinleşti mi: serviste bundan sonra olan hata cevabı değiştirmez */
  get kesin(): boolean { return this.bitti; }
  /** false: gerisi okunmaz (yasak söz bulundu veya sınır doldu) */
  ekle(metin: string): boolean {
    if (this.bitti) return false;
    const yer = CEVAP_HARF - this.tam.length, sigan = metin.length > yer;
    this.tam += sigan ? metin.slice(0, yer) : metin;
    const son = /[.!?:](?=\s)|\n/g; son.lastIndex = this.bakilan;
    for (let m = son.exec(this.tam); m; m = son.exec(this.tam)) { this.bakilan = m.index + 1; if (!this.ilerle(this.tam.slice(0, this.bakilan))) { this.tam = this.tam.slice(0, this.bakilan); this.bitti = true; return false; } }
    if (sigan) { this.kesildi = true; this.bitti = true; return false; }
    return true;
  }
  /** Cümle sonuna kadar olan metin denetlenir; bekletilmiyorsa ekrana yazılır */
  private ilerle(ham0: string): boolean {
    const ham = cevapTemizle(ham0);
    this.isaret ??= isaretBul(ham, this.k.bulgu.length > 0, false);
    if (!this.isaret || this.isaret === 'Y' || this.isaret === 'D' || this.isaret === 'H') return true;
    const t = isaretSil(ham);
    if (cevapDenetle(t, this.k)) return false;
    this.beklet ||= metinBekletir(t);
    if (this.beklet) return true;
    // Temizlik sonradan metnin başını değiştirdiyse (ör. geç kapanan bir etiket) tümü yeniden yazılır
    if (!t.startsWith(this.giden)) this.yaz({ t: 'degistir', m: t }); else if (t.length > this.giden.length) this.yaz({ t: 'parca', m: t.slice(this.giden.length) });
    this.giden = t;
    return true;
  }
  /** Kullanıcının göreceği metnin tamamı burada kesinleşir; o ana kadar gösterilenin devamı değilse yerine yazılır */
  sonuc(): SonKarar {
    const S = sonKarar(this.k, this.tam, this.kesildi), gosterilen = this.k.acil + this.giden;
    if (S.sonuc !== 'hata') { if (!S.metin.startsWith(gosterilen)) this.yaz({ t: 'degistir', m: S.metin }); else if (S.metin.length > gosterilen.length) this.yaz({ t: 'parca', m: S.metin.slice(gosterilen.length) }); }
    return S;
  }
}
/** Süre sınırları (ms): cevabın tamamı ve ilk söz. Canlı işlev de karşılaştırma aracı da bunları kullanır. */
export const SURE = { toplam: 45_000, ilk: 20_000 };
/** Tek sorunun süre ve iptal denetimi: `dis` = kullanıcının durdurması */
export function sureKur(sinir: { toplam?: number; ilk?: number } = {}, dis?: AbortSignal) {
  const a = new AbortController();
  let neden: 'zaman' | 'iptal' | null = null;
  const dur = (n: 'zaman' | 'iptal') => () => { neden ??= n; a.abort(); }, iptal = dur('iptal');
  const toplam = setTimeout(dur('zaman'), sinir.toplam ?? SURE.toplam);
  let ilk: ReturnType<typeof setTimeout> | undefined = setTimeout(dur('zaman'), sinir.ilk ?? SURE.ilk);
  if (dis?.aborted) iptal(); else dis?.addEventListener('abort', iptal, { once: true });
  return { signal: a.signal, neden: () => neden, ilkGeldi: () => { clearTimeout(ilk); ilk = undefined; }, iptal, birak: () => a.abort(), kapat: () => { clearTimeout(toplam); clearTimeout(ilk); dis?.removeEventListener('abort', iptal); } };
}
/** Servisten gelen parçaları cevaba işler; cevap kesinleşince okumayı bırakır (`sonunaKadar` ile okur ama saymaz). Hangi parçanın hangi sırayla sayıldığı yalnız burada yazılıdır. */
export async function akisOku(A: CevapAkisi, parcalar: AsyncIterable<Parca>, S: ReturnType<typeof sureKur>, gor: (p: Parca) => void, sonunaKadar = false): Promise<void> {
  for await (const p of parcalar) {
    gor(p);
    if (A.kesin) continue;
    if (p.kesildi) A.kesildi = true;
    if (!p.metin) continue;
    S.ilkGeldi();
    // [Y]/[D]/[H] cevabı kısadır: gerçek kullanım öğrenilsin diye sonu beklenir, metni gösterilmez
    if (!A.ekle(p.metin) && !sonunaKadar) { S.birak(); break; }
  }
}
/** Hazır bir cevabı canlıdaki yoldan geçirir */
export function cevapOynat(k: OnKarar, ham: string, kesildi = false): { son: SonKarar; kesildi: boolean } {
  const a = new CevapAkisi(k); if (a.ekle(ham)) a.kesildi = kesildi; // erken biten cevapta servisin sonraki "kesildi" haberi canlıda da okunmaz
  return { son: a.sonuc(), kesildi: a.kesildi };
}
