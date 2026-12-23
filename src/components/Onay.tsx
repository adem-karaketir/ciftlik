import { useEffect, useState } from 'react';
import { BottomSheet } from './BottomSheet';

/**
 * Sürüm 4.15: tarayıcının markasız confirm() penceresi yerine uygulamanın kendi onay paneli.
 * Kullanım: if (!(await onayla('Bu aşı kaydı silinsin mi?'))) return;
 */
type Istek = { metin: string; evet: string; odakVazgec: boolean; coz: (b: boolean) => void };
let goster: ((i: Istek) => void) | null = null;

/** odakVazgec: çift kayıt gibi durumlarda Enter'a basmak "Evet" sayılmasın */
export function onayla(metin: string, evet = 'Evet, sil', odakVazgec = false): Promise<boolean> {
  if (!goster) return Promise.resolve(window.confirm(metin));
  return new Promise((coz) => goster!({ metin, evet, odakVazgec, coz }));
}

export function OnayHost() {
  const [i, setI] = useState<Istek | null>(null);
  useEffect(() => { goster = setI; return () => { if (goster === setI) goster = null; }; }, []);
  const bitir = (b: boolean) => { i?.coz(b); setI(null); };
  return (
    <BottomSheet open={!!i} title="Emin misiniz?" onClose={() => bitir(false)}>
      <p style={{ marginTop: 0 }}>{i?.metin}</p>
      <div className="grid2">
        <button type="button" className="btn" data-autofocus={i?.odakVazgec || undefined} onClick={() => bitir(false)}>Vazgeç</button>
        <button type="button" className={i?.odakVazgec ? 'btn' : 'btn danger'} data-autofocus={!i?.odakVazgec || undefined} onClick={() => bitir(true)}>{i?.evet}</button>
      </div>
    </BottomSheet>
  );
}
