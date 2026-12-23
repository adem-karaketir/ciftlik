/**
 * Otomatik hatırlatmalar (Bölüm 14, 15, 26; Sürüm 3.16).
 * Kayıtlardan her açılışta yeniden hesaplanır; ilgili kayıt girilince (ör. gebelik kontrolü) kendiliğinden kalkar.
 * Yönetici isterse hatırlatmayı bir kişiye görev olarak verir.
 */
import { kupeKisa } from './kupeOku';
import type { Gorev, Hayvan, Yem } from './types';
import { kategori, sagilir, UREME_AYAR, uremeBilgi } from './hayvan';
import { ertelemeBitisi } from './dogum';
import { stokTahmini } from './stok';
import { addDays, diffDays, nf, today } from '../lib/format';

export type HatirlatmaTur = 'dogum' | 'kuru' | 'gebelik' | 'kizginlik' | 'sorunlu' | 'sutten' | 'bekleme' | 'yem' | 'asi' | 'dogumSonrasi' | 'kupe' | 'sutDusus';
export interface Hatirlatma {
  anahtar: string;
  tur: HatirlatmaTur;
  baslik: string;
  aciklama: string;
  vade: Date;
  oncelik: 'normal' | 'acil';
  hayvanId?: string;
  /** birden çok hayvanı toplayan satırda (aşı) her hayvanın kendi tarihi; geciken, bugünkü ve yaklaşan ayrı söylenebilsin */
  vadeler?: Date[];
  /** dokununca gidilecek sayfa */
  hedef: string;
  /** yalnız yönetici/sahip görür (ör. yem siparişi) */
  yonetici?: boolean;
}

const etiket = (a: Hayvan) => kupeKisa(a.kupe) + (a.isim ? ` (${a.isim})` : '');

export function hatirlatmalar(hayvanlar: Hayvan[], yemler: Yem[], gunlukYem: Record<string, number>, T = today(), S = UREME_AYAR): Hatirlatma[] {
  const R: Hatirlatma[] = [];
  const ekle = (h: Omit<Hatirlatma, 'hedef'> & { hedef?: string }) => R.push({ hedef: h.hayvanId ? '/hayvanlar/' + h.hayvanId : '/', ...h });
  for (const a of hayvanlar) {
    if (a.yasam !== 'Aktif') continue;
    const u = uremeBilgi(a, T, S);
    const k = kategori(a, T);
    if (u?.durum === 'Gebe') {
      if (u.kalan <= 14 && !ertelemeBitisi(a, T)) ekle({ anahtar: `dogum:${a.id}`, tur: 'dogum', hayvanId: a.id, vade: u.dogum, oncelik: u.kalan <= 3 ? 'acil' : 'normal',
        baslik: `Doğuma hazırlık: ${etiket(a)}`, aciklama: u.kalan < 0 ? `Beklenen doğum ${-u.kalan} gün geçti. Kontrol edin; doğum olduysa kaydedin, olmadıysa "Henüz doğmadı" ile erteleyin.` : `Beklenen doğuma ${u.kalan} gün kaldı. Doğum bölmesini hazırlayın.` });
      if (k === 'İnek' && a.lakt === 'Sağmal' && diffDays(T, u.kuru) <= 3) ekle({ anahtar: `kuru:${a.id}`, tur: 'kuru', hayvanId: a.id, vade: u.kuru, oncelik: diffDays(T, u.kuru) < -7 ? 'acil' : 'normal',
        baslik: `Kuruya çıkar: ${etiket(a)}`, aciklama: `Doğumdan ${S.kuruOnce} gün önce kuruya çıkarılmalı (beklenen doğum ${u.dogum.toLocaleDateString('tr-TR')}). Kuruya çıkınca Süt › Sağmal / Kuru ekranından ya da hayvanın sayfasından kaydedin.` });
    }
    if (u?.durum === 'Tohumlandı') {
      if (u.tekrar) ekle({ anahtar: `kizginlik-tekrar:${a.id}`, tur: 'kizginlik', hayvanId: a.id, vade: T, oncelik: 'normal',
        baslik: `Tekrar kızgınlık kontrolü: ${etiket(a)}`, aciklama: `Tohumlamanın ${u.gun}. günü. Kızgınlık görülürse tohumlama tutmamış olabilir; kaydedin.` });
      if (u.kontrol <= 3) ekle({ anahtar: `gebelik:${a.id}`, tur: 'gebelik', hayvanId: a.id, vade: addDays(T, Math.max(0, u.kontrol)), oncelik: u.kontrol < -14 ? 'acil' : 'normal',
        baslik: `Gebelik kontrolü: ${etiket(a)}`, aciklama: `Tohumlamanın ${u.gun}. günü. Veterinere gebelik kontrolü yaptırıp sonucu kaydedin.` });
    }
    if (u?.durum === 'Boş') {
      if (u.sorunlu) ekle({ anahtar: `sorunlu:${a.id}`, tur: 'sorunlu', hayvanId: a.id, vade: T, oncelik: 'normal',
        baslik: `Veteriner kontrolü: ${etiket(a)}`, aciklama: `${u.n} tohumlamada gebe kalmadı (sorunlu). Veteriner muayenesi önerilir.` });
      else if (u.pencereAcik) ekle({ anahtar: `kizginlik:${a.id}`, tur: 'kizginlik', hayvanId: a.id, vade: T, oncelik: 'normal',
        baslik: `Kızgınlık takibi: ${etiket(a)}`, aciklama: 'Beklenen kızgınlık dönemi. Belirti görülürse tohumlama için kaydedin.' });
    }
    // Doğum sonrası ilk 3 gün kontrolü (Sürüm 3.51)
    if (a.sonDogum) {
      const g = diffDays(a.sonDogum, T);
      if (g >= 0 && g <= 2) ekle({ anahtar: `dogumSonrasi:${a.id}:${a.sonDogum.toDateString()}`, tur: 'dogumSonrasi', hayvanId: a.id, vade: T, oncelik: g === 0 ? 'acil' : 'normal',
        baslik: `Doğum sonrası kontrol: ${etiket(a)}`, aciklama: g === 0
          ? 'Bugün doğurdu. Buzağıya ilk 2 saatte ağız sütü verildi mi? Eş 12–24 saatte atılmalı; titreme, yatıp kalkamama (süt humması) olursa veterineri arayın.'
          : `Doğumun ${g}. günü. Eş atıldı mı, iştahı ve ateşi normal mi? Süt humması ve ketozis belirtilerine dikkat (Bilgi bankası: Doğum sonrası sorunlar).` });
    }
    // Küpe takılmamış buzağı: doğumdan sonra 20 gün içinde küpe ve bildirim (Sürüm 3.51)
    if (a.kupeGecici) {
      const yas = diffDays(a.dob, T);
      if (yas >= 0 && yas <= 180) ekle({ anahtar: `kupe:${a.id}`, tur: 'kupe', hayvanId: a.id, vade: addDays(a.dob, 20), oncelik: yas > 20 ? 'acil' : 'normal',
        baslik: `Küpe tak: ${etiket(a)}`, aciklama: yas > 20
          ? `${yas} günlük, küpe süresi (20 gün) geçti. Küpeyi takıp bildirimini yapın; hayvanın sayfasında Düzenle'ye basıp küpe numarasını girin (geçici numara kendiliğinden kalkar).`
          : `${yas} günlük. Doğumdan sonra 20 gün içinde küpe takılıp bildirilmeli (${20 - yas} gün kaldı). Takınca hayvanın sayfasında Düzenle'ye basıp küpe numarasını girin.` });
    }
    // Buzağı sütten kesme (Bölüm 15.9)
    if ((k === 'Buzağı' || k === 'Dana') && !a.sutKesildi) {
      const yas = diffDays(a.dob, T);
      if (yas >= S.sutKesmeGun - 3 && yas <= S.sutKesmeGun + 60) ekle({ anahtar: `sutten:${a.id}`, tur: 'sutten', hayvanId: a.id, vade: addDays(a.dob, S.sutKesmeGun), oncelik: 'normal',
        baslik: `Sütten kes: ${etiket(a)}`, aciklama: `${yas} günlük. Sütten kesince hayvanın sayfasından kaydedin.` });
    }
    // İlaç bekleme süresi bugün/yarın bitiyor (Bölüm 12.2)
    if (a.bekleme && sagilir(a, T)) {
      const kal = diffDays(T, a.bekleme.sut);
      if (kal >= 0 && kal <= 1) ekle({ anahtar: `bekleme:${a.id}:${a.bekleme.sut.toDateString()}`, tur: 'bekleme', hayvanId: a.id, vade: a.bekleme.sut, oncelik: 'normal',
        baslik: `İlaç bekleme süresi bitiyor: ${etiket(a)}`, aciklama: `${a.bekleme.ilac} – süt bekleme süresi ${kal === 0 ? 'bugün' : 'yarın'} bitiyor. Bitince sütü tanka katılabilir.` });
    }
  }
  // Yem stoğu kritik → sipariş (Bölüm 26.3)
  for (const y of yemler) {
    const t = stokTahmini(Math.max(0, y.kg), gunlukYem[y.id] ?? 0, undefined, T);
    // En az stok sınırının altına inildiyse (Sürüm 3.40)
    if (y.minStokKg && y.minStokKg > 0 && Math.max(0, y.kg) < y.minStokKg && (t.yok || (t.seviye !== 'Kritik' && t.seviye !== 'Acil'))) {
      ekle({ anahtar: `yem-min:${y.id}`, tur: 'yem', vade: T, oncelik: 'normal', hedef: '/yem', yonetici: true,
        baslik: `Yem en az stoğun altında: ${y.ad}`, aciklama: `Stok ${nf(Math.max(0, y.kg))} kg; belirlediğiniz en az stok ${nf(y.minStokKg)} kg. Sipariş vermeyi düşünün.` });
      continue;
    }
    if (t.yok || (t.seviye !== 'Kritik' && t.seviye !== 'Acil')) continue;
    ekle({ anahtar: `yem:${y.id}`, tur: 'yem', vade: t.bitis, oncelik: t.seviye === 'Acil' ? 'acil' : 'normal', hedef: '/yem', yonetici: true,
      baslik: `Yem siparişi ver: ${y.ad}`, aciklama: `Stok yaklaşık ${nf(t.kalanGun)} gün yeter (${t.bitis.toLocaleDateString('tr-TR')}). Önerilen sipariş: ${nf(t.oneriKg)} kg.` });
  }
  return R.sort((a, b) => Number(b.oncelik === 'acil') - Number(a.oncelik === 'acil') || a.vade.getTime() - b.vade.getTime());
}

/** Aynı iş zaten görev olarak verilmişse (bekleyen, aynı başlık ve hayvan) hatırlatma ayrıca gösterilmez */
export const gorevVerilmis = (h: Hatirlatma, gorevler: Gorev[]) =>
  gorevler.some((g) => g.durum === 'bekliyor' && g.baslik === h.baslik && (g.hayvanId ?? '') === (h.hayvanId ?? ''));
