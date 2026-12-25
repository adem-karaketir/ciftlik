/**
 * Veteriner için hayvan özeti (Sürüm 5.24): kayıtlardan tek sayfa. Para bilgisi (masraf, fiyat) ve iç notlar konmaz.
 * Teşhis içermez; yalnız çiftçinin girdiği kayıtları sıralar.
 */
import { addDays, diffDays, fmtD, nf, today, yasStr } from '../lib/format';
import type { Asi } from './asi';
import { etBeklemeAktif, beklemeAktif, kategori, uremeBilgi } from './hayvan';
import { hayatCizgisi } from './hayatCizgisi';
import { inekOrtalama } from './hayvanAnaliz';
import type { InekSut } from './inekSut';
import type { SutDusus } from './sutDusus';
import type { Hayvan } from './types';

export interface VetOzeti { kupe: string; isim: string; isletme: string; hazirlanma: string; sikayet: string; bilgi: [string, string][]; durum: [string, string][];
  gecmis: { tarih: string; is: string; ayrinti: string }[]; /** listeye sığmayan eski kayıt */ kalan: number }
const EN_COK = 30, GECMIS_GUN = 730;

export function vetOzeti(a: Hayvan, v: { isletmeAd: string; asilar: Asi[]; inekSut: InekSut[]; dusus?: SutDusus; kilo?: { kg: number; d: Date } }, sikayet = '', T = today()): VetOzeti {
  const k = kategori(a, T), u = uremeBilgi(a, T), sut = inekOrtalama(v.inekSut, T).get(a.id);
  const dogumSay = (a.olaylar ?? []).filter((o) => o.olay === 'dogum').length;
  const durum: [string, string][] = [];
  if (u?.durum === 'Gebe') durum.push(['Gebelik', `Gebe, ${u.gun} günlük (${Math.floor(u.gun / 30.44)} ay)`], ['Tahmini doğum', fmtD(u.dogum)]);
  else if (u?.durum === 'Tohumlandı') durum.push(['Gebelik', `${u.gun} gün önce tohumlandı, gebelik henüz belli değil`]);
  else if (u) durum.push(['Gebelik', 'Gebe değil']);
  if (a.sonDogum) durum.push(['Son doğum', `${fmtD(a.sonDogum)} (${diffDays(a.sonDogum, T)} gün önce)`]);
  if (dogumSay > 1) durum.push(['Kayıtlı doğum', String(dogumSay)]);
  if (k === 'İnek' && a.lakt) durum.push(['Süt durumu', a.lakt]);
  if (sut != null) durum.push(['Günlük süt', `${nf(sut, 1)} L (son 7 gün ortalaması)`]);
  if (v.dusus) durum.push(['Süt düşüşü', `${nf(v.dusus.olagan, 1)} L yerine ${nf(v.dusus.son, 1)} L (%${nf(v.dusus.oran * 100)} düşük)`]);
  if (a.saglik !== 'Sağlıklı') durum.push(['Sağlık', a.saglik]);
  if (beklemeAktif(a, T)) durum.push(['Süt bekleme', `${a.bekleme!.ilac}, ${fmtD(a.bekleme!.sut)} gününe kadar`]);
  if (etBeklemeAktif(a, T)) durum.push(['Et bekleme', `${a.bekleme!.ilac}, ${fmtD(a.bekleme!.et!)} gününe kadar`]);
  if (v.kilo) durum.push(['Son tartım', `${nf(v.kilo.kg)} kg (${fmtD(v.kilo.d)})`]);
  const sinir = addDays(T, -GECMIS_GUN);
  const L = hayatCizgisi(a, v.asilar, T).filter((x) => !x.gelecek && x.tur !== 'diger');
  const yakin = L.filter((x) => x.tarih >= sinir).slice(0, EN_COK);
  return {
    kupe: a.kupe, isim: a.isim, isletme: v.isletmeAd, hazirlanma: fmtD(T), sikayet: sikayet.trim(),
    bilgi: [['Tür', `${k}, ${a.cins === 'D' ? 'dişi' : 'erkek'}`], ['Irk', a.irk || 'Yazılmamış'], ['Doğum tarihi', `${fmtD(a.dob)}${a.dogumTahmini ? ' (tahmini)' : ''}`], ['Yaş', yasStr(a.dob, T)]],
    durum, gecmis: yakin.map((x) => ({ tarih: fmtD(x.tarih), is: x.baslik, ayrinti: x.alt ?? '' })), kalan: L.length - yakin.length,
  };
}

/** PDF gönderilemeyen yerde WhatsApp'a yazı olarak */
export function vetMetni(o: VetOzeti, enCok = 10): string {
  return [`${o.kupe}${o.isim ? ' ' + o.isim : ''} (${o.isletme})`, ...(o.sikayet ? [`Şikâyet: ${o.sikayet}`] : []), '',
    ...[...o.bilgi, ...o.durum].map(([k, d]) => `${k}: ${d}`),
    ...(o.gecmis.length ? ['', 'Son kayıtlar:', ...o.gecmis.slice(0, enCok).map((g) => `${g.tarih}: ${g.is}${g.ayrinti ? ` (${g.ayrinti})` : ''}`)] : [])].join('\n');
}
