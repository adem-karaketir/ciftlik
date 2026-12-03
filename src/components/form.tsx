import { useId, type ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';
import { isoD, nf, parseTL, today } from '../lib/format';

/** Etiket + ipucu + hata ile form alanı (Bölüm 4.5) */
export function Alan({ etiket, ipucu, hata, children, id }: { etiket: ReactNode; ipucu?: ReactNode; hata?: string; children: ReactNode; id?: string }) {
  return (
    <div className="field">
      <label htmlFor={id}>{etiket}</label>
      {children}
      {ipucu && !hata && <span className="hint">{ipucu}</span>}
      {hata && <span className="err" role="alert"><CircleAlert aria-hidden />{hata}</span>}
    </div>
  );
}

/** Ondalıklı sayı alanı: telefonda sayı klavyesi açar, virgül veya nokta kabul eder */
export function SayiAlani({ etiket, deger, onChange, birim, ipucu, hata, otomatikOdak, yerTutucu }: {
  etiket: ReactNode; deger: string; onChange: (v: string) => void; birim?: string; ipucu?: ReactNode; hata?: string; otomatikOdak?: boolean; yerTutucu?: string;
}) {
  const id = useId();
  return (
    <Alan etiket={etiket} ipucu={ipucu} hata={hata} id={id}>
      <div className="inp-birim">
        <input id={id} className={`inp num ${hata ? 'invalid' : ''}`} inputMode="decimal" autoComplete="off" value={deger} placeholder={yerTutucu ?? '0'}
          onChange={(e) => onChange(e.target.value.replace(/[^0-9.,]/g, ''))} data-autofocus={otomatikOdak || undefined} aria-invalid={!!hata} />
        {birim && <span className="birim">{birim}</span>}
      </div>
    </Alan>
  );
}

export function TarihAlani({ etiket, deger, onChange, ipucu, hata, min, max = today() }: { etiket: ReactNode; deger: Date; onChange: (d: Date) => void; ipucu?: ReactNode; hata?: string; min?: Date; max?: Date | null }) {
  const id = useId();
  return (
    <Alan etiket={etiket} ipucu={ipucu} hata={hata} id={id}>
      <input id={id} type="date" className={`inp ${hata ? 'invalid' : ''}`} value={isoD(deger)} min={min ? isoD(min) : undefined} max={max ? isoD(max) : undefined}
        onChange={(e) => { const v = e.target.value; if (!v) return; const [y, m, g] = v.split('-').map(Number); onChange(new Date(y, m - 1, g)); }} />
    </Alan>
  );
}

export function MetinAlani({ etiket, deger, onChange, ipucu, hata, yerTutucu, liste, cokSatir, otomatikOdak, buyukHarf }: {
  etiket: ReactNode; deger: string; onChange: (v: string) => void; ipucu?: ReactNode; hata?: string; yerTutucu?: string; liste?: string[]; cokSatir?: boolean; otomatikOdak?: boolean;
  /** Yazılanı her zaman BÜYÜK HARF yapar (küpe no); telefonda klavye de büyük harfle açılır */
  buyukHarf?: boolean;
}) {
  const id = useId();
  return (
    <Alan etiket={etiket} ipucu={ipucu} hata={hata} id={id}>
      {cokSatir
        ? <textarea id={id} className="inp metin" rows={2} value={deger} placeholder={yerTutucu} onChange={(e) => onChange(e.target.value)} />
        : <input id={id} className={`inp ${hata ? 'invalid' : ''}`} value={deger} placeholder={yerTutucu} list={liste ? id + 'l' : undefined} autoComplete="off"
            onChange={(e) => onChange(buyukHarf ? kupeBuyuk(e.target.value) : e.target.value)} autoCapitalize={buyukHarf ? 'characters' : undefined}
            spellCheck={buyukHarf ? false : undefined} data-autofocus={otomatikOdak || undefined} aria-invalid={!!hata} />}
      {liste && <datalist id={id + 'l'}>{liste.map((x) => <option key={x} value={x} />)}</datalist>}
    </Alan>
  );
}

export function Anahtar({ etiket, acik, onChange, alt }: { etiket: ReactNode; acik: boolean; onChange: (v: boolean) => void; alt?: ReactNode }) {
  return (
    <label className="toggle"><span>{etiket}{alt && <small className="muted" style={{ display: 'block' }}>{alt}</small>}</span>
      <button type="button" className="switch" role="switch" aria-checked={acik} onClick={() => onChange(!acik)} /></label>
  );
}

/** "12,5" → 12.5; boş → 0 (bos=0) veya NaN */
export const sayi = (s: string, bosDeger = 0) => (s.trim() === '' ? bosDeger : parseTL(s));
/** Sayıyı form alanına yazılacak metne çevirir (12.5 → "12,5") */
export const yaz = (n: number | null | undefined, ondalik = 1) => (n == null || Number.isNaN(n) ? '' : nf(n, Number.isInteger(n) ? 0 : ondalik).replace(/\./g, ''));

/** Küpe numarası büyük harf: Latin harfler (i/ı → I, İ → I); resmi küpeler Latin alfabesiyle basılır */
export const kupeBuyuk = (s: string) => s.replace(/[ıi]/g, 'I').replace(/İ/g, 'I').toUpperCase();
