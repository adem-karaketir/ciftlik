/**
 * Sürüm 4.00: çalışanın "Götürülecek yem" listesi (Özet kartı) ve "Teslim ettim" onayı.
 * Çalışan yalnız kendisine atanan teslimleri görür: üye, köy, yem ve miktar (fiyat ve tutar görünmez).
 * Süt alımı satırındaki "N torba yem" rozeti de aynı onayı açar.
 * Sürüm 4.01: çiftçi teslimi onaylamaz; çalışan yemi bıraktığı yerin fotoğrafını çeker (zorunlu). Fotoğraf yöneticide ve çiftçide görünür.
 */
import { useEffect, useState } from 'react';
import { PackageCheck, Truck } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { addDays, fmtD, isoD, nf, today } from '../lib/format';
import type { YemGorev } from '../domain/koopPara';
import { teslimFotoAdres, teslimFotoHazirla, yemTeslimEt } from '../data/koopYemTeslim';
import { FotoDugmesi } from '../pages/HayvanFormlar';
import { BuyutulebilirFoto } from './TamEkranFoto';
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

/** Seçilen fotoğrafın önizlemesi */
function Onizleme({ dosya }: { dosya: File }) {
  const [url, setUrl] = useState('');
  useEffect(() => { const u = URL.createObjectURL(dosya); setUrl(u); return () => URL.revokeObjectURL(u); }, [dosya]);
  return url ? <img className="teslim-foto" src={url} alt="Teslim yerinin fotoğrafı" /> : null;
}

/** Teslim yerinin fotoğrafı: çek / önizle / yeniden çek. zorunlu: çalışan için */
export function TeslimFotoSec({ foto, sec, zorunlu }: { foto: File | null; sec: (f: File | null) => void; zorunlu?: boolean }) {
  if (!foto) return (
    <div className="teslim-foto-sec">
      <FotoDugmesi kamera sinif={zorunlu ? 'btn primary block' : 'btn block'} etiket={zorunlu ? 'Bıraktığınız yerin fotoğrafını çekin' : 'Fotoğraf ekle (isteğe bağlı)'} sec={sec} />
      {zorunlu && <small className="muted">Yem torbaları ve bırakıldığı yer görünsün (ör. ahır kapısı). Fotoğraf yöneticiye ve üyeye gider.</small>}
    </div>
  );
  return (
    <div className="teslim-foto-sec">
      <Onizleme dosya={foto} />
      <FotoDugmesi sinif="btn sm" etiket="Yeniden çek" kamera sec={sec} />
    </div>
  );
}

/** Kayıtlı teslim fotoğrafı (dokununca büyür); demo: deneme modu (kooperatif panelinde ve çiftçinin Yem sayfasında kullanılır) */
export function TeslimFotosu({ yol, alt, demo }: { yol: string; alt: string; demo: boolean }) {
  const [url, setUrl] = useState<string | null | undefined>(undefined);
  useEffect(() => { let iptal = false; setUrl(undefined); void teslimFotoAdres(yol, demo).then((u) => { if (!iptal) setUrl(u); }); return () => { iptal = true; }; }, [yol, demo]);
  if (url === undefined) return <p className="muted" aria-busy="true" style={{ margin: 0 }}>Fotoğraf yükleniyor…</p>;
  if (!url) return <p className="muted" style={{ margin: 0 }}>Fotoğraf açılamadı.</p>;
  return <BuyutulebilirFoto className="teslim-foto-buyut" imgClass="teslim-foto" src={url} alt={alt} />;
}

/** "Teslim ettiniz mi?" onayı: bırakılan yerin fotoğrafı zorunlu */
export function TeslimOnay({ g, kapat }: { g: YemGorev | null; kapat: () => void }) {
  const { demo, koop } = useKoop();
  const { calisanId } = useBenimGorevlerim();
  const { toast } = useApp();
  const [bekle, setBekle] = useState(false);
  const [foto, setFoto] = useState<File | null>(null);
  useEffect(() => { setFoto(null); }, [g?.id]);
  const onayla = async () => {
    if (!g || !foto) return;
    setBekle(true);
    const kucuk = await teslimFotoHazirla(foto);
    const h = typeof kucuk === 'string' ? kucuk : await yemTeslimEt(g.id, demo, calisanId, koop.id, kucuk);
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
        <TeslimFotoSec foto={foto} sec={setFoto} zorunlu />
        {foto && <button className="btn primary block" disabled={bekle} onClick={() => void onayla()}><PackageCheck aria-hidden />{bekle ? 'Kaydediliyor…' : 'Evet, teslim ettim'}</button>}
        <small className="muted">Teslim kaydı fotoğrafla birlikte yöneticiye ve üyenin uygulamasına düşer; geri almak için yöneticinize haber verin.</small>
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
