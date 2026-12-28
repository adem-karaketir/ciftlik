/** Agrovia Yönetim ana sayfası: üstte üç sayı, altında altı kutu. Kutunun durumu domain/yonetimDurum.ts'te hesaplanır. */
import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, Brain, Building2, ChevronRight, CircleAlert, CircleCheck, CircleHelp, Code2, CreditCard, Database, Headphones, RefreshCw, Smartphone, UserPlus, type LucideIcon } from 'lucide-react';
import { Badge, Card, KV, Note } from '../components/ui';
import { merkezGetir } from '../data/yonetim';
import { merkezKutulari, type KutuAdi, type KutuDurum, type MerkezVeri } from '../domain/yonetimDurum';
import { nf } from '../lib/format';

const SIMGE: Record<KutuAdi, LucideIcon> = { yazilim: Code2, veritabani: Database, yapayzeka: Brain, mobil: Smartphone, abonelik: CreditCard, destek: Headphones };
const DURUM: Record<KutuDurum, [string, 'ok' | 'warn' | 'neutral', LucideIcon]> = { iyi: ['İyi', 'ok', CircleCheck], dikkat: ['Dikkat', 'warn', CircleAlert], bilinmiyor: ['Bilinmiyor', 'neutral', CircleHelp] };

export function Merkez() {
  const [v, setV] = useState<MerkezVeri | null>(null);
  const yukle = useCallback(async () => { setV(null); setV(await merkezGetir()); }, []);
  useEffect(() => { void yukle(); }, [yukle]);
  const o = v?.ozet;
  const sayi = (n?: number) => (n === undefined ? '–' : nf(n));
  return (
    <>
      <section className="ym-kapak">
        <div className="ym-kapak-ust"><div><h1>Agrovia</h1><p>Merkezi yönetim</p></div>
          <button className="icon-btn" aria-label="Yenile" disabled={!v} onClick={() => void yukle()}><RefreshCw aria-hidden /></button></div>
        <dl aria-busy={!v}>
          <div><dt>İşletme</dt><dd>{sayi(o?.isletme)}</dd></div>
          <div><dt>Kullanıcı</dt><dd>{sayi(o?.kullanici)}</dd></div>
          <div><dt>Bu hafta giren</dt><dd>{sayi(o?.aktif_7)}</dd></div>
        </dl>
        <Link to="/sayilar">Ayrıntılı sayılar<ChevronRight aria-hidden /></Link>
      </section>
      {!!v?.koopOnay && <Link to="/hesaplar/kooperatifler" className="abone-serit warn ym-onay"><Building2 aria-hidden /><div style={{ flex: 1, minWidth: 0 }}><b>{nf(v.koopOnay)} kooperatif onayınızı bekliyor</b><span>Vergi numarasını kontrol edip onaylayın.</span></div><ChevronRight aria-hidden /></Link>}
      {!!v?.koopIstek && <Link to="/hesaplar/kooperatifler" className="abone-serit info ym-onay"><CreditCard aria-hidden /><div style={{ flex: 1, minWidth: 0 }}><b>{nf(v.koopIstek)} kooperatif abone olmak istiyor</b><span>Arayıp ödeme bilgisini verin.</span></div><ChevronRight aria-hidden /></Link>}
      {!v ? <p className="muted" role="status">Yükleniyor…</p> : (
        <div className="ym-kutular">{merkezKutulari(v).map((k) => {
          const I = SIMGE[k.id], [yazi, ton, D] = DURUM[k.durum];
          return (
            <Link key={k.id} to={k.hedef} className={`ym-kutu ${k.durum}`}>
              <span className="ym-kutu-ust"><I aria-hidden /><Badge ton={ton} icon={D}>{yazi}</Badge></span>
              <b>{k.ad}</b><span>{k.deger}</span><small>{k.alt}</small>
            </Link>);
        })}</div>)}
      <Link to="/hesap-ac" className="btn primary block ym-hesap-ac"><UserPlus aria-hidden />Hesap aç</Link>
      <p className="muted">İşletmelerin süt, para ve hayvan kayıtları bu sitede görünmez.</p>
    </>
  );
}

/** Henüz ölçülemeyen iki kutunun açıklaması: neyin eksik olduğunu açıkça yazar */
export function DurumAyrinti() {
  const { ad } = useParams();
  if (ad !== 'veritabani' && ad !== 'mobil') return <Navigate to="/" replace />;
  const vt = ad === 'veritabani';
  return (
    <>
      <Link to="/" className="linkbtn ym-geri"><ArrowLeft aria-hidden />Ana sayfa</Link>
      <div className="page-title"><h1>{vt ? 'Veritabanı' : 'Mobil'}</h1></div>
      {vt ? <Note ton="warn" icon={CircleAlert}><b>Otomatik yedek kurulmadı.</b> Veritabanı bozulursa kayıtlar geri getirilemez. Yedek kurulunca son yedeğin tarihi burada görünecek.</Note>
        : <Note icon={CircleHelp}>Telefon bilgileri henüz bu siteye bağlanmadı.</Note>}
      <Card title="Burada neler olacak?" icon={vt ? Database : Smartphone}>
        <KV rows={vt ? [['Son yedek', 'Henüz yok'], ['Doluluk', 'Sonra eklenecek']] : [['Bildirimi açık telefon', 'Sonra eklenecek'], ['Ulaşmayan bildirim', 'Sonra eklenecek']]} />
      </Card>
    </>
  );
}
