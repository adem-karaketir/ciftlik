/**
 * Küpe fotoğrafından okunan yazıdan küpe numarası çıkarma (Sürüm 3.55; Bölüm 7.1).
 * Türkiye sığır küpesi: "TR" + il kodu + sıra numarası (ör. TR50 0000542986 → TR500000542986, 12 rakam).
 * Okuma (OCR) hatalarında sık karışan harfler rakama çevrilir (O→0, I/L→1, S→5, B→8 …).
 */
const KARISAN: Record<string, string> = { O: '0', Q: '0', D: '0', U: '0', I: '1', L: '1', '|': '1', '!': '1', J: '1', Z: '2', A: '4', S: '5', G: '6', T: '7', B: '8', g: '9' };
const rakamla = (s: string) => s.split('').map((c) => (/\d/.test(c) ? c : KARISAN[c] ?? KARISAN[c.toUpperCase()] ?? '')).join('');

/** En olası küpe numarası; bulunamazsa undefined. En çok 12 rakam alınır. */
export function kupeBul(metin: string): string | undefined {
  const t = metin.toUpperCase().replace(/[İ]/g, 'I');
  // "TR" (veya sık okunan "1R", "TP") başlangıcı
  const m = /(?:^|[^A-Z0-9])(TR|1R|TP|IR)(?=[\s\-.:]*[0-9OIL])/.exec(t) ?? /(TR)/.exec(t);
  if (m) {
    const sonra = t.slice(m.index + m[0].length);
    // Bir sonraki büyük harf öbeğine (ör. ikinci "TR" veya marka yazısı) kadar olan rakamlar
    const parca = sonra.split(/\bTR\b/)[0];
    const r = rakamla(parca.replace(/[\s\-.:/]/g, '')).slice(0, 12);
    if (r.length >= 8) return 'TR' + r;
  }
  // "TR" okunamadıysa: en uzun rakam dizisi (boşluklarla bölünmüş olabilir)
  const diziler = t.split(/\n/).map((s) => s.replace(/[\s\-.]/g, '')).map((s) => (s.match(/\d+/g) ?? []).join(''));
  const hepsi = diziler.join('');
  const enUzun = [...diziler].sort((a, b) => b.length - a.length)[0] ?? '';
  const r = (enUzun.length >= 8 ? enUzun : hepsi).slice(0, 12);
  return r.length >= 8 ? 'TR' + r : undefined;
}

/** Elle düzeltilen numaranın biçimi uygun mu (TR + 8–12 rakam) */
export const kupeGecerli = (s: string) => /^TR\d{8,12}$/.test(s.replace(/\s/g, '').toUpperCase());

/**
 * Elle küpe girişi (Sürüm 3.80): Türkiye sığır küpesi "TR" + 12 rakam (2 rakam il kodu + 10 rakam sıra no).
 * "TR" alanda sabit yazılıdır; kullanıcı yalnız rakamları girer, 12'den fazlası alınmaz.
 */
export const KUPE_HANE = 12;
/** Yazılan/yapıştırılan metinden (baştaki TR atılarak) en çok 12 rakam */
export const kupeRakam = (s: string) => s.toUpperCase().replace(/^\s*T\s*R/, '').replace(/\D/g, '').slice(0, KUPE_HANE);
/** Tam ve doğru biçimde TR küpesi mi (TR + 12 rakam; boşluklar yok sayılır) */
export const kupeTam = (s: string) => new RegExp(`^TR\\d{${KUPE_HANE}}$`).test(s.replace(/\s/g, '').toUpperCase());
/** TR küpesi eksik/fazlaysa kullanıcıya gösterilecek uyarı; doğruysa undefined */
export function kupeHaneHatasi(s: string): string | undefined {
  if (kupeTam(s)) return undefined;
  const n = kupeRakam(s).length;
  return `Küpe numarası TR'den sonra ${KUPE_HANE} rakam olmalı; şu an ${n} rakam var${n < KUPE_HANE ? ` (${KUPE_HANE - n} eksik)` : ''}.`;
}
