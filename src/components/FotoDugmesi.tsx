import { useId } from 'react';
import { Camera } from 'lucide-react';

/** Kamera / galeri seçimi. Telefonda "Fotoğraf çek" veya "Galeriden seç" seçeneklerini sistem sunar. */
export function FotoDugmesi({ etiket, sec, sinif = 'btn', yalnizSimge, kamera }: { etiket: string; sec: (f: File) => void; sinif?: string; yalnizSimge?: boolean; kamera?: boolean }) {
  const id = useId();
  return (
    <label htmlFor={id} className={sinif} role="button" tabIndex={0} title={yalnizSimge ? etiket : undefined} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') (document.getElementById(id) as HTMLInputElement)?.click(); }}>
      <Camera aria-hidden />{yalnizSimge ? <span className="sr-only">{etiket}</span> : etiket}
      <input id={id} type="file" accept="image/*" capture={kamera ? 'environment' : undefined} className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) sec(f); e.target.value = ''; }} />
    </label>
  );
}
