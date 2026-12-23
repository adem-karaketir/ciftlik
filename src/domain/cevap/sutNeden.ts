/**
 * "Sütüm neden azaldı?" (deneme; Claude ve ChatGPT/Codex ortak önerisi, 23 Aralık 2026). İki eşit dönemin günlük ortalamasını karşılaştırır,
 * farkı LİTRE LİTRE dağıtır. Dağıtılan kalemlerin toplamı her zaman farka tam eşittir; açıklanamayan kısım saklanmaz, ayrı satırdır.
 *   1) Satışa ayrılan fark = üretim farkı − buzağıya / evde / ilaçlı / dökülen farkları
 *   2) Üretim farkı (inek inek ölçüm varsa) = iki dönemde de sağılan inekler + ayrılanlar (kuru, satılan) + yeni sağılanlar + açıklanamayan
 * Ölçülmeyen süt SIFIR SAYILMAZ: ölçümü yetmeyen ineğin değişimi "açıklanamayan"da kalır ve kaç inek olduğu söylenir.
 * Aynı günlerde kayda geçen olaylar (yem değişikliği, doğum, tedavi) NEDEN olarak değil, "bu günlerde kayda geçenler" olarak verilir.
 */
import { addDays, diffDays, fmtDs, isoD, r1, sutYaz, today } from '../../lib/format';
import type { InekSut } from '../inekSut';
import { gununSagmali, type RasyonDonem } from '../karlilik';
import { kupeKisa } from '../kupeOku';
import { woodSekli } from '../hayvanAnaliz';
import type { Hayvan, SutGun, Yem } from '../types';

export interface NedenVeri { hayvanlar: Hayvan[]; sut: Record<string, SutGun | null>; inekSut: InekSut[]; sagimSayisi: 1 | 2; rasyonGecmis?: RasyonDonem[]; yemler: Yem[] }
export type KalemTur = 'ayni' | 'ayrilan' | 'yeni' | 'acik' | 'buzagi' | 'ev' | 'ilacli' | 'dokulen' | 'diger';
/** litre: günlük ortalamaya etkisi; eksi = azalttı */
export interface NedenKalem { tur: KalemTur; ad: string; litre: number; /** ayrılan sütün iki dönemdeki günlük miktarı */ gunluk?: [number, number]; inekler?: { id: string; ad: string; once: number; sonra: number; litre: number; neden?: string }[] }
export interface SutNeden {
  durum: 'tamam' | 'yetersiz';
  /** yetersizse nedeni */ sebep?: string;
  once: { bas: Date; bit: Date; gun: number; uretim: number; satilan: number }; sonra: { bas: Date; bit: Date; gun: number; uretim: number; satilan: number };
  uretimFark: number; satilanFark: number;
  /** üretim farkının dağılımı; inek inek ölçüm yetmiyorsa boş */ uretim: NedenKalem[];
  /** üretimden satışa giderken ayrılan sütteki değişim */ ayrilan: NedenKalem[];
  /** aynı ineklerde laktasyon günü ilerledikçe zaten beklenen değişim (tahmin) */ beklenen?: number;
  /** ölçümü yetmediği için hesaba katılmayan inek sayısı */ olculemeyen: number;
  olaylar: { tarih: Date; ad: string; hayvanId?: string }[]; notlar: string[];
}

const EN_AZ_PAY = 0.7;
const top = (L: number[]) => L.reduce((a, b) => a + b, 0);
const adi = (a: Hayvan) => (a.isim ? `${a.isim} (${kupeKisa(a.kupe)})` : kupeKisa(a.kupe));

/** Sağımlarından biri girilmemiş gün eksik gündür; toplamı düşük göründüğü için karşılaştırmaya katılmaz */
export const gunTam = (g: SutGun | null | undefined, sagimSayisi: 1 | 2): g is SutGun => !!g && g.total > 0 && (!!g.tek || sagimSayisi === 1 || (g.sabah == null) === (g.aksam == null));

/** Yuvarlanan kalemlerin toplamı yuvarlanan farkı tutsun diye kalan onda birler en çok yuvarlanan kaleme yazılır */
function dengele(L: NedenKalem[], hedef: number): NedenKalem[] {
  const R = L.map((k) => ({ k, y: r1(k.litre) })); let f = Math.round((r1(hedef) - top(R.map((x) => x.y))) * 10);
  const sira = [...R].sort((a, b) => (f > 0 ? b.k.litre - b.y - (a.k.litre - a.y) : a.k.litre - a.y - (b.k.litre - b.y)));
  for (let i = 0; f !== 0 && sira.length; i = (i + 1) % sira.length) { sira[i].y = r1(sira[i].y + Math.sign(f) * 0.1); f -= Math.sign(f); }
  return R.map((x) => ({ ...x.k, litre: x.y + 0 })); // + 0: eksi sıfır yazılmaz
}

/** gun: dönem uzunluğu (1 = dün ile önceki gün, 7 = son 7 tam gün). Bugün tamamlanmadığı için hiç girmez. */
export function sutNeden(v: NedenVeri, gun: 1 | 7 | 30 = 7, T = today()): SutNeden {
  const B = [{ bas: addDays(T, -2 * gun), bit: addDays(T, -gun - 1) }, { bas: addDays(T, -gun), bit: addDays(T, -1) }];
  const donem = (p: { bas: Date; bit: Date }) => {
    const G: { d: Date; g: SutGun }[] = [];
    for (let i = 0; i < gun; i++) { const d = addDays(p.bas, i), g = v.sut[isoD(d)]; if (gunTam(g, v.sagimSayisi)) G.push({ d, g }); }
    const ort = (f: (g: SutGun) => number) => (G.length ? top(G.map((x) => f(x.g))) / G.length : 0);
    return { ...p, G, gun: G.length, uretim: ort((g) => g.total), satilan: ort((g) => g.sold), buzagi: ort((g) => g.calf), ev: ort((g) => g.ext), ilacli: ort((g) => (g.ilacli ?? 0) + (g.fark ?? 0)), dokulen: ort((g) => g.dokulen ?? 0) };
  };
  const [o, s] = B.map(donem), ozet = (x: typeof o) => ({ bas: x.bas, bit: x.bit, gun: x.gun, uretim: r1(x.uretim), satilan: r1(x.satilan) });
  const S: SutNeden = { durum: 'tamam', once: ozet(o), sonra: ozet(s), uretimFark: r1(s.uretim - o.uretim) + 0, satilanFark: r1(s.satilan - o.satilan) + 0, uretim: [], ayrilan: [], olculemeyen: 0, olaylar: [], notlar: [] };
  const gerek = Math.ceil(gun * EN_AZ_PAY);
  if (o.gun < gerek || s.gun < gerek) return { ...S, durum: 'yetersiz', sebep: `Karşılaştırmak için her dönemde en az ${gerek} tam gün süt kaydı gerekir. Önceki dönemde ${o.gun}, son dönemde ${s.gun} tam gün var.` };
  if (o.gun < gun || s.gun < gun) S.notlar.push(`Günlük ortalamalar karşılaştırıldı: önceki ${gun} günün ${o.gun}, son ${gun} günün ${s.gun} gününde tam kayıt var. Eksik günler sıfır sayılmadı.`);

  // 1) Üretimden satışa: süt nereye ayrıldı (azalış eksi, ayrılanın artması da satılanı azaltır)
  const ay: NedenKalem[] = ([['buzagi', 'Buzağıya verilen'], ['ev', 'Evde kullanılan veya elden verilen'], ['ilacli', 'İlaçlı (satılmayan)'], ['dokulen', 'Dökülen']] as const).map(([k, ad]) => ({ tur: k, ad, litre: -(s[k] - o[k]), gunluk: [r1(o[k]), r1(s[k])] as [number, number] }));
  const ayFark = s.satilan - o.satilan - (s.uretim - o.uretim), diger = ayFark - top(ay.map((k) => k.litre));
  // Dökülen süt bazı kayıtlarda satılandan düşülmüştür, bazılarında düşülmemiştir; tutmayan bölüm gizlenmez
  if (Math.abs(diger) >= 0.05) ay.push({ tur: 'diger', ad: 'Kayıttaki toplam ile ayrılanlar arasındaki fark', litre: diger });
  S.ayrilan = dengele(ay, r1(S.satilanFark - S.uretimFark)).filter((k) => k.litre !== 0);

  // 2) Üretim: inek inek
  const inek = inekDagit(v, o.G.map((x) => x.d), s.G.map((x) => x.d));
  S.olculemeyen = inek?.olculemeyen ?? 0;
  if (inek) {
    const acik = s.uretim - o.uretim - top(inek.kalemler.map((k) => k.litre));
    S.uretim = dengele([...inek.kalemler, { tur: 'acik', ad: 'Hangi inekten geldiği bilinmeyen', litre: acik }], S.uretimFark).filter((k) => k.litre !== 0 || k.inekler?.length);
    S.beklenen = inek.beklenen;
    if (inek.olculemeyen) S.notlar.push(`${inek.olculemeyen} ineğin ölçümü iki dönemi karşılaştırmaya yetmiyor; bu ineklerdeki değişim "Hangi inekten geldiği bilinmeyen" satırında kaldı.`);
    if (Math.min(...inek.gunler) < 3 && gun > 1) S.notlar.push(`İnek inek ölçüm az: önceki dönemde ${inek.gunler[0]}, son dönemde ${inek.gunler[1]} gün. İnek satırları yaklaşıktır.`);
  } else S.notlar.push('İnek inek ölçüm olmadığı için değişimin hangi ineklerden geldiği söylenemez.');
  S.olaylar = olaylar(v, B[0].bas, B[1].bit);
  return S;
}

/** Her ineğin sürünün günlük ortalamasına katkısı. Ölçüm günü: o gün sağmal olan ineklerin çoğu ölçülmüş gün. Yetmiyorsa null. */
function inekDagit(v: NedenVeri, G0: Date[], G1: Date[]) {
  const M = new Map<string, Map<string, Map<string, number>>>(); // gün → inek → sağım → litre
  for (const k of v.inekSut) if (k.litre != null) { const g = M.get(k.tarih) ?? new Map<string, Map<string, number>>(); M.set(k.tarih, g); const i = g.get(k.hayvanId) ?? new Map<string, number>(); g.set(k.hayvanId, i); i.set(k.sagim, k.litre); }
  /** O gün bütün sağımları ölçülmüş ineğin sütü; bir sağımı eksikse yok sayılır (yarım gün düşüş gibi görünür) */
  const gunluk = (d: Date, id: string): number | null => { const m = M.get(isoD(d))?.get(id); return !m ? null : m.has('tek') ? m.get('tek')! : (v.sagimSayisi === 1 ? m.size > 0 : m.has('sabah') && m.has('aksam')) ? top([...m.values()]) : null; };
  const olcum = (G: Date[]) => G.filter((d) => { const L = v.hayvanlar.filter((a) => gununSagmali(a, d)); return L.length > 0 && L.filter((a) => gunluk(d, a.id) !== null).length >= L.length * EN_AZ_PAY; });
  const D = [olcum(G0), olcum(G1)];
  if (!D[0].length || !D[1].length) return null;
  const grup: Record<'ayni' | 'ayrilan' | 'yeni', NonNullable<NedenKalem['inekler']>> = { ayni: [], ayrilan: [], yeni: [] };
  let olculemeyen = 0, beklenen = 0, beklenenVar = false;
  for (const a of v.hayvanlar) {
    const x = D.map((G) => {
      const sag = G.filter((d) => gununSagmali(a, d) || gunluk(d, a.id) !== null), L = sag.map((d) => gunluk(d, a.id)).filter((n): n is number => n !== null);
      return { pay: sag.length / G.length, n: sag.length, tam: !sag.length || L.length >= Math.max(1, sag.length * EN_AZ_PAY), ort: L.length ? top(L) / L.length : 0 };
    });
    if (!x[0].n && !x[1].n) continue;
    if (!x[0].tam || !x[1].tam) { olculemeyen++; continue; }
    const once = x[0].ort * x[0].pay, sonra = x[1].ort * x[1].pay, tur = x[0].pay === x[1].pay ? 'ayni' : x[0].pay > x[1].pay ? 'ayrilan' : 'yeni';
    const cikti = a.cikis && a.cikis.tarih <= D[1][D[1].length - 1];
    grup[tur].push({ id: a.id, ad: adi(a), once: r1(x[0].ort), sonra: r1(x[1].ort), litre: sonra - once, ...(tur === 'ayrilan' ? { neden: cikti ? 'sürüden çıktı' : a.lakt === 'Kuru' ? 'kuruya çıktı' : 'daha az gün sağıldı' } : tur === 'yeni' ? { neden: 'yeni sağılıyor' } : {}) });
    if (tur === 'ayni' && a.sonDogum) {
      const orta = (G: Date[]) => diffDays(a.sonDogum!, G[Math.floor(G.length / 2)]), g0 = orta(D[0]), g1 = orta(D[1]);
      if (g0 > 5) { beklenen += once * (woodSekli(g1) / woodSekli(g0) - 1); beklenenVar = true; }
    }
  }
  const kalem = (tur: 'ayni' | 'ayrilan' | 'yeni', ad: string): NedenKalem => ({ tur, ad, litre: top(grup[tur].map((i) => i.litre)), inekler: grup[tur].sort((p, q) => p.litre - q.litre).map((i) => ({ ...i, litre: r1(i.litre) })) });
  return { olculemeyen, gunler: [D[0].length, D[1].length] as const, beklenen: beklenenVar ? r1(beklenen) : undefined,
    kalemler: [kalem('ayni', 'Aynı ineklerin verdiği süt'), kalem('ayrilan', 'Kuruya çıkan veya sürüden ayrılan'), kalem('yeni', 'Yeni sağılmaya başlayan')].filter((k) => k.inekler!.length) };
}

function olaylar(v: NedenVeri, bas: Date, bit: Date): SutNeden['olaylar'] {
  const L: SutNeden['olaylar'] = [], ic = (d?: Date) => !!d && d >= bas && d < addDays(bit, 1), yem = new Map(v.yemler.map((y) => [y.id, y.ad]));
  for (const a of v.hayvanlar) {
    for (const x of a.olaylar ?? []) if (ic(x.tarih) && (x.olay === 'dogum' || x.olay === 'kuruya_cikarma' || x.olay === 'kizginlik')) L.push({ tarih: x.tarih, hayvanId: a.id, ad: `${adi(a)}: ${x.olay === 'dogum' ? 'doğum' : x.olay === 'kizginlik' ? 'kızgınlık' : 'kuruya çıktı'}` });
    if (a.cins === 'D' && a.sonDogum) for (const t of a.tedaviler ?? []) if (ic(t.baslangic)) L.push({ tarih: t.baslangic, hayvanId: a.id, ad: `${adi(a)}: tedavi kaydı` });
  }
  for (const r of v.rasyonGecmis ?? []) {
    const d = new Date(r.bas + 'T00:00'), hayvan = r.hedef === 'hayvan' ? v.hayvanlar.find((a) => a.id === r.anahtar) : undefined;
    if (!ic(d) || (r.hedef === 'grup' ? r.anahtar !== 'Sağmal İnek' : !hayvan)) continue;
    const once = (v.rasyonGecmis ?? []).filter((x) => x.hedef === r.hedef && x.anahtar === r.anahtar && x.bas < r.bas).sort((x, y) => y.bas.localeCompare(x.bas))[0];
    if (!once) continue; // ilk kez girilen rasyon değişiklik değildir
    const fark = [...new Set([...Object.keys(once.kalemler), ...Object.keys(r.kalemler)])].filter((id) => (once.kalemler[id] ?? 0) !== (r.kalemler[id] ?? 0)).map((id) => `${yem.get(id) ?? 'yem'} ${once.kalemler[id] ?? 0} → ${r.kalemler[id] ?? 0} kg`);
    if (fark.length) L.push({ tarih: d, ad: `${hayvan ? adi(hayvan) : 'Sağmal'} rasyonu değişti: ${fark.join(', ')}`, ...(hayvan ? { hayvanId: hayvan.id } : {}) });
  }
  return L.sort((a, b) => a.tarih.getTime() - b.tarih.getTime());
}

const isaret = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${sutYaz(Math.abs(n))}`;
/** Ekrandaki tek cümle. Sebep iddia etmez; kalemlerin en büyüğünü söyler. */
/** uretim: "ineklerin sütü, sağım sütü neden düştü" sorusunda önce sağılan süt söylenir. Satış değişmeyip üretim değiştiyse de öyle. */
export function nedenYazi(S: SutNeden, uretim = false): string {
  if (S.durum === 'yetersiz') return S.sebep!;
  const donem = +S.sonra.bas === +S.sonra.bit ? fmtDs(S.sonra.bas) : `${fmtDs(S.sonra.bas)}–${fmtDs(S.sonra.bit)}`, F = S.satilanFark, U = S.uretimFark;
  // Her ölçü kendi büyüklüğüne göre değerlendirilir; üretimin eşiği satışa bağlı değildir
  const satisVar = Math.abs(F) >= Math.max(2, S.once.satilan * 0.02), uretimVar = Math.abs(U) >= Math.max(2, S.once.uretim * 0.02);
  const iki = `satışa ayrılan ${sutYaz(S.once.satilan)} → ${sutYaz(S.sonra.satilan)}, sağılan ${sutYaz(S.once.uretim)} → ${sutYaz(S.sonra.uretim)}`;
  if (!satisVar && !uretimVar) return `Belirgin değişim yok (günde ortalama ${iki}).`;
  const once = uretim || !satisVar, X = once ? U : F;
  const K = [...S.uretim, ...(once ? [] : S.ayrilan), ...(S.uretim.length || once ? [] : [{ tur: 'acik' as const, ad: 'Üretim', litre: U }])].filter((k) => Math.sign(k.litre) === Math.sign(X)).sort((a, b) => Math.abs(b.litre) - Math.abs(a.litre)).slice(0, 2);
  const bas = !(once ? uretimVar : satisVar) ? `Sağılan süt belirgin değişmedi: günde ${sutYaz(S.once.uretim)} → ${sutYaz(S.sonra.uretim)} (${donem}).` : `${once ? 'Sağılan' : 'Satışa ayrılan'} süt günde ortalama ${sutYaz(Math.abs(X))} ${X < 0 ? 'azaldı' : 'arttı'} (${donem}).${K.length ? ` En büyük kalem${K.length > 1 ? 'ler' : ''}: ${K.map((k) => `${k.ad.toLocaleLowerCase('tr-TR')} ${isaret(k.litre)}`).join(', ')}.` : ''}`;
  return once && Math.abs(F) >= 0.1 ? `${bas} Satışa ayrılan süt ise ${sutYaz(Math.abs(F))} ${F < 0 ? 'azaldı' : 'arttı'}.` : bas;
}
