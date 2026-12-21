/**
 * Ayarlar › Telefona bildirim (Sürüm 4.37): her sabah 07:30'da o günün hatırlatmaları telefona gelir.
 * Açma/kapama bu cihaz içindir (her telefon ayrı açılır); deneme bildirimiyle çalıştığı görülür.
 */
import { useState } from 'react';
import { BellRing, CircleAlert, Info, Send } from 'lucide-react';
import { Card, Note } from './ui';
import { Anahtar } from './form';
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import { bildirimAc, bildirimAcikMi, bildirimDestek, bildirimKapat, denemeBildirimi } from '../lib/bildirim';
import { androidUygulamada } from '../lib/dosyaIndir';

export function BildirimKarti() {
  const app = useApp();
  const { veri } = useVeri();
  const [acik, setAcik] = useState(bildirimAcikMi);
  const [k, setK] = useState(false);
  const [hata, setHata] = useState('');
  const destek = bildirimDestek();
  const deneme = veri.kaynak !== 'supabase';
  const degistir = async (v: boolean) => {
    setK(true); setHata('');
    const e = v ? await bildirimAc() : await bildirimKapat();
    setK(false);
    if (e) { setHata(e); if (v) return; }
    setAcik(v && !e);
    app.toast(v ? 'Telefona bildirim açıldı' : 'Bu telefonda bildirim kapatıldı');
  };
  const dene = async () => { setK(true); const e = await denemeBildirimi(); setK(false); if (e) setHata(e); else app.toast('Deneme bildirimi gönderildi'); };
  return (
    <Card title="Telefona bildirim" icon={BellRing}>
      {destek === 'ios-ekle' ? <Note icon={Info}>iPhone'da bildirim için önce uygulamayı ana ekrana ekleyin: Safari'de <b>Paylaş › Ana Ekrana Ekle</b>. Sonra ana ekrandaki Agrovia'yı açıp buradan bildirimi açın.</Note>
        : destek === 'yok' ? <p className="muted" style={{ margin: 0 }}>{androidUygulamada()
          ? 'Deneme Android uygulamasında telefona bildirim henüz yok. Bildirim için Agrovia\'yı Chrome\'da açıp ana ekrana ekleyin.'
          : 'Bu tarayıcı bildirimi desteklemiyor. Telefonda Chrome veya Safari (ana ekrana eklenmiş) kullanın.'}</p>
        : <>
          <Anahtar etiket="Her sabah hatırlatmaları gönder" acik={acik} onChange={(v) => { if (!k) void degistir(v); }}
            alt={acik ? 'Açık: her sabah 07:30\'da yeni veya acil hatırlatma varsa (doğum, aşı, kuruya çıkarma, gebelik kontrolü…) bu telefona bildirim gelir.' : 'Kapalı. Açınca telefon izin ister; izin verince her sabah 07:30\'da o günün hatırlatmaları gelir.'} />
          {acik && <button type="button" className="btn sm" style={{ marginTop: 10 }} disabled={k} onClick={() => void dene()}><Send aria-hidden />Deneme bildirimi gönder</button>}
          {deneme && <small className="muted" style={{ display: 'block', marginTop: 8 }}>Deneme modunda bildirim gönderilmez; gerçek hesapta çalışır.</small>}
        </>}
      {hata && <Note ton="warn" icon={CircleAlert}>{hata}</Note>}
      {destek === 'var' && <small className="muted" style={{ display: 'block', marginTop: 8 }}>Her telefon ayrı açılır. Personel yalnız kendi göreceği hatırlatmaları alır.</small>}
    </Card>
  );
}
