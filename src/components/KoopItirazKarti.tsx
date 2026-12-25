/** Kooperatif: üyelerin açık itirazları ve cevabı (Sürüm 3.79; Sürüm 5.28'de KoopOzet.tsx'ten ayrıldı) */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, MessageSquareWarning, Pencil } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { fmtD, nf } from '../lib/format';
import { ITIRAZ_SEBEP, type KoopItiraz } from '../domain/kooperatif';
import { useKoop } from '../pages/koopBaglam';
import { BottomSheet } from './BottomSheet';
import { MetinAlani } from './form';
import { Card } from './ui';

/** Özet sayfasında açık itirazlar: "Kayıt doğru" veya "Kaydı düzelt" (Süt alımı'nda o gün ve üye açılır) */
export function ItirazKarti() {
  const { uyeler, sut, itirazlar, itirazCevapla, yonetici } = useKoop();
  const { toast } = useApp();
  const nav = useNavigate();
  const [cevapla, setCevapla] = useState<KoopItiraz | null>(null);
  const [not, setNot] = useState('');
  const [bekle, setBekle] = useState(false);
  const acik = (itirazlar ?? []).filter((i) => i.durum === 'acik');
  if (!acik.length) return null;
  const kg = (i: KoopItiraz) => sut.find((s) => s.uyeId === i.uyeId && s.tarih === i.tarih)?.kg;
  return (
    <Card title={`Açık itirazlar (${acik.length})`} icon={MessageSquareWarning} className="koop-itiraz-kart">
      <ul className="koop-itirazlar">{acik.map((i) => { const u = uyeler.find((x) => x.id === i.uyeId); const k = kg(i); return (
        <li key={i.id}>
          <div><b>{u?.ad ?? 'Üye'}</b> <span className="muted">• {fmtD(new Date(i.tarih + 'T00:00:00'))} • {k == null ? 'kayıt silinmiş' : nf(k, 1) + ' L'}</span>
            <div className="koop-itiraz-sebep">{ITIRAZ_SEBEP[i.sebep]}{i.aciklama ? ': ' + i.aciklama : ''}</div></div>
          {yonetici && <div className="koop-itiraz-dugmeler">
            <button className="btn sm" onClick={() => { setNot(''); setCevapla(i); }}><Check aria-hidden />Kayıt doğru</button>
            <button className="btn sm primary" onClick={() => nav(`/kooperatif/sut?tarih=${i.tarih}&uye=${i.uyeId}${/^akşam sütü/i.test(i.aciklama ?? '') ? '&vardiya=aksam' : /^sabah sütü/i.test(i.aciklama ?? '') ? '&vardiya=sabah' : ''}`)}><Pencil aria-hidden />Kaydı düzelt</button>
          </div>}
        </li>); })}</ul>
      <p className="muted koop-ipucu" style={{ margin: 0 }}>{yonetici ? `"Kaydı düzelt" Süt alımı'nda o günü açar; düzeltip kaydedince itiraz kendiliğinden kapanır ve üyeye görünür.` : 'İtirazları kooperatif yöneticisi cevaplar; kayıt düzeltilirse itiraz kendiliğinden kapanır.'}</p>
      <BottomSheet open={!!cevapla} title="Kayıt doğru" onClose={() => setCevapla(null)}>
        {cevapla && <div className="form">
          <p style={{ margin: 0 }}><b>{uyeler.find((x) => x.id === cevapla.uyeId)?.ad}</b> – {fmtD(new Date(cevapla.tarih + 'T00:00:00'))}. Kaydı değiştirmeden itirazı kapatıyorsunuz; cevabınız üyenin uygulamasında görünür.</p>
          <MetinAlani etiket="Üyeye not (isteğe bağlı)" deger={not} onChange={setNot} yerTutucu="ör. Tartı fişi kontrol edildi, kayıt doğru." />
          <button className="btn block primary" disabled={bekle} onClick={async () => {
            setBekle(true); const h = await itirazCevapla(cevapla.id, not.trim()); setBekle(false);
            if (h) return toast(h); setCevapla(null); toast('İtiraz cevaplandı: kayıt doğru');
          }}><Check aria-hidden />{bekle ? 'Gönderiliyor…' : 'Cevabı gönder'}</button>
        </div>}
      </BottomSheet>
    </Card>
  );
}
