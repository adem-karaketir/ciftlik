/**
 * Kooperatif paneli (önizleme): kooperatifin üyeleri ve günlük süt alımı.
 * Kooperatif yetkilisi normal giriş ekranından girer; hesabı bir kooperatife tanımlıysa doğrudan bu panel açılır.
 */
import { addDays, isoD, today } from '../lib/format';

export interface Kooperatif { id: string; ad: string; il: string; ilce: string; rol: 'yonetici' | 'personel' }
export interface KoopUye { id: string; no: string; ad: string; telefon?: string; koy?: string; aktif: boolean; /** çiftçi Agrovia'da kooperatife bağlandı mı */ bagli: boolean; davetKodu: string }
/** Bir üyenin bir gündeki süt teslimi (kg) */
export interface KoopSut { uyeId: string; tarih: string; kg: number }

/** Günlük toplam kg (tarih → kg) */
export function gunlukToplam(sut: KoopSut[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const s of sut) m.set(s.tarih, (m.get(s.tarih) ?? 0) + s.kg);
  return m;
}

/** [bas, bit] aralığında (dahil) üye başına toplam kg */
export function uyeToplam(sut: KoopSut[], bas: string, bit: string): Map<string, number> {
  const m = new Map<string, number>();
  for (const s of sut) if (s.tarih >= bas && s.tarih <= bit) m.set(s.uyeId, (m.get(s.uyeId) ?? 0) + s.kg);
  return m;
}

export interface KoopOzet { buAy: number; gecenAyAyniGun: number; dun: number; onceki: number; uye: number; bagli: number; bugunGiren: number; son30: { tarih: string; kg: number }[]; enCok: { uye: KoopUye; kg: number }[] }

export function koopOzet(uyeler: KoopUye[], sut: KoopSut[], T = today()): KoopOzet {
  const g = gunlukToplam(sut);
  const ayBas = new Date(T.getFullYear(), T.getMonth(), 1);
  const gAyBas = new Date(T.getFullYear(), T.getMonth() - 1, 1);
  const gAyAyniGun = new Date(T.getFullYear(), T.getMonth() - 1, Math.min(T.getDate(), new Date(T.getFullYear(), T.getMonth(), 0).getDate()));
  const topla = (a: Date, b: Date) => { let t = 0; for (let d = a; d <= b; d = addDays(d, 1)) t += g.get(isoD(d)) ?? 0; return t; };
  const aktif = uyeler.filter((u) => u.aktif);
  const buAyUye = uyeToplam(sut, isoD(ayBas), isoD(T));
  const bugun = isoD(T);
  return {
    buAy: topla(ayBas, T), gecenAyAyniGun: topla(gAyBas, gAyAyniGun),
    dun: g.get(isoD(addDays(T, -1))) ?? 0, onceki: g.get(isoD(addDays(T, -2))) ?? 0,
    uye: aktif.length, bagli: aktif.filter((u) => u.bagli).length,
    bugunGiren: new Set(sut.filter((s) => s.tarih === bugun && s.kg > 0).map((s) => s.uyeId)).size,
    son30: Array.from({ length: 30 }, (_, i) => { const d = isoD(addDays(T, i - 29)); return { tarih: d, kg: g.get(d) ?? 0 }; }),
    enCok: aktif.map((u) => ({ uye: u, kg: buAyUye.get(u.id) ?? 0 })).filter((x) => x.kg > 0).sort((a, b) => b.kg - a.kg).slice(0, 5),
  };
}

/** Davet kodu: karışmayan harf/rakamlarla 6 karakter (ör. K7M-4PX) */
export function davetKodu(rnd: () => number = Math.random): string {
  const H = 'ACDEFGHJKMNPRTUVWXY34679';
  const s = Array.from({ length: 6 }, () => H[Math.floor(rnd() * H.length)]).join('');
  return s.slice(0, 3) + '-' + s.slice(3);
}

// ---------------- Örnek (deneme modu) verisi ----------------
export const DEMO_KOOP: Kooperatif = { id: 'demo-koop', ad: 'Yeşilova Tarımsal Kalkınma Kooperatifi', il: 'Konya', ilce: 'Ereğli', rol: 'yonetici' };
const ADLAR: [string, string, number, boolean][] = [
  ['Ahmet Yılmaz', 'Yeşilova', 310, true], ['Mehmet Kaya', 'Yeşilova', 185, true], ['Ayşe Demir', 'Karapınar', 142, false], ['Mustafa Çelik', 'Yeşilova', 96, true],
  ['Fatma Şahin', 'Akçaşehir', 78, false], ['Hüseyin Arslan', 'Karapınar', 240, false], ['Emine Doğan', 'Akçaşehir', 64, true], ['İbrahim Koç', 'Yeşilova', 120, false],
  ['Hatice Kurt', 'Karapınar', 55, false], ['Ali Öztürk', 'Akçaşehir', 205, true], ['Zeynep Aydın', 'Yeşilova', 48, false], ['Osman Polat', 'Karapınar', 160, false],
  ['Hasan Erdoğan', 'Akçaşehir', 92, false], ['Elif Yıldız', 'Yeşilova', 37, false],
];
export function demoKoopVeri(T = today()): { uyeler: KoopUye[]; sut: KoopSut[] } {
  let tohum = 7;
  const r = () => { tohum = (tohum * 9301 + 49297) % 233280; return tohum / 233280; };
  const uyeler: KoopUye[] = ADLAR.map(([ad, koy, , bagli], i) => ({ id: 'u' + (i + 1), no: String(101 + i), ad, koy, telefon: '0532 ' + String(1000000 + i * 73519).slice(0, 3) + ' ' + String(10 + i) + ' ' + String(40 + i), aktif: true, bagli, davetKodu: davetKodu(r) }));
  const sut: KoopSut[] = [];
  for (let g = 75; g >= 1; g--) {
    const d = isoD(addDays(T, -g));
    ADLAR.forEach(([, , ort], i) => { if (r() < 0.04) return; sut.push({ uyeId: 'u' + (i + 1), tarih: d, kg: Math.round(ort * (0.9 + r() * 0.2) * (1 + 0.04 * Math.sin(g / 9))) }); });
  }
  // bugün: sabah toplamasında 9 üye girildi
  ADLAR.slice(0, 9).forEach(([, , ort], i) => sut.push({ uyeId: 'u' + (i + 1), tarih: isoD(T), kg: Math.round(ort * (0.95 + r() * 0.1)) }));
  return { uyeler, sut };
}
