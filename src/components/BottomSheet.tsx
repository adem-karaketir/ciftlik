import { useEffect, useRef, type MouseEvent, type ReactNode, type SyntheticEvent } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, X } from 'lucide-react';
import { onayla } from './onaySor';
import { useGeriTusu } from './useGeriTusu';

/** Sürüm 5.9: Kaydet'e basınca uyarı ekranın dışında kalırsa form oraya kayar (yoksa düğme çalışmıyor sanılır) */
function uyariyaKay(e: MouseEvent<HTMLElement>) {
  if (!(e.target as HTMLElement).closest('.btn.primary.block')) return;
  const kok = e.currentTarget;
  window.setTimeout(() => {
    const u = kok.querySelector<HTMLElement>('.err,.kapasite-onay');
    if (!u) return;
    const r = u.getBoundingClientRect(), form = (kok.closest('.sheet') ?? kok).getBoundingClientRect(), alt = Math.min(window.innerHeight, form.bottom) - 130;
    if (r.top < Math.max(0, form.top) + 8 || r.bottom > alt) u.scrollIntoView({ block: 'center', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, 120);
}

type Kutu = HTMLInputElement | HTMLTextAreaElement;
/** Elle yazılan kutular; tarih, onay kutusu ve arama sayılmaz */
const KUTU = 'textarea,input:not([type=date]):not([type=checkbox]):not([type=radio]):not([type=file]):not([type=search]):not([type=password])';

/** Bu sözlerden biri düğmede geçiyorsa panel bir kayıt formudur (renk forma göre değişir) */
const KAYIT = /kaydet|ekle|gönder|öde|oluştur|güncelle/i;
const HATA = '.err,[role=alert],.note.danger,.kapasite-onay';
const aramaMi = (k: Kutu) => /(^|\s)ara(\s|$|…)/i.test([k.placeholder, k.getAttribute('aria-label'), ...[...(k.labels ?? [])].map((l) => l.textContent)].join(' '));

/** Alttan açılan panel (Bölüm 4.4, 4.6). Masaüstünde sağ yan panel olur. */
export function BottomSheet({ open, title, onClose, children, tam, sag }: { /** telefonda bütün ekranı kaplar, kapatma düğmesi soldaki geri okudur */ tam?: boolean; /** başlığın sağı */ sag?: ReactNode; open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  // Kapatma fonksiyonu her çizimde yeniden oluşabilir; odak yalnız panel AÇILIRKEN bir kez ayarlanmalı
  // (yoksa yazarken her tuşta odak kapat düğmesine kaçar).
  const kapatRef = useRef(onClose);
  // Sürüm 5.29: yazılan ama kaydedilmeyen bir şey varken çarpıya, dışarıya veya Escape'e basılırsa sorulur.
  // Kutunun ilk hâli, kişi ona dokununca saklanır; geri eski hâline getirirse sorulmaz. Kayıttan sonra form onClose'u kendisi çağırır, oradan sorulmaz.
  // Yalnız kişinin yazdığı kutu sayılır: fotoğraftan okunan ya da ekran değişince dolan değer için sorulmaz.
  const ilk = useRef(new Map<Kutu, string>());
  const yazilan = useRef(new Set<Kutu>());
  /** Son "Kaydet"e basıldığındaki değerler: kayıttan sonra açık kalan panelde (ör. kritik seviye) hata yoksa kaydedilmiş sayılır */
  const denenen = useRef(new Map<Kutu, string>());
  const soruluyor = useRef(false);
  const sakla = (e: SyntheticEvent) => {
    const h = e.target as HTMLElement, k = h.matches?.(KUTU) ? h : h.closest?.('.sayac')?.querySelector(KUTU);
    if (k && !ilk.current.has(k as Kutu)) ilk.current.set(k as Kutu, (k as Kutu).value);
  };
  const yazdi = (e: SyntheticEvent) => {
    const h = e.target as HTMLElement;
    const k = e.type === 'input' ? (h.matches(KUTU) ? h : null) : h.closest('.sayac-d')?.closest('.sayac')?.querySelector(KUTU);
    if (k) yazilan.current.add(k as Kutu);
    const dugme = e.type === 'click' ? h.closest('.btn,.linkbtn')?.textContent ?? '' : '';
    if (/vazgeç|düzelt/i.test(dugme)) denenen.current.clear();
    else if (KAYIT.test(dugme)) for (const x of yazilan.current) denenen.current.set(x, x.value);
  };
  const kapat = async () => {
    if (soruluyor.current) return;
    const kok = ref.current;
    const kaydet = [...(kok?.querySelectorAll('.btn') ?? [])].some((b) => KAYIT.test(b.textContent ?? ''));
    // "Yine de kaydet" gibi bir soru duruyorsa kayıt henüz yapılmamıştır
    const hata = !!kok?.querySelector(HATA) || [...(kok?.querySelectorAll('.btn') ?? [])].some((b) => /yine de/i.test(b.textContent ?? ''));
    if (kaydet && [...ilk.current].some(([k, v]) => yazilan.current.has(k) && !aramaMi(k) && kok!.contains(k) && k.value !== v && (hata || denenen.current.get(k) !== k.value))) {
      soruluyor.current = true;
      const evet = await onayla('Yazdıklarınız kaydedilmedi. Kapatırsanız silinir.', 'Kapat, silinsin', true, 'Forma dön');
      soruluyor.current = false;
      if (!evet) return;
    }
    onClose();
  };
  kapatRef.current = () => void kapat();
  // Sürüm 5.30: telefonun geri tuşu ve geri kaydırma da çarpı gibi davranır
  useGeriTusu(open, () => void kapat());
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') kapatRef.current(); };
    document.addEventListener('keydown', k);
    const t = window.setTimeout(() => {
      const kok = ref.current;
      // Yavaş telefonda bu gecikme uzayabilir: kişi o arada bir kutuya dokunduysa imleç elinden alınmaz (yoksa akşam sütü sabah kutusuna yazılırdı)
      if (kok?.contains(document.activeElement)) return;
      (kok?.querySelector<HTMLElement>('[data-autofocus]') ?? kok?.querySelector<HTMLElement>('button'))?.focus();
    }, 60);
    const kutular = ilk.current, elle = yazilan.current, son = denenen.current;
    return () => { document.removeEventListener('keydown', k); window.clearTimeout(t); kutular.clear(); elle.clear(); son.clear(); };
  }, [open]);
  if (!open) return null;
  return createPortal(
    <>
      <div className="scrim show" onClick={() => void kapat()} />
      <div className={'sheet show' + (tam ? ' tam' : '')} role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <div className="inner" onClick={uyariyaKay} onFocusCapture={sakla} onPointerDownCapture={sakla} onInputCapture={yazdi} onClickCapture={yazdi}>
          {!tam && <div className="grab" />}
          {tam ? <div className="sh"><button className="icon-btn" onClick={() => void kapat()} aria-label="Geri"><ArrowLeft aria-hidden /></button><h2>{title}</h2>{sag}</div> : <div className="sh"><h2>{title}</h2><button className="icon-btn" onClick={() => void kapat()} aria-label="Kapat"><X aria-hidden /></button></div>}
          {children}
        </div>
      </div>
    </>,
    document.body,
  );
}
