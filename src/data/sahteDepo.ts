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
