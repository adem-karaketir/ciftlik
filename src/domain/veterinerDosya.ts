/**
 * Veteriner dosyası (deneme): bir hayvanın son 90 günü, veteriner gelmeden önce tek sayfada. Yalnız girilmiş kayıtları yazar:
 * teşhis, yorum veya öneri üretmez; para bilgisi içermez. Kayıt yoksa "yok" değil "kayıt yok" yazar. Kendiliğinden hiçbir yere gönderilmez.
 */
import { addDays, diffDays, fmtD, isoD, nf, r1, today, yasStr } from '../lib/format';
import type { Asi } from './asi';
import { YONTEM_AD, type Tartim } from './besi';
import { beklemeAktif, etBeklemeAktif, kategori, uremeBilgi, UREME_AYAR } from './hayvan';
import type { InekSut } from './inekSut';
import { OLAY_AD, SONUC_AD } from './raporTablo';
import type { Hayvan } from './types';

export const DOSYA_GUN = 90;
export interface DosyaBolum { ad: string; satirlar: string[]; /** bölümde kayıt yoksa yazılır */ bos: string }
export interface DosyaVeri { hayvanlar: Hayvan[]; inekSut: InekSut[]; asilar?: Asi[]; tartimlar: Tartim[]; isletme?: { ayar: { sagimSayisi?: 1 | 2 } } }
const SAGIM_AD = { sabah: 'sabah', aksam: 'akşam', tek: 'günlük' } as const;

/** notlar: elle yazılmış notlarda kişi adı veya ücret olabilir; kişi açıkça istemedikçe yazılmaz, kaç not olduğu söylenir */
export function veterinerDosyasi(a: Hayvan, v: DosyaVeri, notlar = false, T = today()): { baslik: string; bolumler: DosyaBolum[]; notSayi: number } {
  const olaylar = (a.olaylar ?? []).filter((o) => o.tarih >= addDays(T, -(DOSYA_GUN - 1)) && o.tarih < addDays(T, 1));
  const bas = addDays(T, -(DOSYA_GUN - 1)), icinde = (d: Date) => d >= bas && d < addDays(T, 1), k = kategori(a, T), u = uremeBilgi(a, T, UREME_AYAR);
  const yeni = <X extends { tarih: Date }>(L: X[]) => [...L].sort((x, y) => y.tarih.getTime() - x.tarih.getTime());
  // Süt: ölçülen günlerin haftalık ortalaması; ölçülmeyen gün sıfır sayılmaz
  const gunluk = new Map<string, number>(), olcum = v.inekSut.filter((x) => x.hayvanId === a.id && x.litre != null && x.tarih >= isoD(bas) && x.tarih <= isoD(T));
  // Bir sağımı eksik gün günlük ortalamaya girmez; "tek" kayıt o günün tamamıdır
  const G = new Map<string, Map<string, number>>(); for (const x of olcum) G.set(x.tarih, (G.get(x.tarih) ?? new Map<string, number>()).set(x.sagim, x.litre!));
  let yarim = 0; for (const [t, m] of G) { if (m.has('tek')) gunluk.set(t, m.get('tek')!); else if (v.isletme?.ayar.sagimSayisi === 1 || (m.has('sabah') && m.has('aksam'))) gunluk.set(t, [...m.values()].reduce((x, y) => x + y, 0)); else yarim++; }
  const haftalar = Array.from({ length: 6 }, (_, i) => { const bit = addDays(T, -7 * i), ilk = addDays(bit, -6), L = [...gunluk].filter(([d]) => d >= isoD(ilk) && d <= isoD(bit)).map(([, l]) => l); return { ilk, bit, n: L.length, ort: L.length ? r1(L.reduce((t, x) => t + x, 0) / L.length) : 0 }; }).filter((h) => h.n);
  const son = olcum.sort((x, y) => (x.tarih < y.tarih ? 1 : -1)).slice(0, 4), ureme = u?.durum === 'Gebe' ? `Gebe; beklenen doğum ${fmtD(u.dogum)}` : u?.durum === 'Tohumlandı' ? `Tohumlandı (${u.gun}. gün), sonuç girilmemiş` : u ? u.durum : '';
  const suren = (a.tedaviler ?? []).filter((t) => icinde(t.baslangic) || (!t.bitis && a.saglik === 'Tedavide') || (t.bitis && t.bitis >= bas) || (t.sutBitis && t.sutBitis >= T) || (t.etBitis && t.etBitis >= T));
  // Sağlık durumu kayıtlı ama tedavi satırı yoksa "tedavi yok" denmez: durum en başa yazılır
  const w = a.bekleme, durum = [
    ...(a.saglik === 'Tedavide' ? ['Şu an tedavide görünüyor'] : []),
    ...(w && (beklemeAktif(a, T) || etBeklemeAktif(a, T)) ? [[`İlaç bekleme süresinde: ${w.ilac || 'ilaç adı girilmemiş'}`, beklemeAktif(a, T) && `süt bekleme sonu ${fmtD(w.sut)}`, w.et && etBeklemeAktif(a, T) && `et bekleme sonu ${fmtD(w.et)}`].filter(Boolean).join(' • ')] : []),
  ];
  const asilar = yeni((v.asilar ?? []).filter((x) => x.hayvanId === a.id)).slice(0, 6), tartimlar = yeni(v.tartimlar.filter((x) => x.hayvanId === a.id && icinde(x.tarih))).slice(0, 4);
  const notSayi = [...suren, ...olaylar, ...asilar, ...tartimlar].filter((x) => x.notlar?.trim()).length;
  return {
    notSayi, baslik: `${a.kupe}${a.isim ? ` • ${a.isim}` : ''}`,
    bolumler: [
      { ad: 'Hayvan', bos: '', satirlar: [[k, a.irk, yasStr(a.dob, T) + (a.dogumTahmini ? ' (tahmini)' : '')].filter(Boolean).join(' • '), ...(a.lakt ? [`Süt durumu: ${a.lakt}`] : []), ...(a.sonDogum ? [`Son doğum: ${fmtD(a.sonDogum)} (${nf(diffDays(a.sonDogum, T))} gün önce)`] : []), ...(ureme ? [`Üreme durumu: ${ureme}`] : [])] },
      { ad: 'İlaç ve tedavi', bos: 'Son 90 günde tedavi kaydı yok.', satirlar: [...durum, ...[...suren].sort((x, y) => y.baslangic.getTime() - x.baslangic.getTime()).map((t) => [`${fmtD(t.baslangic)}${t.bitis ? ` – ${fmtD(t.bitis)}` : ''}: ${t.ilac}`, t.sutBitis && `süt bekleme sonu ${fmtD(t.sutBitis)}`, t.etBitis && `et bekleme sonu ${fmtD(t.etBitis)}`, notlar && t.notlar].filter(Boolean).join(' • ')), ...(durum.length && !suren.length ? ['Ayrıntılı tedavi kaydı girilmemiş.'] : [])] },
      { ad: 'Süt (son 6 hafta)', bos: 'Son 90 günde bu hayvan için süt ölçümü yok.', satirlar: [...haftalar.map((h) => `${fmtD(h.ilk)} – ${fmtD(h.bit)}: günde ortalama ${nf(h.ort, 1)} L (${h.n} gün ölçüldü)`), ...(yarim ? [`Bir sağımı eksik ${yarim} gün ortalamaya katılmadı.`] : []), ...(son.length ? [`Son ölçümler: ${son.map((x) => `${fmtD(new Date(x.tarih + 'T00:00'))} ${SAGIM_AD[x.sagim]} ${nf(x.litre!, 1)} L${x.ilacli ? ' (ilaçlı)' : ''}`).join(', ')}`] : [])] },
      { ad: 'Üreme ve doğum', bos: 'Son 90 günde üreme kaydı yok.', satirlar: yeni(olaylar).map((o) => [`${fmtD(o.tarih)}: ${OLAY_AD[o.olay] ?? o.olay.replace(/_/g, ' ')}`, o.sonuc && (SONUC_AD[o.sonuc] ?? o.sonuc), o.boga, notlar && o.notlar].filter(Boolean).join(' • ')) },
      { ad: 'Aşı (tarihine bakılmadan son 6 kayıt)', bos: 'Bu hayvan için aşı kaydı yok.', satirlar: asilar.map((x) => [`${fmtD(x.tarih)}: ${x.ad}`, x.doz, x.lot && `seri ${x.lot}`, notlar && x.notlar].filter(Boolean).join(' • ')) },
      { ad: 'Ağırlık (son 4 tartım)', bos: 'Son 90 günde tartım kaydı yok.', satirlar: tartimlar.map((x) => `${fmtD(x.tarih)}: ${nf(x.kg)} kg (${YONTEM_AD[x.yontem]})${notlar && x.notlar ? ` • ${x.notlar}` : ''}`) },
    ],
  };
}

/** Kopyalanacak düz metin. Ekranda görünenle birebir aynıdır. */
export const dosyaMetni = (d: ReturnType<typeof veterinerDosyasi>, T = today()): string =>
  [`${d.baslik} – son ${DOSYA_GUN} gün (${fmtD(T)})`, ...d.bolumler.map((b) => `\n${b.ad.toLocaleUpperCase('tr-TR')}\n${b.satirlar.length ? b.satirlar.map((s) => `- ${s}`).join('\n') : b.bos}`), '\nÇiftlik kayıtlarından hazırlandı; teşhis içermez.'].join('\n');
