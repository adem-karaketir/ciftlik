/**
 * İlk açılış karşılaması ve üyelik öncesi davet kodu.
 * Karşılama bu cihazda bir kez kendiliğinden açılır; giriş yapmış kişiye ve doğrudan /giris'e gelene gösterilmez.
 */
const GORULDU = 'agrovia_karsilama';
export const karsilamaGoruldu = () => { try { return localStorage.getItem(GORULDU) === '1'; } catch { return true; } };
export const karsilamaIsaretle = () => { try { localStorage.setItem(GORULDU, '1'); } catch { /* yok say */ } };

/**
 * Üretici davet kodu, kişi hesap açarken kaybolmasın diye bir gün bu cihazda bekler (e-posta onayı yeni sekme açar).
 * Yalnız formu doldurur: bağlantı, kişi onaylamadan kurulmaz. Çıkışta silinir (ortak telefonda sonraki kişiye geçmesin).
 */
const DAVET = 'agrovia_davet_kodu';
export const DAVET_BEKLE_MS = 24 * 3600 * 1000;
export function bekleyenDavet(simdi = Date.now()): string | null {
  try {
    const v = JSON.parse(localStorage.getItem(DAVET) ?? 'null') as { kod?: unknown; t?: unknown } | null;
    if (!v || typeof v.kod !== 'string' || !/^[A-Z0-9]{3}-[A-Z0-9]{3}$/.test(v.kod) || typeof v.t !== 'number') return null;
    if (v.t > simdi || simdi - v.t > DAVET_BEKLE_MS) { localStorage.removeItem(DAVET); return null; }
    return v.kod;
  } catch { return null; }
}
export const davetBeklet = (kod: string, simdi = Date.now()) => { try { localStorage.setItem(DAVET, JSON.stringify({ kod, t: simdi })); } catch { /* yok say */ } };
export const davetUnut = () => { try { localStorage.removeItem(DAVET); } catch { /* yok say */ } };
