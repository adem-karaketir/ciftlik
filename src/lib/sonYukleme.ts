/**
 * Geç gelen eski cevap güncel ekranı geri götürmesin (Sürüm 5.10; platform planı G10). Aynı anda birden çok yenileme yolda olabilir
 * (canlı ekran, uygulamaya dönüş, kayıt sonrası). Her yükleme başlarken sıra alır; kendisinden SONRA başlayan bir yükleme daha önce
 * bittiyse eski cevap kullanılmaz, onun yerine eldeki en yeni veri döner.
 */
export function sonYukleme<T>() {
  let sira = 0, uygulanan = 0;
  let son: T | undefined;
  return {
    basla: () => ++sira,
    /** guncel=false: bu cevap eskimiş; veri, daha yeni yüklemenin getirdiğidir (saklanmaz, yalnız gösterilir) */
    bitti(no: number, veri: T): { veri: T; guncel: boolean } {
      if (no < uygulanan) return { veri: son as T, guncel: false };
      uygulanan = no; son = veri;
      return { veri, guncel: true };
    },
  };
}
