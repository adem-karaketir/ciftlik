/** "Çiftliğime sor" cevaplarının ikinci bölümü: aşı, kuruya çıkarma, gebelik kontrolü, kızgınlık, tohumlama tarihi, süt fiyatı, ağırlık. Kurallar cevap.ts ile aynıdır. */
import { addDays, diffDays, fmtD, nf, tl } from '../../lib/format';
import { asiDurumu, uygunMu } from '../asi';
import { besiOzet, YONTEM_AD } from '../besi';
import { fiyatTarihte } from '../fiyat';
import { UREME_AYAR, uremeBilgi, type UremeBilgi } from '../hayvan';
import type { Hayvan } from '../types';
import { EKRAN, type Cevap, type CevapSatir, type CevapVeri } from './cevapTip';
import type { Grup, Sorgu } from './sorgu';

export interface EkArac {
  grupta: (a: Hayvan, g: Grup, T: Date) => boolean; aktif: Hayvan[]; eksik: string[]; suz: <X extends { a: Hayvan }>(L: X[]) => X[]; adi: (a: Hayvan) => string; satir: (a: Hayvan, deger: string, not?: string) => CevapSatir;
  tamam: (sonuc: string, satirlar: CevapSatir[], nasil: string, ekran: Cevap['ekran']) => Cevap; yok: (sonuc: string, ekran: Cevap['ekran'], nasil?: string) => Cevap;
}
type Bilgi<D> = Extract<UremeBilgi, { durum: D }>;
/** "4'ü bugün, 3'ünün günü geçmiş": yaklaşan vade "zamanı gelmiş" sayılmaz (Codex ikinci incelemesi) */
const vadeAyrinti = (K: number[]) => { const b = K.filter((x) => x === 0).length, g = K.filter((x) => x < 0).length; return [b && `bugün ${b}`, g && `günü geçmiş ${g}`].filter(Boolean).join(', '); };
const kala = (g: number) => (g > 0 ? `${g} gün sonra` : g === 0 ? 'bugün' : `${-g} gün geçti`);

export function ekCevap(q: Sorgu, v: CevapVeri, T: Date, { grupta, aktif, eksik, suz, adi, satir, tamam, yok }: EkArac): Cevap {
  const a = q.hayvanId ? v.hayvanlar.find((x) => x.id === q.hayvanId)! : null, kart = a ? { ad: adi(a), yol: '/hayvanlar/' + a.id } : EKRAN.hayvan;
  const olan = <D extends UremeBilgi['durum']>(d: D) => aktif.flatMap((x) => { const u = uremeBilgi(x, T, UREME_AYAR); return u?.durum === d ? [{ a: x, u: u as Bilgi<D> }] : []; });

  switch (q.konu) {
    case 'asi': {
      const tur = (v.asiTurleri ?? []).filter((t) => t.aktif && (!q.asiTurId || t.id === q.asiTurId)), nas = 'Aşı takvimindeki tekrar süreleri ve girilen aşı kayıtları kullanıldı. Hangi aşının gerektiğine veterineriniz karar verir.';
      if (!tur.length) return yok('Aşı takviminde etkin aşı türü yok.', EKRAN.saglik, nas);
      if (a) {
        const L = tur.filter((t) => uygunMu(t, a, T)).map((t) => ({ t, d: asiDurumu(v.asilar ?? [], a, t, T) }));
        if (!L.length) return yok(`${adi(a)} için takvimde uygun aşı türü yok.`, kart, nas);
        const son = L.flatMap((x) => (x.d.sonraki ? [x] : [])).sort((x, y) => x.d.sonraki!.getTime() - y.d.sonraki!.getTime())[0];
        return tamam(son ? `${adi(a)}: sıradaki aşı ${son.t.ad}, ${fmtD(son.d.sonraki!)} (${kala(son.d.kalan!)}).` : `${adi(a)} için tarihi belli sıradaki aşı yok.`,
          L.map(({ t, d }) => ({ ad: t.ad, deger: d.durum === 'yok' ? 'kayıt yok' : d.sonraki ? fmtD(d.sonraki) : 'tekrarı yok', not: d.son ? `son: ${fmtD(d.son.tarih)}${d.kalan !== undefined ? `, ${kala(d.kalan)}` : ''}` : 'yapıldıysa kaydı girilmemiş' })), nas, kart);
      }
      const H = tur.flatMap((t) => aktif.filter((x) => uygunMu(t, x, T)).map((x) => ({ a: x, t, d: asiDurumu(v.asilar ?? [], x, t, T) }))), yakin = (x: typeof H[number]) => x.d.durum === 'gecikti' || x.d.durum === 'yaklasiyor',
        geldi = (x: typeof H[number]) => yakin(x) && (q.vade === 'geciken' ? x.d.kalan! < 0 : q.vade === 'yaklasan' ? x.d.kalan! > 0 : x.d.kalan! <= 0);
      // Süzme, hayvan başına bir kez ve yalnız zamanı gelenler arasında yapılır: "dışında kalan" sayısı da zamanı gelenlerdir
      const uyan = new Set(suz([...new Map(H.filter(geldi).map((x) => [x.a.id, { a: x.a }])).values()]).map((x) => x.a.id)), gelen = H.filter((x) => geldi(x) && uyan.has(x.a.id)).sort((x, y) => x.d.kalan! - y.d.kalan!);
      const L = q.grup && q.grup !== 'hepsi' ? H.filter((x) => grupta(x.a, q.grup!, T)) : H, kayitsiz = new Set(L.filter((x) => x.d.durum === 'yok').map((x) => x.a.id)).size;
      if (kayitsiz) eksik.push(`${kayitsiz} hayvanda en az bir aşı türünün hiç kaydı yok; yapılıp yapılmadığı bilinmiyor, listeye girmedi.`);
      // Bir hayvanın birden çok aşısı olabilir; en erken tarihlisi sayılır
      const ilk = [...new Map([...gelen].reverse().map((x) => [x.a.id, x.d.kalan!])).values()], n = ilk.length, ad = q.asiTurId ? `${tur[0].ad} aşısı` : 'Aşı', S = gelen.map((x) => satir(x.a, fmtD(x.d.sonraki!), `${x.t.ad}, ${kala(x.d.kalan!)}`));
      if (q.vade === 'geciken') return tamam(n ? `${ad} günü geçmiş ${n} hayvan var.` : `Kayıtlara göre ${ad.toLocaleLowerCase('tr-TR')} günü geçmiş hayvan yok.`, S, nas, EKRAN.saglik);
      if (q.vade === 'yaklasan') return tamam(n ? `${ad} zamanı yaklaşan ${n} hayvan var.` : `Kayıtlara göre ${ad.toLocaleLowerCase('tr-TR')} zamanı yaklaşan hayvan yok.`, S, nas, EKRAN.saglik);
      const sirada = new Set(L.filter((x) => yakin(x) && x.d.kalan! > 0 && !uyan.has(x.a.id)).map((x) => x.a.id)).size, ek = sirada ? ` Ayrıca ${sirada} hayvanın zamanı yaklaşıyor.` : '';
      return tamam((n ? `${ad} zamanı gelmiş ${n} hayvan var: ${vadeAyrinti(ilk)}.` : `Kayıtlara göre bugün ${ad.toLocaleLowerCase('tr-TR')} zamanı gelmiş hayvan yok.`) + ek, S, nas, EKRAN.saglik);
    }
    case 'kuruya': {
      const nas = `Beklenen doğumdan ${UREME_AYAR.kuruOnce} gün öncesi alındı. Yalnız gebeliği kayıtlı ve sağmal görünen ineklere bakıldı.`, G = olan('Gebe').filter((x) => x.a.lakt === 'Sağmal').sort((x, y) => x.u.kuru.getTime() - y.u.kuru.getTime());
      if (a) { const x = G.find((y) => y.a.id === a.id); return x ? tamam(`${adi(a)} için kuruya çıkarma günü: ${fmtD(x.u.kuru)} (${kala(diffDays(T, x.u.kuru))}).`, [], nas, kart) : yok(`${adi(a)} kayıtta gebe ve sağmal görünmüyor; kuruya çıkarma günü hesaplanamaz.`, kart, nas); }
      const son = q.sonGun ? new Date(q.sonGun + 'T00:00') : addDays(T, 30), ne = q.sonGun ? `${fmtD(son)} gününe kadar` : 'Önümüzdeki 30 günde', L = G.filter((x) => (q.vade === 'geciken' ? diffDays(T, x.u.kuru) < 0 : x.u.kuru <= son && (q.vade !== 'yaklasan' || diffDays(T, x.u.kuru) >= 0))), gecmis = L.filter((x) => diffDays(T, x.u.kuru) < 0).length;
      if (q.vade === 'geciken') return tamam(L.length ? `Kuruya çıkarma günü geçmiş ${L.length} inek var.` : 'Kayıtlara göre kuruya çıkarma günü geçmiş inek yok.', L.map((x) => satir(x.a, fmtD(x.u.kuru), kala(diffDays(T, x.u.kuru)))), nas, EKRAN.ureme);
      return tamam(L.length ? `${ne} kuruya çıkarılacak ${L.length} inek var.${gecmis ? ` ${gecmis === L.length ? 'Hepsinin' : `${gecmis} tanesinin`} günü geçmiş.` : ''}` : `${ne} kuruya çıkarılacak inek görünmüyor.`, L.map((x) => satir(x.a, fmtD(x.u.kuru), kala(diffDays(T, x.u.kuru)))), nas, EKRAN.ureme);
    }
    case 'gebelikKontrol': {
      const nas = `Tohumlamadan ${UREME_AYAR.kontrolGun} gün sonrası alındı. Sonucu girilen hayvan listeden çıkar.`, B = olan('Tohumlandı').sort((x, y) => x.u.kontrol - y.u.kontrol), yaz = (x: typeof B[number]) => satir(x.a, fmtD(addDays(T, x.u.kontrol)), `tohumlamanın ${x.u.gun}. günü, ${kala(x.u.kontrol)}`);
      if (a) { const x = B.find((y) => y.a.id === a.id); return x ? tamam(`${adi(a)} için gebelik kontrolü günü: ${fmtD(addDays(T, x.u.kontrol))} (${kala(x.u.kontrol)}).`, [], nas, kart) : yok(`${adi(a)} sonucu bekleyen tohumlanmış hayvanlar arasında değil.`, kart, nas); }
      const L = suz(B), D = L.filter((x) => (q.vade === 'geciken' ? x.u.kontrol < 0 : q.vade === 'yaklasan' ? x.u.kontrol > 0 : x.u.kontrol <= 0)), sira = L.filter((x) => x.u.kontrol > 0).length;
      if (!L.length) return tamam('Gebelik kontrolü bekleyen tohumlanmış hayvan yok.', [], nas, EKRAN.ureme);
      if (q.vade) return tamam(`Gebelik kontrolü ${q.vade === 'geciken' ? 'günü geçmiş' : 'zamanı yaklaşan'} ${D.length ? `${D.length} hayvan var` : 'hayvan yok'}.`, D.map(yaz), nas, EKRAN.ureme);
      // Zamanı gelen yoksa sıradakiler listelenir; varsa liste yalnız başlıktaki sayıyı gösterir
      return tamam(D.length ? `Gebelik kontrolü zamanı gelmiş ${D.length} hayvan var: ${vadeAyrinti(D.map((x) => x.u.kontrol))}.${sira ? ` Sırada ${sira} hayvan daha var.` : ''}` : `Bugün kontrol zamanı gelmiş hayvan yok; sırada ${sira} hayvan var.`, (D.length ? D : L).map(yaz), nas, EKRAN.ureme);
    }
    case 'kizginlik': {
      const L = suz([...olan('Tohumlandı').filter((x) => x.u.tekrar).map((x) => ({ a: x.a, not: `tohumlamanın ${x.u.gun}. günü; görülürse gebelik tutmamış olabilir` })), ...olan('Boş').filter((x) => x.u.pencereAcik).map((x) => ({ a: x.a, not: 'son kızgınlık kaydına göre' }))]);
      return tamam(L.length ? `Bugünlerde kızgınlık beklenen ${L.length} hayvan var.` : 'Kayıtlara göre bugünlerde kızgınlık beklenen hayvan yok.', L.map((x) => satir(x.a, 'beklenen dönem', x.not)),
        'Bu, tarihlerden hesaplanan beklentidir; hayvanın kızgın olduğunu göstermez, belirtiye bakın. Kızgınlık kaydı olmayan boş hayvanlar burada görünmez.', EKRAN.ureme);
    }
    case 'tohumTarihi': {
      const u = a!.ureme, nas = 'Hayvanın üreme kaydındaki geçerli tohumlama alındı.';
      if (u?.d !== 'tohum' && u?.d !== 'gebe') return yok(`${adi(a!)} için geçerli bir tohumlama görünmüyor.`, kart, `${nas} Gebelikle sonuçlanmamış eski tohumlamalar hayvanın sayfasındadır.`);
      return tamam(`${adi(a!)}: ${fmtD(u.t)} tarihinde tohumlandı (${diffDays(u.t, T)} gün önce)${u.d === 'gebe' ? '; kayıtta gebe' : '; gebelik sonucu henüz girilmemiş'}.`, [], nas, kart);
    }
    case 'sutFiyat': {
      const G = q.donem.sozlu ? new Date(q.donem.bit + 'T00:00') : T, F = v.fiyatlar?.sut ?? [], p = fiyatTarihte(F, G), son = F.filter((x) => x.d <= G).sort((x, y) => y.d.getTime() - x.d.getTime())[0];
      if (p === null || !son) return yok('Kayıtlı süt fiyatı yok.', { ad: 'Fiyatlar', yol: '/fiyat' }, '');
      return tamam(`${+G < +T ? `${fmtD(G)} günü kayıtlı` : 'Kayıtlı'} süt fiyatı litre başına ${tl(p)}; ${fmtD(son.d)} tarihinden beri geçerli.`, [], `${son.koop ? 'Kooperatifinizin yazdığı fiyat.' : 'Fiyatlar ekranına girilen fiyat.'} Teslimatta farklı fiyat yazıldıysa ödeme ona göredir.`, { ad: 'Fiyatlar', yol: '/fiyat' });
    }
    default: { // agirlik
      const o = besiOzet(v.tartimlar ?? [], a!.id, T);
      if (!o.son) return yok(`${adi(a!)} için tartım kaydı yok.`, kart, 'Ağırlık tahmin edilmez; yalnız girilen tartım söylenir.');
      return tamam(`${adi(a!)}: son tartımı ${nf(o.son.kg, o.son.kg % 1 ? 1 : 0)} kg (${fmtD(o.son.tarih)}).`, o.sonArtis ? [{ ad: 'Günlük artış', deger: `${nf(o.sonArtis.gcaa, 2)} kg`, not: `son iki tartım arası, ${o.sonArtis.gun} gün` }] : [], `${YONTEM_AD[o.son.yontem]}. ${o.gecenGun! > 30 ? `Tartım ${o.gecenGun} gün önce yapılmış; bugünkü ağırlık farklı olabilir.` : 'Bugünkü ağırlık biraz farklı olabilir.'}`, kart);
    }
  }
}
