/**
 * Agrovia AI – çiftliğin kendi kayıtlarından cevap (Sürüm 5.33). Yapay zekâ DEĞİLDİR: soru telefonda kurallarla tanınır, rakamı uygulamanın
 * ekranlarda da kullandığı hesaplar verir. Soru, kayıt ve cevap sunucuya veya yapay zekâ servisine gitmez, soru hakkı düşmez.
 * Tanınmayan, dönemi anlaşılmayan, öğüt isteyen veya hayvan sağlığına değen soruda null döner; o soru eskisi gibi sunucuya sorulur.
 * İlke: yanlış soruya doğru rakam vermektense cevap vermemek.
 */
import { acilMi } from '../../supabase/functions/asistan/acil.ts';
import { sade } from '../../supabase/functions/asistan/arama.ts';
import { ilacSorusuMu, teshisSorusuMu } from '../../supabase/functions/asistan/denetim.ts';
import { hastaMi } from '../../supabase/functions/asistan/hasta.ts';
import { kayitSorusuMu } from '../../supabase/functions/asistan/kayit.ts';
import { addDays, ayAd, cap, diffDays, fmtD, isoD, kgS, nf, sutYaz, tl, today, yasStr } from '../lib/format';
import { azKazananlar } from './azKazanc';
import { aralikta, ggListesi, ggOzet } from './gelirGider';
import { beklemeAktif, beklemeKalanYazi, etBeklemeAktif, kategori, sagilir, uremeBilgi } from './hayvan';
import { inekOrtalama, sutSiralamasi } from './hayvanAnaliz';
import type { KarKaynak } from './karlilik';
import { bakiye } from './koop';
import { kupeKisa } from './kupeOku';
import { buzagiKayip, hazirAralik, sutRaporu, type Aralik } from './rapor';
import { stokTahmini } from './stok';
import type { Hayvan, Kategori, SutGun, Yem } from './types';
import { uremeListeleri } from './ureme';
import { grupTuketimi } from './yemOzet';

export type KayitVeri = KarKaynak & {
  sut: Record<string, SutGun | null>; /** okuma üst sınırına ulaşan kayıt türleri (Sürüm 4.51) */ tavan?: string[];
  isletme: { rol: string; ayar: { yemTakip?: string } };
};
export interface KayitCevap { metin: string; kaynaklar: { baslik: string; adres: string }[] }

const duz = (x: string) => sade(x).replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const EN_COK = 6;
const adi = (a: Hayvan) => (a.isim ? `${a.isim} (${kupeKisa(a.kupe)})` : kupeKisa(a.kupe));
const liste = <T,>(L: T[], f: (x: T) => string): string => L.slice(0, EN_COK).map((x) => '- ' + f(x)).join('\n') + (L.length > EN_COK ? `\nve ${L.length - EN_COK} tane daha.` : '');
const E = {
  sut: { baslik: 'Süt ekranı', adres: '/sut' }, ureme: { baslik: 'Üreme ekranı', adres: '/ureme' }, yem: { baslik: 'Yem ekranı', adres: '/yem' },
  hayvan: { baslik: 'Hayvanlar ekranı', adres: '/hayvanlar' }, saglik: { baslik: 'Aşı ve ilaç ekranı', adres: '/saglik' }, finans: { baslik: 'Finans ekranı', adres: '/finans' },
  gelir: { baslik: 'Gelir-gider raporu', adres: '/rapor?r=gelirgider&soru=1' }, az: { baslik: 'Az kazandıran inekler', adres: '/az-kazandiran' }, onumuz: { baslik: 'Önümüzdeki 3 ay', adres: '/onumuz' },
};
const ver = (metin: string, ...kaynaklar: KayitCevap['kaynaklar']): KayitCevap => ({ metin, kaynaklar });

/* ---------- Dönem ---------- */
const AYLAR = ['ocak', 'subat', 'mart', 'nisan', 'mayis', 'haziran', 'temmuz', 'agustos', 'eylul', 'ekim', 'kasim', 'aralik'];
const DONEM = new RegExp('\\b(?:bugun\\w*|dun(?:ku)?|bu (?:hafta|ay|yil|sene)\\w*|gecen (?:hafta|ay|yil|sene)\\w*|son (?:\\d{1,3}|bir|iki|uc|dort|bes|alti) (?:gun|hafta|ay)\\w*'
  + `|(?:${AYLAR.join('|')}) ayi\\w*|(?:${AYLAR.join('|')})[dt][ae])\\b`, 'g');
/** Tanınmayan zaman sözü: yanlış döneme cevap vermemek için soru sunucuya bırakılır */
const BILINMEYEN = new RegExp(`\\b(?:onceki|evvelsi|evvelki|once|pazartesi|sali|carsamba|persembe|cuma|cumartesi|pazar|sabah\\w*|aksam\\w*|gecen (?:gun|kis|yaz|bahar|sefer)\\w*|bu (?:kis|yaz|bahar)|20\\d\\d|(?:${AYLAR.join('|')})|\\d{1,2} (?:${AYLAR.join('|')})\\w*)\\b`);
/** "15 kasımda", "10 aralık ayı": tek gün sorulur, ayın tamamı söylenmez */
const GUNLU = new RegExp(`\\b\\d{1,2} (?:${AYLAR.join('|')})`);
const SAYI: Record<string, number> = { bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6 };
interface Donem extends Aralik { ad: string }
const gunBasi = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const pazartesi = (T: Date) => addDays(gunBasi(T), -((T.getDay() + 6) % 7));

function donemCoz(x: string, T: Date): Donem | null {
  const t = gunBasi(T), y = T.getFullYear();
  if (x.startsWith('bugun')) return { bas: t, bit: T, ad: 'Bugün' };
  if (x.startsWith('dun')) return { bas: addDays(t, -1), bit: addDays(t, -1), ad: 'Dün' };
  if (x.startsWith('bu hafta')) return { bas: pazartesi(T), bit: T, ad: 'Bu hafta' };
  if (x.startsWith('gecen hafta')) return { bas: addDays(pazartesi(T), -7), bit: addDays(pazartesi(T), -1), ad: 'Geçen hafta' };
  if (x.startsWith('bu ay')) return { ...hazirAralik('bu_ay', T), ad: 'Bu ay' };
  if (x.startsWith('gecen ay')) return { ...hazirAralik('gecen_ay', T), ad: 'Geçen ay' };
  if (/^bu (yil|sene)/.test(x)) return { ...hazirAralik('bu_yil', T), ad: 'Bu yıl' };
  if (/^gecen (yil|sene)/.test(x)) return { bas: new Date(y - 1, 0, 1), bit: new Date(y - 1, 11, 31), ad: 'Geçen yıl' };
  const s = /^son (\w+) (gun|hafta|ay)/.exec(x);
  if (s) {
    const n = SAYI[s[1]] ?? Number(s[1]);
    if (!(n > 0)) return null;
    if (s[2] === 'ay') { if (n > 24) return null; const b = new Date(y, T.getMonth() - n, 1), sonGun = new Date(b.getFullYear(), b.getMonth() + 1, 0).getDate(); return { bas: addDays(new Date(b.getFullYear(), b.getMonth(), Math.min(T.getDate(), sonGun)), 1), bit: T, ad: `Son ${n} ayda` }; }
    const gun = s[2] === 'gun' ? n : n * 7;
    return { bas: addDays(t, 1 - gun), bit: T, ad: `Son ${n} ${s[2] === 'gun' ? 'günde' : 'haftada'}` };
  }
  const ay = AYLAR.findIndex((a) => x.startsWith(a));
  if (ay < 0) return null;
  const yil = ay > T.getMonth() ? y - 1 : y, bas = new Date(yil, ay, 1), bit = new Date(yil, ay + 1, 0);
  return { bas, bit: bit > T ? T : bit, ad: ayAd(bas) + ' ayında' };
}
/** Sorudaki dönem. `yok`: dönem yazılmamış. null: birden çok ya da tanınmayan dönem. */
function donemBul(s: string, T: Date): Donem | 'yok' | null {
  const L = s.match(DONEM) ?? [];
  if (GUNLU.test(s) || BILINMEYEN.test(s.replace(DONEM, ' '))) return null;
  if (!L.length) return 'yok';
  return L.length === 1 ? donemCoz(L[0], T) : null;
}

/* ---------- Soru tanıma ---------- */
/** Nasıl yapılır, neden, ne yapmalı: kayıt değil bilgi veya öğüt ister */
const OGUT = /\b(nasil|nere\w*|neden|niye|nicin|nedir|ne demek|ne yap\w*|olmali\w*|gerek\w*|lazim|normal|iyi olur|olur mu|dogru mu|yeterli mi|\w+(?:mali|meli)(?:yim|yiz)?|\w+(?:[ae]yim|[ae]lim)(?: mi)?|sat(?:sam|sak)\w*|\w+(?:abilir|ebilir)\w*)\b/;
/** "Ne durumda, nasıl gidiyor": öğüt değil, durum sorusu */
const DURUM = /\bne durumda\w*\b/;
const BENIM = /\b(?:benim|bizim|bizde|elim(?:de|iz\w*)|(?:ine[kg]|buzag|duve|dana|tosun|boga|hayvan|sagmal|yem|saman|silaj|yonca|sut|suru|mal|tank|gebe)\w*(?:im|um|imiz|umuz|larim|lerim)\w{0,4})\b/;
/** Geniş zaman, iyelik yok: "inek kaç litre süt verir" genel bilgidir */
const GENEL = /\b(?!yeter\b|gider\b|dayanir\b|gelir\b|biter\b|goster\b)\w{2,}(?:[iuae]r|m[ae]z)$/;

interface Baglam { s: string; v: KayitVeri; T: Date; d: Donem; /** soruda dönem yazıyor */ donemli: boolean; aktif: Hayvan[]; para: boolean }
interface Niyet { uyar: (s: string) => boolean; /** bu soruda geçebilecek sözler; başka bir söz ("siyah", "komşum", "gübreden") cevabı değiştirebileceği için soru cevaplanmaz */ soz: string; /** iyelik veya dönem olmasa da bu çiftliğin kaydı sorulduğu belli */ kesin?: RegExp; /** para bilgisi: personel göremez */ para?: boolean; /** "az kazandırıyor" gibi, hasta hayvan kuralına yanlışlıkla takılan soru */ hastaDegil?: boolean; /** gelecek dönemi kendi okur */ gelecek?: boolean; cevap: (b: Baglam) => KayitCevap | null }

/** Sütü yazılmamış gün sayısı: ilk kayıttan önceki günler ve henüz yazılmamış bugün sayılmaz */
function eksikGun(v: KayitVeri, A: Aralik, T: Date): number {
  const ilk = Object.keys(v.sut).filter((k) => v.sut[k]).sort()[0];
  if (!ilk) return 0;
  let n = 0;
  for (let d = gunBasi(A.bas); d <= A.bit; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) { const k = isoD(d); if (k >= ilk && !v.sut[k] && k !== isoD(T)) n++; }
  return n;
}
const eskiNotu = (b: Baglam) => (b.v.tavan?.length && diffDays(b.d.bas, b.T) > 330 ? '\nEski kayıtların bir kısmı telefona yüklenmediği için gerçek rakam daha yüksek olabilir.' : '');

function sutMiktari(b: Baglam): KayitCevap {
  if (!b.para && /\b(lira|tl|para|tutar|kazan|gelir)\w*/.test(b.s)) return ver(GIZLI);
  const r = sutRaporu(b.v.sut, b.v.teslimatlar, b.d).toplam, tek = isoD(b.d.bas) === isoD(b.d.bit);
  const teslimVar = r.kabulKg > 0 || r.teslimKg > 0;
  if (!r.gun && !teslimVar) return ver(`${b.d.ad} için yazılmış süt kaydı yok.`, E.sut);
  const eksik = eksikGun(b.v, b.d, b.T);
  const uretim = r.gun ? `${b.d.ad} toplam ${sutYaz(r.toplam)} süt yazılmış${tek ? '.' : ` (${r.gun} gün, günde ortalama ${sutYaz(Math.round(r.toplam / r.gun))}).`}` : `${b.d.ad} günlük süt yazılmamış.`;
  const teslim = teslimVar ? `Teslim edilip kabul edilen süt ${sutYaz(r.kabulKg)}${b.para && r.tutar > 0 ? `, tutarı ${tl(r.tutar, 0)}` : ''}.` : `${b.d.ad} teslimat yazılmamış.`;
  const satis = /\b(sat\w*|lira|tl|kazan\w*|gelir\w*|teslim\w*|ver(?:dim|dik|misim|misiz)|para\w*|tut(?:tu|ar)\w*)\b/.test(b.s);
  const L = satis ? [teslimVar && !tek ? `${b.d.ad} teslim edilip kabul edilen süt ${sutYaz(r.kabulKg)}${b.para && r.tutar > 0 ? `, tutarı ${tl(r.tutar, 0)}` : ''}.` : teslim, uretim] : [uretim, teslim];
  if (eksik) L.push(eksik === 1 ? '1 günün sütü yazılmamış, toplama katılmadı.' : `${eksik} günün sütü yazılmamış, toplama katılmadı.`);
  return ver(L.join('\n') + eskiNotu(b), E.sut);
}
function sutDegisimi(b: Baglam): KayitCevap | null {
  // Karşılaştırma yalnız hafta veya ay içindir; "geçen seneye göre" sorusuna haftalık rakam verilmez
  if (b.donemli && !/^(bu|gecen) (hafta|ay)/.test((b.s.match(DONEM) ?? [''])[0])) return null;
  const ayMi = /\bay\w*/.test((b.s.match(DONEM) ?? []).join(' ')), T = gunBasi(b.T);
  const ort = (A: Aralik) => { const r = sutRaporu(b.v.sut, [], A).toplam; return { n: r.gun, o: r.gun ? r.toplam / r.gun : 0 }; };
  // Bugünün sütü yarım yazılmış olabilir: karşılaştırma dünle biter
  const yeni = ayMi ? ort({ bas: new Date(T.getFullYear(), T.getMonth(), 1), bit: addDays(T, -1) }) : ort({ bas: addDays(T, -7), bit: addDays(T, -1) });
  const eski = ayMi ? ort(hazirAralik('gecen_ay', T)) : ort({ bas: addDays(T, -14), bit: addDays(T, -8) });
  const [Y, G] = ayMi ? ['Bu ay', 'geçen ay'] : ['Son 7 gün', 'önceki 7 gün'];
  if (yeni.n < 3 || eski.n < 3) return ver('Karşılaştırmak için yeterli süt kaydı yok. İki dönemde de en az 3 günün sütü yazılmış olmalı.', E.sut);
  const f = Math.round(yeni.o - eski.o), yuzde = Math.round(Math.abs(yeni.o - eski.o) / eski.o * 100);
  return ver(`${f === 0 ? 'Sütünüz hemen hemen aynı.' : `Sütünüz ${f > 0 ? 'artmış' : 'azalmış'}: günde ${sutYaz(Math.abs(f))}${yuzde ? ` (%${yuzde})` : ''} ${f > 0 ? 'fazla' : 'az'}.`}\n${Y} için günlük ortalama ${sutYaz(Math.round(yeni.o))}, ${G} için ${sutYaz(Math.round(eski.o))}.`, E.sut);
}

/** Doğum sorusunun baktığı günler; dönem yoksa hepsi */
function dogumAraligi(s: string, T: Date): { bas: Date; bit: Date; ad: string } | null {
  const t = gunBasi(T), y = T.getFullYear(), m = T.getMonth(), p = pazartesi(T);
  if (/\bbugun/.test(s)) return { bas: t, bit: t, ad: 'Bugün' };
  if (/\byarin/.test(s)) return { bas: addDays(t, 1), bit: addDays(t, 1), ad: 'Yarın' };
  if (/\bbu hafta/.test(s)) return { bas: t, bit: addDays(p, 6), ad: 'Bu hafta' };
  if (/\b(gelecek|onumuzdeki|haftaya) ?(hafta\w*)?/.test(s) && /\bhafta/.test(s)) return { bas: addDays(p, 7), bit: addDays(p, 13), ad: 'Gelecek hafta' };
  if (/\bbu ay/.test(s)) return { bas: t, bit: new Date(y, m + 1, 0), ad: 'Bu ay' };
  if (/\b(gelecek|onumuzdeki) ay\b/.test(s)) return { bas: new Date(y, m + 1, 1), bit: new Date(y, m + 2, 0), ad: 'Gelecek ay' };
  return null;
}
type Is = { a: Hayvan; tarih: Date };
function gelecekIs(b: Baglam, L: Is[], isim: string, yokGenel: string, ek = ''): KayitCevap {
  L.sort((x, y) => +x.tarih - +y.tarih);
  const A = dogumAraligi(b.s, b.T), t = gunBasi(b.T);
  // Günü geçmiş işler hâlâ bekliyor demektir: bugünü içeren her dönemde görünür
  const S = A ? L.filter((x) => (x.tarih < t ? t : gunBasi(x.tarih)) >= A.bas && gunBasi(x.tarih) <= A.bit) : L;
  const satir = (x: Is) => { const g = diffDays(t, gunBasi(x.tarih)); return `${adi(x.a)}: ${fmtD(x.tarih)}${g < 0 ? `, günü ${-g} gün geçti` : g === 0 ? ', bugün' : `, ${g} gün kaldı`}`; };
  if (!S.length) return ver((A ? `${A.ad} beklenen ${isim} yok.` : yokGenel) + (A && L.length ? `\nSıradaki: ${satir(L[0])}.` : '') + ek, E.onumuz, E.ureme);
  return ver(`${A ? `${A.ad} beklenen ${isim}: ${S.length}.` : `Beklenen ${isim}: ${S.length}. En yakından başlayarak:`}\n${liste(S, satir)}${ek}`, E.onumuz, E.ureme);
}
const gebeler = (b: Baglam) => uremeListeleri(b.v.hayvanlar, b.T).gebe;
const belirsizNotu = (b: Baglam) => { const n = uremeListeleri(b.v.hayvanlar, b.T).tohum.length; return n ? `\n${n} hayvan da tohumlanmış, gebeliği henüz yazılmamış.` : ''; };

function hayvanSayisi(b: Baglam): KayitCevap {
  const say = (k: Kategori) => b.aktif.filter((a) => kategori(a, b.T) === k).length;
  if (!b.aktif.length) return ver('Kayıtlı hayvan yok.', E.hayvan);
  const inek = say('İnek'), sag = b.aktif.filter((a) => sagilir(a, b.T)).length;
  const inekSozu = `${inek} inek var; ${sag} tanesi sağılıyor, ${inek - sag} tanesi kuruda.`;
  if (/\b(sagmal|sagil|sagiyor)\w*/.test(b.s)) return ver(`${sag} inek sağılıyor. ${inek - sag} inek kuruda.`, E.hayvan);
  if (/\bkuru(?:da|daki|ya)\b/.test(b.s)) return ver(`${inek - sag} inek kuruda. ${sag} inek sağılıyor.`, E.hayvan);
  const TEK: [RegExp, Kategori][] = [[/\bine[kg]\w*/, 'İnek'], [/\bbuzag\w*/, 'Buzağı'], [/\bduve\w*/, 'Düve'], [/\btosun\w*/, 'Tosun'], [/\bdana\w*/, 'Dana']];
  const sorulan = TEK.filter(([r]) => r.test(b.s));
  if (sorulan.length === 1) { const k = sorulan[0][1]; return ver(k === 'İnek' ? inekSozu : `${say(k)} ${k.toLocaleLowerCase('tr-TR')} var. Sürünün tamamı ${b.aktif.length} hayvan.`, E.hayvan); }
  return ver(`Sürünüzde ${b.aktif.length} hayvan var:\n${TEK.map(([, k]) => [k, say(k)] as const).filter(([, n]) => n).map(([k, n]) => `- ${k}: ${n}`).join('\n')}`, E.hayvan);
}

function sutSirasi(b: Baglam): KayitCevap {
  const L = sutSiralamasi(b.v.hayvanlar, b.v.inekSut, b.T);
  if (!L.length) return ver('Son 7 günde inek inek süt ölçümü yazılmadığı için hangisinin çok, hangisinin az verdiğini söyleyemem. Haftada bir gün ölçüm yeter.', E.sut);
  const az = /\ben (az|dusuk|kotu)\b/.test(b.s), S = az ? [...L].reverse() : L;
  return ver(`Son 7 günün ölçümlerine göre en ${az ? 'az' : 'çok'} süt veren inekler (günlük ortalama):\n${liste(S.slice(0, 5), (x) => `${adi(x.a)}: ${sutYaz(Math.round(x.litre * 10) / 10)}`)}${L.length < 5 ? '' : `\n${L.length} ineğin ölçümü var.`}`, E.sut);
}

function azKazandiran(b: Baglam): KayitCevap {
  const s = azKazananlar(b.v, b.T);
  if (!s.inek) return ver('Kayıtlı inek yok.', E.hayvan);
  const not = (!s.karVar ? '\nSüt geliri ile masrafı karşılaştırmak için rasyon, yem fiyatı ve teslimat kaydı eksik.' : '') + (!s.olcumVar ? '\nSüt inek inek ölçülmediği için az süt verenler bu listede görünmeyebilir.' : '');
  if (!s.liste.length) return ver(`Son ${s.gun ? Math.min(90, s.gun) : 90} günün kayıtlarında dikkat isteyen inek görünmüyor.${not}`, E.az);
  const neden = (n: (typeof s.liste)[number]['nedenler'][number]) => (n.tur === 'zarar' ? `masrafı gelirini ${tl(n.tutar, 0)} geçmiş` : n.tur === 'sut' ? `günde ${sutYaz(Math.round(n.litre * 10) / 10)} süt, sürü ortalaması ${sutYaz(Math.round(n.suru * 10) / 10)}` : n.tur === 'bos' ? `${n.gun} gündür boş` : `${n.n} kez tohumlanmış, gebe kalmamış`);
  return ver(`Kayıtlara göre en çok dikkat isteyen inekler:\n${liste(s.liste.slice(0, 5), (x) => `${adi(x.a)}: ${x.nedenler.map(neden).join(', ')}`)}${not}\nBu yalnız kayıtlardaki rakamdır; satma kararında yaşını, soyunu ve sağlığını da düşünün.`, E.az);
}

/** Soruda adı geçen yemler; adı geçen ama kayıtlarda olmayan yem `bulunamadi`da döner */
const YEM_SOZ: [RegExp, RegExp, string][] = [
  [/\bsaman/, /saman/, 'saman'], [/\bsilaj/, /silaj/, 'silaj'], [/\byonca/, /yonca/, 'yonca'], [/\barpa/, /arpa/, 'arpa'], [/\bmisir/, /misir/, 'mısır'], [/\bkepe[kg]/, /kepek/, 'kepek'], [/\bkuspe/, /kuspe/, 'küspe'],
  [/\bsut yem/, /sut yem/, 'süt yemi'], [/\bbesi yem/, /besi yem/, 'besi yemi'], [/\bbuzagi yem/, /buzagi yem/, 'buzağı yemi'],
];
function yemStogu(b: Baglam): KayitCevap | null {
  if (!b.v.yemler.length) return ver('Kayıtlı yem yok.', E.yem);
  const soz = YEM_SOZ.filter(([r]) => r.test(b.s)), ad = (y: Yem) => duz(`${y.ad} ${y.grup}`);
  let L = b.v.yemler.filter((y) => soz.some(([, r]) => r.test(ad(y))));
  if (soz.length && !L.length) return ver(`Yem kayıtlarınızda ${soz.map((x) => x[2]).join(' ve ')} bulamadım.`, E.yem);
  const gunluk = grupTuketimi(b.v.hayvanlar, b.v.rasyon, b.v.isletme.ayar.yemTakip === 'hayvan' ? b.v.hayvanRasyon : undefined).gunluk;
  if (!L.length) L = b.v.yemler.filter((y) => y.kg > 0 || gunluk[y.id] > 0);
  if (!L.length) return ver('Depoda yazılı yem yok.', E.yem);
  const X = L.map((y) => ({ y, t: stokTahmini(y.kg, gunluk[y.id] ?? 0, undefined, b.T) })).sort((p, q) => (p.t.yok ? 9e9 : p.t.kalanGun) - (q.t.yok ? 9e9 : q.t.kalanGun));
  const satir = ({ y, t }: (typeof X)[number]) => {
    const gun = t.yok ? 0 : Math.floor(t.kalanGun + 0.01);
    return `${y.ad}: ${kgS(Math.max(0, y.kg))} kg${y.kg > 0 && (y.torbaKg || y.balyaKg) ? ` (yaklaşık ${nf(y.kg / (y.torbaKg || y.balyaKg)!)} ${y.torbaKg ? 'torba' : 'balya'})` : ''}, ${y.kg <= 0 ? 'stokta görünmüyor' : t.yok ? 'rasyonda olmadığı için kaç gün yeteceği hesaplanamaz' : gun < 1 ? 'bugün bitiyor' : `yaklaşık ${nf(gun)} gün yeter (${fmtD(t.bitis)})`}`;
  };
  return ver((X.length === 1 ? satir(X[0]) + '.' : `Depodaki yem, önce bitecek olan başta:\n${liste(X, satir)}`) + '\nHesap bugünkü rasyona ve hayvan sayısına göredir.', E.yem);
}

const GIDER_SOZ: [RegExp, string][] = [[/\byem(?!ek)\w*/, 'Yem'], [/\b(veteriner|ilac|tedavi)\w*/, 'Veteriner/ilaç'], [/\btohumla\w*/, 'Tohumlama'], [/\b(isci|iscilik)\w*/, 'İşçilik'], [/\belektri[kg]\w*/, 'Elektrik/su'], [/\b(yakit|mazot)\w*/, 'Yakıt'], [/\bnakliye\w*/, 'Nakliye']];
function para(b: Baglam): KayitCevap | null {
  const o = ggOzet(aralikta(ggListesi(b.v), b.d.bas, b.d.bit));
  const gider = /\b(harca|masraf|gider)\w*/.test(b.s), gelir = /\bgelir\w*/.test(b.s) && !gider, kat = GIDER_SOZ.filter(([r]) => r.test(b.s));
  // "Yemden ne kazandım", "yeme ve mazota ne harcadım": tek kalemlik karşılığı yok
  if (kat.length > 1 || kat.length && !gider) return null;
  if (kat.length === 1) {
    const k = kat[0][1], t = o.giderK.find(([x]) => x === k)?.[1] ?? 0;
    return ver((t ? `${b.d.ad} ${k} gideri ${tl(t, 0)}.\nBütün giderler ${tl(o.gider, 0)}.` : `${b.d.ad} için yazılmış ${k} gideri yok.`) + eskiNotu(b), E.gelir);
  }
  if (!o.gelir && !o.gider) return ver(`${b.d.ad} için yazılmış gelir veya gider yok.`, E.gelir);
  const ilk = (L: [string, number][]) => liste(L.slice(0, 4), ([k, t]) => `${k}: ${tl(t, 0)}`);
  const not = '\nYalnız yazılmış gelir ve giderler sayılır.' + eskiNotu(b);
  if (gider) return ver(o.gider ? `${b.d.ad} toplam gider ${tl(o.gider, 0)}. En büyükleri:\n${ilk(o.giderK)}${not}` : `${b.d.ad} için yazılmış gider yok.`, E.gelir);
  if (gelir) return ver(o.gelir ? `${b.d.ad} toplam gelir ${tl(o.gelir, 0)}. En büyükleri:\n${ilk(o.gelirK)}${not}` : `${b.d.ad} için yazılmış gelir yok.`, E.gelir);
  return ver(`${b.d.ad} ${o.net >= 0 ? `kalan ${tl(o.net, 0)}` : `gider gelirden ${tl(-o.net, 0)} fazla`}.\n- Gelir: ${tl(o.gelir, 0)}\n- Gider: ${tl(o.gider, 0)}${not}`, E.gelir);
}
function koopHesabi(b: Baglam): KayitCevap {
  if (!b.v.koop.length) return ver('Kooperatifle yazılmış bir hesap hareketi yok.', E.finans);
  const x = bakiye(b.v.koop);
  return ver(`${Math.abs(x) < 0.01 ? 'Kooperatifle hesabınız kapalı, borç veya alacak görünmüyor.' : x > 0 ? `Kooperatiften ${tl(x)} alacağınız var.` : `Kooperatife ${tl(-x)} borcunuz var.`}\nBugüne kadar yazılmış süt, yem, ödeme ve kesintilere göredir.`, E.finans);
}

/** Her soruda geçebilen, anlamı değiştirmeyen sözler */
const DOLGU = 'agrovia|ai|merhaba|selam|benim|bizim|bizde|bende|elim(?:de|iz)\\w*|ciftli\\w*|ahir\\w*|suru\\w*|kayit\\w*|hangi\\w*|kac|kaci|kaci?niz|kac tane|tane\\w*|adet|ne|kadar\\w*|kim\\w*|zaman|mi|mu|var|toplam\\w*|bana|soyle\\w*|goster\\w*|listele\\w*|yaz|acaba|peki|simdi|su|an|suan|olan\\w*|ve|bir|de|da|ile|icin|lutfen|oldu|olmus|bu|o|artik|daha|tam|yani|ya';
const INEK = 'ine[kg]\\w*|hayvan\\w*|duve\\w*|sagmal\\w*|mal(?:im|lar)\\w*';
const PARA_SOZ = 'para\\w*|lira\\w*|tl|tutar\\w*';
/** Soruda, niyetin tanımadığı bir söz kaldı mı? */
const fazlaSoz = (s: string, soz: string): boolean => { const R = new RegExp(`^(?:${DOLGU}|${soz})$`); return s.replace(DONEM, ' ').split(' ').some((k) => k && !R.test(k)); };
const ILK_SORU = /\b(hangi\w*|kac\w*|kim\w*|ne zaman|listele|goster|var mi|ne kadar|siradaki|soyle)\b/;
/** Sıra önemlidir: ilk uyan cevaplar */
const NIYETLER: Niyet[] = [
  { soz: 'bekleme\\w*|sure\\w*|sut\\w*|tank\\w*|kat\\w*|dok\\w*|' + INEK, uyar: (s) => /\b(bekleme sure\w*|beklemede\w*|sutu (?:tanka )?(?:katil|dokul)\w*)\b/.test(s) && ILK_SORU.test(s), kesin: /\b(suresinde|beklemede)\w*/, cevap: (b) => {
    const S = b.aktif.filter((a) => beklemeAktif(a, b.T)), Et = b.aktif.filter((a) => etBeklemeAktif(a, b.T) && !beklemeAktif(a, b.T));
    if (!S.length && !Et.length) return ver('Kayıtlara göre bekleme süresi süren hayvan yok.\nYazılmamış bir ilaç varsa burada görünmez.', E.saglik);
    return ver([S.length ? `Sütü tanka katılmayacak ${S.length} inek var:\n${liste(S, (a) => `${adi(a)}: ${fmtD(a.bekleme!.sut)} dahil, ${beklemeKalanYazi(a.bekleme!.sut, b.T)}`)}` : 'Süt bekleme süresinde inek yok.', Et.length ? `Et bekleme süresi süren ${Et.length} hayvan:\n${liste(Et, (a) => `${adi(a)}: ${fmtD(a.bekleme!.et!)} dahil`)}` : ''].filter(Boolean).join('\n'), E.saglik);
  } },
  { soz: 'buzag\\w*|dog\\w*|yap\\w*|' + INEK, uyar: (s) => /\bkac\b/.test(s) && /\b(dogdu|dogmus|dogum (?:oldu|yapti|olmus)|dogurdu|buzagiladi)\b/.test(s), kesin: /\bdogdu\b/, cevap: (b) => {
    const k = buzagiKayip(b.v.hayvanlar, b.d);
    return ver(k.dogan ? `${b.d.ad} ${k.dogan} buzağı doğmuş${k.olen ? `; ${k.olen} tanesi ölmüş` : ''}.${eskiNotu(b)}` : `${b.d.ad} için yazılmış doğum yok.`, { baslik: 'Buzağı raporu', adres: '/rapor?r=buzagi&soru=1' });
  } },
  { gelecek: true, soz: 'kuruya|cik\\w*|al\\w*|ayr\\w*|siradaki|sirada|yakin\\w*|gelecek|onumuzdeki|ay|hafta\\w*|yarin|en|ilk|' + INEK, uyar: (s) => /\bkuruya (?:cik|al|ayr)\w*/.test(s) && ILK_SORU.test(s), kesin: /\b(?:cikacak|alinacak|ayrilacak)\w*/, cevap: (b) => gelecekIs(b, gebeler(b).filter((x) => x.a.lakt === 'Sağmal').map((x) => ({ a: x.a, tarih: x.u.kuru })), 'kuruya çıkarma', 'Kuruya çıkarılması beklenen inek yok.') },
  { gelecek: true, soz: 'dogum\\w*|dogur\\w*|buzagila\\w*|siradaki|sirada|yakin\\w*|yaklas\\w*|beklenen|bekleniyor|gelecek|onumuzdeki|ay|hafta\\w*|yarin|en|ilk|yap\\w*|olacak|gebe\\w*|' + INEK, uyar: (s) => /\b(dogum\w*|dogur\w*|buzagila\w*)\b/.test(s) && !/\b(dogurdu|dogurmus|yapti|oldu|sonra)\b/.test(s) && ILK_SORU.test(s), kesin: /\b(siradaki|en yakin|doguracak\w*|buzagilayacak\w*|yaklasan)\b/, cevap: (b) => gelecekIs(b, gebeler(b).map((x) => ({ a: x.a, tarih: x.u.dogum })), 'doğum', 'Gebeliği yazılmış hayvan olmadığı için beklenen doğum yok.', belirsizNotu(b)) },
  { soz: 'gebelik|kontrol\\w*|gel\\w*|yap\\w*|gerek\\w*|' + INEK, uyar: (s) => /\bgebelik kontrol\w*|\bkontrol\w* (?:gel|zaman)\w*/.test(s) && /\b(hangi\w*|kac\w*|kim\w*|var mi)\b/.test(s), kesin: /\b(geldi|gelen|yapilacak|var mi)\b/, cevap: (b) => {
    const L = uremeListeleri(b.v.hayvanlar, b.T).kontrol;
    return ver(L.length ? `Gebelik kontrolü zamanı gelen ${L.length} hayvan:\n${liste(L, (x) => `${adi(x.a)}: tohumlanalı ${x.u.gun} gün oldu`)}` : 'Şu an gebelik kontrolü zamanı gelen hayvan yok.', E.ureme);
  } },
  { soz: 'gebe\\w*|hamile\\w*|yuklu\\w*|' + INEK, uyar: (s) => /\b(gebe|gebem|gebeler\w*|hamile\w*|yuklu\w*)\b/.test(s) && ILK_SORU.test(s) && !/\b(gun|ay|hafta)\w* gebe\b|\bgebe (?:kal|ka)\w*/.test(s), kesin: /\bkac\b.*\bgebe$|\bgebe\w*( \w+){0,2} kac tane$|\bgebe\w*( \w+){0,2} (?:var|kac|hangi\w*)$|\bhangi\w* ?(?:ine\w+|duve\w*|hayvan\w*)? gebe$/, cevap: (b) => {
    const L = gebeler(b);
    if (!L.length) return ver('Gebeliği yazılmış hayvan yok.' + belirsizNotu(b), E.ureme);
    return ver(`${L.length} gebe hayvan var, doğumu en yakın olan başta:\n${liste(L, (x) => `${adi(x.a)}: ${x.u.gun} günlük gebe, tahmini doğum ${fmtD(x.u.dogum)}`)}${belirsizNotu(b)}`, E.ureme);
  } },
  { soz: 'bos\\w*|' + INEK, uyar: (s) => /\bbos\b/.test(s) && /\b(ine\w+|duve\w*|hayvan\w*|kac)\b/.test(s) && /\b(hangi\w*|kac\w*|kim\w*|listele|goster)\b/.test(s), kesin: /\bhangi\w* (?:ine\w+|duve\w*|hayvan\w*) bos$/, cevap: (b) => {
    const L = uremeListeleri(b.v.hayvanlar, b.T).bos;
    return ver(L.length ? `Boş görünen ${L.length} hayvan var:\n${liste([...L].sort((x, y) => y.u.bos - x.u.bos), (x) => `${adi(x.a)}${x.u.bosBilinmiyor || !x.a.sonDogum ? '' : `: doğumundan bu yana ${x.u.bos} gün`}`)}` : 'Boş görünen hayvan yok.', E.ureme);
  } },
  { para: true, hastaDegil: true, soz: 'az|en|cok|kazan\\w*|zarar\\w*|kar|e[td]\\w*|' + INEK, uyar: (s) => /\b(ine\w+|hayvan\w*)\b/.test(s) && /\b(az kazan\w*|zarar\w*|kazandirmiyor|kar etmiyor)\b/.test(s) && !/\bne kadar\b/.test(s), kesin: /\bhangi\w*/, cevap: azKazandiran },
  { soz: 'en|cok|az|iyi|yuksek|dusuk|kotu|sut\\w*|litre\\w*|ver\\w*|' + INEK, uyar: (s) => /\ben (cok|az|iyi|yuksek|dusuk|kotu)\b/.test(s) && /\b(sut|litre)\w*/.test(s) && /\b(ine\w+|hayvan\w*|hangi\w*|kim)\b/.test(s), kesin: /\b(hangi\w*|kim)\b/, cevap: sutSirasi },
  { para: true, soz: 'kooperati\\w*|borc\\w*|alaca\\w*|bakiye\\w*|hesa\\w*|' + PARA_SOZ, uyar: (s) => /\bkooperati\w*/.test(s) && /\b(borc|alaca[kg]|bakiye|hesab|hesap)\w*/.test(s), kesin: /\b(ne kadar|kac|var mi)\b/, cevap: koopHesabi },
  { soz: 'sut\\w*|artt?\\w*|azal\\w*|dus\\w*|degis\\w*|gore|verim\\w*|litre', uyar: (s) => /\bsut\w*/.test(s) && /\b(artti|artmis|azaldi|azalmis|dustu|dusmus|degisti)\b/.test(s) && /\bm[iu]\b|\bne kadar\b/.test(s), cevap: sutDegisimi },
  { para: true, soz: 'kazan\\w*|kar|karim|zarar\\w*|e[td]\\w*|harca\\w*|masraf\\w*|gider\\w*|gelir\\w*|net|yem(?!ek)\\w*|veteriner\\w*|ilac\\w*|tedavi\\w*|tohumla\\w*|isci\\w*|elektri\\w*|yakit\\w*|mazot\\w*|nakliye\\w*|' + PARA_SOZ, uyar: (s) => /\b(kazandi[mk]|kazanmis\w*|(?:kar|zarar) (?:mi )?et\w*|harcadi[mk]|harcama\w*|masraf\w*|gider(?:im|ler|i)\w*|gelir(?:im|ler|i)\w*|karim|kazancim)\b/.test(s) && !/\bsut\w*/.test(s) && /\b(ne|kac|ne kadar|m[iu]|toplam|soyle|goster)\b/.test(s), cevap: para },
  { soz: 'yem\\w*|saman\\w*|silaj\\w*|yonca\\w*|arpa\\w*|misir\\w*|kepe\\w*|kuspe\\w*|sut|besi|buzagi|gun\\w*|kilo\\w*|kg|ton|balya|torba|cuval|bit\\w*|yet\\w*|kal\\w*|stok\\w*|dayan\\w*|gider|depo\\w*|ambar\\w*', uyar: (s) => /\b(yem(?!ek)|saman|silaj|yonca|arpa|misir|kepe[kg]|kuspe)\w*/.test(s) && /\b(kac gun\w*|ne kadar|kac kilo|kac kg|kac ton|kac balya|kac torba|kac cuval|bitecek|biter|bitiyor|yeter|kaldi|stok\w*|ne zaman)\b/.test(s) && /\b(kaldi|var|yeter|gider|dayanir|bitecek|biter|bitiyor|stok\w*)\b/.test(s) && !/\b(harca|ye(?:di|r|mis)\b|ver(?:di|il|ir)|al(?:di|mis))\w*/.test(s), kesin: /\b(kaldi|var|stok\w*|bitecek|biter|bitiyor)\b/, cevap: yemStogu },
  { soz: 'buzag\\w*|tosun\\w*|dana\\w*|bas|sagil\\w*|sagiyo\\w*|kuru\\w*|' + INEK, uyar: (s) => /\bkac\b/.test(s) && /\b(ine\w+|buzag\w*|duve\w*|tosun\w*|dana\w*|hayvan\w*|sagmal\w*|bas)\b/.test(s) && /\b(var|sagiliyor|sagiyorum|sagiyoruz|kuruda|sagmal\w*|\w+(?:im|um|imiz|umuz))$/.test(s) && !/\b(litre|kilo|kg|gun|yas|ay|lira|tl)\w*\b/.test(s), kesin: /\b(var|sagiliyor|kuruda)$/, cevap: hayvanSayisi },
  { soz: 'sut\\w*|litre\\w*|sat\\w*|teslim\\w*|ver\\w*|al\\w*|et\\w*|sag\\w*|topla\\w*|cik\\w*|uret\\w*|tut\\w*|kazan\\w*|gelir\\w*|kooperatife|yazdi\\w*|' + PARA_SOZ, uyar: (s) => /\b(sut\w*|litre)\b/.test(s) && /\b(kac|ne kadar\w*|toplam)\b/.test(s) && !/\b(yem|buzag|fiyat|yag|protein|dok|tank)\w*|\bsut (?:kac|ne kadar) (?:lira|tl|para)\b/.test(s) && /\b(sat\w*|teslim\w*|ver\w*|al\w*|sag\w*|topla\w*|ol\w*|cik\w*|yaz\w*|uret\w*|para\w*|tut\w*|kazan\w*|gelir\w*|kadardi)\b/.test(s), cevap: sutMiktari },
];

/* ---------- Tek hayvan ---------- */
/** Hayvan adı olarak da kullanılsa bile soruda başka anlama gelen sözler */
const AD_DEGIL = new Set(['sut', 'inek', 'buzagi', 'duve', 'dana', 'boga', 'tosun', 'kara', 'sari', 'bugun', 'yarin', 'gebe', 'bos', 'yem', 'kuru', 'eylul', 'nisan', 'mayis', 'kasim', 'ekim', 'mart', 'ocak', 'bahar', 'pazar', 'cuma', 'saman', 'hayvan']);
const EK = '(?:n?[iu]n|y?[iuae]|[dt][ae]n?|s[iu]n[iu]?|n[iuae]|ya|ye|yla|yle|la|le)?';
const adSozu = (ad: string) => new RegExp(`\\b${ad}${ad.length > 3 ? EK : ''}\\b`, 'g');
const HAYVAN_SOZ = 'gebe\\w*|dog(?!urunca|unca|ursa|arsa)\\w*|buzagila\\w*|litre\\w*|sut\\w*|yas\\w*|kuru\\w*|tohum\\w*|bekleme\\w*|sure\\w*|bos|bilgi\\w*|durum\\w*|ver\\w*|cik\\w*|gun\\w*|nasil|kupe\\w*|numara\\w*|\\d+|' + INEK;
const HAYVAN_SORU = /\b(gebe\w*|dogur\w*|dogum\w*|dogdu|buzagila\w*|litre\w*|sut\w*|yas\w*|kuru\w*|tohum\w*|bekleme\w*|bos|bilgi\w*|durum\w*|kac)\b/;
function hayvanBul(s: string, H: Hayvan[]): Hayvan[] {
  const sayi = s.match(/\b\d{4,}\b/g) ?? [];
  return H.filter((a) => {
    const ad = duz(a.isim ?? '');
    // Kısa ad ek almış başka bir sözle karışır ("Bal" – "balya"): yalnız yalın yazılınca tanınır
    if (ad.length >= 3 && !AD_DEGIL.has(ad) && adSozu(ad).test(s)) return true;
    const k = a.kupe.replace(/\D/g, '');
    return k.length >= 4 && sayi.some((n) => k.endsWith(n));
  });
}
function hayvanOzeti(b: Baglam, a: Hayvan): KayitCevap {
  const sayfa = { baslik: `${a.isim || kupeKisa(a.kupe)} sayfası`, adres: '/hayvanlar/' + a.id };
  if (a.yasam !== 'Aktif') return ver(`${adi(a)} artık sürüde değil: ${a.yasam}${a.cikis ? `, ${fmtD(a.cikis.tarih)}` : ''}.`, sayfa);
  const u = uremeBilgi(a, b.T), k = kategori(a, b.T), ort = inekOrtalama(b.v.inekSut, b.T).get(a.id);
  const kalan = u?.durum === 'Gebe' ? diffDays(gunBasi(b.T), gunBasi(u.dogum)) : 0;
  const ureme = !u ? '' : u.durum === 'Gebe' ? `${u.gun} günlük gebe. Tahmini doğum ${fmtD(u.dogum)}${kalan >= 0 ? `, ${kalan} gün kaldı` : `, günü ${-kalan} gün geçti`}.`
    : u.durum === 'Tohumlandı' ? `${u.gun} gün önce tohumlanmış, gebeliği henüz yazılmamış.` : u.durum === 'Dinlenmede' ? 'Doğum sonrası dinlenme döneminde, gebe değil.' : u.durum === 'Genç' ? 'Tohumlama yaşına gelmemiş.' : 'Gebe görünmüyor.';
  const sut = k !== 'İnek' ? '' : a.lakt === 'Kuru' ? 'Kuruda, sağılmıyor.' : ort === undefined ? 'Son 7 günde bu ineğin sütü ayrı ölçülmemiş.' : `Son 7 günün ölçümüne göre günde ortalama ${sutYaz(Math.round(ort * 10) / 10)} süt veriyor.`;
  const yas = `${k}, ${yasStr(a.dob, b.T)}${a.dogumTahmini ? ' (yaklaşık)' : ''}.`;
  const bekle = beklemeAktif(a, b.T) ? `Bekleme süresinde: ${fmtD(a.bekleme!.sut)} dahil sütü tanka katılmaz.` : '';
  const once = /\b(sut|litre)\w*/.test(b.s) ? [sut, bekle, ureme, yas] : /\byas\w*/.test(b.s) ? [yas, sut, ureme, bekle] : [ureme, bekle, sut, yas];
  return ver(`${adi(a)}:\n${once.filter(Boolean).map((x) => '- ' + cap(x)).join('\n')}`, sayfa);
}

/* ---------- Giriş ---------- */
const GIZLI = 'Para ve kazanç bilgisini yalnız işletme sahibi ve yönetici görebilir.';


function cevapla(soru: string, v: KayitVeri, T: Date): KayitCevap | null {
  const s = duz(soru);
  if (!s || s.length > 160 || acilMi(soru) || teshisSorusuMu(soru) || OGUT.test(s.replace(DURUM, ' '))) return null;
  const hasta = hastaMi(soru), aktif = v.hayvanlar.filter((a) => a.yasam === 'Aktif'), pr = v.isletme.rol !== 'personel';
  const dn = donemBul(s, T), donemli = dn !== null && dn !== 'yok';
  const b: Baglam = { s, v, T, d: donemli ? dn as Donem : { ...hazirAralik('bu_ay', T), ad: 'Bu ay' }, donemli, aktif, para: pr };
  // Dönemli tek hayvan sorusu ("Sarıkız geçen ay kaç litre verdi") özetle cevaplanmaz: rakam o döneme ait olmazdı
  const H = HAYVAN_SORU.test(s) ? hayvanBul(s, v.hayvanlar) : [];
  if (H.length && !fazlaSoz(H.reduce((x, a) => (a.isim ? x.replace(adSozu(duz(a.isim)), ' ') : x), s), HAYVAN_SOZ)) return H.length > 3 || donemli || dn === null || hasta || ilacSorusuMu(soru) || /\b(hasta\w*|ilac\w*|asi\w*|kazan\w*|masraf\w*|sat\w*)\b/.test(s) ? null : H.length === 1 ? hayvanOzeti(b, H[0]) : H.map((a) => hayvanOzeti(b, a)).reduce((x, y) => ver(x.metin + '\n' + y.metin, ...x.kaynaklar, ...y.kaynaklar));
  const n = NIYETLER.find((x) => x.uyar(s));
  if (!n || !n.hastaDegil && hasta || dn === null || fazlaSoz(s, n.soz)) return null;
  // Doğum gibi gelecek işlerde "geçen ay" sorusu bu listeyle cevaplanamaz
  if (n.gelecek && /\b(gecen|dun|son \w+ (?:gun|hafta|ay))\b/.test(s)) return null;
  const benim = BENIM.test(s) || donemli || !!n.kesin?.test(s) || kayitSorusuMu(soru) === 'kayit';
  if (!benim || GENEL.test(s) && !donemli && !n.kesin?.test(s)) return null;
  if (n.para && !pr) return ver(GIZLI);
  return n.cevap(b);
}

/** Yalnız dönem değiştiren devam sorusu: "peki geçen ay?" */
function devamMi(soru: string): string | null {
  const s = duz(soru), L = s.match(DONEM);
  return L?.length === 1 && !s.replace(DONEM, ' ').replace(/\b(peki|ya|bir de|ise|icin|kac|ne kadar|ne|oldu)\b/g, ' ').trim() ? L[0] : null;
}
/** `onceki`: hemen önceki soru da kayıtlardan cevaplandıysa o soru; değilse null */
export function kayitCevapla(soru: string, onceki: string | null, v: KayitVeri, T = today()): KayitCevap | null {
  const d = onceki ? devamMi(soru) : null;
  return d ? cevapla(`${d} ${duz(onceki!).replace(DONEM, ' ')}`, v, T) : cevapla(soru, v, T);
}
/** Devam sorusunun tam hâli: zincirde ("peki dün?") konu kaybolmasın diye sohbette bu saklanır */
export const kayitKonusu = (soru: string, onceki: string | null): string => { const d = onceki ? devamMi(soru) : null; return d ? `${d} ${duz(onceki!).replace(DONEM, ' ').replace(/\s+/g, ' ').trim()}` : soru; };

/** Boş sohbette ve kayıt cevabından sonra önerilen sorular */
export const KAYIT_SORULARI: { s: string; para?: boolean }[] = [
  { s: 'Bu ay kaç litre süt sattım?' }, { s: 'Sıradaki doğumlar ne zaman?' }, { s: 'Yemim kaç gün yeter?' }, { s: 'Geçen ay ne kazandım?', para: true },
  { s: 'Hangi ineklerim gebe?' }, { s: 'Hangi ineğim az kazandırıyor?', para: true }, { s: 'Sütüm arttı mı?' }, { s: 'En çok süt veren ineğim hangisi?' }, { s: 'Kaç hayvanım var?' }, { s: 'Bekleme süresinde inek var mı?' },
];
export const kayitOnerileri = (rol: string, sorulan: string[], adet: number): string[] => KAYIT_SORULARI.filter((x) => (rol !== 'personel' || !x.para) && !sorulan.includes(x.s)).slice(0, adet).map((x) => x.s);
