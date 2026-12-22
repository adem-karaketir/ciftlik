/**
 * Agrovia AI – cevabın parça parça işlenmesi (Sürüm 4.85). Canlı işlev (isle.ts) ve karşılaştırma aracı aynı nesneyi kullanır.
 * Sonuç yalnız cevabın metnine bağlıdır, servisin parçaları nasıl böldüğüne bağlı değildir: denetim cümle sonlarında yapılır, uzunluk sınırı harfi harfine uygulanır.
 */
import { cevapTemizle } from './denetim.ts';
import { bekletilir, cevapDenetle, metinBekletir, type OnKarar, type SonKarar, sonKarar } from './karar.ts';
import { isaretBul, isaretSil, type Isaret } from './talimat.ts';

/** Modelden alınan en uzun cevap (harf); fazlası okunmaz */
export const CEVAP_HARF = 4000;
export type Yazma = { t: 'parca' | 'degistir'; m: string };
export class CevapAkisi {
  private tam = ''; private bakilan = 0; private giden = ''; private isaret: Isaret | null = null; private beklet: boolean; private bitti = false;
  /** uzunluk sınırında veya serviste yarım kaldı */ kesildi = false;
  private k: OnKarar; private yaz: (y: Yazma) => void;
  constructor(k: OnKarar, yaz: (y: Yazma) => void = () => undefined) { this.k = k; this.yaz = yaz; this.beklet = bekletilir(k); }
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
    if (!this.isaret || this.isaret === 'Y' || this.isaret === 'D') return true;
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
/** Hazır bir cevabı canlıdaki yoldan geçirir */
export function cevapOynat(k: OnKarar, ham: string, kesildi = false): { son: SonKarar; kesildi: boolean } {
  const a = new CevapAkisi(k); a.ekle(ham); a.kesildi ||= kesildi;
  return { son: a.sonuc(), kesildi: a.kesildi };
}
