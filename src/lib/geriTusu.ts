/**
 * Telefonun geri tuşu ve geri kaydırma (Sürüm 5.30): açık panel varken sayfadan çıkmaz, en üstteki paneli kapatmayı dener;
 * panel yarım kalmış form ise kendi uyarısını sorar.
 *
 * Panel açılınca geçmişe aynı adresle bir "örtü" kaydı eklenir. Geri basılınca örtünün altına inilir; hemen örtüye dönülür ve panelin
 * kapatma işlevi çağrılır. Panel kapanınca örtü bilerek yerinde bırakılır: o anda geçmişi oynatmak, kapanışla birlikte yapılan sayfa
 * geçişini bozardı. Kalan örtü sonraki geri basışta kendiliğinden atlanır. Bu iniş çıkışları React Router görmez.
 * Örtü, altındaki kayıtla aynı `idx` değerini taşır (React Router her yeni sayfada artırır, replace'te değiştirmez); ikisi böyle tanınır.
 * Panel açıkken hızlı basışla ya da tarayıcı atladığı için daha geriye düşülse bile örtüye kadar geri dönülür.
 */
type Durum = { idx?: number; ortu?: boolean } | null;
export type Pencere = Pick<Window, 'history' | 'location' | 'addEventListener' | 'setTimeout' | 'clearTimeout'>;

/** Tarayıcı bir dönüş isteğini yutarsa bu süre sonunda yinelenir */
const YINELE_MS = 400, EN_COK_YINELE = 5;
/** Art arda basışta ikinci basış, yeni açılan soruyu görülmeden kapatmasın */
const ARA_MS = 500;

export function geriTusuKur(w: Pencere, araMs = ARA_MS) {
  const katmanlar: (() => void)[] = [];
  const oku = () => {
    const durum = w.history.state as Durum, idx = durum?.idx;
    return { durum, adres: w.location.href, ortu: !!durum?.ortu, yer: typeof idx === 'number' && Number.isFinite(idx) ? idx + (durum?.ortu ? 0.5 : 0) : NaN };
  };
  let son = oku();
  /** Örtüye dönüş sürüyorsa yineleme sayacı */
  let donus: number | undefined;
  /** Dönülecek örtünün yeri: önceki sayfalardan kalmış başka bir örtüde durulmaz */
  let hedef = 0;
  /** Geri basıldığı anda en üstte duran panel: dönüş bitmeden kapanırsa alttakine dokunulmaz */
  let hedefKatman: (() => void) | undefined;
  let basis = 0, sonKapat = -Infinity;

  const vardi = () => son.ortu && son.yer >= hedef;
  const orteDon = (deneme = 0) => {
    w.clearTimeout(donus);
    donus = w.setTimeout(() => { donus = undefined; if (!vardi() && deneme < EN_COK_YINELE) orteDon(deneme + 1); }, YINELE_MS);
    w.history.go(1);
  };

  /** Geçmişteki yeri günceller; açık panel varsa ve üstte örtü yoksa ekler */
  const ort = () => {
    const once = son;
    son = oku();
    // Örtünün üstünde adres replace ile değişti (ör. ?asi=1 silindi): işaret kayboldu, geri konur
    if (once.ortu && !son.ortu && son.durum?.idx === once.durum?.idx) {
      w.history.replaceState({ ...son.durum, ortu: true }, '');
      son = oku();
    }
    if (!katmanlar.length || son.ortu) return;
    // Oturum bağlantısı gibi yerler kaydı boşaltabilir; komşu kayıtlarla karışmayan bir sıra verilir
    if (Number.isNaN(son.yer)) w.history.replaceState({ ...son.durum, idx: Date.now() }, '');
    w.history.pushState({ ...(w.history.state as Durum), ortu: true }, '');
    son = oku();
  };

  w.addEventListener('popstate', (e) => {
    const once = son;
    son = oku();
    if (Number.isNaN(son.yer) || Number.isNaN(once.yer)) return;
    if (donus !== undefined || (katmanlar.length && son.yer < once.yer)) {
      e.stopImmediatePropagation();
      if (donus === undefined) { hedef = once.yer; hedefKatman = katmanlar[katmanlar.length - 1]; basis = Date.now(); orteDon(); return; }
      if (son.yer < once.yer) return; // dönüş yoldayken bir kez daha geri basıldı; yoldaki dönüş gelince sürdürülür
      if (!vardi()) { orteDon(); return; }
      w.clearTimeout(donus); donus = undefined;
      if (hedefKatman && hedefKatman === katmanlar[katmanlar.length - 1] && basis - sonKapat >= araMs) { sonKapat = Date.now(); hedefKatman(); }
      return;
    }
    if (son.durum?.idx !== once.durum?.idx) return;
    e.stopImmediatePropagation();
    if (son.ortu) { w.history.go(1); return; } // ileri tuşu: boş adım atlanır
    // Örtü açıkken adres değiştirilmiş olabilir: alttaki kayıt da görünen sayfayla aynı olsun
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
