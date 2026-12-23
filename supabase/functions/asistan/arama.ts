/**
 * Agrovia AI – bilgi bankasında Türkçe arama (dış bağlantı ve vektör veritabanı yok).
 * Bu dosya Deno, tarayıcı (örnek mod) ve birim testinde aynen çalışır; ortama bağlı hiçbir şey kullanmaz.
 * Kelimeler Türkçe harflerden arındırılıp ilk 5 harfiyle karşılaştırılır (ekler büyük ölçüde düşer: "kızgınlığı" = "kizgi").
 */
export interface Belge {
  id: string; tur: 'bilgi' | 'yardim' | 'rehber' | 'sozluk' | 'koop'; baslik: string; adres: string; konu: string;
  etiket: string[]; ozet: string; bolumler: { baslik: string; metin: string }[];
}
export interface Bulgu { belge: Belge; puan: number; /** sorudaki anlamlı kelimelerin ağırlıkça ne kadarı bulundu (0–1) */ kapsam: number; metin: string }

const HARF: Record<string, string> = { ı: 'i', ğ: 'g', ş: 's', ç: 'c', ö: 'o', ü: 'u', â: 'a', î: 'i', û: 'u' };
/** Küçük harf + Türkçe harfleri sadeleştirme ("Buzağı" → "buzagi"); harf sayısı değişmez */
export const sade = (s: string) => s.normalize('NFC').toLocaleLowerCase('tr-TR').replace(/[ığşçöüâîû]/g, (h) => HARF[h]);

/** Soru ve bağlaç kelimeleri: aramada sayılmaz (sadeleştirilmiş hâlleri) */
const DURAK = new Set(('ve veya ile de da ki mi mu ne neler nedir nasil neden niye nicin kac kacinci hangi hangisi kim nerede nereden nereye bir bu su o icin gibi daha cok az en '
  + 'var yok olur olmali olan olarak olsun ben biz siz sen bana benim bizim sizin once sonra kadar gore ise ama fakat zaman lazim gerek gerekir gerekli miyim miyiz misin musun '
  + 'yapmali yapmaliyim yapilir yaparim yapayim yapsam yapacagim edilir ederim edeyim etmeli etmeliyim vermeli olacak oldu oluyor hakkinda bilgi anlat soyle acikla lutfen merhaba selam '
  + 'yapmaliyiz veririm vermeliyim verilir verilmeli veriyim anlarim anlariz anlasilir bakayim bakmali istiyorum istiyor isterim basladi katsam yapiliyor bulurum ediyor ediyorum demek diyor soyler ogren kisaca '
  + 'agrovia uygulama uygulamada mu mudur midir yani hem her hic sey seyi ya yada bile diye simdi bugun bugunku acaba').split(' '));

/** Çiftçinin kullandığı kelime → bilgi bankasındaki karşılığı (sadeleştirilmiş kök) */
const ES: [RegExp, string[]][] = [
  [/^(kolostrum|ilk sut)/, ['agiz', 'sutu']], [/^(cektir|asim|asil|toh|sperma|boga)/, ['tohumlama']], [/^(boga|cektir|ister|azgin|kizistir|kosnu|gelen|boganin)/, ['kizginlik']],
  [/^(hamile|gebe)/, ['gebelik']], [/^(danaya|dana)/, ['dana']], [/^(buzala|buzagila|dogur|dogum|dogac)/, ['dogum']], [/^(meme|memesi|topak|pihti)/, ['mastitis', 'meme']],
  [/^(ishal|surgun|amel)/, ['ishal']], [/^(memeden|sutten)/, ['kesme', 'sutten']], [/^(yatip|kalkam|yatan)/, ['hummasi', 'yatip']], [/^(topal|aksi|aksa|tirnak)/, ['topallik', 'tirnak']],
  [/^(kupe|kupes)/, ['kupe']], [/^(sil|silaj|slaj|misir)/, ['silaj']], [/^(sicak|yaz(in|da|lari|i)?$|bunal|serin)/, ['sicak', 'stresi']], [/^(yaz(ar|ac|ay|il|di|mak|iyo)|gir(er|ec|ey|il|mek|iyo))/, ['girisi', 'yazin']], [/^(zayif|sisman|yagl)/, ['kondisyon']],
  [/^(ilacl|antib|kalint)/, ['bekleme']], [/^(calisan|isci|bakici|coban)/, ['personel']], [/^(borc|alacak|hesap)/, ['cari', 'bakiye']], [/^(kuru|kuruya)/, ['kuruya']],
  [/^(yuzde|yag|protein|kalite)/, ['kalitesi']], [/^(satin|almak|yeni)/, ['yeni']], [/^(parola)/, ['sifre']], [/^(olen|oldu|kesil|satil|sattim)/, ['surud', 'cikar']],
];

export const kok = (k: string) => k.slice(0, 5);
export function kelimeler(s: string): string[] { return sade(s).split(/[^a-z0-9]+/).filter((k) => k.length >= 2); }

/** Metindeki anlamlı kelimelerin kökleri (soru ve bağlaç kelimeleri sayılmaz) */
export const anlamliKokler = (s: string): string[] => kelimeler(s).filter((k) => k.length >= 3 && !DURAK.has(k) && !/^\d+$/.test(k)).map(kok);

/** Sorudaki anlamlı kökler ve her birinin eş anlamlıları */
export function soruKokleri(soru: string): Map<string, string[]> {
  const M = new Map<string, string[]>();
  for (const k of kelimeler(soru)) {
    if (DURAK.has(k) || k.length < 3) continue;
    M.set(kok(k), [...new Set(ES.filter(([r]) => r.test(k)).flatMap(([, L]) => L.map(kok)))].filter((e) => e !== kok(k)));
  }
  return M;
}

/** İki kök aynı kelime mi: eşitse 1; kısa olan ötekinin başıysa 0,7. Üç harflilerde devamı Türkçe eke benzemeli
 *  ("sut" – "sutte" evet, "asi" – "asit" hayır). */
function uyum(a: string, b: string): number {
  if (a === b) return 1;
  const [k, u] = a.length < b.length ? [a, b] : [b, a];
  if (k.length < 3 || !u.startsWith(k)) return 0;
  if (k.length > 3) return 0.7;
  return (/[aeiou]$/.test(k) ? /^[lnysmdc]/ : /^[aeiouldtcs]/).test(u.slice(3)) ? 0.6 : 0;
}
const enUyum = (k: string, S: Set<string>) => { if (S.has(k)) return 1; let e = 0; for (const x of S) { const u = uyum(k, x); if (u > e) e = u; } return e; };

const kume = (s: string) => new Set(kelimeler(s).map(kok));
interface Dizin { belge: Belge; baslik: Set<string>; etiket: Set<string>; govde: Set<string>; bolum: Set<string>[] }
const dizinler = new WeakMap<Belge[], { D: Dizin[]; seyrek: Map<string, number> }>();
function dizinle(B: Belge[]) {
  let x = dizinler.get(B);
  if (!x) {
    const D = B.map((b): Dizin => ({ belge: b, baslik: kume(b.baslik), etiket: kume(b.etiket.join(' ') + ' ' + b.konu + ' ' + b.ozet),
      govde: kume(b.bolumler.map((x) => x.baslik + ' ' + x.metin).join(' ')), bolum: b.bolumler.map((x) => kume(x.baslik + ' ' + x.metin)) }));
    x = { D, seyrek: new Map() };
    dizinler.set(B, x);
  }
  return x;
}

/** Seyrek geçen kelime daha değerlidir (ters belge sıklığı) */
function seyreklik(k: string, x: ReturnType<typeof dizinle>): number {
  let s = x.seyrek.get(k);
  if (s === undefined) {
    let n = 0;
    for (const d of x.D) if (enUyum(k, d.baslik) || enUyum(k, d.etiket) || enUyum(k, d.govde)) n++;
    // Hiçbir yazıda geçmeyen kelime (ör. "önlenir", özel ad) aramayı tek başına bozmasın diye düşük sayılır
    s = n ? Math.log(1 + x.D.length / (1 + n)) : 1.6;
    x.seyrek.set(k, s);
  }
  return s;
}

/** Bir alanda kökün veya eş anlamlısının (0,75 ağırlıkla) bulunma derecesi, seyreklikle çarpılmış */
function deger(k: string, es: string[], S: Set<string>, x: ReturnType<typeof dizinle>): number {
  let d = enUyum(k, S) * seyreklik(k, x);
  for (const e of es) d = Math.max(d, 0.75 * enUyum(e, S) * seyreklik(e, x));
  return d;
}

/** Yazının en ilgili bölümleri, sınıra sığacak kadar; bölümlerin sırası korunur */
function metinSec(d: Dizin, K: Map<string, string[]>, x: ReturnType<typeof dizinle>, sinir: number): string {
  const P = d.belge.bolumler.map((b, i) => { let p = 0; for (const [k, es] of K) p += deger(k, es, d.bolum[i], x); return { i, p, b }; });
  let kalan = sinir;
  const sec = new Set<number>();
  for (const q of [...P].sort((a, b) => b.p - a.p || a.i - b.i)) { const u = q.b.baslik.length + q.b.metin.length + 3; if (u <= kalan) { sec.add(q.i); kalan -= u; } }
  const L = P.filter((q) => sec.has(q.i)).map((q) => `${q.b.baslik}:\n${q.b.metin}`);
  if (!L.length && P.length) L.push(`${P[0].b.baslik}:\n${P[0].b.metin.slice(0, sinir)}`);
  return (d.belge.ozet ? d.belge.ozet + '\n' : '') + L.join('\n');
}

/** Uzun soruda konu dışı kelime çok olur; daha düşük kapsam yeter ama başlık veya etikette en az iki kelime eşleşmelidir */
const enAzKapsam = (kelime: number) => (kelime <= 5 ? 0.45 : 0.22);
/** En ilgili en çok `adet` yazı. Soru bilgi bankasıyla ilgisizse boş döner. */
export function ara(B: Belge[], soru: string, adet = 3, metinSiniri = 1800): Bulgu[] {
  const K = soruKokleri(soru.replace(/\[[^\]]*\]/g, ' ')); // [telefon] gibi silinmiş numaralar aranmaz
  if (!K.size) return [];
  const esik = enAzKapsam(K.size);
  const x = dizinle(B);
  const toplam = [...K.keys()].reduce((s, k) => s + seyreklik(k, x), 0) || 1;
  const L = x.D.map((d) => {
    let puan = 0, bulunan = 0, baslikta = 0;
    for (const [k, es] of K) {
      const b = deger(k, es, d.baslik, x), e = deger(k, es, d.etiket, x), g = deger(k, es, d.govde, x);
      puan += 3 * b + 1.6 * e + g;
      if (b > 0 || e > 0) baslikta++;
      const s = seyreklik(k, x);
      const esVar = es.some((q) => enUyum(q, d.baslik) === 1 || enUyum(q, d.etiket) === 1);
      bulunan += Math.min(s, Math.max(b, e, g, esVar ? 0.9 * s : 0));
    }
    if (d.belge.tur === 'sozluk') puan *= 0.8; else if (d.belge.tur === 'rehber') puan *= 0.7;
    return { d, puan, baslikta, kapsam: Math.min(1, bulunan / toplam) };
  }).filter((r) => r.kapsam >= esik && r.puan > 0 && (r.baslikta >= 2 || K.size <= 5)).sort((a, b) => b.puan - a.puan);
  const enIyi = L[0]?.puan ?? 0;
  return L.filter((r) => r.puan >= enIyi * 0.5).slice(0, adet).map((r) => ({ belge: r.d.belge, puan: r.puan, kapsam: r.kapsam, metin: metinSec(r.d, K, x, metinSiniri) }));
}
