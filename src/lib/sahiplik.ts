/**
 * Sürüm 5.4: bir işi aynı tarayıcıdaki bütün sekmeler içinde tek sekmenin yapması. Karar atomiktir: iki sekme aynı adı aynı anda alamaz.
 *   1. Web Locks: sekme kapanırsa kilit kendiliğinden kalkar.
 *   2. Yoksa IndexedDB: "oku, boşsa yaz" tek işlemdedir, tarayıcı aynı depodaki işlemleri sıraya koyar. İş sürdükçe süre uzatılır; kapanan
 *      sekmenin kaydı 2 dakikada geçersiz olur. localStorage dolu olsa da çalışır (yeri ayrıdır).
 *   3. İkisi de yoksa 'yok' döner; iş YAPILMAZ, ne yapılacağına çağıran karar verir.
 */
export type Sahiplik<T> = { durum: 'bizde'; sonuc: T } | { durum: 'mesgul' } | { durum: 'yok' };

const SURE = 120_000, UZAT = 20_000, DEPO = 'sahip';
interface Kayit { kim: string; son: number }

/** Tek işlemde okur ve kararı uygular; true ancak işlem tamamlandıysa */
function islem(db: IDBDatabase, ad: string, karar: (v: Kayit | undefined) => Kayit | 'sil' | null): Promise<boolean> {
  return new Promise((coz, at) => {
    const t = db.transaction(DEPO, 'readwrite'), d = t.objectStore(DEPO), o = d.get(ad);
    let oldu = false;
    o.onsuccess = () => { const y = karar(o.result as Kayit | undefined); if (y) { oldu = true; if (y === 'sil') d.delete(ad); else d.put(y, ad); } };
    t.oncomplete = () => coz(oldu);
    t.onerror = t.onabort = () => at(t.error);
  });
}
function ac(): Promise<IDBDatabase> {
  return new Promise((coz, at) => {
    const r = indexedDB.open('agrovia_sahiplik', 1), sure = setTimeout(() => at(new Error('açılamadı')), 4000);
    r.onupgradeneeded = () => { r.result.createObjectStore(DEPO); };
    r.onsuccess = () => { clearTimeout(sure); coz(r.result); };
    r.onerror = () => { clearTimeout(sure); at(r.error); };
  });
}

/** `ad` başka yerde tutulmuyorsa `is` çalışır ve bitince bırakılır; tutuluyorsa beklemeden 'mesgul' döner. `is` hata verirse hata çağırana geçer */
export async function sahiplen<T>(ad: string, is: () => Promise<T>): Promise<Sahiplik<T>> {
  const kilit = globalThis.navigator?.locks;
  if (kilit) {
    let basladi = false;
    try {
      return await kilit.request(ad, { ifAvailable: true }, async (k): Promise<Sahiplik<T>> => {
        basladi = true;
        return k ? { durum: 'bizde', sonuc: await is() } : { durum: 'mesgul' };
      });
    } catch (e) { if (basladi) throw e; } // kilit hiç verilemedi (tarayıcı izin vermiyor): yedeğe geçilir
  }
  let db: IDBDatabase | null = null;
  const kim = Date.now().toString(36) + Math.random().toString(36).slice(2);
  try {
    if (!globalThis.indexedDB) return { durum: 'yok' };
    db = await ac();
    if (!await islem(db, ad, (v) => (v && Math.abs(v.son - Date.now()) < SURE ? null : { kim, son: Date.now() }))) { db.close(); return { durum: 'mesgul' }; }
  } catch { db?.close(); return { durum: 'yok' }; }
  const d = db, benimse = (y: Kayit | 'sil') => islem(d, ad, (v) => (v?.kim === kim ? y : null)).catch(() => false);
  const t = setInterval(() => { void benimse({ kim, son: Date.now() }); }, UZAT);
  try { return { durum: 'bizde', sonuc: await is() }; }
  finally { clearInterval(t); await benimse('sil'); d.close(); }
}
