/** Basit görünümün ortak parçaları (Sürüm 5.25): sayfa başlığı, onay sorusu, bitti ekranı, arama düğmesi, mod değiştirme */
import { useEffect, useRef, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronLeft, Phone } from 'lucide-react';
import { tercihYaz, useTercihHam } from '../lib/tercih';
import { useYakinlar } from '../lib/basitYerel';

export const useBasitMi = () => useTercihHam('mod') === 'basit';
export function useModDegistir() {
  const nav = useNavigate();
  return (basit: boolean) => { void tercihYaz('mod', basit ? 'basit' : 'ayrintili'); nav('/', { replace: true }); };
}

/** Başlık ekran değişince odak alır: ekran okuyucu yeni ekranı söyler, sayfa baştan görünür */
export function BasitUst({ baslik, geri }: { baslik: string; geri?: () => void }) {
  const nav = useNavigate();
  const h = useRef<HTMLHeadingElement>(null);
  useEffect(() => { window.scrollTo(0, 0); h.current?.focus({ preventScroll: true }); }, [baslik]);
  return <div className="bst-ust"><button className="bst-geri" onClick={geri ?? (() => nav('/'))}><ChevronLeft aria-hidden />Geri</button><h1 ref={h} tabIndex={-1}>{baslik}</h1></div>;
}

export interface Soru { baslik: string; metin?: string; evet: string; hayir?: string; yap: () => void | Promise<void> }
export function BasitSoru({ soru, kapat }: { soru: Soru | null; kapat: () => void }) {
  const d = useRef<HTMLDialogElement>(null);
  const basildi = useRef(false);
  useEffect(() => { basildi.current = false; const k = d.current; if (soru && k && !k.open) k.showModal(); }, [soru]);
  if (!soru) return null;
  return (
    <dialog ref={d} className="bst-soru" aria-labelledby="bst-soru-b" onCancel={kapat} onClose={kapat}>
      <h2 id="bst-soru-b">{soru.baslik}</h2>{soru.metin && <p>{soru.metin}</p>}
      <div><button className="bst-ana" onClick={() => { if (basildi.current) return; basildi.current = true; const y = soru.yap; kapat(); void y(); }}>{soru.evet}</button>
        <button className="bst-iki" onClick={kapat}>{soru.hayir ?? 'Hayır'}</button></div>
    </dialog>
  );
}

export function BasitBitti({ baslik = 'Yazıldı', children, tamam }: { baslik?: string; children?: ReactNode; tamam: () => void }) {
  const h = useRef<HTMLHeadingElement>(null);
  useEffect(() => { window.scrollTo(0, 0); h.current?.focus({ preventScroll: true }); }, []);
  return <><div className="bst-bitti"><span aria-hidden><Check /></span><h1 ref={h} tabIndex={-1}>{baslik}</h1>{children}</div>
    <div className="bst-dip"><button className="bst-ana" onClick={tamam}>Tamam</button></div></>;
}

/** Kayıtlı kişiyi doğrudan arar; kayıtlı değilse kişi listesini açar */
export function AraDugmesi({ kim, ad, ana }: { kim: RegExp; ad: string; ana?: boolean }) {
  const nav = useNavigate();
  const [L] = useYakinlar();
  const k = L.find((x) => kim.test(x.ad.toLocaleLowerCase('tr-TR')));
  const c = ana ? 'bst-ana' : 'bst-iki';
  return k ? <a className={c} href={'tel:' + k.tel}><Phone aria-hidden />{ad}</a> : <button className={c} onClick={() => nav('/yardim')}><Phone aria-hidden />{ad}</button>;
}
