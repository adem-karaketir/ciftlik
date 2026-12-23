import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

/** Alttan açılan panel (Bölüm 4.4, 4.6). Masaüstünde sağ yan panel olur. */
export function BottomSheet({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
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
      <div className="sheet show" role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <div className="inner">
          <div className="grab" />
          <div className="sh"><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Kapat"><X aria-hidden /></button></div>
          {children}
        </div>
      </div>
    </>,
    document.body,
  );
}
