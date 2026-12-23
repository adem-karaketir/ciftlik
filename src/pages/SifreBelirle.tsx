import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, KeyRound } from 'lucide-react';
import { gorunenHesap, MARKA, useApp } from '../state/AppContext';

const GELIS_BAG = typeof window !== 'undefined' && /type=(invite|recovery)/.test(window.location.hash + window.location.search);

/** Davet veya şifre sıfırlama bağlantısından gelen kullanıcı yeni şifresini belirler (Bölüm 39.2). */
export function SifreBelirle() {
  const { sifreBelirle, oturum, gelis, toast } = useApp();
  const nav = useNavigate();
  const [s1, setS1] = useState('');
  const [s2, setS2] = useState('');
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const gonder = async (e: FormEvent) => {
    e.preventDefault();
    if (s1.length < 8) return setHata('Şifre en az 8 karakter olmalı.');
    if (!/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(s1) || !/\d/.test(s1)) return setHata('Şifrede en az bir harf ve bir rakam olmalı.');
    if (s1 !== s2) return setHata('İki şifre aynı değil.');
    setBekle(true);
    const h = await sifreBelirle(s1);
    setBekle(false);
    if (h) return setHata(h);
    toast('Şifreniz kaydedildi');
    nav('/', { replace: true });
  };
  return (
    <main className="login">
      <div className="login-card">
        <div className="brand-plate"><img src={MARKA.logo} alt="" width={900} height={579} /></div>
        <h1 style={{ fontSize: 22, display: 'flex', gap: 8, alignItems: 'center' }}><KeyRound aria-hidden />Yeni şifre belirleyin</h1>
        {gelis === 'gecersiz' ? (
          <>
            <p className="muted" role="alert">Bağlantı doğrulanamadı. Süresi dolmuş, daha önce kullanılmış ya da internet kesilmiş olabilir. Giriş ekranından "Şifremi unuttum" ile yeni bağlantı isteyin.</p>
            <button className="btn block primary" type="button" onClick={() => window.location.replace('/giris')}>Giriş ekranına dön</button>
          </>
        ) : !oturum || gelis === 'bekliyor' ? (
          <p className="muted">Bağlantı doğrulanıyor… Bu yazı kaybolmazsa bağlantının süresi dolmuş olabilir; giriş ekranından "Şifremi unuttum" ile yeni bağlantı isteyin.</p>
        ) : (
          <form className="form" onSubmit={gonder} noValidate>
            <p className="muted" style={{ margin: 0 }}>{gorunenHesap(oturum.eposta)}{!GELIS_BAG && <><br />Size verilen geçici şifre yerine yalnız sizin bildiğiniz bir şifre belirleyin.</>}</p>
            <div className="field"><label htmlFor="s1">Yeni şifre</label><input className="inp" id="s1" type="password" autoComplete="new-password" value={s1} onChange={(e) => { setS1(e.target.value); setHata(''); }} /><span className="hint">En az 8 karakter; harf ve rakam içersin.</span></div>
            <div className="field"><label htmlFor="s2">Yeni şifre (tekrar)</label><input className="inp" id="s2" type="password" autoComplete="new-password" value={s2} onChange={(e) => { setS2(e.target.value); setHata(''); }} />{hata && <span className="err" role="alert">{hata}</span>}</div>
            <button className="btn block primary" type="submit" disabled={bekle}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : 'Şifreyi kaydet'}</button>
          </form>
        )}
      </div>
    </main>
  );
}
