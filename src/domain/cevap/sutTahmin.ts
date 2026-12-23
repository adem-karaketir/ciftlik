/**
 * Yarınki süt tahmini (deneme, kooperatif). Model YOK: her üyenin son 14 gününden ağırlıklı ortalama; bir üyenin ne verdiği başkasını etkilemez.
 * Her tahminle birlikte KARNESİ hesaplanır: aynı yöntem geçmiş günlere, yalnız o günden önceki kayıtlarla uygulanır ve gerçek kayıtla karşılaştırılır.
 * Karne geriye dönük DENEMEDİR: bugün elde olan kayıtlarla yapılır (sonradan girilen eski kayıt da içindedir), o gün verilmiş gerçek tahmin değildir.
 * Karne kötüyse tahmin gösterilir ama güvenilir denmez. Aralık, karnedeki gerçek yanılmalardan gelir; uydurma güven yüzdesi yazılmaz.
 */
import { addDays, isoD, r1 } from '../../lib/format';
import type { KoopSut } from '../kooperatif';

const PENCERE = 14, EN_AZ = 5, KARNE_GUN = 14;
export interface UyeTahmin { uyeId: string; litre: number; /** pencerede kayıt olan gün */ gun: number; /** hep veren üyenin arada kalan kayıtsız günleri; sıfır süt sayılmadı */ atlanan: number }
export interface SutTahmin {
  durum: 'tamam' | 'yetersiz'; tarih: string; toplam: number; /** karnedeki en büyük eksik ve fazla yanılmaya göre */ az: number; cok: number;
  uyeler: UyeTahmin[]; /** kaydı yetmediği için tahmine girmeyen üye */ yetersizUye: string[];
  karne: { gun: number; /** ortalama mutlak yanılma, % */ yanilma: number | null; satirlar: { tarih: string; tahmin: number; gercek: number }[] };
}

/**
 * Bir üyenin `d` günü için tahmini; yalnız d'den önceki tarihlere ait kayıtlar kullanılır. Her gün vermeyen üyede vermediği gün sıfır sayılır.
 * Neredeyse her gün veren üyede ARADA kalan tek tük boşluk ise "süt yok" değil "yazılmamış" kabul edilir ve sayısı söylenir; art arda iki gün boşsa (süt vermeyi bırakmış, ara vermiş olabilir) kabul edilmez.
 * Sınır bilinçlidir: 14 günde en çok üç ayrı boş gün. Karnede ise yazılmamış gün gerçekleşen toplama girmez; bu, yanılmayı olduğundan büyük gösterebilir.
 */
function uyeTahmini(G: Map<string, number>, d: Date, kayitGunleri: Set<string>): { litre: number; gun: number; atlanan: number } | null {
  const L = Array.from({ length: PENCERE }, (_, i) => ({ i: i + 1, t: isoD(addDays(d, -(i + 1))) })).filter((x) => kayitGunleri.has(x.t)).map((x) => ({ kg: G.get(x.t) ?? 0, a: x.i <= 7 ? 2 : 1 })), n = L.filter((x) => x.kg > 0).length;
  if (n < EN_AZ) return null;
  const bos = L.length - n, atla = bos > 0 && n >= 9 && bos <= 3 && !L.some((x, i) => i > 0 && x.kg <= 0 && L[i - 1].kg <= 0), K = atla ? L.filter((x) => x.kg > 0) : L;
  return { litre: K.reduce((t, x) => t + x.a * x.kg, 0) / K.reduce((t, x) => t + x.a, 0), gun: n, atlanan: atla ? bos : 0 };
}

export function sutTahmini(sut: KoopSut[], aktifUyeler: string[], bugun: Date): SutTahmin {
  const U = new Map<string, Map<string, number>>(), gunler = new Set<string>(), aktif = new Set(aktifUyeler);
  for (const s of sut) { if (!aktif.has(s.uyeId)) continue; const g = U.get(s.uyeId) ?? new Map<string, number>(); U.set(s.uyeId, g); g.set(s.tarih, (g.get(s.tarih) ?? 0) + s.kg); gunler.add(s.tarih); }
  const hesap = (d: Date) => { const L: UyeTahmin[] = [], y: string[] = []; for (const id of aktifUyeler) { const t = uyeTahmini(U.get(id) ?? new Map(), d, gunler); if (t) L.push({ uyeId: id, ...t }); else y.push(id); } return { L, y, toplam: L.reduce((a, u) => a + u.litre, 0) }; };
  // Bugün toplama sürüyor olabilir: bugünün kaydı ne tahmine ne karneye girer
  const gecmis = new Set([...gunler].filter((t) => t < isoD(bugun))); gunler.clear(); gecmis.forEach((t) => gunler.add(t));
  const yarin = addDays(bugun, 1), { L, y, toplam } = hesap(yarin), satirlar: SutTahmin['karne']['satirlar'] = [];
  for (let i = KARNE_GUN; i >= 1; i--) {
    const d = addDays(bugun, -i), t = isoD(d); if (!gunler.has(t)) continue;
    // Yarının tahmini iki gün öncesine kadar olan kayıtla yapılıyor (bugün yok); karne de aynı koşulda: d-1 bilinmiyor sayılır
    const dun = isoD(addDays(d, -1)), vardi = gunler.delete(dun), h = hesap(d); if (vardi) gunler.add(dun);
    const g = h.L.reduce((a, u) => a + (U.get(u.uyeId)?.get(t) ?? 0), 0); if (h.L.length && g > 0) satirlar.push({ tarih: t, tahmin: r1(h.toplam), gercek: r1(g) });
  }
  const oran = satirlar.map((s) => s.gercek / s.tahmin), yanilma = satirlar.length ? r1((satirlar.reduce((a, s) => a + Math.abs(s.gercek - s.tahmin) / s.gercek, 0) / satirlar.length) * 100) : null;
  return { durum: L.length && satirlar.length >= 7 ? 'tamam' : 'yetersiz', tarih: isoD(yarin), toplam: r1(toplam), az: r1(toplam * Math.min(1, ...oran)), cok: r1(toplam * Math.max(1, ...oran)),
    uyeler: L.map((u) => ({ ...u, litre: r1(u.litre) })), yetersizUye: y, karne: { gun: satirlar.length, yanilma, satirlar } };
}
