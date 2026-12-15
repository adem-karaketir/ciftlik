/**
 * Sağım sırası (Bölüm 25.2, Sürüm 3.26): hayvan bazlı süt girişinde inekler sağımhanedeki sırayla gelsin.
 * ▲ ▼ ile taşınır ya da sıra numarası yazılır. Yalnız sahip/yönetici kaydeder.
 */
import { useMemo, useState } from 'react';
import { ArrowDownToLine, ArrowUpToLine, Check, ChevronDown, ChevronUp, CircleAlert, RotateCcw } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import { sagmallar } from '../domain/inekSut';
import { today } from '../lib/format';
import { BottomSheet } from './BottomSheet';
import { Note } from './ui';
import { kupeKisa } from '../domain/kupeOku';

export function SagimSirasiFormu({ kapat }: { kapat: () => void }) {
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const ilk = useMemo(() => sagmallar(veri.hayvanlar, today(), veri.isletme.ayar.sagimSirasi), [veri.hayvanlar, veri.isletme.ayar.sagimSirasi]);
  const [L, setL] = useState(ilk);
  const [hata, setHata] = useState('');
  const [k, setK] = useState(false);
  const tasi = (i: number, j: number) => setL((x) => { if (j < 0 || j >= x.length || i === j) return x; const n = [...x]; const [a] = n.splice(i, 1); n.splice(j, 0, a); return n; });
  const kaydet = async () => {
    setK(true);
    // Sırada olup şu an sağılmayan (kuru) inekler de korunur; geri sağmala dönünce yerine gelir
    const ids = L.map((a) => a.id), digerleri = veri.isletme.ayar.sagimSirasi.filter((id) => !ids.includes(id));
    const e = await y.sagimSirasiKaydet([...ids, ...digerleri]);
    setK(false);
    if (e) { setHata(e); return; }
    toast('Sağım sırası kaydedildi');
    kapat();
  };
  return (
    <BottomSheet open title="Sağım sırası" onClose={kapat}>
      <div className="form">
        <p className="muted" style={{ margin: 0 }}>Süt girişinde inekler bu sırayla gelir. Sağımhanedeki sıraya göre dizin; yeni sağmala giren inek sona eklenir.</p>
        <ol className="ssira">
          {L.map((a, i) => (
            <li key={a.id}>
              <input className="inp num ssira-no" inputMode="numeric" aria-label={`${a.kupe} sıra numarası`} value={i + 1}
                onChange={(e) => { const n = parseInt(e.target.value, 10); if (n >= 1 && n <= L.length) tasi(i, n - 1); }} onFocus={(e) => e.target.select()} />
              <img src={a.foto} alt="" />
              <span className="ssira-ad"><b className="num">{kupeKisa(a.kupe)}</b><small>{a.isim || '—'}</small></span>
              <span className="ssira-dug">
                <button type="button" aria-label={`${a.kupe}: en üste`} disabled={i === 0} onClick={() => tasi(i, 0)}><ArrowUpToLine aria-hidden /></button>
                <button type="button" aria-label={`${a.kupe}: yukarı`} disabled={i === 0} onClick={() => tasi(i, i - 1)}><ChevronUp aria-hidden /></button>
                <button type="button" aria-label={`${a.kupe}: aşağı`} disabled={i === L.length - 1} onClick={() => tasi(i, i + 1)}><ChevronDown aria-hidden /></button>
                <button type="button" aria-label={`${a.kupe}: en alta`} disabled={i === L.length - 1} onClick={() => tasi(i, L.length - 1)}><ArrowDownToLine aria-hidden /></button>
              </span>
            </li>
          ))}
        </ol>
        <button type="button" className="btn" onClick={() => setL([...L].sort((a, b) => a.kupe.localeCompare(b.kupe, 'tr', { numeric: true })))}><RotateCcw aria-hidden />Küpe sırasına diz</button>
        {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
        <button className="btn primary block" onClick={kaydet} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : 'Sırayı kaydet'}</button>
      </div>
    </BottomSheet>
  );
}
