/**
 * UKON dana bıçak fiyatının otomatik güncellenmesi (Bölüm 27; Sürüm 3.19).
 * Sitenin kendi sunucu fonksiyonu (/api/ukon) UKON sayfasını okur; burada yalnız sonucu alıp
 * işletmenin bölgesine göre fiyat listesine ekleriz. Yeni rapor yoksa hiçbir şey yazılmaz.
 */
import { bolgeBul, type UkonSonuc } from '../../api/ukon';
import type { Veri } from '../data/kaynak';
import type { Yazici } from '../data/yaz';
import { isoD } from './format';

const tarihAl = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

export async function ukonGetir(): Promise<UkonSonuc | null> {
  try {
    const r = await fetch('/api/ukon', { headers: { Accept: 'application/json' } });
    if (!r.ok || !(r.headers.get('content-type') ?? '').includes('json')) return null;
    const j = (await r.json()) as UkonSonuc;
    return j && /^\d{4}-\d{2}-\d{2}$/.test(j.raporTarihi) && Array.isArray(j.satirlar) ? j : null;
  } catch { return null; }
}

/** Kaydedilecek fiyat: bölge satırı bulunur, son kayıttan yeni değilse null */
export function ukonYeniFiyat(veri: Veri, u: UkonSonuc) {
  const s = bolgeBul(u.satirlar, veri.isletme.ayar.ukonBolge);
  if (!s?.dana) return null;
  const tarih = tarihAl(u.raporTarihi);
  const son = veri.fiyatlar.dana[veri.fiyatlar.dana.length - 1];
  if (son && son.d >= tarih) return null;
  return { kod: 'dana' as const, fiyat: s.dana, tarih, kaynak: 'ukon' as const,
    not: `UKON haftalık tablo, ${s.bolge}, ${tarih.toLocaleDateString('tr-TR')} (otomatik alındı; karkas, peşin, %2 fire hariç)` };
}

export async function ukonGuncelle(veri: Veri, yaz: Yazici, setVeri: (f: (v: Veri | null) => Veri | null) => void) {
  const u = await ukonGetir();
  if (!u) return;
  const f = ukonYeniFiyat(veri, u);
  if (!f) return;
  // Sahip/yönetici kaydeder (herkes görür); personelde yalnız ekranda gösterilir, bir yönetici girince kaydedilir
  if (veri.kaynak === 'demo' || veri.isletme.rol !== 'personel') { await yaz.fiyatGir(f); return; }
  setVeri((v) => (v ? { ...v, fiyatlar: { ...v.fiyatlar, dana: [...v.fiyatlar.dana.filter((x) => isoD(x.d) !== isoD(f.tarih)), { d: f.tarih, p: f.fiyat, not: f.not }] } } : v));
}
