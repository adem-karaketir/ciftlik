import { beklemeAktif, beklemeKalanYazi, etBeklemeAktif, kategori, uremeBilgi, yasGun } from './hayvan';
import type { Hayvan } from './types';
import type { Ton } from '../components/ui';

export interface Rozet { ton: Ton; metin: string; ikon: 'alert' | 'pill' | 'pulse' | 'check' | 'dna' | 'clip' | 'moon' | 'sprout' | 'flame' | 'dashed' | 'milk' | 'baby' | 'tag' | 'star' | 'scale' | 'x' }

/** Hayvan durum rozetleri, öncelik sırasıyla (Bölüm 4.6 DurumRozeti, 7.4) */
export function rozetler(a: Hayvan, hepsi = false): Rozet[] {
  const out: Rozet[] = [];
  if (a.yasam !== 'Aktif') return [{ ton: a.yasam === 'Öldü' ? 'danger' : 'info', metin: a.yasam, ikon: a.yasam === 'Öldü' ? 'x' : 'tag' }];
  const u = uremeBilgi(a), k = kategori(a);
  if (u?.durum === 'Boş' && u.sorunlu) out.push({ ton: 'danger', metin: 'Sorunlu – veterinere göster', ikon: 'alert' });
  // Sürüm 4.15: rozet neyin beklendiğini ve ne kadar kaldığını söyler; süre bitince kendiliğinden kalkar
  if (beklemeAktif(a)) out.push({ ton: 'danger', metin: `İlaçlı süt • ${beklemeKalanYazi(a.bekleme!.sut)}`, ikon: 'pill' });
  if (etBeklemeAktif(a)) out.push({ ton: 'danger', metin: `Kesime gitmez • ${beklemeKalanYazi(a.bekleme!.et!)}`, ikon: 'pill' });
  if (a.saglik === 'Tedavide') out.push({ ton: 'warn', metin: 'Tedavide', ikon: 'pulse' });
  if (u) {
    // Sürüm 4.40: doğuma 21 gün ve daha az kalınca listede "Doğum yaklaştı" rozeti öne çıkar
    if (u.durum === 'Gebe') out.push(u.kalan <= 21
      ? { ton: 'warn', metin: u.kalan <= 0 ? 'Doğum günü geldi' : `Doğum yaklaştı • ${u.kalan} gün`, ikon: 'baby' }
      : { ton: 'ok', metin: `Gebe • ${u.gun}. gün`, ikon: 'check' });
    if (u.durum === 'Tohumlandı') out.push(u.kontrol <= 0 ? { ton: 'warn', metin: 'Gebelik kontrolü bugün', ikon: 'clip' } : { ton: 'info', metin: `Tohumlandı • kontrol ${u.kontrol} gün sonra`, ikon: 'dna' });
    if (u.durum === 'Dinlenmede') out.push({ ton: 'neutral', metin: `Dinlenmede • ${u.kalan} gün kaldı`, ikon: 'moon' });
    if (u.durum === 'Genç') out.push({ ton: 'neutral', metin: 'Genç', ikon: 'sprout' });
    if (u.durum === 'Boş') {
      if (u.pencereAcik) out.push({ ton: 'warn', metin: 'Kızgınlık penceresi açık', ikon: 'flame' });
      else if (u.pencereKalan != null && u.pencereKalan <= 3) out.push({ ton: 'warn', metin: `Kızgınlık bekleniyor • ${u.pencereKalan} gün`, ikon: 'flame' });
      if (!u.sorunlu) out.push({ ton: 'earth', metin: u.bosBilinmiyor ? 'Boş' : `Boş • ${u.bos} gün`, ikon: 'dashed' });
    }
  }
  if (a.lakt) out.push({ ton: a.lakt === 'Sağmal' ? 'info' : 'neutral', metin: a.lakt, ikon: 'milk' });
  if (k === 'Buzağı') out.push(a.sutKesildi ? { ton: 'ok', metin: 'Sütten kesildi', ikon: 'check' } : { ton: 'warn', metin: yasGun(a) <= 0 ? 'Buzağı • bugün doğdu' : `Buzağı • ${yasGun(a)} günlük`, ikon: 'baby' });
  if (a.kupeGecici) out.push({ ton: 'danger', metin: 'Küpe eksik', ikon: 'tag' });
  if (a.cins === 'E' && k !== 'Buzağı' && a.amac) out.push({ ton: 'earth', metin: a.amac, ikon: a.amac === 'Damızlık' ? 'star' : 'scale' });
  return hepsi ? out : out.slice(0, 2);
}
