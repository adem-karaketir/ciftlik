/**
 * Agrovia Vet ve Agrovia Sense için "yakında" konsept sayfaları (/hub/vet, /hub/sense).
 * Yalnız fikir tanıtımıdır: kayıt okumaz, kayıt yazmaz, başvuru veya ödeme almaz. Örnek ekrandaki adlar uydurmadır;
 * ölçülmemiş doğruluk, pil ömrü, fiyat veya çıkış tarihi yazılmaz.
 */
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Activity, ArrowLeft, BellRing, CalendarCheck, ClipboardList, HeartPulse, MapPin, Radio, ShieldCheck, Syringe, Thermometer, type LucideIcon } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { SayfaIskeleti } from '../components/SayfaIskeleti';
import '../styles/hub.css';

type Ton = 'iyi' | 'dikkat' | 'acil';
interface Konsept {
  ad: string; alt: string; foto: string; giris: string;
  ozellik: { I: LucideIcon; ad: string; ne: string }[];
  ornekAd: string; ornek: { sol: string; ad: string; ne: string; durum: string; ton: Ton }[];
  bugun: string; not: string;
}
const KONSEPT: Record<string, Konsept> = {
  vet: {
    ad: 'Agrovia Vet', alt: 'Veteriner Yönetimi', foto: 'hub-vet',
    giris: 'Veteriner hekimin, baktığı bütün çiftlikleri tek yerden izleyeceği ekran.',
    ozellik: [
      { I: MapPin, ad: 'Günün ziyaretleri', ne: 'Hangi çiftliğe, hangi hayvan için gidileceği sırayla görünür.' },
      { I: ClipboardList, ad: 'Muayene ve tedavi kaydı', ne: 'Hekim kaydı ahırda telefondan girer, çiftçi kendi uygulamasında görür.' },
      { I: Syringe, ad: 'Aşı takvimi', ne: 'Zamanı yaklaşan aşılar çiftlik çiftlik listelenir.' },
      { I: ShieldCheck, ad: 'Çiftçinin izniyle', ne: 'Hekim yalnız izin veren çiftliği görür; çiftçi izni istediği an kaldırır.' },
    ],
    ornekAd: 'Bugünkü ziyaretler',
    ornek: [
      { sol: '09.00', ad: 'Yeşilova Çiftliği', ne: 'Sarıkız – doğum sonrası kontrol', durum: 'Tamamlandı', ton: 'iyi' },
      { sol: '11.30', ad: 'Dere Çiftliği', ne: '6 buzağı – aşı', durum: 'Sırada', ton: 'dikkat' },
      { sol: '14.00', ad: 'Tepe Çiftliği', ne: 'Karakız – topallık şikâyeti', durum: 'Acil', ton: 'acil' },
    ],
    bugun: 'Aşı, tedavi ve muayene kayıtlarınızı bugün de Agrovia Farm içindeki Sağlık sayfasında tutabilirsiniz.',
    not: 'Teşhis ve tedavi kararı her zaman veteriner hekimindir.',
  },
  sense: {
    ad: 'Agrovia Sense', alt: 'Akıllı Çiftlik Teknolojileri', foto: 'hub-sense',
    giris: 'Hayvandaki tasma veya küpe sensöründen gelen bilgiyi, çiftçinin anlayacağı sade uyarılara çevirecek ekran.',
    ozellik: [
      { I: Activity, ad: 'Hareket takibi', ne: 'Her zamankinden çok veya az hareket eden hayvan öne çıkar.' },
      { I: HeartPulse, ad: 'Kızgınlık işareti', ne: 'Hareketi artan inek için tohumlama zamanını kaçırmamaya yardımcı uyarı.' },
      { I: Thermometer, ad: 'Sağlık işareti', ne: 'Geviş veya sıcaklık değişince "bu hayvana bakın" uyarısı.' },
      { I: Radio, ad: 'Cihaz durumu', ne: 'Hangi hayvanda hangi cihaz var, bağlantısı ve pili ne durumda.' },
    ],
    ornekAd: 'Sürü durumu',
    ornek: [
      { sol: '01', ad: 'Sarıkız', ne: 'Hareket ve geviş her zamanki gibi', durum: 'Normal', ton: 'iyi' },
      { sol: '02', ad: 'Karakız', ne: 'Hareketi arttı, kızgınlık olabilir', durum: 'Takip et', ton: 'dikkat' },
      { sol: '03', ad: 'Papatya', ne: 'Gevişi azaldı', durum: 'Kontrol et', ton: 'acil' },
    ],
    bugun: 'Kızgınlık, tohumlama ve sağlık kayıtlarınızı bugün de Agrovia Farm içinde elle tutabilirsiniz.',
    not: 'Henüz seçilmiş veya satışta olan bir cihaz yoktur. Sensör uyarısı teşhis değildir; şüphede veteriner hekiminize danışın.',
  },
};

export default function HubKonsept() {
  const { oturum, oturumHazir, sifreGerekli } = useApp();
  const nav = useNavigate();
  const k = KONSEPT[useParams().urun ?? ''];
  if (!oturumHazir) return <SayfaIskeleti kabuk={false} />;
  if (sifreGerekli) return <Navigate to="/sifre-belirle" replace />;
  if (!oturum) return <Navigate to="/giris" replace />;
  if (!k) return <Navigate to="/hub" replace />;
  return (
    <div className={'hub konsept ' + k.foto.slice(4)}>
      <header className="hub-ust"><button type="button" className="konsept-geri" onClick={() => nav('/hub')}><ArrowLeft aria-hidden />Agrovia ürünleri</button></header>
      <main id="main">
        <div className="konsept-kapak"><img src={`/foto/${k.foto}.webp`} alt="" />
          <div><span className="hub-durum">Yakında</span><h1>{k.ad}</h1><p>{k.alt}</p></div></div>
        <p className="konsept-giris">{k.giris}</p>
        <div className="konsept-iki">
          <section aria-labelledby="k_ne"><h2 id="k_ne">Neler yapacak?</h2>
            <ul className="konsept-liste">{k.ozellik.map(({ I, ad, ne }) => <li key={ad}><span className="hub-ikon"><I aria-hidden /></span><div><b>{ad}</b><span>{ne}</span></div></li>)}</ul></section>
          <section aria-labelledby="k_or"><h2 id="k_or">Böyle görünebilir</h2>
            <div className="konsept-ekran"><p className="konsept-ornek">Örnek ekran – gerçek kayıt değildir</p>
              <h3><CalendarCheck aria-hidden />{k.ornekAd}</h3>
              <ul>{k.ornek.map((x) => <li key={x.ad}><span className="sol">{x.sol}</span><div><b>{x.ad}</b><span>{x.ne}</span></div><em className={x.ton}>{x.durum}</em></li>)}</ul></div></section>
        </div>
        <p className="konsept-not"><BellRing aria-hidden /><span><b>Bu ürün henüz hazır değil;</b> burada anlatılanlar plandır, değişebilir. {k.bugun} {k.not}</span></p>
      </main>
    </div>
  );
}
