/**
 * "Bana göster" (Sürüm 3.45): basılacak yeri parlayan halka ile işaretler, yanında açıklama balonu gösterir.
 * Kullanıcı işaretli yere basınca sıradaki işarete geçilir. Ekranın geri kalanı karartılır ama tıklanabilir kalır.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Hand, X } from 'lucide-react';
import type { Isaret } from '../lib/yardim';

const gorunur = (e: Element) => {
  if (e.closest('.rh, .rh-hap, .isr-balon')) return false;
  const r = e.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden';
};
const metin = (e: Element) => (e.textContent ?? '').replace(/\s+/g, ' ').trim();

/** "css:…", "dugme:Metin", "etiket:Alan" bulucuları; "||" ile yedekler. Açık form (sheet) varsa önce onun içine bakılır. */
export function isaretBul(s: string): Element | null {
  const kapsam = (): ParentNode[] => { const sh = document.querySelector('.sheet.show'); return sh ? [sh, document] : [document]; };
  for (const alt of s.split('||')) {
    const [tur, ...r] = alt.split(':'); const deger = r.join(':');
    for (const k of kapsam()) {
      let L: Element[] = [];
      if (tur === 'css') L = [...k.querySelectorAll(deger)];
      else if (tur === 'dugme') {
        const B = [...k.querySelectorAll('button, a, [role="button"]')];
        L = [...B.filter((b) => metin(b) === deger || b.getAttribute('aria-label') === deger), ...B.filter((b) => metin(b).startsWith(deger))];
      } else if (tur === 'etiket') {
        L = [...k.querySelectorAll('label, .lbl')].filter((l) => metin(l).startsWith(deger)).map((l) => (l.matches('.toggle') ? l : l.closest('.field') ?? l.parentElement ?? l));
      }
      const e = L.find(gorunur);
      if (e) return e;
    }
  }
  return null;
}

interface Kutu { x: number; y: number; w: number; h: number }

export function Isaretci({ isaretler, baslik, bitti, kapat }: { isaretler: Isaret[]; baslik: string; bitti: () => void; kapat: () => void }) {
  const [i, setI] = useState(0);
  const [kutu, setKutu] = useState<Kutu | null>(null);
  const [yok, setYok] = useState(false);
  const el = useRef<Element | null>(null);
  const nav = useNavigate();
  const loc = useLocation();
  const I = isaretler[i];
  const son = i === isaretler.length - 1;
  const yon = useRef(1);
  const ileri = () => { yon.current = 1; if (son) bitti(); else setI((x) => x + 1); };

  // gerekiyorsa önce ilgili sayfaya git
  useEffect(() => { if (I?.yol && loc.pathname !== I.yol) nav(I.yol); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps

  // hedefi bul, ekrana kaydır, yerini sürekli güncelle (form açılırken, sayfa kayarken)
  useLayoutEffect(() => {
    if (!I) return;
    el.current = null; setKutu(null); setYok(false);
    const bas = Date.now();
    let kaydirildi = false;
    const t = window.setInterval(() => {
      const e = el.current && document.contains(el.current) && gorunur(el.current) ? el.current : isaretBul(I.s);
      if (!e) {
        // yalnız bazı durumlarda çıkan alan (ör. satın alınan hayvanda alış fiyatı): yoksa sessizce atla
        // Bir kez bulunduysa atlanmaz: basılınca kaybolan düğmede sıradakine zaten geçiliyor, iki adım birden atlanırdı (Sürüm 5.26)
        if (I.varsa && !el.current && Date.now() - bas > 700) { window.clearInterval(t); if (yon.current < 0 && i > 0) setI(i - 1); else if (son) bitti(); else setI(i + 1); return; }
        if (Date.now() - bas > 3500) setYok(true); setKutu(null); return;
      }
      if (e !== el.current) { el.current = e; kaydirildi = false; }
      if (!kaydirildi) { kaydirildi = true; const r0 = e.getBoundingClientRect(); if (r0.top < 70 || r0.bottom > innerHeight - 90) e.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      const r = e.getBoundingClientRect();
      setYok(false);
      setKutu((k) => (k && Math.abs(k.x - r.left) < 1 && Math.abs(k.y - r.top) < 1 && Math.abs(k.w - r.width) < 1 && Math.abs(k.h - r.height) < 1 ? k : { x: r.left, y: r.top, w: r.width, h: r.height }));
    }, 120);
    return () => window.clearInterval(t);
  }, [i, I]);

  // işaretli yere basınca sıradakine geç
  useEffect(() => {
    if (!I || I.tikla === false) return;
    const f = (e: Event) => { if (el.current && e.target instanceof Node && el.current.contains(e.target)) window.setTimeout(ileri, 450); };
    document.addEventListener('click', f, true);
    return () => document.removeEventListener('click', f, true);
  }); // her işarette yeniden bağlanır

  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') kapat(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [kapat]);

  if (!I) return null;
  const P = 8;
  const halka = kutu && { left: kutu.x - P, top: kutu.y - P, width: kutu.w + P * 2, height: kutu.h + P * 2 };
  // balon: altta yer varsa altta, yoksa üstte; yatayda ekrana sığdırılır
  const BW = Math.min(340, innerWidth - 24);
  const balon: React.CSSProperties = !halka ? { left: (innerWidth - BW) / 2, top: innerHeight / 2 - 80, width: BW }
    : (() => {
      const alta = halka.top + halka.height + 190 < innerHeight || halka.top < 200;
      const left = Math.max(12, Math.min(innerWidth - BW - 12, halka.left + halka.width / 2 - BW / 2));
      return alta ? { left, top: Math.min(halka.top + halka.height + 12, innerHeight - 190), width: BW } : { left, bottom: innerHeight - halka.top + 12, width: BW };
    })();

  return (
    <>
      {halka ? <div className={'isr-halka' + (I.tikla === false ? '' : ' bas')} style={halka} aria-hidden /> : <div className="isr-perde" aria-hidden />}
      <div className="isr-balon" style={balon} role="dialog" aria-live="polite" aria-label={`${baslik}: işaret ${i + 1} / ${isaretler.length}`}>
        <div className="isr-ust"><span className="muted num">{baslik} • {i + 1}/{isaretler.length}</span><button className="rh-dug" aria-label="Göstermeyi bitir" onClick={kapat}><X aria-hidden /></button></div>
        <p>{I.tikla !== false && halka && <Hand aria-hidden className="isr-el" />}{yok ? <><b>Bu düğme şu an ekranda görünmüyor.</b> {I.m}</> : I.m}</p>
        <div className="isr-alt">
          <button className="btn sm" disabled={i === 0} onClick={() => { yon.current = -1; setI(i - 1); }}><ArrowLeft aria-hidden />Geri</button>
          {I.tikla !== false && !yok ? <span className="muted isr-ipucu">{halka ? 'İşaretli yere basın' : 'Aranıyor…'}</span> : null}
          <button className={'btn sm' + (I.tikla === false || yok ? ' primary' : '')} onClick={ileri}>{son ? 'Bitti' : I.tikla === false || yok ? 'Sonraki' : 'Atla'}<ArrowRight aria-hidden /></button>
        </div>
      </div>
    </>
  );
}
