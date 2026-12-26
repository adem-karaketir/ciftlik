/**
 * Telefonun geri tuşu ve geri kaydırma (Sürüm 5.30): açık panel varken sayfadan çıkmaz, en üstteki paneli kapatmayı dener;
 * panel yarım kalmış form ise kendi uyarısını sorar.
 *
 * Panel açılınca geçmişe aynı adresle bir "örtü" kaydı eklenir. Geri basılınca örtünün altına inilir; hemen örtüye dönülür ve panelin
 * kapatma işlevi çağrılır. Panel kapanınca örtü bilerek yerinde bırakılır: o anda geçmişi oynatmak, kapanışla birlikte yapılan sayfa
 * geçişini bozardı. Kalan örtü sonraki geri basışta kendiliğinden atlanır. Bu iniş çıkışları React Router görmez.
 * Örtü, altındaki kayıtla aynı `idx` değerini taşır (React Router her yeni sayfada artırır); ikisi böyle tanınır.
 */
type Durum = { idx?: number; ortu?: boolean } | null;
export type Pencere = Pick<Window, 'history' | 'location' | 'addEventListener' | 'setTimeout'>;

export function geriTusuKur(w: Pencere) {
  const katmanlar: (() => void)[] = [];
  const oku = () => ({ durum: w.history.state as Durum, adres: w.location.href });
  let son = oku();
  let donuluyor = false;

  /** Açık panel varsa ve üstte örtü yoksa ekler */
  const ort = () => {
    son = oku();
    if (!katmanlar.length || son.durum?.ortu) return;
    // Oturum bağlantısı gibi yerler kaydı boşaltabilir; komşu kayıtlarla karışmayan bir sıra verilir
    if (!Number.isFinite(son.durum?.idx)) w.history.replaceState({ ...son.durum, idx: Date.now() }, '');
    w.history.pushState({ ...(w.history.state as Durum), ortu: true }, '');
    son = oku();
  };

  w.addEventListener('popstate', (e) => {
    const once = son;
    son = oku();
    const ayniSayfa = Number.isFinite(son.durum?.idx) && son.durum?.idx === once.durum?.idx;
    if (donuluyor) {
      donuluyor = false;
      if (ayniSayfa) { e.stopImmediatePropagation(); katmanlar[katmanlar.length - 1]?.(); return; }
    }
    if (!ayniSayfa) return;
    e.stopImmediatePropagation();
    if (son.durum?.ortu) return; // ileri tuşu
    if (katmanlar.length) { donuluyor = true; w.history.go(1); return; }
    // Örtü açıkken adres değiştirilmiş olabilir (ör. ?asi=1 silindi): alttaki kayıt da görünen sayfayla aynı olsun
    w.history.replaceState({ ...once.durum, ortu: undefined }, '', once.adres);
    son = oku();
    w.history.back();
  });

  return {
    /** Panel açılınca çağrılır; dönen işlev panel kapanınca çağrılır */
    katmanEkle(kapat: () => void) {
      katmanlar.push(kapat);
      // Paneli açan sayfa aynı anda adresini temizleyebilir (?ekle=1); örtü ondan sonra eklenir
      w.setTimeout(ort, 0);
      return () => { const i = katmanlar.indexOf(kapat); if (i >= 0) katmanlar.splice(i, 1); };
    },
    /** Sayfa adresi her değiştiğinde çağrılır */
    adresDegisti: ort,
  };
}

export const geriTusu = typeof window === 'undefined' ? null : geriTusuKur(window);
