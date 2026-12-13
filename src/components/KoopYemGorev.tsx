/**
 * Sürüm 4.00: çalışanın "Götürülecek yem" listesi (Özet kartı) ve "Teslim ettim" onayı.
 * Çalışan yalnız kendisine atanan teslimleri görür: üye, köy, yem ve miktar (fiyat ve tutar görünmez).
 * Süt alımı satırındaki "N torba yem" rozeti de aynı onayı açar.
 */
import { useState } from 'react';
import { PackageCheck, Truck } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { addDays, fmtD, isoD, nf, today } from '../lib/format';
import type { YemGorev } from '../domain/koopPara';
import { yemTeslimEt } from '../data/koopYemTeslim';
import { useBenimGorevlerim } from './koopYemGorevKanca';
import { BottomSheet } from './BottomSheet';
import { Card } from './ui';
import { useKoop } from '../pages/koopBaglam';

const mk = (n: number, b: string) => nf(n, Number.isInteger(n) ? 0 : 2) + ' ' + b;
/** "5 torba Süt yemi (50 kg)" */
const gorevMetni = (g: Pick<YemGorev, 'miktar' | 'birim' | 'yemAd' | 'torbaKg'>) => `${mk(g.miktar, g.birim)} ${g.yemAd}${g.birim === 'torba' && g.torbaKg ? ` (${nf(g.torbaKg)} kg)` : ''}`;
function gunYazi(t: string) {
  const T = isoD(today());
  if (t === T) return 'Bugün';
  if (t === isoD(addDays(today(), 1))) return 'Yarın';
  return t < T ? `${fmtD(new Date(t + 'T00:00:00'))} (gecikti)` : fmtD(new Date(t + 'T00:00:00'));
}

/** "Teslim ettiniz mi?" onayı */
export function TeslimOnay({ g, kapat }: { g: YemGorev | null; kapat: () => void }) {
  const { demo } = useKoop();
  const { calisanId } = useBenimGorevlerim();
  const { toast } = useApp();
  const [bekle, setBekle] = useState(false);
  const onayla = async () => {
    if (!g) return;
    setBekle(true);
    const h = await yemTeslimEt(g.id, demo, calisanId);
    setBekle(false);
    if (h) return toast(h);
    toast(`${g.uyeAd}: ${mk(g.miktar, g.birim)} ${g.yemAd} teslim edildi`);
    kapat();
  };
  return (
    <BottomSheet open={!!g} title="Teslim ettiniz mi?" onClose={kapat}>
      {g && <div className="form">
        <div className="teslim-onay"><Truck aria-hidden /><div><b>{g.uyeAd}</b>{g.koy && <span className="muted"> • {g.koy}</span>}<br /><span className="num">{gorevMetni(g)}</span>
          {g.aciklama && <><br /><small className="muted">Not: {g.aciklama}</small></>}</div></div>
        <button className="btn primary block" disabled={bekle} onClick={() => void onayla()}><PackageCheck aria-hidden />{bekle ? 'Kaydediliyor…' : 'Evet, teslim ettim'}</button>
        <small className="muted">Teslim kaydı yöneticiye ve üyenin uygulamasına düşer; geri almak için yöneticinize haber verin.</small>
      </div>}
    </BottomSheet>
  );
}

/** Özet: "Götürülecek yem" kartı (bekleyen yoksa ve bugün teslim yoksa görünmez) */
export function YemGorevKarti() {
  const { liste } = useBenimGorevlerim();
  const [sec, setSec] = useState<YemGorev | null>(null);
  if (!liste) return null;
  const T = isoD(today());
  const B = liste.filter((g) => g.durum === 'bekliyor');
  const bugun = liste.filter((g) => g.durum === 'teslim' && g.tarih === T);
  if (!B.length && !bugun.length) return null;
  return (
    <Card title="Götürülecek yem" icon={Truck} className="yem-gorev">
      {B.length ? <ul className="yem-gorev-liste">{B.map((g) => (
        <li key={g.id}>
          <span className="ad"><b>{g.uyeAd}</b><small className="muted">{gunYazi(g.tarih)}{g.koy ? ` • ${g.koy}` : ''}</small>
            <span className="num">{gorevMetni(g)}</span>{g.aciklama && <small className="muted">Not: {g.aciklama}</small>}</span>
          <button className="btn sm primary" onClick={() => setSec(g)}><PackageCheck aria-hidden />Teslim ettim</button>
        </li>))}</ul>
        : <p className="muted" style={{ margin: 0 }}>Bekleyen teslim yok.</p>}
      {bugun.length > 0 && <small className="muted">Bugün teslim ettiğiniz: {bugun.map((g) => `${g.uyeAd} (${mk(g.miktar, g.birim)})`).join(', ')}</small>}
      <TeslimOnay g={sec} kapat={() => setSec(null)} />
    </Card>
  );
}
