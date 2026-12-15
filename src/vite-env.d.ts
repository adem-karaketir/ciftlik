/// <reference types="vite/client" />

/** pdfmake 0.3 tarayıcı paketi (Sürüm 4.31; yalnız kullanılan kısım) */
declare module 'pdfmake/build/pdfmake' {
  interface PdfBelgesi { getBlob(): Promise<Blob> }
  const pdfMake: {
    addVirtualFileSystem(vfs: Record<string, string>): void;
    setFonts(f: Record<string, { normal: string; bold: string; italics: string; bolditalics: string }>): void;
    setTableLayouts(l: Record<string, unknown>): void;
    createPdf(doc: Record<string, unknown>): PdfBelgesi;
  };
  export default pdfMake;
}
