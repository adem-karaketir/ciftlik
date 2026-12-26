import { useEffect, useState } from 'react';
import { BottomSheet } from './BottomSheet';
import { onayGosterici, type Istek } from './onaySor';

export { onayla } from './onaySor';

export function OnayHost() {
  const [i, setI] = useState<Istek | null>(null);
  useEffect(() => { onayGosterici(setI); return () => onayGosterici(null, setI); }, []);
  const bitir = (b: boolean) => { i?.coz(b); setI(null); };
  return (
    <BottomSheet open={!!i} title="Emin misiniz?" onClose={() => bitir(false)}>
      <p style={{ marginTop: 0, whiteSpace: 'pre-line' }}>{i?.metin}</p>
      <div className="grid2">
        <button type="button" className="btn" data-autofocus={i?.odakVazgec || undefined} onClick={() => bitir(false)}>{i?.hayir}</button>
        <button type="button" className={i?.odakVazgec ? 'btn' : 'btn danger'} data-autofocus={!i?.odakVazgec || undefined} onClick={() => bitir(true)}>{i?.evet}</button>
      </div>
    </BottomSheet>
  );
}
