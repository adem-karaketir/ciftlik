import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

/** Alttan açılan panel (Bölüm 4.4, 4.6). Masaüstünde sağ yan panel olur. */
export function BottomSheet({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', k);
    const t = window.setTimeout(() => ref.current?.querySelector<HTMLElement>('[data-autofocus],button')?.focus(), 60);
    return () => { document.removeEventListener('keydown', k); window.clearTimeout(t); };
  }, [open, onClose]);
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
