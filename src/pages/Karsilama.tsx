/**
 * İlk kez gelen kişinin gördüğü sayfalar: tanıtım (/hosgeldiniz), "ne için kullanacaksınız?" (/basla) ve ürün sayfası (/urun/:id).
 * Buradaki seçim yalnız yönlendirir, yetki vermez. Hazır olmayan üründe (Vet, Sense) hesap açtırılmaz.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, Navigate, useParams, useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, Eye, Handshake, Ticket, Truck, UserRound } from 'lucide-react';
import { InekIkon } from '../components/InekIkon';
import { GirisCercevesi, Secenek } from '../components/GirisCercevesi';
import { useOrnekAc } from '../components/useOrnekAc';
import { WhatsappDestek } from '../components/WhatsappDestek';
import { URUNLER, type UrunId } from '../components/urunler';
import { useDestek, waBag } from '../lib/destek';
import { karsilamaIsaretle } from '../lib/karsilama';
import { MARKA } from '../lib/marka';
import type { OrnekHedef } from '../lib/supabase';
import '../styles/karsilama.css';

const KOOP_METNI = 'Merhaba, kooperatifimiz için Agrovia hakkında bilgi almak istiyorum.';
const KOOP_KAYIT = '/kayit?tur=kooperatif';
type Kim = 'ciftlik' | 'koop' | 'davet' | 'calisan' | 'koopcalisan';
const KIMLER: { id: Kim; ad: string; ne: string; foto: string }[] = [
  { id: 'ciftlik', ad: 'Çiftliğim var', ne: 'Hesabınızı açar, hayvanlarınızı tek tek ya da e-Devlet listenizle eklersiniz.', foto: 'hub-farm' },
  { id: 'koop', ad: 'Kooperatif yönetiyorum', ne: 'Hesabınızı açıp paneli hemen gezersiniz. Süt alımına başlamadan önce vergi numaranızı kontrol ederiz.', foto: 'karsila-koop' },
  { id: 'davet', ad: 'Davet kodum var', ne: 'Kooperatife süt veriyorsanız ya da kooperatif için süt topluyorsanız kodu yöneticiniz verir.', foto: 'hub-milk' },
  { id: 'calisan', ad: 'Bir çiftlikte çalışıyorum', ne: 'Hesabınızı çiftlik sahibi açar. Size verdiği bilgilerle girersiniz.', foto: 'karsila-calisan' },
  { id: 'koopcalisan', ad: 'Kooperatifte çalışıyorum', ne: 'Hesabınız yoksa yöneticinizden davet kodu isteyin. Varsa kullanıcı adınız ve şifrenizle girin.', foto: 'hub-coop' },
];

/** Tanıtım (Sürüm 5.17): kişi kendisine uyanı seçer; açıklama, düğme ve fotoğraf seçime göre değişir. Giriş yapmış kişi burayı görmez (App.tsx); onun ürün ekranı Hub'dır. */
export default function Karsilama() {
  const [kim, setKim] = useState<Kim>('ciftlik');
  const [onceki, setOnceki] = useState<Kim | null>(null);
  const [hazir, setHazir] = useState(false); // öbür fotoğraflar, ilki açıldıktan sonra yüklenir
  const nav = useNavigate();
  const urunRef = useRef<HTMLElement>(null);
  const [urunler, setUrunler] = useState(() => window.location.hash === '#urunler');
  const { ac, hata } = useOrnekAc();
  const { beta, whatsapp } = useDestek();
  useEffect(() => { karsilamaIsaretle(); window.scrollTo(0, 0); }, []);
  useEffect(() => { if (urunler) urunRef.current?.scrollIntoView({ block: 'start' }); }, [urunler]);
  // Adrese yazılır ki ürün sayfasından geri dönünce liste açık kalsın
  const urunAc = () => { nav({ hash: urunler ? '' : 'urunler' }, { replace: true }); setUrunler(!urunler); };
  const sec = (k: Kim) => { setOnceki(kim); setKim(k); };
  const dugme: Record<Kim, ReactNode> = {
    ciftlik: <><Link className="krs-dugme" to="/kayit">Çiftliğimi kur</Link>{beta === true && <small>Deneme döneminde bütün özellikler ücretsiz.</small>}</>,
    koop: <><Link className="krs-dugme" to={KOOP_KAYIT}>Kooperatifimi kur</Link>{whatsapp && <a className="krs-bag" href={waBag(whatsapp, KOOP_METNI)} target="_blank" rel="noopener noreferrer">WhatsApp'tan sorun</a>}
      <button type="button" className="krs-bag" onClick={() => ac('/kooperatif')}>Örnek kooperatifi gez</button></>,
    davet: <Link className="krs-dugme" to="/davet">Kodumu yaz</Link>,
    calisan: <Link className="krs-dugme" to="/giris?calisan=ciftlik">Çalışan girişi</Link>,
    koopcalisan: <><Link className="krs-dugme" to="/davet">Kodumu yaz</Link><Link className="krs-dugme cizgi" to="/giris?calisan=kooperatif">Hesabım var, giriş yap</Link></>,
  };
  return (
    <div className="krs">
      <header className="krs-ust">
        <Link to="/hosgeldiniz" className="krs-marka"><img src={MARKA.amblem} alt="" width={40} height={40} />{MARKA.ad}</Link>
        <Link to="/giris" className="krs-giris">Giriş yap</Link>
      </header>
      <div className="krs-foto" aria-hidden="true">
        {KIMLER.map((k, i) => (i === 0 || hazir || k.id === kim) && (
          <img key={k.id} src={`/foto/${k.foto}.webp`} alt="" className={`f-${k.id}${k.id === kim ? ' yeni' : k.id === onceki ? ' eski' : ''}`} onLoad={i === 0 ? () => setHazir(true) : undefined} />))}
      </div>
      <main id="main">
        <h1>Agrovia'ya hoş geldiniz.</h1>
        <p id="krs-soru">Size uyanı seçin.</p>
        <div role="radiogroup" aria-labelledby="krs-soru">
          {KIMLER.map((k) => (
            <div key={k.id} className={kim === k.id ? 'krs-sec acik' : 'krs-sec'}>
              <label><input type="radio" name="kim" value={k.id} checked={kim === k.id} onChange={() => sec(k.id)} />{k.ad}</label>
              <div className="krs-ac"><div><p>{k.ne}</p><div className="krs-is">{dugme[k.id]}</div></div></div>
            </div>))}
        </div>
        <button type="button" className="krs-dugme cizgi" onClick={() => ac('/')}>Hesap açmadan örneği gez</button>
        {hata && <p role="alert" className="krs-hata">{hata}</p>}
        <section ref={urunRef} className="krs-urun">
          <button type="button" className="krs-bag" aria-expanded={urunler} onClick={urunAc}>{urunler ? 'Ürünleri gizle' : 'Bütün Agrovia ürünleri'}</button>
          {urunler && <div className="agv-liste">{URUNLER.map((u) => <Secenek key={u.id} I={u.I} ad={u.ad} ne={u.yakinda ? `Yakında. ${u.ne}` : u.ne} to={'/urun/' + u.id} />)}</div>}
        </section>
        <footer><WhatsappDestek ince metin="Merhaba, Agrovia hakkında bilgi almak istiyorum." /><Link to="/kvkk">Aydınlatma metni</Link><Link to="/kosullar">Kullanım koşulları</Link></footer>
      </main>
    </div>
  );
}

export function Basla() {
  return (
    <GirisCercevesi>
      <h1>Agrovia'yı ne için kullanacaksınız?</h1>
      <p className="agv-acikla">Bir alanla başlayın. Diğerlerini daha sonra ekleyebilirsiniz.</p>
      <div className="agv-liste">
        <Secenek I={InekIkon} ad="Çiftliğimi yönetmek" ne="Kendi hesabınızı açıp çiftliğinizi kurarsınız." to="/kayit" />
        <Secenek I={Building2} ad="Kooperatifimi yönetmek" ne="Hesabınızı açar, paneli hemen gezersiniz." to="/urun/coop" />
        <Secenek I={Handshake} ad="Süt verdiğim kooperatife bağlanmak" ne="Kooperatif yöneticinizin verdiği davet kodunu yazarsınız." to="/davet" />
        <Secenek I={Truck} ad="Kooperatif için süt toplamak" ne="Kooperatif yöneticinizin verdiği davet kodunu yazarsınız." to="/davet" />
        <Secenek I={UserRound} ad="Bir çiftlikte çalışmak" ne="Çiftlik sahibinin açtığı hesapla girersiniz." to="/giris?calisan=ciftlik" />
        <Secenek I={Ticket} ad="Davet kodum var" ne="Üretici ya da sütçü kodu olduğunu uygulama anlar." to="/davet" />
      </div>
      <p className="agv-son">Hesabınız var mı? <Link to="/giris">Giriş yapın</Link></p>
    </GirisCercevesi>
  );
}

const TANITIM: Partial<Record<UrunId, { baslik: string; madde: string[]; ornek: OrnekHedef; ornekAd: string }>> = {
  farm: { baslik: 'Çiftliğinizi telefondan yönetin', ornek: '/', ornekAd: 'Örnek çiftliği gez',
    madde: ['Günlük sütü hayvan hayvan veya tank olarak yazın.', 'Gebelik, doğum, aşı ve ilaç tarihlerini takip edin.', 'Yem stoğunu, gideri ve kooperatif hesabını görün.'] },
  coop: { baslik: 'Kooperatifinizi tek ekrandan yönetin', ornek: '/kooperatif', ornekAd: 'Örnek kooperatifi gez',
    madde: ['Üyeleri, süt alımını ve depoyu takip edin.', 'Avans, yem ve ödemeleri üyenin hesabında toplayın.', 'Sütçülerinize ayrı hesap açın; yalnız kendi üyelerini görsünler.'] },
  milk: { baslik: 'Süt toplarken telefondan kaydedin', ornek: '/kooperatif?milk=1', ornekAd: 'Örnek sütçü ekranını gez',
    madde: ['Günün üyelerini sırayla görün.', 'Aldığınız litreyi yerinde yazın.', 'Sabah ve akşam sütünü ayrı ayrı görün.'] },
};
export function UrunTanit() {
  const { id = '' } = useParams();
  const { ac, hata } = useOrnekAc();
  const wa = useDestek().whatsapp;
  const u = URUNLER.find((x) => x.id === id);
  if (!u) return <Navigate to="/hosgeldiniz" replace />;
  const t = TANITIM[u.id];
  if (!t) return (
    <GirisCercevesi urun={u.id}>
      <h1>{u.ad}</h1><p className="agv-acikla">{u.ne}.</p>
      <p className="agv-not"><b>Yakında.</b> Bu ürün henüz kullanıma açık değil ve kayıt alınmıyor.</p>
      <Link className="agv-dugme genis" to="/hosgeldiniz#urunler">Ürünlere dön</Link>
    </GirisCercevesi>);
  return (
    <GirisCercevesi urun={u.id}>
      <h1>{t.baslik}</h1>
      <ul className="agv-madde">{t.madde.map((m) => <li key={m}>{m}</li>)}</ul>
      {u.id === 'farm' && <Link className="agv-dugme genis" to="/kayit">Çiftliğimi kur<ArrowRight aria-hidden /></Link>}
      {u.id === 'coop' && <><p className="agv-not"><b>Paneliniz hemen açılır.</b> Süt alımına başlamadan önce kooperatifin vergi numarasını yazarsınız; kontrol edip onaylarız.</p>
        <Link className="agv-dugme genis" to={KOOP_KAYIT}>Kooperatifimi kur<ArrowRight aria-hidden /></Link>
        {wa && <WhatsappDestek metin={KOOP_METNI} />}</>}
      {u.id === 'milk' && <><p className="agv-not">Hesabınızı kooperatif yöneticinizin verdiği davet koduyla açarsınız. Kodunuz yoksa yöneticinizden isteyin.</p>
        <Link className="agv-dugme genis" to="/davet">Davet kodumu yaz<ArrowRight aria-hidden /></Link>
        <Link className="agv-dugme genis ikinci" to="/giris?calisan=kooperatif">Hesabım var, giriş yap</Link></>}
      <button type="button" className="agv-dugme genis ikinci" onClick={() => ac(t.ornek)}><Eye aria-hidden />{t.ornekAd}</button>
      {hata && <p role="alert" className="err">{hata}</p>}
      <p className="agv-son">{u.id === 'coop' ? <>Süt veren üretici misiniz? <Link to="/davet">Davet kodunuzu yazın</Link></> : <>Hesabınız var mı? <Link to="/giris">Giriş yapın</Link></>}</p>
    </GirisCercevesi>
  );
}
