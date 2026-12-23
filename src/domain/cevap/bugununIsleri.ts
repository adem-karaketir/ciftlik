/**
 * "Bugünün üç işi" (deneme): var olan hatırlatmaları önem sırasına koyar. Yeni bir uyarı ÜRETMEZ ve hiçbirini gizlemez: kalan iş sayısı hep söylenir.
 *   - Aynı iş birden çok hayvanda ise TEK iştir ("4 ineğin gebelik kontrolü"); liste hayvan sayısıyla şişmez.
 *   - Sıra sabit ve açıklanabilirdir: önce can ve gıda güvenliği, sonra yemsiz kalma, sonra yasal süre, sonra üreme, sonra kalanlar.
 *   - Para etkisi YAZILMAZ: kayıtla doğrulanamayan kazanç sözü verilmez (Claude–Codex ortak kararı).
 */
import { diffDays, isoD, today } from '../../lib/format';
import type { Hatirlatma, HatirlatmaTur } from '../hatirlatma';

export interface Is { anahtar: string; tur: HatirlatmaTur; baslik: string; /** neden önce bu */ neden: string; vade: Date; hedef: string; hayvanIdler: string[]; /** grup içindeki satırlar */ ayrinti: { ad: string; hedef: string; vade: Date }[] }

const TUR: Record<HatirlatmaTur, { sira: number; cok: (n: number) => string; neden: (acil: boolean, kalan: number) => string }> = {
  dogumSonrasi: { sira: 0, cok: (n) => `${n} ineğin doğum sonrası kontrolü`, neden: () => 'Doğumdan sonraki ilk günler anne ve buzağı için en riskli dönemdir.' },
  dogum: { sira: 1, cok: (n) => `${n} hayvan için doğum hazırlığı`, neden: (_, k) => (k < 0 ? 'Beklenen doğum tarihi geçti.' : k <= 3 ? 'Doğuma üç gün veya daha az kaldı.' : 'Doğum yaklaşıyor.') },
  bekleme: { sira: 2, cok: (n) => `${n} hayvanda ilaç bekleme süresi bitiyor`, neden: () => 'Süre bitmeden süt tanka katılırsa tankın tamamı reddedilebilir.' },
  sutDusus: { sira: 3, cok: (n) => `${n} ineğin sütündeki düşüşe bakın`, neden: () => 'Belirgin süt düşüşü bir sorunun ilk işareti olabilir.' },
  yem: { sira: 4, cok: (n) => `${n} yem için sipariş`, neden: (a) => (a ? 'Yem birkaç gün içinde bitiyor.' : 'Stok azalıyor.') },
  asi: { sira: 5, cok: (n) => `${n} aşı işi`, neden: (a, k) => (a || k < 0 ? 'Aşı tarihi geçti.' : k > 0 ? 'Aşı tarihi yaklaşıyor.' : 'Aşı günü bugün.') },
  kupe: { sira: 6, cok: (n) => `${n} buzağının küpesi`, neden: (a) => (a ? 'Küpe süresi (20 gün) geçti.' : 'Küpe doğumdan sonra 20 gün içinde takılmalı.') },
  kuru: { sira: 7, cok: (n) => `${n} ineği kuruya çıkarma`, neden: () => 'Kuru dönem kısalırsa sonraki süt dönemi etkilenebilir.' },
  kizginlik: { sira: 8, cok: (n) => `${n} hayvanda kızgınlık takibi`, neden: () => 'Kızgınlık kısa sürer; kaçarsa yaklaşık üç hafta beklenir.' },
  gebelik: { sira: 9, cok: (n) => `${n} hayvanın gebelik kontrolü`, neden: () => 'Gebe kalmayan hayvan erken anlaşılır.' },
  sutten: { sira: 10, cok: (n) => `${n} buzağıyı sütten kesme`, neden: () => 'Sütten kesme yaşı geldi.' },
  sorunlu: { sira: 11, cok: (n) => `${n} hayvan için veteriner kontrolü`, neden: () => 'Birkaç tohumlamada gebe kalmadı.' },
};

export type Vade = 'geciken' | 'bugun' | 'yaklasan';
export const vadesi = (d: Date, T: Date): Vade => (isoD(d) < isoD(T) ? 'geciken' : isoD(d) === isoD(T) ? 'bugun' : 'yaklasan');
/** Aşı hatırlatması birçok hayvanı tek satırda toplar; geciken, bugünkü ve yaklaşan hayvanlar ayrı işlere bölünür. Öteki hatırlatmalar aynen kalır. */
export function vadeyeAyir(H: Hatirlatma[], T = today()): Hatirlatma[] {
  const SOZ: Record<Vade, string> = { geciken: 'günü geçti', bugun: 'günü bugün', yaklasan: 'günü yaklaşıyor' };
  return H.flatMap((h) => (!h.vadeler?.length ? [h] : (['geciken', 'bugun', 'yaklasan'] as const).flatMap((v) => {
    const L = h.vadeler!.filter((d) => vadesi(d, T) === v).sort((a, b) => a.getTime() - b.getTime());
    return L.length ? [{ ...h, anahtar: `${h.anahtar}:${v}`, vade: L[0], vadeler: L, oncelik: v === 'geciken' ? 'acil' as const : 'normal' as const, baslik: `${h.baslik.split(':')[0]}: ${L.length} hayvanın ${SOZ[v]}` }] : [];
  })));
}

/** Acil işler her türde öne geçer; eşitlikte tür sırası, sonra tarih */
export function bugununIsleri(H: Hatirlatma[], enCok = 3, T = today()): { isler: Is[]; kalan: number; toplam: number } {
  const G = new Map<string, Hatirlatma[]>();
  for (const h of H) { const k = `${h.oncelik}:${h.tur}`; G.set(k, [...(G.get(k) ?? []), h]); }
  const L = [...G.values()].map((g) => {
    const s = [...g].sort((a, b) => a.vade.getTime() - b.vade.getTime() || a.anahtar.localeCompare(b.anahtar)), b = s[0], t = TUR[b.tur], acil = b.oncelik === 'acil';
    return { acil, sira: t.sira, is: { anahtar: `${b.oncelik}:${b.tur}`, tur: b.tur, baslik: s.length === 1 ? b.baslik : t.cok(s.length), neden: t.neden(acil, diffDays(T, b.vade)), vade: b.vade, hedef: b.hedef,
      hayvanIdler: s.flatMap((h) => (h.hayvanId ? [h.hayvanId] : [])), ayrinti: s.map((h) => ({ ad: h.baslik, hedef: h.hedef, vade: h.vade })) } as Is };
  }).sort((a, b) => Number(b.acil) - Number(a.acil) || a.sira - b.sira || a.is.vade.getTime() - b.is.vade.getTime());
  const isler = L.slice(0, enCok).map((x) => x.is), gosterilen = isler.reduce((n, i) => n + i.ayrinti.length, 0);
  return { isler, kalan: H.length - gosterilen, toplam: H.length };
}
