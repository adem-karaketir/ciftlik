/**
 * Sürüm 4.02: süt toplama düzeni – günde bir kez / sabah ve akşam / iki günde bir.
 * Yönetici kurulumda (mesai saatlerinden sonra) seçer; sonra Süt alımı sayfasındaki "Değiştir"den değiştirir.
 */
import { useEffect, useState } from 'react';
import { Check, Milk } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { TOPLAMA_ACIKLAMA, TOPLAMA_AD, type SutToplama } from '../data/koopSagim';
import { BottomSheet } from './BottomSheet';

const SIRA: SutToplama[] = ['gunluk', 'sabah_aksam', 'iki_gunde'];

export function ToplamaFormu({ ilk, deger, kaydet, kapat }: { ilk?: boolean; deger: SutToplama; kaydet: (t: SutToplama) => Promise<string | null>; kapat: () => void }) {
  const { toast } = useApp();
  const [sec, setSec] = useState<SutToplama>(deger);
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const tamam = async () => {
    setBekle(true); setHata('');
    const h = await kaydet(sec);
    setBekle(false);
    if (h) return setHata(h);
    toast(`Süt toplama: ${TOPLAMA_AD[sec].toLocaleLowerCase('tr-TR')}`);
    kapat();
  };
  return (
    <BottomSheet open title={ilk ? 'Kooperatif kurulumu: süt toplama' : 'Süt nasıl toplanıyor?'} onClose={kapat}>
      <div className="form">
        <p className="muted" style={{ margin: 0 }}>{ilk && <b>Üyelerinizin sütünü nasıl topluyorsunuz? </b>}Süt alımı ekranı buna göre açılır. Sonra değiştirebilirsiniz.</p>
        <div className="toplama-secim" role="radiogroup" aria-label="Süt toplama düzeni">
          {SIRA.map((t) => (
            <button key={t} type="button" role="radio" aria-checked={sec === t} className={'toplama-secenek' + (sec === t ? ' secili' : '')} onClick={() => setSec(t)}>
              <span className="isaret" aria-hidden>{sec === t && <Check />}</span>
              <span><b>{TOPLAMA_AD[t]}</b><small className="muted">{TOPLAMA_ACIKLAMA[t]}</small></span>
            </button>))}
        </div>
        {/* Sürüm 4.02 (simülasyon): akşam toplaması mesai bitişinden sonra sürerse konum görünmez */}
        {sec === 'sabah_aksam' && <small className="muted">Akşam toplaması geç bitiyorsa mesai bitiş saatini ona göre ayarlayın; toplayıcının konumu yalnız mesai saatlerinde görünür.</small>}
        {hata && <p className="err" role="alert">{hata}</p>}
        <button className="btn block primary" disabled={bekle} onClick={() => void tamam()}><Milk aria-hidden />{bekle ? 'Kaydediliyor…' : 'Kaydet'}</button>
        {ilk && <button className="btn block" onClick={kapat}>Sonra (Süt alımı sayfasından seçerim)</button>}
        <small className="muted">Çiftçi kendi sütünü (sağım ve tank) her zaman kendi uygulamasına girer; kooperatifin girdiği süt teslimat olarak karnesine yazılır.</small>
      </div>
    </BottomSheet>
  );
}

const ATLA = 'agrovia_koop_toplama_sonra';
/** Kurulum: gerçek hesapta yönetici toplama düzenini henüz seçmediyse sorulur; hazir(true) sonra başlangıç rehberi açılır */
export function ToplamaKurulum({ sor, kaydet, hazir }: { sor: boolean; kaydet: (t: SutToplama) => Promise<string | null>; hazir: (v: boolean) => void }) {
  const atlandi = (() => { try { return sessionStorage.getItem(ATLA) === '1'; } catch { return false; } })();
  const acik = sor && !atlandi;
  useEffect(() => { if (!acik) hazir(true); }, [acik]); // eslint-disable-line react-hooks/exhaustive-deps
  const [kapali, setKapali] = useState(false);
  if (!acik || kapali) return null;
  return <ToplamaFormu ilk deger="gunluk" kaydet={kaydet}
    kapat={() => { try { sessionStorage.setItem(ATLA, '1'); } catch { /* yok say */ } setKapali(true); hazir(true); }} />;
}
