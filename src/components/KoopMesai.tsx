/**
 * Sürüm 3.97: kooperatif mesai saatleri. Yönetici kurulumda (ilk girişte) ve sonra Çalışanlar sayfasında girer.
 * Süt toplayıcıların konumu yalnız bu saatlerde alınır ve yalnız yöneticiler görür.
 */
import { useEffect, useId, useState } from 'react';
import { Clock, MapPin } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { GUN_AD, GUN_KISA, mesaiHatasi, VARSAYILAN_MESAI, type KoopMesai } from '../domain/konum';
import { konumBen, mesaiKaydet } from '../data/koopKonum';
import { BottomSheet } from './BottomSheet';
import { Alan } from './form';

export function MesaiFormu({ ilk, mesai, koopId, demo, kapat, kaydedildi }: {
  ilk?: boolean; mesai: KoopMesai | null; koopId: string; demo: boolean; kapat: () => void; kaydedildi: (m: KoopMesai) => void;
}) {
  const { toast } = useApp();
  const [m, setM] = useState<KoopMesai>(mesai ?? VARSAYILAN_MESAI);
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const idB = useId(), idS = useId();
  const gun = (g: number) => setM((x) => ({ ...x, gunler: x.gunler.includes(g) ? x.gunler.filter((y) => y !== g) : [...x.gunler, g].sort((a, b) => a - b) }));
  const kaydet = async () => {
    const h = mesaiHatasi(m);
    if (h) return setHata(h);
    setBekle(true);
    try { await mesaiKaydet(koopId, m, demo); toast('Mesai saatleri kaydedildi'); kaydedildi(m); }
    catch (e) { setHata((e as { message?: string })?.message || 'Kaydedilemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.'); }
    setBekle(false);
  };
  return (
    <BottomSheet open title={ilk ? 'Kooperatif kurulumu: mesai saatleri' : 'Mesai saatleri'} onClose={kapat}>
      <div className="form">
        <p className="muted" style={{ margin: 0 }}>
          {ilk && <><b>Kooperatifinizin çalışma günlerini ve saatlerini girin.</b> </>}
          Süt toplayıcılarınızın konumu <b>yalnız mesai saatlerinde</b> ve toplayıcı onay verdiyse alınır; konumları yalnız yöneticiler görür. Mesai dışında hiç konum alınmaz.
        </p>
        <div className="field">
          <label>Mesai günleri</label>
          <div className="chips sar" role="group" aria-label="Mesai günleri">
            {GUN_KISA.map((g, i) => <button key={g} type="button" className="chip" aria-pressed={m.gunler.includes(i + 1)} aria-label={GUN_AD[i]} onClick={() => gun(i + 1)}>{g}</button>)}
          </div>
        </div>
        <div className="mesai-saat">
          <Alan etiket="Başlangıç" id={idB}><input id={idB} type="time" className="inp" value={m.bas} onChange={(e) => setM({ ...m, bas: e.target.value })} /></Alan>
          <Alan etiket="Bitiş" id={idS}><input id={idS} type="time" className="inp" value={m.bit} onChange={(e) => setM({ ...m, bit: e.target.value })} /></Alan>
        </div>
        {hata && <p className="err" role="alert">{hata}</p>}
        <button className="btn block primary" disabled={bekle} onClick={() => void kaydet()}><Clock aria-hidden />{bekle ? 'Kaydediliyor…' : 'Kaydet'}</button>
        {ilk && <button className="btn block" onClick={kapat}>Sonra (Çalışanlar sayfasından girerim)</button>}
        <small className="muted"><MapPin aria-hidden style={{ width: 14, height: 14, verticalAlign: -2 }} /> Konum, toplayıcının telefonunda uygulama açıkken birkaç dakikada bir ve süt kaydı yaptığı anda alınır; kayıtlar 90 gün sonra silinir.</small>
      </div>
    </BottomSheet>
  );
}

const ATLA = 'agrovia_koop_mesai_sonra';
/**
 * Kurulum: gerçek hesapta yönetici ilk girdiğinde mesai girilmemişse sorulur ("Sonra" denirse o oturumda bir daha sorulmaz).
 * hazir(true): kurulum bitti veya gerekmiyor – başlangıç rehberi bundan sonra açılır.
 */
export function MesaiKurulum({ koopId, demo, yonetici, hazir }: { koopId: string; demo: boolean; yonetici: boolean; hazir: (v: boolean) => void }) {
  const [sor, setSor] = useState(false);
  useEffect(() => {
    let iptal = false;
    const atlandi = (() => { try { return sessionStorage.getItem(ATLA) === '1'; } catch { return false; } })();
    if (demo || !yonetici || !koopId || atlandi) { hazir(true); return; }
    // 40. dosya yoksa (konumBen null) sorulmaz
    void konumBen(koopId).then((b) => { if (iptal) return; if (b && !b.mesai) setSor(true); else hazir(true); }).catch(() => { if (!iptal) hazir(true); });
    return () => { iptal = true; };
  }, [koopId, demo, yonetici]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!sor) return null;
  const bitir = () => { setSor(false); hazir(true); };
  return <MesaiFormu ilk mesai={null} koopId={koopId} demo={false} kaydedildi={bitir}
    kapat={() => { try { sessionStorage.setItem(ATLA, '1'); } catch { /* yok say */ } bitir(); }} />;
}
