/**
 * Telefon numarası denetimi (Sürüm 4.33; rapor 4 koop U-03). Türkiye numarası: alan kodu ile 10 rakam
 * (cep 5xx, sabit 2xx/3xx/4xx), başında 0, +90 veya 90 olabilir. Boşluk, tire, nokta ve parantez kabul edilir; harf edilmez.
 * Kayıtta tek biçim kullanılır: "0532 111 22 33".
 */
export type TelefonSonuc = { ok: true; deger: string } | { ok: false; hata: string };

export function telefonKontrol(ham: string | null | undefined, zorunlu = false): TelefonSonuc {
  const s = (ham ?? '').trim();
  if (!s) return zorunlu ? { ok: false, hata: 'Telefon numarasını yazın.' } : { ok: true, deger: '' };
  if (!/^[\d\s+().\-/]+$/.test(s) || (s.includes('+') && !/^\+/.test(s))) return { ok: false, hata: 'Telefonda yalnız rakam olmalı (ör. 0532 111 22 33).' };
  let r = s.replace(/\D/g, '');
  if (r.length === 12 && r.startsWith('90')) r = r.slice(2);
  else if (r.length === 11 && r.startsWith('0')) r = r.slice(1);
  if (r.length !== 10) return { ok: false, hata: `Telefon 10 rakam olmalı (başında 0 ile 11); şu an ${s.replace(/\D/g, '').length} rakam.` };
  if (!/^[2-5]/.test(r)) return { ok: false, hata: 'Geçerli bir numara değil: cep 05.. ile, sabit hat 02../03../04.. ile başlar.' };
  return { ok: true, deger: `0${r.slice(0, 3)} ${r.slice(3, 6)} ${r.slice(6, 8)} ${r.slice(8)}` };
}

/** WhatsApp (wa.me) için ülke kodlu rakamlar: "0532 111 22 33" → "905321112233"; geçersizse null */
export function telefonWa(ham: string | null | undefined): string | null {
  const t = telefonKontrol(ham, true);
  return t.ok ? '90' + t.deger.replace(/\D/g, '').slice(1) : null;
}
