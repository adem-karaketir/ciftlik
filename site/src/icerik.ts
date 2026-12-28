/**
 * Tanıtım sitesinin metinleri (Bölüm 42.4–42.7). Kural: yalnız uygulamada gerçekten çalışan özellikler "var" diye yazılır;
 * planlananlar "Yakında" ile ayrılır. Uydurma yorum, kullanıcı sayısı veya puan yazılmaz.
 */
import { Accessibility, BellRing, BookOpen, Calculator, Camera, ClipboardList, CloudSun, FileSpreadsheet, Handshake, Heart, Landmark, ListChecks, MapPinned, Milk, FlaskConical, Network, Route, ScanLine, Syringe, Tag, Users, Wallet, Wheat, type LucideIcon } from 'lucide-react';
import { DENEME_GUN } from '../../src/domain/abonelik';
import { UYGULAMA_AD } from './ayar';

export interface Ozellik { id: string; ikon: LucideIcon; baslik: string; kisa: string; maddeler: string[]; ekran?: string }

/** Ana sayfada öne çıkan altı özellik (işletme sahibi onaylayacak – Bölüm 42.17) ve diğerleri */
export const OZELLIKLER: Ozellik[] = [
  { id: 'sut', ikon: Milk, baslik: 'Süt ve tank takibi', ekran: 'sut',
    kisa: 'Günlük sütü saniyeler içinde girin; tanktaki süt, teslimat ve süt parası kendiliğinden hesaplansın.',
    maddeler: ['Sabah-akşam toplu ya da hayvan hayvan süt girişi', 'Tank, kapasite ve teslimat kaydı; süt her yerde litre', 'Süt fiyat dönemleriyle teslim edilen süt tutarı', 'İlaç bekleme süresindeki hayvanlar için süt uyarısı', 'Günlük, haftalık, aylık ve yıllık süt grafikleri'] },
  { id: 'basit', ikon: Accessibility, baslik: 'Basit görünüm', ekran: 'basit',
    kisa: 'Telefona alışkın olmayanlar için büyük yazılı, dört büyük düğmeli ekran. Kayıtlar aynı kalır.',
    maddeler: ['Dört düğme: süt yaz, bugün ne var, hayvanlarım, param', 'Süt yazarken her ekranda tek soru', 'Yakınlarınızı veya veterineri tek dokunuşla arama', 'Her kullanıcı kendi görünümünü seçer; istediği an geri döner'] },
  { id: 'kooperatif', ikon: Handshake, baslik: 'Kooperatif karnesi', ekran: 'finans',
    kisa: 'Verdiğiniz süt, aldığınız yem, kesintiler ve ödemeler; ay ay devreden bakiyeyle kooperatif hesabınız.',
    maddeler: ['Aylık karne: süt alacağı, yem borcu, kesinti, ödeme ve tahsilat', 'Devreden bakiye zinciri ve açılış bakiyesi', 'Kooperatifin ekstresiyle karşılaştırma', 'Aylık süt–yem kâr/zarar', 'Kooperatifiniz de Agrovia kullanıyorsa: davet koduyla bağlanır, kooperatifin ölçtüğü süt (sabah ve akşam ayrı) karnenize kendiliğinden yazılır; yanlış görürseniz itiraz edersiniz', 'Kooperatiften gelen yem ve bırakıldığı yerin fotoğrafı'] },
  { id: 'ureme', ikon: Heart, baslik: 'Üreme ve doğum takvimi', ekran: 'ureme',
    kisa: 'Kızgınlık, tohumlama, gebelik kontrolü, kuruya çıkarma ve doğum; hangi gün ne yapılacağını Agrovia hatırlatır.',
    maddeler: ['21 günlük döngüye göre beklenen kızgınlık', 'Tohumlama ve gebelik kontrolü (40. gün)', 'Gebelik çubuğu: dolan ve kalan gün (283 gün)', 'Kuruya çıkarma (doğumdan 60 gün önce) ve doğum kaydı', 'Buzağı, sütten kesme ve küpe hatırlatmaları', 'Üç tohumlamada tutmayan hayvan için uyarı', 'Önümüzdeki 3 ay tek ekranda: doğumlar, kuruya çıkacaklar, yaklaşık süt ve bitecek yemler'] },
  { id: 'hayvan', ikon: ScanLine, baslik: 'Hayvan kayıtları ve küpe sorgusu', ekran: 'hayvan',
    kisa: 'Küpe numarasını yazın; e-Devlet\'te görünen hayvan bilgileri kendiliğinden dolsun. Her hayvanın kartı, geçmişi ve fotoğrafı.',
    maddeler: ['Küpe numarasıyla otomatik bilgi doldurma (e-Devlet şifresi istenmez)', 'Küpenin fotoğrafını çekin; numara telefonda okunsun', 'İnek, düve, dana, tosun, buzağı: yaşa göre otomatik kategori', 'Hayvan kartı: süt, üreme, sağlık ve maliyet geçmişi', 'Soy ağacı: anne, baba, yavrular', 'Fotoğraf ve not'] },
  { id: 'toplu', ikon: ClipboardList, baslik: 'Toplu hayvan kaydı', ekran: 'toplu',
    kisa: 'e-Devlet\'ten aldığınız büyükbaş hayvan listesini yükleyin; bütün sürünüz tek seferde eklensin.',
    maddeler: ['Agrovia e-Devlet şifrenizi istemez, sizin adınıza giriş yapmaz; e-Devlet ile resmî bir bağı yoktur', 'Annesi sürüde olan hayvan annesine kendiliğinden bağlanır', 'Listeden sonra son doğum, gebelik ve sağmal/kuru bilgisi kısa sorularla tamamlanır', 'e-Devlet\'te görünen aşı kayıtları arka planda gelir, beklemeniz gerekmez', 'Resimli anlatım uygulamanın içinde'] },
  { id: 'yem', ikon: Wheat, baslik: 'Yem stoku ve maliyet', ekran: 'yem',
    kisa: 'Torba fiyatıyla yem alımı, günlük tüketim ve stok; yem ne zaman biter, sipariş ne zaman verilir, görün.',
    maddeler: ['Torba ve kg ile alım; fiyat listesi', 'Grup ya da hayvan bazlı günlük tüketim, stoktan otomatik düşüm', 'Kaç gün yeteceği ve kritik stok uyarısı', 'Her yemin son 30 günlük stok grafiği: alım, tüketim, sayım ve fire', 'Rasyon planlayıcı: enerji ve proteinin yanında NDF, kalsiyum ve fosfor sınırları', 'Haftalık yem maliyeti, her haftanın kendi yem fiyatıyla'] },
  { id: 'ekip', ikon: Users, baslik: 'Birden çok kullanıcı ve görevler', ekran: 'gorevler',
    kisa: 'Ailenizi ve çalışanlarınızı ekleyin; herkes yetkisi kadarını görsün. İş verin, yapılınca haber alın.',
    maddeler: ['Sahip, yönetici ve personel rolleri', 'Personele e-postasız, kullanıcı adıyla hesap', 'Görev verme, tekrarlayan işler, isteğe bağlı fotoğraf', 'Kimin neyi ne zaman değiştirdiğini gösteren işlem geçmişi'] },
  { id: 'bildirim', ikon: BellRing, baslik: 'Telefona bildirim',
    kisa: 'Uygulama kapalıyken bile önemli işler telefonunuza bildirim olarak gelsin: sabah hatırlatmaları ve kooperatiften süt reddi.',
    maddeler: ['Her sabah 07:30\'da o günün yeni veya acil hatırlatmaları (doğum, aşı, kuruya çıkarma, gebelik kontrolü…)', 'Pazartesi sabahı geçen haftanın sütü ve bu haftanın doğumları', 'Kooperatif sütünüzü reddederse (antibiyotik testi pozitif) bildirim hemen gelir', 'Her telefon ayrı açılır; personel yalnız kendi göreceği hatırlatmaları alır', 'Android\'de Chrome, iPhone\'da Safari ile ana ekrana eklenerek çalışır (iOS 16.4 ve üstü)'] },
  { id: 'saglik', ikon: Syringe, baslik: 'Aşı, ilaç ve bekleme süresi', ekran: 'saglik',
    kisa: 'Aşı takvimi, tedavi kayıtları ve süt/et bekleme süreleri; bekleme süresindeki hayvan unutulmaz.',
    maddeler: ['Aşı türleri ve sürü aşı takvimi', 'Tedavi ve ilaç kayıtları, masrafın finansa yansıması', 'Veterinere göndermek için hazır hayvan özeti: gebelik, aşı, tedavi ve süt bilgisi tek PDF\'te', 'Süt ve et bekleme süresi uyarıları', 'Kooperatif sütünüzü antibiyotik nedeniyle reddederse kayıt karnenize ve telefonunuza gelir'] },
  { id: 'finans', ikon: Wallet, baslik: 'Gelir-gider ve kârlılık',
    kisa: 'Süt, hayvan satışı, yem, veteriner, işçilik… Ay ay gelir-gider ve hayvan başına kârlılık.',
    maddeler: ['Gelir ve gider kayıtları, otomatik masraf kayıtları', 'Aylık özet, gelir-gider ve nakit akışı raporu', 'Bir litre sütün size kaça mal olduğu, neye ne gittiği ve önceki aya göre farkı', 'Az kazandıran inekler nedenleriyle: sütü az, uzun süredir boş, masrafı fazla', 'Hayvan başı maliyet ve kârlılık; geçmiş günler o günkü rasyon ve yem fiyatıyla hesaplanır'] },
  { id: 'rapor', ikon: FileSpreadsheet, baslik: 'Raporlar ve Excel',
    kisa: 'Süt, üreme, buzağı, sağlık ve para raporları; istediğiniz an Excel dosyası olarak indirin.',
    maddeler: ['Hazır raporlar ve grafikler', 'Excel (.xlsx) çıktısı', 'Kayıtlarınız size aittir; her zaman dışa aktarılır'] },
  { id: 'fiyat', ikon: Tag, baslik: 'Fiyat listeleri ve et fiyatı',
    kisa: 'Süt ve yem fiyatlarınızı tarihleriyle tutun; bölgenizin dana karkas fiyatı haftalık grafikte.',
    maddeler: ['Süt ₺/litre ve yem ₺/torba fiyat listeleri', 'UKON dana karkas fiyatı ve haftalık grafik'] },
  { id: 'hava', ikon: CloudSun, baslik: 'Hava durumu ve öneriler',
    kisa: 'Çiftliğinizin konumuna göre 7 günlük hava ve hayvancılığa yönelik kısa uyarılar.',
    maddeler: ['Yağış, don, sıcak stres uyarıları', 'Ana panelde hava kartı'] },
  { id: 'bilgi', ikon: BookOpen, baslik: 'Bilgi bankası',
    kisa: 'Kızgınlık, doğum, buzağı bakımı, yem ve sağlık hakkında kısa, pratik yazılar uygulamanın içinde.',
    maddeler: ['Konuya göre arama', 'İlgili ekrana tek dokunuşla geçiş'] },
  { id: 'soy', ikon: Network, baslik: 'Soy ağacı',
    kisa: 'Anne, baba, büyükanne-büyükbaba ve yavrular; akraba tohumlamasından kaçınmak için.',
    maddeler: ['Doğum kaydından otomatik bağlantı', 'Yavrular ve kardeşler'] },
];

export interface Soru { s: string; c: string }
/** Kooperatifler sayfası (Sürüm 4.06): üç kullanıcı, tek giriş */
export interface Rol { ad: string; kim: string; giris: string; gorur: string[]; ekran: string; ekranAlt: string }
export const ROLLER: Rol[] = [
  { ad: 'Kooperatif yöneticisi', kim: 'Kooperatifin başkanı, müdürü veya muhasebecisi', giris: 'E-posta ve şifreyle girer', ekran: 'koop-ozet',
    ekranAlt: 'Kooperatif yöneticisinin Özet ekranı: açık itiraz, bu ay ve dün toplanan süt, bugün girilen üye sayısı',
    gorur: ['Bütün üyeler, süt alımı, depo, cari hesaplar', 'Rotalar ve bütün rotaların haritası', 'Çalışan hesapları ve üye ataması', 'Süt fiyatı, aylık hesap ve itirazlar'] },
  { ad: 'Süt toplayıcı', kim: 'Kooperatifin sahada çalışan elemanı', giris: 'Kullanıcı adı ve şifreyle girer (e-posta gerekmez)', ekran: 'koop-toplayici',
    ekranAlt: 'Süt toplayıcının ekranı: götürülecek yem, bugünkü rotası ve sıradaki durak',
    gorur: ['Yalnız kendisine atanan üyeler ve rotası', 'Rota sırasıyla süt girişi, "Süt yok" işareti', 'Götüreceği yem ve "Teslim ettim"', 'Süt fiyatını ve tutarları görmez'] },
  { ad: 'Çiftçi (üye)', kim: 'Kooperatife süt veren işletme', giris: 'Kendi Agrovia hesabıyla girer, davet koduyla bağlanır', ekran: 'finans',
    ekranAlt: 'Çiftçinin Finans ekranı: kooperatif cari bakiyesi ve aylık karne',
    gorur: ['Kooperatifin ölçtüğü sütü, sabah ve akşam ayrı', 'Karnesi ve cari bakiyesi kendiliğinden dolar', 'Gelen yem ve bırakıldığı yerin fotoğrafı', 'Yanlış kayda itiraz eder'] },
];

export const KOOP_OZELLIKLER: Ozellik[] = [
  { id: 'excel', ikon: FileSpreadsheet, baslik: 'Üyeleri ve bakiyeleri Excel\'den yükleme', ekran: 'koop-yukle',
    kisa: 'Hazır Excel dosyasını indirin, üyelerinizi borç ve alacaklarıyla yazın, geri yükleyin. Eski defteri tek tek girmezsiniz.',
    maddeler: ['Üye no, ad soyad, telefon, köy, borç ve alacak aynı dosyada', 'Ay ortasında başlıyorsanız o ayın sütü de toplam olarak yazılır', 'Kaydetmeden önce kimin ne kadar borçlu veya alacaklı olduğu listelenir; siz onaylarsınız', 'Hatalı satır varsa hiçbir şey kaydedilmez, satır numarası söylenir', 'Aynı dosyayı ikinci kez yüklemek borcu iki kez yazmaz'] },
  { id: 'sut-alimi', ikon: Milk, baslik: 'Günlük süt alımı', ekran: 'koop-sut',
    kisa: 'Bütün üyelerin sütünü tek çizelgede girin. Önceki günün miktarı yanında soluk yazar; girilmeyen üyeler bir dokunuşla süzülür.',
    maddeler: ['Toplama düzeni: günde bir, sabah ve akşam ayrı ya da iki günde bir', 'Sabah ve akşam girilince günün toplamı kendiliğinden hesaplanır', 'Rota ve toplayıcıya göre süzme', 'Sütü olmayan üye için "Süt yok" işareti', 'Her değişiklik kayıt geçmişinde; düzeltme gerekçeyle yapılır'] },
  { id: 'kalite', ikon: FlaskConical, baslik: 'Süt kalitesi ve antibiyotik testi',
    kisa: 'Süt toplarken kalite ve antibiyotik testi sonuçlarını kaydedin; uygun olmayan süt tanka ve ödemeye girmez.',
    maddeler: ['Sıcaklık, alkol testi ve numune numarası', 'Antibiyotik testi: Yapılmadı, Negatif veya Pozitif', 'Pozitifte süt reddedilir, red litresi kaydedilir; tank ve ödeme hesabına girmez', 'Agrovia kullanan çiftçiye red kaydı ve anlık telefon bildirimi gider', 'Kooperatif yöneticisi gelişmiş ayardan açar; açmayan kooperatifte ekran değişmez'] },
  { id: 'rotalar', ikon: Route, baslik: 'Rotalar ve harita', ekran: 'koop-rotalar',
    kisa: 'Toplama rotalarını uğrama sırasıyla kurun. Bütün rotalar tek haritada, her biri kendi renginde; hangi durağın sütü alındı, hangisi sırada, bir bakışta görün.',
    maddeler: ['Rotaya toplayıcı, vakit (sabah, akşam, sabah ve akşam) ve gün atanır', 'Planlanan yolun yaklaşık kilometresi', 'Rota kartında ilerleme: "3/4 durak • 443 L"', 'Son 7 günün toplanan sütü', 'Rotaya dokununca haritada öne çıkar'] },
  { id: 'toplayici', ikon: MapPinned, baslik: 'Süt toplayıcının telefonu', ekran: 'koop-toplayici-sut',
    kisa: 'Toplayıcı "Toplamaya başla" der; çizelge rotanın sırasıyla açılır, her sütü girdikçe sıradaki durak gösterilir.',
    maddeler: ['Yalnız kendi üyelerini ve rotasını görür', 'İnternet yokken girdiği süt telefonda bekler, bağlantı gelince gönderilir', 'Kaydettiği miktarı değiştiremez; düzeltmeyi yönetici yapar', 'Süt fiyatını ve para tutarlarını görmez', 'İsterse mesai saatlerinde konumunu paylaşır (onayıyla; yalnız yönetici görür)'] },
  { id: 'yem', ikon: Camera, baslik: 'Depo ve yem teslimi', ekran: 'koop-depo',
    kisa: 'Depodaki yemi, satışları ve götürülecek yemi tek yerden yönetin. Yemi götüren çalışan, bıraktığı yerin fotoğrafını çeker.',
    maddeler: ['Yem stoku, torba ağırlığı ve azalan yem uyarısı', 'Yem satışı üyenin carisine borç olarak yazılır', 'İsteğe bağlı kredi limiti: cariye satış limiti aşarsa uyarı ve yönetici onayı', 'Götürülecek yem bir çalışana atanır; çalışan "Teslim ettim" der', 'Teslim fotoğrafını yönetici ve çiftçi görür'] },
  { id: 'cari', ikon: Landmark, baslik: 'Cari hesap ve aylık hesap', ekran: 'koop-finans',
    kisa: 'Her üyenin süt bedeli, yem borcu, ödeme ve kesintileri; kime ne ödenecek, kimin borcu var, tek ekranda.',
    maddeler: ['Ayın süt fiyatıyla aylık hesap kendiliğinden çıkar', 'Üye ekstresi ve ödeme listesi', 'Excel\'e indirme ve yazdırma', 'Süt fiyatı girilmemişse uyarı'] },
  { id: 'mustahsil', ikon: ClipboardList, baslik: 'Müstahsil dökümü',
    kisa: 'Ay sonunda üye üye brüt süt bedeli, stopaj, Bağ-Kur, borsa payı ve net tutar; Excel\'e indirilir.',
    maddeler: ['Oranları siz yazarsınız; Agrovia oran önermez, mali müşavirinize danışın', 'Bağ-Kur kesilmeyecek üyeyi tek tek seçebilirsiniz', 'Kesintileri onayınızla üyelerin carisine işler', 'Müstahsil makbuzunun yerine geçmez; makbuzu hazırlarken kullanacağınız listedir'] },
  { id: 'baglanti', ikon: Handshake, baslik: 'Çiftçiyle bağlantı ve itiraz',
    kisa: 'Her üyenin bir davet kodu vardır. Agrovia kullanan çiftçi bu kodu yazınca kooperatifin girdiği süt onun karnesine kendiliğinden yazılır.',
    maddeler: ['Davet kodunu WhatsApp ile gönderme', 'Çiftçi kooperatifin ölçümünü sabah ve akşam ayrı görür', 'Çiftçi yanlış kayda itiraz eder; yönetici "Kayıt doğru" ya da "Kaydı düzelt" der', 'Çiftçinin izniyle tank doluluğu yöneticide görünür'] },
];

export const KOOP_SSS: Soru[] = [
  { s: 'Üyelerimizi ve eski borçları tek tek mi gireceğiz?', c: 'Hayır. Üyeler bölümünden hazır Excel dosyasını indirir, üyelerinizi borç ve alacaklarıyla doldurup geri yüklersiniz. Agrovia dosyayı kontrol eder, listeyi size gösterir; siz onaylayınca kaydeder. Hatalı satır varsa hiçbir şey yazılmaz.' },
  { s: 'Kooperatif olarak nasıl başlarız?', c: 'Kooperatifler sayfasındaki "Kooperatif hesabı aç" düğmesine dokunun; kooperatifin adını yazınca paneliniz hemen açılır. Süt alımı, yem ve ödeme kayıtlarına başlamadan önce kooperatifin vergi numarasını girersiniz; kontrol edip onaylarız. Hesap açılınca yönetici kısa bir kurulumda mesai saatlerini ve süt toplama düzenini seçer, üyeleri tek tek ya da Excel\'den ekler. Önce bakmak isterseniz giriş ekranındaki "Kooperatif panelini incele (örnek)" ile hesap açmadan gezebilirsiniz.' },
  { s: 'Yönetici, toplayıcı ve çiftçi ayrı uygulama mı kullanır?', c: 'Hayır. Herkes aynı adresten (' + UYGULAMA_AD + ') ve aynı giriş ekranından girer; kim girdiyse ona ait ekran açılır. Yönetici bütün kooperatifi, toplayıcı yalnız kendi rotasını ve üyelerini, çiftçi yalnız kendi çiftliğini görür.' },
  { s: 'Süt toplayıcının e-postası yoksa?', c: 'Gerekmez. Yönetici Çalışanlar bölümünden toplayıcıya kullanıcı adı ve geçici şifreyle hesap açar; toplayıcı kendi telefonundan bu kullanıcı adıyla girer.' },
  { s: 'Toplayıcı süt fiyatını veya parayı görür mü?', c: 'Hayır. Toplayıcı yalnız sütü girer ve götüreceği yemi görür. Fiyat, tutar ve cari hesaplar yalnız yöneticide görünür. Toplayıcı kaydettiği miktarı sonradan değiştiremez; düzeltmeyi gerekçe yazarak yönetici yapar.' },
  { s: 'Toplayıcının konumu izleniyor mu?', c: 'Yalnız toplayıcı aydınlatma metnini okuyup onay verirse, yalnız kooperatifin mesai saatlerinde ve uygulama açıkken konum paylaşılır. Konumu yalnız kooperatif yöneticisi görür; kayıtlar 90 gün sonra silinir. Toplayıcı onayını istediği an geri alabilir.' },
  { s: 'Üyelerimiz Agrovia kullanmıyorsa ne olur?', c: 'Kooperatif paneli yine çalışır: üyelerin sütü, yemi ve carisi kooperatifte tutulur. Agrovia kullanan çiftçi davet koduyla bağlanınca kooperatifin girdiği süt ve yem onun karnesine de yansır.' },
  { s: 'Antibiyotik testi pozitif çıkarsa ne olur?', c: 'Süt reddedilir ve reddedilen miktar kaydedilir; bu süt tanka ve üyenin ödemesine girmez. Üye Agrovia kullanıyorsa kayıt karnesinde görünür ve telefonuna bildirim gider. Antibiyotik testi kooperatif yöneticisinin gelişmiş ayarından açılır.' },
  { s: 'Toplayıcı kaydettiği sütü sonradan reddedebilir mi?', c: 'Hayır. Toplayıcı kaydettiği miktarı değiştiremez; yanlışlık varsa yöneticiye bildirir, düzeltmeyi gerekçe yazarak yönetici yapar.' },
  { s: 'Kooperatif paneli ücretli mi?', c: `Agrovia şu an beta dönemindedir ve ücretsizdir. Beta bitince kooperatifler 60 gün ücretsiz dener, sonra günlük süt miktarına göre öder.` },
];

export const SSS: { grup: string; sorular: Soru[] }[] = [
  { grup: 'Başlarken', sorular: [
    { s: 'Agrovia nedir, kimler için?', c: 'Büyükbaş, özellikle süt hayvancılığı yapan işletmeler için çevrimiçi çiftlik defteridir. Süt, hayvan, üreme, sağlık, yem, kooperatif ve para kayıtlarını tek yerde tutar ve hesaplar. 5 baştan 300 başa kadar aile işletmeleri düşünülerek yapıldı. Süt toplayan kooperatifler için ayrıca kooperatif paneli vardır.' },
    { s: 'Babam telefondan pek anlamaz, kullanabilir mi?', c: 'Evet. Basit görünümde yalnız dört büyük düğme ve büyük yazılar vardır; süt yazarken her ekranda tek soru sorulur. Ayarlar\'dan açılır, istediğiniz an geri dönersiniz. Kayıtlar aynı kalır; siz ayrıntılı ekranı kullanırken o basit görünümü kullanabilir.' },
    { s: 'Bilgisayar gerekir mi?', c: 'Hayır. Agrovia telefonda çalışacak şekilde tasarlandı; tablet ve bilgisayardan da aynı hesapla girebilirsiniz.' },
    { s: 'Telefona nasıl yüklerim?', c: 'Şimdilik mağazadan değil, tarayıcıdan kullanılır. Siteyi telefonunuzda açın, tarayıcı menüsünden "Ana ekrana ekle"ye dokunun; Agrovia simgesiyle uygulama gibi açılır. Android uygulaması kendi telefonlarımızda deneniyor; Google Play\'e deneme bitince çıkacak. iPhone uygulaması daha sonra gelecek.' },
    { s: 'Kurulum ne kadar sürer?', c: 'Hesap açmak bir dakika sürer. Ardından kısa bir kurulum sihirbazı işletme adınızı, konumunuzu ve çalışma biçiminizi sorar. Hayvanlarınızı küpe numarasıyla tek tek ya da e-Devlet listenizle toplu ekleyebilirsiniz.' },
    { s: 'Hayvanlarımı tek tek mi gireceğim?', c: 'Hayır. e-Devlet\'teki büyükbaş hayvan listenizi PDF olarak kaydedip Agrovia\'ya yüklersiniz; küpe, doğum tarihi, ırk ve cinsiyet okunur, siz onaylayınca hepsi birden eklenir. Listeyi kendiniz alırsınız, e-Devlet şifreniz istenmez. Fotoğrafı çekilmiş ya da taranmış belge okunamaz.' },
    { s: 'Önce denemeden bakabilir miyim?', c: 'Evet. Giriş ekranındaki "Örnek verilerle incele" ile hesap açmadan, örnek bir çiftlik üzerinde bütün ekranları gezebilirsiniz; kooperatifler için "Kooperatif panelini incele (örnek)" de vardır. Örnekte yaptıklarınız hiçbir yere gönderilmez.' },
  ] },
  { grup: 'Telefona bildirim', sorular: [
    { s: 'Telefona bildirimi nasıl açarım (Android)?', c: 'Chrome\'da ' + UYGULAMA_AD + ' adresini açıp giriş yapın. Diğer › Ayarlar › Telefona bildirim kartındaki anahtarı açın; telefon izin isteyince "İzin ver" deyin. Sonra "Deneme bildirimi gönder" ile deneyin. İsterseniz Chrome menüsünden ana ekrana da ekleyin.' },
    { s: 'Telefona bildirimi nasıl açarım (iPhone)?', c: 'iOS 16.4 ve üstü gerekir. Safari\'de ' + UYGULAMA_AD + ' adresini açıp giriş yapın, Paylaş › Ana Ekrana Ekle deyin. Agrovia\'yı ana ekrandaki simgesinden açın, Diğer › Ayarlar › Telefona bildirim anahtarını açın ve "İzin Ver" deyin. iPhone\'da Chrome üzerinden veya ana ekrana eklemeden bildirim açılamaz.' },
    { s: 'Hangi bildirimler gelir?', c: 'Her sabah 07:30\'da o gün yeni başlayan veya acil hatırlatma varsa (doğuma hazırlık, aşı, kuruya çıkarma, gebelik kontrolü…) bildirim gelir; değişiklik yoksa gönderilmez. Kooperatifiniz sütünüzü antibiyotik testi pozitif olduğu için reddederse bildirim hemen gelir. Kooperatif yöneticisi de Süt alımı ekranındaki "Bu telefona anında bildir" ile red bildirimini kendi telefonuna açabilir.' },
    { s: 'Agrovia kapalıyken de bildirim gelir mi?', c: 'Evet. İzin verdiyseniz ve telefonda internet varsa uygulama kapalıyken de gelir.' },
    { s: 'Bildirim gelmiyor, ne yapayım?', c: 'Agrovia\'da Diğer › Ayarlar › Telefona bildirim anahtarı açık mı, telefonun Ayarlar › Bildirimler bölümünde Agrovia\'ya (Android\'de Chrome\'a) izin verilmiş mi bakın. iPhone\'da Agrovia\'yı ana ekrandaki simgesinden açın. Her telefon ayrı açılır: yeni telefonda anahtarı yeniden açın.' },
    { s: 'Deneme Android uygulamasında bildirim alabilir miyim?', c: 'Henüz hayır. Deneme uygulamasında bildirim yok; bildirim için Agrovia\'yı Chrome\'da açıp ana ekrana ekleyin.' },
  ] },
  { grup: 'Kayıtlar ve veriler', sorular: [
    { s: 'Agrovia\'da yapay zekâ var mı?', c: 'Hazırlanıyor. Agrovia AI bakım, yem, süt ve uygulama sorularına cevap verecek ve kaynağını gösterecek; şu an kendi içimizde deniyoruz. Çiftliğinizin kayıtlarını görmez, teşhis koymaz ve ilaç önermez.' },
    { s: 'İnternet olmadan çalışır mı?', c: 'Kısmen. Uygulama bir kez açıldıktan sonra internetsiz de açılır ve telefondaki son verileri gösterir. Süt kayıtları telefonda saklanır, internet gelince kendiliğinden gönderilir; kooperatifin süt toplayıcısı da üyelerin sütünü internetsiz girebilir. Diğer kayıtlar (tohumlama, tedavi, doğum gibi) için şimdilik internet gerekir. Ekranın üstünde her zaman "Çevrimiçi" ya da "Çevrimdışı" yazar.' },
    { s: 'Excel\'deki eski kayıtlarımı aktarabilir miyim?', c: 'Hayvan listeniz e-Devlet belgesiyle toplu eklenir. Excel\'deki süt, tohumlama gibi eski kayıtlar şu an kendiliğinden aktarılmıyor; bunun için bizimle iletişime geçin; ihtiyaca göre birlikte bakarız.' },
    { s: 'Kayıtlarımı dışarı alabilir miyim?', c: 'Evet. Raporlar ve kayıtlar Excel (.xlsx) dosyası olarak indirilir. Kayıtlarınız size aittir.' },
    { s: 'Yem stok geçmişimi görebilir miyim?', c: 'Evet. Her yemin detayında son 30 günün stok grafiği vardır: her günün sonundaki stok, en az stok çizgisi, alım ve tüketim toplamları; sayım, fire ve iade de grafiğe yansır.' },
    { s: 'Hesaplamalar ne kadar doğru?', c: 'Gebelik günü, tahmini doğum, süt tutarı, kooperatif bakiyesi gibi bilgiler girdiğiniz kayıtlardan hesaplanır ve nasıl hesaplandığı ekranda yazar. Yine de resmî işlemlerde kooperatif ekstresi, fatura ve veteriner görüşü esastır.' },
  ] },
  { grup: 'Güvenlik ve KVKK', sorular: [
    { s: 'Verilerimi başkası görebilir mi?', c: 'Hayır. Her işletmenin kayıtları veritabanı düzeyinde ayrıdır; yalnız sizin eklediğiniz kullanıcılar, yetkileri ölçüsünde görür.' },
    { s: 'Personelim parayı görür mü?', c: 'Personel rolündeki kullanıcı yalnız kendisine açılan günlük işleri (süt girişi, yem, tohumlama gibi) yapar; para ve yönetim ekranlarını görmez.' },
    { s: 'Çalışanım şifresini unuttu, ne yapacağım?', c: 'Çiftliğin sahibi Ayarlar › Kullanıcılar bölümünden ona yeni bir geçici şifre verir. Çalışan bu şifreyle girer ve kendi şifresini koyar.' },
    { s: 'e-Devlet şifremi istiyor musunuz?', c: 'Hayır, asla. Küpe sorgusu için yalnız küpe numarası yeterlidir. e-Devlet şifrenizi kimseyle paylaşmayın.' },
    { s: 'Verilerim nerede saklanıyor?', c: 'Veriler, hizmet sağlayıcımız Supabase\'in sunucularında şifreli bağlantıyla saklanır. Ayrıntılar KVKK aydınlatma metnindedir.' },
  ] },
  { grup: 'Kooperatifler', sorular: KOOP_SSS },
  { grup: 'Paketler ve ödeme', sorular: [
    { s: 'Ücretli mi?', c: `Agrovia şu an beta dönemindedir: bütün özellikler ücretsiz, süre ve hayvan sınırı yok, kart bilgisi istenmez. Beta bitince her işletmeye ${DENEME_GUN} gün ücretsiz deneme süresi verilir ve önceden haber verilir; kayıtlarınız silinmez.` },
    { s: 'Deneme bitince ne olur?', c: 'Kayıtlarınız silinmez. 20 hayvana kadar Ücretsiz pakette devam edersiniz. Daha büyük sürülerde paket seçmezseniz hesap salt okunur olur: kayıtlarınızı görür ve Excel\'e aktarırsınız, yeni kayıt yapılamaz.' },
    { s: 'Paketler neye göre değişiyor?', c: 'Bütün özellikler bütün paketlerde vardır. Hayvan sayısı, kullanıcı sayısı ve aylık yapay zekâ sorusu pakete göre değişir; Büyük pakette destek önceliklidir.' },
    { s: 'Kooperatif veya birlik olarak toplu kullanabilir miyiz?', c: 'Evet. Süt toplayan kooperatif ve birlikler için ayrı bir kooperatif paneli vardır: yönetici, süt toplayıcı ve üye çiftçi aynı uygulamayı kendi yetkisiyle kullanır (Kooperatifler sayfasına bakın). Kooperatifler 60 gün ücretsiz dener, sonra günlük süt miktarına göre öder; günde 10.000 litrenin üstü için teklif hazırlanır.' },
  ] },
];

export const PAKET_SSS: Soru[] = SSS.find((g) => g.grup === 'Paketler ve ödeme')!.sorular;
/** Ana sayfadaki kısa sorular (Sürüm 5.15); arama motoru verisi de buradan üretilir */
export const ANA_SAYFA_SSS: Soru[] = [
  { s: 'Bilgisayar bilmem, kullanabilir miyim?', c: 'Telefonda mesaj yazabiliyorsanız kullanırsınız. Günlük süt kaydı iki sayı yazmaktan ibarettir. Hesap açmadan önce örnek çiftlikte deneyebilirsiniz.' },
  { s: 'Kooperatifim kullanmıyorsa işime yarar mı?', c: 'Evet. Süt, hayvan, yem, görev ve gelir gider kayıtlarını kendi başınıza tutarsınız.' },
  { s: 'Resmî bir kurumun uygulaması mı?', c: 'Hayır. Agrovia’nın Tarım ve Orman Bakanlığı, TÜRKVET veya e-Devlet ile resmî bir bağı yoktur.' },
];

export const HESAPLAYICI_IKON = Calculator;
export const ADIM_IKON = ListChecks;

// ---- Özellikler sayfasındaki toplu kayıt adımları ve "Agrovia'nın farkı" bölümü (Sürüm 5.16). Rakip adı ve "tek", "ilk" gibi doğrulanamayan iddia yazılmaz; yalnız çalışan işler anlatılır.
export const TOPLU_ADIM: [string, string][] = [
  ['Listenizi açın', 'Uygulamadaki düğme, e-Devlet\'te üzerinize kayıtlı büyükbaş hayvanlar sayfasını açar. Girişi siz yaparsınız.'],
  ['PDF olarak kaydedin', 'Sayfadaki Yazdır düğmesiyle belgeyi telefonunuza kaydedin.'],
  ['Agrovia\'ya yükleyin', 'Küpe, doğum tarihi, ırk, cinsiyet ve anne küpesi belgeden okunur.'],
  ['Bakın, onaylayın', 'Kayıtlı olanlar atlanır, eksik satırlar işaretlenir. Ekle deyince hepsi sürünüze girer.'],
];
export const FARKLAR: { b: string; m: string }[] = [
  { b: 'Kooperatifin yazdığı süt, çiftçinin karnesine düşer', m: 'Kooperatif Agrovia kullanıyorsa ölçülen sütü iki taraf da görür. Çiftçi yanlış gördüğü kayda itiraz eder, yönetici cevaplar.' },
  { b: 'Çiftliğin tamamı aynı yerde', m: 'Süt, hayvan, tohumlama, aşı, yem stoku, rasyon, görev ve gelir gider ayrı programlara dağılmaz.' },
  { b: 'Küpeyi yazmak yerine fotoğrafını çekin', m: 'Numara telefonunuzda okunur; e-Devlet\'te görünen doğum tarihi, ırk ve cinsiyet forma gelir.' },
  { b: 'Ahırda internet yokken süt yazılır', m: 'Çiftlikteki süt kaydı telefonda bekler, bağlantı gelince gönderilir. Diğer kayıtlar için internet gerekir.' },
  { b: 'Herkes yetkisi kadarını görür', m: 'Süt toplayıcı fiyatı görmez. Çalışan, yalnız kendisine açılan işleri görür.' },
  { b: 'Kayıtlarınız sizde kalır', m: 'İstediğiniz gün Excel dosyası olarak indirirsiniz.' },
];
export const DEFTER_FARK: [string, string, string][] = [
  ['Yeni sürü kaydı', 'Her hayvan tek tek yazılır', 'e-Devlet listenizle toplu eklenir'],
  ['Doğum günü', 'Takvimden sayılır', 'Tohumlama tarihinden hesaplanır, yaklaşınca hatırlatılır'],
  ['Ay sonu süt', 'Günler toplanır', 'Toplam her gün hazırdır'],
  ['Kooperatif hesabı', 'Fişler karşılaştırılır', 'Süt, yem, kesinti ve ödeme aynı karnede'],
  ['Yem', 'Bitince fark edilir', 'Kaç gün yeteceği yazar, azalınca uyarır'],
];
