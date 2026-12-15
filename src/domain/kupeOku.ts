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
 * Elle küpe girişi (Sürüm 3.80; 3.81'de düzeltildi). Türkiye sığır küpesinin resmî numarası "TR" + 2 rakam il kodu + 10 rakam sıra no'dur
 * (ör. TR50 0000773273). Küpenin üzerinde sıra numarasının baştaki sıfırları basılmaz ("TR 50" ve altında "773273"),
 * bu yüzden kullanıcı il kodunu ve küpede gördüğü numarayı yazar; baştaki sıfırları uygulama ekler.
 */
export const KUPE_HANE = 12;
export const IL_HANE = 2;
export const NO_HANE = 10;
/** Yazılan/yapıştırılan metinden (baştaki TR atılarak) en çok 12 rakam */
export const kupeRakam = (s: string) => s.toUpperCase().replace(/^\s*T\s*R/, '').replace(/\D/g, '').slice(0, KUPE_HANE);
/** Kayıtlı/okunan küpeyi il kodu ve sıra no'ya ayırır (sıra no baştaki sıfırlar atılmış hâliyle, küpede basıldığı gibi) */
export function kupeParca(s: string): { il: string; no: string } {
  const bos = /^\s*TR\?\?(\d*)\s*$/i.exec(s); // il kodu okunamamış/yazılmamış, yalnız numara var
  if (bos) return { il: '', no: bos[1].replace(/^0+/, '').slice(0, NO_HANE) };
  const r = kupeRakam(s);
  return { il: r.slice(0, IL_HANE), no: r.slice(IL_HANE).replace(/^0+/, '') };
}
/** İl kodu + küpedeki numara → resmî biçim (TR + 12 rakam); eksikse olduğu kadarı ("TR5", "TR50"); il kodu yoksa "TR??773273" */
export function kupeBirlestir(il: string, no: string): string {
  const i = il.replace(/\D/g, '').slice(0, IL_HANE), n = no.replace(/\D/g, '').replace(/^0+/, '').slice(0, NO_HANE);
  if (!i && !n) return '';
  if (!i) return 'TR??' + n;
  return 'TR' + i + (i.length === IL_HANE && n ? n.padStart(NO_HANE, '0') : n);
}
/** "TR50773273" gibi sıfırları eksik okunan/yazılan TR küpesini resmî biçime çevirir; TR küpesi değilse olduğu gibi bırakır */
export function kupeNormal(s: string): string {
  const t = s.replace(/[\s\-.]/g, '').toUpperCase();
  if (!/^TR\d{3,12}$/.test(t)) return s;
  const { il, no } = kupeParca(t);
  return kupeBirlestir(il, no);
}
const ilGecerli = (il: string) => il.length === IL_HANE && +il >= 1 && +il <= 81;
/** Tam ve doğru biçimde TR küpesi mi (TR + 12 rakam, il kodu 01–81; boşluklar yok sayılır) */
export const kupeTam = (s: string) => new RegExp(`^TR\\d{${KUPE_HANE}}$`).test(s.replace(/\s/g, '').toUpperCase()) && ilGecerli(kupeRakam(s).slice(0, IL_HANE)) && /[1-9]/.test(kupeRakam(s).slice(IL_HANE));
/** TR küpesi eksik/yanlışsa kullanıcıya gösterilecek uyarı; doğruysa undefined */
export function kupeHaneHatasi(s: string): string | undefined {
  if (kupeTam(s)) return undefined;
  const { il, no } = kupeParca(s);
  if (il.length < IL_HANE) return "İl kodunu yazın: küpede TR'nin yanındaki 2 rakam (ör. 50).";
  if (!ilGecerli(il)) return 'İl kodu 01 ile 81 arasında olmalı.';
  if (!no) return 'Küpedeki numarayı yazın (il kodunun altındaki büyük rakamlar).';
  return 'Küpe numarası eksik veya hatalı.';
}
/** Ekranda okunaklı gösterim: TR50 0000773273 */
export const kupeGoster = (s: string) => (kupeTam(s) ? 'TR' + kupeRakam(s).slice(0, IL_HANE) + ' ' + kupeRakam(s).slice(IL_HANE) : s);
/** Sürüm 4.20: listelerde kısa gösterim – il kodundan sonraki baştaki sıfırlar atılır: TR500000503112 → "TR50 503112".
 *  Tam numara hayvanın kendi sayfasında görünür. TR küpesi değilse olduğu gibi döner. */
export const kupeKisa = (s: string) => (kupeTam(s) ? 'TR' + kupeRakam(s).slice(0, IL_HANE) + ' ' + kupeRakam(s).slice(IL_HANE).replace(/^0+/, '') : s);
/** Listelerde hayvanın adı: ismi varsa ismi, yoksa kısa küpesi */
/** Sürüm 4.24: serbest metindeki tam küpeleri kısaltır ("TR510001068954 • Karabaş" → "TR51 1068954 • Karabaş"). */
export const metinKupeKisa = (s: string) => s.replace(/TR\d{12}(?!\d)/g, (m) => kupeKisa(m));
export const hayvanAdi = (a: { isim?: string; kupe: string }) => a.isim || kupeKisa(a.kupe);
