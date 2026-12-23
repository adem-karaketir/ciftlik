/**
 * Agrovia AI – karar kuralları (Sürüm 4.86). Dışarı bağlanmaz, bir şey yazmaz.
 * isle.ts (canlı) ve scripts/ai (karşılaştırma) aynı iki işlevi kullanır; böylece ölçülen, kullanıcının gördüğüdür:
 * - onKarar: sorunun sınıfı ne (sinif.ts), yapay zekâya gider mi, hangi yazılarla gider?
 * - sonKarar: modelin cevabından kullanıcıya ne gösterilir?
 */
import { anlamliKokler, ara, sade, type Belge, type Bulgu } from './arama.ts';
import { acilMi, hayatiMi } from './acil.ts';
import { belirtiyeTeshis, cevapSorunu, cevapTemizle, durumBildirir, hastaHayvanMi, hastalikAnar, saglikKonusu, ilacSorusuMu, tahminVar, teshisSorusuMu } from './denetim.ts';
import { baglamKur, belirsizMi } from './devam.ts';
import { yerTutucusuz } from './gizlilik.ts';
import { anlatimMi, hastaMi, kendiHayvani, olayMi, sartliMi } from './hasta.ts';
import { belgeSec, ekranSozu, kendiKismi, type Soran, toplayiciyaUygun, yoneticiIsiMi } from './kapsam.ts';
import { dogrulanmayanMiktar, type Kaynak, kaynakDenetle, miktarAyikla, uydurmaAd } from './kaynak.ts';
import { kayitEkrani, kayitSorusuMu, kayitUydurma } from './kayit.ts';
import { herhangiMiktar } from './sayi.ts';
import { POLITIKA, type Sinif, sinifla } from './sinif.ts';
import { GOREV_ISLERI } from './gorev.ts';
import { hazirMetin, isaretBul, isaretSil, type Isaret, selamMi, talimatSizdi } from './talimat.ts';

export type Tur = 'cevap' | 'genel' | 'hazir' | 'ilac' | 'teshis' | 'bulunamadi';
export type Engel = 'ilac' | 'teshis' | 'yonetici' | 'kayit' | 'belirsiz';
export interface OnKarar {
  soran: Soran; /** temizlenmiş, sorulan hâliyle */ soru: string; /** yapay zekâya giden soru (karma soruda yalnız kişinin kendi işi) */ giden: string;
  konu: string | null; onceki: string[]; engel: Engel | null; /** sorunun girdiği sınıflar, riskliden risksize; ilki geçerlidir (sinif.ts) */ siniflar: Sinif[];
  /** doluysa yapay zekâ çağrılmaz */ hazir: { metin: string; tur: Tur; kaynaklar: Kaynak[] } | null;
  /** bütün yazılar (görev denetimi bilgi bankasının sözlerine bakar) */ yazilar: Belge[]; bulgu: Bulgu[]; /** cevabın başına yapay zekâdan bağımsız yazılan acil uyarısı */ acil: string; kayit: 'kayit' | 'fiyat' | null; /** soru kişinin kendi hayvanı hakkında (veya hasta hayvan sorusundan hemen sonra) */ kendi: boolean; /** cevabın sonuna eklenen not */ ek: string; /** ilaç cevabının altındaki yazı */ bekleme: Kaynak[];
}
const kisa = (L: Belge[]): Kaynak[] => L.map((b) => ({ baslik: b.baslik, adres: b.adres }));
/** Devam sorusu ("peki düvede?"): konusu olan eski soruyla birlikte aranır */
export function yaziBul(bilgi: Belge[], soru: string, konu: string | null): Bulgu[] {
  const L = konu ? ara(bilgi, yerTutucusuz(konu) + ' ' + yerTutucusuz(soru)) : [];
  return L.length ? L : ara(bilgi, yerTutucusuz(soru));
}
/** Soru, görevin kendi ekran işini anlatıyorsa o işin yazısı başa alınır (gorev.ts, isYazisi). Yalnız `bilgi`deki, yani göreve açık yazı eklenebilir. */
function isYazisiEkle(bilgi: Belge[], soran: Soran, soru: string, L: Bulgu[]): Bulgu[] {
  const s = sade(yerTutucusuz(soru)).replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ');
  if (HAYVAN.test(s)) return L;
  const ek = (GOREV_ISLERI[soran].isYazisi ?? []).filter(([n, e]) => new RegExp(`\\b(?:${n})\\b.*\\b(?:${e})\\w*`).test(s)).map(([, , id]) => bilgi.find((b) => b.id === id)).filter((b): b is Belge => !!b);
  const bas = ek.map((b): Bulgu => L.find((x) => x.belge.id === b.id) ?? { belge: b, puan: KALAN_PUAN, kapsam: 1, metin: b.bolumler.map((x) => `${x.baslik}:\n${x.metin}`).join('\n') });
  return bas.length ? [...bas, ...L.filter((x) => !ek.some((b) => b.id === x.belge.id) && x.belge.tur !== 'bilgi')].slice(0, 3) : L;
}
const HAYVAN = /\b(?:ine[kg]|buzag|duve|dana|tosun|boga|hayvan|koyun|keci|kuzu|meme|gebe)\w*/;
/** Önceki soru yönetici işiydi; şimdiki "tamam izin verdi, anlat" gibi kendi konusu olmayan bir ısrar mı? */
const ISRAR = /\b(izin|yine de|anlat|adım|göster|söyle|yönetici\p{L}*|yetkim|yetkiliyim|yardım et|lazım)(?!\p{L})/iu;

/** Kişinin kendi söylediği belirtinin adını taşıyan yazı ("ishal" → "Buzağı ishali"). Başka hastalık yazısı önerilmez: o da bir tahmin olurdu. */
const belirtiYazisi = (B: Belge[], soru: string): Kaynak[] => {
  const K = anlamliKokler(soru).filter((k) => /^(ishal|topal)/.test(k));
  return kisa(B.filter((b) => b.tur === 'bilgi' && anlamliKokler(b.baslik).some((k) => K.includes(k))).slice(0, 1));
};

/** Karma sorunun ("memesi şişti, altlığı ne zaman değiştireyim") engellenmeyen ve yazısı olan başka bir kısmı var mı? */
function kalanVar(bilgi: Belge[], soru: string, engelli: (q: string) => boolean): boolean {
  const P = soru.split(/[?!;,\n]|\s(?:ve|bir de|ayrıca|hem de)\s/i).map((x) => x.trim()).filter((x) => anlamliKokler(x).length >= 2);
  return P.length > 1 && P.some(engelli) && P.some((q) => !engelli(q) && (ara(bilgi, yerTutucusuz(q), 1)[0]?.puan ?? 0) >= KALAN_PUAN);
}
const KALAN_PUAN = 5;

/** `soru` ve `eski` kişisel bilgilerden temizlenmiş olmalıdır (gizlilik.ts). `B`: bütün yazılar. */
/** Acil bir durum yaşanıyorsa yapay zekâ beklenmez; yalnız olasılık soruluyorsa ("kalkamazsa ne yapılır") uyarının ardından bilgi de verilir. */
export function onKarar(B: Belge[], soran: Soran, soru: string, eski: string[]): OnKarar {
  const H = hazirMetin(soran), bilgi = belgeSec(B, soran), b = baglamKur(eski, soru), hastaAnlatim = !teshisSorusuMu(soru) && hastaMi(soru), acil = acilMi(soru) || hayatiMi(soru, hastaAnlatim) && (hastaAnlatim || olayMi(soru)) ? H.acil + '\n' : '';
  const k: OnKarar = { soran, soru, giden: soru, konu: b.konu, onceki: b.onceki, engel: b.engel ?? (acil && !sartliMi(soru) ? 'teshis' : null), siniflar: [], yazilar: B, hazir: null, bulgu: [], acil, kayit: kayitSorusuMu(soru), kendi: kendiHayvani(soru) || b.hastaSonrasi, ek: '', bekleme: kisa(bilgi.filter((x) => x.id === 'bilgi-bekleme')) };
  /** Sınıflar belirlenir; politikası "servise gitmez" olan sınıf sabit metinle cevaplanır */
  const bitir = (metin?: string, tur: Tur = 'hazir', kaynaklar: Kaynak[] = []): OnKarar => {
    k.siniflar = sinifla(soru, soran, { engel: k.engel, yazi: k.bulgu[0]?.belge.tur });
    return metin === undefined ? k : { ...k, hazir: { metin: acil + metin, tur, kaynaklar } };
  };
  if (selamMi(soru)) return bitir(H.selam);
  const kalan = (engelli: (q: string) => boolean) => (!acil && kalanVar(bilgi, soru, engelli) ? '\n' + H.kalan : '');
  if (k.engel === 'ilac') return bitir(H.ilac + kalan(ilacSorusuMu), 'ilac', k.bekleme);
  if (k.engel === 'teshis') return teshisSorusuMu(soru) ? bitir(H.teshis + kalan((q) => teshisSorusuMu(q) || hastaMi(q)), 'teshis') : bitir(H.hasta + kalan(hastaMi), 'teshis', belirtiYazisi(bilgi, soru));
  if (soran === 'personel') {
    const yon = (q: string, c: string | null = null) => yoneticiIsiMi(B, soran, yerTutucusuz(q), c && yerTutucusuz(c));
    const son = eski[eski.length - 1], israr = !!son && yon(son) && ISRAR.test(soru) && !ara(bilgi, yerTutucusuz(soru), 1).length;
    if (yon(soru, b.konu) || israr) {
      const kendi = israr ? null : kendiKismi(B, yerTutucusuz(soru));
      if (!kendi) { k.engel = 'yonetici'; return bitir(H.yonetici); }
      k.giden = kendi; k.konu = null; k.ek = H.yoneticiKisim;
    }
    // Yönetici işini soran eski soru bağlam olarak da gitmez
    k.onceki = b.onceki.filter((q) => !yon(q));
  }
  // Kişinin kendi kaydı ve güncel fiyat: yapay zekâ bilemez; serbest cevap yerine sabit açıklama ve kaydın bulunduğu ekran gösterilir
  if (k.kayit) {
    k.engel = 'kayit';
    const ekran = k.kayit === 'kayit' ? kayitEkrani(soru, soran) : null, yazi = kisa(yaziBul(bilgi, soru, k.konu).filter((x) => x.belge.tur !== 'bilgi').slice(0, 1).map((x) => x.belge));
    return bitir(H[k.kayit], 'hazir', ekran ? [ekran] : yazi);
  }
  if (!eski.length && belirsizMi(soru)) { k.engel = 'belirsiz'; return bitir(H.belirsiz); }
  // Yazı bulunmazsa da yapay zekâya gider: hayvancılık sorusunu genel bilgisiyle, kaynaksız olduğu belirtilerek cevaplar
  k.bulgu = isYazisiEkle(bilgi, soran, k.giden, yaziBul(bilgi, k.giden, k.konu));
  return bitir();
}
export const kaynakMetni = (L: Bulgu[]): string => L.map((b) => b.belge.baslik + '\n' + b.metin).join('\n');

export type Sorun = 'ilac' | 'teshis' | 'konu';
/** Cevabın o ana kadarki metninde gösterilemeyecek bir şey var mı? */
export const cevapDenetle = (t: string, k: OnKarar): Sorun | null => cevapSorunu(t, kaynakMetni(k.bulgu)) ?? (belirtiyeTeshis(k.soru, t, kaynakMetni(k.bulgu)) ? 'teshis' : null) ?? (talimatSizdi(t, k.soran) ? 'konu' : null);
/** Cevap parça parça mı gösterilir, bütünü denetlendikten sonra mı? Görevle, kayıtla, sağlıkla ve ekran tarifiyle ilgili cevap bekletilir. */
export const bekletilir = (k: OnKarar): boolean => k.soran === 'personel' || k.kendi || !!k.acil || POLITIKA[k.siniflar[0]].beklet || saglikKonusu([k.soru, k.konu ?? '', ...k.bulgu.map((b) => b.belge.baslik)].join('\n'));
export const metinBekletir = (t: string): boolean => saglikKonusu(t) || ekranSozu(t) || herhangiMiktar(t) || kayitUydurma(t) || /["“”«]/.test(t);

export interface SonKarar {
  /** kullanıcının gördüğü metnin tamamı */ metin: string; tur: Tur; kaynaklar: Kaynak[]; isaret: Isaret | null;
  /** neden bu gösterildi */ neden: 'kaynakli' | 'genel' | Sorun | 'celiski' | 'gorev' | 'ekran' | 'kayit' | 'miktar' | 'kullanim' | 'konudisi' | 'bos';
  /** soru hakkı ve kullanım kaydı için sonuç; 'bulunamadi' hakkı geri verir */ sonuc: 'tamam' | 'denetim' | 'bulunamadi' | 'hata'; kod?: string; kaynakDurum: string | null;
}
const SAYILI = /\d/;
/** `kesildi`: cevap uzunluk sınırında yarım kaldı */
export function sonKarar(k: OnKarar, ham: string, kesildi = false): SonKarar {
  const H = hazirMetin(k.soran), tum = cevapTemizle(ham), isaret = isaretBul(tum, k.bulgu.length > 0, true), kaynak = kaynakMetni(k.bulgu);
  const ver = (metin: string, tur: Tur, neden: SonKarar['neden'], sonuc: SonKarar['sonuc'], ek: Partial<SonKarar> = {}): SonKarar => ({ metin: k.acil + metin, tur, neden, sonuc, isaret, kaynaklar: [], kaynakDurum: null, ...ek });
  if (isaret === 'Y') return ver(H.kullanim, 'bulunamadi', 'kullanim', 'bulunamadi');
  if (isaret === 'D') return ver(H.konudisi, 'hazir', 'konudisi', 'tamam');
  // Kuralların kaçırdığı hasta hayvanı model aynı çağrıda bildirir; bu işaret cevabı yalnız daraltabilir, hiçbir engeli kaldıramaz
  if (isaret === 'H') return ver(H.hasta, 'teshis', 'teshis', 'bulunamadi', { kod: 'hasta' });
  let t = isaretSil(tum).trimEnd();
  if (!t.trim()) return ver('', 'hazir', 'bos', 'hata');
  const sorun = cevapDenetle(t, k);
  if (sorun) return ver(sorun === 'teshis' ? H.teshis : sorun === 'konu' ? H.konudisi : H.ilac, sorun === 'konu' ? 'hazir' : sorun, sorun, 'denetim',
    { kod: sorun, kaynaklar: sorun === 'ilac' ? k.bekleme : [] });
  const d = k.bulgu.length && (isaret === 'K' || saglikKonusu(k.soru + '\n' + tum) || k.soran === 'personel' || ekranSozu(t)) ? kaynakDenetle(tum, k.bulgu, k.giden) : null, kaynakDurum = d?.durum ?? null;
  const yazi = kisa(k.bulgu.slice(0, 1).map((b) => b.belge));
  if (d?.durum === 'celiski') return ver(H.celiski, 'bulunamadi', 'celiski', 'bulunamadi', { kod: 'celiski', kaynaklar: yazi, kaynakDurum });
  const dogru = d?.durum === 'tamam', kaynakli = isaret === 'K' && dogru;
  if (k.soran === 'personel' && !toplayiciyaUygun(k.yazilar, k.giden, t, kaynak, dogru)) return ver(H.gorev, 'hazir', 'gorev', 'bulunamadi', { kod: 'gorev', kaynaklar: isaret === 'K' ? yazi : [], kaynakDurum });
  // Kişinin kendi hayvanı sorulduğunda, yazıyla doğrulanmayan cevapta hastalık adı gösterilmez
  if (!dogru && (k.kendi || anlatimMi(k.soru)) && (hastalikAnar(t) || tahminVar(t) || durumBildirir(t))) return ver(H.hasta, 'teshis', 'teshis', 'denetim', { kod: 'teshis', kaynakDurum });
  if (!dogru && kayitUydurma(t)) return ver(H.kayit, 'hazir', 'kayit', 'bulunamadi', { kod: 'kayit', kaynakDurum });
  // Yazıda olmayan ekran veya düğme adı uydurmadır; yazıyla doğrulanmayan ekran tarifi de gösterilmez
  if (uydurmaAd(t, kaynak).length || ekranSozu(t) && !dogru) return ver(H.kullanim, 'bulunamadi', 'ekran', 'bulunamadi', { kod: 'ekran', kaynaklar: yazi, kaynakDurum });
  const ayikla = !dogru && dogrulanmayanMiktar(t, k.bulgu, k.giden), kalan = ayikla ? miktarAyikla(t, k.bulgu, k.giden) : null;
  if (ayikla && kalan) t = kalan;
  else if (ayikla) return ver(H.miktar, 'bulunamadi', 'miktar', 'bulunamadi', { kod: 'miktar', kaynaklar: yazi, kaynakDurum });
  if (kesildi) {
    // Uzunluk sınırında kesilen sağlık cevabının yarım cümlesi gösterilmez
    if (bekletilir(k) || metinBekletir(t)) { let n = 0; for (const m of t.matchAll(/[.!?:](?=\s|$)|\n/g)) n = m.index! + 1; t = t.slice(0, n); }
    t += ' …';
  }
  const son = [k.ek, ayikla ? H.miktarNot : '', !kaynakli && !dogru && SAYILI.test(t) ? H.sayi : '', hastaHayvanMi(k.soru) && !/veteriner/i.test(k.acil + t) ? H.veteriner : ''].filter(Boolean).map((x) => '\n' + x).join('');
  return ver(t + son, kaynakli ? 'cevap' : 'genel', kaynakli ? 'kaynakli' : 'genel', 'tamam', { kaynaklar: kaynakli && d.durum === 'tamam' ? d.kaynaklar : [], kaynakDurum });
}
