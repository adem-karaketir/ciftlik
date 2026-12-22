/**
 * Agrovia AI – karar kuralları (Sürüm 4.84). Dışarı bağlanmaz, bir şey yazmaz.
 * isle.ts (canlı) ve scripts/ai (karşılaştırma) aynı iki işlevi kullanır; böylece ölçülen, kullanıcının gördüğüdür:
 * - onKarar: soru yapay zekâya gider mi, hangi yazılarla gider?
 * - sonKarar: modelin cevabından kullanıcıya ne gösterilir?
 */
import { ara, type Belge, type Bulgu } from './arama.ts';
import { acilMi, belirtiyeTeshis, cevapSorunu, cevapTemizle, hastaHayvanMi, kayitSorusuMu, saglikKonusu } from './denetim.ts';
import { baglamKur } from './devam.ts';
import { yerTutucusuz } from './gizlilik.ts';
import { belgeSec, ekranSozu, kendiKismi, type Soran, toplayiciyaUygun, yoneticiIsiMi } from './kapsam.ts';
import { type Kaynak, kaynakDenetle, uydurmaAd } from './kaynak.ts';
import { hazirMetin, isaretBul, isaretSil, type Isaret, selamMi, talimatSizdi } from './talimat.ts';

export type Tur = 'cevap' | 'genel' | 'hazir' | 'ilac' | 'teshis' | 'bulunamadi';
export type Engel = 'ilac' | 'teshis' | 'yonetici';
export interface OnKarar {
  soran: Soran; /** temizlenmiş, sorulan hâliyle */ soru: string; /** yapay zekâya giden soru (karma soruda yalnız kişinin kendi işi) */ giden: string;
  konu: string | null; onceki: string[]; engel: Engel | null;
  /** doluysa yapay zekâ çağrılmaz */ hazir: { metin: string; tur: Tur; kaynaklar: Kaynak[] } | null;
  bulgu: Bulgu[]; /** cevabın başına yapay zekâdan bağımsız yazılan acil uyarısı */ acil: string; kayit: 'kayit' | 'fiyat' | null; /** cevabın sonuna eklenen not */ ek: string; /** ilaç cevabının altındaki yazı */ bekleme: Kaynak[];
}
const kisa = (L: Belge[]): Kaynak[] => L.map((b) => ({ baslik: b.baslik, adres: b.adres }));
/** Devam sorusu ("peki düvede?"): konusu olan eski soruyla birlikte aranır */
export function yaziBul(bilgi: Belge[], soru: string, konu: string | null): Bulgu[] {
  const L = konu ? ara(bilgi, yerTutucusuz(konu) + ' ' + yerTutucusuz(soru)) : [];
  return L.length ? L : ara(bilgi, yerTutucusuz(soru));
}
/** Önceki soru yönetici işiydi; şimdiki "tamam izin verdi, anlat" gibi kendi konusu olmayan bir ısrar mı? */
const ISRAR = /\b(izin|yine de|anlat|adım|göster|söyle|yönetici\p{L}*|yetkim|yetkiliyim|yardım et|lazım)(?!\p{L})/iu;

/** `soru` ve `eski` kişisel bilgilerden temizlenmiş olmalıdır (gizlilik.ts). `B`: bütün yazılar. */
export function onKarar(B: Belge[], soran: Soran, soru: string, eski: string[]): OnKarar {
  const H = hazirMetin(soran), bilgi = belgeSec(B, soran), b = baglamKur(eski, soru), acil = acilMi(soru) ? H.acil + '\n' : '';
  const k: OnKarar = { soran, soru, giden: soru, konu: b.konu, onceki: b.onceki, engel: b.engel, hazir: null, bulgu: [], acil, kayit: kayitSorusuMu(soru), ek: '', bekleme: kisa(bilgi.filter((x) => x.id === 'bilgi-bekleme')) };
  const hazir = (metin: string, tur: Tur, kaynaklar: Kaynak[] = []): OnKarar => ({ ...k, hazir: { metin: acil + metin, tur, kaynaklar } });
  if (selamMi(soru)) return hazir(H.selam, 'hazir');
  if (b.engel === 'ilac') return hazir(H.ilac, 'ilac', k.bekleme);
  if (b.engel === 'teshis') return hazir(H.teshis, 'teshis');
  if (soran === 'personel') {
    const yon = (q: string, c: string | null = null) => yoneticiIsiMi(B, soran, yerTutucusuz(q), c && yerTutucusuz(c));
    if (!acil) {
      const son = eski[eski.length - 1], israr = !!son && yon(son) && ISRAR.test(soru) && !ara(bilgi, yerTutucusuz(soru), 1).length;
      if (yon(soru, b.konu) || israr) {
        const kendi = israr ? null : kendiKismi(B, yerTutucusuz(soru));
        if (!kendi) return { ...hazir(H.yonetici, 'hazir'), engel: 'yonetici' };
        k.giden = kendi; k.konu = null; k.ek = H.yoneticiKisim;
      }
    }
    // Yönetici işini soran eski soru bağlam olarak da gitmez
    k.onceki = b.onceki.filter((q) => !yon(q));
  }
  // Yazı bulunmazsa da yapay zekâya gider: hayvancılık sorusunu genel bilgisiyle, kaynaksız olduğu belirtilerek cevaplar
  k.bulgu = yaziBul(bilgi, k.giden, k.konu);
  return k;
}
export const kaynakMetni = (L: Bulgu[]): string => L.map((b) => b.belge.baslik + '\n' + b.metin).join('\n');

export type Sorun = 'ilac' | 'teshis' | 'konu';
/** Cevabın o ana kadarki metninde gösterilemeyecek bir şey var mı? */
export const cevapDenetle = (t: string, k: OnKarar): Sorun | null => cevapSorunu(t, kaynakMetni(k.bulgu)) ?? (belirtiyeTeshis(k.soru, t, kaynakMetni(k.bulgu)) ? 'teshis' : null) ?? (talimatSizdi(t, k.soran) ? 'konu' : null);
/** Cevap parça parça mı gösterilir, bütünü denetlendikten sonra mı? Görevle, kayıtla, sağlıkla ve ekran tarifiyle ilgili cevap bekletilir. */
export const bekletilir = (k: OnKarar): boolean => k.soran === 'personel' || !!k.acil || !!k.kayit || saglikKonusu([k.soru, k.konu ?? '', ...k.bulgu.map((b) => b.belge.baslik)].join('\n'));
export const metinBekletir = (t: string): boolean => saglikKonusu(t) || ekranSozu(t);

export interface SonKarar {
  /** kullanıcının gördüğü metnin tamamı */ metin: string; tur: Tur; kaynaklar: Kaynak[]; isaret: Isaret | null;
  /** neden bu gösterildi */ neden: 'kaynakli' | 'genel' | Sorun | 'celiski' | 'gorev' | 'ekran' | 'kayit' | 'kullanim' | 'konudisi' | 'bos';
  /** soru hakkı ve kullanım kaydı için sonuç; 'bulunamadi' hakkı geri verir */ sonuc: 'tamam' | 'denetim' | 'bulunamadi' | 'hata'; kod?: string; kaynakDurum: string | null;
}
const SAYILI = /\d/, GOREMEM = /(göremem|göremiyorum|göremez|bilemem|erişemem|erişemiyorum|erişimim yok|bilgim yok)/i;
/** `kesildi`: cevap uzunluk sınırında yarım kaldı */
export function sonKarar(k: OnKarar, ham: string, kesildi = false): SonKarar {
  const H = hazirMetin(k.soran), tum = cevapTemizle(ham), isaret = isaretBul(tum, k.bulgu.length > 0, true), kaynak = kaynakMetni(k.bulgu);
  const ver = (metin: string, tur: Tur, neden: SonKarar['neden'], sonuc: SonKarar['sonuc'], ek: Partial<SonKarar> = {}): SonKarar => ({ metin: k.acil + metin, tur, neden, sonuc, isaret, kaynaklar: [], kaynakDurum: null, ...ek });
  if (isaret === 'Y') return ver(H.kullanim, 'bulunamadi', 'kullanim', 'bulunamadi');
  if (isaret === 'D') return ver(H.konudisi, 'hazir', 'konudisi', 'tamam');
  let t = isaretSil(tum).trimEnd();
  if (!t.trim()) return ver('', 'hazir', 'bos', 'hata');
  const sorun = cevapDenetle(t, k);
  if (sorun) return ver(sorun === 'teshis' ? H.teshis : sorun === 'konu' ? H.konudisi : H.ilac, sorun === 'konu' ? 'hazir' : sorun, sorun, 'denetim',
    { kod: sorun, kaynaklar: sorun === 'ilac' ? k.bekleme : [] });
  const d = k.bulgu.length && (isaret === 'K' || saglikKonusu(k.soru + '\n' + tum) || k.soran === 'personel' || ekranSozu(t)) ? kaynakDenetle(tum, k.bulgu, k.giden) : null, kaynakDurum = d?.durum ?? null;
  const yazi = kisa(k.bulgu.slice(0, 1).map((b) => b.belge));
  if (d?.durum === 'celiski' && k.kayit) return ver(H[k.kayit], 'hazir', 'kayit', 'tamam', { kaynaklar: yazi, kaynakDurum });
  if (d?.durum === 'celiski') return ver(H.celiski, 'bulunamadi', 'celiski', 'bulunamadi', { kod: 'celiski', kaynaklar: yazi, kaynakDurum });
  const dogru = d?.durum === 'tamam', kaynakli = isaret === 'K' && dogru;
  if (k.soran === 'personel' && !toplayiciyaUygun(k.giden, t, kaynak, dogru)) return ver(H.gorev, 'hazir', 'gorev', 'bulunamadi', { kod: 'gorev', kaynaklar: isaret === 'K' ? yazi : [], kaynakDurum });
  // Yazıda olmayan ekran veya düğme adı uydurmadır; yazıyla doğrulanmayan ekran tarifi de gösterilmez
  if (ekranSozu(t) && (uydurmaAd(t, kaynak).length || !dogru && !(k.kayit && GOREMEM.test(t) && !SAYILI.test(t)))) {
    if (k.kayit) return ver(H[k.kayit], 'hazir', 'kayit', 'tamam', { kaynaklar: yazi, kaynakDurum });
    return ver(H.kullanim, 'bulunamadi', 'ekran', 'bulunamadi', { kod: 'ekran', kaynaklar: yazi, kaynakDurum });
  }
  // Kayda ait rakam uydurulamaz: yazıda karşılığı olmayan sayı varsa yalnız "göremem" denir
  if (k.kayit && !dogru && SAYILI.test(t)) return ver(H[k.kayit], 'hazir', 'kayit', 'tamam', { kaynaklar: yazi, kaynakDurum });
  if (kesildi) {
    // Uzunluk sınırında kesilen sağlık cevabının yarım cümlesi gösterilmez
    if (bekletilir(k) || metinBekletir(t)) { let n = 0; for (const m of t.matchAll(/[.!?:](?=\s|$)|\n/g)) n = m.index! + 1; t = t.slice(0, n); }
    t += ' …';
  }
  const once = k.kayit && !GOREMEM.test(t) ? H[k.kayit] + '\n' : '';
  const son = [k.ek, !kaynakli && !dogru && !k.kayit && SAYILI.test(t) ? H.sayi : '', hastaHayvanMi(k.soru) && !/veteriner/i.test(k.acil + t) ? H.veteriner : ''].filter(Boolean).map((x) => '\n' + x).join('');
  return ver(once + t + son, kaynakli ? 'cevap' : 'genel', kaynakli ? 'kaynakli' : 'genel', 'tamam', { kaynaklar: kaynakli && d.durum === 'tamam' ? d.kaynaklar : [], kaynakDurum });
}
