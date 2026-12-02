import type { LucideIcon } from 'lucide-react';
import { Card } from '../components/ui';

/** Henüz geliştirilmemiş modüller için dürüst boş durum (Bölüm 4.7: çalışıyormuş gibi gösterilmez) */
export function Yakinda({ baslik, icon: I, asama, maddeler }: { baslik: string; icon: LucideIcon; asama: string; maddeler: string[] }) {
  return (
    <>
      <div className="page-title"><h1>{baslik}</h1></div>
      <div className="card empty"><div className="ei"><I aria-hidden /></div><b>{baslik} ekranı {asama}'de geliştirilecek</b><span className="muted">Onaylı tasarımı HTML prototipte görebilirsiniz. Bu ekran gerçek veritabanına bağlı olarak yapılacak.</span></div>
      <Card title="Bu ekranda olacaklar">
        <ul className="yakinda-list">{maddeler.map((m) => <li key={m}>{m}</li>)}</ul>
      </Card>
    </>
  );
}
