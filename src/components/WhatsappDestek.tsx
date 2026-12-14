/** Sürüm 4.19: "WhatsApp'tan yazın" düğmesi; numara girilmemişse hiçbir şey göstermez. */
import { MessageCircle } from 'lucide-react';
import { numaraGoster, useDestek, waBag } from '../lib/destek';

export function WhatsappDestek({ metin, ince = false }: { metin?: string; ince?: boolean }) {
  const d = useDestek();
  if (!d.whatsapp) return null;
  return (
    <a className={ince ? 'wa-ince' : 'btn block wa-btn'} href={waBag(d.whatsapp, metin)} target="_blank" rel="noopener noreferrer">
      <MessageCircle aria-hidden />{ince ? <>Yardım mı lazım? <b>WhatsApp'tan yazın</b></> : <span>WhatsApp destek hattı<small>{numaraGoster(d.whatsapp)}{d.saatler ? ' • ' + d.saatler : ''}</small></span>}
    </a>
  );
}
