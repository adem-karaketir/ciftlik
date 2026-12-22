/**
 * Agrovia AI – devam soruları ("peki düvede?", "neden?"). Yalnız kullanıcının kendi eski SORULARINA bakılır; yapay zekânın eski cevapları kullanılmaz.
 * Sunucu ve örnek mod aynı kuralı kullanır.
 */
import { soruKokleri, sade } from './arama.ts';
import { ilacDevamiMi, ilacSorusuMu, teshisDevamiMi, teshisSorusuMu } from './denetim.ts';
import { yerTutucusuz } from './gizlilik.ts';
import { hastaDevamiMi, hastaMi } from './hasta.ts';
import { GECMIS_ADET } from './sinir.ts';

/** Yapay zekâya en çok bu kadar eski soru gider */
const GIDEN = 2;
const BASI = /^(peki|ya |yani|o zaman|oyleyse|o halde|bunu|bunun|buna|bunlar|onu|onun|ona|onlar|ayni|bir de|ayrica|baska|devam e[dt]|e )/;
const HAYVAN = /^(inek|ineg|buzag|duve|dana|tosun|boga|hayva|gebe|manda|sagma)/;

/** Tek başına konu olmayan sözler: "peki sonra?", "kaç gün sürer?", "devam edeyim mi" */
const DOLGU = /^(sonra|once|simdi|gun|gunde|hafta|ay|saat|sure|surer|suruy|zaman|kez|kere|defa|neden|niye|nicin|nasil|kac|kacta|kadar|peki|edeyi|baska|daha|ayni|olur|yeter|gerek|farki|onemi|onemli|tekra|hemen|tamam)$/;

const kokler = (s: string) => [...soruKokleri(yerTutucusuz(s)).keys()].filter((k) => !DOLGU.test(k));
/** Kendi başına anlaşılmayan soru: "peki düvede?", "neden?", "kaç gün sürer", "buzağıda?" */
export function devamMi(soru: string): boolean {
  const s = sade(soru).trim(), n = kokler(soru).length, kelime = s.split(/[^a-z0-9]+/).filter(Boolean).length;
  return n === 0 || n <= 2 && BASI.test(s) || n === 1 && kelime <= 2 && /(de|da|te|ta|icin|ise)[\s?!.]*$/.test(s);
}
/** Hiç konusu olmayan ilk soru: "nasıl yapacağım", "yardım et", "ne kadar" */
export const belirsizMi = (soru: string): boolean => { const K = kokler(soru); return K.length === 0 || K.every((k) => /^(yapac|yapay|yapar|yapil|yardi|bilgi|soru|sorum|anlat|lazim|istiy|bana|bisey|birse|bi|bir|sey|seyi|olmuy|olmad|edece|edeyi|ederi)$/.test(k)); };
/** Engellenen sorunun ardından gelen, kendi konusu olmayan soru */
const bosDevam = (s: string) => devamMi(s) && kokler(s).every((k) => HAYVAN.test(k));

export interface Baglam {
  /** soru (veya devamı olduğu soru) ilaç/teşhis istiyor: yapay zekâya gitmez */ engel: 'ilac' | 'teshis' | null;
  /** devam sorusunun konusu olan eski soru; konu değiştiyse veya soru kendi başına anlaşılıyorsa null */ konu: string | null;
  /** bir önceki soru hasta hayvanı anlatıyordu: bu cevapta da hastalık adı aranır */ hastaSonrasi: boolean;
  /** yapay zekâya bağlam olarak giden eski sorular (ilaç ve teşhis soruları gitmez) */ onceki: string[];
}
export function baglamKur(eski: string[], soru: string): Baglam {
  const L = eski.slice(-GECMIS_ADET);
  // Zincir: "hangi antibiyotik" → "günde kaç kez" → "peki sonra?" hepsi ilaç sorusudur
  let durum: 'ilac' | 'teshis' | null = null, bas = '';
  const tur = [...L, soru].map((q) => {
    if (ilacSorusuMu(q)) { durum = 'ilac'; bas = q; }
    else if (teshisSorusuMu(q) || hastaMi(q)) { durum = 'teshis'; bas = q; }
    else if (!(durum === 'ilac' && ilacDevamiMi(q, bas) || durum === 'teshis' && (teshisDevamiMi(q, bas) || hastaDevamiMi(q)) || durum && bosDevam(q))) durum = null;
    return durum;
  });
  const engel = tur[L.length], temiz = L.map((q, i) => ({ q, i })).filter(({ i }) => !tur[i]);
  // Bir önceki soru engellendiyse daha eski bir konuya bağlanılmaz
  const konu = !engel && L.length && !tur[L.length - 1] && devamMi(soru) ? temiz.filter(({ q }) => !devamMi(q)).pop()?.q ?? null : null;
  const son = temiz.slice(-GIDEN).map(({ q }) => q);
  return { engel, konu, hastaSonrasi: tur[L.length - 1] === 'teshis', onceki: konu && !son.includes(konu) ? [konu, ...son.slice(-(GIDEN - 1))] : son };
}
