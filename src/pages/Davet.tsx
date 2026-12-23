/**
 * Davet kodu (/davet). Bugün yalnız kooperatifin üreticiye verdiği kod vardır; bu kod çalışan yetkisi vermez.
 * Giriş yapmamış kişide kod bu cihazda bekletilir; giriş veya kurulumdan sonra kişi onaylayınca bağlanır. Kodun geçerli olduğunu yalnız sunucu söyler.
 */
import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, CircleCheck, Link2 } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { GirisCercevesi } from '../components/GirisCercevesi';
import { MetinAlani } from '../components/form';
import { SayfaIskeleti } from '../components/SayfaIskeleti';
import { ciftlikDurumu, koopBaglan, type CiftlikDurumu } from '../data/koopCiftci';
import { davetKoduDuzelt } from '../domain/kooperatif';
import { bekleyenDavet, davetBeklet, davetUnut } from '../lib/karsilama';
import { urunSecimiYaz } from '../lib/urunSecim';

const HATA = 'Davet kodu 6 karakterdir (ör. K7M-4PX).';
export default function Davet() {
  const { oturum, oturumHazir, sifreGerekli } = useApp();
  const nav = useNavigate();
  const [kod, setKod] = useState(() => bekleyenDavet() ?? '');
  const [adim, setAdim] = useState<'kod' | 'onay' | 'bitti'>(() => (bekleyenDavet() ? 'onay' : 'kod'));
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const [koop, setKoop] = useState('');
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

  const incele = (e: FormEvent) => {
    e.preventDefault();
    const k = davetKoduDuzelt(kod);
    if (!k) return setHata(HATA);
    setKod(k); setHata(''); davetBeklet(k); setAdim('onay');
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

  if (adim === 'kod') return (
    <GirisCercevesi urun="coop">
      <h1>Davet kodunuzu yazın</h1>
      <p className="agv-acikla">Bu kod, süt veren üreticinin çiftliğini kooperatifteki üye kaydına bağlar.</p>
      <form className="form" onSubmit={incele} noValidate>
        <MetinAlani etiket="Davet kodu" deger={kod} onChange={(v) => { setKod(v.toUpperCase()); setHata(''); }} hata={hata} yerTutucu="K7M-4PX" />
        <button className="agv-dugme genis" type="submit">Devam et<ArrowRight aria-hidden /></button>
      </form>
      <dl className="agv-soru">
        <dt>Ne işe yarar?</dt><dd>Kooperatifin sizden aldığı süt kendi uygulamanızda görünür.</dd>
        <dt>Kimden alınır?</dt><dd>Süt verdiğiniz kooperatifin yöneticisinden. Kod size özeldir ve 30 gün geçerlidir.</dd>
        <dt>Kodunuz yok mu?</dt><dd><Link to={girisli ? '/' : '/kayit'}>{girisli ? 'Çiftliğinize dönün' : 'Çiftliğinizi kurun'}</Link>, kooperatife sonra bağlanın.</dd>
        <dt>Süt mü topluyorsunuz?</dt><dd>Bu kod sizin için değil. <Link to="/giris?calisan=kooperatif">Yöneticinizin açtığı hesapla girin</Link>.</dd>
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
