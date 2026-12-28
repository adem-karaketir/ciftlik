import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CircleAlert, FileText, ShieldCheck } from 'lucide-react';
import { MARKA } from '../lib/marka';
import { AYDINLATMA_SURUM, KOSUL_SURUM, sorumluEksik, VERI_SORUMLUSU, YASAL_TARIH } from '../lib/yasal';
import { Note } from '../components/ui';
import type { ReactNode } from 'react';

const S = VERI_SORUMLUSU;
const sorumlu = () => S.ad || `${MARKA.ad} platformunu işleten kişi`;
const basvuru = () => S.eposta ? <a href={`mailto:${S.eposta}`}>{S.eposta}</a> : 'veri sorumlusunun iletişim adresi';

function YasalSayfa({ baslik, ikon: I, surum, children }: { baslik: string; ikon: typeof FileText; surum: string; children: ReactNode }) {
  const nav = useNavigate();
  return (
    <main className="yasal">
      <div className="yasal-ust">
        <button className="icon-btn" aria-label="Geri" onClick={() => (window.history.length > 1 ? nav(-1) : nav('/giris'))}><ArrowLeft aria-hidden /></button>
        <img src={MARKA.logo} alt={MARKA.ad} width={900} height={579} />
      </div>
      <article className="yasal-metin">
        <h1><I aria-hidden />{baslik}</h1>
        <p className="muted">Sürüm {surum} • {YASAL_TARIH}</p>
        {sorumluEksik() && <Note ton="warn" icon={CircleAlert}>Veri sorumlusunun adı, adresi ve başvuru e-postası bu metne henüz eklenmedi. Bu bilgiler eklenene kadar metin taslak niteliğindedir.</Note>}
        {children}
        <p className="yasal-alt"><Link to="/kvkk">Aydınlatma Metni</Link> • <Link to="/kosullar">Kullanım Koşulları</Link></p>
      </article>
    </main>
  );
}

export const AYDINLATMA_BASLIK = 'Kişisel Verilerin Korunması Aydınlatma Metni';
export const KOSUL_BASLIK = 'Kullanım Koşulları';

/** 6698 sayılı KVKK md. 10 kapsamında aydınlatma metni – gövde (tanıtım sitesi de bunu kullanır) */
export function AydinlatmaMetni() {
  return (
    <>
      <p>Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu'nun ("KVKK") 10. maddesi uyarınca, {MARKA.ad} ({MARKA.slogan}) kullanıcılarını kişisel verilerinin nasıl işlendiği konusunda bilgilendirmek için hazırlanmıştır.</p>

      <h2>1. Veri sorumlusu</h2>
      <p>Kişisel verileriniz, veri sorumlusu sıfatıyla <b>{sorumlu()}</b>{S.adres && <> ({S.adres})</>} tarafından işlenir.</p>

      <h2>2. Hangi verileriniz işlenir?</h2>
      <ul>
        <li><b>Kimlik ve iletişim:</b> ad soyad, e-posta adresi, isteğe bağlı kullanıcı adı ve telefon numarası (kooperatif üye kaydındaki telefon dahil). Kooperatif hesabı açan yetkili, onay için kooperatifin vergi numarasını ve telefonunu da yazar.</li>
        <li><b>Hesap güvenliği:</b> şifreniz (yalnız geri çevrilemez biçimde, şifrelenmiş olarak), giriş zamanları, hatalı giriş denemeleri, oturum bilgileri ve bağlantı (IP) kayıtları.</li>
        <li><b>İşletme bilgileri:</b> işletme adı, konumu (il, ilçe, köy/mahalle ve isterseniz harita koordinatı), işletme tipi ve ayarları.</li>
        <li><b>Kayıtlarınız:</b> hayvan, süt, yem, fiyat, kooperatif ve finans kayıtları, yüklediğiniz fotoğraflar, kimin neyi ne zaman değiştirdiğini gösteren işlem kayıtları.</li>
        <li><b>Sorun bildirimi:</b> "Sorun bildir" ile yazdığınız metin, bulunduğunuz sayfanın adı, uygulama sürümü ve cihaz türü. Uygulama hata verirse hatanın teknik özeti de kaydedilir; bu özete adınız, işletmeniz ve kayıtlarınız eklenmez.</li>
        <li><b>Onay kaydı:</b> bu metni ve kullanım koşullarını hangi sürümüyle, ne zaman onayladığınız.</li>
      </ul>
      <p>Sağlık, din, etnik köken gibi özel nitelikli kişisel veriler istenmez; lütfen not alanlarına da yazmayın.</p>

      <h2>3. Hangi amaçlarla işlenir?</h2>
      <ul>
        <li>Hesabınızı açmak, kimliğinizi doğrulamak, giriş yapmanızı ve şifrenizi yenilemenizi sağlamak,</li>
        <li>Çiftlik yönetim hizmetini sunmak: kayıtlarınızı saklamak, hesaplamak, raporlamak ve işletmenizin yetkili kullanıcılarına göstermek,</li>
        <li>Konumunuza göre hava durumu ve hayvancılık uyarıları göstermek,</li>
        <li>Hesap ve veri güvenliğini sağlamak, kötüye kullanımı önlemek, hataları gidermek,</li>
        <li>Yasal yükümlülükleri yerine getirmek ve yetkili kurumların taleplerini karşılamak.</li>
      </ul>

      <h2>4. Hukuki sebepler ve toplama yöntemi</h2>
      <p>Verileriniz; uygulamaya kayıt olurken, giriş yaparken ve uygulamayı kullanırken sizin girdiğiniz bilgilerden ve sistemin otomatik tuttuğu kayıtlardan, elektronik ortamda toplanır. KVKK md. 5/2 uyarınca <b>sözleşmenin kurulması ve ifası</b> (c), <b>veri sorumlusunun hukuki yükümlülüğü</b> (ç), <b>bir hakkın tesisi, kullanılması veya korunması</b> (e) ve <b>temel hak ve özgürlüklerinize zarar vermemek kaydıyla meşru menfaat</b> (f) hukuki sebeplerine dayanılarak işlenir.</p>

      <h2>5. Kimlere aktarılır?</h2>
      <ul>
        <li><b>İşletmenizin kullanıcıları:</b> kayıtlarınız, yalnız aynı işletmede yetki verdiğiniz kullanıcılara, rollerine göre gösterilir. Başka işletmeler verilerinizi göremez.</li>
        <li><b>Hizmet sağlayıcılar (veri işleyenler):</b> veritabanı, kimlik doğrulama, e-posta ve dosya saklama için <b>Supabase</b>; sitenin yayınlanması için <b>Vercel</b>. Bu sağlayıcıların sunucuları yurt dışında bulunabilir; aktarım KVKK md. 9'daki şartlara uygun olarak, yalnız hizmetin sunulması için gerekli ölçüde yapılır.</li>
        <li><b>Hava durumu servisi (Open-Meteo):</b> yalnız il/ilçe/köy adı ve koordinat gönderilir; adınız, e-postanız veya kayıtlarınız gönderilmez. Hava verisi: Open-Meteo.com (CC BY 4.0); hava fotoğrafları: Pexels.</li>
        <li><b>Yetkili kurumlar:</b> yalnız yasal zorunluluk hâlinde.</li>
      </ul>
      <p><b>İnternetsiz kullanım için telefondaki kopya:</b> uygulama internet yokken de açılabilsin diye işletmenizin kayıtlarının bir kopyası, giriş yaptığınız telefonda veya bilgisayarda tutulur. Kooperatifin süt toplayıcısının telefonunda da süt aldığı üyelerin üye numarası, adı, köyü, süt kayıtları ve toplama rotası bulunur; üyelerin telefon numarası bu kopyaya yazılmaz. Kopya en çok 30 gün kullanılır ve çıkış yapılınca silinir. Henüz gönderilmemiş kayıtlar, gönderilene veya silinene kadar cihazda kalır.</p>
      <p>Verileriniz satılmaz ve reklam amacıyla kullanılmaz.</p>

      <h2>6. Ne kadar saklanır?</h2>
      <p>Hesabınız açık olduğu sürece saklanır. Hesabın kapatılmasından sonra, yasal saklama süreleri ve olası uyuşmazlıklar için gerekli olanlar dışındaki veriler silinir, yok edilir veya anonim hâle getirilir. Mali kayıtlar ilgili mevzuattaki süreler boyunca saklanabilir. Kapanan sorun bildirimleri en geç 1 yıl, teknik hata özetleri 90 gün sonra silinir.</p>

      <h2>7. Haklarınız (KVKK md. 11)</h2>
      <p>Veri sorumlusuna başvurarak; kişisel verilerinizin işlenip işlenmediğini öğrenme, işlenmişse bilgi isteme, işlenme amacını ve amaca uygun kullanılıp kullanılmadığını öğrenme, yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme, eksik veya yanlış işlenmişse düzeltilmesini, KVKK md. 7'deki şartlar çerçevesinde silinmesini veya yok edilmesini ve bu işlemlerin aktarılan üçüncü kişilere bildirilmesini isteme, münhasıran otomatik sistemlerle analiz edilmesi sonucu aleyhinize bir sonuç çıkmasına itiraz etme ve kanuna aykırı işleme nedeniyle zarara uğramanız hâlinde zararın giderilmesini talep etme haklarına sahipsiniz.</p>
      <p>Başvurularınızı {basvuru()} üzerinden, kimliğinizi doğrulayacak bilgilerle yazılı olarak iletebilirsiniz. Başvurular en geç 30 gün içinde ücretsiz sonuçlandırılır.</p>
    </>
  );
}

export function Aydinlatma() {
  return <YasalSayfa baslik={AYDINLATMA_BASLIK} ikon={ShieldCheck} surum={AYDINLATMA_SURUM}><AydinlatmaMetni /></YasalSayfa>;
}

/** Kullanım koşulları – gövde; kvkk: Aydınlatma Metni bağlantısı */
export function KosullarMetni({ kvkk }: { kvkk: ReactNode }) {
  return (
    <>
      <p>{MARKA.ad}, hayvancılık işletmelerinin süt, hayvan, yem, kooperatif ve finans kayıtlarını tutmasına yardımcı olan çevrimiçi bir uygulamadır. Hesap oluşturan herkes bu koşulları kabul etmiş sayılır.</p>
      <h2>1. Hesap</h2>
      <ul>
        <li>Kayıt sırasında doğru bilgi verirsiniz. Şifrenizi kimseyle paylaşmaz, hesabınızda yapılan işlemlerden siz sorumlu olursunuz.</li>
        <li>Kayıt olan kişi kendi işletmesinin <b>sahibi</b> olur. Personel hesapları işletme sahibince açılır; sahip, kullanıcılarının yetkilerinden sorumludur.</li>
      </ul>
      <h2>2. Kayıtlarınız</h2>
      <ul>
        <li>Girdiğiniz kayıtlar size (işletmenize) aittir. Uygulama bu kayıtları yalnız hizmeti sunmak için işler.</li>
        <li>Uygulamadaki hesaplamalar (süt geliri, cari bakiye, yem tahmini, hava önerileri vb.) yardımcı bilgidir. Kooperatif, banka, vergi ve veteriner kararlarında resmi belgeler ve uzman görüşü esas alınmalıdır.</li>
        <li>Fiyatlar elle girilir veya kamuya açık kaynaklardan alınır; doğruluğunu kontrol etmek kullanıcıya aittir.</li>
      </ul>
      <h2>3. Kullanım kuralları</h2>
      <ul>
        <li>Uygulama yasalara aykırı amaçla, başkasının hesabına izinsiz girmek veya sisteme zarar vermek için kullanılamaz.</li>
        <li>Kurallara aykırı kullanımda hesap askıya alınabilir.</li>
      </ul>
      <h2>4. Hizmetin sürekliliği</h2>
      <ul>
        <li>Hizmetin kesintisiz olması için çalışılır; bakım, internet veya sağlayıcı arızalarından doğan kısa kesintiler olabilir.</li>
        <li>Uygulama geliştirildikçe özellikler değişebilir. Önemli değişiklikler uygulama içinde duyurulur.</li>
      </ul>
      <h2>5. Kişisel veriler</h2>
      <p>Kişisel verileriniz {kvkk}'nde anlatıldığı şekilde işlenir.</p>
      <h2>6. Değişiklikler ve iletişim</h2>
      <p>Bu koşullar güncellenebilir; yeni sürüm bu sayfada yayımlanır. Sorularınız için: {basvuru()}.</p>
    </>
  );
}

export function Kosullar() {
  return <YasalSayfa baslik={KOSUL_BASLIK} ikon={FileText} surum={KOSUL_SURUM}><KosullarMetni kvkk={<Link to="/kvkk">Aydınlatma Metni</Link>} /></YasalSayfa>;
}
