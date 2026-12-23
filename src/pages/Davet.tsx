/**
 * Davet kodu (/davet). İki tür kod aynı kutuya yazılır: 6 karakter üreticinin çiftliğini kooperatife bağlar, 8 karakter süt toplayıcının hesabını açar.
 * Giriş yapmamış kişide üretici kodu bu cihazda bekletilir (sütçü kodu saklanmaz); giriş veya kurulumdan sonra kişi onaylayınca bağlanır. Kodun geçerli olduğunu yalnız sunucu söyler.
 */
import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, CircleCheck, Link2 } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { GirisCercevesi } from '../components/GirisCercevesi';
import { MetinAlani } from '../components/form';
import { SutcuKayit } from '../components/SutcuKayit';
import { SayfaIskeleti } from '../components/SayfaIskeleti';
import { ciftlikDurumu, koopBaglan, type CiftlikDurumu } from '../data/koopCiftci';
import { sutcuDavetBak } from '../data/sutcuDavet';
import { DAVET_KOD_HATA, davetKoduCoz } from '../domain/kooperatif';
import { bekleyenDavet, davetBeklet, davetUnut } from '../lib/karsilama';
import { urunSecimiYaz } from '../lib/urunSecim';

export default function Davet() {
  const { oturum, oturumHazir, sifreGerekli, cikisYap } = useApp();
  const nav = useNavigate();
  const [kod, setKod] = useState(() => bekleyenDavet() ?? '');
  const [adim, setAdim] = useState<'kod' | 'onay' | 'bitti' | 'sutcu' | 'cikis'>(() => (bekleyenDavet() ? 'onay' : 'kod'));
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const [koop, setKoop] = useState('');
  const [sutcu, setSutcu] = useState({ kooperatif: '', ad: '' });
  const [ciftlik, setCiftlik] = useState<CiftlikDurumu | null>(null);
  const uid = oturum?.id, demo = !!oturum?.demo, girisli = !!oturum;
  useEffect(() => {
    if (!girisli) { setCiftlik(null); return; }
    let iptal = false;
    void ciftlikDurumu(uid, demo).then((c) => { if (!iptal) setCiftlik(c); });
    return () => { iptal = true; };
  }, [girisli, uid, demo]);
  if (!oturumHazir) return <SayfaIskeleti kabuk={false} />;
  if (sifreGerekli) return <Navigate to="/sifre-belirle" replace />;

  const sutcuBak = async (k: string) => {
    setBekle(true); const r = await sutcuDavetBak(k); setBekle(false);
    if ('hata' in r) { setAdim('kod'); return setHata(r.hata); }
    setSutcu(r); setAdim('sutcu');
  };
  const incele = (e: FormEvent) => {
    e.preventDefault();
    if (bekle) return;
    const k = davetKoduCoz(kod);
    if (!k) return setHata(DAVET_KOD_HATA);
    setKod(k.kod); setHata('');
    if (k.tur === 'uretici') { davetBeklet(k.kod); return setAdim('onay'); }
    if (girisli) return setAdim('cikis'); // sütçünün hesabı ayrıdır; açık hesaba eklenmez
    void sutcuBak(k.kod);
  };
  const baglan = async () => {
    if (bekle) return;
    setBekle(true); const r = await koopBaglan(kod, demo); setBekle(false);
    if (r.hata) return setHata(r.hata);
    davetUnut(); setKoop(r.kooperatif ?? ''); setAdim('bitti');
  };
  const vazgec = () => { davetUnut(); setKod(''); setHata(''); setAdim('kod'); };
  const ciftligeGit = () => { urunSecimiYaz(true); nav('/', { replace: true }); };

  if (adim === 'bitti') return (
    <GirisCercevesi urun="coop" geri="/">
      <div role="status"><h1 className="agv-tamam"><CircleCheck aria-hidden />Kooperatife bağlandınız</h1>
        <p className="agv-acikla">{koop ? <><b>{koop}</b> sizin için süt girdikçe çiftliğinizin Süt sayfasında görünür.</> : 'Kooperatifin sizin için girdiği süt, Süt sayfasında görünür.'}</p></div>
      <button type="button" className="agv-dugme genis" onClick={ciftligeGit}>Çiftliğime git<ArrowRight aria-hidden /></button>
    </GirisCercevesi>);

  if (adim === 'sutcu') return <GirisCercevesi urun="milk"><SutcuKayit kod={kod} {...sutcu} vazgec={vazgec} /></GirisCercevesi>;

  if (adim === 'cikis') return (
    <GirisCercevesi urun="milk">
      <h1>Bu kod sütçü hesabı açar</h1>
      <p className="agv-acikla">{girisli ? 'Şu an başka bir hesaptasınız. Sütçü hesabı ayrıdır; açmak için önce bu hesaptan çıkın. Buradaki kayıtlarınız silinmez.' : 'Çıkış yaptınız. Sütçü hesabınızı şimdi açabilirsiniz.'}</p>
      {girisli ? <button type="button" className="agv-dugme genis" onClick={() => cikisYap()}>Bu hesaptan çık</button>
        : <button type="button" className="agv-dugme genis" disabled={bekle} onClick={() => void sutcuBak(kod)}>{bekle ? 'Kod kontrol ediliyor…' : 'Devam et'}<ArrowRight aria-hidden /></button>}
      <button type="button" className="agv-dugme genis ikinci" onClick={vazgec}>Kodu değiştir</button>
    </GirisCercevesi>);

  if (adim === 'kod') return (
    <GirisCercevesi urun="coop">
      <h1>Davet kodunuzu yazın</h1>
      <p className="agv-acikla">Kooperatif yöneticinizin gönderdiği kodu yazın. Üretici mi sütçü mü olduğunuzu koddan anlarız.</p>
      <form className="form" onSubmit={incele} noValidate>
        <MetinAlani etiket="Davet kodu" deger={kod} onChange={(v) => { setKod(v.toUpperCase()); setHata(''); }} hata={hata} yerTutucu="K7M-4PX" />
        <button className="agv-dugme genis" type="submit" disabled={bekle}>{bekle ? 'Kod kontrol ediliyor…' : 'Devam et'}<ArrowRight aria-hidden /></button>
      </form>
      <dl className="agv-soru">
        <dt>Süt veriyorsanız</dt><dd>Kod çiftliğinizi kooperatife bağlar. Sizden alınan süt kendi uygulamanızda görünür. 30 gün geçerlidir.</dd>
        <dt>Süt topluyorsanız</dt><dd>Kod sütçü hesabınızı açar; şifrenizi siz belirlersiniz. 3 gün geçerlidir. Hesabınız varsa <Link to="/giris?calisan=kooperatif">giriş yapın</Link>.</dd>
        <dt>Kimden alınır?</dt><dd>Kooperatifinizin yöneticisinden. Kod size özeldir, kimseyle paylaşmayın.</dd>
        <dt>Kodunuz yok mu?</dt><dd><Link to={girisli ? '/' : '/kayit'}>{girisli ? 'Çiftliğinize dönün' : 'Çiftliğinizi kurun'}</Link>, kooperatife sonra bağlanın.</dd>
      </dl>
    </GirisCercevesi>);

  return (
    <GirisCercevesi urun="coop" geri={girisli ? '/hub' : undefined}>
      <h1>Kooperatife bağlanma</h1>
      <p className="agv-kod"><Link2 aria-hidden /><b>{kod}</b><button type="button" className="linkbtn" onClick={vazgec}>Kodu değiştir</button></p>
      <ul className="agv-madde">
        <li>Kooperatifin sizin için girdiği süt uygulamanızda görünür.</li>
        <li>Kooperatif hayvan ve para kayıtlarınızı göremez.</li>
        <li>Tank doluluğunuz siz açmadıkça paylaşılmaz.</li>
      </ul>
      {!girisli ? <>
        <p className="agv-acikla">Kodunuzu sakladık. Devam etmek için hesabınıza girin veya yeni hesap açın.</p>
        <Link className="agv-dugme genis" to="/giris">Hesabım var, giriş yap</Link>
        <Link className="agv-dugme genis ikinci" to="/kayit">Yeni hesap aç</Link></>
      : !ciftlik ? <p className="agv-acikla" role="status">Çiftliğiniz kontrol ediliyor…</p>
      : ciftlik.durum === 'yok' ? <><p className="agv-acikla">Bağlamak için önce çiftliğinizi kurun. Kodunuz kurulumda hazır gelir.</p>
        <button type="button" className="agv-dugme genis" onClick={ciftligeGit}>Çiftliğimi kur<ArrowRight aria-hidden /></button></>
      : ciftlik.durum === 'personel' ? <p className="agv-not">Kooperatife bağlanmayı çiftlik sahibi yapar. Bu hesap <b>{ciftlik.ad}</b> işletmesinde personel.</p>
      : ciftlik.durum !== 'sahip' ? <p className="agv-not" role="alert">Çiftliğiniz kontrol edilemedi. İnternet bağlantınıza bakıp sayfayı yenileyin.</p>
      : <button type="button" className="agv-dugme genis" disabled={bekle} onClick={() => void baglan()}>{bekle ? 'Bağlanıyor…' : `${ciftlik.ad} çiftliğini bağla`}</button>}
      {hata && <p className="err" role="alert">{hata}</p>}
    </GirisCercevesi>
  );
}
