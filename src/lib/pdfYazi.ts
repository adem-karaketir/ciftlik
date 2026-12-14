/** Sürüm 4.16: PDF belgesinden yazı çıkarma (e-Devlet hayvan listesi). */
/**
 * PDF'teki yazıyı satır satır çıkarır (pdf.js yalnız bu ekran açılınca yüklenir).
 * Aynı yükseklikteki parçalar soldan sağa birleştirilir; böylece tablo satırları korunur.
 */
export async function pdfYazi(dosya: Blob): Promise<string> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const isci = (await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = isci;
  const belge = await pdfjs.getDocument({ data: new Uint8Array(await dosya.arrayBuffer()) }).promise;
  const satirlar: string[] = [];
  for (let p = 1; p <= Math.min(belge.numPages, 60); p++) {
    const sayfa = await belge.getPage(p);
    const icerik = await sayfa.getTextContent();
    const gruplar = new Map<number, { x: number; s: string }[]>();
    for (const o of icerik.items as { str?: string; transform?: number[] }[]) {
      if (!o.str || !o.transform) continue;
      const y = Math.round(o.transform[5] / 3) * 3;
      (gruplar.get(y) ?? gruplar.set(y, []).get(y)!).push({ x: o.transform[4], s: o.str });
    }
    for (const y of [...gruplar.keys()].sort((a, b) => b - a)) satirlar.push(gruplar.get(y)!.sort((a, b) => a.x - b.x).map((g) => g.s).join('\t'));
  }
  return satirlar.join('\n');
}
