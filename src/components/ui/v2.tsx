/**
 * Tasarım v2 ortak bileşenleri. Hepsi yalnız ortak tokenları kullanır; dört görünüm × açık/koyu × Güneş modunda çalışır.
 * Gruplama tokenlarla otomatik değişir: Sakin'de tek kutu gruplu liste, Toprak'ta ayrık kutular, Net'te çizgili kart.
 */
import type { ReactNode } from 'react';
import { ChevronRight, CircleAlert, Info, TriangleAlert, type LucideIcon } from 'lucide-react';

export type DurumTon = 'vurgu' | 'uyari' | 'tehlike' | 'bilgi' | 'notr';

/** Başlıklı grup: içindeki ListeOgesi'leri tek kutu (ya da temaya göre ayrık kutular) olarak dizer */
export function Grup({ baslik, sag, alt, children, className = '' }: { baslik?: ReactNode; sag?: ReactNode; alt?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={'v2-grup ' + className}>
      {(baslik || sag) && <div className="v2-grup-h">{baslik && <h2>{baslik}</h2>}{sag}</div>}
      <div className="v2-grup-kutu">{children}</div>
      {alt && <p className="v2-grup-alt">{alt}</p>}
    </section>
  );
}

/** Liste satırı: solda simge kutucuğu veya küçük resim, ortada başlık ve alt satır, sağda değer/rozet ve ok */
export function ListeOgesi({ simge: I, ton = 'vurgu', resim, baslik, alt, sag, ok, onClick, etiket }: {
  simge?: LucideIcon; ton?: DurumTon; resim?: ReactNode; baslik: ReactNode; alt?: ReactNode; sag?: ReactNode; ok?: boolean; onClick?: () => void; etiket?: string;
}) {
  const ic = <>
    {resim ?? (I && <span className={'v2-ik t-' + ton} aria-hidden><I /></span>)}
    <span className="v2-satir-tx"><b>{baslik}</b>{alt && <small>{alt}</small>}</span>
    {sag != null && <span className="v2-satir-sag">{sag}</span>}
    {(ok ?? !!onClick) && <ChevronRight aria-hidden className="v2-satir-ok" />}
  </>;
  return onClick
    ? <button type="button" className="v2-satir" onClick={onClick} aria-label={etiket}>{ic}</button>
    : <div className="v2-satir">{ic}</div>;
}

/** Durum rozeti: renk her zaman kelimeyle birlikte */
export function Rozet({ ton = 'notr', simge: I, children }: { ton?: DurumTon; simge?: LucideIcon; children: ReactNode }) {
  return <span className={'v2-rozet t-' + ton}>{I && <I aria-hidden />}{children}</span>;
}

/** 8 px renkli nokta + kelime (Net Kontrol'ün durum gösterimi; her temada kullanılabilir) */
export function DurumNoktasi({ ton = 'notr', children }: { ton?: DurumTon; children: ReactNode }) {
  return <span className={'v2-nokta t-' + ton}><span aria-hidden />{children}</span>;
}

/** Uyarı kutusu: solda simge, kalın ilk cümle, açıklama */
export function UyariKutusu({ ton = 'uyari', baslik, children, simge }: { ton?: 'uyari' | 'tehlike' | 'bilgi'; baslik: ReactNode; children?: ReactNode; simge?: LucideIcon }) {
  const I = simge ?? (ton === 'tehlike' ? CircleAlert : ton === 'bilgi' ? Info : TriangleAlert);
  return <div className={'v2-uyari t-' + ton} role={ton === 'tehlike' ? 'alert' : undefined}><I aria-hidden /><div><b>{baslik}</b>{children && <> {children}</>}</div></div>;
}

/** Hesap özeti (fiş): satırlar, çizgi ve kalın toplam */
export function Fis({ satirlar, toplam }: { satirlar: { ad: ReactNode; deger: ReactNode; eksi?: boolean }[]; toplam: { ad: ReactNode; deger: ReactNode } }) {
  return (
    <div className="v2-fis num">
      {satirlar.map((s, i) => <div key={i} className="v2-fis-s"><span>{s.eksi ? '− ' : ''}{s.ad}</span><span>{s.deger}</span></div>)}
      <div className="v2-fis-t"><span>{toplam.ad}</span><b>{toplam.deger}</b></div>
    </div>
  );
}

/** Yüklenirken içerik şeklinde yer tutucu (azaltılmış harekette titremez) */
export function Iskelet({ satir = 3 }: { satir?: number }) {
  return <div className="v2-iskelet" aria-busy="true" aria-label="Yükleniyor">{Array.from({ length: satir }, (_, i) => <span key={i} />)}</div>;
}
