import { useState, type ChangeEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/** Sürüm 4.40: şifre kutusu + "göster / gizle" düğmesi (telefonda yanlış yazılan şifre görülebilsin) */
export function SifreGirdisi({ id, value, onChange, autoComplete, invalid }: {
  id: string; value: string; onChange: (e: ChangeEvent<HTMLInputElement>) => void; autoComplete: string; invalid?: boolean;
}) {
  const [acik, setAcik] = useState(false);
  return (
    <div className="sifre-kutu">
      <input className="inp" id={id} type={acik ? 'text' : 'password'} autoComplete={autoComplete} autoCapitalize="none" spellCheck={false}
        value={value} onChange={onChange} aria-invalid={invalid || undefined} />
      <button type="button" className="sifre-goz" aria-label={acik ? 'Şifreyi gizle' : 'Şifreyi göster'} aria-pressed={acik} onClick={() => setAcik(!acik)}>
        {acik ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
      </button>
    </div>
  );
}
