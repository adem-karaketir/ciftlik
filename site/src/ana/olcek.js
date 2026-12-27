// Ekranın ve yazıların çözünürlüğü değişmez. Yalnızca efekt tuvalleri
// için yaklaşık 2 milyon piksellik (Full HD) çizim bütçesi kullan.
export function efektOlcegi(en, boy, ustSinir) {
  return Math.min(devicePixelRatio || 1, ustSinir, Math.sqrt((1920 * 1080) / (en * boy)));
}
