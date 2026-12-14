/**
 * Sürüm 4.09: verilerin telefondaki kopyası (IndexedDB). Sunucudan her yüklemede yazılır; internet yokken uygulama
 * bu kopyayla açılır. Kopya kullanıcıya özeldir (anahtar: kullanıcı kimliği) ve çıkış yapınca silinir.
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

export interface Kopya<T> { veri: T; zaman: number }

export async function kopyaYaz<T>(anahtar: string, veri: T): Promise<void> {
  await islem('readwrite', (s) => s.put({ veri, zaman: Date.now() } satisfies Kopya<T>, anahtar));
}
export async function kopyaOku<T>(anahtar: string): Promise<Kopya<T> | null> {
  return (await islem<Kopya<T> | undefined>('readonly', (s) => s.get(anahtar))) ?? null;
}
/** Çıkışta: bu cihazdaki bütün kopyalar silinir */
export async function kopyalariSil(): Promise<void> {
  await islem('readwrite', (s) => s.clear());
}
