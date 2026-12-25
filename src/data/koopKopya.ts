/**
 * Sürüm 5.21: süt toplayıcının telefonundaki liste. İnternet yokken kendi üyeleri, rotası ve son dönem sütü buradan gösterilir.
 * Saklama yeri ve kuralları çiftlik kopyasıyla aynıdır (lib/kopya): kişiye özel, 30 gün geçerli, çıkışta silinir.
 * Telefon numarası ve davet kodu saklanmaz. Kopya yetki vermez; kaydı yine veritabanı denetler.
 */
import { kopyaNesli, kopyaOku, kopyaSil, kopyaYaz } from '../lib/kopya';
import type { KoopSut, KoopUye } from '../domain/kooperatif';
import type { RotaVeri } from '../domain/rota';
import { sagimIsle, sutIsle, yokIsle, type KoopBekleyen } from './koopBekleyen';
import type { KoopSagim, SutToplama } from './koopSagim';

export interface KoopKopya { koopId: string; uyeler: KoopUye[]; sut: KoopSut[]; sagim: KoopSagim[]; sutYok: string[]; toplama: { toplama: SutToplama; secildi: boolean; ek: boolean } | null; rota: RotaVeri | null }
/** Kopyası tutulan toplayıcı (yönetici ve örnek modunda yok) */
let sahip: { kim: string; koopId: string; calisanId?: string } | null = null;
let kuyruk: Promise<unknown> = Promise.resolve();
const anahtar = (kim: string) => 'koop_' + kim;

export function koopKopyaSahibi(x: typeof sahip) { sahip = x; }
export async function koopKopyaOku(kim: string, koopId: string): Promise<{ veri: KoopKopya; zaman: number } | null> {
  const k = await kopyaOku<KoopKopya>(anahtar(kim));
  return k && k !== 'eski' && k.veri.koopId === koopId ? k : null;
}
export const sadeUye = (u: KoopUye): KoopUye => ({ id: u.id, no: u.no, ad: u.ad, koy: u.koy, aktif: u.aktif, bagli: u.bagli, davetKodu: '', toplayiciId: u.toplayiciId });
/** Gelen parçayı kopyaya ekler; parçalar sırayla yazılır, çıkıştan sonra biten yazma kopyayı geri getirmez */
type Parca = Partial<Omit<KoopKopya, 'koopId'>>;
export function koopKopyaEkle(gelen: Parca | ((eski: KoopKopya) => Parca | null)): Promise<void> {
  const s = sahip, nesil = kopyaNesli();
  if (!s) return Promise.resolve();
  const is = kuyruk.then(async () => {
    const eski = (await koopKopyaOku(s.kim, s.koopId))?.veri ?? { koopId: s.koopId, uyeler: [], sut: [], sagim: [], sutYok: [], toplama: null, rota: null };
    const parca = typeof gelen === 'function' ? gelen(eski) : gelen;
    if (!parca) return;
    const rota = parca.rota && { rotalar: parca.rota.rotalar.filter((r) => r.calisanId === s.calisanId), seferler: parca.rota.seferler.filter((x) => x.calisanId === s.calisanId) };
    await kopyaYaz<KoopKopya>(anahtar(s.kim), { ...eski, ...parca, ...(rota ? { rota } : {}), ...(parca.uyeler ? { uyeler: parca.uyeler.map(sadeUye) } : {}) }, await nesil);
  }).catch(() => undefined);
  kuyruk = is;
  return is;
}
/** Gönderilen kayıt kopyaya da işlenir: internet hemen yeniden kesilip uygulama açılırsa üyenin kutusu boş görünmesin */
export const koopKopyaIsle = (L: KoopBekleyen[]) => koopKopyaEkle((e) => (e.uyeler.length ? { sut: sutIsle(e.sut, e.sagim, L), sagim: sagimIsle(e.sagim, L), sutYok: [...yokIsle(new Set(e.sutYok), L)] } : null));
export const koopKopyaRotasi = async (koopId: string): Promise<RotaVeri | null> => (sahip?.koopId === koopId ? (await koopKopyaOku(sahip.kim, koopId))?.veri.rota ?? null : null);
/** Hesabı kapatılan toplayıcının listesi telefonda kalmaz */
export const koopKopyaSil = async (kim: string) => kopyaSil(anahtar(kim), await kopyaNesli());
