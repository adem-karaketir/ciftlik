/**
 * "Çiftliğime sor" (deneme): Sorgu'nun cevabını kayıtlardan, var olan rapor hesaplarıyla bulur. Yeni bir hesap yöntemi UYDURMAZ;
 * aynı sorunun cevabı raporlardaki rakamla aynıdır (cevap.test.ts bunu denetler). Kayıt yazmaz, teşhis koymaz, öneri vermez.
 * Her cevap üç şeyi birlikte taşır: sonuç, hangi kayıtlardan bulunduğu (nasil) ve kaydın eksik yeri (eksik).
 */
import { addDays, ayAd, diffDays, fmtD, isoD, nf, r1, r2, sutYaz, tl, today, yasStr } from '../../lib/format';
import { aralikta, ggListesi, ggOzet } from '../gelirGider';
import { beklemeAktif, beklemeKalanYazi, etBeklemeAktif, kategori, UREME_AYAR, uremeBilgi } from '../hayvan';
import { bakiye } from '../koop';
import { kupeKisa } from '../kupeOku';
import { inekSutRaporu, isletmedeDogdu, sutRaporu, type Aralik } from '../rapor';
import { stokTahmini } from '../stok';
import { DUSUS_BAK, dususYazi, sutDususleri, suruYazi } from '../sutDusus';
import type { Hayvan } from '../types';
import { uremeListeleri } from '../ureme';
import { grupTuketimi } from '../yemOzet';
import { bugununIsleri, vadesi, vadeyeAyir, type Vade } from './bugununIsleri';
import { ekCevap } from './cevapEk';
import { EKRAN, type Cevap, type CevapSatir, type CevapVeri } from './cevapTip';
import { teslimKarsilastir } from './teslimKarsilastir';
import { kalemDokum } from './giderKalem';
import { nedenYazi, sutNeden } from './sutNeden';
import { donemAralik, donemTarih, nedenGun, type Donem, type Grup, type Sorgu } from './sorgu';

export type { Cevap, CevapSatir, CevapVeri } from './cevapTip';

const PARA = new Set(['sutFiyat', 'gelir', 'gider', 'kar', 'yemGider', 'giderKalem', 'koopBakiye']);
/** Hayvan süt ölçümleri telefona bu kadar gün iner (kaynak.ts) */
export const INEK_SUT_GUN = 120;
const EN_COK_SATIR = 20;
const adi = (a: Hayvan) => (a.isim ? `${a.isim} (${kupeKisa(a.kupe)})` : kupeKisa(a.kupe));
const satir = (a: Hayvan, deger: string, not?: string): CevapSatir => ({ ad: adi(a), deger, ...(not ? { not } : {}), hedef: '/hayvanlar/' + a.id });
const gunSayi = (A: Aralik) => diffDays(A.bas, A.bit) + 1;
/** Aynı uzunlukta bir önceki dönem; takvim ayı seçildiyse bir önceki takvim ayı değil, eşit gün sayısıdır */
const esitOnce = (A: Aralik): Aralik => ({ bas: addDays(A.bas, -gunSayi(A)), bit: addDays(A.bas, -1) });
const degisim = (yeni: number, eski: number) => (eski > 0 ? ` (%${nf(Math.abs(Math.round(((yeni - eski) / eski) * 100)))} ${yeni >= eski ? 'artış' : 'azalış'})` : '');
const degisimYuzde = (f: number, t: number) => (t > 0 ? ` (%${nf((Math.abs(f) / t) * 100, 1)})` : '');
const basHarf = (s: string) => s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1);
const isaretli = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${sutYaz(Math.abs(n))}`;
const GRUP_AD: Record<Grup, string> = { hepsi: 'hayvan', sagmal: 'sağmal inek', kuru: 'kuru inek', gebe: 'gebe hayvan', inek: 'inek', duve: 'düve', buzagi: 'buzağı', dana: 'dana', tosun: 'tosun', tedavi: 'tedavide görünen hayvan' };

export function grupta(a: Hayvan, g: Grup, T: Date): boolean {
  if (g === 'hepsi') return true;
  if (g === 'gebe') return uremeBilgi(a, T, UREME_AYAR)?.durum === 'Gebe';
  if (g === 'tedavi') return a.saglik === 'Tedavide';
  const k = kategori(a, T);
  return g === 'sagmal' ? k === 'İnek' && a.lakt === 'Sağmal' : g === 'kuru' ? k === 'İnek' && a.lakt === 'Kuru' : k === ({ inek: 'İnek', duve: 'Düve', buzagi: 'Buzağı', dana: 'Dana', tosun: 'Tosun' } as const)[g];
}

export function cevapla(q: Sorgu, v: CevapVeri, T = today()): Cevap {
  const A = donemAralik(q.donem), D = q.donem, eksik: string[] = [];
  const donemNot = `${D.sozlu ? '' : 'Dönem söylemediğiniz için '}${D.ad}${D.sozlu ? '' : ' alındı'}: ${donemTarih(D)}.`;
  const yok = (sonuc: string, ekran: Cevap['ekran'], nasil = donemNot): Cevap => ({ durum: 'kayit_yok', sonuc: basHarf(sonuc), satirlar: [], nasil, eksik, ekran });
  const tamam = (sonuc: string, satirlar: CevapSatir[], nasil: string, ekran: Cevap['ekran']): Cevap => {
    if (satirlar.length > EN_COK_SATIR) eksik.push(`İlk ${EN_COK_SATIR} satır gösteriliyor; toplam ${satirlar.length}.`);
    return { durum: 'tamam', sonuc: basHarf(sonuc), satirlar: satirlar.slice(0, EN_COK_SATIR), nasil, eksik, ekran };
  };
  if (q.kilo) eksik.push('Uygulama sütü litre olarak tutar; kiloya çevrilmedi.');
  if (PARA.has(q.konu) && v.isletme.rol === 'personel') return { durum: 'yetki', sonuc: 'Para bilgilerini yalnız işletme sahibi ve yönetici görebilir.', satirlar: [], nasil: '', eksik: [], ekran: EKRAN.sut };
  // Okuma sınırına takılan kayıt türü varsa toplam eksik olabilir; sessizce yanlış toplam verilmez
  const sinir = (...turler: string[]) => (v.tavan ?? []).filter((t) => turler.includes(t)).forEach((t) => eksik.push(`Çok eski ${t} kayıtlarının bir kısmı telefona inmemiş olabilir; sonuç eksik çıkabilir.`));
  const oncekiDonem = (X: Aralik) => (q.kiyasDonem ? donemAralik(q.kiyasDonem) : esitOnce(X));
  /** "gebe düveler" dendiğinde yalnız düveler; süzülen sayısı da söylenir */
  const suz = <X extends { a: Hayvan }>(L: X[]): X[] => { if (!q.grup || q.grup === 'hepsi') return L; const s = L.filter((x) => grupta(x.a, q.grup!, T)); if (s.length < L.length) eksik.push(`Yalnız ${GRUP_AD[q.grup]} olanlar gösterildi; bunun dışında ${L.length - s.length} hayvan daha var.`); return s; };
  const aktif = v.hayvanlar.filter((a) => a.yasam === 'Aktif');
  const ureme = () => uremeListeleri(v.hayvanlar, T);

  switch (q.konu) {
    case 'sut': {
      sinir('süt günü');
      const r = sutRaporu(v.sut, [], A).toplam, n = gunSayi(A);
      if (!r.gun) return yok(`${D.ad} için süt kaydı yok.`, EKRAN.sut);
      if (r.gun < n) eksik.push(`${n} günün ${r.gun} gününde süt kaydı var. Kaydı olmayan ${n - r.gun} gün sıfır sayılmadı, toplama katılmadı.`);
      const ort = r1(r.toplam / r.gun), S: CevapSatir[] = [{ ad: 'Toplam', deger: sutYaz(r.toplam) }, ...(r.gun > 1 ? [{ ad: 'Günlük ortalama', deger: sutYaz(ort), not: `kaydı olan ${r.gun} gün` }] : []),
        { ad: 'Satışa ayrılan', deger: sutYaz(r.satilan) }, ...(r.ilacli ? [{ ad: 'İlaçlı', deger: sutYaz(r.ilacli) }] : []), ...(r.dokulen ? [{ ad: 'Dökülen', deger: sutYaz(r.dokulen) }] : [])];
      let ek = '';
      if (q.kiyas) {
        const B = oncekiDonem(A), o = sutRaporu(v.sut, [], B).toplam;
        if (!o.gun) eksik.push(`Önceki dönemde (${donemTarih(kisa(B))}) süt kaydı yok; karşılaştırma yapılamadı.`);
        else { const oo = r1(o.toplam / o.gun); S.push({ ad: 'Karşılaştırılan dönem, günlük ortalama', deger: sutYaz(oo), not: donemTarih(kisa(B)) }, { ad: 'Karşılaştırılan dönem, toplam', deger: sutYaz(o.toplam), not: `kaydı olan ${o.gun} gün` }); ek = ` Karşılaştırılan döneme (${donemTarih(kisa(B))}) göre günlük ortalama ${sutYaz(r1(Math.abs(ort - oo)))} ${ort >= oo ? 'fazla' : 'az'}${degisim(ort, oo)}.`;
          if (o.gun < gunSayi(B)) eksik.push(`Önceki dönemin ${gunSayi(B)} gününün ${o.gun} gününde kayıt var.`); }
      }
      return tamam((q.ortalama ? `${D.ad}: günde ortalama ${sutYaz(ort)} süt.` : q.kiyas ? `${D.ad}: kaydı olan ${r.gun} günde toplam ${sutYaz(r.toplam)}, günde ortalama ${sutYaz(ort)} süt.` : `${D.ad}: toplam ${sutYaz(r.toplam)} süt.`) + ek, S, `${donemNot} Süt ekranındaki günlük kayıtlar toplandı.`, EKRAN.sut);
    }
    case 'inekSut': case 'enCokSut': case 'enAzSut': {
      sinir('hayvan süt ölçümü');
      if (A.bas < addDays(T, -INEK_SUT_GUN)) eksik.push(`İnek inek ölçümler telefonda son ${INEK_SUT_GUN} gün için var; daha eskisi hesaba girmedi.`);
      const { satirlar } = inekSutRaporu(v.inekSut, A), H = new Map(v.hayvanlar.map((a) => [a.id, a]));
      if (q.konu === 'inekSut') {
        const a = H.get(q.hayvanId!)!, s = satirlar.find((x) => x.hayvanId === a.id);
        if (!s) return yok(`${adi(a)} için ${D.ad} süt ölçümü yok.`, { ad: adi(a), yol: '/hayvanlar/' + a.id });
        const B = oncekiDonem(A), once = q.kiyas ? inekSutRaporu(v.inekSut, B).satirlar.find((x) => x.hayvanId === a.id)?.ort ?? null : null;
        if (q.kiyas && once === null) eksik.push('Önceki dönemde ölçüm olmadığı için karşılaştırma yapılamadı.');
        return tamam(`${adi(a)}: ${D.ad} ölçülen ${s.gun} günde toplam ${sutYaz(s.toplam)}, günde ortalama ${sutYaz(s.ort)}.${once !== null ? ` Karşılaştırılan dönemde (${donemTarih(kisa(B))}) günde ${sutYaz(once)} idi${degisim(s.ort, once)}.` : ''}`,
          [{ ad: 'Ölçülen toplam', deger: sutYaz(s.toplam) }, { ad: 'Ölçülen gün', deger: nf(s.gun) }, { ad: 'En yüksek gün', deger: sutYaz(s.enYuksek) }, ...(s.ilacli ? [{ ad: 'İlaçlı', deger: sutYaz(s.ilacli) }] : [])], `${donemNot} Yalnız bu hayvanın ölçülen sağımları kullanıldı.`, { ad: adi(a), yol: '/hayvanlar/' + a.id });
      }
      const L = satirlar.filter((x) => H.get(x.hayvanId)?.yasam === 'Aktif').sort((x, y) => (q.konu === 'enAzSut' ? x.ort - y.ort : y.ort - x.ort) || x.hayvanId.localeCompare(y.hayvanId));
      if (!L.length) return yok(`${D.ad} için inek inek süt ölçümü yok.`, EKRAN.sut, v.isletme.ayar.sutTakip === 'tank' ? 'Sütü tank toplamı olarak giriyorsunuz; hangi ineğin ne verdiği kayıtta yok.' : donemNot);
      const sagmal = aktif.filter((a) => grupta(a, 'sagmal', T) && !L.some((x) => x.hayvanId === a.id)).length;
      if (sagmal) eksik.push(`${sagmal} sağmal ineğin bu dönemde ölçümü yok; sıralamaya girmedi.`);
      const n = Math.min(q.adet ?? 5, L.length);
      if (q.adet && q.adet > L.length) eksik.push(`${q.adet} inek istediniz; ölçümü olan ${L.length} inek var.`);
      const S = L.slice(0, n);
      // Sınırda eşitlik varsa "ilk 5" rastgele seçilmiş olmasın
      const esit = L.slice(n).filter((x) => x.ort === S[n - 1].ort).length;
      if (esit) eksik.push(`Son sıradakiyle aynı ortalamada ${esit} inek daha var.`);
      return tamam(`${D.ad}: günlük ortalamaya göre en ${q.konu === 'enAzSut' ? 'az' : 'çok'} süt veren ${n === 1 ? 'inek ' : `${n} inek. İlk sırada `}${adi(H.get(S[0].hayvanId)!)}.`,
        S.map((s) => satir(H.get(s.hayvanId)!, `${sutYaz(s.ort)}/gün`, `${s.gun} gün ölçüldü`)), `${donemNot} Her ineğin ölçülen günlerinin ortalaması alındı; ölçülmeyen gün sıfır sayılmadı.`, EKRAN.sut);
    }
    case 'sutDagilim': {
      sinir('süt günü');
      const r = sutRaporu(v.sut, [], A).toplam, n = gunSayi(A);
      if (!r.gun) return yok(`${D.ad} için süt kaydı yok.`, EKRAN.sut);
      if (r.gun < n) eksik.push(`${n} günün ${r.gun} gününde süt kaydı var; kaydı olmayan günler katılmadı.`);
      // İnek ölçümünde ilaçlı yazılıp günlük kayda işlenmemiş süt satıştan düşülmüştür (kaynak.ts); burada ilaçlıya eklenir
      const fark = r1(Object.entries(v.sut).reduce((t, [g, x]) => t + (x && g >= D.bas && g <= D.bit ? x.fark ?? 0 : 0), 0));
      const K: [string, number][] = [['Satışa ayrılan', r.satilan], ['Buzağıya verilen', r.buzagi], ['Evde kullanılan veya elden verilen', r.harici], ['İlaçlı', r1(r.ilacli + fark)], ['Dökülen', r.dokulen]], kalan = r1(r.toplam - K.reduce((t, x) => t + x[1], 0));
      if (kalan < -0.05) eksik.push(`Yazılan ayrımların toplamı sağılan sütten ${sutYaz(-kalan)} fazla; o günlerin kaydını kontrol edin.`);
      return tamam(`${D.ad}: sağılan süt ${sutYaz(r.toplam)}; ${K.map(([a, l]) => `${a.toLocaleLowerCase('tr-TR')} ${sutYaz(l)}`).filter((_, i) => i === 0 || K[i][1] > 0).join(', ')}.`, [...K, ...(kalan > 0.05 ? [['Nereye ayrıldığı yazılmamış', kalan] as [string, number]] : [])].map(([ad, l]) => ({ ad, deger: sutYaz(l), pay: r.toplam ? Math.max(0, l) / r.toplam : 0 })), `${donemNot} Günlük süt kayıtlarındaki ayrımlar toplandı. Satışa ayrılan süt, kooperatifin kabul ettiği süt demek değildir.`, EKRAN.sut);
    }
    case 'sutSatis': {
      sinir('süt teslimatı');
      const hesap = (X: Aralik) => { const L = v.teslimatlar.filter((t) => t.d >= X.bas && t.d <= sonAn(X.bit)); return { n: L.length, litre: r1(L.reduce((x, t) => x + t.kabulKg, 0)), tutar: r2(L.reduce((x, t) => x + t.tutar, 0)) }; };
      const x = hesap(A), para = v.isletme.rol !== 'personel';
      if (!x.n) return yok(`${D.ad} için süt teslimatı kaydı yok.`, EKRAN.sut);
      let ek = '';
      if (q.kiyas) { const B = oncekiDonem(A), o = hesap(B); if (!o.n) eksik.push('Önceki dönemde teslimat kaydı yok; karşılaştırma yapılamadı.'); else { ek = ` Karşılaştırılan dönemde (${donemTarih(kisa(B))}) ${sutYaz(o.litre)} idi${degisim(x.litre, o.litre)}${para ? `, tutarı ${tl(o.tutar, 0)} idi${degisim(x.tutar, o.tutar)}` : ''}.`; if (gunSayi(B) !== gunSayi(A)) eksik.push(`Dönemlerin uzunluğu farklı: ${gunSayi(A)} gün ve ${gunSayi(B)} gün.`); } }
      return tamam(`${D.ad}: kabul edilen süt ${sutYaz(x.litre)}${para ? `, tutarı ${tl(x.tutar, 0)}` : ''}.${ek}`, [{ ad: 'Teslimat', deger: nf(x.n) }], `${donemNot} Süt teslimatı kayıtlarındaki kabul edilen litreler toplandı.`, EKRAN.sut);
    }
    case 'sutDusen': {
      const r = sutDususleri(v.inekSut, v.hayvanlar, v.isletme.ayar, T);
      if (v.isletme.ayar.sutTakip !== 'hayvan') return yok('Hangi ineğin sütünün düştüğü bilinmiyor.', EKRAN.sut, 'Sütü tank toplamı olarak giriyorsunuz; inek inek ölçüm yok.');
      const bas = r.suru ? suruYazi(r.suru) + ' ' : '';
      return tamam(bas + (r.inekler.length ? `Sütü belirgin düşen ${r.inekler.length} inek var.` : r.suru ? '' : 'Son ölçümlerde sütü belirgin düşen inek görünmüyor.'), r.inekler.map((d) => satir(d.a, sutYaz(d.son), dususYazi(d))),
        `Her inek kendi son ölçümleriyle karşılaştırıldı; en az %20 ve 2 litre düşenler sayıldı. Yeterli ölçümü olmayan, ilaç kullanan ve kuruya yaklaşan inekler listeye girmez.${r.inekler.length ? ' ' + DUSUS_BAK : ''}`, EKRAN.sut);
    }
    case 'asi': case 'kuruya': case 'gebelikKontrol': case 'kizginlik': case 'tohumTarihi': case 'sutFiyat': case 'agirlik': return ekCevap(q, v, T, { grupta, aktif, suz, tamam, yok, satir, adi, eksik });
    case 'isler': {
      const isYer = { ad: 'Görevler', yol: '/gorevler' };
      if (!v.hatirlatmalar) return yok('Hatırlatmalar hazır değil.', isYer, '');
      // Günü gelen ve geçen işler önce ve ayrı söylenir; gelecek iş "bugün" diye gösterilmez
      const hepsi = vadeyeAyir(v.hatirlatmalar, T), V = (x: Vade) => hepsi.filter((h) => vadesi(h.vade, T) === x), G = V('geciken'), B = V('bugun'), Y = V('yaklasan'), bakilan = 'Doğum, ilaç, aşı, yem, küpe ve üreme kayıtlarına bakıldı. Kaydı girilmemiş iş burada görünmez.';
      const H = q.vade === 'geciken' ? G : q.vade === 'yaklasan' ? Y : G.length + B.length ? [...G, ...B] : Y, r = bugununIsleri(H, 3, T);
      if (!H.length) return tamam(q.vade === 'geciken' ? 'Günü geçmiş hatırlatma yok.' : q.vade === 'yaklasan' ? 'Yaklaşan hatırlatma yok.' : 'Bugün için kayıtlardan çıkan bekleyen iş yok.', [], bakilan, isYer);
      if (r.kalan) eksik.push(`Bunların dışında ${r.kalan} hatırlatma daha var; Görevler ekranında duruyor.`);
      if (!q.vade && H !== Y && Y.length) { const acil = bugununIsleri(Y.filter((h) => h.oncelik === 'acil'), 1, T).isler[0]; eksik.push(`Günü daha gelmemiş ${Y.length} iş ayrıca var${acil ? `; en önemlisi: ${acil.baslik} (${fmtD(acil.vade)})` : ''}. "Yaklaşan işlerim neler" diye sorabilirsiniz.`); }
      eksik.push('Kişilere verilmiş görevler buraya katılmadı; onlar da Görevler ekranında.');
      return tamam(`${q.vade === 'geciken' ? `Günü geçmiş ${G.length} hatırlatma var` : q.vade === 'yaklasan' ? `Yaklaşan ${Y.length} hatırlatma var` : H !== Y ? `Günü gelmiş ${H.length} hatırlatma var${G.length ? `: ${[B.length && `${B.length} bugünün`, `${G.length} günü geçmiş`].filter(Boolean).join(', ')}` : ''}` : `Bugün günü gelmiş iş yok; yaklaşan ${Y.length} hatırlatma var`}. İlk sırada: ${r.isler[0].baslik}.`,
        r.isler.flatMap((i, n) => [{ ad: `${n + 1}. ${i.baslik}`, deger: fmtD(i.vade), not: i.neden, hedef: i.ayrinti.length === 1 ? i.hedef : isYer.yol }, ...(i.ayrinti.length > 1 ? i.ayrinti.slice(0, 5).map((x) => ({ ad: x.ad, deger: fmtD(x.vade), hedef: x.hedef, alt: true })) : []), ...(i.ayrinti.length > 5 ? [{ ad: `ve ${i.ayrinti.length - 5} tane daha`, deger: '', hedef: isYer.yol, alt: true }] : [])]),
        'Uygulamadaki hatırlatmalar sıralandı: önce acil olanlar, sonra can ve gıda güvenliği, yemsiz kalma, yasal süreler ve üreme. Aynı iş birden çok hayvandaysa tek satırda toplandı.', isYer);
    }
    case 'teslim': {
      sinir('süt günü', 'süt teslimatı');
      if (A.bas >= T) return yok('Bugün tamamlanmadığı için teslim karşılaştırması yapılamaz.', EKRAN.sut, 'Karşılaştırma dün biten en az 7 günlük dönem için yapılır. Örnek: "son 30 gün süt teslimatım tam mı".');
      // Bugün tamamlanmadığı için dün biten dönem alınır
      const B = A.bit >= T ? { bas: A.bas, bit: addDays(T, -1) } : A, r = teslimKarsilastir(v.sut, v.teslimatlar, B.bas, B.bit, v.isletme.ayar.sagimSayisi ?? 2), y = `${fmtD(B.bas)} – ${fmtD(B.bit)}`;
      const S: CevapSatir[] = [{ ad: 'Çiftlikte satışa ayrılan', deger: sutYaz(r.ayrilan), not: `${r.gun} günün ${r.kayitGun} gününde kayıt var${r.yarimGun ? `; ${r.yarimGun} günde tek sağım yazılmış` : ''}` }, { ad: 'Teslimatta kabul edilen', deger: sutYaz(r.kabul), not: `${r.teslimSayi} teslimat` }, { ad: 'Fark', deger: isaretli(r.fark) },
        ...(r.kabulEdilmeyen ? [{ ad: 'Teslimatta kabul edilmeyen', deger: sutYaz(r.kabulEdilmeyen), not: 'ret veya eksik kabul olarak yazılmış' }] : [])];
      const nas = `${y}. İki kayıt yan yana kondu; bağımsız üçüncü bir ölçüm yoktur, bu yüzden hangi kaydın yanlış olduğu söylenemez. Süt tankta bekleyebildiği için bir günlük süt (${sutYaz(r.pay)}) kadar fark olağan sayıldı.`;
      if (r.durum === 'yetersiz') return { ...yok(r.teslimSayi ? 'Karşılaştırma için en az 7 gün ve günlerin çoğunda süt kaydı gerekir.' : 'Bu dönemde süt teslimatı kaydı yok.', EKRAN.sut, nas), satirlar: r.teslimSayi ? S : [] };
      if (r.durum === 'kayitsiz') { eksik.push(`${[r.gun - r.kayitGun && `${r.gun - r.kayitGun} günün çiftlik süt kaydı yok`, r.yarimGun && `${r.yarimGun} günde yalnız bir sağım yazılmış`].filter(Boolean).join(', ')}. Aradaki fark yalnız bu günlerden gelebilir; önce o günleri tamamlayın.`); return tamam('Kayıtlar karşılaştırmaya yetmiyor: çiftlikte eksik yazılmış günler var.', S, nas, EKRAN.sut); }
      if (r.durum !== 'yakin') eksik.push('Olası sebepler: ölçü farkı, tankta kalan süt, kaydedilmemiş ev veya buzağı sütü, eksik ya da hatalı giriş. Önce bu günlerin kayıtlarını kooperatifle karşılaştırın.');
      return tamam(r.durum === 'yakin' ? `İki kayıt birbirine yakın: fark ${sutYaz(Math.abs(r.fark))}, bir günlük süt kadar veya daha az.` : `Kabul edilen süt, çiftlikte satışa ayrılandan ${sutYaz(Math.abs(r.fark))} ${r.durum === 'eksik' ? 'az' : 'fazla'}${degisimYuzde(r.fark, r.ayrilan)}.`, S, nas, EKRAN.sut);
    }
    case 'sutNeden': {
      const gun = nedenGun(D, T) ?? 7, S = sutNeden({ ...v, sagimSayisi: v.isletme.ayar.sagimSayisi ?? 2 }, gun, T);
      const ne = `${fmtD(S.once.bas)} – ${fmtD(S.once.bit)} ile ${fmtD(S.sonra.bas)} – ${fmtD(S.sonra.bit)} karşılaştırıldı. Bugün tamamlanmadığı için katılmadı.`;
      if (S.durum === 'yetersiz') return yok(S.sebep!, EKRAN.sut, ne);
      eksik.push(...S.notlar); sinir('süt günü');
      const K = [...S.uretim, ...(q.uretim ? [] : S.ayrilan)].sort((a, b) => Math.abs(b.litre) - Math.abs(a.litre)), enb = Math.max(1, ...K.map((k) => Math.abs(k.litre))), L: CevapSatir[] = [];
      for (const k of K) {
        L.push({ ad: k.ad, deger: isaretli(k.litre), pay: k.litre / enb, ...(k.gunluk ? { not: `günde ${sutYaz(k.gunluk[0])} → ${sutYaz(k.gunluk[1])}` } : {}) });
        for (const i of [...(k.inekler ?? [])].sort((a, b) => Math.abs(b.litre) - Math.abs(a.litre)).filter((x) => Math.abs(x.litre) >= 0.5).slice(0, 3)) L.push({ ad: i.ad, deger: isaretli(i.litre), not: i.neden ?? `günde ${nf(i.once, 1)} → ${nf(i.sonra, 1)} L`, hedef: '/hayvanlar/' + i.id, alt: true });
      }
      if (!S.uretim.length && S.uretimFark) L.unshift({ ad: 'Üretim', deger: isaretli(S.uretimFark), pay: S.uretimFark / Math.max(enb, Math.abs(S.uretimFark)) });
      const bekle = S.beklenen !== undefined && S.beklenen < -0.4 ? ` Aynı ineklerde doğumdan sonra gün ilerledikçe zaten yaklaşık ${sutYaz(-S.beklenen)} azalma beklenir (tahmin).` : '';
      return { ...tamam(nedenYazi(S, q.uretim), L, `Günlük ortalamalar: üretim ${sutYaz(S.once.uretim)} → ${sutYaz(S.sonra.uretim)}, satışa ayrılan ${sutYaz(S.once.satilan)} → ${sutYaz(S.sonra.satilan)}. ${ne} Kalemlerin toplamı ${q.uretim ? 'sağılan sütteki' : 'satışa ayrılan sütteki'} farka eşittir.${bekle}`, EKRAN.sut),
        olaylar: S.olaylar.slice(-10).reverse().map((o) => ({ ad: o.ad, deger: fmtD(o.tarih), ...(o.hayvanId ? { hedef: '/hayvanlar/' + o.hayvanId } : {}) })) };
    }
    case 'sayi': {
      const g = q.grup ?? 'hepsi', L = aktif.filter((a) => grupta(a, g, T) && (!q.grup2 || grupta(a, q.grup2, T))), ne = q.grup2 ? `${g === 'tedavi' ? 'tedavide görünen' : GRUP_AD[g].split(' ')[0]} ${GRUP_AD[q.grup2]}` : GRUP_AD[g];
      const S = g !== 'hepsi' ? L.map((a) => satir(a, yasStr(a.dob, T))) : (['inek', 'duve', 'tosun', 'dana', 'buzagi'] as Grup[]).map((x) => ({ ad: GRUP_AD[x][0].toLocaleUpperCase('tr-TR') + GRUP_AD[x].slice(1), deger: nf(aktif.filter((a) => grupta(a, x, T)).length) }));
      return tamam(`Sürüde ${nf(L.length)} ${ne} var.`, S, `${g === 'tedavi' ? 'Sağlık durumu "Tedavide" olanlar sayıldı; kayda girilmemiş hastalık burada görünmez. ' : ''}Bugün (${fmtD(T)}) sürüde görünen hayvanlar sayıldı; satılan, kesilen ve ölenler sayılmadı.`, EKRAN.hayvan);
    }
    case 'gebeler': case 'dogumYaklasan': {
      const hepsi = q.hayvanId ? ureme().gebe : suz(ureme().gebe);
      if (q.hayvanId) {
        const a = v.hayvanlar.find((x) => x.id === q.hayvanId)!, g = hepsi.find((x) => x.a.id === a.id), h = { ad: adi(a), yol: '/hayvanlar/' + a.id };
        if (q.grup && q.grup !== 'hepsi' && !grupta(a, q.grup, T)) eksik.push(`${adi(a)} kayıtta ${GRUP_AD[q.grup]} olarak görünmüyor.`);
        return g ? tamam(`${adi(a)} için beklenen doğum: ${fmtD(g.u.dogum)}${g.u.kalan >= 0 ? ` (${g.u.kalan} gün sonra)` : ` (${-g.u.kalan} gün geçti)`}.`, [], `Kayıtlı tohumlama tarihine ${UREME_AYAR.gebelik} gün eklendi; doğum birkaç gün önce veya sonra olabilir.`, h) : yok(`${adi(a)} kayıtta gebe görünmüyor.`, h, 'Gebelik kaydına bakıldı.');
      }
      const son = q.sonGun ? new Date(q.sonGun + 'T00:00') : addDays(T, 30), ne = q.sonGun ? `${fmtD(son)} gününe kadar` : 'Önümüzdeki 30 günde';
      const L = q.konu === 'gebeler' ? hepsi : hepsi.filter((x) => x.u.dogum <= son);
      return tamam(q.konu === 'gebeler' ? (L.length ? `Kayıtta gebe görünen ${L.length} hayvan var.` : 'Kayıtta gebe görünen hayvan yok.') : L.length ? `${ne} doğurması beklenen ${L.length} hayvan var. ${L.length > 1 ? 'En yakını' : 'Beklenen tarih'}: ${L.length > 1 ? `${adi(L[0].a)}, ` : ''}${fmtD(L[0].u.dogum)}.` : `${ne} beklenen doğum yok.`,
        L.map((x) => satir(x.a, fmtD(x.u.dogum), x.u.kalan >= 0 ? `${x.u.kalan} gün kaldı` : `beklenen tarih ${-x.u.kalan} gün geçti`)), `Gebeliği kayıtlı hayvanlar alındı; tohumlama tarihine ${UREME_AYAR.gebelik} gün eklendi. Kontrolü yapılmamış tohumlamalar sayılmadı.`, EKRAN.ureme);
    }
    case 'boslar': {
      const L = suz(ureme().bos);
      return tamam(L.length ? `Kayıtta boş görünen ${L.length} hayvan var.` : 'Kayıtta boş görünen hayvan yok.', L.map((x) => satir(x.a, x.u.bosBilinmiyor ? 'süre bilinmiyor' : `${nf(x.u.bos)} gündür boş`)), 'Gebe, tohumlanmış, doğum sonrası dinlenen ve yaşı gelmemiş hayvanlar sayılmadı.', EKRAN.ureme);
    }
    case 'bekleme': {
      const L = suz(aktif.filter((a) => beklemeAktif(a, T) || etBeklemeAktif(a, T)).map((a) => ({ a }))).map((x) => x.a);
      return tamam(L.length ? `İlaç bekleme süresinde ${L.length} hayvan var.` : 'İlaç bekleme süresinde hayvan görünmüyor.', L.map((a) => satir(a, beklemeAktif(a, T) ? `süt: ${beklemeKalanYazi(a.bekleme!.sut, T)}` : `et: ${beklemeKalanYazi(a.bekleme!.et!, T)}`, beklemeAktif(a, T) && etBeklemeAktif(a, T) ? `et: ${beklemeKalanYazi(a.bekleme!.et!, T)}` : undefined)),
        'Girilen tedavi kayıtlarındaki bekleme süreleri kullanıldı. Kaydı girilmemiş ilaç burada görünmez; emin değilseniz veterinere sorun.', EKRAN.saglik);
    }
    case 'yemStok': case 'yemYeter': {
      const L = q.yemId ? v.yemler.filter((y) => y.id === q.yemId) : v.yemler;
      if (!L.length) return yok('Kayıtlı yem yok.', EKRAN.yem, '');
      const { gunluk } = grupTuketimi(v.hayvanlar, v.rasyon, v.isletme.ayar.yemTakip === 'hayvan' ? v.hayvanRasyon : undefined);
      const X = L.map((y) => ({ y, t: stokTahmini(y.kg, gunluk[y.id] ?? 0, undefined, T) })).sort((p, r) => (p.t.yok ? 1e9 : p.t.kalanGun) - (r.t.yok ? 1e9 : r.t.kalanGun));
      const rasyonsuz = X.filter((x) => x.t.yok && x.y.kg > 0).length;
      if (rasyonsuz) eksik.push(`${rasyonsuz} yem hiçbir rasyonda yok; kaç gün yeteceği hesaplanamadı.`);
      const S = X.filter((x) => q.yemId || x.y.kg > 0 || !x.t.yok).map((x) => ({ ad: x.y.ad, deger: `${nf(r1(x.y.kg), x.y.kg % 1 ? 1 : 0)} kg`, ...(x.t.yok ? {} : { not: `yaklaşık ${nf(Math.floor(x.t.kalanGun))} gün yeter (günde ${nf(r1(x.t.gunluk), 1)} kg)` }) }));
      const ilk = X.find((x) => !x.t.yok), nas = 'Stok, bugünkü rasyonlara ve hayvan sayısına bölündü. Sayım yapılmadıysa depodaki gerçek miktar farklı olabilir.';
      if (!S.length) return yok('Depoda yem görünmüyor.', EKRAN.yem, nas);
      const tek = q.yemId ? X[0] : null;
      return tamam(tek ? `${tek.y.ad}: ${S[0].deger} var${S[0].not ? `, ${S[0].not}` : ''}.` : ilk && !ilk.t.yok ? `İlk bitecek yem: ${ilk.y.ad}, yaklaşık ${nf(Math.floor(ilk.t.kalanGun))} gün sonra.` : `Depoda ${S.length} çeşit yem var.`, tek ? [] : S, nas, EKRAN.yem);
    }
    case 'gelir': case 'gider': case 'kar': case 'yemGider': {
      sinir('gelir-gider kaydı', 'kooperatif hareketi', 'yem hareketi', 'süt teslimatı');
      const hepsi = ggListesi(v), o = ggOzet(aralikta(hepsi, A.bas, sonAn(A.bit)));
      const al = (x: typeof o) => (q.konu === 'gelir' ? x.gelir : q.konu === 'gider' ? x.gider : q.konu === 'kar' ? x.net : r2(x.giderK.find(([k]) => k === 'Yem')?.[1] ?? 0));
      if (!o.gelirK.length && !o.giderK.length) return yok(`${D.ad} için gelir veya gider kaydı yok.`, EKRAN.finans);
      const n = al(o), kal = (L: [string, number][]) => L.map(([ad, t]) => ({ ad, deger: tl(t, 0) }));
      if (q.konu === 'kar' && !o.gelirK.length) eksik.push('Bu dönemde hiç gelir kaydı yok.');
      if (q.konu === 'kar' && !o.giderK.length) eksik.push('Bu dönemde hiç gider kaydı yok.');
      if (q.konu !== 'gelir' && !o.giderK.some(([k]) => k !== 'Yem')) eksik.push('Bu dönemde yem dışında gider girilmemiş.');
      let ek = '';
      if (q.kiyas) { const B = oncekiDonem(A), p = ggOzet(aralikta(hepsi, B.bas, sonAn(B.bit))); if (!p.gelirK.length && !p.giderK.length) eksik.push('Önceki dönemde kayıt yok; karşılaştırma yapılamadı.'); else ek = ` Karşılaştırılan dönemde (${donemTarih(kisa(B))}) ${tl(al(p), 0)} idi.`; if (gunSayi(B) !== gunSayi(A)) eksik.push(`Dönemlerin uzunluğu farklı: ${gunSayi(A)} gün ve ${gunSayi(B)} gün. Toplamlar doğrudan karşılaştırılmamalı.`); }
      const AD = { gelir: 'gelir', gider: 'gider', yemGider: 'yem gideri' };
      return tamam((q.konu === 'kar' ? `${D.ad}: gelir eksi gider ${tl(n, 0)}${n < 0 ? ' (gider fazla)' : ''}.` : `${D.ad}: ${AD[q.konu]} ${tl(n, 0)}.`) + ek,
        q.konu === 'kar' ? [{ ad: 'Gelir', deger: tl(o.gelir, 0) }, { ad: 'Gider', deger: tl(o.gider, 0) }] : q.konu === 'gelir' ? kal(o.gelirK) : q.konu === 'gider' ? kal(o.giderK) : [],
        `${donemNot} Gelir-gider ekranındaki kalemler toplandı (süt, yem, tohumlama, ilaç, hayvan alım satımı ve elle girilenler). Yem, tüketildiğinde değil alındığında gider sayılır.`, EKRAN.finans);
    }
    case 'sutSagim': {
      sinir('süt günü');
      const o = q.ogun!, OG = o === 'sabah' ? 'sabah' : 'akşam', n = gunSayi(A), G: { d: Date; l: number }[] = []; let ayrisiz = 0;
      for (let d = A.bas; d <= A.bit; d = addDays(d, 1)) { const s = v.sut[isoD(d)]; if (!s) continue; const l = s[o]; if (l != null) G.push({ d, l }); else ayrisiz++; }
      const nas = `${donemNot} Süt ekranına girilen ${OG} sağımı kayıtları toplandı.`;
      if (ayrisiz) eksik.push(`${ayrisiz} günün sütü ${OG} sağımı ayrılmadan yazılmış; toplama katılmadı.`);
      if (!G.length) return yok(`${D.ad} için ${OG} sağımı kaydı yok.`, EKRAN.sut, nas);
      if (G.length + ayrisiz < n) eksik.push(`${n} günün ${n - G.length - ayrisiz} gününde süt kaydı yok; sıfır sayılmadı.`);
      const top = r1(G.reduce((t, x) => t + x.l, 0)), ort = r1(top / G.length);
      return tamam(n === 1 ? `${D.ad} ${OG} sağımı: ${sutYaz(top)} süt.` : q.ortalama ? `${D.ad}, ${OG} sağımı: günde ortalama ${sutYaz(ort)} süt.` : `${D.ad}, ${OG} sağımı: ${G.length} günde toplam ${sutYaz(top)} süt.`,
        n === 1 ? [] : [{ ad: 'Toplam', deger: sutYaz(top) }, { ad: 'Günlük ortalama', deger: sutYaz(ort), not: `kaydı olan ${G.length} gün` }], nas, EKRAN.sut);
    }
    case 'giderKalem': {
      sinir('gelir-gider kaydı', 'yem hareketi');
      const hepsi = ggListesi(v), al = (x: Aralik) => kalemDokum(aralikta(hepsi, x.bas, sonAn(x.bit)), q.kalem!), o = al(A), nas = `${donemNot} Gelir-gider ekranında ${q.kalem} kalemine yazılan giderler toplandı.`;
      eksik.push(...o.eksik);
      if (!o.sayi) return yok(`${D.ad} için ${q.kalem} kaleminde gider kaydı yok.`, EKRAN.finans, nas);
      let ek = '';
      if (q.kiyas) { const B = oncekiDonem(A), p = al(B); if (!p.sayi) eksik.push('Önceki dönemde bu kalemde kayıt yok; karşılaştırma yapılamadı.'); else ek = ` Karşılaştırılan dönemde (${donemTarih(kisa(B))}) ${tl(p.toplam, 0)} idi.`; if (gunSayi(B) !== gunSayi(A)) eksik.push(`Dönemlerin uzunluğu farklı: ${gunSayi(A)} gün ve ${gunSayi(B)} gün. Toplamlar doğrudan karşılaştırılmamalı.`); }
      return tamam(`${D.ad}: ${q.kalem} gideri ${tl(o.toplam, 0)}.` + ek, o.satirlar, nas, EKRAN.finans);
    }
    case 'koopBakiye': {
      sinir('kooperatif hareketi');
      if (!v.koop.length) return yok('Kooperatif hesabında hareket yok.', EKRAN.koop, '');
      const b = bakiye(v.koop), son = v.koop.reduce((x, h) => (h.d > x ? h.d : x), v.koop[0].d);
      return tamam(b > 0 ? `Kooperatiften ${tl(b)} alacağınız görünüyor.` : b < 0 ? `Kooperatife ${tl(-b)} borcunuz görünüyor.` : 'Kooperatifle hesabınız sıfır görünüyor.', [], `Kayıtlı bütün hareketler toplandı; son hareket ${fmtD(son)}. Kooperatifin kendi hesabıyla karşılaştırın.`, EKRAN.koop);
    }
    case 'dogum': {
      sinir('hayvan');
      const L = v.hayvanlar.filter((a) => a.dob >= A.bas && a.dob <= sonAn(A.bit) && isletmedeDogdu(a));
      const belirsiz = L.filter((a) => !a.giris).length;
      if (belirsiz) eksik.push(`${belirsiz === L.length ? 'Bu hayvanların' : `Bunlardan ${belirsiz} hayvanın`} nereden geldiği kartında yazmıyor; raporlardaki gibi işletmede doğmuş sayıldı.`);
      const e = L.filter((a) => a.cins === 'E').length;
      return tamam(L.length ? `${D.ad}: işletmede ${L.length} buzağı doğdu.` : `${D.ad}: doğan buzağı kaydı yok.`, L.length ? [{ ad: 'Dişi', deger: nf(L.length - e) }, { ad: 'Erkek', deger: nf(e) }] : [], `${donemNot} Bu tarihlerde doğmuş ve işletmede kayıtlı buzağılar sayıldı; ölü doğum ve kaydı açılmayan buzağı görünmez.`, EKRAN.ureme);
    }
    case 'olum': case 'satis': {
      sinir('hayvan');
      const y = q.konu === 'olum' ? ['Öldü'] : ['Satıldı'], g = q.grup ?? 'hepsi';
      const L = v.hayvanlar.filter((a) => y.includes(a.yasam) && a.cikis && a.cikis.tarih >= A.bas && a.cikis.tarih <= sonAn(A.bit) && grupta(a, g, a.cikis.tarih)).sort((p, r) => r.cikis!.tarih.getTime() - p.cikis!.tarih.getTime());
      return tamam(L.length ? `${D.ad}: ${L.length} ${GRUP_AD[g]} ${q.konu === 'olum' ? 'öldü' : 'satıldı'}.` : `${D.ad}: ${q.konu === 'olum' ? 'ölen' : 'satılan'} ${GRUP_AD[g]} kaydı yok.`, L.map((a) => satir(a, fmtD(a.cikis!.tarih), a.cikis!.neden)), `${donemNot} Sürüden çıkış kayıtları sayıldı${q.konu === 'satis' ? '; kesilenler ayrıdır' : ''}.`, EKRAN.hayvan);
    }
    case 'hayvan': {
      const a = v.hayvanlar.find((x) => x.id === q.hayvanId)!, u = uremeBilgi(a, T, UREME_AYAR), s = inekSutRaporu(v.inekSut, { bas: addDays(T, -6), bit: T }).satirlar.find((x) => x.hayvanId === a.id);
      const S: CevapSatir[] = [{ ad: 'Yaş', deger: yasStr(a.dob, T) }, { ad: 'Tür', deger: kategori(a, T) + (a.lakt && kategori(a, T) === 'İnek' ? `, ${a.lakt.toLocaleLowerCase('tr-TR')}` : '') }, ...(u ? [{ ad: 'Üreme', deger: u.durum, ...(u.durum === 'Gebe' ? { not: `beklenen doğum ${fmtD(u.dogum)}` } : {}) }] : []),
        ...(a.sonDogum ? [{ ad: 'Son doğum', deger: fmtD(a.sonDogum) }] : []), ...(s ? [{ ad: 'Süt (son 7 gün)', deger: `${sutYaz(s.ort)}/gün`, not: `${s.gun} gün ölçüldü` }] : []), { ad: 'Sağlık kaydı', deger: a.saglik === 'Sağlıklı' ? 'açık tedavi yok' : a.saglik === 'Tedavide' ? 'tedavide' : 'bekleme süresinde' }];
      return tamam(`${adi(a)}: ${yasStr(a.dob, T)}, ${kategori(a, T).toLocaleLowerCase('tr-TR')}${u?.durum === 'Gebe' ? `, gebe; beklenen doğum ${fmtD(u.dogum)}` : a.cins === 'D' && kategori(a, T) !== 'Buzağı' ? ', kayıtta gebe görünmüyor' : ''}.`, S, 'Hayvanın kartındaki kayıtlar.', { ad: adi(a), yol: '/hayvanlar/' + a.id });
    }
  }
}
const sonAn = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59);
const kisa = (A: Aralik): Donem => ({ bas: isoD(A.bas), bit: isoD(A.bit), ad: ayAd(A.bas), sozlu: true });
