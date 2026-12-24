/** Yöneticinin WhatsApp, kopyalama ya da paylaşmayla göndereceği hazır davet mesajı */
import { Copy, MessageCircle, Share2 } from 'lucide-react';
import { useApp } from '../state/AppContext';

export function DavetMesaji({ metin, aciklama }: { metin: string; aciklama: string }) {
  const app = useApp();
  const kopyala = async () => { try { await navigator.clipboard.writeText(metin); app.toast('Davet mesajı kopyalandı'); } catch { app.toast('Kopyalanamadı; mesajı seçip elle kopyalayın'); } };
  const paylas = typeof navigator !== 'undefined' && 'share' in navigator;
  return (
    <div className="form">
      <p className="muted" style={{ margin: 0 }}>{aciklama}</p>
      <textarea className="inp metin koop-davet-metin" readOnly rows={9} value={metin} aria-label="Davet mesajı" onFocus={(e) => e.currentTarget.select()} />
      <a className="btn primary block" href={`https://wa.me/?text=${encodeURIComponent(metin)}`} target="_blank" rel="noreferrer"><MessageCircle aria-hidden />WhatsApp ile gönder</a>
      <div className="grid2">
        <button type="button" className="btn block" onClick={() => void kopyala()}><Copy aria-hidden />Kopyala</button>
        {paylas && <button type="button" className="btn block" onClick={() => { navigator.share({ text: metin }).catch(() => undefined); }}><Share2 aria-hidden />Paylaş</button>}
      </div>
    </div>
  );
}
