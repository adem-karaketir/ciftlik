/**
 * Sürüm 3.97: kooperatif mesai saatleri ve süt toplayıcının konumu (Bölüm 43.5.13 adım 5, Seçenek A).
 * Konum yalnız mesai saatinde, toplayıcının onayıyla ve uygulaması açıkken alınır; yalnız yönetici görür.
 * Sunucuda kuralı 40. veritabanı dosyası uygular; buradakiler ekran ve deneme modu içindir.
 */
export interface KoopMesai { /** ISO gün: 1 Pazartesi … 7 Pazar */ gunler: number[]; bas: string; bit: string }
export type KonumKaynak = 'ara' | 'kayit';
export interface KonumNokta { calisanId: string; zaman: Date; lat: number; lng: number; dogruluk?: number; kaynak: KonumKaynak; uye?: string }
export interface KonumCalisan { id: string; ad: string; aktif: boolean; onay?: Date; son?: Date }
export interface KonumGunu { mesai: KoopMesai | null; mesaide: boolean; calisanlar: KonumCalisan[]; noktalar: KonumNokta[] }
export interface KonumBen { mesai: KoopMesai | null; onay?: Date; mesaide: boolean; toplayici: boolean }

export const VARSAYILAN_MESAI: KoopMesai = { gunler: [1, 2, 3, 4, 5, 6], bas: '06:00', bit: '18:00' };
export const GUN_AD = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
export const GUN_KISA = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

const dk = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + (m || 0); };

/** Türkiye saatiyle gün (1–7) ve gün içindeki dakika */
export function trSaat(an: Date): { gun: number; dk: number } {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Istanbul', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(an);
  const g = p.find((x) => x.type === 'weekday')?.value ?? 'Mon';
  const gun = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(g) + 1;
  return { gun, dk: Number(p.find((x) => x.type === 'hour')?.value ?? 0) * 60 + Number(p.find((x) => x.type === 'minute')?.value ?? 0) };
}

/** Şu an mesai mi (başlangıç dahil, bitiş hariç; Türkiye saati) */
export function mesaide(m: KoopMesai | null | undefined, an: Date): boolean {
  if (!m) return false;
  const t = trSaat(an);
  return m.gunler.includes(t.gun) && t.dk >= dk(m.bas) && t.dk < dk(m.bit);
}

/** "Pazartesi–Cumartesi, 06:00–18:00" / "Pzt, Çar, Cum • 07:00–17:00" */
export function mesaiMetni(m: KoopMesai, kisa = false): string {
  const G = [...new Set(m.gunler)].sort((a, b) => a - b);
  const ad = kisa ? GUN_KISA : GUN_AD;
  // ardışık günleri aralık olarak yaz
  const parca: string[] = [];
  for (let i = 0; i < G.length; ) {
    let j = i;
    while (j + 1 < G.length && G[j + 1] === G[j] + 1) j++;
    parca.push(j - i >= 2 ? `${ad[G[i] - 1]}–${ad[G[j] - 1]}` : G.slice(i, j + 1).map((g) => ad[g - 1]).join(', '));
    i = j + 1;
  }
  const gunler = G.length === 7 ? 'Her gün' : parca.join(', ');
  return `${gunler}${kisa ? ' • ' : ', '}${m.bas}–${m.bit}`;
}

/** Mesai formu denetimi: hata metni veya null */
export function mesaiHatasi(m: KoopMesai): string | null {
  if (!m.gunler.length) return 'En az bir mesai günü seçin.';
  if (!/^\d{2}:\d{2}$/.test(m.bas) || !/^\d{2}:\d{2}$/.test(m.bit)) return 'Saatleri SS:DD biçiminde yazın.';
  if (dk(m.bas) >= dk(m.bit)) return 'Mesai bitişi başlangıçtan sonra olmalı.';
  return null;
}

/** İki nokta arası mesafe (metre) */
export function mesafeM(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371000, r = Math.PI / 180;
  const x = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

/**
 * Ara nokta gönderilmeli mi: ilk nokta; 3 dakikadan sonra 30 m'den fazla yer değiştirdiyse; ya da 10 dakika geçtiyse.
 * (Sunucu dakikada birden sık ara noktayı zaten almaz.)
 */
export function araGonder(son: { lat: number; lng: number; zaman: number } | null, yeni: { lat: number; lng: number }, simdi: number): boolean {
  if (!son) return true;
  const gecen = simdi - son.zaman;
  if (gecen < 60_000) return false;
  return (gecen >= 180_000 && mesafeM(son, yeni) > 30) || gecen >= 600_000;
}

/** Toplayıcı başına günün özeti: nokta sayısı, süt kaydı noktası, ilk ve son nokta, yaklaşık yol (km) */
export function konumOzet(noktalar: KonumNokta[], calisanId: string) {
  const L = noktalar.filter((n) => n.calisanId === calisanId).sort((a, b) => a.zaman.getTime() - b.zaman.getTime());
  let yol = 0;
  for (let i = 1; i < L.length; i++) yol += mesafeM(L[i - 1], L[i]);
  return { adet: L.length, kayit: L.filter((n) => n.kaynak === 'kayit').length, ilk: L[0], son: L[L.length - 1], km: yol / 1000 };
}

/** Haritada toplayıcı renkleri (açık ve koyu temada okunur) */
export const KONUM_RENK = ['#2563eb', '#d97706', '#9333ea', '#0d9488', '#dc2626', '#4d7c0f', '#db2777', '#0369a1'];

// ---------- Deneme modu: örnek kooperatifin iki toplayıcısının bugünkü güzergâhı (Konya Ereğli çevresi) ----------
const DEMO_GUZERGAH: Record<string, [number, number][]> = {
  // Yeşilova yönü (merkezden kuzeydoğuya)
  c1: [[37.5126, 34.0466], [37.5205, 34.0571], [37.5288, 34.0702], [37.5361, 34.0815], [37.5420, 34.0938], [37.5466, 34.1052], [37.5513, 34.1170], [37.5482, 34.1291], [37.5409, 34.1336], [37.5331, 34.1248], [37.5240, 34.1062], [37.5160, 34.0790]],
  // Karapınar yönü (merkezden batıya)
  c2: [[37.5126, 34.0466], [37.5104, 34.0322], [37.5071, 34.0170], [37.5046, 34.0012], [37.5012, 33.9861], [37.4985, 33.9713], [37.5037, 33.9590], [37.5118, 33.9627], [37.5163, 33.9775], [37.5150, 33.9956], [37.5139, 34.0180]],
};
const DEMO_UYE: Record<string, string[]> = { c1: ['1 – Mehmet Yılmaz', '2 – Ayşe Demir', '3 – Hasan Kaya'], c2: ['6 – Ali Çelik', '7 – Fatma Şahin'] };

/**
 * Örnek noktalar: mesai başından şimdiye (mesai bittiyse bitişe) kadar her ~12 dakikada bir, güzergâh boyunca;
 * birkaç durakta süt kaydı noktası. Bugün mesai günü değilse ya da mesai başlamadıysa boş.
 */
export function demoKonumlar(m: KoopMesai | null, gun: Date, simdi: Date, calisanlar: string[] = ['c1', 'c2']): KonumNokta[] {
  if (!m) return [];
  const bas = new Date(gun); bas.setHours(Math.floor(dk(m.bas) / 60), dk(m.bas) % 60, 0, 0);
  const bit = new Date(gun); bit.setHours(Math.floor(dk(m.bit) / 60), dk(m.bit) % 60, 0, 0);
  const isoGun = ((gun.getDay() + 6) % 7) + 1;
  if (!m.gunler.includes(isoGun)) return [];
  const son = Math.min(bit.getTime(), simdi.getTime());
  if (son <= bas.getTime()) return [];
  const N: KonumNokta[] = [];
  calisanlar.forEach((id, ci) => {
    const G = DEMO_GUZERGAH[id] ?? DEMO_GUZERGAH.c1;
    const toplam = (bit.getTime() - bas.getTime()) * 0.55; // güzergâh mesainin ilk yarısında biter
    const adim = 12 * 60_000;
    let k = 0;
    for (let t = bas.getTime() + ci * 4 * 60_000; t <= son; t += adim, k++) {
      const oran = Math.min(1, (t - bas.getTime()) / toplam);
      const f = oran * (G.length - 1), i = Math.floor(f), r = f - i;
      const a = G[i], b = G[Math.min(i + 1, G.length - 1)];
      const kayit = oran < 1 && k > 0 && k % 4 === 0;
      N.push({ calisanId: id, zaman: new Date(t), lat: a[0] + (b[0] - a[0]) * r, lng: a[1] + (b[1] - a[1]) * r, dogruluk: 12 + ((k * 7) % 20),
        kaynak: kayit ? 'kayit' : 'ara', uye: kayit ? DEMO_UYE[id]?.[(k / 4 - 1) % (DEMO_UYE[id]?.length ?? 1)] : undefined });
      if (oran >= 1) break; // güzergâh bitti
    }
  });
  return N.sort((a, b) => a.zaman.getTime() - b.zaman.getTime());
}
