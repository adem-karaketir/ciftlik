/** Ortak arama ve ad karşılaştırması. Hiçbir ürüne ait değildir: Farm, Coop ve yönetim ekranları kullanır. */
/** İsim karşılaştırması: boşluklar, büyük/küçük harf ve Türkçe harf farkı (ı/i, ş/s, ğ/g, ü/u, ö/o, ç/c) yok sayılır: "Sarikiz" = "Sarıkız" */
export const isimAnahtar = (s: string) => s.trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr-TR')
  .replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/â/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u');

/** Sürüm 4.40: arama anahtarı – Türkçe harf (ı/i, ş/s, ğ/g, ü/u, ö/o, ç/c), büyük/küçük harf, boşluk, tire ve nokta farkı yok sayılır */
export const aramaAnahtar = (s: string) => isimAnahtar(s).replace(/[\s\-_./]/g, '');
/** "gozluklu" → "Gözlüklü", "tr340004" → "TR34 0004", "kara gul" → "Karagül" bulunur */
export const aramaEslesir = (q: string, ...alanlar: (string | undefined | null)[]) => {
  const k = aramaAnahtar(q);
  return !k || alanlar.some((m) => !!m && aramaAnahtar(m).includes(k));
};
