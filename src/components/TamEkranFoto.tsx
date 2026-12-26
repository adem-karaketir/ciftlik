/**
 * Dokununca tam ekran açılan fotoğraf (Sürüm 3.80). Kapatma: ✕ düğmesi, fotoğrafın dışına dokunma veya Esc.
 * Tam ekrandayken sayfa kaymaz; kapanınca odak fotoğrafa geri döner.
 */
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Maximize2, X } from 'lucide-react';
import { useGeriTusu } from './useGeriTusu';

/** sigdir: fotoğraf kırpılmadan bütün gösterilir; boş kalan kenarları fotoğrafın bulanık kopyası doldurur (Sürüm 3.83). */
export function BuyutulebilirFoto({ src, alt, className, imgClass, sigdir }: { src: string; alt: string; className?: string; imgClass?: string; sigdir?: boolean }) {
  const [acik, setAcik] = useState(false);
  const dugme = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={dugme} type="button" className={`foto-buyut${sigdir ? ' foto-sigdir' : ''}${className ? ' ' + className : ''}`} onClick={() => setAcik(true)} aria-label={`${alt} – tam ekran aç`}>
        {sigdir && <span className="foto-bulanik" aria-hidden style={{ backgroundImage: `url("${src}")` }} />}
        <img src={src} alt={alt} className={imgClass} />
        <span className="foto-buyut-ikon" aria-hidden><Maximize2 /></span>
      </button>
      {acik && <TamEkranFoto src={src} alt={alt} kapat={() => { setAcik(false); dugme.current?.focus(); }} />}
    </>
  );
}

export function TamEkranFoto({ src, alt, kapat }: { src: string; alt: string; kapat: () => void }) {
  const kapatDugme = useRef<HTMLButtonElement>(null);
  useGeriTusu(true, kapat);
  useEffect(() => {
    kapatDugme.current?.focus();
    const tus = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); kapat(); } };
    window.addEventListener('keydown', tus, true);
    const eski = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', tus, true); document.body.style.overflow = eski; };
  }, [kapat]);
  return createPortal(
    <div className="tam-ekran" role="dialog" aria-modal="true" aria-label={alt} onClick={kapat}>
      <img src={src} alt={alt} onClick={(e) => e.stopPropagation()} />
      <button ref={kapatDugme} type="button" className="tam-ekran-kapat" aria-label="Tam ekranı kapat" onClick={kapat}><X aria-hidden /></button>
    </div>,
    document.body,
  );
}
