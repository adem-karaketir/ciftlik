import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, Info, LogIn } from 'lucide-react';
import { MARKA, useApp } from '../state/AppContext';
import { BottomSheet } from '../components/BottomSheet';
import { demoMode } from '../lib/supabase';

/** Giriş ekranı (Bölüm 39.2). Dışarıdan kayıt yoktur. */
export function Login() {
  const { uygulamaAdi, slogan, isletmeAdi, girisYap, demoGiris } = useApp();
  const nav = useNavigate();
  const [eposta, setE] = useState('');
  const [sifre, setS] = useState('');
  const [acik, setAcik] = useState(true);
  const [hata, setHata] = useState('');
  const [unuttum, setUnuttum] = useState(false);
  const [bekle, setBekle] = useState(false);

  const gonder = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(eposta.trim())) return setHata('Geçerli bir e-posta adresi yazın.');
    if (sifre.length < 8) return setHata('Şifre en az 8 karakter olmalı.');
    setBekle(true);
    const h = await girisYap(eposta.trim(), sifre);
    setBekle(false);
    setS('');
    if (h) return setHata(h);
    nav('/', { replace: true });
  };

  return (
    <main className="login">
      <div className="login-card">
        <div className="brand-plate"><img src={MARKA.logo} alt="" width={900} height={579} /></div>
        <h1 className="sr-only">{uygulamaAdi} – {slogan}</h1>
        <p className="muted" style={{ margin: '0 0 6px', textAlign: 'center' }}>{isletmeAdi}</p>
        <form className="form" onSubmit={gonder} noValidate>
          <div className="field"><label htmlFor="lg_mail">E-posta</label><input className="inp" id="lg_mail" type="email" autoComplete="username" inputMode="email" placeholder="ornek@eposta.com" value={eposta} onChange={(e) => { setE(e.target.value); setHata(''); }} /></div>
          <div className="field"><label htmlFor="lg_pass">Şifre</label><input className="inp" id="lg_pass" type="password" autoComplete="current-password" value={sifre} onChange={(e) => { setS(e.target.value); setHata(''); }} />
            {hata && <span className="err" role="alert">{hata}</span>}</div>
          <label className="toggle" style={{ minHeight: 44 }}><span>Bu cihazda oturumum açık kalsın</span><button type="button" className="switch" role="switch" aria-checked={acik} onClick={() => setAcik(!acik)} /></label>
          <button className="btn block primary" type="submit" disabled={bekle}><LogIn aria-hidden />{bekle ? 'Giriş yapılıyor…' : 'Giriş yap'}</button>
          <button className="linkbtn" type="button" style={{ alignSelf: 'center' }} onClick={() => setUnuttum(true)}>Şifremi unuttum</button>
        </form>
        {demoMode && <>
          <div className="login-or"><span>veya</span></div>
          <button className="btn block" onClick={() => { demoGiris(); nav('/', { replace: true }); }}><Eye aria-hidden />Örnek verilerle incele</button>
          <div className="note" style={{ marginTop: 14 }}><Info aria-hidden /><div><b>Deneme modu:</b> sunucu henüz bağlanmadı. Yazdığınız e-posta ve şifre hiçbir yere gönderilmez ve saklanmaz. Hesapları işletme sahibi Ayarlar &gt; Kullanıcılar'dan açar; dışarıdan kayıt olunmaz.</div></div>
        </>}
      </div>
      <BottomSheet open={unuttum} title="Şifremi unuttum" onClose={() => setUnuttum(false)}>
        <p style={{ marginTop: 0 }}>E-posta adresinize tek kullanımlık şifre yenileme bağlantısı gönderilir; bağlantı 1 saat geçerlidir. {demoMode ? 'Deneme modunda e-posta gönderilmez.' : ''}</p>
        <button className="btn block primary" onClick={() => setUnuttum(false)}>Anladım</button>
      </BottomSheet>
    </main>
  );
}
