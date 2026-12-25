/**
 * Basit görünümün (Sürüm 5.25) cümleleri ve hesap satırları. Yeni bir kural koymaz: hatırlatma, üreme ve cari hesapları
 * uygulamanın geri kalanıyla aynı işlevlerden gelir; burada yalnız kısa ve düz Türkçeye çevrilir.
 */
import type { Gorev, Hayvan } from './types';
import type { Hatirlatma } from './hatirlatma';
import type { KoopAy } from './koop';
import { beklemeAktif, kategori, uremeBilgi } from './hayvan';
import { r2, today, yasStr } from '../lib/format';

export const gunAy = (d: Date) => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });

/** Düğmenin yaptığı iş; 'git' hayvanın sayfasında ilgili soruyu açar, 'gordum' yalnız bu telefonda bugünlük gizler */
export type BasitIslem = { ad: string; tur: 'git'; islem: 'dogum' | 'tohumlama' } | { ad: string; tur: 'kuru' | 'gebe' | 'gebe_degil' | 'sutten' | 'ertele' | 'gordum' };
export interface BasitIs { cumle: string; islemler: BasitIslem[] }
const GORDUM: BasitIslem = { ad: 'Gördüm', tur: 'gordum' };

export function basitIs(h: Hatirlatma, a?: Hayvan, T = today()): BasitIs {
  const u = a ? uremeBilgi(a, T) : null;
  switch (h.tur) {
    case 'dogum': {
      const k = u?.durum === 'Gebe' ? u.kalan : 0;
      return { cumle: k < 0 ? `Doğum günü ${-k} gün geçti. Yanına gidip bakın.` : k === 0 ? 'Bugün doğurması bekleniyor.' : `${k} gün sonra doğurması bekleniyor. Yerini hazırlayın.`,
        islemler: [{ ad: 'Doğurdu', tur: 'git', islem: 'dogum' }, k <= 0 ? { ad: 'Daha doğurmadı', tur: 'ertele' } : GORDUM] };
    }
    case 'kuru': return { cumle: 'Doğumu yaklaştı. Sağmayı bırakma zamanı geldi.', islemler: [{ ad: 'Sağmayı bıraktım', tur: 'kuru' }] };
    case 'gebelik': return { cumle: 'Gebe mi diye veterinere baktırma zamanı.', islemler: [{ ad: 'Gebe çıktı', tur: 'gebe' }, { ad: 'Gebe değilmiş', tur: 'gebe_degil' }] };
    case 'kizginlik': return { cumle: 'Kızgınlık günleri. Belirtisi var mı, bakın.', islemler: [{ ad: 'Tohumlandı', tur: 'git', islem: 'tohumlama' }, GORDUM] };
    case 'sorunlu': return { cumle: 'Birkaç kez tohumlandı ama gebe kalmadı. Veterinere gösterin.', islemler: [GORDUM] };
    case 'dogumSonrasi': return { cumle: 'Yeni doğurdu. Yemini yiyor mu, eşini attı mı, bakın. Halsizse veterineri arayın.', islemler: [GORDUM] };
    case 'kupe': return { cumle: 'Kulak küpesi takılacak. Takınca numarasını ayrıntılı görünümde yazın ya da yazdırın.', islemler: [GORDUM] };
    case 'sutten': return { cumle: 'Sütten kesme zamanı geldi.', islemler: [{ ad: 'Sütten kestim', tur: 'sutten' }] };
    case 'yem': return { cumle: `Yem azaldı: ${h.baslik.split(': ').slice(1).join(': ')}. Sipariş verme zamanı.`, islemler: [GORDUM] };
    case 'sutDusus': return { cumle: h.hayvanId ? 'Sütü azaldı. Bir derdi var mı, bakın.' : 'İneklerin sütü azaldı. Yemlerine ve sularına bakın.', islemler: [GORDUM] };
    case 'asi': return { cumle: `${h.baslik.replace('geldi veya geçti', 'geldi')}.`, islemler: [GORDUM] };
    default: return { cumle: h.baslik, islemler: [GORDUM] };
  }
}

/** Hayvanın bugünkü hâli, kısa cümlelerle */
export function hayvanCumleleri(a: Hayvan, T = today()): string[] {
  const k = kategori(a, T), u = uremeBilgi(a, T), L: string[] = [];
  if (k === 'İnek') L.push(a.lakt === 'Kuru' ? 'Şimdi sağılmıyor, kuruda.' : 'Sağılıyor.');
  if (u?.durum === 'Gebe') L.push(`Gebe. ${gunAy(u.dogum)} günü doğurması ${u.kalan < 0 ? 'bekleniyordu' : 'bekleniyor'}.`);
  else if (u?.durum === 'Tohumlandı') L.push(u.gun === 0 ? 'Bugün tohumlandı.' : `${u.gun} gün önce tohumlandı.`);
  else if (u && u.durum !== 'Genç') L.push('Gebe değil.');
  L.push(`${yasStr(a.dob, T)}, ${a.cins === 'D' ? 'dişi' : 'erkek'}.`);
  return L;
}

/** Listede adın altındaki tek satır: önce uyarı, yoksa türü */
export const kisaDurum = (a: Hayvan, hasta: boolean, T = today()) => (hasta ? 'Hasta' : beklemeAktif(a, T) ? 'İlaç alıyor' : a.ureme?.d === 'gebe' && a.cins === 'D' ? `${kategori(a, T)}, gebe` : kategori(a, T));

/** "Hasta oldu" ayrı bir kayıt türü değildir: çiftlikteki herkesin gördüğü acil bir iş yazılır */
const HASTA = ' hasta, bakılsın';
export const hastaBaslik = (ad: string) => ad + HASTA;
export const hastaGorevi = (hayvanId: string, L: Gorev[]) => L.find((g) => g.durum === 'bekliyor' && g.hayvanId === hayvanId && g.baslik.endsWith(HASTA));

/** Bu ayın hesabı: satırların toplamı her zaman kalan paraya eşittir; sıfır olanlar yazılmaz */
export function paraSatirlari(k: KoopAy): { ad: string; tutar: number }[] {
  return ([['Geçen aydan kalan', r2(k.dev + k.acilis)], ['Süt parası', k.sut], ['Aldığınız yem', k.yem], ['Kesintiler', k.kesinti], ['Size ödenen', k.tahsil], ['Sizin ödediğiniz', k.odeme], ['Diğer', k.mahsup]] as [string, number][])
    .filter(([, t]) => Math.abs(t) >= 0.005).map(([ad, tutar]) => ({ ad, tutar }));
}

/** Telefon numarası: aranabilir hâli ya da null. 112 gibi kısa numaralar da geçer */
export function telDuzelt(s: string): string | null {
  const t = s.trim(), r = t.replace(/\D/g, '');
  if (/[^\d\s()+\-./]/.test(t) || r.length < 3 || r.length > 15) return null;
  if (t.startsWith('+')) return '+' + r;
  return r.length === 10 && r[0] !== '0' ? '0' + r : r;
}

/** Bugünün sütü dünküne göre çok farklı mı (parmak kayması: 138 yerine 1380) */
export const sutTuhaf = (bugun: number, dun: number) => dun > 0 && bugun > 0 && (bugun > dun * 1.5 || bugun < dun * 0.5);
