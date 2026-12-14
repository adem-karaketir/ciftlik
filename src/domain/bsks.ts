/**
 * Sürüm 4.18: BSKS İcmal-1 – kooperatifin aylık üye süt listesi (Bölüm 43; rakip/pazar raporu madde 4).
 * Her üye için TÜRKVET işletme no, sağmal inek sayısı ve ayın süt toplamı; inek başına günlük süt olağan dışıysa uyarı.
 * Resmî şablon kooperatifin elindeki örnekle karşılaştırılmalıdır; TC kimlik no Agrovia'da tutulmaz.
 */
export interface BsksBilgi { isletmeNo?: string; inekSayisi?: number }
export interface BsksSatir { uyeId: string; no: string; ad: string; koy?: string; isletmeNo?: string; inek?: number; kg: number; gun: number; kgInekGun?: number; uyarilar: string[] }

/** İnek başına günlük süt bu aralığın dışındaysa uyarılır (kg) */
export const BSKS_ALT = 3, BSKS_UST = 40;

/** "tr 42 0000 123456" → "TR420000123456"; biçim yanlışsa undefined */
export function isletmeNoNormal(s: string): string | undefined {
  const t = s.toUpperCase().replace(/[\s\-.]/g, '');
  if (!t) return undefined;
  const k = /^\d+$/.test(t) ? 'TR' + t : t;
  return /^TR\d{6,14}$/.test(k) ? k : undefined;
}

/** Ayın kaç günü hesaba girer: geçmiş ay tam, bu ay bugüne kadar */
export function aySayilanGun(ay: Date, bugun: Date): number {
  const son = new Date(ay.getFullYear(), ay.getMonth() + 1, 0).getDate();
  return ay.getFullYear() === bugun.getFullYear() && ay.getMonth() === bugun.getMonth() ? bugun.getDate() : son;
}

export function bsksSatirlari(satirlar: { uye: { id: string; no: string; ad: string; koy?: string }; kg: number; gun: number }[], bilgi: Map<string, BsksBilgi>, gunSayisi: number): BsksSatir[] {
  return satirlar.filter((x) => x.kg > 0).map((x) => {
    const b = bilgi.get(x.uye.id) ?? {};
    const u: string[] = [];
    if (!b.isletmeNo) u.push('İşletme no yok');
    let kgInekGun: number | undefined;
    if (b.inekSayisi == null) u.push('İnek sayısı yok');
    else if (b.inekSayisi === 0) u.push('Süt var ama inek sayısı 0');
    else {
      kgInekGun = Math.round((x.kg / b.inekSayisi / gunSayisi) * 10) / 10;
      if (kgInekGun > BSKS_UST) u.push(`İnek başına günde ${String(kgInekGun).replace('.', ',')} kg: çok yüksek, inek sayısını kontrol edin`);
      else if (kgInekGun < BSKS_ALT) u.push(`İnek başına günde ${String(kgInekGun).replace('.', ',')} kg: çok düşük, inek sayısını kontrol edin`);
    }
    return { uyeId: x.uye.id, no: x.uye.no, ad: x.uye.ad, koy: x.uye.koy, isletmeNo: b.isletmeNo, inek: b.inekSayisi, kg: x.kg, gun: x.gun, kgInekGun, uyarilar: u };
  });
}
