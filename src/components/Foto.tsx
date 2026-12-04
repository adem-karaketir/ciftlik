import type { ReactNode } from 'react';

/** Uygulamaya gömülü gerçek fotoğraf (public/foto/<ad>-800|1280.webp). Kaynaklar: public/foto/KAYNAKLAR.md */
export function Foto({ ad, className, oncelikli = false }: { ad: string; className?: string; oncelikli?: boolean }) {
  return (
    <img
      className={className}
      src={`/foto/${ad}-800.webp`}
      srcSet={`/foto/${ad}-800.webp 800w, /foto/${ad}-1280.webp 1280w`}
      sizes="(min-width: 960px) 760px, 100vw"
      alt=""
      aria-hidden
      loading={oncelikli ? 'eager' : 'lazy'}
      decoding="async"
    />
  );
}

/** Sayfa başında fotoğraflı başlık şeridi */
export function SayfaBanner({ foto, baslik, alt, children }: { foto: string; baslik: string; alt?: string; children?: ReactNode }) {
  return (
    <header className="banner">
      <Foto ad={foto} className="banner-foto" oncelikli />
      <div className="banner-ic">
        <div><h1>{baslik}</h1>{alt && <p>{alt}</p>}</div>
        {children && <div className="banner-eylem">{children}</div>}
      </div>
    </header>
  );
}
