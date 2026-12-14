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

function kupeler(s: string): { kupe: string; i: number; son: number }[] {
  const L: { kupe: string; i: number; son: number }[] = [];
  for (const m of s.matchAll(KUPE_RE)) {
    const k = kupeBirlestir(m[1], m[2]);
    if (kupeTam(k)) L.push({ kupe: k, i: m.index!, son: m.index! + m[0].length });
  }
  return L;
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
  const t = metin.replace(/\r\n?/g, '\n').replace(/ /g, ' ');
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
