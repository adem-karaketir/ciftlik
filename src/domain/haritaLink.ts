/** Sürüm 4.27: Google Haritalar bağlantıları (anahtar gerektirmez; telefonda Google Haritalar uygulaması açılır). */
export type Nokta = { lat: number; lng: number };

const GM = 'https://www.google.com/maps/dir/?api=1';
/** Google'ın bir bağlantıda kabul ettiği en çok ara durak */
export const EN_COK_ARA = 9;

const yaz = (n: Nokta) => `${Number(n.lat.toFixed(6))},${Number(n.lng.toFixed(6))}`;
const gecerli = (n: Nokta | undefined): n is Nokta =>
  !!n && Number.isFinite(n.lat) && Number.isFinite(n.lng) && Math.abs(n.lat) <= 90 && Math.abs(n.lng) <= 180 && !(n.lat === 0 && n.lng === 0);

/** Bulunduğunuz yerden tek noktaya araçla yol tarifi */
export function yolTarifi(n: Nokta | undefined): string | undefined {
  return gecerli(n) ? `${GM}&destination=${yaz(n)}&travelmode=driving` : undefined;
}

/**
 * Duraklar sırasıyla: bulunduğunuz yerden ilk durağa, sonra diğerlerine.
 * Google en çok 9 ara durak + 1 varış kabul eder; fazlası için ilk 10 durak açılır (`kalan` kaç durağın dışarıda kaldığını söyler).
 */
export function rotaYolTarifi(L: (Nokta | undefined)[]): { url: string; durak: number; kalan: number } | undefined {
  const N = L.filter(gecerli);
  if (!N.length) return undefined;
  const al = N.slice(0, EN_COK_ARA + 1);
  const son = al[al.length - 1];
  const ara = al.slice(0, -1);
  const url = `${GM}&destination=${yaz(son)}${ara.length ? '&waypoints=' + ara.map(yaz).join('%7C') : ''}&travelmode=driving`;
  return { url, durak: al.length, kalan: N.length - al.length };
}

/**
 * Sürüm 4.29: yol çizgisini duraklar arası parçalara böler (parça k = durak k → durak k+1).
 * Her durak için çizgide ona en yakın nokta, bir öncekinden ileride aranır. Çizgi yoksa parçalar düz çizgidir.
 */
export function yolParcala(cizgi: [number, number][] | undefined, duraklar: Nokta[]): [number, number][][] {
  const duz = () => duraklar.slice(1).map((d, k) => [[duraklar[k].lat, duraklar[k].lng], [d.lat, d.lng]] as [number, number][]);
  if (duraklar.length < 2) return [];
  if (!cizgi || cizgi.length < 2) return duz();
  const kare = (p: [number, number], d: Nokta) => (p[0] - d.lat) ** 2 + ((p[1] - d.lng) * Math.cos((d.lat * Math.PI) / 180)) ** 2;
  const idx: number[] = [];
  let bas = 0;
  for (const d of duraklar) {
    let en = bas, ek = Infinity;
    for (let i = bas; i < cizgi.length; i++) { const v = kare(cizgi[i], d); if (v < ek) { ek = v; en = i; } }
    idx.push(en);
    bas = en;
  }
  return duraklar.slice(1).map((d, k) => {
    const p = cizgi.slice(idx[k], idx[k + 1] + 1);
    return p.length > 1 ? p : [[duraklar[k].lat, duraklar[k].lng], [d.lat, d.lng]];
  });
}
