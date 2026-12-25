/** Sürüm 5.23: e-Devlet'ten aşı getirme. AsiGetirici arka planda çalışır (ekranda görünmez); AsiDurumu ilerlemeyi gösterir. */
import { useEffect, useRef } from 'react';
import { Syringe, X } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { asiAdim, asiSira, asiSiraKapat, asiSiraSimdi, useAsiSira } from '../data/asiSira';
import { baglantiDurumu } from '../lib/baglanti';
import { kupeSorgula } from '../lib/kupeSorgu';
import { kupeKisa } from '../domain/kupeOku';

export function AsiGetirici() {
  const { veri, yaz } = useVeri();
  const guncel = useRef({ veri, yaz });
  guncel.current = { veri, yaz };
  const kim = veri.benId ?? '', farm = veri.isletme.id, acik = veri.kaynak === 'supabase' && veri.asiEki && !!kim;
  useEffect(() => {
    if (!acik) return;
    let durdu = false, calisiyor = false;
    const adim = async () => {
      if (durdu || calisiyor || !asiSira(kim, farm)?.ids.length) return;
      calisiyor = true;
      const is = () => asiAdim(kim, farm, { veri: () => guncel.current.veri, cevrimici: () => !durdu && baglantiDurumu().cevrimici, sorgula: kupeSorgula, asiYaz: (id, L) => guncel.current.yaz.asilariEkle(id, L) });
      // İki sekme aynı hayvanı aynı anda işlemesin
      try { if (navigator.locks) await navigator.locks.request(`agrovia-asi-${kim}`, { ifAvailable: true }, (k) => (k ? is() : undefined)); else await is(); } catch { /* sonraki turda yeniden denenir */ } finally { calisiyor = false; }
    };
    const t = window.setInterval(() => { void adim(); }, 2000);
    return () => { durdu = true; window.clearInterval(t); };
  }, [kim, farm, acik]);
  return null;
}

export function AsiDurumu() {
  const { veri } = useVeri();
  const kim = veri.benId ?? '', farm = veri.isletme.id, s = useAsiSira(kim, farm);
  if (!s || veri.kaynak !== 'supabase') return null;
  const bakilan = s.toplam - s.ids.length;
  if (!s.ids.length) {
    const yok = s.yok.map((id) => veri.hayvanlar.find((a) => a.id === id)).filter((a) => !!a);
    return <div className="asi-durum" role="status"><Syringe aria-hidden />
      <span><b>{s.asi ? `${s.asi} aşı kaydı e-Devlet'ten eklendi` : "e-Devlet'te aşı kaydı bulunamadı"}</b>
        <small>{s.toplam} hayvana bakıldı.{yok.length > 0 && <> e-Devlet'te bulunamayan: {yok.slice(0, 5).map((a) => kupeKisa(a.kupe)).join(', ')}{yok.length > 5 ? ` ve ${yok.length - 5} hayvan daha` : ''}.</>}</small></span>
      <button type="button" className="btn ghost sm" aria-label="Aşı bilgisini kapat" onClick={() => asiSiraKapat(kim, farm)}><X aria-hidden /></button></div>;
  }
  return <div className="asi-durum" role="status"><Syringe aria-hidden />
    <span><b>{s.bekle ? 'Aşılar için bekleniyor' : "Aşılar e-Devlet'ten geliyor"}: <span className="num">{bakilan} / {s.toplam}</span></b>
      <small>{s.bekle ? 'e-Devlet şu an cevap vermedi ya da sorgu sınırı doldu. Kendiliğinden yeniden denenecek.' : 'Beklemeniz gerekmez, uygulama açıkken kendiliğinden sürer.'}</small>
      <progress max={s.toplam} value={bakilan} aria-label="Aşı sorgusu ilerlemesi" /></span>
    {s.bekle && <button type="button" className="btn sm" onClick={() => asiSiraSimdi(kim, farm)}>Şimdi dene</button>}</div>;
}
