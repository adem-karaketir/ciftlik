import type { CSSProperties } from 'react';

/** Hayvanlar simgesi: kullanıcının inek logosu (public/brand/foto.png kaynaklı).
 *  Görsel maske olarak kullanılır, rengi yazı rengini (currentColor) izler; böylece her temada uyumludur.
 *  Boyutu lucide simgeleriyle aynı kurallara uyar (svg.lucide ile birlikte .inek-ikon). */
export function InekIkon({ className, style }: { className?: string; style?: CSSProperties; arti?: boolean }) {
  return <span className={`inek-ikon ${className ?? ''}`} style={style} aria-hidden />;
}
