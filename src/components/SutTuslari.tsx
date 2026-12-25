/** Kehribar temasının süt girişi (Sürüm 5.20): büyük litre kutuları ve ekrandaki tuş takımı. Telefonun klavyesi açılmaz; bilgisayarda klavyeyle yazılır. */
import { useId, type RefObject } from 'react';
import { CircleAlert, Delete } from 'lucide-react';

const temiz = (v: string) => v.replace(/[^0-9.,]/g, '');

export function LitreKutusu({ etiket, deger, onChange, ipucu, hata, uyari, otomatikOdak }: {
  etiket: string; deger: string; onChange: (v: string) => void; ipucu?: string; hata?: string; uyari?: string; otomatikOdak?: boolean;
}) {
  const id = useId();
  return (
    <label className={'lk' + (hata ? ' hatali' : '')} htmlFor={id}>
      <b>{etiket}</b>
      <span className="lk-deger"><input id={id} data-litre="" className="num" inputMode="none" autoComplete="off" value={deger} placeholder="0" aria-invalid={!!hata} aria-describedby={ipucu ? id + 'i' : undefined}
        onFocus={(e) => e.target.select()} onChange={(e) => onChange(temiz(e.target.value))} data-autofocus={otomatikOdak || undefined} /><i aria-hidden>L</i></span>
      {ipucu && <small id={id + 'i'}>{ipucu}</small>}
      {hata ? <span className="err" role="alert"><CircleAlert aria-hidden />{hata}</span> : uyari && <span className="sayac-uyari">{uyari}</span>}
    </label>
  );
}

/** Tuş, imlecin olduğu yere yazar; seçili rakamın yerine geçer (dolu kutuya dokununca eskisini silmek gerekmez) */
function yaz(el: HTMLInputElement, tus: string) {
  const v = el.value, bas = el.selectionStart ?? v.length, son = el.selectionEnd ?? v.length;
  const once = tus === 'sil' && bas === son ? v.slice(0, Math.max(0, bas - 1)) : v.slice(0, bas), sonra = v.slice(son);
  if (tus === ',' && /[.,]/.test(once + sonra)) return;
  const ek = tus === 'sil' ? '' : tus === ',' && !once ? '0,' : tus;
  const yeni = once + ek + sonra;
  if (yeni.length > 7) return;
  // React'in değişikliği görmesi için tarayıcının kendi değer yazıcısı kullanılır
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, yeni);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  const yer = once.length + ek.length;
  el.setSelectionRange(yer, yer);
}

const TUSLAR = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'sil'];

export function TusTakimi({ kutu }: { kutu: RefObject<HTMLInputElement | null> }) {
  return (
    <div className="tuslar" role="group" aria-label="Rakam tuşları">
      {TUSLAR.map((t) => (
        <button key={t} type="button" tabIndex={-1} aria-label={t === 'sil' ? 'Sil' : t === ',' ? 'Virgül' : t} onMouseDown={(e) => e.preventDefault()}
          onClick={() => { const el = kutu.current; if (!el) return; if (document.activeElement !== el) el.focus(); yaz(el, t); }}>{t === 'sil' ? <Delete aria-hidden /> : t}</button>
      ))}
    </div>
  );
}
