import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Info, MailCheck, UserPlus } from 'lucide-react';
import { MARKA, useApp } from '../state/AppContext';
import { demoMode } from '../lib/supabase';
import { Foto } from '../components/Foto';

/** E-postayla kendi kendine kayıt (Bölüm 39.2, Sürüm 3.10). Onaydan sonra ilk girişte kişi kendi işletmesini kurar. */
export function Kayit() {
  const { kayitOl } = useApp();
  const [adSoyad, setAd] = useState('');
  const [eposta, setE] = useState('');
  const [s1, setS1] = useState('');
  const [s2, setS2] = useState('');
  const [hata, setHata] = useState<{ alan: string; m: string } | null>(null);
  const [bekle, setBekle] = useState(false);
  const [gonderildi, setGonderildi] = useState('');
  const [onay, setOnay] = useState(false);

  const gonder = async (e: FormEvent) => {
    e.preventDefault();
    const ep = eposta.trim();
    if (adSoyad.trim().length < 3) return setHata({ alan: 'ad', m: 'Adınızı ve soyadınızı yazın.' });
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(ep)) return setHata({ alan: 'eposta', m: 'Geçerli bir e-posta adresi yazın.' });
    if (s1.length < 8) return setHata({ alan: 's1', m: 'Şifre en az 8 karakter olmalı.' });
    if (!/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(s1) || !/\d/.test(s1)) return setHata({ alan: 's1', m: 'Şifrede en az bir harf ve bir rakam olmalı.' });
    if (s1 !== s2) return setHata({ alan: 's2', m: 'İki şifre aynı değil.' });
    if (!onay) return setHata({ alan: 'onay', m: 'Devam etmek için kullanım koşullarını onaylayın.' });
    setBekle(true);
    const h = await kayitOl(adSoyad, ep, s1);
    setBekle(false);
    setS1(''); setS2('');
    if (h) return setHata({ alan: 'genel', m: h });
    setGonderildi(ep);
  };
  const hataGoster = (alan: string) => hata?.alan === alan && <span className="err" role="alert">{hata.m}</span>;
  const degis = (f: (v: string) => void) => (e: { target: { value: string } }) => { f(e.target.value); setHata(null); };

  return (
    <main className="login giris-sahne">
      <Foto ad="giris" className="giris-foto" oncelikli />
      <div className="login-card">
        <div className="brand-plate"><img src={MARKA.logo} alt="" width={900} height={579} /></div>
        {gonderildi ? (
          <div className="form" role="status">
            <h1 className="kurulum-baslik" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><MailCheck aria-hidden />E-postanızı onaylayın</h1>
            <p style={{ margin: 0 }}><b>{gonderildi}</b> adresine bir onay bağlantısı gönderdik. Bağlantıya dokununca hesabınız açılır ve işletmenizi kurmaya başlarsınız.</p>
            <p className="muted" style={{ margin: 0 }}>E-posta birkaç dakikada gelmezse gereksiz (spam) klasörüne bakın. Bu adres zaten kayıtlıysa giriş ekranından girin ya da "Şifremi unuttum"u kullanın.</p>
            <Link className="btn block primary" to="/giris">Giriş ekranına dön</Link>
          </div>
        ) : (
          <form className="form" onSubmit={gonder} noValidate>
            <h1 className="kurulum-baslik" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><UserPlus aria-hidden />Hesap oluştur</h1>
            <p className="muted" style={{ margin: 0 }}>İşletme sahibiyseniz kendi hesabınızı açın. Personel hesaplarını işletme sahibi açar.</p>
            <div className="field"><label htmlFor="ky_ad">Adınız soyadınız</label><input className="inp" id="ky_ad" autoComplete="name" value={adSoyad} onChange={degis(setAd)} data-autofocus />{hataGoster('ad')}</div>
            <div className="field"><label htmlFor="ky_ep">E-posta</label><input className="inp" id="ky_ep" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} placeholder="ornek@eposta.com" value={eposta} onChange={degis(setE)} />{hataGoster('eposta')}</div>
            <div className="field"><label htmlFor="ky_s1">Şifre</label><input className="inp" id="ky_s1" type="password" autoComplete="new-password" value={s1} onChange={degis(setS1)} /><span className="hint">En az 8 karakter; harf ve rakam içersin.</span>{hataGoster('s1')}</div>
            <div className="field"><label htmlFor="ky_s2">Şifre (tekrar)</label><input className="inp" id="ky_s2" type="password" autoComplete="new-password" value={s2} onChange={degis(setS2)} />{hataGoster('s2')}</div>
            <label className="onay-kutu"><input type="checkbox" checked={onay} onChange={(e) => { setOnay(e.target.checked); setHata(null); }} />
              <span><Link to="/kosullar" target="_blank">Kullanım Koşulları</Link>'nı okudum ve kabul ediyorum. Kişisel verilerimin <Link to="/kvkk" target="_blank">Aydınlatma Metni</Link>'nde anlatıldığı şekilde işleneceği konusunda bilgilendirildim.</span></label>
            {hataGoster('onay')}
            {hata?.alan === 'genel' && <span className="err" role="alert">{hata.m}</span>}
            {demoMode && <div className="note"><Info aria-hidden /><div><b>Deneme modu:</b> sunucu bağlı olmadığı için hesap açılmaz; bilgileriniz hiçbir yere gönderilmez.</div></div>}
            <button className="btn block primary" type="submit" disabled={bekle}><UserPlus aria-hidden />{bekle ? 'Gönderiliyor…' : 'Hesap oluştur'}</button>
            <Link className="linkbtn" to="/giris" style={{ alignSelf: 'center', display: 'inline-flex', gap: 6, alignItems: 'center' }}><ArrowLeft aria-hidden />Hesabım var, giriş yap</Link>
          </form>
        )}
      </div>
    </main>
  );
}
