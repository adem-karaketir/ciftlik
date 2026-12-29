/** Agrovia AI sohbetindeki tek mesaj. Metin düz yazı olarak basılır; HTML ve bağlantı çalıştırılmaz (kaynak düğmelerini sunucu verir). */
import { BookOpen, RotateCcw, Sparkles } from 'lucide-react';
import type { CevapTuru, Kaynak } from '../data/asistan';
import { AI_AD, AI_GENEL, AI_KAYIT, AI_UYARI, bloklar } from '../lib/asistanMetin';
import { WhatsappDestek } from './WhatsappDestek';

/** Bağlantı bir yazı mı, uygulama ekranı mı? Kendi kaydını soran kişiye kaynak değil, kaydının durduğu ekran gösterilir (kayit.ts) */
const yaziMi = (K: Kaynak[]) => K.every((k) => /^\/(?:bilgi|yardim|kooperatif\/asistan)/.test(k.adres));
export interface Mesaj { no: number; kim: 'ben' | 'asistan'; metin: string; durum?: 'yaziyor' | 'bitti' | 'durdu' | 'hata'; tur?: CevapTuru; kaynaklar?: Kaynak[]; hata?: string; tekrar?: boolean; /** kayıt cevabında devam sorusunun ("peki geçen ay?") dayanacağı soru */ konu?: string; /** gönderilmeden silinen kişisel bilgi sayısı */ silinen?: number }

export function AsistanMesaj({ m, ac, yenidenDene }: { m: Mesaj; ac: (adres: string) => void; yenidenDene?: () => void }) {
  if (m.kim === 'ben') return <div className="ai-msj ben"><span className="sr-only">Siz: </span>{m.metin}</div>;
  return (
    <div className="ai-msj asistan">
      <div className="ai-kim"><Sparkles aria-hidden />{AI_AD}</div>
      {bloklar(m.metin).map((b, i) => (b.tur === 'p' ? <p key={i}>{b.metin}</p>
        : b.tur === 'ul' ? <ul key={i}>{b.satir.map((s, j) => <li key={j}>{s}</li>)}</ul> : <ol key={i}>{b.satir.map((s, j) => <li key={j}>{s}</li>)}</ol>))}
      {m.durum === 'yaziyor' && <div className="ai-yaziyor" role="status"><i /><i /><i /><span className="sr-only">Cevap yazılıyor</span></div>}
      {m.durum === 'durdu' && <p className="muted ai-kucuk">Cevap durduruldu.</p>}
      {m.durum === 'hata' && <div className="ai-hata" role="alert"><span>{m.hata}</span>{yenidenDene && <button className="btn sm" onClick={yenidenDene}><RotateCcw aria-hidden />Yeniden dene</button>}</div>}
      {m.durum === 'bitti' && !!m.kaynaklar?.length && <div className="ai-kaynak" role="group" aria-label={yaziMi(m.kaynaklar) ? 'Kaynak yazılar' : 'İlgili ekranlar'}>
        <span className="muted">{yaziMi(m.kaynaklar) ? 'Kaynak:' : 'İlgili ekran:'}</span>
        {m.kaynaklar.map((k) => <button key={k.adres + k.baslik} onClick={() => ac(k.adres)}><BookOpen aria-hidden />{k.baslik}</button>)}
        {m.kaynaklar.filter((k) => k.alinti).map((k) => <q key={k.adres + k.baslik} className="ai-alinti">{k.alinti}</q>)}
      </div>}
      {m.durum === 'bitti' && !!m.silinen && <p className="muted ai-kucuk">Sorunuzdaki kişisel bilgi (ad, numara, adres gibi) gönderilmeden silindi.</p>}
      {m.durum === 'bitti' && m.tur === 'bulunamadi' && <WhatsappDestek ince />}
      {m.durum === 'bitti' && m.tur === 'kayit' && <p className="muted ai-kucuk">{AI_KAYIT}</p>}
      {m.durum === 'bitti' && (m.tur === 'cevap' || m.tur === 'genel') && <p className="muted ai-kucuk">{m.tur === 'genel' && <b>{AI_GENEL} </b>}{AI_UYARI}</p>}
    </div>
  );
}
