/**
 * Sürüm 3.99: süt toplama rotaları (Bölüm 43.5.13 adım 5 – saha).
 * Yönetici rotayı kurar (ad, toplayıcı, vakit, sıklık, durak sırası); toplayıcı o günkü rotasında "Toplamaya başla"
 * ve "Bitir" der. Tamamlanan durak = o gün sütü girilen üye. Sunucuda kuralı 42. veritabanı dosyası uygular.
 */
import { mesafeM } from './konum';

export type RotaVakit = 'gun' | 'sabah' | 'aksam';
export type RotaSiklik = 'her_gun' | 'iki_gunde' | 'gunler' | 'serbest';
export interface Rota {
  id: string; ad: string; calisanId?: string; vakit: RotaVakit; siklik: RotaSiklik;
  /** ISO gün 1 Pazartesi … 7 Pazar (siklik 'gunler') */ gunler: number[];
  /** 'iki_gunde' sayımının başladığı gün (YYYY-MM-DD) */ baslangic: string;
  aktif: boolean;
  /** üye id'leri, uğrama sırasıyla */ duraklar: string[];
}
export interface RotaSefer { rotaId: string; calisanId?: string; tarih: string; basla: Date; bitis?: Date }
export interface RotaVeri { rotalar: Rota[]; seferler: RotaSefer[] }
export type RotaGirdi = Omit<Rota, 'id' | 'duraklar'> & { id?: string };

export const VAKIT_AD: Record<RotaVakit, string> = { gun: 'Gün içinde', sabah: 'Sabah', aksam: 'Akşam' };
export const SIKLIK_AD: Record<RotaSiklik, string> = { her_gun: 'Her gün', iki_gunde: '2 günde bir', gunler: 'Seçili günler', serbest: 'Serbest (gerektiğinde)' };
const GUN_KISA = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

const gunFarki = (a: string, b: string) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400e3);
const isoGun = (t: string) => ((new Date(t + 'T12:00:00Z').getUTCDay() + 6) % 7) + 1;

/** Rota bu gün (YYYY-MM-DD) toplanır mı? Serbest rota "gerektiğinde" çıkılır: plana göre hiçbir gün zorunlu değildir. */
export function rotaGunuMu(r: Pick<Rota, 'siklik' | 'gunler' | 'baslangic' | 'aktif'>, t: string): boolean {
  if (!r.aktif) return false;
  if (r.siklik === 'her_gun') return true;
  if (r.siklik === 'gunler') return r.gunler.includes(isoGun(t));
  if (r.siklik === 'iki_gunde') { const f = gunFarki(r.baslangic, t); return ((f % 2) + 2) % 2 === 0; }
  return false;
}

/** Sürüm 4.02: kooperatif sabah ve akşam topluyorsa "Gün içinde" rotası iki sağımda da gidilir */
export const vakitAdi = (v: RotaVakit, ikiSagim?: boolean) => (v === 'gun' && ikiSagim ? 'Sabah ve akşam' : VAKIT_AD[v]);
/** "Sabah • Her gün" / "Gün içinde • 2 günde bir" / "Akşam • Pzt, Çar, Cum" */
export function rotaPlanMetni(r: Pick<Rota, 'vakit' | 'siklik' | 'gunler'>, ikiSagim?: boolean): string {
  const s = r.siklik === 'gunler' ? (r.gunler.length === 7 ? 'Her gün' : [...r.gunler].sort((a, b) => a - b).map((g) => GUN_KISA[g - 1]).join(', ')) : SIKLIK_AD[r.siklik];
  return `${vakitAdi(r.vakit, ikiSagim)} • ${s}`;
}

/** Durakların sırayla düz çizgi mesafesi (km); noktası olmayan durak atlanır */
export function planliKm(noktalar: ({ lat: number; lng: number } | undefined)[]): { km: number; noktali: number } {
  const L = noktalar.filter((n): n is { lat: number; lng: number } => !!n);
  let m = 0;
  for (let i = 1; i < L.length; i++) m += mesafeM(L[i - 1], L[i]);
  return { km: m / 1000, noktali: L.length };
}

/** Bir gün için rota durumu: uğranan durak (sütü girilen üye), kg, oran, sıradaki durak */
/** Sürüm 4.02: "süt yok" işaretlenen üye de uğranmış sayılır (rota sıradakine geçer), kiloya katılmaz */
export function rotaIlerleme(r: Pick<Rota, 'duraklar'>, sutGun: Map<string, number>, yok?: Set<string>) {
  const girildi = (id: string) => (sutGun.get(id) ?? 0) > 0;
  const ugranan = r.duraklar.filter((id) => girildi(id) || !!yok?.has(id));
  const kg = r.duraklar.reduce((a, id) => a + (girildi(id) ? sutGun.get(id)! : 0), 0);
  const siradaki = r.duraklar.find((id) => !girildi(id) && !yok?.has(id));
  return { ugranan: ugranan.length, toplam: r.duraklar.length, kg, oran: r.duraklar.length ? ugranan.length / r.duraklar.length : 0, siradaki };
}

/** Rotanın (şimdiki üyelerinin) son günlerdeki sütü: en yeni gün başta */
export function rotaGecmisi(r: Pick<Rota, 'duraklar'>, sut: { uyeId: string; tarih: string; kg: number }[], gunler: string[]) {
  const D = new Set(r.duraklar);
  const m = new Map<string, { kg: number; ugranan: number }>(gunler.map((g) => [g, { kg: 0, ugranan: 0 }]));
  for (const s of sut) { const x = D.has(s.uyeId) ? m.get(s.tarih) : undefined; if (x && s.kg > 0) { x.kg += s.kg; x.ugranan++; } }
  return gunler.map((tarih) => ({ tarih, ...m.get(tarih)! }));
}

/** Rotanın bugünkü durumu: 'bitti' | 'yolda' | 'baslamadi' | 'plan_disi' */
export function rotaDurumu(r: Rota, sefer: RotaSefer | undefined, ilerleme: { ugranan: number; toplam: number }, t: string) {
  if (sefer?.bitis || (ilerleme.toplam > 0 && ilerleme.ugranan === ilerleme.toplam)) return 'bitti' as const;
  if (sefer || ilerleme.ugranan > 0) return 'yolda' as const;
  return rotaGunuMu(r, t) ? ('baslamadi' as const) : ('plan_disi' as const);
}

/** Sıradaki/önceki: listede bir öğeyi yukarı (-1) veya aşağı (+1) kaydırır */
export function kaydir<T>(L: T[], i: number, yon: -1 | 1): T[] {
  const j = i + yon;
  if (i < 0 || j < 0 || j >= L.length) return L;
  const Y = [...L];
  [Y[i], Y[j]] = [Y[j], Y[i]];
  return Y;
}

const VAKIT_SIRA = { sabah: 0, gun: 1, aksam: 2 } as const;

/** Toplayıcının (veya yöneticinin önizlediği toplayıcının) etkin rotaları: bugün planlı olanlar önce, vakit sırasıyla */
export function benimRotalarim(veri: RotaVeri | null | undefined, calisanId: string | undefined, t: string): Rota[] {
  if (!veri || !calisanId) return [];
  return veri.rotalar.filter((r) => r.aktif && r.calisanId === calisanId)
    .sort((a, b) => Number(rotaGunuMu(b, t)) - Number(rotaGunuMu(a, t)) || VAKIT_SIRA[a.vakit] - VAKIT_SIRA[b.vakit] || a.ad.localeCompare(b.ad, 'tr'));
}

/** Rotanın bugünkü seferi */
export const bugunSefer = (veri: RotaVeri | null | undefined, rotaId: string, t: string) => veri?.seferler.find((s) => s.rotaId === rotaId && s.tarih === t);
