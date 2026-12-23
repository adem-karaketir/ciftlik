/** Davet koduyla gelen süt toplayıcının hesabı: kullanıcı adı ve kendi şifresi. Görevi ve kooperatifi koddan gelir; burada seçilemez. */
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Truck } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { sutcuDavetKullan } from '../data/sutcuDavet';
import { KADI, kadiOner, sifreUygun } from '../lib/hesapAdi';
import { supabase } from '../lib/supabase';
import { MetinAlani } from './form';
import { SifreGirdisi } from './SifreAlani';

export function SutcuKayit({ kod, ad, kooperatif, vazgec }: { kod: string; ad: string; kooperatif: string; vazgec: () => void }) {
  const { girisYap } = useApp();
  const nav = useNavigate();
  const [kadi, setKadi] = useState(() => kadiOner(ad));
  const [s1, setS1] = useState('');
  const [s2, setS2] = useState('');
  const [h, setH] = useState<{ alan: 'kadi' | 'sifre' | 'tekrar' | 'genel'; m: string } | null>(null);
  const [bekle, setBekle] = useState(false);
  const [girisle, setGirisle] = useState(false);
  const gonder = async (e: FormEvent) => {
    e.preventDefault();
    if (bekle) return;
    if (!KADI.test(kadi)) return setH({ alan: 'kadi', m: '3–30 karakter; küçük harf, rakam, nokta, alt çizgi. Harf veya rakamla başlamalı.' });
    if (!sifreUygun(s1)) return setH({ alan: 'sifre', m: 'En az 8 karakter olmalı; harf ve rakam içermeli.' });
    if (s1 !== s2) return setH({ alan: 'tekrar', m: 'İki şifre aynı değil.' });
    setBekle(true); setH(null);
    const r = await sutcuDavetKullan(kod, kadi, s1, ad);
    if (r.hata) {
      setBekle(false); setGirisle(!!r.belirsiz);
      return setH({ alan: /kullanıcı adı/i.test(r.hata) ? 'kadi' : 'genel', m: r.belirsiz ? 'Cevap gelmedi; hesabınız açılmış olabilir. İnternet gelince bu kullanıcı adı ve şifreyle girmeyi deneyin.' : r.hata });
    }
    // Süt toplayıcıda oturum, kendisi girişte açmadıkça cihazda kalıcı tutulmaz
    const g = await girisYap(kadi, s1, false);
    setBekle(false);
    if (g) { setGirisle(true); return setH({ alan: 'genel', m: 'Hesabınız açıldı ama giriş yapılamadı. Kullanıcı adınız ve şifrenizle girin.' }); }
    nav(supabase ? '/' : '/kooperatif?milk=1', { replace: true });
  };
  return <>
    <h1>Sütçü hesabınızı açın</h1>
    <p className="agv-kod"><Truck aria-hidden /><b>{ad}</b><button type="button" className="linkbtn" onClick={vazgec}>Kodu değiştir</button></p>
    <p className="agv-acikla"><b>{kooperatif}</b> için süt toplayacaksınız. Bu bilgiler size ait değilse devam etmeyin; yöneticinize haber verin.</p>
    <form className="form" onSubmit={gonder} noValidate>
      <MetinAlani etiket="Kullanıcı adı" deger={kadi} hata={h?.alan === 'kadi' ? h.m : undefined} ipucu="Girişte bunu yazacaksınız. Sonradan değişmez."
        onChange={(v) => { setKadi(v.toLocaleLowerCase('tr-TR').replace(/\s/g, '')); setH(null); }} />
      <div className="field"><label htmlFor="sk_1">Şifreniz</label><SifreGirdisi id="sk_1" autoComplete="new-password" value={s1} onChange={(e) => { setS1(e.target.value); setH(null); }} />
        {h?.alan === 'sifre' ? <span className="err" role="alert">{h.m}</span> : <span className="hint">En az 8 karakter; harf ve rakam içersin.</span>}</div>
      <div className="field"><label htmlFor="sk_2">Şifreniz (tekrar)</label><SifreGirdisi id="sk_2" autoComplete="new-password" value={s2} onChange={(e) => { setS2(e.target.value); setH(null); }} />
        {h?.alan === 'tekrar' && <span className="err" role="alert">{h.m}</span>}</div>
      {h?.alan === 'genel' && <p className="err" role="alert">{h.m}</p>}
      {girisle ? <Link className="agv-dugme genis" to="/giris?calisan=kooperatif">Giriş ekranına git<ArrowRight aria-hidden /></Link>
        : <button className="agv-dugme genis" type="submit" disabled={bekle}>{bekle ? 'Hesabınız açılıyor…' : <>Hesabımı aç<ArrowRight aria-hidden /></>}</button>}
    </form>
    <p className="agv-son">Kişisel verileriniz için <Link to="/kvkk">aydınlatma metnini</Link> okuyun.</p>
  </>;
}
