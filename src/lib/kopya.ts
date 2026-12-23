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

let nesil = 0;
/** Yükleme başlarken alınır; araya çıkış girdiyse o yüklemenin kopyası yazılmaz */
export const kopyaNesli = () => nesil;

export interface Kopya<T> { veri: T; zaman: number }

export async function kopyaYaz<T>(anahtar: string, veri: T, baslangic = nesil): Promise<void> {
  if (!anahtar) return;
  await islem('readwrite', (s) => {
    if (baslangic !== nesil) return;
    s.clear();
    return s.put({ veri, zaman: Date.now() } satisfies Kopya<T>, anahtar);
  });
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
  await islem('readwrite', (s) => s.clear());
}
