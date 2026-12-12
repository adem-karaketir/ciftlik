/** Kullanıcı adı ve geçici şifre yardımcıları (çiftlik personeli – Sürüm 3.13 – ve kooperatif çalışanı – Sürüm 3.91 – için ortak) */
export const KADI = /^[a-z0-9][a-z0-9._]{2,29}$/;
export const sifreUygun = (s: string) => s.length >= 8 && /[A-Za-zÇĞİÖŞÜçğıöşü]/.test(s) && /\d/.test(s);
/** Okunması kolay geçici şifre (karışan harfler yok): ör. "tarla-4827" */
export function geciciSifre() {
  const K = ['tarla', 'ahir', 'yonca', 'buzagi', 'saman', 'mera', 'koyun', 'inek', 'arpa', 'bugday', 'yayla', 'pinar'];
  const r = new Uint32Array(2); crypto.getRandomValues(r);
  return `${K[r[0] % K.length]}-${String(1000 + (r[1] % 9000))}`;
}
/** Ad soyaddan kullanıcı adı önerisi: "Mehmet Yılmaz" → "mehmet.yilmaz" */
export const kadiOner = (ad: string) => ad.toLocaleLowerCase('tr-TR').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
  .trim().replace(/\s+/g, '.').replace(/[^a-z0-9._]/g, '').slice(0, 30);
