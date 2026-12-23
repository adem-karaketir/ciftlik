/**
 * Bir işi aynı tarayıcıdaki bütün sekmeler içinde tek sekmenin yapması. Karar atomiktir: iki sekme aynı adı aynı anda alamaz.
 * Sürüm 5.5: karar HER ZAMAN tek yerde, IndexedDB'de verilir ("oku, boşsa yaz" tek işlemdir). 5.4'te bir sekme Web Locks'a, kilidi
 * verilmeyen öteki sekme IndexedDB'ye bakabiliyordu; iki ayrı kilit birbirini görmez, ikisi de "bizde" diyordu.
 *   - İş sürdükçe süre uzatılır; kapanan sekmenin kaydı 11 dakika kadar sonra geçersiz olur. localStorage dolu olsa da çalışır (yeri ayrıdır).
 *   - Web Locks yalnız ektir: kapanan sekme beklenmeden anlaşılır, dondurulmuş sekmenin işi elinden alınmaz:
 *     kilidi tutarak yazılmış kaydı kilidi alamayan sekme 11 dakikada değil ancak 1 günde devralır. Tek başına yetki vermez.
 *   - Ortak depo açılamıyorsa 'yok' döner; iş YAPILMAZ ve hiçbir çağıran işi kendiliğinden sahipsiz yapmaz.
 *     Yalnız kullanıcı başka pencere açık olmadığını onaylarsa `zorla` ile yapılır (depo kalıcı bozuksa kayıt telefonda sıkışmasın).
 */
export type Sahiplik<T> = { durum: 'bizde'; sonuc: T } | { durum: 'mesgul' } | { durum: 'yok' };

const UZAT = 20_000;
/** Süre son uzatmadan sayılır, donmanın başından değil: 10 dakikalık söze uzatma aralığı ve gecikme payı (1 dk) eklenir */
const SURE = 600_000 + UZAT + 60_000, KILITLI_SURE = 86_400_000 + UZAT + 60_000, DEPO = 'sahip';
/** İşi geri alınamaz adımdan hemen önce sorar: sahiplik hâlâ bizde mi? (sekme uzun süre donduysa başkası devralmış olabilir) */
export type Hala = () => Promise<boolean>;
interface Kayit { kim: string; son: number; kilitli?: boolean }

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
    let gec = false; // süresi geçtikten sonra açılan bağlantı kullanılmaz, kapatılır
    const r = indexedDB.open('agrovia_sahiplik', 1), sure = setTimeout(() => { gec = true; at(new Error('açılamadı')); }, 4000);
    r.onupgradeneeded = () => { r.result.createObjectStore(DEPO); };
    r.onsuccess = () => { clearTimeout(sure); if (gec) r.result.close(); else coz(r.result); };
    r.onerror = () => { clearTimeout(sure); at(r.error); };
  });
}

/** Kararın verildiği TEK yer: ortak depodaki kayıt. kilitli: bu sekme aynı adın Web Locks kilidini de tutuyor */
async function depoda<T>(ad: string, is: (hala: Hala) => Promise<T>, kilitli: boolean, zorla: boolean): Promise<Sahiplik<T>> {
  let db: IDBDatabase | null = null;
  const kim = Date.now().toString(36) + Math.random().toString(36).slice(2);
  // Kilidi tutarak yazılmış kaydı, aynı kilidi şimdi biz tutuyorsak sahibi kapanmıştır: süresi beklenmez
  const dolu = (v?: Kayit) => !!v && !(kilitli && v.kilitli) && Math.abs(v.son - Date.now()) < (v.kilitli ? KILITLI_SURE : SURE);
  const yok = async (): Promise<Sahiplik<T>> => (zorla ? { durum: 'bizde', sonuc: await is(async () => true) } : { durum: 'yok' });
  try {
    db = globalThis.indexedDB ? await ac() : null;
    if (db && !await islem(db, ad, (v) => (dolu(v) ? null : { kim, son: Date.now(), kilitli }))) { db.close(); return { durum: 'mesgul' }; }
  } catch { db?.close(); db = null; }
  if (!db) return yok();
  const d = db, benimse = (y: Kayit | 'sil') => islem(d, ad, (v) => (v?.kim === kim ? y : null)).catch(() => false);
  const t = setInterval(() => { void benimse({ kim, son: Date.now(), kilitli }); }, UZAT);
  try { return { durum: 'bizde', sonuc: await is(() => benimse({ kim, son: Date.now(), kilitli })) }; }
  finally { clearInterval(t); await benimse('sil'); d.close(); }
}

/** `ad` başka yerde tutulmuyorsa `is` çalışır ve bitince bırakılır; tutuluyorsa beklemeden 'mesgul' döner. `is` hata verirse hata çağırana geçer */
export async function sahiplen<T>(ad: string, is: (hala: Hala) => Promise<T>, zorla = false): Promise<Sahiplik<T>> {
  const kilit = globalThis.navigator?.locks;
  if (kilit) {
    let basladi = false;
    try {
      return await kilit.request(ad, { ifAvailable: true }, async (k): Promise<Sahiplik<T>> => {
        basladi = true;
        return k ? depoda(ad, is, true, zorla) : { durum: 'mesgul' };
      });
    } catch (e) { if (basladi) throw e; } // kilit verilemedi: karar zaten ortak depodadır, öteki sekmelerle aynı yerde verilir
  }
  return depoda(ad, is, false, zorla);
}
