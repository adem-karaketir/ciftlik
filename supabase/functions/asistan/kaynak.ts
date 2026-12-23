/**
 * Agrovia AI – kaynak doğrulama. Modelin "bunu şu yazıdan aldım" demesi yetmez: cevaptaki her cümle verilen yazıyla karşılaştırılır.
 * - Yazıda karşılığı olmayan tek bir iddia veya sayı varsa kaynak gösterilmez, cevap "genel bilgi" sayılır.
 * - Cümle yazıdakinin tersini söylüyorsa ("yapın" / "yapmayın", "önce" / "sonra", "sıcak" / "soğuk") sonuç "celiski"dir.
 * Karşılaştırma kelime, sayı, olumsuzluk ve karşıt anlam üzerindendir; anlamı bütünüyle kavramaz. Şüphede kaynak gösterilmez.
 */
import { anlamliKokler, type Bulgu, sade } from './arama.ts';
import { islemMi, tarifMi } from './kapsam.ts';
import { evOlculeri, herhangiMiktar, miktarlar, rakamla, soruOlcegi } from './sayi.ts';

export interface Kaynak { baslik: string; adres: string; /** cevabın dayandığı, yazıdan aynen alınmış cümle */ alinti?: string }
const ALINTI = 180;
const cumleler = (s: string) => s.split(/(?<=[.!?:])\s+(?=[^a-zçğıöşü])|\n+/).map((x) => x.replace(/^\s*(?:[-•*]|\d{1,2}[.)])\s+/, '').trim()).filter(Boolean);
/** Virgül ve bağlaçlarla ayrılan parçalar: "soğuk süt vermeyin, ılık süt verin" iki ayrı sözdür */
const parcala = (c: string) => c.split(/\s*[,;:()]\s*|\s+(?:ama|fakat|ancak|ise|ve)\s+/).map((x) => x.trim()).filter((x) => anlamliKokler(x).length > 0);
/** Sayı, varsa birimiyle: "56. günde" → 56|gun; "1–2 hafta" → 1|hafta, 2|hafta */
const BIRIM = 'gun|hafta|ay|yil|saat|dakika|litre|kilo|kg|gram|gr|derece|cm|metre|kez|kere|ogun|yuzde|santim';
const sayilar = (m: string): [string, string][] => {
  const s = rakamla(m).replace(/%\s*(\d)/g, 'yuzde $1').replace(/\blt\b/g, 'litre').replace(/\bkilo\w*/g, 'kg').replace(/\bgr\b|(?<=\d ?)g\b/g, 'gram');
  return [...s.matchAll(/(yuzde\s+)?(\d+(?:[.,]\d+)*)(?=(?:\s*(?:[-–]|ile|ila|veya)\s*\d+(?:[.,]\d+)*)?[.'’]?\s*°?([a-z]*))/g)]
    .map((x) => [x[2].replace(',', '.'), x[1] ? 'yuzde' : new RegExp(`^(?:${BIRIM})`).exec(x[3])?.[0] ?? '']);
};
const sayiVar = (n: [string, string], L: [string, string][]) => L.some((y) => y[0] === n[0] && (!y[1] || !n[1] || y[1] === n[1]));
const oran = (K: string[], S: Set<string>) => { let n = 0; for (const k of K) if (S.has(k) || k.length === 5 && S.has(k.slice(0, 4))) n++; return K.length ? n / K.length : 0; };

/* ---------- Olumsuzluk ---------- */
/** "yapmayın, yapılmaz, yapmamalı, yapmıyor, yapamaz, yapmadı" → fiilin kökü; olumlu sözde null */
const OLUMSUZ = /^([a-z]{2,}?)(?:y?[ae])?m(?:[ae]y(?:in(?:iz)?|[ae]n\w*|[ae]c[ae]\w*|[iu]p|ip)|[ae]z\w*|[ae]m[ae](?:l[iı]\w*|k|s[iı]\w*|n[iı]z)|[ae]s[iu]n(?:l[ae]r)?|[ae]d[iu]\w*|[iu]yor\w*)$/;
const EYLEM = /(?:[iu]n(?:[iu]z)?|[iu]r|[ae]r|m[ae]l[iı]\w*|[ae]b[iu]l\w*|[iu]yor\w*|s[iu]n|[ae]c[ae][gk]\w*|[iu]l[iu]r)$/;
/** Edilgen eki atılır: "kesil", "verili" → "kes", "ver" */
const govde = (g: string) => (g.length > 4 ? g.replace(/(?:[iu]l|[iu]n|l|n)$/, '') : g);
const TEK_OLUMSUZ = new Set(['degil', 'degildir', 'yok', 'yoktur', 'olmaz', 'olmamali', 'hayir', 'yasak', 'yasaktir', 'sakincali', 'sakincalidir', 'zararli', 'zararlidir', 'gerekmez', 'gereksiz', 'gereksizdir', 'asla', 'sakin']);
interface Anlam { eksi: Set<string>; /** "birden değil" → birden */ degil: string[]; arti: string[]; tek: boolean; kel: Set<string>; kok: Set<string>; sade: string }
function anlam(m: string): Anlam {
  const W = sade(m).split(/[^a-z0-9]+/).filter(Boolean), eksi = new Set<string>(), arti: string[] = [], degil: string[] = [];
  let tek = false;
  W.forEach((w, i) => {
    const o = OLUMSUZ.exec(w);
    if (o && w !== 'olmaz') eksi.add(govde(o[1]));
    else if (TEK_OLUMSUZ.has(w)) {
      // "asla yapmayın" tek olumsuzdur
      if (!((w === 'asla' || w === 'sakin') && W.some((x) => OLUMSUZ.test(x)))) tek = true;
      if (/^(degil|yok|olmaz|olmamali)/.test(w) && i > 0) degil.push(W[i - 1].slice(0, 5));
    } else if (w.length > 3 && EYLEM.test(w)) arti.push(w);
  });
  return { eksi, degil, arti, tek, kel: new Set(W), kok: new Set(anlamliKokler(m)), sade: W.join(' ') };
}
const ayni = (g: string, w: string) => g.length >= 3 && (w.startsWith(g) || g.length >= 4 && g.startsWith(w.slice(0, 4)) && w.length >= 4);

/* ---------- Karşıt anlam ---------- */
const KARSIT: [RegExp, RegExp][] = ([['artir|artar|artis|artmas|arttir|coga|yuksel|yukselt', 'azalt|azalir|azalma|azalis|dusur|duser\\b|dusus'], ['once\\b|oncesi|oncesinde', 'sonra\\b|sonrasi'], ['sicak|ilik', 'soguk'],
  ['yuksek', 'dusuk'], ['erken', 'gec\\b|gecik'], ['fazla|cok\\b|bol\\b', 'az\\b|azar'], ['kuru\\b|kurula|kurut', 'islak|islat|nemli'], ['ilk\\b|en once', 'son\\b'], ['uzun|uzat', 'kisa'], ['buyuk', 'kucuk'], ['hizli|birden|aniden|ansizin', 'yavas|kademeli|azar azar|alistir'],
  ['basla', 'birak|bitir|sonlan|durdur'], ['ekle|kat(?:in|ilir|abil)|koy', 'cikar(?!in tank)|uzaklastir'], ['yararli|faydali|guvenli|uygun(?!suz)', 'zararli|tehlikeli|sakincali|uygunsuz'], ['serbest', 'yasak'], ['sabah', 'aksam'], ['gunduz', 'gece\\b'],
  ['acik|acin\\b|acik tut', 'kapali|kapat|kapali tut'], ['taze', 'bayat|kuflu|bozuk'], ['temiz', 'kirli'], ['zayif', 'sisman|yagli'], ['agir', 'hafif'], ['kolay', 'zor\\b'], ['yeterli', 'yetersiz'], ['en az|asgari|en dusuk', 'en cok|en fazla|azami'],
  ['ayir|ayri', 'birlikte|bir arada|karistir'], ['alt', 'ust\\b|ustu'], ['ic\\b|iceri', 'dis\\b|disari']] as [string, string][]).map(([a, b]) => [new RegExp(`\\b(?:${a})`), new RegExp(`\\b(?:${b})`)]);
/** Birinde yalnız "önce", ötekinde yalnız "sonra" geçen karşıt çift sayısı */
const karsitSay = (a: string, b: string) => { let n = 0; for (const [x, y] of KARSIT) { const [ax, ay, bx, by] = [x.test(a), y.test(a), x.test(b), y.test(b)]; if (ax && !ay && by && !bx || ay && !ax && bx && !by) n++; } return n; };

/** İki söz aynı konuda ters şey mi söylüyor? İki tersleme birbirini götürür: "az verin" = "fazla vermeyin" */
function tersMi(c: Anlam, k: Anlam): boolean {
  const karsit = karsitSay(c.sade, k.sade);
  // "birden değil" diyen yazıya karşı "birden kesilir" (ya da tersi)
  const olumluVar = (d: string[], x: Anlam) => d.some((w) => [...x.kel].some((y) => y.startsWith(w)) && !x.degil.includes(w) && !x.tek && !x.eksi.size);
  if (olumluVar(k.degil, c) || olumluVar(c.degil, k)) return karsit % 2 === 0;
  let eylem: boolean | null = null; // aynı fiil: true ters, false aynı yönde
  for (const g of c.eksi) { if ([...k.eksi].some((x) => ayni(g, x) || ayni(x, g))) eylem = false; else if (k.arti.some((w) => ayni(g, w))) eylem ??= true; }
  for (const w of c.arti) { const e = [...k.eksi].some((g) => ayni(g, w)), a = k.arti.some((x) => x.slice(0, 4) === w.slice(0, 4)); if (e && !a) eylem ??= true; else if (a) eylem ??= false; }
  const tek = c.tek !== k.tek && c.eksi.size === 0 && k.eksi.size === 0;
  const olumsuz = eylem ?? (tek || karsit > 0 && (c.eksi.size > 0 || c.tek) !== (k.eksi.size > 0 || k.tek));
  return ((olumsuz ? 1 : 0) + karsit) % 2 === 1;
}

const ortak = (a: Anlam, b: Anlam) => { let n = 0; for (const k of a.kok) if (b.kok.has(k) || k.length === 5 && b.kok.has(k.slice(0, 4))) n++; return n; };
/** Cevap parçası, yazıdaki en benzer söz(ler)in tersi mi? Aynı yönde eşit benzer bir söz varsa ters sayılmaz. */
function celisir(c: Anlam, S: Anlam[]): boolean {
  if (!c.kok.size) return false;
  const P = S.map((k) => { const n = ortak(c, k); return { k, n, puan: n / c.kok.size + 0.3 * n / Math.max(1, k.kok.size) }; }).filter((x) => x.n >= Math.min(2, c.kok.size) && x.n / c.kok.size >= 0.5).sort((a, b) => b.puan - a.puan);
  if (!P.length) return false;
  const T = P.filter((x) => x.puan >= P[0].puan - 0.1);
  return T.every((x) => tersMi(c, x.k));
}

/** Cümle hem olumlu hem olumsuz söz taşıyorsa bütünü karşılaştırılmaz, parçalarına bakılır */
const sozler = (c: string): Anlam[] => { const P = parcala(c).map(anlam), b = anlam(c); return P.length > 1 && (b.eksi.size || b.tek) && P.some((p) => !p.eksi.size && !p.tek) ? P : [b, ...P]; };

/** Bilgi iddiası olmayan yönlendirme: "Veterinerinizi arayın." */
const YONLENDIRME = /\bveteriner\w*\b[^.]{0,40}\b(ara|cagir|danis|goster|basvur|sor|haber ver|gorus)\w*|\b(emin degil|bilmiyorum|goremem|goremiyorum|yardim yazilari)/;

/* ---------- Günlük / öğün başına miktar ---------- */
/** "Günde 6 kg" yazısından "öğünde 6 kg" (veya tersi) çıkarılmış mı? Yemi iki üç katına çıkarır; bu yüzden cevap gösterilmez. Cevap ölçeği yazmamışsa sorununki geçerlidir. */
export function olcekKarisik(cevap: string, kaynak: string, soru = ''): boolean {
  const K = miktarlar(kaynak), S = new Set(sayilar(kaynak).map(([n]) => n)), q = soruOlcegi(soru);
  return miktarlar(cevap).some(({ n, o: yazili }) => { const o = yazili ?? q; if (!o) return false; const A = K.filter((k) => k.n === n); return !A.some((k) => k.o === o) && (A.some((k) => k.o) || o === 'ogun' && S.has(n)); });
}
const YEM = /\b(yem\w*|kesif|kaba|silaj|saman|yonca|\bot\b|arpa|misir|bugday|kepek|kuspe|posa|tuz|mama|agiz sut|rasyon|besle|yedir|premiks|yulaf|cavdar|melas|pancar|ekmek|korunga|\bfig\b|tritikale|mineral|soya)/, VERME = /\b(ver|yedir|icir|koy|dok|kat|ekle|yet|dus|cik|artir|azalt|bol|yesin|yemeli|olsun|tuket)\w*/;
/** Yem miktarı değildir: canlı ağırlık, günlük artış, süt verimi, su tüketimi */
const DISI = /\b(canli agirlik|agirlig|artis|sut ver(ir|im)|su ic|suya|agirlasinca|tartil)/;
/** Yazıyla tek tek doğrulanamayan yem miktarı söyleyen cümle mi? */
function dogrulanmayanCumle(c: string, bulgular: Bulgu[], soru: string): boolean {
  const s = rakamla(c);
  if (!herhangiMiktar(c) || /\b(dekar|donum|ekilir|ekim)\w*/.test(s) || DISI.test(s) && !/\b(yem|kesif|silaj|saman|yonca|arpa|misir|kepek|kuspe|posa)/.test(s)) return false;
  if (!(YEM.test(s) || YEM.test(sade(soru)) && !/\bkac (?:kilo|kg|litre) (?:gelir|eder|ceker|olur|cikar)\b/.test(sade(soru)) && (VERME.test(s) || miktarlar(c).length || !/\b(sut|su|litre)\b/.test(s)))) return false;
  if (!bulgular.length || kaynakDenetle(c, bulgular, '').durum !== 'tamam') return true;
  const K = rakamla(bulgular.map((b) => b.metin).join('\n')), S = new Set(K.match(/\d+(?:[.,]\d+)?/g));
  // Yazıyla söylenen sayı da ("yüzde on sekizi") yazıda geçmelidir
  if ((s.replace(/\[\d\]/g, ' ').match(/\d+(?:[.,]\d+)?/g) ?? []).some((n) => !S.has(n))) return true;
  return evOlculeri(c).some((o) => !K.includes(o)) || (s.match(/\b(?:yarisi|ucte|dortte|beste|onda|iki kati|uc kati)\b(?: \w+)?|\bbir (?:biberon|kepce|kova|avuc|tas|teneke|cuval|balya|olcek|kasik|fincan)\b/g) ?? []).some((o) => !K.includes(o));
}
export const dogrulanmayanMiktar = (cevap: string, bulgular: Bulgu[], soru: string): boolean => cumleler(cevap.replace(/([.!?])((?:\s*\[\d\])+)/g, '$2$1')).some((c) => dogrulanmayanCumle(c, bulgular, soru));
/**
 * Doğrulanamayan miktarı söyleyen cümle çıkarılır, kalan öğüt gösterilir ("azar azar alıştırın, önünde su bulunsun"). Kalan bir şey söylemiyorsa null.
 * Çıkarılan miktara atıf yapan cümle ("bu miktarı iki öğüne bölün") de gider.
 */
const ATIF = /\b(?:bu|o|ayni|soylenen|yukaridaki) (?:miktar|kadar|olcu)\w*|\bbunu\b/, BAGLI = /^[^a-z0-9]*(?:bu|bun\w*|boyle\w*|o|onu\w*|ondan|sonra\w*|ardindan|daha sonra|ayrica bu|yani)\b/;
export function miktarAyikla(cevap: string, bulgular: Bulgu[], soru: string): string | null {
  let cikti = false;
  const satirlar = cevap.split('\n').map((satir) => {
    const im = /^\s*(?:[-•*]|\d{1,2}[.)])\s+/.exec(satir)?.[0] ?? '';
    const C = satir.slice(im.length).split(/(?<=[.!?])\s+(?=[^a-zçğıöşü])/).filter((c) => {
      // Çıkarılan cümleye bağlı olan ("Bu süreçte…") tek başına yanlış anlaşılır: o da gider
      const at = dogrulanmayanCumle(c, bulgular, soru) || ATIF.test(sade(c)) || cikti && BAGLI.test(sade(c));
      cikti = at; return !!c.trim() && !at;
    });
    return C.length ? im + C.join(' ') : '';
  }).filter((x) => x.trim() && !/:$/.test(x.trim()));
  return satirlar.some((x) => anlamliKokler(x).length >= 3) ? satirlar.join('\n') : null;
}

const TIRNAK = /["“”«]([^"“”«»\n]{2,40})["“”»]/g;
/** Tırnaklı söz ekran veya düğme adı mı? ("Ölüm" nedenini seçin → değil) */
const AD_SONRASI = /^['’]?\w{0,4}\s*(?:\w+\s+)?(?:menu|ekran|sekme|dugme|buton|secene|sayfa|bolum|panel|tikla|bas|dokun|gir|ac|kism|simge|ikon|uzerinden|yolu)/;
/** Cevapta tırnak içinde yazılan, verilen yazılarda geçmeyen ekran veya düğme adları */
export function uydurmaAd(cevap: string, kaynak: string): string[] {
  const K = sozlesme(kaynak).split(' '), L: string[] = [];
  for (const c of cevap.split(/(?<=[.!?])\s|\n/)) {
    if (/\b(yok|yoktur|bulunm\w+|gecmiyor|goremedim)\b/.test(sade(c))) continue;
    // Ad, çekimi ve sırası değişmiş olabilir ("Hayvan Arşiv" ↔ "hayvan ... Arşiv"): her kelimesi yazılarda aranır
    for (const m of c.matchAll(TIRNAK)) if (AD_SONRASI.test(sade(c.slice(m.index! + m[0].length))) && !sozlesme(m[1]).split(' ').every((w) => !w || K.some((k) => k.startsWith(w.slice(0, Math.max(4, w.length - 2)))))) L.push(m[1]);
  }
  return L;
}
const sozlesme = (s: string) => sade(s).split(/[^a-z0-9]+/).filter(Boolean).join(' ');

export type Dogrulama = { durum: 'tamam'; kaynaklar: Kaynak[] } | { durum: 'zayif' | 'celiski' };
export function kaynakDenetle(ham: string, bulgular: Bulgu[], soru: string): Dogrulama {
  const Y = bulgular.map((b) => {
    const C = cumleler(b.metin), D = C.map((c, i) => { const yakin = [b.belge.baslik, C[i - 1] ?? '', c, C[i + 1] ?? ''].join('\n'); return { c, kok: new Set(anlamliKokler(c)), yakin: new Set(anlamliKokler(yakin)), sayi: sayilar(yakin) }; });
    return { b, kok: new Set(anlamliKokler(b.belge.baslik + '\n' + b.metin)), cumle: D, soz: C.flatMap(sozler), alinti: '', puan: 0 };
  });
  const soruSayi = sayilar(soru), hepsi = bulgular.map((b) => b.belge.baslik + '\n' + b.metin).join('\n');
  if (olcekKarisik(ham, hepsi, soru)) return { durum: 'celiski' };
  if (uydurmaAd(ham, hepsi).length) return { durum: 'zayif' };
  let desteklenen = 0, zayif = false;
  for (const c of cumleler(ham.replace(/^\s*(?:\*\*)?\[[KGYDH]\](?:\*\*)?/i, '').replace(/([.!?])((?:\s*\[\d\])+)/g, '$2$1'))) {
    const atif = [...c.matchAll(/\[(\d)\]/g)].map((m) => Number(m[1])), metin = c.replace(/\s*\[\d\]/g, '');
    const say = sayilar(metin).filter((n) => !sayiVar(n, soruSayi)), K = [...new Set(anlamliKokler(metin))];
    const islem = islemMi(metin), Z = Y.filter((_, i) => !atif.length || atif.includes(i + 1));
    const S = Z.flatMap((y) => y.soz);
    if (sozler(metin).some((p) => celisir(p, S))) return { durum: 'celiski' };
    // Yazının sözü aynen aktarılmışsa ayrıca benzerlik aranmaz
    const duz = sozlesme(metin), ayni = duz.length > 12 && Z.find((z) => ` ${sozlesme(z.b.metin)} `.includes(` ${duz} `));
    if (ayni) { desteklenen++; if (ayni.puan < 0.4) { ayni.puan = 0.4; ayni.alinti = metin; } continue; }
    if (!say.length && !tarifMi(metin) && (K.length < 2 || YONLENDIRME.test(sade(metin))) || /:$/.test(metin) && !say.length) continue;
    // Sayı, yazıda aynı konunun geçtiği yerde ve aynı birimle bulunmalı
    const adaylar = (L: typeof Y) => L.map((y) => {
      let en = 0; const siki = islem && y.b.belge.tur === 'bilgi'; // uygulama işlemi, bakım yazısındaki dağınık kelimelerle doğrulanmaz
      for (const x of y.cumle) if (say.every((n) => sayiVar(n, x.sayi))) en = Math.max(en, oran(K, x.yakin));
      if (siki) return { y, en: en >= 0.75 ? en : 0 };
      if (!islem && !say.length && oran(K, y.kok) >= 0.75) en = Math.max(en, 0.5);
      return { y, en };
    }).filter((x) => x.en >= 0.5).sort((p, q) => q.en - p.en);
    // Numara yanlış yazılmış ama bilgi verilen başka yazıda aynen varsa kaynak olarak o yazı gösterilir
    const ilk = adaylar(Z), aday = ilk.length || Z.length === Y.length || !say.length ? ilk : adaylar(Y);
    if (!aday.length) { zayif = true; continue; }
    desteklenen++;
    const y = aday[0].y;
    for (const x of y.cumle) { const p = oran(K, x.kok) * Math.min(1, x.kok.size / 3); if (p > y.puan) { y.puan = p; y.alinti = x.c; } }
    y.puan ||= 0.01;
  }
  if (zayif || !desteklenen) return { durum: 'zayif' };
  return { durum: 'tamam', kaynaklar: Y.filter((y) => y.puan > 0).map((y) => ({ baslik: y.b.belge.baslik, adres: y.b.belge.adres, ...(y.puan >= 0.4 && { alinti: y.alinti.length > ALINTI ? y.alinti.slice(0, ALINTI).replace(/\s+\S*$/, '') + ' …' : y.alinti }) })) };
}
/** null: cevap kaynaklarla doğrulanamadı (genel bilgi sayılır) */
export const kaynakDogrula = (ham: string, bulgular: Bulgu[], soru: string): Kaynak[] | null => { const d = kaynakDenetle(ham, bulgular, soru); return d.durum === 'tamam' ? d.kaynaklar : null; };
