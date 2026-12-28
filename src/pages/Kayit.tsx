import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Info, MailCheck, UserPlus } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { demoMode } from '../lib/supabase';
import { GirisCercevesi } from '../components/GirisCercevesi';
import { bekleyenDavet } from '../lib/karsilama';
import { SifreGirdisi } from '../components/SifreAlani';

/** E-postayla kendi kendine kayıt (Bölüm 39.2, Sürüm 3.10). Onaydan sonra ilk girişte kişi kendi işletmesini kurar. */
export function Kayit() {
  const { kayitOl } = useApp();
  const koop = useSearchParams()[0].get('tur') === 'kooperatif';
  const [adSoyad, setAd] = useState('');
  const [eposta, setE] = useState('');
  const [s1, setS1] = useState('');
  const [s2, setS2] = useState('');
  // Sürüm 4.40: bütün hatalar bir arada gösterilir (önceden tek tek çıkıyordu)
  const [hatalar, setHatalar] = useState<Record<string, string>>({});
  const [bekle, setBekle] = useState(false);
  const [gonderildi, setGonderildi] = useState('');
  const [onay, setOnay] = useState(false);
  const davet = bekleyenDavet();

  const gonder = async (e: FormEvent) => {
    e.preventDefault();
    const ep = eposta.trim();
    const h: Record<string, string> = {};
    if (adSoyad.trim().length < 3) h.ad = 'Adınızı ve soyadınızı yazın.';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(ep)) h.eposta = 'Geçerli bir e-posta adresi yazın.';
    if (s1.length < 8) h.s1 = 'Şifre en az 8 karakter olmalı.';
    else if (!/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(s1) || !/\d/.test(s1)) h.s1 = 'Şifrede en az bir harf ve bir rakam olmalı.';
    if (!h.s1 && s1 !== s2) h.s2 = 'İki şifre aynı değil.';
    if (!onay) h.onay = 'Devam etmek için kullanım koşullarını onaylayın.';
    setHatalar(h);
    if (Object.keys(h).length) { setTimeout(() => document.querySelector<HTMLElement>('.login-card [aria-invalid="true"]')?.focus(), 0); return; }
    setBekle(true);
    const hk = await kayitOl(adSoyad, ep, s1, koop);
    setBekle(false);
    setS1(''); setS2('');
    if (hk) return setHatalar({ genel: hk });
    setGonderildi(ep);
  };
  const hataGoster = (alan: string) => hatalar[alan] && <span className="err" role="alert">{hatalar[alan]}</span>;
  const temizle = (alan: string) => setHatalar((h) => { if (!h[alan] && !h.genel) return h; const y = { ...h }; delete y[alan]; delete y.genel; return y; });
  const degis = (alan: string, f: (v: string) => void) => (e: { target: { value: string } }) => { f(e.target.value); temizle(alan); };

  return (
    <GirisCercevesi>
        {gonderildi ? (
          <div className="form" role="status">
            <h1 className="kurulum-baslik" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><MailCheck aria-hidden />E-postanızı onaylayın</h1>
            <p style={{ margin: 0 }}><b>{gonderildi}</b> adresine bir onay bağlantısı gönderdik. Bağlantıya dokununca hesabınız açılır ve {koop ? 'kooperatif panelinize girersiniz' : 'işletmenizi kurmaya başlarsınız'}.</p>
            <p className="muted" style={{ margin: 0 }}>E-posta birkaç dakikada gelmezse gereksiz (spam) klasörüne bakın. Bu adres zaten kayıtlıysa giriş ekranından girin ya da "Şifremi unuttum"u kullanın.</p>
            <Link className="btn block primary" to="/giris">Giriş ekranına dön</Link>
          </div>
        ) : (
          <form className="form" onSubmit={gonder} noValidate>
            <h1 className="kurulum-baslik" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><UserPlus aria-hidden />{koop ? 'Kooperatif hesabı oluştur' : 'Hesap oluştur'}</h1>
            <p className="muted" style={{ margin: 0 }}>{koop ? 'Kooperatif yöneticisiyseniz hesabınızı açın. Süt toplayıcılarınızın hesabını sonra siz açarsınız.' : 'İşletme sahibiyseniz kendi hesabınızı açın. Personel hesaplarını işletme sahibi açar.'}</p>
            {davet && !koop && <p className="agv-not"><b>Davet kodunuz: {davet}.</b> Çiftliğinizi kurarken hazır gelecek.</p>}
            <div className="field"><label htmlFor="ky_ad">Adınız soyadınız</label><input className="inp" id="ky_ad" autoComplete="name" value={adSoyad} onChange={degis('ad', setAd)} aria-invalid={!!hatalar.ad || undefined} data-autofocus />{hataGoster('ad')}</div>
            <div className="field"><label htmlFor="ky_ep">E-posta</label><input className="inp" id="ky_ep" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} placeholder="ornek@eposta.com" value={eposta} onChange={degis('eposta', setE)} aria-invalid={!!hatalar.eposta || undefined} />{hataGoster('eposta')}</div>
            <div className="field"><label htmlFor="ky_s1">Şifre</label><SifreGirdisi id="ky_s1" autoComplete="new-password" value={s1} onChange={degis('s1', setS1)} invalid={!!hatalar.s1} /><span className="hint">En az 8 karakter; harf ve rakam içersin.</span>{hataGoster('s1')}</div>
            <div className="field"><label htmlFor="ky_s2">Şifre (tekrar)</label><SifreGirdisi id="ky_s2" autoComplete="new-password" value={s2} onChange={degis('s2', setS2)} invalid={!!hatalar.s2} />{hataGoster('s2')}</div>
            <label className="onay-kutu"><input type="checkbox" checked={onay} onChange={(e) => { setOnay(e.target.checked); temizle('onay'); }} />
              <span><Link to="/kosullar" target="_blank">Kullanım Koşulları</Link>'nı okudum ve kabul ediyorum. Kişisel verilerimin <Link to="/kvkk" target="_blank">Aydınlatma Metni</Link>'nde anlatıldığı şekilde işleneceği konusunda bilgilendirildim.</span></label>
            {hataGoster('onay')}
            {hataGoster('genel')}
            {demoMode && <div className="note"><Info aria-hidden /><div><b>Deneme modu:</b> sunucu bağlı olmadığı için hesap açılmaz; bilgileriniz hiçbir yere gönderilmez.</div></div>}
            <button className="btn block primary" type="submit" disabled={bekle}><UserPlus aria-hidden />{bekle ? 'Gönderiliyor…' : 'Hesap oluştur'}</button>
            <Link className="linkbtn" to="/giris" style={{ alignSelf: 'center', display: 'inline-flex', gap: 6, alignItems: 'center' }}><ArrowLeft aria-hidden />Hesabım var, giriş yap</Link>
          </form>
        )}
    </GirisCercevesi>
  );
}
