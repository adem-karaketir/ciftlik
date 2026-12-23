/**
 * Sürüm 4.09: verilerin telefondaki kopyası (IndexedDB). Sunucudan her yüklemede yazılır; internet yokken uygulama
 * bu kopyayla açılır. Kopya kullanıcıya özeldir (anahtar: kullanıcı kimliği) ve çıkış yapınca silinir.
 * Sürüm 4.94: kopya en çok KOPYA_GUN gün geçerlidir; telefonda yalnız son giren kişinin kopyası durur; çıkışta yolda olan yükleme kopyayı geri yazamaz.
 * Tarihler (Date) olduğu gibi saklanır (structured clone). Tarayıcı izin vermezse sessizce geçilir.
 */
const DB = 'agrovia';
const DEPO = 'kopya';

function ac(): Promise<IDBDatabase | null> {
  return new Promise((coz) => {
    try {
      if (typeof indexedDB === 'undefined') return coz(null);
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(DEPO)) r.result.createObjectStore(DEPO); };
      r.onsuccess = () => coz(r.result);
      r.onerror = () => coz(null);
      r.onblocked = () => coz(null);
    } catch { coz(null); }
  });
}

async function islem<T>(mod: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest | void): Promise<T | null> {
  const db = await ac();
  if (!db) return null;
  return new Promise((coz) => {
    try {
      const tx = db.transaction(DEPO, mod);
      const r = f(tx.objectStore(DEPO));
      tx.oncomplete = () => { db.close(); coz(r ? (r.result as T) : null); };
      tx.onerror = () => { db.close(); coz(null); };
      tx.onabort = () => { db.close(); coz(null); };
    } catch { db.close(); coz(null); }
  });
}

/** İnternetsiz kullanım süresi: bu kadar gündür internete bağlanmamış telefonda veriler açılmaz (işten ayrılan kişi süresiz göremesin) */
export const KOPYA_GUN = 30; // işletme sahibinin kararı, 23 Aralık 2026
const GUN_MS = 86_400_000;
/** Saati ileri/geri alınmış telefon payı bir gündür */
export const kopyaGecerli = (zaman: number, simdi = Date.now()) => Number.isFinite(zaman) && simdi - zaman <= KOPYA_GUN * GUN_MS && zaman - simdi <= GUN_MS;

/**
 * Oturum sayacı: her çıkışta artar. Sürüm 4.98: kopyayla AYNI yerde (IndexedDB) durur ve aynı işlem içinde karşılaştırılır; önceden
 * yalnız o sekmenin belleğindeydi, başka sekmedeki çıkıştan sonra geç biten yükleme kopyayı geri yazabiliyordu.
 */
const NESIL = '#nesil';
let nesil = 0;
export type Nesil = { sekme: number; ortak: number };
/** Yükleme başlarken alınır; araya (hangi sekmede olursa olsun) çıkış girdiyse o yükleme kopyaya dokunmaz */
export async function kopyaNesli(): Promise<Nesil> {
  const sekme = nesil;
  return { sekme, ortak: (await islem<number | undefined>('readonly', (s) => s.get(NESIL))) ?? 0 };
}
/** Sayaç değişmediyse işi aynı işlem içinde yapar */
const degismediyse = (n: Nesil, yap: (s: IDBObjectStore, ortak: number) => void) => islem('readwrite', (s) => {
  const r = s.get(NESIL);
  r.onsuccess = () => { const ortak = (r.result as number | undefined) ?? 0; if (n.sekme === nesil && n.ortak === ortak) yap(s, ortak); };
});

export interface Kopya<T> { veri: T; zaman: number }

export async function kopyaYaz<T>(anahtar: string, veri: T, baslangic: Nesil): Promise<void> {
  if (!anahtar) return;
  await degismediyse(baslangic, (s, ortak) => { s.clear(); s.put(ortak, NESIL); s.put({ veri, zaman: Date.now() } satisfies Kopya<T>, anahtar); });
}
/** Yalnız bu kişinin kopyasını siler; araya çıkış girdiyse (telefonda artık başkası olabilir) dokunmaz */
export async function kopyaSil(anahtar: string, baslangic: Nesil): Promise<void> {
  if (anahtar) await degismediyse(baslangic, (s) => s.delete(anahtar));
}
/** Süresi geçmiş kopya açılmaz ve silinir */
export async function kopyaOku<T>(anahtar: string): Promise<Kopya<T> | 'eski' | null> {
  const k = (await islem<Kopya<T> | undefined>('readonly', (s) => s.get(anahtar))) ?? null;
  if (!k || kopyaGecerli(k.zaman)) return k;
  if (k.zaman < Date.now()) await islem('readwrite', (s) => s.delete(anahtar));
  return 'eski';
}
/** Çıkışta: bu cihazdaki bütün kopyalar silinir */
export async function kopyalariSil(): Promise<void> {
  nesil++;
  await islem('readwrite', (s) => {
    const r = s.get(NESIL);
    r.onsuccess = () => { s.clear(); s.put(((r.result as number | undefined) ?? 0) + 1, NESIL); };
  });
}
