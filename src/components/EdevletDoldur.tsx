/**
 * Hayvan ekle formunda "e-Devlet'ten doldur" (Sürüm 3.54; Bölüm 7.2).
 * Agrovia e-Devlet'e kendisi bağlanmaz ve şifre istemez: kullanıcı sorguyu kendi telefonunda yapar,
 * sonucu kopyalayıp buraya yapıştırır; küpe, doğum tarihi, ırk, cinsiyet ve aşılar forma yazılır.
 */
import { useState } from 'react';
import { CircleAlert, ClipboardPaste, ExternalLink, Landmark, X } from 'lucide-react';
import { EDEVLET_SORGU_URL, edevletOku, type EdevletHayvan } from '../domain/edevlet';
import { Note } from './ui';

export function EdevletDoldur({ kupe, uygula, kapat }: { kupe: string; uygula: (r: EdevletHayvan) => void; kapat: () => void }) {
  const [metin, setMetin] = useState('');
  const [hata, setHata] = useState('');
  const [kopyalandi, setKopyalandi] = useState(false);

  const ac = async () => {
    const k = kupe.trim();
    if (k) {
      try { await navigator.clipboard.writeText(k); setKopyalandi(true); } catch { /* pano izni yoksa elle yazılır */ }
    }
    window.open(EDEVLET_SORGU_URL, '_blank', 'noopener');
  };

  const oku = (s: string) => {
    setMetin(s);
    if (!s.trim()) { setHata(''); return; }
    const r = edevletOku(s);
    if (!r) { setHata('Bu yazıda küpe numarası veya doğum tarihi bulunamadı. e-Devlet sonuç sayfasında "Tümünü seç" ve "Kopyala" yapıp yeniden yapıştırın.'); return; }
    setHata('');
    uygula(r);
  };

  const yapistir = async () => {
    try { oku(await navigator.clipboard.readText()); }
    catch { setHata('Pano okunamadı. Aşağıdaki kutuya parmağınızı basılı tutup "Yapıştır" deyin.'); }
  };

  return (
    <div className="edevlet-kutu" role="group" aria-label="e-Devlet'ten doldur">
      <div className="edevlet-bas"><Landmark aria-hidden /><b>e-Devlet'ten doldur</b>
        <button type="button" className="btn ghost sm" aria-label="e-Devlet bölümünü kapat" onClick={kapat}><X aria-hidden /></button></div>
      <ol className="edevlet-adim">
        <li>{kupe.trim() ? <>Küpe numarası (<b>{kupe.trim()}</b>) kopyalanır, e-Devlet'te sorgu sayfası açılır.</> : 'e-Devlet\'te küpe sorgu sayfası açılır. Küpe numarasını orada yazın.'}</li>
        <li>e-Devlet'te sorgulayın. Sonuç sayfasında parmağınızı basılı tutup <b>Tümünü seç</b>, sonra <b>Kopyala</b> deyin.</li>
        <li>Buraya dönüp <b>Yapıştır</b>'a basın. Bilgiler forma yazılır, siz kontrol edip kaydedersiniz.</li>
      </ol>
      <button type="button" className="btn block" onClick={ac}><ExternalLink aria-hidden />e-Devlet sorgu sayfasını aç</button>
      {kopyalandi && <p className="muted" style={{ margin: 0 }}>Küpe numarası kopyalandı; e-Devlet'te kutuya yapıştırabilirsiniz.</p>}
      <button type="button" className="btn block primary" onClick={yapistir}><ClipboardPaste aria-hidden />Yapıştır</button>
      <textarea className="inp" rows={3} aria-label="e-Devlet sonucu" placeholder="Ya da kopyaladığınız sonucu bu kutuya yapıştırın" value={metin} onChange={(e) => oku(e.target.value)} />
      {hata && <Note ton="warn" icon={CircleAlert}>{hata}</Note>}
      <p className="muted" style={{ margin: 0, fontSize: '.85em' }}>Agrovia e-Devlet'e kendisi bağlanmaz ve e-Devlet şifrenizi istemez; sorgu sizin telefonunuzda yapılır.</p>
    </div>
  );
}
