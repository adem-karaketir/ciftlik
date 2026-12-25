/** Hayvanın hayatı (Sürüm 5.20, Kehribar teması): üreme, tedavi, aşı ve sürüye giriş kayıtları tek listede, yeniden eskiye */
import { addDays, diffDays, fmtDs, today } from '../lib/format';
import { UREME_AYAR, beklemeAktif, beklemeKalanYazi, kategori, uremeBilgi } from './hayvan';
import { metinKupeKisa } from './kupeOku';
import type { Asi } from './asi';
import type { Hayvan, UremeOlay, UremeOlayTuru } from './types';

export const OLAY_AD: Record<UremeOlayTuru, string> = {
  kizginlik: 'Kızgınlık', tohumlama: 'Tohumlama', gebelik_kontrol: 'Gebelik kontrolü', dogum: 'Doğum', yavru_atma: 'Yavru atma',
  kuruya_cikarma: 'Kuruya çıkarma', sutten_kesme: 'Sütten kesme', veteriner_muayene: 'Veteriner muayenesi', dogum_erteleme: 'Doğum ertelendi',
};

export const olayDetay = (o: UremeOlay) => [
  o.olay === 'tohumlama' ? (o.yontem === 'dogal' ? 'Boğa' : 'Suni') + (o.boga ? ' • ' + metinKupeKisa(o.boga) : '') : '',
  o.olay === 'gebelik_kontrol' ? (o.sonuc === 'gebe' ? 'Gebe' : 'Gebe değil') : '', o.olay === 'dogum' && o.sonuc === 'olu_dogum' ? 'Ölü doğum' : '',
  o.olay === 'dogum_erteleme' ? `Henüz doğmadı • ${o.sonuc} gün` : '', o.sonuc === 'tutmadi' ? 'Tutmadı' : '', o.notlar ?? '',
].filter(Boolean).join(' • ');

export type HayatTuru = 'ureme' | 'saglik' | 'diger';
export interface HayatSatiri { k: string; tarih: Date; tur: HayatTuru; baslik: string; alt?: string; gelecek?: boolean }

export function hayatCizgisi(a: Hayvan, asilar: Asi[], T = today()): HayatSatiri[] {
  const L: HayatSatiri[] = [];
  const olaylar = a.olaylar ?? [];
  const ekle = (k: string, tarih: Date, tur: HayatTuru, baslik: string, alt?: string) => L.push({ k, tarih, tur, baslik, alt: alt || undefined });
  const kalan = (d: Date) => { const g = diffDays(T, d); return g > 0 ? `${g} gün kaldı` : g === 0 ? 'Bugün' : `${-g} gün geçti`; };
  if (a.yasam === 'Aktif') {
    // Beklenen işler: günü geçmiş olsa da listenin en üstünde kalır
    const u = uremeBilgi(a, T);
    const bekle = (k: string, d: Date, baslik: string) => L.push({ k, tarih: d, tur: 'ureme', baslik, alt: kalan(d), gelecek: true });
    if (u?.durum === 'Gebe') { bekle('b:dogum', u.dogum, 'Tahmini doğum'); if (a.lakt === 'Sağmal') bekle('b:kuru', u.kuru, 'Kuruya çıkarma'); }
    if (u?.durum === 'Tohumlandı' && a.ureme && 't' in a.ureme) bekle('b:kontrol', addDays(a.ureme.t, UREME_AYAR.kontrolGun), 'Gebelik kontrolü');
  }
  olaylar.forEach((o, i) => ekle('o:' + (o.id ?? i), o.tarih, 'ureme', OLAY_AD[o.olay], olayDetay(o)));
  // Olay kaydı olmayan hayvanda (örnek veri, ilk kurulum) yalnız özet bilinir
  if (a.ureme && 't' in a.ureme && !olaylar.some((o) => o.olay === 'tohumlama')) ekle('z:tohum', a.ureme.t, 'ureme', OLAY_AD.tohumlama, a.ureme.baba ? metinKupeKisa(a.ureme.baba) : '');
  if (a.sonDogum && !olaylar.some((o) => o.olay === 'dogum')) ekle('z:dogum', a.sonDogum, 'ureme', OLAY_AD.dogum);
  (a.tedaviler ?? []).forEach((t) => ekle('t:' + t.id, t.baslangic, 'saglik', t.ilac, [
    t.bitis && t.bitis > t.baslangic ? `${fmtDs(t.bitis)} tarihine kadar` : '', t.sutBitis ? `Süt: ${fmtDs(addDays(t.sutBitis, 1))}'den itibaren` : '',
    t.etBitis ? `Et: ${fmtDs(addDays(t.etBitis, 1))}` : '', t.notlar ?? ''].filter(Boolean).join(' • ')));
  asilar.filter((x) => x.hayvanId === a.id).forEach((x) => ekle('a:' + x.id, x.tarih, 'saglik', x.ad, 'Aşı'));
  if (a.giris === 'Satın alındı' && a.alisTarihi) ekle('d:alis', a.alisTarihi, 'diger', 'Satın alındı');
  if (a.cikis) ekle('d:cikis', a.cikis.tarih, 'diger', a.yasam, a.cikis.neden);
  ekle('d:dogdu', a.dob, 'diger', 'Doğdu', a.dogumTahmini ? 'Tahmini' : '');
  return L.sort((x, z) => Number(!!z.gelecek) - Number(!!x.gelecek) || z.tarih.getTime() - x.tarih.getTime());
}

/** Hayvanın şu anki durumu tek cümleyle */
export function durumCumlesi(a: Hayvan, T = today()): string {
  if (a.yasam !== 'Aktif') return a.yasam + '.';
  const u = uremeBilgi(a, T), k = kategori(a, T);
  const ilac = a.bekleme && beklemeAktif(a, T) ? `İlaçlı, sütü tanka katılmaz (${beklemeKalanYazi(a.bekleme.sut, T)}). ` : '';
  const c = !u ? (k === 'Buzağı' ? (a.sutKesildi ? 'Sütten kesildi.' : 'Süt içiyor.') : a.amac ? `${k}, ${a.amac.toLocaleLowerCase('tr')} için.` : `${k}.`)
    : u.durum === 'Gebe' ? `${a.lakt === 'Kuru' ? 'Gebe ve kuruda.' : 'Gebe.'} ${u.kalan > 0 ? `Doğuma ${u.kalan} gün kaldı.` : 'Doğum günü geldi.'}`
      : u.durum === 'Tohumlandı' ? `Tohumlandı. ${u.kontrol > 0 ? `Gebelik kontrolüne ${u.kontrol} gün var.` : 'Gebelik kontrolünün günü geldi.'}`
        : u.durum === 'Dinlenmede' ? `Doğum sonrası dinleniyor, ${u.kalan} gün kaldı.`
          : u.durum === 'Genç' ? `Tohumlama yaşına ${u.kalan} gün var.`
            : u.sorunlu ? 'Gebe kalmıyor. Veterinere gösterin.' : u.bosBilinmiyor ? 'Boş.' : `${u.bos} gündür boş.`;
  return ilac + c;
}
