import { useApp } from '../state/AppContext';

/** "Kaydedildi • Geri al" bildirimi (Bölüm 4.1-5) */
export function ToastHost() {
  const { aktifToast: t, toastKapat, toast } = useApp();
  return (
    <div className={`toast ${t ? 'show' : ''}`} role="status" aria-live="polite">
      <span>{t?.msg}</span>
      {t?.undo && <button onClick={() => { t.undo!(); toastKapat(); toast('İşlem geri alındı'); }}>Geri al</button>}
    </div>
  );
}
