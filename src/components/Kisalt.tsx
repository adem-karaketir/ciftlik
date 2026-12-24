/** Uzun sayfaları kısaltan ortak parçalar (Sürüm 5.13): önemli bilgi üstte durur, ayrıntı dokununca açılır. Yerel kopya yazılmaz. */
import { useState, type ReactNode } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

/** Listenin başta kaç satırı görünür: en fazla iki satır gizlenecekse hepsi gösterilir */
// eslint-disable-next-line react-refresh/only-export-components
export const kisaAdet = (toplam: number, ilk: number) => (toplam <= ilk + 2 ? toplam : ilk);

/** Listenin altındaki "Tümünü göster (12)" / "Daha az göster" düğmesi; gizlenen yoksa çizilmez */
export function TumunuGoster({ toplam, ilk, acik, onChange, ad }: { toplam: number; ilk: number; acik: boolean; onChange: (v: boolean) => void; ad?: string }) {
  if (kisaAdet(toplam, ilk) >= toplam) return null;
  return <button type="button" className="btn block kisalt-dug" aria-expanded={acik} onClick={() => onChange(!acik)}>
    {acik ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />}{acik ? 'Daha az göster' : ad ?? `Tümünü göster (${toplam})`}</button>;
}

/** Hesap açıklaması gibi ara sıra okunan yazı: tek satır başlık, dokununca açılır */
export function Aciklama({ baslik = 'Nasıl hesaplanıyor?', children }: { baslik?: string; children: ReactNode }) {
  return <details className="aciklama"><summary>{baslik}</summary><div className="muted">{children}</div></details>;
}

/** Kartın içindeki açılır bölüm. İçerik yalnız açıkken çizilir (grafik genişliğini doğru ölçer). */
export function Acilir({ baslik, ilkAcik = false, children }: { baslik: string; ilkAcik?: boolean; children: () => ReactNode }) {
  const [acik, setAcik] = useState(ilkAcik);
  return <div className="acilir"><button type="button" className="acilir-dug" aria-expanded={acik} onClick={() => setAcik(!acik)}>{baslik}<ChevronDown aria-hidden /></button>{acik && children()}</div>;
}
