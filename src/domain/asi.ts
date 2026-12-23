/**
 * Aşı takvimi (Bölüm 12.1, Sürüm 3.24).
 * Uygulama veterinerin programının yerine geçmez; yalnız kayıt ve hatırlatma yapar.
 */
import { addDays, diffDays, today } from '../lib/format';
import { kategori } from './hayvan';
import type { Hatirlatma } from './hatirlatma';
import type { Hayvan } from './types';

export type AsiKimlere = 'hepsi' | 'inek_duve' | 'buzagi' | 'disi';
export const KIMLERE_AD: Record<AsiKimlere, string> = { hepsi: 'Tüm hayvanlar', inek_duve: 'İnek ve düveler', buzagi: 'Buzağılar', disi: 'Dişi hayvanlar' };
export interface AsiTuru { id: string; ad: string; tekrarGun?: number; hatirlatmaGun: number; kimlere: AsiKimlere; notlar?: string; aktif: boolean }
export interface Asi { id: string; hayvanId: string; turId?: string; ad: string; tarih: Date; doz?: string; lot?: string; uygulayan?: string; sonraki?: Date; notlar?: string }
export type AsiDurum = 'yok' | 'tamam' | 'yaklasiyor' | 'gecikti';
export const DURUM_AD: Record<AsiDurum, string> = { yok: 'Hiç yapılmadı', tamam: 'Zamanı gelmedi', yaklasiyor: 'Yaklaşıyor', gecikti: 'Gecikti' };

/** İlk kurulumda önerilen liste (işletme değiştirir; veteriner programı esastır) */
export const ONERILEN_ASILAR: Omit<AsiTuru, 'id' | 'aktif'>[] = [
  { ad: 'Şap', tekrarGun: 180, hatirlatmaGun: 14, kimlere: 'hepsi', notlar: 'Resmî kampanya dönemlerinde de yapılır' },
  { ad: 'Nodüler ekzantem (LSD)', tekrarGun: 365, hatirlatmaGun: 14, kimlere: 'hepsi' },
  { ad: 'Brusella', hatirlatmaGun: 7, kimlere: 'disi', notlar: 'Dişi buzağılara bir kez (4–12 aylık)' },
  { ad: 'Solunum yolu (IBR-BVD-PI3)', tekrarGun: 180, hatirlatmaGun: 14, kimlere: 'hepsi' },
  { ad: 'Buzağı ishali (Rota-Corona-E. coli)', tekrarGun: 365, hatirlatmaGun: 14, kimlere: 'inek_duve', notlar: 'Gebe ineklere doğumdan önce' },
  { ad: 'Parazit ilaçlaması', tekrarGun: 120, hatirlatmaGun: 7, kimlere: 'hepsi' },
];

/** Elle yazılan aşıda sonraki tarihten kaç gün önce hatırlatılır */
export const ELLE_ASI_GUN = 3;
const anahtar = (s: string) => s.trim().toLocaleLowerCase('tr-TR');

export function uygunMu(t: Pick<AsiTuru, 'kimlere'>, a: Hayvan, T = today()) {
  if (a.yasam !== 'Aktif') return false;
  const k = kategori(a, T);
  if (t.kimlere === 'inek_duve') return a.cins === 'D' && (k === 'İnek' || k === 'Düve');
  if (t.kimlere === 'buzagi') return k === 'Buzağı';
  if (t.kimlere === 'disi') return a.cins === 'D';
  return true;
}

/** Hayvanın bu aşı türündeki son kaydı (türe bağlı veya aynı adla elle girilmiş) */
export function sonAsi(asilar: Asi[], hayvanId: string, t: Pick<AsiTuru, 'id' | 'ad'>): Asi | undefined {
  let son: Asi | undefined;
  for (const x of asilar) {
    if (x.hayvanId !== hayvanId || !(x.turId === t.id || anahtar(x.ad) === anahtar(t.ad))) continue;
    if (!son || x.tarih > son.tarih) son = x;
  }
  return son;
}

export function sonrakiTarih(t: Pick<AsiTuru, 'tekrarGun'>, tarih: Date) { return t.tekrarGun ? addDays(tarih, t.tekrarGun) : undefined; }

export function asiDurumu(asilar: Asi[], a: Hayvan, t: AsiTuru, T = today()): { durum: AsiDurum; son?: Asi; sonraki?: Date; kalan?: number } {
  const son = sonAsi(asilar, a.id, t);
  if (!son) return { durum: 'yok' };
  const sonraki = son.sonraki ?? sonrakiTarih(t, son.tarih);
  if (!sonraki) return { durum: 'tamam', son };
  const kalan = diffDays(T, sonraki);
  return { durum: kalan < 0 ? 'gecikti' : kalan <= t.hatirlatmaGun ? 'yaklasiyor' : 'tamam', son, sonraki, kalan };
}

/** Bir aşı türü için işletme özeti */
export function turOzeti(t: AsiTuru, hayvanlar: Hayvan[], asilar: Asi[], T = today()) {
  const L = hayvanlar.filter((a) => uygunMu(t, a, T)).map((a) => ({ a, ...asiDurumu(asilar, a, t, T) }));
  const say = (d: AsiDurum) => L.filter((x) => x.durum === d).length;
  return { liste: L, uygun: L.length, yok: say('yok'), tamam: say('tamam'), yaklasiyor: say('yaklasiyor'), gecikti: say('gecikti') };
}

/** Aşı hatırlatmaları: her tür için tek satır ("Şap aşısı: 5 hayvanın zamanı geldi") */
export function asiHatirlatmalari(turler: AsiTuru[], hayvanlar: Hayvan[], asilar: Asi[], T = today()): Hatirlatma[] {
  const R: Hatirlatma[] = [];
  for (const t of turler) {
    if (!t.aktif) continue;
    const o = turOzeti(t, hayvanlar, asilar, T);
    // Hiç yapılmamış hayvanlar hatırlatılmaz (tür yeni eklendiyse liste boğulmasın); sayfada "Hiç yapılmadı" süzgeciyle görülür
    const eksik = o.gecikti + o.yaklasiyor;
    if (!eksik) continue;
    const ilk = o.liste.filter((x) => x.sonraki).map((x) => x.sonraki!).sort((a, b) => a.getTime() - b.getTime())[0] ?? T;
    R.push({ anahtar: `asi:${t.id}:${ilk.toISOString().slice(0, 10)}`, tur: 'asi', vade: ilk, oncelik: o.gecikti ? 'acil' : 'normal', hedef: '/saglik', vadeler: o.liste.flatMap((x) => (x.sonraki && (x.durum === 'gecikti' || x.durum === 'yaklasiyor') ? [x.sonraki] : [])),
      baslik: `${t.ad} aşısı: ${eksik} hayvanın zamanı ${o.gecikti ? 'geçti/geliyor' : 'yaklaşıyor'}`,
      aciklama: `${o.gecikti ? `${o.gecikti} hayvanda gecikti` : ''}${o.gecikti && o.yaklasiyor ? ', ' : ''}${o.yaklasiyor ? `${o.yaklasiyor} hayvanda ${t.hatirlatmaGun} gün içinde` : ''}. Aşı ve ilaç sayfasından toplu kaydedebilirsiniz.` });
  }
  // Sürüm 4.15: türü listede olmayan (adı elle yazılmış) aşılarda "sonraki tarih" girildiyse o tarihten 3 gün önce hatırlatılır
  const turAd = new Set(turler.filter((t) => t.aktif).map((t) => anahtar(t.ad))), turId = new Set(turler.filter((t) => t.aktif).map((t) => t.id));
  const aktif = new Set(hayvanlar.filter((a) => a.yasam === 'Aktif').map((a) => a.id));
  const son = new Map<string, Asi>();
  for (const x of asilar) {
    if ((x.turId && turId.has(x.turId)) || turAd.has(anahtar(x.ad)) || !aktif.has(x.hayvanId)) continue;
    const k = x.hayvanId + '|' + anahtar(x.ad), o = son.get(k);
    if (!o || x.tarih > o.tarih) son.set(k, x);
  }
  const grup = new Map<string, { ad: string; tarihler: Date[]; gecikti: number }>();
  for (const x of son.values()) {
    if (!x.sonraki) continue;
    const kalan = diffDays(T, x.sonraki);
    if (kalan > ELLE_ASI_GUN) continue;
    const k = anahtar(x.ad), g = grup.get(k) ?? { ad: x.ad.trim(), tarihler: [], gecikti: 0 };
    g.tarihler.push(x.sonraki); if (kalan < 0) g.gecikti++;
    grup.set(k, g);
  }
  for (const [k, g] of grup) {
    const ilk = g.tarihler.sort((a, b) => a.getTime() - b.getTime())[0];
    R.push({ anahtar: `asiElle:${k}:${ilk.toISOString().slice(0, 10)}`, tur: 'asi', vade: ilk, oncelik: g.gecikti ? 'acil' : 'normal', hedef: '/saglik', vadeler: g.tarihler,
      baslik: `${g.ad} aşısı: ${g.tarihler.length} hayvanın zamanı ${g.gecikti ? 'geçti/geliyor' : 'yaklaşıyor'}`,
      aciklama: `Kayıttaki sonraki aşı tarihi: ${ilk.toLocaleDateString('tr-TR')}. Aşı ve ilaç sayfasından kaydedin.` });
  }
  return R;
}
