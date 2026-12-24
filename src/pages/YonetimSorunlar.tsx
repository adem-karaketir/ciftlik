/** Yönetim paneli > Sorunlar (Sürüm 5.7): kullanıcı bildirimleri, cevap yazma ve son 14 günün yazılım hataları. İşletme kaydı görünmez. */
import { useCallback, useEffect, useState } from 'react';
import { Bug, Check, ChevronRight, MessageSquareWarning, RefreshCw, ShieldAlert } from 'lucide-react';
import { BottomSheet } from '../components/BottomSheet';
import { MetinAlani } from '../components/form';
import { SORUN_TON } from '../components/SorunBildir';
import { Badge, Card, EmptyState, KV, Note, Segmented } from '../components/ui';
import { bildirimGuncelle, gelenler } from '../data/sorun';
import { hataMesaji } from '../data/yaz';
import { SORUN_DURUM_AD, type GelenBildirim, type HataSatiri, type SorunDurum } from '../domain/sorun';
import { fmtD, nf } from '../lib/format';
import { useApp } from '../state/AppContext';

const mesaj = (e: unknown) => ((e as { code?: string })?.code === 'PGRST202' ? 'Bu bölüm henüz kurulmadı: 20270223000001_sorun_bildir.sql (86. dosya) çalıştırılmalı.' : hataMesaji(e as Error));
const kapali = (d: SorunDurum) => d === 'cozuldu' || d === 'kapandi';
const DURUM_AD: Record<SorunDurum, string> = { ...SORUN_DURUM_AD, yeni: 'Yeni' };

export function YonetimSorunlar() {
  const app = useApp();
  const [v, setV] = useState<{ bildirim: GelenBildirim[]; hata: HataSatiri[] } | null>(null);
  const [hata, setHata] = useState('');
  const [s, setS] = useState<'acik' | 'kapali'>('acik');
  const [sec, setSec] = useState<GelenBildirim | null>(null);
  const yukle = useCallback(async () => { setHata(''); try { setV(await gelenler()); } catch (e) { setHata(mesaj(e)); } }, []);
  useEffect(() => { void yukle(); }, [yukle]);
  const B = v?.bildirim ?? [], G = B.filter((x) => kapali(x.durum) === (s === 'kapali')), say = (k: boolean) => B.find((x) => kapali(x.durum) === k)?.toplam ?? 0;
  return (
    <>
      <div className="page-title"><h1 style={{ flex: 1 }}>Sorunlar</h1>
        <button className="icon-btn" aria-label="Yenile" onClick={() => { setV(null); void yukle(); }}><RefreshCw aria-hidden /></button></div>
      {hata ? <Note ton="warn" icon={ShieldAlert}>{hata}</Note> : !v ? <p className="muted">Yükleniyor…</p> : <>
        <Segmented label="Bildirim süzgeci" value={s} onChange={setS} options={[{ v: 'acik', l: `Açık (${say(false)})` }, { v: 'kapali', l: `Biten (${say(true)})` }]} />
        {!G.length ? <EmptyState icon={MessageSquareWarning} title={s === 'acik' ? 'Açık bildirim yok' : 'Biten bildirim yok'} text="Kullanıcılar Yardım penceresindeki Sorun bildir düğmesinden yazar." /> : (
          <div className="card platform-liste" style={{ marginTop: 10 }}>{G.map((x) => (
            <button key={x.id} className="platform-satir" onClick={() => setSec(x)}>
              <div style={{ minWidth: 0, flex: 1 }}><b>{x.metin.length > 90 ? x.metin.slice(0, 90) + '…' : x.metin}</b>
                <div className="muted">{x.tur === 'oneri' ? 'Öneri • ' : ''}{x.isletme ?? 'İşletmesi yok'}{x.kisi ? ` • ${x.kisi}` : ''} • {fmtD(x.olusturma)}</div></div>
              <Badge ton={SORUN_TON[x.durum]}>{DURUM_AD[x.durum]}</Badge><ChevronRight aria-hidden />
            </button>))}</div>)}
        {G.length > 0 && G[0].toplam > G.length && <p className="muted">En yeni {G.length} bildirim gösteriliyor; toplam {nf(G[0].toplam)}.</p>}
        <Card title="Kendiliğinden kaydedilen hatalar" icon={Bug}>
          <p className="muted" style={{ marginTop: 0 }}>Son 14 gün. Kimin yaşadığı ve kayıt içeriği tutulmaz.</p>
          {!v.hata.length ? <p style={{ marginBottom: 0 }}>Kayıtlı hata yok.</p> : <ul className="sorun-liste">{v.hata.map((h) => (
            <li key={[h.ad, h.mesaj, h.yer, h.sayfa, h.surum].join('|')}><div><Badge ton="warn">{nf(h.adet)} kez</Badge><b>{h.sayfa || 'Sayfa bilinmiyor'}</b></div>
              <p style={{ overflowWrap: 'anywhere' }}>{h.ad}{h.mesaj && `: ${h.mesaj}`}</p><small className="muted">{[h.yer, h.surum && `sürüm ${h.surum}`, h.cihazlar, `son ${fmtD(h.son)}`].filter(Boolean).join(' • ')}</small></li>))}</ul>}
        </Card>
      </>}
      <BottomSheet open={!!sec} title={sec?.tur === 'oneri' ? 'Öneri' : 'Sorun'} onClose={() => setSec(null)}>
        {sec && <Cevap x={sec} kapat={() => { setSec(null); app.toast('Kaydedildi'); void yukle(); }} />}
      </BottomSheet>
    </>
  );
}

function Cevap({ x, kapat }: { x: GelenBildirim; kapat: () => void }) {
  const [durum, setDurum] = useState<SorunDurum>(x.durum === 'yeni' ? 'bakiliyor' : x.durum);
  const [cevap, setCevap] = useState(x.cevap ?? '');
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const kaydet = async () => {
    if (cevap.trim().length > 1000) return setHata('Cevap en çok 1000 karakter olabilir.');
    setBekle(true);
    try { await bildirimGuncelle(x.id, durum, cevap); kapat(); } catch (e) { setBekle(false); setHata(mesaj(e)); }
  };
  return (
    <div className="form">
      <p style={{ margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{x.metin}</p>
      <KV rows={[['İşletme', x.isletme ?? '—'], ['Kişi', x.kisi ?? '—'], ['Tarih', fmtD(x.olusturma)], ['Sayfa', x.sayfa || '—'], ['Cihaz', x.cihaz || '—'], ['Sürüm', x.surum || '—']]} />
      <Segmented label="Durum" value={durum} onChange={setDurum} options={(['bakiliyor', 'cozuldu', 'kapandi'] as const).map((d) => ({ v: d, l: DURUM_AD[d] }))} />
      <MetinAlani etiket="Cevabınız (isteğe bağlı)" deger={cevap} onChange={(v) => { setCevap(v); setHata(''); }} hata={hata} cokSatir ipucu="Kişi bunu Yardım penceresindeki Bildirdiklerim bölümünde görür." />
      <button className="btn primary block" disabled={bekle} onClick={() => void kaydet()}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : 'Kaydet'}</button>
    </div>
  );
}
