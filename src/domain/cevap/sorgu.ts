/**
 * "Çiftliğime sor" (deneme): soruyu SORGU'ya çevirir. Yapay zekâ modeli kullanmaz; telefonda çalışır, hiçbir şey göndermez.
 * Ana kural: sorudaki HER kelime tanınmış olmalıdır. Tek kelime bile açıkta kalırsa ("hariç", "vermeyen", "kardeşimin") cevap verilmez,
 * hangi kelimenin anlaşılmadığı söylenir. Yanlış anlayıp doğru görünen bir rakam vermek, "anlamadım" demekten çok daha zararlıdır.
 * İleride bir dil modeli eklenirse yalnız bu Sorgu'yu üretir (sorguDogrula'dan geçer); sayıyı yine cevap.ts kayıttan hesaplar.
 */
import { addDays, ayAd, fmtD, isoD, today } from '../../lib/format';
import type { Aralik } from '../rapor';
import type { Hayvan } from '../types';
import { GIDER_KALEM } from './giderKalem';
import { ad, ayri, BICIM, BIRIM, BOS, DESEN, DURUM, fiil, GRUP_ADLARI, HAYVANLAR, kelime, KURALLAR, sade, SUT_KONU } from './sorguSoz';
import { GRUPLAR, KONULAR, type Anlama, type Donem, type Grup, type Konu, type Sorgu, type Sozluk } from './sorguTip';

export { GRUPLAR, KONULAR } from './sorguTip';
export type { Anlama, Donem, Grup, Konu, Sorgu, Sozluk } from './sorguTip';

type Donemci = (k: string[], i: number, T: Date) => { n: number; bas: Date; bit: Date; ad: string } | 'gelecek' | null;
const AYLAR = ['ocak', 'subat', 'mart', 'nisan', 'mayis', 'haziran', 'temmuz', 'agustos', 'eylul', 'ekim', 'kasim', 'aralik'];
const SAYI: Record<string, number> = { bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, onbes: 15, yirmi: 20, otuz: 30, altmis: 60, doksan: 90 };
const sayi = (w: string | undefined): number | null => (!w ? null : /^\d{1,3}$/.test(w) ? Number(w) : SAYI[w] ?? null);
const haftaBasi = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));

export const donemOku: Donemci = (k, i, T) => {
  const y = T.getFullYear(), m = T.getMonth(), a = k[i], b = k[i + 1] ?? '';
  if (/^(yarin|onumuzdeki|haftaya)/.test(a) || (a === 'gelecek' && ad('gun|hafta|ay|yil|sene').test(b))) return 'gelecek';
  if (/^bugun(ku|un)?$/.test(a)) return { n: 1, bas: T, bit: T, ad: 'bugün' };
  if (/^dun(ku|un|le)?$/.test(a)) return { n: 1, bas: addDays(T, -1), bit: addDays(T, -1), ad: 'dün' };
  const gecen = /^gecen(ki)?$/.test(a), bu = a === 'bu';
  if (gecen || bu) {
    if (ad('hafta(?:ki)?').test(b)) { const p = haftaBasi(T); return bu ? { n: 2, bas: p, bit: T, ad: 'bu hafta' } : { n: 2, bas: addDays(p, -7), bit: addDays(p, -1), ad: 'geçen hafta' }; }
    if (ad('ay(?:ki)?').test(b)) return bu ? { n: 2, bas: new Date(y, m, 1), bit: T, ad: 'bu ay' } : { n: 2, bas: new Date(y, m - 1, 1), bit: new Date(y, m, 0), ad: `geçen ay (${ayAd(new Date(y, m - 1, 1))})` };
    if (ad('(?:yil|sene)(?:ki)?').test(b)) return bu ? { n: 2, bas: new Date(y, 0, 1), bit: T, ad: 'bu yıl' } : { n: 2, bas: new Date(y - 1, 0, 1), bit: new Date(y - 1, 11, 31), ad: `geçen yıl (${y - 1})` };
  }
  if (a === 'son') {
    const n = sayi(b), birim = ['gun', 'hafta', 'ay'].find((x) => ad(x).test(k[i + 2] ?? '')) ?? '';
    if (n && n > 0) {
      const gun = birim === 'gun' ? 1 : birim === 'hafta' ? 7 : 0;
      if (gun) return { n: 3, bas: addDays(T, -(n * gun - 1)), bit: T, ad: `son ${n} ${birim === 'gun' ? 'gün' : 'hafta'}` };
      if (birim === 'ay') { const h = new Date(y, m - n, T.getDate()); return { n: 3, bas: addDays(h.getMonth() === ((m - n) % 12 + 12) % 12 ? h : new Date(y, m - n + 1, 0), 1), bit: T, ad: `son ${n} ay` }; }
    }
  }
  if (/^20\d\d$/.test(a)) { const yil = Number(a); return yil > y ? 'gelecek' : { n: ad('yil').test(b) ? 2 : 1, bas: new Date(yil, 0, 1), bit: yil === y ? T : new Date(yil, 11, 31), ad: `${yil} yılı` }; }
  const ay = AYLAR.findIndex((x) => ad(x).test(a) || new RegExp(`^${x}ta?ki$`).test(a));
  if (ay >= 0) {
    const yil = /^20\d\d$/.test(b) ? Number(b) : ay > m ? y - 1 : y, bas = new Date(yil, ay, 1);
    if (bas > T) return 'gelecek';
    const son = new Date(yil, ay + 1, 0), n = (yil === y || ay > m) && b !== String(yil) ? 1 : 2;
    return { n: n + (ad('ay').test(k[i + n] ?? '') ? 1 : 0), bas, bit: son > T ? T : son, ad: ayAd(bas) };
  }
  return null;
};

/** Soruda adı veya küpesi geçen hayvan. Küpenin son 4+ hanesi yeter; birden çok hayvana uyarsa 'belirsiz'. */
export function hayvanBul(k: string[], H: Hayvan[]): { i: number; n: number; id: string } | 'belirsiz' | null {
  let bulunan: { i: number; n: number; id: string } | null = null;
  const aktif = H.filter((a) => a.yasam === 'Aktif');
  for (let i = 0; i < k.length; i++) for (const n of [3, 2, 1]) {
    if (i + n > k.length) continue;
    const s = k.slice(i, i + n).join('');
    const rakam = /^(tr)?\d{4,}$/.test(s), uy = aktif.filter((a) => (rakam ? sade(a.kupe).endsWith(s) : a.isim && s.length > 2 && isimUyar(s, sade(a.isim))));
    if (uy.length > 1) return 'belirsiz';
    if (uy.length === 1) { if (bulunan && bulunan.id !== uy[0].id) return 'belirsiz'; if (!bulunan) bulunan = { i, n, id: uy[0].id }; break; }
  }
  return bulunan;
}
/** Tek başına yem adı sayılmayan sözler: başka anlamları var */
const YEM_GENEL = /^(sut|yem|yemi|besi|buzagi|kuru|ot|kaba|toz|karma|inek|dana|duve|gebe|hayvan|satis|gun|\d+)$/;
/** Sorudaki en uzun yem adı parçası; aynı uzunlukta birden çok yeme uyarsa 'belirsiz' */
export function yemBul(k: string[], Y: Sozluk['yemler']): { i: number; n: number; id: string } | 'belirsiz' | null {
  let L: { i: number; n: number; id: string }[] = [];
  for (const y of Y) {
    const p = ayri(y.ad).map(sade); let en: { i: number; n: number; id: string } | null = null;
    for (let i = 0; i < k.length; i++) for (let s = 0; s < p.length; s++) {
      let n = 0; while (s + n < p.length && i + n < k.length && (k[i + n] === p[s + n] || k[i + n].length >= 4 && /^s?[iu]$/.test(p[s + n].slice(k[i + n].length)) && p[s + n].startsWith(k[i + n]) || ad(p[s + n]).test(k[i + n]) && k[i + n].length >= p[s + n].length)) n++;
      if (n && !(n === 1 && (YEM_GENEL.test(p[s]) || p[s].length < 3)) && n > (en?.n ?? 0)) en = { i, n, id: y.id };
    }
    if (en) L.push(en);
  }
  const uzun = Math.max(0, ...L.map((x) => x.n)); L = L.filter((x) => x.n === uzun);
  return !L.length ? null : L.length > 1 ? 'belirsiz' : L[0];
}
/** "sarıkızın, Papatya'nın": ad + iyelik/durum eki */
const isimUyar = (s: string, isim: string) => isim.length > 2 && s.startsWith(isim) && /^(?:n?[iu]n|y?[iuae]|n?d[ae]n?)?$/.test(s.slice(isim.length));

/** "geciken / yaklaşan" ayrımı yapılan konular */
const VADELI: Konu[] = ['asi', 'gebelikKontrol', 'isler', 'kuruya'];
const basBuyuk = (s: string) => s[0].toLocaleUpperCase('tr-TR') + s.slice(1);
/** Hayvan kartı yalnız ad yazılınca ya da açıkça bilgi istenince açılır */
const KART_BOS = fiil('benim|bizim|bana|goster|soyle|hakkinda|durum|durumu|lutfen');

/** Ekrandaki örnek sorular; hepsinin cevaplandığını test denetler */
export const ORNEK_SORULAR = ['Bugün ne yapmalıyım?', 'Sütüm neden azaldı?', 'Kooperatif sütümü eksik mi yazıyor?', 'Kuruya çıkacak inekler hangileri?', 'Bu ay en çok süt veren 5 inek', 'Yemim kaç gün yeter?', 'Kim doğuracak?', 'Geçen ay ne kadar kazandım?', 'Kaç sağmal ineğim var?', 'İlaç bekleme süresinde inek var mı?', 'Kooperatiften alacağım ne kadar?'];

export function sorguCikar(soru: string, S: Sozluk, T = today()): Anlama {
  const ham = ayri(soru), k = ham.map(kelime);
  // "bir litre süt kaç lira" = sütün litresi
  k.forEach((w, i) => { if (/^(bir|1)$/.test(w) && /^(litre|lt)$/.test(k[i + 1] ?? '') && DESEN.sut.test(k[i + 2] ?? '')) { k[i] = 'su'; k[i + 1] = 'litresi'; } });
  if (!k.length) return { tamam: false, neden: 'bos', kelimeler: [] };
  const bitti = k.map(() => false), isaretle = (i: number, n: number) => { for (let j = i; j < i + n; j++) bitti[j] = true; };
  // 1) Dönem: en çok bir tane; iki ayrı dönem ("ocak ve şubat") anlaşılmış sayılmaz
  let donem: Donem | null = null, kiyasDonem: Donem | null = null;
  for (let i = 0; i < k.length; i++) {
    if (bitti[i]) continue;
    const d = donemOku(k, i, T);
    if (d === 'gelecek') return { tamam: false, neden: 'gelecek', kelimeler: [ham[i]] };
    if (!d) continue;
    const yeni: Donem = { bas: isoD(d.bas), bit: isoD(d.bit), ad: d.ad, sozlu: true };
    // İki dönem yalnız "geçen aya göre" biçiminde söylenirse anlaşılır
    if ((/^(gore|kiyasla)$/.test(k[i + d.n] ?? '') || /(?:yla|yle|la|le)$/.test(k[i + d.n - 1])) && !kiyasDonem) kiyasDonem = yeni;
    // "kasım ile aralık giderini karşılaştır": söylendiği açık; eski olan karşılaştırılan dönemdir
    else if (donem && !kiyasDonem && k.some((w) => /^karsilastir/.test(w))) { const once = donem as Donem; [kiyasDonem, donem] = once.bas <= yeni.bas ? [once, yeni] : [yeni, once]; k.forEach((w, j) => { if (j < i && /^(ve|ile)$/.test(w)) bitti[j] = true; }); }
    else if (donem) return { tamam: false, neden: 'uyusmaz', kelimeler: [ham[i]] };
    else donem = yeni;
    isaretle(i, d.n);
  }
  // "geçen aya göre" tek başına söylendiyse öteki dönem aynı birimin bugünküsüdür; birim yoksa anlaşılmış sayılmaz
  if (kiyasDonem && !donem) {
    const es = ({ 'geçen ay': 'bu ay', 'geçen yıl': 'bu yil', 'geçen hafta': 'bu hafta', dün: 'bugun' } as Record<string, string>)[kiyasDonem.ad.replace(/ \(.*/, '')], d = es ? donemOku(es.split(' '), 0, T) : null;
    if (!d || d === 'gelecek') return { tamam: false, neden: 'uyusmaz', kelimeler: [kiyasDonem.ad] };
    donem = { bas: isoD(d.bas), bit: isoD(d.bit), ad: d.ad, sozlu: true };
  }
  if (donem && kiyasDonem && donem.bas === kiyasDonem.bas && donem.bit === kiyasDonem.bit) return { tamam: false, neden: 'uyusmaz', kelimeler: [donem.ad] };
  // 2) Hayvan ve yem adı
  const acik = () => k.map((w, i) => (bitti[i] ? '\u0000' : w));
  const bulunan = hayvanBul(acik(), S.hayvanlar);
  // "Sabah sağımı" her zaman öğündür
  const h = bulunan && bulunan !== 'belirsiz' && bulunan.n === 1 && /^sagim/.test(k[bulunan.i + 1] ?? '') && (DESEN.sabah.test(k[bulunan.i]) || DESEN.aksam.test(k[bulunan.i])) ? null : bulunan;
  if (h === 'belirsiz') return { tamam: false, neden: 'hayvan', kelimeler: [] };
  // Hayvanın adı "Sabah" ise "sabah kaç litre süt" iki anlama gelir
  if (h && h.n === 1 && (DESEN.sabah.test(k[h.i]) || DESEN.aksam.test(k[h.i])) && k.some((w) => DESEN.sut.test(w) || DESEN.litreS.test(w))) { const a = S.hayvanlar.find((x) => x.id === h.id)!; return { tamam: false, neden: 'belirsiz', kelimeler: [], secenek: [`${DESEN.sabah.test(k[h.i]) ? 'Sabah' : 'Akşam'} sağımı kaç litre süt?`, `${a.kupe.replace(/\s/g, '').slice(-4)} kaç litre süt verdi?`] }; }
  if (h) isaretle(h.i, h.n);
  const yem = yemBul(k.map((w, i) => (bitti[i] ? '\u0000' : w)), S.yemler);
  if (yem === 'belirsiz') return { tamam: false, neden: 'yem', kelimeler: [] };
  const yemId = yem?.id;
  if (yem) isaretle(yem.i, yem.n);
  // Aşı türü: "şap aşısı gelen"
  const asiYeri = k.findIndex((w) => DESEN.asi.test(w)), asiSoz = asiYeri > 0 && !bitti[asiYeri - 1] ? k[asiYeri - 1] : '';
  const asiTur = asiSoz.length > 2 ? (S.asiTurleri ?? []).filter((t) => t.aktif && ayri(t.ad).map(sade).includes(asiSoz)) : [];
  if (asiTur.length > 1) return { tamam: false, neden: 'uyusmaz', kelimeler: asiTur.map((t) => t.ad) };
  if (asiTur.length) bitti[asiYeri - 1] = true;
  // 3) Adet: "en çok süt veren 5 inek"
  let adet: number | undefined;
  k.forEach((w, i) => { if (bitti[i] || !HAYVANLAR.some((x) => DESEN[x].test(k[i + 1] ?? ''))) return; const n = sayi(w); if (n && n <= 50) { adet = n; bitti[i] = true; } });
  // 4) Konu: bütün kelimeleri açıklayan ilk kural
  const kalan = k.map((w, i) => ({ w, ham: ham[i] })).filter((_, i) => !bitti[i]);
  let enIyi: string[] | null = null;
  for (const r of KURALLAR) {
    if (r.hayvan === 'gerekli' ? !h : h && !r.hayvan) continue;
    if (r.yem === 'gerekli' ? !yemId : yemId && !r.yem) continue;
    if (adet && !r.adet) continue;
    if (r.asiTuru && !asiTur.length) continue;
    if (asiTur.length && r.konu !== 'asi') continue;
    const izin = [...r.gerek.flat(), ...(r.izin ?? []), ...(r.suz ?? [])];
    const yemSaglar = (g: string[]) => !!yemId && g.includes('yem');
    if (!r.gerek.every((g) => yemSaglar(g) || kalan.some((x) => g.some((p) => DESEN[p].test(x.w)))) && !(r.konu === 'hayvan' && kalan.every((x) => KART_BOS.test(x.w)))) continue;
    const birimUyar = (w: string) => BIRIM.some(([b, L]) => b.test(w) && L.includes(r.konu as Konu)) || r.bicim.some((b) => BICIM[b].test(w));
    const acikta = kalan.filter((x) => !(r.konu === 'hayvan' ? KART_BOS : BOS).test(x.w) && !birimUyar(x.w) && !izin.some((p) => DESEN[p].test(x.w))).map((x) => x.ham);
    if (acikta.length) { if (!enIyi || acikta.length < enIyi.length) enIyi = acikta; continue; }
    if (r.konu === 'sor') { const d = donem && !['bugün'].includes(donem.ad) ? donem.ad.replace(/ \(.*/, '') : ''; return { tamam: false, neden: 'belirsiz', kelimeler: [], secenek: r.secenek!.map((s) => (d && /^kaç litre/.test(s) ? `${d} ${s}` : s)).map((s) => basBuyuk(s) + '?') }; }
    // "süt fiyatı kaç litre", "mazot kaç para": birim başka şeyi soruyor
    const kacNe = (re: RegExp) => k.some((w, i) => /^kac$/.test(w) && re.test(k[i + 1] ?? ''));
    if (r.konu === 'sutFiyat' && kacNe(/^(litre|lt|l)$/)) return { tamam: false, neden: 'belirsiz', kelimeler: [], secenek: ['Süt fiyatı ne kadar?', 'Bugün kaç litre süt aldık?'] };
    // "süt geliri kaç litre": tutar mı, miktar mı istendiği belli değil
    if (r.konu === 'sutSatis' && kalan.some((x) => DESEN.litreS.test(x.w)) && kalan.some((x) => DESEN.paraAd.test(x.w) || DESEN.gelir.test(x.w) || DESEN.kazan.test(x.w))) { const d = basBuyuk(donem?.sozlu ? donem.ad.replace(/ \(.*/, '') : 'bu ay'); return { tamam: false, neden: 'belirsiz', kelimeler: [], secenek: [`${d} süt parası ne kadar?`, `${d} kaç litre süt sattık?`] }; }
    // "kooperatif teslim farkı": önceki döneme göre artış mı, çiftlik ile kooperatif kaydının farkı mı
    if (r.konu === 'sutSatis' && !kiyasDonem && kalan.some((x) => /^fark/.test(x.w)) && !kalan.some((x) => /^(gore|onceki)/.test(x.w))) { const d = donem?.sozlu ? basBuyuk(donem.ad.replace(/ \(.*/, '')) : 'Son 30 gün'; return { tamam: false, neden: 'belirsiz', kelimeler: [], secenek: [`${d} süt teslimatım tam mı?`, `${d} kaç litre süt sattık?`] }; }
    if (r.konu === 'giderKalem' && kacNe(/^(para|lira|tl)$/) && !kalan.some((x) => ['gider', 'giderF', 'kalemFiil', 'odemeAd'].some((p) => DESEN[p].test(x.w)))) return { tamam: false, neden: 'belirsiz', kelimeler: [], secenek: [`${basBuyuk(donem?.sozlu ? donem.ad.replace(/ \(.*/, '') : 'bu ay')} ${kalan.find((x) => DESEN.kalem.test(x.w))!.ham.toLocaleLowerCase('tr-TR')} gideri ne kadar?`] };
    let sonGun: string | undefined;
    if ((r.konu === 'dogumYaklasan' || r.konu === 'kuruya') && donem && ['bugün', 'bu ay', 'bu hafta'].includes(donem.ad)) { sonGun = isoD(donem.ad === 'bugün' ? T : donem.ad === 'bu ay' ? new Date(T.getFullYear(), T.getMonth() + 1, 0) : addDays(haftaBasi(T), 6)); donem = null; }
    // Süt fiyatı tek bir gün için sorulabilir ("dünkü süt fiyatı"); dönem için tek fiyat yoktur
    if (r.anlik && donem && donem.ad !== 'bugün' && !(r.konu === 'sutFiyat' && donem.bas === donem.bit)) return { tamam: false, neden: 'uyusmaz', kelimeler: [donem.ad] };
    // Neden sorusunda yalnız dün, son 7 gün ve son 30 gün karşılaştırılabilir
    if (r.konu === 'sutNeden' && donem && !nedenGun(donem, T)) return { tamam: false, neden: 'uyusmaz', kelimeler: [donem.ad] };
    if (kiyasDonem && !r.kiyas) return { tamam: false, neden: 'uyusmaz', kelimeler: [kiyasDonem.ad] };
    const kiyas = !!r.kiyas && (!!kiyasDonem || kalan.some((x) => DESEN.kiyas.test(x.w)));
    // Hayvan grubu: aynı eksende iki söz ("inek ve düve") tek sorguya indirilmez
    const soz = GRUP_ADLARI.filter((g) => (r.grup || r.suz?.includes(g)) && kalan.some((x) => DESEN[g].test(x.w)));
    let du = soz.filter((g) => DURUM.includes(g)), tu = soz.filter((g) => !DURUM.includes(g));
    if (du.length === 1 && (du[0] === 'sagmal' || du[0] === 'kuru') && tu.length === 1 && tu[0] === 'inek') tu = [];
    if (du.length > 1 || tu.length > 1 || (du.length && tu.length && !r.grup)) return { tamam: false, neden: 'uyusmaz', kelimeler: soz };
    if (!du.length) { du = tu; tu = []; }
    // İki ayrı kalem ("mazot ve elektrik") tek toplama indirilmez
    const kalemler = r.konu === 'giderKalem' ? GIDER_KALEM.filter((g) => kalan.some((x) => ad(g.kok).test(x.w))) : [];
    if (r.konu === 'giderKalem' && kalemler.length !== 1) return { tamam: false, neden: 'uyusmaz', kelimeler: kalemler.map((x) => x.ad) };
    // Sabah ve akşam birlikte söylenirse tek öğüne indirilmez
    const ogunler = r.konu === 'sutSagim' ? (['sabah', 'aksam'] as const).filter((o) => kalan.some((x) => DESEN[o].test(x.w))) : [];
    if (ogunler.length > 1) return { tamam: false, neden: 'uyusmaz', kelimeler: ['sabah', 'akşam'] };
    const gec = kalan.some((x) => DESEN.geciken.test(x.w)), yak = kalan.some((x) => DESEN.yaklasanD.test(x.w)), vade = VADELI.includes(r.konu as Konu) && gec !== yak ? (gec ? 'geciken' as const : 'yaklasan' as const) : undefined;
    // "Geciken/yaklaşan" sözü bu konuda karşılanamıyorsa yutulmaz
    if (r.konu === 'kizginlik' && (gec || yak)) return { tamam: false, neden: 'belirsiz', kelimeler: [], secenek: ['Kızgınlık beklenen hayvanlar hangileri?'] };
    if (gec && yak) return { tamam: false, neden: 'uyusmaz', kelimeler: ['geciken', 'yaklaşan'] };
    const uretim = r.konu === 'sutNeden' && kalan.some((x) => DESEN.sagim.test(x.w) || DESEN.inekler.test(x.w)) && !kalan.some((x) => DESEN.sattim.test(x.w));
    const grup = r.sabitGrup ?? du[0] ?? (r.grup ? 'hepsi' as const : undefined), grup2 = tu[0];
    return { tamam: true, sorgu: { konu: r.konu, donem: donem ?? varsayilanDonem(r.konu, T), ...(grup ? { grup } : {}), ...(grup2 ? { grup2 } : {}), ...(h ? { hayvanId: h.id } : {}), ...(yemId ? { yemId } : {}), ...(ogunler[0] ? { ogun: ogunler[0] } : {}), ...(kalemler[0] ? { kalem: kalemler[0].ad } : {}), ...(vade ? { vade } : {}), ...(asiTur[0] ? { asiTurId: asiTur[0].id } : {}), ...(uretim ? { uretim } : {}), ...(SUT_KONU.includes(r.konu) && kalan.some((x) => DESEN.kiloS.test(x.w)) ? { kilo: true } : {}), ...(adet ? { adet } : {}), ...(kiyas ? { kiyas } : {}), ...(kiyasDonem ? { kiyasDonem } : {}), ...(sonGun ? { sonGun } : {}),
      ...(kalan.some((x) => DESEN.ort.test(x.w)) && ['sut', 'inekSut', 'sutSagim'].includes(r.konu) ? { ortalama: true } : {}) } };
  }
  return enIyi ? { tamam: false, neden: 'kelime', kelimeler: enIyi } : { tamam: false, neden: 'konu', kelimeler: [] };
}

/** "Sütüm neden azaldı" için karşılaştırılacak dönem uzunluğu; desteklenmiyorsa null */
export function nedenGun(d: Donem, T: Date): 1 | 7 | 30 | null {
  if (d.bas === d.bit) return d.bas === isoD(addDays(T, -1)) ? 1 : null;
  return d.bit === isoD(T) && d.bas === isoD(addDays(T, -6)) ? 7 : d.bit === isoD(T) && d.bas === isoD(addDays(T, -29)) ? 30 : null;
}
function varsayilanDonem(konu: Konu, T: Date): Donem {
  if (konu === 'sutNeden') return { bas: isoD(addDays(T, -6)), bit: isoD(T), ad: 'son 7 gün', sozlu: false };
  if (konu === 'sutSagim') return { bas: isoD(T), bit: isoD(T), ad: 'bugün', sozlu: false }; // "sabah kaç litre" bugünün sabahıdır
  const yil = ['dogum', 'olum', 'satis'].includes(konu), ay = ['gelir', 'gider', 'kar', 'yemGider', 'giderKalem', 'sutSatis'].includes(konu);
  return yil ? { bas: isoD(new Date(T.getFullYear(), 0, 1)), bit: isoD(T), ad: 'bu yıl', sozlu: false } : ay ? { bas: isoD(new Date(T.getFullYear(), T.getMonth(), 1)), bit: isoD(T), ad: 'bu ay', sozlu: false }
    : { bas: isoD(addDays(T, -29)), bit: isoD(T), ad: 'son 30 gün', sozlu: false };
}
const gun = (s: string) => new Date(s + 'T00:00');
export const donemAralik = (d: Donem): Aralik => ({ bas: gun(d.bas), bit: gun(d.bit) });
export const donemTarih = (d: Donem): string => (d.bas === d.bit ? fmtD(gun(d.bas)) : `${fmtD(gun(d.bas))} – ${fmtD(gun(d.bit))}`);

/** Dışarıdan (ileride dil modelinden) gelen sorgu ancak bu denetimden geçerse kullanılır; tanınmayan alan bile reddedilir */
export function sorguDogrula(x: unknown, S: Sozluk, T = today()): Sorgu | null {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const o = x as Record<string, unknown>, d = o.donem as Record<string, unknown> | undefined;
  if (Object.keys(o).some((a) => !['konu', 'donem', 'grup', 'hayvanId', 'yemId', 'adet', 'kiyas', 'ortalama', 'kiyasDonem', 'sonGun', 'grup2', 'kalem', 'ogun', 'vade', 'asiTurId', 'uretim', 'kilo'].includes(a))) return null;
  if (!KONULAR.includes(o.konu as Konu) || !d || typeof d !== 'object') return null;
  const tarih = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(gun(v).getTime()) && isoD(gun(v)) === v;
  const donemDogru = (x: Record<string, unknown> | undefined): x is { bas: string; bit: string } => !!x && typeof x === 'object' && tarih(x.bas) && tarih(x.bit) && x.bas <= x.bit && x.bit <= isoD(T);
  if (!donemDogru(d)) return null;
  const kd = o.kiyasDonem as Record<string, unknown> | undefined;
  if (kd !== undefined && !donemDogru(kd)) return null;
  if (o.sonGun !== undefined && !(tarih(o.sonGun) && o.sonGun >= isoD(T))) return null;
  if (o.grup !== undefined && !GRUPLAR.includes(o.grup as Grup)) return null;
  if (o.grup2 !== undefined && !(GRUPLAR.includes(o.grup2 as Grup) && o.grup && o.konu === 'sayi')) return null;
  if (o.hayvanId !== undefined && !S.hayvanlar.some((a) => a.id === o.hayvanId)) return null;
  if ((o.konu === 'sutSagim') !== (o.ogun === 'sabah' || o.ogun === 'aksam') || (o.konu !== 'sutSagim' && o.ogun !== undefined)) return null;
  if ((o.konu === 'giderKalem') !== GIDER_KALEM.some((g) => g.ad === o.kalem) || (o.konu !== 'giderKalem' && o.kalem !== undefined)) return null;
  if (o.vade !== undefined && !(['geciken', 'yaklasan'].includes(o.vade as string) && VADELI.includes(o.konu as Konu))) return null;
  if (o.asiTurId !== undefined && !(o.konu === 'asi' && (S.asiTurleri ?? []).some((t) => t.id === o.asiTurId && t.aktif))) return null;
  if (o.uretim !== undefined && !(o.uretim === true && o.konu === 'sutNeden')) return null;
  if (o.kilo !== undefined && !(o.kilo === true && SUT_KONU.includes(o.konu as Konu))) return null;
  if (o.yemId !== undefined && !S.yemler.some((y) => y.id === o.yemId)) return null;
  if (o.adet !== undefined && !(Number.isInteger(o.adet) && (o.adet as number) >= 1 && (o.adet as number) <= 50)) return null;
  if ([o.kiyas, o.ortalama].some((v) => v !== undefined && typeof v !== 'boolean')) return null;
  if (['inekSut', 'hayvan', 'tohumTarihi', 'agirlik'].includes(o.konu as string) && !o.hayvanId) return null;
  // Dönem adı modelden alınmaz: tarihleri doğru, adı yanlış bir cevap kişiyi yanıltır
  const adla = (x: { bas: string; bit: string }): Donem => { const y = { bas: x.bas, bit: x.bit, sozlu: true, ad: '' }; return { ...y, ad: donemTarih(y) }; };
  return { ...(o as unknown as Sorgu), donem: adla(d), ...(kd ? { kiyasDonem: adla(kd) } : {}) };
}
