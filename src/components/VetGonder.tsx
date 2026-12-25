/**
 * Veterinere gönder (Sürüm 5.24): kayıtlardan özet hazırlanır, telefonun paylaşma ekranıyla WhatsApp'a verilir.
 * iPhone paylaşmayı yalnız dokunuştan hemen sonra açtığı için PDF pencere açılınca (şikâyet değişince yeniden) önceden hazırlanır.
 */
import { useEffect, useMemo, useState } from 'react';
import { Download, MessageCircle, Share2 } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { hayvanAdi } from '../domain/kupeOku';
import { sutDususleri } from '../domain/sutDusus';
import type { Hayvan } from '../domain/types';
import { vetMetni, vetOzeti } from '../domain/vetOzet';
import { androidUygulamada, dosyaIndir } from '../lib/dosyaIndir';
import { useApp } from '../state/AppContext';
import { BottomSheet } from './BottomSheet';
import { KV } from './ui';

export function VetGonder({ a, kapat }: { a: Hayvan; kapat: () => void }) {
  const { veri } = useVeri();
  const { toast } = useApp();
  const [sikayet, setSikayet] = useState('');
  const [pdf, setPdf] = useState<{ o: unknown; f: File } | null>(null);
  const [hata, setHata] = useState(false);
  const o = useMemo(() => {
    const kilo = veri.tartimlar.filter((t) => t.hayvanId === a.id).sort((x, y) => +y.tarih - +x.tarih)[0];
    return vetOzeti(a, { isletmeAd: veri.isletme.ad, asilar: veri.asilar, inekSut: veri.inekSut, kilo: kilo && { kg: kilo.kg, d: kilo.tarih },
      dusus: sutDususleri(veri.inekSut, veri.hayvanlar, veri.isletme.ayar).inekler.find((x) => x.a.id === a.id) }, sikayet);
  }, [a, veri, sikayet]);
  useEffect(() => {
    let iptal = false;
    const t = setTimeout(() => {
      setHata(false);
      import('../lib/vetPdf').then(({ vetPdf }) => vetPdf(o)).then((b) => { if (!iptal) setPdf({ o, f: new File([b], `hayvan-ozeti-${a.kupe.replace(/[^0-9A-Za-z]+/g, '-')}.pdf`, { type: 'application/pdf' }) }); }, () => { if (!iptal) setHata(true); });
    }, 500);
    return () => { iptal = true; clearTimeout(t); };
  }, [o, a.kupe]);
  const hazir = pdf?.o === o ? pdf.f : null;
  const paylasir = !androidUygulamada() && typeof navigator.canShare === 'function' && !!hazir && navigator.canShare({ files: [hazir] });
  const gonder = async () => {
    if (!hazir) return;
    try { await navigator.share({ files: [hazir] }); kapat(); } catch (e) { if ((e as Error).name !== 'AbortError') { dosyaIndir(hazir.name, hazir); toast('Paylaşma açılamadı, PDF indirildi'); } }
  };
  return (
    <BottomSheet open title={`${hayvanAdi(a)} için veteriner özeti`} onClose={kapat}>
      <div className="form">
        <label className="field"><span className="lbl">Şikâyeti nedir? <small className="muted">Boş kalabilir</small></span>
          <textarea className="inp" rows={2} maxLength={400} value={sikayet} onChange={(e) => setSikayet(e.target.value)} placeholder="Örnek: Dünden beri yem yemiyor" /></label>
        <div className="vg-on"><KV rows={[...o.bilgi, ...o.durum]} /><p className="muted">{o.gecmis.length ? `Son 2 yılın ${o.gecmis.length} aşı, tedavi ve üreme kaydı da özette.` : 'Son 2 yılda yazılmış aşı, tedavi veya üreme kaydı yok.'} Para bilgisi konmaz.</p></div>
        {hata && <p className="err" role="alert">PDF hazırlanamadı. İnternet bağlantısını kontrol edin veya yazı olarak gönderin.</p>}
        {paylasir ? <button className="btn primary block" onClick={() => void gonder()}><Share2 aria-hidden />PDF olarak gönder</button>
          : <button className="btn primary block" disabled={!hazir} onClick={() => hazir && dosyaIndir(hazir.name, hazir)}><Download aria-hidden />{hazir || hata ? 'PDF indir' : 'PDF hazırlanıyor…'}</button>}
        <a className="btn block" href={'https://wa.me/?text=' + encodeURIComponent(vetMetni(o))} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden />WhatsApp'tan yazı olarak gönder</a>
      </div>
    </BottomSheet>
  );
}
