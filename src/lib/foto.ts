/** Fotoğrafı tarayıcıda küçültür (en uzun kenar ≤ 1280 px, JPEG ~%82) — yükleme hızlı, depolama az olur. */
export async function fotoKucult(dosya: File, enFazla = 1280): Promise<Blob> {
  if (!/^image\//.test(dosya.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(dosya.name)) throw new Error('Lütfen bir fotoğraf seçin.');
  const url = URL.createObjectURL(dosya);
  try {
    const img = await new Promise<HTMLImageElement>((ok, hata) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => hata(new Error('Bu fotoğraf açılamadı. JPEG veya PNG biçiminde bir fotoğraf deneyin.'));
      i.src = url;
    });
    const k = Math.min(1, enFazla / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k));
    c.height = Math.max(1, Math.round(img.naturalHeight * k));
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise<Blob>((ok, hata) => c.toBlob((b) => (b ? ok(b) : hata(new Error('Fotoğraf hazırlanamadı.'))), 'image/jpeg', 0.82));
  } finally { URL.revokeObjectURL(url); }
}
