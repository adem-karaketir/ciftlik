/**
 * İlk kez gelen kişinin gördüğü sayfalar: tanıtım (/hosgeldiniz), "ne için kullanacaksınız?" (/basla) ve ürün sayfası (/urun/:id).
 * Buradaki seçim yalnız yönlendirir, yetki vermez. Hazır olmayan üründe (Vet, Sense) hesap açtırılmaz.
 */
import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Building2, ChevronLeft, ChevronRight, Eye, Handshake, Ticket, Truck, UserRound } from 'lucide-react';
import { InekIkon } from '../components/InekIkon';
import { Foto } from '../components/Foto';
import { GirisCercevesi, GirisUst, Secenek } from '../components/GirisCercevesi';
import { useOrnekAc } from '../components/useOrnekAc';
import { WhatsappDestek } from '../components/WhatsappDestek';
import { URUNLER, type UrunId } from '../components/urunler';
import { useDestek } from '../lib/destek';
import { karsilamaIsaretle } from '../lib/karsilama';
import type { OrnekHedef } from '../lib/supabase';

const KAPAK: { foto: string; tek?: true; etiket: string; a: string; b: string; ne: string; dugme: string; yol: string }[] = [
  { foto: 'hava-gunes', etiket: 'Agrovia', a: 'Çiftliğiniz ve kooperatifiniz,', b: 'tek bir yerde.', ne: 'Sürünüzü, sütünüzü ve giderlerinizi kaydedin; kooperatifinizle aynı bilgiyi görün.', dugme: 'Hesap aç', yol: '/basla' },
  { foto: 'giris', etiket: 'Agrovia Farm', a: 'Sürünüzün kaydı,', b: 'her an yanınızda.', ne: 'Sağım, yem, sağlık ve gebelik. Her hayvanın geçmişi tek ekranda.', dugme: 'Çiftliğimi kur', yol: '/kayit' },
  { foto: 'hub-milk', tek: true, etiket: 'Agrovia Coop ve Milk', a: 'Üreticiden tanka,', b: 'birlikte takip edin.', ne: 'Sütçünün aldığı süt, kooperatifte üyenin hesabında görünür.', dugme: 'Kooperatif için', yol: '/urun/coop' },
];

export default function Karsilama() {
  const [i, setI] = useState(0);
  const { ac, hata } = useOrnekAc();
  const beta = useDestek().beta === true;
  useEffect(() => { karsilamaIsaretle(); }, []);
  const k = KAPAK[i], git = (y: number) => setI((i + y + KAPAK.length) % KAPAK.length);
  return (
    <div className="agv">
      <GirisUst />
      <main id="main">
        <section className="agv-kahraman" aria-label="Tanıtım">
          {k.tek ? <img src={`/foto/${k.foto}.webp`} alt="" /> : <Foto key={k.foto} ad={k.foto} oncelikli />}
          <div aria-live="polite">
            <span className="agv-etiket">{k.etiket}</span>
            <h1>{k.a}<em>{k.b}</em></h1>
            <p>{k.ne}</p>
          </div>
          <div className="agv-sira">
            <Link className="agv-dugme acik" to={k.yol}>{k.dugme}<ArrowRight aria-hidden /></Link>
            <button type="button" className="agv-dugme cam" onClick={() => ac('/')}><Eye aria-hidden />Örnek verilerle incele</button>
          </div>
          {beta && <p className="agv-beta">Deneme döneminde bütün özellikler ücretsiz.</p>}
          {hata && <p role="alert" className="agv-beta">{hata}</p>}
          <div className="agv-gec"><span>{i + 1} / {KAPAK.length}</span>
            <button type="button" aria-label="Önceki tanıtım" onClick={() => git(-1)}><ChevronLeft aria-hidden /></button>
            <button type="button" aria-label="Sonraki tanıtım" onClick={() => git(1)}><ChevronRight aria-hidden /></button></div>
        </section>
        <div className="agv-baslik"><h2>Agrovia ürünleri</h2><Link to="/basla">Hangisi bana uygun?<ChevronRight aria-hidden /></Link></div>
        <div className="agv-urunler">
          {URUNLER.map(({ id, ad, alt, ne, I, foto, yakinda }) => (
            <Link key={id} to={'/urun/' + id} className={`agv-urun u-${id}`}>
              <span className="agv-urun-foto"><img src={`/foto/${foto}.webp`} alt="" /><span className="agv-simge"><I aria-hidden /></span></span>
              <span className="agv-urun-yazi"><b>{ad}</b><strong>{alt}</strong><small>{ne}</small>{yakinda && <span className="agv-yakinda">Yakında</span>}</span>
              <ArrowUpRight aria-hidden className="agv-urun-ok" />
            </Link>))}
        </div>
      </main>
      <footer className="agv-alt"><WhatsappDestek ince metin="Merhaba, Agrovia hakkında bilgi almak istiyorum." /><span><Link to="/kvkk">Aydınlatma Metni</Link> <Link to="/kosullar">Kullanım Koşulları</Link></span></footer>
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
        <Secenek I={Building2} ad="Kooperatifimi yönetmek" ne="Yeni kooperatif için bizimle görüşürsünüz." to="/urun/coop" />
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
    madde: ['Günün üyelerini sırayla görün.', 'Aldığınız litreyi yerinde yazın.', 'İnternet yokken de kaydedin; bağlantı gelince gönderilir.'] },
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
      <Link className="agv-dugme genis" to="/hosgeldiniz">Ürünlere dön</Link>
    </GirisCercevesi>);
  return (
    <GirisCercevesi urun={u.id}>
      <h1>{t.baslik}</h1>
      <ul className="agv-madde">{t.madde.map((m) => <li key={m}>{m}</li>)}</ul>
      {u.id === 'farm' && <Link className="agv-dugme genis" to="/kayit">Çiftliğimi kur<ArrowRight aria-hidden /></Link>}
      {u.id === 'coop' && <><p className="agv-not"><b>Kooperatif hesabını biz açarız.</b> Kooperatifinizin adını, ilini ve yaklaşık üye sayısını yazın; görüştükten sonra yönetici hesabınız açılır.</p>
        {wa ? <WhatsappDestek metin="Merhaba, kooperatifimiz için Agrovia hesabı açtırmak istiyorum. Kooperatifin adı: , ili ve ilçesi: , yaklaşık üye sayısı: " />
          : <p className="agv-acikla">Başvuru hattı şu an kapalı. Örnek kooperatifi yine de gezebilirsiniz.</p>}</>}
      {u.id === 'milk' && <><p className="agv-not">Hesabınızı kooperatif yöneticinizin verdiği davet koduyla açarsınız. Kodunuz yoksa yöneticinizden isteyin.</p>
        <Link className="agv-dugme genis" to="/davet">Davet kodumu yaz<ArrowRight aria-hidden /></Link>
        <Link className="agv-dugme genis ikinci" to="/giris?calisan=kooperatif">Hesabım var, giriş yap</Link></>}
      <button type="button" className="agv-dugme genis ikinci" onClick={() => ac(t.ornek)}><Eye aria-hidden />{t.ornekAd}</button>
      {hata && <p role="alert" className="err">{hata}</p>}
      <p className="agv-son">{u.id === 'coop' ? <>Süt veren üretici misiniz? <Link to="/davet">Davet kodunuzu yazın</Link></> : <>Hesabınız var mı? <Link to="/giris">Giriş yapın</Link></>}</p>
    </GirisCercevesi>
  );
}
