/** Kullanıcıların çevrimiçi / son görülme durumu (Sürüm 3.14) */
/** Son 3 dakikada sinyal gelen kullanıcı çevrimiçidir */
export const CEVRIMICI_SN = 180;
export function durum(k: { ben: boolean; aktif: boolean; son_gorulme?: string | null; son_giris: string | null }, simdi = Date.now()): { cevrimici: boolean; metin: string } {
  if (!k.aktif) return { cevrimici: false, metin: 'Pasif hesap' };
  if (k.ben) return { cevrimici: true, metin: 'Çevrimiçi' };
  const z = k.son_gorulme ?? k.son_giris;
  if (!z) return { cevrimici: false, metin: 'Hiç girmedi' };
  const sn = Math.max(0, (simdi - new Date(z).getTime()) / 1000);
  if (k.son_gorulme && sn <= CEVRIMICI_SN) return { cevrimici: true, metin: 'Çevrimiçi' };
  const dk = Math.round(sn / 60);
  const d = new Date(z), bugun = new Date(simdi);
  const dun = new Date(simdi); dun.setDate(dun.getDate() - 1);
  const saat = d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  const metin = dk < 60 ? `${Math.max(1, dk)} dk önce`
    : d.toDateString() === bugun.toDateString() ? `bugün ${saat}`
    : d.toDateString() === dun.toDateString() ? `dün ${saat}`
    : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) + ' ' + saat;
  return { cevrimici: false, metin: 'Son görülme: ' + metin };
}
