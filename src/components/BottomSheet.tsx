import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, X } from 'lucide-react';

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

/** Alttan açılan panel (Bölüm 4.4, 4.6). Masaüstünde sağ yan panel olur. */
export function BottomSheet({ open, title, onClose, children, tam, sag }: { /** telefonda bütün ekranı kaplar, kapatma düğmesi soldaki geri okudur */ tam?: boolean; /** başlığın sağı */ sag?: ReactNode; open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  // Kapatma fonksiyonu her çizimde yeniden oluşabilir; odak yalnız panel AÇILIRKEN bir kez ayarlanmalı
  // (yoksa yazarken her tuşta odak kapat düğmesine kaçar).
  const kapatRef = useRef(onClose);
  kapatRef.current = onClose;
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
    return () => { document.removeEventListener('keydown', k); window.clearTimeout(t); };
  }, [open]);
  if (!open) return null;
  return createPortal(
    <>
      <div className="scrim show" onClick={onClose} />
      <div className={'sheet show' + (tam ? ' tam' : '')} role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <div className="inner" onClick={uyariyaKay}>
          {!tam && <div className="grab" />}
          {tam ? <div className="sh"><button className="icon-btn" onClick={onClose} aria-label="Geri"><ArrowLeft aria-hidden /></button><h2>{title}</h2>{sag}</div> : <div className="sh"><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Kapat"><X aria-hidden /></button></div>}
          {children}
        </div>
      </div>
    </>,
    document.body,
  );
}
