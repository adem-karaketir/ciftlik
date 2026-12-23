/** Yalnız testler için: tarayıcı deposunun (localStorage) bellekte taklidi. Birden çok "sekme" aynı depoyu paylaşabilir (Sürüm 4.97) */
export function sahteDepo() {
  const m = new Map<string, string>();
  /** once: her okuma/yazmadan önce çalışır; hata fırlatırsa tarayıcı da fırlatmış olur */
  const ayar: { oku: ((k: string) => void) | null; yaz: ((k: string, v: string) => void) | null; sil: ((k: string) => void) | null } = { oku: null, yaz: null, sil: null };
  const depo = {
    getItem: (k: string) => { const v = m.get(k) ?? null; ayar.oku?.(k); return v; },
    setItem: (k: string, v: string) => { ayar.yaz?.(k, v); m.set(k, v); },
    removeItem: (k: string) => { ayar.sil?.(k); m.delete(k); }, clear: () => m.clear(),
    key: (i: number) => [...m.keys()][i] ?? null, get length() { return m.size; },
  } as Storage;
  return { m, ayar, depo, sifirla: () => { m.clear(); ayar.oku = ayar.yaz = ayar.sil = null; } };
}
/** Verilen Map üzerinde tam bir localStorage (key ve length dâhil); testin değiştirmek istediği işlevler `ustune` ile verilir */
export const mapDepo = (m: Map<string, string>, ustune: Partial<Storage> = {}): Storage => ({
  getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), clear: () => m.clear(),
  key: (i: number) => [...m.keys()][i] ?? null, get length() { return m.size; }, ...ustune,
}) as Storage;

/** Bütün sekmelerin ortak kilidi (Web Locks'un küçük taklidi) */
export function kilitler() {
  const son = new Map<string, Promise<unknown>>();
  const tutulan = new Set<string>();
  return { request: (ad: string, o: { signal?: AbortSignal; ifAvailable?: boolean }, is: (k?: unknown) => Promise<unknown>) => {
    if (o.ifAvailable) { // boşsa hemen verir, doluysa beklemeden null ile çağırır
      if (tutulan.has(ad)) return Promise.resolve().then(() => is(null));
      tutulan.add(ad); return Promise.resolve().then(() => is({ name: ad })).finally(() => tutulan.delete(ad));
    }
    let vaz = false; const once = son.get(ad) ?? Promise.resolve();
    const iptal = new Promise<never>((_, r) => o.signal?.addEventListener('abort', () => { vaz = true; r(new DOMException('iptal', 'AbortError')); })); iptal.catch(() => undefined);
    let basladi = false; const p = once.catch(() => undefined).then(() => { if (vaz) return; basladi = true; return is(); }); son.set(ad, p.catch(() => undefined));
    return Promise.race([p, iptal.catch((e) => { if (basladi) return p; throw e; })]);
  } };
}
/* eslint-disable @typescript-eslint/no-explicit-any */
/** IndexedDB'nin lib/sahiplik'in kullandığı kadarı: işlemler sıraya girer, depo bütün sekmelerde ortaktır. ac() hata verirse açılamaz */
export function sahteIdb() {
  const m = new Map<string, any>(), ayar: { ac: (() => void) | null } = { ac: null };
  let sira: Promise<unknown> = Promise.resolve();
  const transaction = () => {
    const t: any = {}, kuyruk: (() => void)[] = [];
    t.objectStore = () => ({
      get: (k: string) => { const o: any = {}; kuyruk.push(() => { o.result = m.get(k); o.onsuccess?.(); }); return o; },
      put: (v: any, k: string) => { kuyruk.push(() => void m.set(k, structuredClone(v))); }, delete: (k: string) => { kuyruk.push(() => void m.delete(k)); },
    });
    sira = sira.then(async () => { await Promise.resolve(); while (kuyruk.length) kuyruk.shift()!(); t.oncomplete?.(); });
    return t;
  };
  return { m, ayar, open: () => {
    const r: any = {};
    queueMicrotask(() => { try { ayar.ac?.(); r.result = { transaction, close: () => undefined, createObjectStore: () => undefined }; r.onsuccess?.(); } catch (e) { r.error = e; r.onerror?.(); } });
    return r;
  } };
}
/** 82. dosyanın koop_cari_ekle_tekil kuralı, 75. dosyayı taklit eden `rpc`nin üstüne kurulur. acik() false ise dosya çalıştırılmamış gibi cevap verir */
export function dosya82(rpc: (fn: string, a: any) => Promise<any>, yazildiMi: (islem: string) => boolean, acik: () => boolean = () => true) {
  const giden: { islem: string; ozet: string; zaman: number }[] = []; let sira: Promise<unknown> = Promise.resolve();
  return async (fn: string, a: any): Promise<any> => {
    if (fn !== 'koop_cari_ekle_tekil') return rpc(fn, a);
    if (!acik()) return { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.koop_cari_ekle_tekil' }, status: 404 };
    const { p_bilinen, ...g } = a, ozet = JSON.stringify([g.p_tur, g.p_tarih, (g.p_aciklama ?? '').trim(), g.p_satirlar]);
    // Aynı yöneticinin istekleri veritabanında birbirini bekler; cevap yolda kaybolsa da yazılan numara deftere geçmiştir
    const bak = async () => {
      const b = yazildiMi(g.p_islem) ? undefined : [...giden].reverse().find((x) => x.ozet === ozet && x.islem !== g.p_islem && !p_bilinen.includes(x.islem) && Date.now() - x.zaman < 600_000 && yazildiMi(x.islem));
      if (b) return { data: { durum: 'benzer', islem: b.islem, zaman: new Date(b.zaman).toISOString() }, error: null, status: 200 };
      giden.push({ islem: g.p_islem, ozet, zaman: Date.now() });
      const r = await rpc('koop_cari_ekle_tek', g);
      return r.error || typeof r.data !== 'number' ? r : { ...r, data: { durum: 'yazildi', sonuc: r.data } };
    };
    const p = sira.then(bak); sira = p.catch(() => undefined); return p;
  };
}
