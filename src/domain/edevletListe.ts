/**
 * Sürüm 4.16: e-Devlet "Üzerime Kayıtlı Büyükbaş Hayvan Listelerini Sorgulama" sonucundan sürü okuma (Bölüm 7.2).
 * Agrovia e-Devlet'e bağlanmaz ve şifre istemez: kullanıcı listeyi kendi telefonunda açar, ya belgeyi (PDF) indirip yükler
 * ya da sayfadaki tabloyu kopyalayıp yapıştırır. Tablonun sütun sırası bilinmediği için her satırda küpe, tarih, cinsiyet ve ırk aranır:
 * satırdaki ilk küpe hayvanın, ikincisi annenin küpesidir; birden çok tarih varsa en eskisi doğum tarihidir.
 */
import { irkBul, tarihOku } from './edevlet';
import { kupeBirlestir, kupeNormal, kupeTam } from './kupeOku';
import { kupeAnahtar } from './hayvan';

export const EDEVLET_LISTE_URL = 'https://www.turkiye.gov.tr/gtvh-uzerime-kayitli-buyukbas-hayvan-listelerini-sorgulama';

/** Karşılaştırma anahtarı: "TR34 0001" ile "TR34 0000000001" aynı küpe sayılır. */
export const listeAnahtar = (s: string) => kupeAnahtar(kupeNormal(s));

export interface ListeHayvan { kupe: string; anneKupe?: string; dob?: Date; cins?: 'D' | 'E'; irk?: string; satir: string }

const KUPE_RE = /T\s?R[\s-]?(\d{2})[\s-]?(\d{4,10})(?!\d)/gi;
const TARIH_RE = /\d{1,2}[./-]\d{1,2}[./-]\d{4}/g;
const TARIH_VAR = /\d{1,2}[./-]\d{1,2}[./-]\d{4}/;
const kucuk = (s: string) => s.toLocaleLowerCase('tr-TR');

function kupeAra(s: string, haric?: Set<string>): { kupe: string; i: number; son: number }[] {
  const L: { kupe: string; i: number; son: number }[] = [];
  for (const m of s.matchAll(KUPE_RE)) {
    const k = kupeBirlestir(m[1], m[2]);
    if (kupeTam(k) && !haric?.has(k)) L.push({ kupe: k, i: m.index!, son: m.index! + m[0].length });
  }
  return L;
}

/**
 * Sürüm 4.22: e-Devlet tablosunun ilk sütunu "İşletme No"dur (TR500000020230 gibi) ve küpe numarasıyla aynı biçimdedir.
 * Her satırın başında tekrar eden bu numara hayvan sanılmasın diye ayıklanır.
 */
function isletmeNolari(satirlar: string[], tum: string): Set<string> {
  const S = new Set<string>();
  const ilk = new Map<string, number>();
  for (const s of satirlar) { const K = kupeAra(s); if (K.length >= 2) ilk.set(K[0].kupe, (ilk.get(K[0].kupe) ?? 0) + 1); }
  for (const [k, n] of ilk) if (n >= 2 && n >= satirlar.length * 0.6) S.add(k);
  if (!S.size && /[iİı]şletme|isletme/i.test(tum)) {
    // Hücreler alt alta geldiyse: neredeyse her hayvanda bir kez geçen numara işletme numarasıdır
    const say = new Map<string, number>();
    for (const k of kupeAra(tum)) say.set(k.kupe, (say.get(k.kupe) ?? 0) + 1);
    const hayvan = (kucuk(tum).match(/(^|[^\p{L}])(d[iı][sş][iı]|erkek)(?=[^\p{L}]|$)/gu) ?? []).length;
    for (const [k, n] of say) if (hayvan > 0 && n >= 2 && n >= hayvan * 0.8) S.add(k);
  }
  return S;
}

const cinsBul = (s: string): 'D' | 'E' | undefined => {
  const k = kucuk(s);
  if (/(^|[^\p{L}])d[iı][sş][iı]([^\p{L}]|$)/u.test(k)) return 'D';
  if (/(^|[^\p{L}])erkek([^\p{L}]|$)/u.test(k)) return 'E';
  return undefined;
};

function satirOku(satir: string, kupeL: { kupe: string; i: number; son: number }[]): ListeHayvan {
  // Küpelerin içindeki rakamlar tarih sanılmasın
  let temiz = satir;
  for (const k of [...kupeL].reverse()) temiz = temiz.slice(0, k.i) + ' ' + temiz.slice(k.son);
  const tarihler = (temiz.match(TARIH_RE) ?? []).map(tarihOku).filter((d): d is Date => !!d).sort((a, b) => a.getTime() - b.getTime());
  return {
    kupe: kupeL[0].kupe, anneKupe: kupeL[1] && kupeL[1].kupe !== kupeL[0].kupe ? kupeL[1].kupe : undefined,
    dob: tarihler[0], cins: cinsBul(temiz), irk: irkBul(temiz), satir: satir.replace(/\s+/g, ' ').trim().slice(0, 200),
  };
}

const bilgiVar = (s: string) => TARIH_VAR.test(s) || !!cinsBul(s);

/** Yapıştırılan metni veya PDF'ten çıkan yazıyı okur; aynı küpe bir kez alınır. */
export function edevletListeOku(metin: string): ListeHayvan[] {
  const t = metin.replace(/\r\n?/g, '\n').replace(/\u00A0/g, ' ');
  const isl = isletmeNolari(t.split('\n').filter((s) => kupeAra(s).length), t);
  const kupeler = (s: string) => kupeAra(s, isl);
  const satirlar = t.split('\n').filter((s) => kupeler(s).length);
  // Tablo satır satır geldiyse (her satırda küpe ile birlikte tarih/cinsiyet var) satır satır okunur;
  // telefonda hücreler alt alta geldiyse metin küpe yerlerinden bölünür.
  const satirKip = satirlar.length > 0 && satirlar.filter(bilgiVar).length * 2 >= satirlar.length;
  const sonuc: ListeHayvan[] = [];
  if (satirKip) {
    for (const s of satirlar) sonuc.push(satirOku(s, kupeler(s)));
  } else {
    const tek = t.replace(/\n+/g, ' \n ');
    const K = kupeler(tek);
    let i = 0;
    while (i < K.length) {
      // Hayvanın küpesinden sonra bilgi yoksa (anne sütunu önce) ya da bir sonraki küpeden sonra bilgi yoksa (anne sütunu sonra),
      // bir sonraki küpe bu hayvanın annesidir
      const parca = (a: number) => tek.slice(K[a].son, a + 1 < K.length ? K[a + 1].i : undefined);
      let j = i + 1;
      if (j < K.length && (!bilgiVar(parca(i)) || !bilgiVar(parca(j)))) j++;
      const bitis = j < K.length ? K[j].i : tek.length;
      const s = tek.slice(K[i].i, bitis);
      sonuc.push(satirOku(s, K.slice(i, j).map((k) => ({ ...k, i: k.i - K[i].i, son: k.son - K[i].i }))));
      i = j;
    }
  }
  const gorulen = new Set<string>();
  return sonuc.filter((h) => !gorulen.has(h.kupe) && !!gorulen.add(h.kupe));
}
