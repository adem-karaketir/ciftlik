/**
 * Sürüm 4.15: tarayıcının markasız confirm() penceresi yerine uygulamanın kendi onay paneli.
 * Kullanım: if (!(await onayla('Bu aşı kaydı silinsin mi?'))) return;
 */
export type Istek = { metin: string; evet: string; hayir: string; odakVazgec: boolean; coz: (b: boolean) => void };
let goster: ((i: Istek) => void) | null = null;
export const onayGosterici = (g: ((i: Istek) => void) | null, eski?: (i: Istek) => void) => { if (g || goster === eski) goster = g; };

/** odakVazgec: çift kayıt gibi durumlarda Enter'a basmak "Evet" sayılmasın */
export function onayla(metin: string, evet = 'Evet, sil', odakVazgec = false, hayir = 'Vazgeç'): Promise<boolean> {
  if (!goster) return Promise.resolve(window.confirm(metin));
  return new Promise((coz) => goster!({ metin, evet, hayir, odakVazgec, coz }));
}
