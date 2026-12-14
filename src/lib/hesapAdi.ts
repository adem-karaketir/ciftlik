/** Kullanıcı adı ve geçici şifre yardımcıları (çiftlik personeli – Sürüm 3.13 – ve kooperatif çalışanı – Sürüm 3.91 – için ortak) */
export const KADI = /^[a-z0-9][a-z0-9._]{2,29}$/;
export const sifreUygun = (s: string) => s.length >= 8 && /[A-Za-zÇĞİÖŞÜçğıöşü]/.test(s) && /\d/.test(s);
/** Sürüm 4.14: okunması kolay ama tahmini zor geçici şifre (iki kelime + 4 rakam, ~25 bit, en az 12 karakter): ör. "yonca-tarla-4827" */
export const SIFRE_KELIME = ['tarla', 'ahir', 'yonca', 'buzagi', 'saman', 'mera', 'koyun', 'inek', 'arpa', 'bugday', 'yayla', 'pinar',
  'dere', 'bahar', 'ceviz', 'elma', 'kuzu', 'toprak', 'hasat', 'pancar', 'misir', 'dut', 'kavak', 'ayva', 'erik', 'nane', 'kekik',
  'harman', 'cayir', 'kuyu', 'koru', 'tepe', 'vadi', 'orman', 'yaprak', 'fidan', 'kiraz', 'zeytin', 'incir', 'badem'];
export function geciciSifre() {
  const r = new Uint32Array(3); crypto.getRandomValues(r);
  const K = SIFRE_KELIME;
  return `${K[r[0] % K.length]}-${K[r[1] % K.length]}-${String(1000 + (r[2] % 9000))}`;
}
/** Ad soyaddan kullanıcı adı önerisi: "Mehmet Yılmaz" → "mehmet.yilmaz" */
export const kadiOner = (ad: string) => ad.toLocaleLowerCase('tr-TR').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
  .trim().replace(/\s+/g, '.').replace(/[^a-z0-9._]/g, '').slice(0, 30);
