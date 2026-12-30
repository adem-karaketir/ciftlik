/**
 * Açılış ekranı (Sürüm 5.35): index.html'deki inekli ekran, uygulamanın ilk gerçek sayfası çizilince kapanır.
 * Yükleniyor iskeleti (.iskelet) sayfa sayılmaz. En geç SINIR sonra yine kapanır; hata veya uzun yükleme gizli kalmasın.
 */
export const SINIR = 8000;

/** İlk gerçek sayfa çizildi mi: kök dolu ve yükleniyor iskeleti yok */
export const sayfaHazir = (kok: Pick<HTMLElement, 'childElementCount' | 'querySelector'>) => kok.childElementCount > 0 && !kok.querySelector('.iskelet');

export function acilisKapat(kok: HTMLElement) {
  const ekran = document.getElementById('acilis');
  if (!ekran) return;
  let bitti = false;
  const kapat = () => {
    if (bitti) return;
    bitti = true;
    izle.disconnect();
    clearTimeout(sure);
    ekran.classList.add('kapaniyor');
    setTimeout(() => ekran.remove(), 220);
  };
  const izle = new MutationObserver(() => { if (sayfaHazir(kok)) kapat(); });
  const sure = setTimeout(kapat, SINIR);
  izle.observe(kok, { childList: true, subtree: true });
}
