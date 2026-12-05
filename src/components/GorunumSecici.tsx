import { useEffect, useRef, useState } from 'react';
import { Check, SlidersHorizontal } from 'lucide-react';

/** Kişisel görünüm seçici (Sürüm 3.37, 3.40): sağ üstte küçük düğme, açılır listeden görünüm seçilir */
export function GorunumSecici<T extends string>({ etiket, secenekler, deger, onSec }: {
  etiket: string; secenekler: { id: T; ad: string; ac: string }[]; deger: T; onSec: (v: T) => void;
}) {
  const [menu, setMenu] = useState(false);
  const kutu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const kapat = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !kutu.current?.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener('mousedown', kapat); document.addEventListener('keydown', kapat);
    return () => { document.removeEventListener('mousedown', kapat); document.removeEventListener('keydown', kapat); };
  }, [menu]);
  return (
    <div className="gc-sec" ref={kutu}>
      <button type="button" className="gc-sec-dug" aria-label={`${etiket} seç`} aria-haspopup="menu" aria-expanded={menu} title={etiket} onClick={() => setMenu(!menu)}><SlidersHorizontal size={16} /></button>
      {menu && <div className="gc-menu" role="menu" aria-label={etiket}>
        {secenekler.map((x) => <button key={x.id} type="button" role="menuitemradio" aria-checked={deger === x.id} onClick={() => { onSec(x.id); setMenu(false); }}>
          <span className="gc-menu-ik">{deger === x.id ? <Check size={16} /> : null}</span><span><b>{x.ad}</b><small>{x.ac}</small></span></button>)}
        <small className="gc-menu-not">Seçim size özeldir; diğer kullanıcıları etkilemez.</small>
      </div>}
    </div>
  );
}
