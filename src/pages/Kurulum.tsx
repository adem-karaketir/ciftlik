import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, CircleAlert, Crosshair, LogOut, MapPin, PartyPopper, Plus, Search, Sprout } from 'lucide-react';
import { MARKA, useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import type { Veri } from '../data/kaynak';
import { useModDegistir } from '../components/BasitParca';
import type { IsletmeTipi, Konum, SutAlici, YemTedarik } from '../data/kaynak';
import { ILLER, konumBul } from '../lib/hava';
import { BottomSheet } from '../components/BottomSheet';
import { Alan, MetinAlani, SayiAlani, sayi } from '../components/form';
import { Note, Segmented } from '../components/ui';
import { nf } from '../lib/format';
import { supabase } from '../lib/supabase';
import { koopBaglan } from '../data/koopCiftci';
import { bekleyenDavet, davetUnut } from '../lib/karsilama';

export const KURULUM_ERTELE = 'agrovia_kurulum_ertele';
/** İşletme sahibi ilk girişte bir kez kurulum sihirbazına yönlendirilir ("Sonra" derse bu oturumda sorulmaz) */
export const kurulumBekliyor = (v: Veri) => {
  if (v.kaynak !== 'supabase' || v.isletme.rol !== 'sahip' || v.isletme.kurulumTamam) return false;
  try { return sessionStorage.getItem(KURULUM_ERTELE) !== '1'; } catch { return true; }
};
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

export const TIP_AD: Record<IsletmeTipi, string> = { sut: 'Süt hayvancılığı', besi: 'Besi (et)', karma: 'Süt ve besi' };
export const ALICI_AD: Record<SutAlici, string> = { kooperatif: 'Kooperatif / birlik', diger: 'Tüccar, mandıra veya diğer' };
export const TEDARIK_AD: Record<YemTedarik, string> = { kooperatif: 'Kooperatiften', bayi: 'Yem bayisinden', diger: 'Kendi üretimim / diğer' };
const secenek = <T extends string>(m: Record<T, string>) => (Object.keys(m) as T[]).map((v) => ({ v, l: m[v] }));

type AdimKod = 'ad' | 'konum' | 'faaliyet' | 'sut' | 'yem' | 'koop' | 'ozet';
const ADIM_AD: Record<AdimKod, string> = { ad: 'İşletme', konum: 'Konum', faaliyet: 'Faaliyet', sut: 'Süt', yem: 'Yem', koop: 'Kooperatif', ozet: 'Özet' };

/** İlk girişte bir kez açılan kurulum sihirbazı (işletme sahibi). Bilgileri sırayla sorar; ad dışındaki her adım atlanabilir.
 *  Hepsi sonradan Ayarlar'dan değiştirilir (Bölüm 5, Sürüm 3.10). */
export function Kurulum() {
  const { veri, yaz: w } = useVeri();
  const app = useApp();
  const nav = useNavigate();
  const [adim, setAdim] = useState(0);
  const [ad, setAd] = useState(veri.isletme.ad === 'İşletme' ? '' : veri.isletme.ad);
  const [k, setK] = useState<Konum>(veri.isletme.konum ?? { ulke: 'Türkiye' });
  const [tipi, setTipi] = useState<IsletmeTipi | ''>(veri.isletme.tipi ?? '');
  const [tank, setTank] = useState('');
  const [sutMod, setSutMod] = useState<'tank' | 'hayvan' | ''>('');
  const [alici, setAlici] = useState<SutAlici | ''>(veri.isletme.sutAlici ?? (bekleyenDavet() ? 'kooperatif' : ''));
  const [sutFiyat, setSutFiyat] = useState('');
  const [tedarik, setTedarik] = useState<YemTedarik | ''>(veri.isletme.yemTedarik ?? '');
  const [bakiye, setBakiye] = useState('');
  const [bakiyeYon, setBakiyeYon] = useState<'alacak' | 'borc'>('alacak');
  const [hata, setHata] = useState('');
  const [kaydediliyor, setKay] = useState(false);
  const [bitti, setBitti] = useState(false);
  const basitYap = useModDegistir();
  // Sürüm 4.02 (simülasyonda bulundu): kooperatifin verdiği davet kodu kurulumda yazılabilir
  const [davet, setDavet] = useState(() => bekleyenDavet() ?? '');

  const sutVar = tipi !== 'besi';
  const koopVar = (sutVar && alici === 'kooperatif') || tedarik === 'kooperatif';
  const ADIMLAR: AdimKod[] = ['ad', 'konum', 'faaliyet', ...(sutVar ? ['sut' as const] : []), 'yem', ...(koopVar ? ['koop' as const] : []), 'ozet'];
  const kod = ADIMLAR[Math.min(adim, ADIMLAR.length - 1)];
  const son = kod === 'ozet';

  const tankL = sayi(tank, NaN);
  const fiyat = sayi(sutFiyat, NaN);
  const bak = sayi(bakiye, NaN);
  const ileri = () => {
    setHata('');
    if (kod === 'ad' && ad.trim().length < 2) { setHata('İşletmenizin adını yazın.'); return; }
    if (kod === 'sut' && tank.trim() && !(tankL >= 50 && tankL <= 100000)) { setHata('Tank kapasitesi 50 ile 100.000 litre arasında olmalı.'); return; }
    if (kod === 'sut' && sutFiyat.trim() && !(fiyat > 0 && fiyat < 1000)) { setHata('Süt fiyatını litre başına TL olarak yazın (ör. 18,50).'); return; }
    if (kod === 'koop' && bakiye.trim() && !(bak >= 0 && bak < 100000000)) { setHata('Bakiyeyi TL olarak yazın.'); return; }
    if (kod === 'koop' && davet.trim() && davet.replace(/[^A-Za-z0-9]/g, '').length !== 6) { setHata('Davet kodu 6 karakterdir (ör. K7M-4PX); bilmiyorsanız boş bırakın.'); return; }
    setAdim(adim + 1);
  };
  /** Adımı boş bırakıp geçer */
  const atla = () => {
    setHata('');
    if (kod === 'konum') setK({ ulke: 'Türkiye' });
    if (kod === 'faaliyet') setTipi('');
    if (kod === 'sut') { setTank(''); setSutMod(''); setAlici(''); setSutFiyat(''); }
    if (kod === 'yem') setTedarik('');
    if (kod === 'koop') { setBakiye(''); setDavet(''); }
    setAdim(adim + 1);
  };
  const bitir = async () => {
    setKay(true); setHata('');
    let kk = k;
    // Koordinat bulunmadıysa il/ilçeden otomatik bulmayı dene
    if (kk.enlem == null && kk.il) { try { const r = await konumBul(kk.il, kk.ilce, kk.mahalle); if (r) kk = { ...kk, enlem: r.enlem, boylam: r.boylam }; } catch { /* hava durumu sonra */ } }
    const e = await w.kurulumTamamla({
      ad, konum: kk, tipi: tipi || undefined,
      tankKapasite: sutVar && tankL > 0 ? tankL : undefined, sutTakip: sutVar ? sutMod || undefined : undefined,
      sutAlici: sutVar ? alici || undefined : undefined, sutFiyati: sutVar && fiyat > 0 ? fiyat : undefined,
      yemTedarik: tedarik || undefined,
      acilisBakiye: koopVar && bak > 0 ? (bakiyeYon === 'alacak' ? bak : -bak) : undefined,
    });
    setKay(false);
    if (e) { setHata(e); return; }
    app.setIsletmeAdi(ad.trim().replace(/\s+/g, ' '));
    if (koopVar && davet.trim()) {
      const r = await koopBaglan(davet, veri.kaynak !== 'supabase');
      if (!r.hata) davetUnut();
      app.toast(r.hata ? `Kurulum tamamlandı; kooperatife bağlanılamadı: ${r.hata} Ayarlar → Kooperatifim'den yeniden deneyin.` : `Kurulum tamamlandı. ${r.kooperatif}'ne bağlandınız.`);
    } else app.toast('Kurulum tamamlandı. Bilgileri Ayarlar\'dan değiştirebilirsiniz.');
    setBitti(true);
  };
  const ertele = () => { try { sessionStorage.setItem(KURULUM_ERTELE, '1'); } catch { /* yok say */ } nav('/', { replace: true }); };
  const bos = <span className="muted">Atlandı</span>;

  if (bitti) return (
    <main className="login kurulum">
      <div className="login-card">
        <div className="brand-plate"><img src={MARKA.logo} alt="" width={900} height={579} /></div>
        <div className="form" role="status">
          <h1 className="kurulum-baslik" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><PartyPopper aria-hidden />İşletmeniz hazır</h1>
          <p className="muted" style={{ margin: 0 }}>Şimdi hayvanlarınızı ekleyerek başlayabilirsiniz. İsterseniz önce ana sayfaya da bakabilirsiniz.</p>
          <button className="btn primary block" onClick={() => nav('/hayvanlar?ekle=1', { replace: true })}><Plus aria-hidden />İlk hayvanı ekle</button>
          <button className="btn block" onClick={() => nav('/', { replace: true })}>Ana sayfaya git</button>
          <div className="basit-gec"><p><b>Büyük düğmeli, sade bir ekran ister misiniz?</b> Süt yazma, bugünün işleri, hayvanlar ve paranız dört büyük düğmede durur. Sonra değiştirebilirsiniz.</p>
            <button className="btn block" onClick={() => basitYap(true)}>Basit görünümle başla</button></div>
        </div>
      </div>
    </main>
  );

  return (
    <main className="login kurulum">
      <div className="login-card">
        <div className="brand-plate"><img src={MARKA.logo} alt="" width={900} height={579} /></div>
        <ol className="adimlar" aria-label="Kurulum adımları">
          {ADIMLAR.map((a, i) => <li key={a} className={i === adim ? 'aktif' : i < adim ? 'bitti' : ''}><span>{i < adim ? <Check aria-hidden /> : i + 1}</span>{ADIM_AD[a]}</li>)}
        </ol>
        <div className="form">
          {kod === 'ad' && <>
            <h1 className="kurulum-baslik">Hoş geldiniz</h1>
            <p className="muted" style={{ margin: 0 }}>Birkaç bilgiyle uygulamayı işletmenize göre ayarlayalım. Bilmediğiniz adımı atlayabilirsiniz; hepsini sonra Ayarlar'dan değiştirebilirsiniz.</p>
            <MetinAlani etiket="İşletmenizin adı" deger={ad} onChange={(v) => { setAd(v); setHata(''); }} hata={hata} otomatikOdak yerTutucu="Ör. Karaketir Çiftliği" />
          </>}
          {kod === 'konum' && <>
            <h1 className="kurulum-baslik">Çiftlik nerede?</h1>
            <p className="muted" style={{ margin: 0 }}>Ana sayfada çiftliğinizin hava durumunu ve hayvanlar için uyarıları göstermek için kullanılır.</p>
            <KonumAlanlari k={k} set={setK} />
          </>}
          {kod === 'faaliyet' && <>
            <h1 className="kurulum-baslik">Ne üretiyorsunuz?</h1>
            <p className="muted" style={{ margin: 0 }}>Besi işletmesinde süt adımları sorulmaz. Sonradan değiştirilebilir.</p>
            <Segmented big label="İşletme tipi" value={tipi} onChange={setTipi} options={secenek(TIP_AD)} />
          </>}
          {kod === 'sut' && <>
            <h1 className="kurulum-baslik">Süt ve tank</h1>
            <SayiAlani etiket="Süt tankı kapasitesi" birim="L" deger={tank} onChange={(v) => { setTank(v); setHata(''); }} yerTutucu="Ör. 1500" ipucu="Tank doluluk uyarıları için kullanılır." />
            <Alan etiket="Sütü nasıl takip edeceksiniz?">
              <Segmented label="Süt takip yöntemi" value={sutMod} onChange={setSutMod} options={[{ v: 'tank', l: 'Toplam (tank)' }, { v: 'hayvan', l: 'Hayvan hayvan' }]} />
            </Alan>
            <Alan etiket="Sütü kime veriyorsunuz?">
              <Segmented label="Süt alıcısı" value={alici} onChange={setAlici} options={secenek(ALICI_AD)} />
            </Alan>
            <SayiAlani etiket="Şu anki süt fiyatı (isteğe bağlı)" birim="TL/L" deger={sutFiyat} onChange={(v) => { setSutFiyat(v); setHata(''); }} yerTutucu="Ör. 18,50" />
          </>}
          {kod === 'yem' && <>
            <h1 className="kurulum-baslik">Yem</h1>
            {/* Sürüm 4.49: yem takip yöntemi sorulmaz; grup bazlı başlar. Hayvan bazlı yem Ayarlar › Gelişmiş ayarlar'dadır */}
            <Alan etiket="Yemi nereden alıyorsunuz?">
              <Segmented label="Yem tedariki" value={tedarik} onChange={setTedarik} options={secenek(TEDARIK_AD)} />
            </Alan>
          </>}
          {kod === 'koop' && <>
            <h1 className="kurulum-baslik">Kooperatif hesabı</h1>
            <MetinAlani etiket="Kooperatifin verdiği davet kodu (varsa)" deger={davet} onChange={(v) => { setDavet(v.toUpperCase()); setHata(''); }} yerTutucu="K7M-4PX"
              ipucu="Kooperatifiniz Agrovia kullanıyorsa size bir kod verir; yazarsanız kooperatifin girdiği süt uygulamanızda görünür." />
            <p className="muted" style={{ margin: 0 }}>Kooperatifle aranızdaki bugünkü durumu yazarsanız cari hesap buradan devam eder. Bilmiyorsanız atlayın; sonra Finans'tan girilebilir.</p>
            <Segmented label="Bakiye yönü" value={bakiyeYon} onChange={setBakiyeYon} options={[{ v: 'alacak', l: 'Kooperatiften alacağım var' }, { v: 'borc', l: 'Kooperatife borcum var' }]} />
            <SayiAlani etiket="Tutar" birim="TL" deger={bakiye} onChange={(v) => { setBakiye(v); setHata(''); }} />
          </>}
          {son && <>
            <h1 className="kurulum-baslik">Her şey hazır mı?</h1>
            <div className="ozet">
              <div><span>İşletme</span><b>{ad.trim()}</b></div>
              <div><span>Konum</span><b>{k.il ? konumMetni(k) : bos}</b></div>
              <div><span>Faaliyet</span><b>{tipi ? TIP_AD[tipi] : bos}</b></div>
              {sutVar && <div><span>Tank</span><b>{tankL > 0 ? nf(tankL) + ' L' : bos}</b></div>}
              {sutVar && <div><span>Süt alıcısı</span><b>{alici ? ALICI_AD[alici] : bos}</b></div>}
              {sutVar && fiyat > 0 && <div><span>Süt fiyatı</span><b>{nf(fiyat, 2)} TL/L</b></div>}
              <div><span>Yem tedariki</span><b>{tedarik ? TEDARIK_AD[tedarik] : bos}</b></div>
              {koopVar && <div><span>Açılış bakiyesi</span><b>{bak > 0 ? `${nf(bak, 2)} TL ${bakiyeYon === 'alacak' ? 'alacak' : 'borç'}` : bos}</b></div>}
            </div>
          </>}
          {hata && kod !== 'ad' && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
          <div className="grid2">
            {adim > 0 ? <button className="btn" onClick={() => { setAdim(adim - 1); setHata(''); }}><ArrowLeft aria-hidden />Geri</button> : <button className="btn" onClick={ertele}>Sonra</button>}
            {!son ? <button className="btn primary" onClick={ileri}>İleri<ArrowRight aria-hidden /></button>
              : <button className="btn primary" onClick={bitir} disabled={kaydediliyor}><Check aria-hidden />{kaydediliyor ? 'Kaydediliyor…' : 'Bitir'}</button>}
          </div>
          {kod !== 'ad' && !son && <button className="linkbtn" style={{ alignSelf: 'center' }} onClick={atla}>Bu adımı atla</button>}
        </div>
      </div>
    </main>
  );
}

/** Ayarlar'dan işletme adı, konumu, tipi, süt alıcısı ve yem tedariki değiştirme */
export function IsletmeBilgiFormu({ kapat }: { kapat: () => void }) {
  const { veri, yaz: w } = useVeri();
  const app = useApp();
  const [ad, setAd] = useState(veri.isletme.ad);
  const [k, setK] = useState<Konum>(veri.isletme.konum ?? { ulke: 'Türkiye' });
  const [tipi, setTipi] = useState<IsletmeTipi | ''>(veri.isletme.tipi ?? '');
  const [alici, setAlici] = useState<SutAlici | ''>(veri.isletme.sutAlici ?? '');
  const [tedarik, setTedarik] = useState<YemTedarik | ''>(veri.isletme.yemTedarik ?? '');
  const [hata, setHata] = useState('');
  const [kay, setKay] = useState(false);
  const kaydet = async () => {
    if (ad.trim().length < 2) { setHata('İşletme adını yazın.'); return; }
    setKay(true);
    let kk = k;
    if (kk.enlem == null && kk.il) { try { const r = await konumBul(kk.il, kk.ilce, kk.mahalle); if (r) kk = { ...kk, enlem: r.enlem, boylam: r.boylam }; } catch { /* yok say */ } }
    // Değişmeyen seçimler gönderilmez (kayıt eki çalıştırılmamış veritabanında da ad/konum kaydedilebilsin)
    const e = await w.kurulumTamamla({ ad, konum: kk,
      tipi: tipi && tipi !== veri.isletme.tipi ? tipi : undefined,
      sutAlici: alici && alici !== veri.isletme.sutAlici ? alici : undefined,
      yemTedarik: tedarik && tedarik !== veri.isletme.yemTedarik ? tedarik : undefined });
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
        <Alan etiket="İşletme tipi"><Segmented label="İşletme tipi" value={tipi} onChange={setTipi} options={secenek(TIP_AD)} /></Alan>
        <Alan etiket="Süt alıcısı"><Segmented label="Süt alıcısı" value={alici} onChange={setAlici} options={secenek(ALICI_AD)} /></Alan>
        <Alan etiket="Yem tedariki"><Segmented label="Yem tedariki" value={tedarik} onChange={setTedarik} options={secenek(TEDARIK_AD)} /></Alan>
        {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
        <button className="btn primary block" onClick={kaydet} disabled={kay}><Check aria-hidden />{kay ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </div>
    </BottomSheet>
  );
}

/** Hiçbir işletmeye bağlı olmayan (yeni kayıt olmuş) hesap: kendi işletmesini kurar ve sahibi olur (Sürüm 3.10). */
export function IsletmeKur({ kuruldu }: { kuruldu: () => void }) {
  const app = useApp();
  const [ad, setAd] = useState('');
  const [adSoyad, setAdSoyad] = useState('');
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  useEffect(() => {
    supabase?.auth.getUser().then(({ data }) => { const a = data.user?.user_metadata?.ad_soyad; if (typeof a === 'string') setAdSoyad(a); });
  }, []);
  const kur = async () => {
    if (ad.trim().length < 2) { setHata('İşletmenizin adını yazın.'); return; }
    if (!supabase) return;
    setBekle(true);
    const { error } = await supabase.rpc('isletme_olustur', { p_ad: ad.trim(), p_ad_soyad: adSoyad.trim() || null });
    setBekle(false);
    if (error) {
      setHata(error.code === 'PGRST202' || /isletme_olustur/.test(error.message) ? 'Kayıt eki (SQL) henüz çalıştırılmamış. Supabase\'te kayıt SQL dosyasını çalıştırın.'
        : error.code === 'P0001' ? error.message : /fetch|network|Failed/i.test(error.message) ? 'İnternet bağlantısı yok gibi görünüyor.' : 'İşletme kurulamadı: ' + error.message);
      return;
    }
    app.toast('İşletmeniz kuruldu. Şimdi birkaç bilgiyle ayarlayalım.');
    kuruldu();
  };
  return (
    <main className="login kurulum">
      <div className="login-card">
        <div className="brand-plate"><img src={MARKA.logo} alt="" width={900} height={579} /></div>
        <div className="form">
          <h1 className="kurulum-baslik" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Sprout aria-hidden />İşletmenizi kurun</h1>
          <p className="muted" style={{ margin: 0 }}>Hesabınız açıldı. Kendi işletmenizi kurun; işletmenin sahibi siz olursunuz. Sonra birkaç adımda ayarlarını yaparız.</p>
          <MetinAlani etiket="İşletmenizin adı" deger={ad} onChange={(v) => { setAd(v); setHata(''); }} otomatikOdak yerTutucu="Ör. Karaketir Çiftliği" />
          <MetinAlani etiket="Adınız soyadınız" deger={adSoyad} onChange={setAdSoyad} />
          {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
          <button className="btn primary block" onClick={kur} disabled={bekle}><Check aria-hidden />{bekle ? 'Kuruluyor…' : 'İşletmeyi kur'}</button>
          <Note icon={CircleAlert}>Bir işletmede <b>personel</b> olarak çalışacaksanız işletme kurmayın; işletme sahibinin size hesap açmasını bekleyin.</Note>
          <button className="btn block" onClick={() => app.cikisYap()}><LogOut aria-hidden />Çıkış yap</button>
        </div>
      </div>
    </main>
  );
}
