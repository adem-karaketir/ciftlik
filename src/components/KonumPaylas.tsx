/**
 * Sürüm 3.97: süt toplayıcının konum paylaşımı (Bölüm 43.5.13 adım 5, Seçenek A).
 * Toplayıcı aydınlatmayı okuyup onay verir; konum yalnız kooperatifin mesai saatlerinde ve uygulama açıkken
 * birkaç dakikada bir, ayrıca süt kaydı anında gönderilir. Mesai boyunca ekranda "konumunuz paylaşılıyor" şeridi durur.
 * Onay istendiği zaman geri alınır. Veritabanı (40. dosya) mesai dışını ve onaysız konumu zaten reddeder.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { MapPin, MapPinOff, ShieldCheck } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { araGonder, mesaide, mesaiMetni, type KonumBen } from '../domain/konum';
import { konumBen, konumEkle, konumKaydiAc, konumOnay, sonKonumYaz } from '../data/koopKonum';
import { BottomSheet } from './BottomSheet';

const SORULDU = 'agrovia_konum_soruldu';
const saat = (d: Date) => d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

export function KonumPaylas({ koopId, koopAd }: { koopId: string; koopAd: string }) {
  const { toast } = useApp();
  const [ben, setBen] = useState<KonumBen | null | undefined>(undefined);
  const [simdi, setSimdi] = useState(() => new Date());
  const [izin, setIzin] = useState<'tamam' | 'red' | 'yok' | null>(null);
  const [sonGonder, setSonGonder] = useState<Date | null>(null);
  const [ac, setAc] = useState(false);
  const [bekle, setBekle] = useState(false);
  const son = useRef<{ lat: number; lng: number; zaman: number } | null>(null);
  const gorunur = useGorunur();

  const yenile = useCallback(() => { void konumBen(koopId).then(setBen).catch(() => setBen(null)); }, [koopId]);
  useEffect(() => { yenile(); }, [yenile]);
  // mesai başlangıç/bitişini yakalamak için dakikada bir
  useEffect(() => { const t = setInterval(() => setSimdi(new Date()), 30_000); return () => clearInterval(t); }, []);
  // ilk kez: aydınlatma ve onay penceresi. Sürüm 4.02 (simülasyon): uygulama her açıldığında değil, günde en çok bir kez kendiliğinden açılır
  useEffect(() => {
    if (!ben || !ben.toplayici || !ben.mesai || ben.onay) return;
    const gun = new Date().toDateString();
    try { if (localStorage.getItem(SORULDU) === gun) return; localStorage.setItem(SORULDU, gun); } catch { /* yok say */ }
    setAc(true);
  }, [ben]);

  const paylas = !!ben?.toplayici && !!ben.mesai && !!ben.onay && mesaide(ben.mesai, simdi);
  useEffect(() => { konumKaydiAc(paylas ? koopId : null); return () => konumKaydiAc(null); }, [paylas, koopId]);
  useEffect(() => {
    if (!paylas || !gorunur) return;
    if (!('geolocation' in navigator)) { setIzin('yok'); return; }
    const id = navigator.geolocation.watchPosition((g) => {
      setIzin('tamam');
      const p = { lat: g.coords.latitude, lng: g.coords.longitude, dogruluk: g.coords.accuracy };
      sonKonumYaz(p);
      const t = Date.now();
      if (!araGonder(son.current, p, t)) return;
      son.current = { ...p, zaman: t };
      void konumEkle(koopId, p, 'ara').then((r) => {
        if (r === 'kaydedildi') setSonGonder(new Date());
        else if (r === 'mesai_disi' || r === 'onay_yok') yenile();
        else if (r === 'hata') son.current = null; // bir sonraki konumda yeniden dener
      });
    }, (e) => setIzin(e.code === e.PERMISSION_DENIED ? 'red' : 'yok'), { enableHighAccuracy: true, maximumAge: 30_000, timeout: 60_000 });
    return () => navigator.geolocation.clearWatch(id);
  }, [paylas, gorunur, koopId, yenile]);

  if (!ben || !ben.toplayici || !ben.mesai) return null;
  const onayla = async (v: boolean) => {
    setBekle(true);
    try { await konumOnay(koopId, v); toast(v ? 'Onay verildi. Konumunuz yalnız mesai saatlerinde paylaşılır.' : 'Onay geri alındı. Konumunuz paylaşılmıyor.'); setAc(false); yenile(); }
    catch { toast('Kaydedilemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.'); }
    setBekle(false);
  };
  const metin = mesaiMetni(ben.mesai, true);
  const serit = !ben.onay
    ? <button className="konum-serit bekle" onClick={() => setAc(true)}><MapPinOff aria-hidden /><span><b>Konum paylaşımı kapalı.</b> Kooperatifiniz mesai saatlerinde konumunuzu görmek istiyor. <u>Oku ve onayla</u></span></button>
    : !paylas
      ? <button className="konum-serit kapali" onClick={() => setAc(true)}><MapPinOff aria-hidden /><span>Mesai dışı – konumunuz alınmıyor <small>({metin})</small></span></button>
      : izin === 'red'
        ? <button className="konum-serit uyari" onClick={() => setAc(true)}><MapPinOff aria-hidden /><span><b>Konum izni verilmedi.</b> Telefonun ayarlarından bu siteye konum izni verin.</span></button>
        : <button className="konum-serit acik" onClick={() => setAc(true)} aria-live="polite"><MapPin aria-hidden /><span><b>Mesai saatinde konumunuz paylaşılıyor</b>{sonGonder ? <small> • son {saat(sonGonder)}</small> : izin === 'yok' ? <small> • konum alınamıyor</small> : null}</span></button>;
  return (
    <>
      {serit}
      <BottomSheet open={ac} title="Konum paylaşımı" onClose={() => setAc(false)}>
        <div className="form">
          <div className="konum-aydinlatma">
            <p style={{ marginTop: 0 }}><b>{koopAd}</b>, süt toplama işinin takibi için <b>mesai saatlerinde</b> ({metin}) konumunuzu görür.</p>
            <ul>
              <li>Konum <b>yalnız mesai saatlerinde</b> ve <b>uygulama açıkken</b> birkaç dakikada bir, ayrıca <b>süt kaydı yaptığınız anda</b> alınır.</li>
              <li>Mesai dışında ve uygulama kapalıyken <b>hiç konum alınmaz</b>.</li>
              <li>Konum kayıtlarınızı <b>yalnız kooperatif yöneticileri</b> görür; kayıtlar <b>90 gün sonra kendiliğinden silinir</b>.</li>
              <li>Onayınızı <b>istediğiniz zaman</b> bu pencereden geri alabilirsiniz.</li>
            </ul>
            <small className="muted">Telefonunuz ayrıca bu siteye konum izni vermenizi isteyecektir. Ayrıntılar için kooperatifinizin aydınlatma metnine bakın.</small>
          </div>
          {ben.onay
            ? <>
                <p className="muted" style={{ margin: 0 }}><ShieldCheck aria-hidden style={{ width: 16, height: 16, verticalAlign: -3 }} /> {ben.onay.toLocaleDateString('tr-TR')} tarihinde onay verdiniz.</p>
                <button className="btn block" disabled={bekle} onClick={() => void onayla(false)}><MapPinOff aria-hidden />Onayı geri al</button>
                <button className="btn block primary" onClick={() => setAc(false)}>Tamam</button>
              </>
            : <>
                <button className="btn block primary" disabled={bekle} onClick={() => void onayla(true)}><MapPin aria-hidden />Okudum, onaylıyorum</button>
                <button className="btn block" onClick={() => setAc(false)}>Şimdi değil</button>
              </>}
        </div>
      </BottomSheet>
    </>
  );
}

function useGorunur() {
  const [g, setG] = useState(() => typeof document === 'undefined' || document.visibilityState !== 'hidden');
  useEffect(() => {
    const f = () => setG(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, []);
  return g;
}
