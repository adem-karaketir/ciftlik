/**
 * Bildirim kuyruğunun gönderim sırası (Sürüm 5.10). Sunucu ayrıntısı içermez; `src/lib/bildirimKuyruk.test.ts` dener.
 *  - Satır, gönderilmeden hemen önce sahiplenilir: iş yarıda kesilirse sıradaki satırlar "gönderildi" görünmez.
 *  - Geçici hatada satır hemen bırakılır, kısa bir ara sonra yalnız ulaşmayan telefonlara bir kez daha denenir.
 *  - Bir satırdaki hata öbür satırları durdurmaz.
 * Bilinen sınır: sahiplenme ile gönderim arasında sunucu durursa o TEK satır kaybolabilir; tam çözüm süreli kilit ister (veritabanı).
 */
export type Sonuc = "tamam" | "silindi" | "hata";
export interface Kuyruk<P, A> {
  satirlar: P[];
  /** Satırı bu çağrıya ayırır ve o anki güncel hâlini verir; başka bir çağrı önce aldıysa null */
  sahiplen: (p: P) => Promise<P | null>;
  /** Satırı yeniden beklemeye alır */
  birak: (p: P) => Promise<unknown>;
  telefonlar: (p: P) => A[];
  yolla: (p: P, a: A) => Promise<Sonuc>;
  bekle: () => Promise<unknown>;
}

export async function kuyrukGonder<P, A>(k: Kuyruk<P, A>) {
  const s = { alinan: 0, tamam: 0, silindi: 0, hata: 0, yeniden: 0, birakilamadi: 0 };
  const dene = async (p: P, L: A[]) => {
    const kalan: A[] = [];
    let ulasti = false;
    for (const a of L) {
      const r = await k.yolla(p, a).catch((): Sonuc => "hata");
      if (r === "tamam") { s.tamam++; ulasti = true; } else if (r === "silindi") s.silindi++; else kalan.push(a);
    }
    return { kalan, ulasti };
  };
  const al = (p: P) => k.sahiplen(p).catch(() => null);
  /** İşaret kalkmazsa satır gönderilmiş görünür: üç kez denenir, yine olmazsa sayılır */
  const birak = async (p: P) => {
    for (let i = 0; i < 3; i++) if (await k.birak(p).then(() => true, () => false)) return;
    s.birakilamadi++;
  };

  const tekrar: { p: P; kalan: A[]; birakildi: boolean }[] = [];
  for (const satir of k.satirlar) {
    const p = await al(satir);
    if (!p) continue;
    s.alinan++;
    const { kalan, ulasti } = await dene(p, k.telefonlar(p));
    if (!kalan.length) continue;
    if (!ulasti) await birak(p);
    tekrar.push({ p, kalan, birakildi: !ulasti });
  }
  if (!tekrar.length) return s;
  await k.bekle();
  for (const t of tekrar) {
    // Bırakılan satır yeniden alınır: arada başka çağrı aldıysa geçilir, içeriği yenilendiyse yenisi gönderilir
    const p = t.birakildi ? await al(t.p) : t.p;
    if (!p) continue;
    const { kalan, ulasti } = await dene(p, t.kalan);
    s.hata += kalan.length;
    if (t.birakildi && !ulasti && kalan.length) { await birak(p); s.yeniden++; }
  }
  return s;
}
