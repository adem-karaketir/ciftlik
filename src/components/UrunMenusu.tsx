/**
 * Üstteki Agrovia amblemi: hesabın girebildiği ürünler arasında geçiş ve ürün seçim ekranına (Agrovia ana sayfa) dönüş.
 * Giremediği ve "Yakında" olan ürünler burada yazılmaz; hepsi ürün seçim ekranındadır.
 *  `serit`: ilk sayfalardaki adı yazılı geçiş düğmesi (amblemin düğme olduğu anlaşılmıyordu). Sürüm 5.19: satırın solunda durur,
 *  ana panelde sağında "Paneli düzenle" vardır. Herkese görünür
 *  (Sürüm 4.99); tek ürünü olanda menü açmaz, doğrudan ürün seçim ekranına gider (öbür ürünlerin nedeni orada yazar).
 */
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronDown, ChevronRight, LayoutGrid } from 'lucide-react';
import { MARKA } from '../state/AppContext';
import { URUNLER, urunEngeli, useUrunler, type UrunId } from './urunler';

export function UrunMenusu({ simdi, className, boyut, once, serit }: { simdi: UrunId; className?: string; boyut?: number; once?: () => void; serit?: boolean }) {
  const { koop, demo, git } = useUrunler();
  const nav = useNavigate();
  const [acik, setAcik] = useState(false);
  const kutu = useRef<HTMLDivElement>(null), dugme = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!acik) return;
    kutu.current?.querySelector<HTMLButtonElement>('.urun-menu button')?.focus();
    const dis = (e: PointerEvent) => { if (!kutu.current?.contains(e.target as Node)) setAcik(false); };
    const tus = (e: KeyboardEvent) => { if (e.key === 'Escape') { setAcik(false); dugme.current?.focus(); } };
    document.addEventListener('pointerdown', dis); document.addEventListener('keydown', tus);
    return () => { document.removeEventListener('pointerdown', dis); document.removeEventListener('keydown', tus); };
  }, [acik]);
  const engel = urunEngeli(koop ?? null, demo);
  const L = URUNLER.filter((u) => u.id === simdi || (!u.yakinda && koop !== undefined && !engel[u.id]));
  const su = URUNLER.find((u) => u.id === simdi)!;
  const tek = L.length < 2;
  return (
    <div className={'urun-gecis' + (serit ? ' urun-serit' : '')} ref={kutu} onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setAcik(false); }}>
      {serit ? <button ref={dugme} type="button" aria-expanded={tek ? undefined : acik} onClick={() => (tek ? nav('/hub') : setAcik((x) => !x))}>
        <span className="urun-simge"><su.I aria-hidden /></span><span className="urun-ad"><b>{su.ad}</b> <small>Ürün değiştir</small></span>{tek ? <ChevronRight aria-hidden /> : <ChevronDown aria-hidden />}</button>
      : <button ref={dugme} type="button" className={className} aria-label="Agrovia ürünleri" title="Agrovia ürünleri" aria-expanded={acik} onClick={() => setAcik((x) => !x)}>
        <img src={MARKA.amblem} alt="" width={boyut} height={boyut} /><span className="urun-ok" aria-hidden><ChevronDown /></span></button>}
      {acik && <nav className="urun-menu" aria-label="Agrovia ürünleri arasında geçiş">
        <button type="button" onClick={() => { setAcik(false); nav('/hub'); }}><LayoutGrid aria-hidden /><span><b>Agrovia ana sayfa</b><small>Bütün ürünler</small></span></button>
        {L.map(({ id, ad, alt, I, yol }) => <button key={id} type="button" aria-current={id === simdi ? 'true' : undefined}
          onClick={() => { setAcik(false); if (id === simdi) return; once?.(); git(yol); }}>
          <I aria-hidden /><span><b>{ad}</b><small>{id === simdi ? 'Şu an buradasınız' : alt}</small></span>{id === simdi && <Check aria-hidden />}</button>)}
      </nav>}
    </div>
  );
}
