import { uygulamaAdresi, yonetimSitesi } from '../lib/adres';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, Info, LogIn, ShieldCheck } from 'lucide-react';
import { MARKA, useApp } from '../state/AppContext';
import { BottomSheet } from '../components/BottomSheet';
import { Note } from '../components/ui';
import { SifreGirdisi } from '../components/SifreAlani';
import { demoMode, girisKaliciVarsayilan } from '../lib/supabase';
import { bekleyenDavet } from '../lib/karsilama';
import { useOrnekAc } from '../components/useOrnekAc';
import { GirisCercevesi } from '../components/GirisCercevesi';
import { Foto } from '../components/Foto';
import { WhatsappDestek } from '../components/WhatsappDestek';
import { useDestek } from '../lib/destek';
import { telefondakiKoopSayisi } from '../data/koopBekleyen';

/** Giriş ekranı (Bölüm 39.2). İşletme sahibi "Hesap oluştur" ile kendi hesabını açar; personel hesaplarını sahip açar.
 *  yonetim: ayrı yönetim sitesinin giriş ekranı (yalnız platform yöneticisi).
 *  Aynı hesapla giriş yapılır; yetki denetimi yönetim panelinde (veritabanında) yapılır. */
export function Login() {
  const yonetim = yonetimSitesi();
  const { uygulamaAdi, slogan, girisYap, sifreSifirla } = useApp();
  const [sEposta, setSEposta] = useState('');
  const [sDurum, setSDurum] = useState<'' | 'gonderiliyor' | 'gonderildi' | string>('');
  const nav = useNavigate();
  const [eposta, setE] = useState('');
  const [sifre, setS] = useState('');
  // Sürüm 4.50 (H9): anahtar bu cihazdaki son seçimle gelir (toplayıcı hesabından sonra kapalı)
  const [acik, setAcik] = useState(girisKaliciVarsayilan);
  const [dokundu, setDokundu] = useState(false);
  const [bekleyenSut] = useState(() => (yonetim ? 0 : telefondakiKoopSayisi()));
  const [hata, setHata] = useState('');
  const [unuttum, setUnuttum] = useState(false);
  const sifirlamaAc = () => { if (eposta.includes('@')) setSEposta(eposta.trim()); setUnuttum(true); };
  const [bekle, setBekle] = useState(false);
  const beta = useDestek().beta === true;
  const { ac: ornekAc, hata: ornekHata } = useOrnekAc();
  const calisan = useSearchParams()[0].get('calisan');
  const davet = yonetim ? null : bekleyenDavet();

  const gonder = async (e: FormEvent) => {
    e.preventDefault();
    const k = eposta.trim();
    if (!k) return setHata('E-posta adresinizi veya kullanıcı adınızı yazın.');
    if (k.includes('@') && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(k)) return setHata('Geçerli bir e-posta adresi yazın.');
    if (sifre.length < 8) return setHata('Şifre en az 8 karakter olmalı.');
    setBekle(true);
    const h = await girisYap(eposta.trim(), sifre, acik, dokundu);
    setBekle(false);
    setS('');
    if (h) return setHata(h);
    nav('/', { replace: true });
  };

  const icerik = <>
        {yonetim && <div className="brand-plate"><img src={MARKA.logo} alt="" width={900} height={579} /></div>}
        {!yonetim && beta && <p className="giris-beta"><span>Beta</span> Şimdilik bütün özellikler ücretsiz</p>}
        {yonetim ? <h1 className="yonetim-giris-baslik"><ShieldCheck aria-hidden />Agrovia Yönetim</h1> : <h1>Tekrar hoş geldiniz<span className="sr-only"> – {uygulamaAdi}, {slogan}</span></h1>}
        {calisan && <p className="agv-not">{calisan === 'ciftlik' ? 'Çiftlik sahibinin' : 'Kooperatif yöneticinizin'} verdiği kullanıcı adı ve şifreyle girin. Hesabınız yoksa ondan isteyin; siz hesap açmayın.</p>}
        {davet && <p className="agv-not"><b>Davet kodunuz: {davet}.</b> Girişten sonra onaylamanız istenecek.</p>}
        {bekleyenSut > 0 && <Note icon={Info}><b>Bu telefonda gönderilmemiş {bekleyenSut} süt kaydı duruyor.</b> Kaydı giren süt toplayıcı internet varken giriş yapınca gönderilir.</Note>}
        <form className="form" onSubmit={gonder} noValidate>
          <div className="field"><label htmlFor="lg_mail">E-posta veya kullanıcı adı</label><input className="inp" id="lg_mail" type="text" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} inputMode="email" placeholder="ornek@eposta.com" value={eposta} onChange={(e) => { setE(e.target.value); setHata(''); }} /></div>
          <div className="field"><label htmlFor="lg_pass">Şifre</label><SifreGirdisi id="lg_pass" autoComplete="current-password" value={sifre} onChange={(e) => { setS(e.target.value); setHata(''); }} />
            {hata && <span className="err" role="alert">{hata}</span>}</div>
          <label className="toggle" style={{ minHeight: 44 }}><span>Bu cihazda oturumum açık kalsın</span><button type="button" className="switch" role="switch" aria-checked={acik} onClick={() => { setAcik(!acik); setDokundu(true); }} /></label>
          <small className="muted" style={{ marginTop: -6 }}>{acik ? 'Açık: çıkış yapana kadar bu cihazda girişli kalırsınız.' : 'Kapalı: uygulama kapanınca oturum biter.'} {yonetim ? 'Başkasının bilgisayarında kapatın.' : 'Ortak kullanılan telefonda kapatın; kooperatif süt toplayıcısında kendiliğinden kapalıdır.'}</small>
          <button className="btn block primary" type="submit" disabled={bekle}><LogIn aria-hidden />{bekle ? 'Giriş yapılıyor…' : 'Giriş yap'}</button>
          <button className="linkbtn" type="button" style={{ alignSelf: 'center' }} onClick={sifirlamaAc}>Şifremi unuttum</button>
        </form>
        {yonetim ? <p className="kayit-davet"><a href={uygulamaAdresi()}>Çiftlik uygulamasına git</a></p> : <>
          <p className="kayit-davet">Hesabınız yok mu? <Link to="/basla">Hesap oluşturun</Link></p>
          <div className="login-or"><span>veya</span></div>
          <button className="btn block" type="button" onClick={() => ornekAc('/')}><Eye aria-hidden />Örnek verilerle incele</button>
          <button className="linkbtn" type="button" style={{ alignSelf: 'center', marginTop: 4 }} onClick={() => ornekAc('/kooperatif')}>Kooperatif panelini incele (örnek)</button>
          {ornekHata && <p className="err" role="alert">{ornekHata}</p>}
          {demoMode && <div className="note" style={{ marginTop: 10 }}><Info aria-hidden /><div><b>Deneme modu:</b> sunucu henüz bağlanmadı. Yazdığınız e-posta ve şifre hiçbir yere gönderilmez ve saklanmaz. Gerçek sitede işletme sahibi "Hesap oluşturun" ile kendi hesabını açar.</div></div>}
          <WhatsappDestek ince metin="Merhaba, Agrovia'ya girişte yardım istiyorum." />
          <p className="yasal-bag"><Link to="/kvkk">Aydınlatma Metni</Link> • <Link to="/kosullar">Kullanım Koşulları</Link></p>
        </>}
  </>;
  const sayfa = (
      <BottomSheet open={unuttum} title="Şifremi unuttum" onClose={() => setUnuttum(false)}>
        {demoMode ? (
          <><p style={{ marginTop: 0 }}>Gerçek sitede e-postanıza tek kullanımlık şifre yenileme bağlantısı gönderilir. Deneme modunda e-posta gönderilmez.</p>
          <button className="btn block primary" onClick={() => setUnuttum(false)}>Anladım</button></>
        ) : sDurum === 'gonderildi' ? (
          <><p style={{ marginTop: 0 }}>Bu adres kayıtlıysa şifre yenileme bağlantısı gönderildi. E-postanızı (gerekirse gereksiz klasörünü) kontrol edin; bağlantı sınırlı süre geçerlidir.</p>
          <button className="btn block primary" onClick={() => { setUnuttum(false); setSDurum(''); }}>Tamam</button></>
        ) : (
          <form className="form" noValidate onSubmit={async (e) => { e.preventDefault(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(sEposta.trim())) return setSDurum('Geçerli bir e-posta adresi yazın.'); setSDurum('gonderiliyor'); const h = await sifreSifirla(sEposta.trim()); setSDurum(h ?? 'gonderildi'); }}>
            <p style={{ margin: 0 }}>Hesabınızın e-posta adresini yazın (kullanıcı adı değil); şifre yenileme bağlantısı gönderelim.</p>
            {/* Sürüm 4.40: personelin e-postası yok; şifreyi işletme sahibi yeniler */}
            <Note icon={Info}><b>Personel misiniz?</b> Kullanıcı adıyla giren personelin e-postası yoktur. Şifrenizi işletme sahibinize sorun; Ayarlar › Kullanıcılar'dan size yeni geçici şifre verebilir.</Note>
            <div className="field"><label htmlFor="s_mail">E-posta</label><input className="inp" id="s_mail" type="email" inputMode="email" autoComplete="username" value={sEposta} onChange={(e) => { setSEposta(e.target.value); setSDurum(''); }} />
              {sDurum && sDurum !== 'gonderiliyor' && <span className="err" role="alert">{sDurum}</span>}</div>
            <button className="btn block primary" type="submit" disabled={sDurum === 'gonderiliyor'}>{sDurum === 'gonderiliyor' ? 'Gönderiliyor…' : 'Bağlantı gönder'}</button>
          </form>
        )}
      </BottomSheet>
  );
  if (!yonetim) return <><GirisCercevesi urun={calisan && calisan !== 'ciftlik' ? 'milk' : 'farm'} sag="basla">{icerik}</GirisCercevesi>{sayfa}</>;
  return (
    <main className="login giris-sahne yonetim-giris">
      <Foto ad="giris" className="giris-foto" oncelikli />
      <div className="login-card">{icerik}</div>
      {sayfa}
    </main>
  );
}
