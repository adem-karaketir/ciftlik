/** Artan aralıklı TEK zamanlayıcı (Sürüm 5.5): iş bitmediyse 15 sn, 30 sn, 1 dk, 2 dk… ve en çok 5 dakikada bir yeniden denenir */
export function tekrarci(is: (kacinci: number) => void, ilk = 15_000, tavan = 300_000) {
  let t: ReturnType<typeof setTimeout> | undefined, n = 0, kapali = false;
  const dur = () => { clearTimeout(t); t = undefined; };
  return {
    /** Kurulu zamanlayıcı varsa yenisi kurulmaz; bastan: yeni kayıt geldi, aralık yeniden kısalır */
    kur(bastan = false) {
      if (kapali) return;
      if (bastan) { dur(); n = 0; }
      t ??= setTimeout(() => { t = undefined; n++; is(n); }, Math.min(tavan, ilk * 2 ** n));
    },
    /** Bekleyen iş kalmadı */
    birak() { dur(); n = 0; },
    /** Çıkış ya da kullanıcı değişimi: bir daha hiç çalışmaz */
    kapat() { dur(); kapali = true; },
  };
}
