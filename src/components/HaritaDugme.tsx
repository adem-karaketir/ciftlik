import { Navigation } from 'lucide-react';

/** Sürüm 4.27: Google Haritalar'da yol tarifi (yeni sekmede / telefonda Haritalar uygulamasında açılır) */
export function HaritaDugme({ url, etiket, aciklama }: { url?: string; etiket: string; aciklama?: string }) {
  if (!url) return null;
  return <a className="btn sm harita-dug" href={url} target="_blank" rel="noopener noreferrer" aria-label={aciklama ?? etiket}><Navigation aria-hidden />{etiket}</a>;
}
