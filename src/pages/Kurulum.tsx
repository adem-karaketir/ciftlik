import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, CircleAlert, Crosshair, MapPin, Search } from 'lucide-react';
import { MARKA, useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import type { Konum } from '../data/kaynak';
import { ILLER, konumBul } from '../lib/hava';
import { BottomSheet } from '../components/BottomSheet';
import { Alan, MetinAlani } from '../components/form';
import { Note } from '../components/ui';
import { nf } from '../lib/format';

export const KURULUM_ERTELE = 'agrovia_kurulum_ertele';
export const konumMetni = (k?: Konum) => (k ? [k.mahalle, k.ilce, k.il].filter(Boolean).join(', ') || k.ulke : '');

/** Ülke / il / ilçe / köy-mahalle alanları ve koordinat bulma (ada göre veya telefonun konumundan) */
export function KonumAlanlari({ k, set }: { k: Konum; set: (k: Konum) => void }) {
  const [durum, setDurum] = useState<'' | 'araniyor' | 'gps'>('');
  const [mesaj, setMesaj] = useState<{ ton: 'info' | 'warn' | 'danger'; m: string } | null>(null);
  const degis = (alan: keyof Konum) => (v: string) => { set({ ...k, [alan]: v, enlem: undefined, boylam: undefined }); setMesaj(null); };

  const bul = async () => {
    if (!k.il) { setMesaj({ ton: 'warn', m: 'Önce ili seçin.' }); return; }
    setDurum('araniyor'); setMesaj(null);
    try {
      const r = await konumBul(k.il, k.ilce, k.mahalle);
      if (!r) setMesaj({ ton: 'warn', m: 'Konum bulunamadı. Yazımı kontrol edin ya da "Telefonun konumunu kullan"a basın.' });
      else {
        set({ ...k, enlem: r.enlem, boylam: r.boylam });
        setMesaj({ ton: 'info', m: r.duzey === 'mahalle' ? `Bulundu: ${r.ad}` : `Köy/mahalle bulunamadı; ${r.duzey === 'ilce' ? 'ilçe' : 'il'} merkezi kullanılacak: ${r.ad}. Hava durumu için yeterlidir.` });
      }
    } catch { setMesaj({ ton: 'danger', m: 'Konum servisine ulaşılamadı. İnternet bağlantınızı kontrol edin.' }); }
    setDurum('');
  };
  const gps = () => {
    if (!navigator.geolocation) { setMesaj({ ton: 'warn', m: 'Bu cihaz konum vermiyor.' }); return; }
    setDurum('gps'); setMesaj(null);
    navigator.geolocation.getCurrentPosition(
      (p) => { set({ ...k, enlem: Math.round(p.coords.latitude * 1e6) / 1e6, boylam: Math.round(p.coords.longitude * 1e6) / 1e6 }); setMesaj({ ton: 'info', m: 'Telefonun konumu alındı. Çiftlikteyken alınırsa en doğrusu olur.' }); setDurum(''); },
      () => { setMesaj({ ton: 'warn', m: 'Konum izni verilmedi. Tarayıcı ayarlarından izin verin ya da il/ilçe ile bulun.' }); setDurum(''); },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };

  return (
    <>
      <Alan etiket="Ülke" id="k-ulke"><select id="k-ulke" className="inp" value={k.ulke} onChange={(e) => degis('ulke')(e.target.value)}><option>Türkiye</option></select></Alan>
      <Alan etiket="İl" id="k-il">
        <select id="k-il" className="inp" value={k.il ?? ''} onChange={(e) => degis('il')(e.target.value)}>
          <option value="">İl seçin</option>
          {ILLER.map((x) => <option key={x}>{x}</option>)}
        </select>
      </Alan>
      <MetinAlani etiket="İlçe" deger={k.ilce ?? ''} onChange={degis('ilce')} yerTutucu="Ör. Polatlı" />
      <MetinAlani etiket="Köy / mahalle (isteğe bağlı)" deger={k.mahalle ?? ''} onChange={degis('mahalle')} yerTutucu="Ör. Yenice köyü" />
      <div className="grid2">
        <button type="button" className="btn" onClick={bul} disabled={!!durum}><Search aria-hidden />{durum === 'araniyor' ? 'Aranıyor…' : 'Konumu bul'}</button>
        <button type="button" className="btn" onClick={gps} disabled={!!durum}><Crosshair aria-hidden />{durum === 'gps' ? 'Alınıyor…' : 'Telefonun konumu'}</button>
      </div>
      {mesaj && <Note ton={mesaj.ton} icon={mesaj.ton === 'info' ? MapPin : CircleAlert}>{mesaj.m}</Note>}
      {k.enlem != null && k.boylam != null && (
        <div className="ozet num"><div><span>Koordinat</span><b>{nf(k.enlem, 4)}, {nf(k.boylam, 4)}</b></div>
          <div><span /><a className="linkbtn" href={`https://www.openstreetmap.org/?mlat=${k.enlem}&mlon=${k.boylam}#map=13/${k.enlem}/${k.boylam}`} target="_blank" rel="noreferrer">Haritada gör</a></div></div>
      )}
    </>
  );
}

/** İlk girişte bir kez açılan kurulum sihirbazı (işletme sahibi). Sonradan Ayarlar'dan değiştirilir. */
export function Kurulum() {
  const { veri, yaz: w } = useVeri();
  const app = useApp();
  const nav = useNavigate();
  const [adim, setAdim] = useState(0);
  const [ad, setAd] = useState(veri.isletme.ad === 'İşletme' ? '' : veri.isletme.ad);
  const [k, setK] = useState<Konum>(veri.isletme.konum ?? { ulke: 'Türkiye' });
  const [hata, setHata] = useState('');
  const [kaydediliyor, setKay] = useState(false);
  const ADIMLAR = ['İşletme adı', 'Konum', 'Özet'];

  const ileri = () => {
    setHata('');
    if (adim === 0 && ad.trim().length < 2) { setHata('İşletmenizin adını yazın.'); return; }
    if (adim === 1 && !k.il) { setHata('En azından ili seçin.'); return; }
    setAdim(adim + 1);
  };
  const bitir = async () => {
    setKay(true);
    let kk = k;
    // Koordinat bulunmadıysa il/ilçeden otomatik bulmayı dene
    if (kk.enlem == null && kk.il) { try { const r = await konumBul(kk.il, kk.ilce, kk.mahalle); if (r) kk = { ...kk, enlem: r.enlem, boylam: r.boylam }; } catch { /* hava durumu sonra */ } }
    const e = await w.kurulumKaydet(ad, kk);
    setKay(false);
    if (e) { setHata(e); return; }
    app.setIsletmeAdi(ad.trim().replace(/\s+/g, ' '));
    app.toast('Kurulum tamamlandı. Bilgileri Ayarlar\'dan değiştirebilirsiniz.');
    nav('/', { replace: true });
  };
  const ertele = () => { try { sessionStorage.setItem(KURULUM_ERTELE, '1'); } catch { /* yok say */ } nav('/', { replace: true }); };

  return (
    <main className="login kurulum">
      <div className="login-card">
        <div className="brand-plate"><img src={MARKA.logo} alt="" width={900} height={579} /></div>
        <ol className="adimlar" aria-label="Kurulum adımları">
          {ADIMLAR.map((a, i) => <li key={a} className={i === adim ? 'aktif' : i < adim ? 'bitti' : ''}><span>{i < adim ? <Check aria-hidden /> : i + 1}</span>{a}</li>)}
        </ol>
        <div className="form">
          {adim === 0 && <>
            <h1 className="kurulum-baslik">Hoş geldiniz</h1>
            <p className="muted" style={{ margin: 0 }}>Birkaç bilgiyle uygulamayı işletmenize göre ayarlayalım. Bunlar bir kez sorulur; sonra Ayarlar'dan değiştirebilirsiniz.</p>
            <MetinAlani etiket="İşletmenizin adı" deger={ad} onChange={(v) => { setAd(v); setHata(''); }} hata={hata} otomatikOdak yerTutucu="Ör. Karaketir Çiftliği" />
          </>}
          {adim === 1 && <>
            <h1 className="kurulum-baslik">Çiftlik nerede?</h1>
            <p className="muted" style={{ margin: 0 }}>Ana sayfada çiftliğinizin hava durumunu ve hayvanlar için uyarıları göstermek için kullanılır.</p>
            <KonumAlanlari k={k} set={setK} />
            {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
          </>}
          {adim === 2 && <>
            <h1 className="kurulum-baslik">Her şey hazır mı?</h1>
            <div className="ozet">
              <div><span>İşletme</span><b>{ad.trim()}</b></div>
              <div><span>Konum</span><b>{konumMetni(k)}</b></div>
              <div><span>Hava durumu</span><b>{k.enlem != null ? 'Açık' : 'İl/ilçeden bulunacak'}</b></div>
            </div>
            {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
          </>}
          <div className="grid2">
            {adim > 0 ? <button className="btn" onClick={() => { setAdim(adim - 1); setHata(''); }}><ArrowLeft aria-hidden />Geri</button> : <button className="btn" onClick={ertele}>Sonra</button>}
            {adim < 2 ? <button className="btn primary" onClick={ileri}>İleri<ArrowRight aria-hidden /></button>
              : <button className="btn primary" onClick={bitir} disabled={kaydediliyor}><Check aria-hidden />{kaydediliyor ? 'Kaydediliyor…' : 'Bitir'}</button>}
          </div>
        </div>
      </div>
    </main>
  );
}

/** Ayarlar'dan işletme adı ve konumu değiştirme */
export function IsletmeBilgiFormu({ kapat }: { kapat: () => void }) {
  const { veri, yaz: w } = useVeri();
  const app = useApp();
  const [ad, setAd] = useState(veri.isletme.ad);
  const [k, setK] = useState<Konum>(veri.isletme.konum ?? { ulke: 'Türkiye' });
  const [hata, setHata] = useState('');
  const [kay, setKay] = useState(false);
  const kaydet = async () => {
    if (ad.trim().length < 2) { setHata('İşletme adını yazın.'); return; }
    setKay(true);
    let kk = k;
    if (kk.enlem == null && kk.il) { try { const r = await konumBul(kk.il, kk.ilce, kk.mahalle); if (r) kk = { ...kk, enlem: r.enlem, boylam: r.boylam }; } catch { /* yok say */ } }
    const e = await w.kurulumKaydet(ad, kk);
    setKay(false);
    if (e) { setHata(e); return; }
    app.setIsletmeAdi(ad.trim().replace(/\s+/g, ' '));
    app.toast('İşletme bilgileri kaydedildi');
    kapat();
  };
  return (
    <BottomSheet open title="İşletme bilgileri" onClose={kapat}>
      <div className="form">
        <MetinAlani etiket="İşletme adı" deger={ad} onChange={(v) => { setAd(v); setHata(''); }} otomatikOdak />
        <KonumAlanlari k={k} set={setK} />
        {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
        <button className="btn primary block" onClick={kaydet} disabled={kay}><Check aria-hidden />{kay ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </div>
    </BottomSheet>
  );
}
