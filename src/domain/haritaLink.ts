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
