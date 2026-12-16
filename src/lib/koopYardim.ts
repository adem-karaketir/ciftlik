/**
 * Kooperatif paneli başlangıç rehberi ve yardım soruları (Sürüm 3.76).
 * Çiftlik rehberiyle aynı düzen: adım adım, "Bana göster" ile basılacak yer parlayarak işaretlenir.
 */
import type { Isaret } from './yardim';

export interface KoopSayim { uye: number; sut: number }
export interface KoopRehberAdim {
  id: string; baslik: string; ozet: string; adimlar: string[];
  /** adım başladığındaki sayıma göre "yapıldı" mı */
  kontrol?: (simdi: KoopSayim, bas: KoopSayim) => boolean;
  tamam?: string;
  goster?: Isaret[];
}

export const KOOP_REHBER: KoopRehberAdim[] = [
  { id: 'tanitim', baslik: 'Kooperatif paneli', ozet: 'Dört bölüm var: Özet, Süt alımı, Üyeler ve Aylık hesap.',
    adimlar: ['Özet: bu ay ve dün toplanan süt, bugün kaç üyenin sütü girildi, grafik.', 'Süt alımı: her gün üyelerin sütünü defter gibi girdiğiniz çizelge.', 'Üyeler: üye listesi, üye ekleme ve davet kodları.', 'Aylık hesap: ay sonunda üye başı süt ve ödenecek tutar.'],
    goster: [
      { s: 'dugme:Özet', m: 'Özet: kooperatifin günlük ve aylık süt durumu burada.', tikla: false, yol: '/kooperatif' },
      { s: 'dugme:Süt alımı', m: 'Süt alımı: her gün üyelerin sütünü buradan girersiniz.', tikla: false },
      { s: 'dugme:Üyeler', m: 'Üyeler: üye listeniz, yeni üye ekleme ve davet kodları.', tikla: false },
      { s: 'dugme:Aylık hesap', m: 'Aylık hesap: ay sonunda her üyenin sütü ve ödenecek tutar.', tikla: false },
      { s: 'dugme:Kooperatif paneli yardımı', m: 'Takıldığınızda bu ? düğmesine basın; sorular ve rehber burada.', tikla: false },
    ] },
  { id: 'uye', baslik: 'İlk üyenizi ekleyin', ozet: 'Süt alımı girmek için önce üyeler gerekir. Bir üyeyi birlikte ekleyelim.',
    adimlar: ['Üyeler sekmesine geçin.', '"Üye ekle"ye basın.', 'Üye no hazır gelir; ad soyadı yazın (telefon ve köy isteğe bağlı).', '"Üyeyi ekle"ye basın.'],
    kontrol: (s, b) => s.uye > b.uye, tamam: 'Üye eklendi. Üyeye bir davet kodu verildi.',
    goster: [
      { s: 'dugme:Üye ekle', m: '"Üye ekle"ye basın.', yol: '/kooperatif/uyeler' },
      { s: 'etiket:Ad soyad', m: 'Üyenin adını ve soyadını yazın. Üye no kendiliğinden gelir, isterseniz değiştirin.', tikla: false },
      { s: 'dugme:Üyeyi ekle', m: '"Üyeyi ekle"ye basın.' },
    ] },
  { id: 'excel', baslik: 'Üye listenizi Excel\'den ekleyin', ozet: 'Üyeler Excel\'de duruyorsa tek tek yazmanıza gerek yok: kopyalayıp yapıştırın.',
    adimlar: ['Excel\'de üye listesini seçip kopyalayın (Ctrl+C). Sütunlar: Üye no, Ad soyad, Telefon, Köy.', 'Üyeler > "Excel\'den ekle"ye basın.', 'Kutuya yapıştırın (Ctrl+V). Kaç yeni üye ekleneceği hemen yazılır.', '"Üyeleri ekle"ye basın. Kayıtlı üye no\'lar atlanır.'],
    kontrol: (s, b) => s.uye >= b.uye + 2, tamam: 'Üye listesi eklendi.',
    goster: [
      { s: "dugme:Excel'den ekle", m: '"Excel\'den ekle"ye basın.', yol: '/kooperatif/uyeler' },
      { s: 'etiket:Liste', m: 'Excel\'de kopyaladığınız listeyi buraya yapıştırın. İlk satır başlık olabilir.', tikla: false },
    ] },
  { id: 'sut', baslik: 'Günlük süt alımını girin', ozet: 'Her gün toplanan sütü defter gibi tek ekranda girersiniz.',
    adimlar: ['Süt alımı sekmesine geçin; tarih bugündür.', 'Üyenin satırındaki kutuya kilosunu yazın. Soluk sayı önceki günün kilosudur.', 'Enter ile alttaki üyeye geçin.', 'Alttaki "Kaydet"e basın.'],
    kontrol: (s, b) => s.sut > b.sut, tamam: 'Süt alımı kaydedildi.',
    goster: [
      { s: 'etiket:Tarih', m: 'Hangi günün sütünü giriyorsanız tarihi seçin. Bugün hazır gelir.', tikla: false, yol: '/kooperatif/sut' },
      { s: 'css:.koop-tablo tbody input', m: 'Üyenin kilosunu yazın, Enter ile alttaki üyeye geçin.', tikla: false },
      { s: 'css:.koop-alt .btn', m: 'Hepsini yazınca "Kaydet"e basın. Kaç değişiklik olduğu düğmede yazar.', tikla: false },
    ] },
  { id: 'ozet', baslik: 'Özeti okuyun', ozet: 'Sabah ilk bakacağınız yer: bugün kimin sütü eksik, ay nasıl gidiyor.',
    adimlar: ['"Bugün girilen" kutusu kaç üyenin sütünün girildiğini gösterir; dokununca Süt alımı açılır.', 'Bu ay ve dün toplanan sütün yanında önceki döneme göre artış/azalış yazar.', 'Grafik son 30 günü, sağdaki liste bu ay en çok süt veren üyeleri gösterir.'],
    goster: [
      { s: 'css:.koop-bugun', m: 'Bugün kaç üyenin sütü girildi? Eksik varsa dokunun, Süt alımı açılır.', tikla: false, yol: '/kooperatif' },
      { s: 'css:.koop-iki .card', m: 'Son 30 günün günlük süt grafiği. Çubuğa dokununca o günün kilosu çıkar.', tikla: false },
    ] },
  { id: 'hesap', baslik: 'Ay sonu: aylık hesap', ozet: 'Ay sonunda her üyenin toplam sütü ve ödenecek tutarı tek listede.',
    adimlar: ['Aylık hesap sekmesine geçin, ayı seçin.', 'O ayın süt fiyatını (₺/L) yazıp "Kaydet"e basın; her üyenin tutarı hesaplanır.', '"Excel\'e indir" ile listeyi indirin ya da "Yazdır" ile çıktısını alın.'],
    goster: [
      { s: 'etiket:Ay', m: 'Hesabını çıkaracağınız ayı seçin.', tikla: false, yol: '/kooperatif/hesap' },
      { s: 'etiket:Süt fiyatı (₺ / L)', m: 'O ayın litre fiyatını yazıp Kaydet\'e basın; tutarlar hesaplanır.', tikla: false },
      { s: "dugme:Excel'e indir", m: 'Listeyi Excel dosyası olarak indirir. Yanındaki "Yazdır" kâğıda döker.', tikla: false },
    ] },
  { id: 'davet', baslik: 'Davet kodu', ozet: 'Her üyenin bir davet kodu var. Üye bu kodla kendi Agrovia\'sından kooperatife bağlanır.',
    adimlar: ['Üyeler\'de bir üyeye dokunun.', 'Açılan sayfada davet kodu (ör. K7M-4PX) yazar.', 'Kodu üyeye verin. Üye kendi Agrovia\'sında Ayarlar > Kooperatifim\'e yazınca bağlanır; girdiğiniz süt onun uygulamasında görünür ve tek dokunuşla karnesine aktarılır.'],
    goster: [
      { s: 'css:.koop-uyeler button', m: 'Bir üyeye dokunun.', yol: '/kooperatif/uyeler' },
      { s: 'css:.koop-kod', m: 'Bu, üyenin davet kodu. Üye bu kodu kendi Agrovia\'sına yazınca bağlanır.', tikla: false },
    ] },
];

export const KOOP_YARDIM: { soru: string; adimlar: string[] }[] = [
  { soru: 'Ay sonu üye hesabını nasıl çıkarırım?', adimlar: ['Aylık hesap sekmesinde ayı seçin.', 'O ayın süt fiyatını (₺/kg) yazıp "Kaydet"e basın.', 'Her üyenin günü, toplam kilosu ve tutarı listelenir. "Excel\'e indir" veya "Yazdır" ile alın. Kesinti, yem ve avans bu listede düşülmez.'] },
  { soru: 'Üye nasıl eklenir?', adimlar: ['Üyeler > "Üye ekle".', 'Ad soyadı yazın (üye no hazır gelir; telefon ve köy isteğe bağlı).', '"Üyeyi ekle"ye basın.'] },
  { soru: 'Excel\'deki üye listemi nasıl eklerim?', adimlar: ['Excel\'de listeyi seçip kopyalayın. Sütunlar: Üye no, Ad soyad, Telefon, Köy (sırası önemli değil, başlık satırı varsa tanınır).', 'Üyeler > "Excel\'den ekle" > kutuya yapıştırın. İsterseniz "CSV dosyası seç" ile dosya da seçebilirsiniz.', '"Üyeleri ekle". Kayıtlı üye no\'lar atlanır, eksik satırlar bildirilir.'] },
  { soru: 'Günlük süt nasıl girilir?', adimlar: ['Süt alımı sekmesinde tarihi seçin.', 'Her üyenin kutusuna kilosunu yazın (soluk sayı önceki günün kilosu). Enter alttaki üyeye geçer.', '"Kaydet"e basın.'] },
  { soru: 'Sütü sabah ve akşam ayrı topluyoruz, nasıl girerim?', adimlar: ['Yönetici Süt alımı sayfasının üstündeki "Süt toplama: … • Değiştir"e basıp "Sabah ve akşam"ı seçer (iki günde bir toplanıyorsa onu seçer).', 'Süt alımı\'nda tarihin yanından Sabah veya Akşam\'ı seçin; saat 14\'ten önce Sabah kendiliğinden seçilir.', 'Kiloları yazıp "Kaydet"e basın. Üyenin o günkü toplamı (sabah + akşam) karnesine kendiliğinden yazılır.', 'Çiftçi kendi sağımını yine kendi uygulamasına girer; kooperatifin girdiği süt teslimat olarak görünür.'] },
  { soru: 'Yanlış girdiğim sütü nasıl düzeltirim veya silerim?', adimlar: ['Süt alımı\'nda o günün tarihini seçin.', 'Kutudaki kiloyu düzeltin; silmek için kutuyu boşaltın.', '"Kaydet"e basın.'] },
  { soru: 'Kooperatiften ayrılan üyeyi nasıl kapatırım?', adimlar: ['Üyeler\'de üyeye dokunun > "Bilgilerini düzenle".', '"Üye aktif"i kapatıp kaydedin. Geçmiş kayıtları kalır, süt alımı listesinde görünmez.', 'Listede görmek için "Ayrılan üyeleri de göster"i açın.'] },
  { soru: 'Davet kodu ne işe yarar?', adimlar: ['Her üyenin bir davet kodu vardır (üyeye dokununca görünür).', 'Üye bu kodu kendi Agrovia\'sında Ayarlar > Kooperatifim\'e yazar; bağlanınca girdiğiniz süt onun uygulamasında görünür. Üye listesinde "Bağlı" yazar.'] },
  { soru: 'Süt toplayıcının nerede olduğunu nasıl görürüm?', adimlar: ['Çalışanlar > "Mesai saatleri" kartında mesai günlerini ve saatlerini girin (kurulumda da sorulur). Konum yalnız bu saatlerde alınır.', 'Toplayıcı kendi telefonunda uygulamayı açınca konum paylaşımını okuyup onaylar; mesai boyunca ekranında "Konumunuz paylaşılıyor" yazar.', 'Çalışanlar > "Konumlar" haritasında her toplayıcının günlük güzergâhını, süt kaydı yaptığı yerleri ve son konumunu görürsünüz. Konum uygulama açıkken birkaç dakikada bir alınır; telefon cepte kilitliyken alınmaz. Kayıtlar 90 gün sonra silinir.'] },
  { soru: '"Uzak kayıt" ne demek, toplama noktası nasıl onaylanır?', adimlar: ['Toplayıcı bir üyenin sütünü ilk kez kaydettiği yer, o üyenin toplama noktası olarak önerilir. Çalışanlar > Konumlar kartının altındaki "Toplama noktaları" bölümünde öneriyi Onayla (doğruysa) veya Kaldır (yanlışsa; sonraki süt kaydı yeniden önerir).', 'Nokta onaylandıktan sonra süt kaydı bu noktaya seçtiğiniz sınırdan (varsayılan 1 km) uzakta yapılırsa kayıt "uzak kayıt" olarak işaretlenir: haritada kırmızı halkalı görünür ve toplayıcının satırında yazar. Konum doğruluğu payı düşülür; süt kaydı engellenmez.', 'Üye gerçekten başka yerde süt veriyorsa uzak kaydın yanındaki "Noktayı buraya taşı" ile toplama noktasını yeni yere alın.'] },
  { soru: 'Süt toplama rotası nasıl kurulur?', adimlar: ['Rotalar sekmesinde "Rota ekle"ye basın: rotaya ad verin, süt toplayıcıyı seçin, vaktini (sabah, akşam, gün içinde) ve sıklığını (her gün, 2 günde bir, seçili günler veya serbest) seçin.', 'Rotayı açıp "Durak ekle" ile üyeleri uğrama sırasıyla ekleyin; köy adına dokununca o köyün rotasız üyelerinin hepsi seçilir. Sırayı oklarla değiştirir, ✕ ile çıkarırsınız. Bir üye yalnız bir rotada olur; başka rotadaki üyeyi eklerseniz oradan çıkar ve sütünü bu rotanın toplayıcısı toplar.', 'Rota kartında bugün kaç durağa uğrandığını, toplanan kg\'ı, sıradaki durağı ve son 7 günü görürsünüz. Rota sayfasında duraklar haritada numaralı görünür, planlanan km ve son 14 gün yazar.', 'Toplayıcı Özet\'teki "Bugünkü rotalarım"dan "Toplamaya başla" der; Süt alımı rotanın sırasıyla açılır, sıradaki durak vurgulanır. İşi bitince "Bitir" der. Rotanın günü olmasa da başlatılabilir.'] },
  { soru: 'Üyeye yem nasıl götürülür, teslim nasıl işaretlenir?', adimlar: ['Depo > Götürülecek bölümünde "Yem gönder"e basın: üyeyi, yemi, kaç torba olduğunu, kimin götüreceğini (önce üyenin süt toplayıcısı gelir) ve hangi gün götürüleceğini seçin. Bu kayıt bekler: depodan düşmez, cariye yazılmaz.', 'Götürecek çalışan telefonunda Özet\'teki "Götürülecek yem" kartında listeyi görür (fiyat görmez). Süt alımında da o üyenin satırında "yem" rozeti çıkar. Yemi bırakınca "Teslim ettim" der ve yemi bıraktığı yerin fotoğrafını çeker (fotoğrafsız teslim olmaz).', 'Teslim edilince bugünün tarihiyle depodan düşer; "Cariye yaz" seçildiyse üyenin carisine borç olur ve gönderi Satışlar\'a geçer. Çalışan işaretleyemezse siz gönderiye dokunup "Teslim edildi" diyebilirsiniz. Götüreni değiştirmek veya iptal etmek de oradan yapılır.', 'Üye, çiftlik uygulamasının Yem sayfasında yemin yolda olduğunu ve kimin getireceğini, teslim edilince de teslimi ve bırakıldığı yerin fotoğrafını görür; "Stoğuma ekle" ile kendi yem stoğuna tek dokunuşla ekler.'] },
  { soru: 'Çiftliğim de var, ona nasıl geçerim?', adimlar: ['Panelin sağ üstündeki traktör düğmesine basın; çiftlik uygulaması açılır.', 'Geri dönmek için çiftlik uygulamasında Diğer > Kooperatif paneli.'] },
];
