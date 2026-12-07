import { basHarf } from '../lib/format';

/** Kullanıcı simgesi: profil fotoğrafı varsa o, yoksa adının baş harfleri (Sürüm 3.60) */

export function Avatar({ ad, foto, boyut = 40, className = '' }: { ad: string; foto?: string; boyut?: number; className?: string }) {
  return (
    <span className={`avatar ${className}`} style={{ width: boyut, height: boyut, fontSize: Math.round(boyut * 0.4) }} aria-hidden>
      {foto ? <img src={foto} alt="" width={boyut} height={boyut} /> : basHarf(ad)}
    </span>
  );
}
