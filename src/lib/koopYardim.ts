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
  { id: 'tanitim', baslik: 'Kooperatif paneli', ozet: 'En çok kullanacağınız bölümler: Özet, Süt alımı, Üyeler ve Finans.',
    adimlar: ['Özet: bu ay ve dün toplanan süt, bugün kaç üyenin sütü girildi, grafik.', 'Süt alımı: her gün üyelerin sütünü defter gibi girdiğiniz çizelge.', 'Üyeler: üye listesi, üye ekleme ve davet kodları.', 'Finans: ay sonunda üye başı süt ve ödenecek tutar (Aylık hesap), cari hesaplar ve ödeme listesi.'],
    goster: [
      { s: 'dugme:Özet', m: 'Özet: kooperatifin günlük ve aylık süt durumu burada.', tikla: false, yol: '/kooperatif' },
      { s: 'dugme:Süt alımı', m: 'Süt alımı: her gün üyelerin sütünü buradan girersiniz.', tikla: false },
      { s: 'dugme:Üyeler', m: 'Üyeler: üye listeniz, yeni üye ekleme ve davet kodları.', tikla: false },
      { s: 'dugme:Finans', m: 'Finans: ay sonunda her üyenin sütü ve tutarı, cari hesaplar, ödeme listesi.', tikla: false },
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
  { id: 'excel', baslik: 'Üye listenizi Excel\'den ekleyin', ozet: 'Üyeler Excel\'de duruyorsa tek tek yazmanıza gerek yok: dosyayı yükleyin ya da kopyalayıp yapıştırın.',
    adimlar: ['Excel\'de üye listesini seçip kopyalayın (Ctrl+C). Sütunlar: Üye no, Ad soyad, Telefon, Köy.', 'Üyeler > "Üye ve bakiye yükle"ye, açılan pencerede "Listeyi kopyalayıp yapıştırın"a basın.', 'Kutuya yapıştırın (Ctrl+V). Kaç yeni üye ekleneceği hemen yazılır.', '"Üyeleri ekle"ye basın. Kayıtlı üye no\'lar atlanır.'],
    kontrol: (s, b) => s.uye >= b.uye + 2, tamam: 'Üye listesi eklendi.',
    goster: [
      { s: 'dugme:Üye ve bakiye yükle', m: '"Üye ve bakiye yükle"ye basın.', yol: '/kooperatif/uyeler' },
      { s: 'dugme:Listeyi kopyalayıp yapıştırın', m: 'Yalnız üye listesi ekleyecekseniz buraya basın. Yem fiyatı ve borçları da yüklemek isterseniz yukarıdaki şablonu kullanın.' },
      { s: 'etiket:Liste', m: 'Excel\'de kopyaladığınız listeyi buraya yapıştırın. İlk satır başlık olabilir.', tikla: false },
    ] },
  { id: 'sut', baslik: 'Günlük süt alımını girin', ozet: 'Her gün toplanan sütü defter gibi tek ekranda girersiniz.',
    adimlar: ['Süt alımı sekmesine geçin; tarih bugündür.', 'Üyenin satırındaki kutuya sütünü litre olarak yazın. Soluk sayı önceki günün sütüdür.', 'Enter ile alttaki üyeye geçin.', 'Alttaki "Kaydet"e basın.'],
    kontrol: (s, b) => s.sut > b.sut, tamam: 'Süt alımı kaydedildi.',
    goster: [
      { s: 'etiket:Tarih', m: 'Hangi günün sütünü giriyorsanız tarihi seçin. Bugün hazır gelir.', tikla: false, yol: '/kooperatif/sut' },
      { s: 'css:.koop-tablo tbody input', m: 'Üyenin sütünü litre olarak yazın, Enter ile alttaki üyeye geçin.', tikla: false },
      { s: 'css:.koop-alt .btn', m: 'Hepsini yazınca "Kaydet"e basın. Kaç değişiklik olduğu düğmede yazar.', tikla: false },
    ] },
  { id: 'ozet', baslik: 'Özeti okuyun', ozet: 'Sabah ilk bakacağınız yer: bekleyen işler, süt ve para tek sayfada.',
    adimlar: ['En üstte bekleyen işler durur: girilmemiş süt fiyatı, itirazlar, sütü eksik üyeler, götürülecek yem. Dokununca ilgili yer açılır.', 'Altında dün ve bu ay toplanan süt, üyelere ödenecek para ve üyelerin borcu yazar.', 'Grafik son 30 günü, sağdaki liste bu ay en çok süt veren üyeleri gösterir.'],
    goster: [
      { s: 'css:.koop-bekleyen||css:.koop-bugun', m: 'Bugün bekleyen işler burada. Bir satıra dokunun, ilgili yer açılır.', tikla: false, yol: '/kooperatif' },
      { s: 'css:.koop-iki .card', m: 'Son 30 günün günlük süt grafiği. Çubuğa dokununca o günün sütü çıkar.', tikla: false },
    ] },
  { id: 'hesap', baslik: 'Ay sonu: aylık hesap', ozet: 'Ay sonunda her üyenin toplam sütü ve ödenecek tutarı tek listede.',
    adimlar: ['Finans > Aylık hesap\'a geçin, ayı seçin.', 'O ayın süt fiyatını (₺/L) yazıp "Kaydet"e basın; her üyenin tutarı hesaplanır.', '"Excel\'e indir" ile listeyi indirin ya da "Yazdır" ile çıktısını alın.'],
    goster: [
      { s: 'etiket:Ay', m: 'Hesabını çıkaracağınız ayı seçin.', tikla: false, yol: '/kooperatif/hesap' },
      { s: 'etiket:Süt fiyatı (₺ / L)', m: 'O ayın litre fiyatını yazıp Kaydet\'e basın; tutarlar hesaplanır.', tikla: false },
      { s: "dugme:Excel'e indir", m: 'Listeyi Excel dosyası olarak indirir. Yanındaki "Yazdır" kâğıda döker.', tikla: false },
    ] },
  { id: 'davet', baslik: 'Davet kodu', ozet: 'Her üyenin bir davet kodu var. Üye bu kodla kendi Agrovia\'sından kooperatife bağlanır.',
    adimlar: ['Üyeler\'de bir üyeye dokunun.', 'Açılan sayfada davet kodu (ör. K7M-4PX) yazar.', 'Kodu üyeye verin. Üye kendi Agrovia\'sında Ayarlar > Kooperatifim\'e yazınca bağlanır; girdiğiniz süt onun uygulamasında görünür ve tek dokunuşla karnesine aktarılır.'],
    goster: [
      { s: 'css:.koop-uyeler button', m: 'Bir üyeye dokunun.', yol: '/kooperatif/uyeler' },
      { s: 'css:.sheet.show .koop-kod||css:.sheet.show .koop-detay-ust||css:.koop-detay-ust', m: 'Üyenin davet kodu burada yazar; üye bu kodu kendi Agrovia\'sına yazınca bağlanır. "Agrovia\'da bağlı" yazıyorsa üye zaten bağlanmıştır, kod gerekmez.', tikla: false },
    ] },
];

/** `yonetici`: süt toplayıcının ekranında olmayan iş (Agrovia AI toplayıcıyı yöneticisine yönlendirir). `id` adreste kullanılır: /kooperatif?yardim=<id> */
export const KOOP_YARDIM: { id: string; soru: string; adimlar: string[]; yonetici?: true }[] = [
  { id: 'aylik-hesap', yonetici: true, soru: 'Ay sonu üye hesabını nasıl çıkarırım?', adimlar: ['Finans > Aylık hesap\'ta ayı seçin.', 'O ayın süt fiyatını (₺/L) yazıp "Kaydet"e basın.', 'Her üyenin günü, toplam sütü ve tutarı listelenir. "Excel\'e indir" veya "Yazdır" ile alın. Yem, avans ve kesinti bu listede düşülmez; onlar düşülmüş net tutar Finans > Ödeme listesi\'ndedir.'] },
  { id: 'uye-ekle', yonetici: true, soru: 'Üye nasıl eklenir?', adimlar: ['Üyeler > "Üye ekle".', 'Ad soyadı yazın (üye no hazır gelir; telefon ve köy isteğe bağlı).', '"Üyeyi ekle"ye basın.'] },
  { id: 'excel', yonetici: true, soru: 'Excel\'deki üye listemi nasıl eklerim?', adimlar: ['Üyeler > "Üye ve bakiye yükle"ye basın. "Şablonu indir" ile gelen dosyayı doldurup "Dosya seç" ile yükleyin.', 'Yalnız üye listesi ekleyecekseniz aynı pencerede "Listeyi kopyalayıp yapıştırın"a basın: Excel\'de listeyi kopyalayıp kutuya yapıştırın. Sütunlar: Üye no, Ad soyad, Telefon, Köy (sırası önemli değil, başlık satırı varsa tanınır). İsterseniz "CSV dosyası seç" ile dosya da seçebilirsiniz.', '"Üyeleri ekle". Kayıtlı üye no\'lar atlanır, eksik satırlar bildirilir.'] },
  { id: 'sut-gir', soru: 'Günlük süt nasıl girilir?', adimlar: ['Süt alımı sekmesinde tarihi seçin.', 'Her üyenin kutusuna sütünü litre olarak yazın (soluk sayı önceki günün sütü). Enter alttaki üyeye geçer.', '"Kaydet"e basın.', 'Kimin eksik kaldığını görmek için "Yalnız sütü girilmeyenleri göster"i açın.'] },
  { id: 'sabah-aksam', soru: 'Sütü sabah ve akşam ayrı topluyoruz, nasıl girerim?', adimlar: ['Yönetici Süt alımı sayfasının en altındaki "Süt toplama: … • Değiştir"e basıp "Sabah ve akşam"ı seçer (iki günde bir toplanıyorsa onu seçer).', 'Süt alımı\'nda tarihin yanından Sabah veya Akşam\'ı seçin; saat 14\'ten önce Sabah kendiliğinden seçilir.', 'Sütleri yazıp "Kaydet"e basın. Üyenin o günkü toplamı (sabah + akşam) karnesine kendiliğinden yazılır.', 'Çiftçi kendi sağımını yine kendi uygulamasına girer; kooperatifin girdiği süt teslimat olarak görünür.'] },
  { id: 'sut-duzelt', soru: 'Yanlış girdiğim sütü nasıl düzeltirim veya silerim?', adimlar: ['Süt alımı\'nda o günün tarihini seçin.', 'Düzeltmek için kutudaki miktarı değiştirip "Kaydet"e basın.', 'Silmek için üyenin kutusuna dokunun, altında çıkan "Kaydı sil"e basıp onaylayın.', 'Süt toplayıcı kaydettiği sütü değiştiremez; düzeltmeyi kooperatif yöneticisi yapar.'] },
  { id: 'internetsiz', soru: 'İnternet yokken süt girilir mi, girdiğim kaybolur mu?', adimlar: ['Bu özellik süt toplayıcı içindir. Üye listesi telefona bir kez indikten sonra internet yokken de Süt alımı açılır.', 'Sütü yazıp "Kaydet"e basın. Kayıt telefonda saklanır, satırda "Telefonda bekliyor" yazar; internet gelince kendiliğinden gönderilir. Yeniden girmeyin.', 'Gönderilene kadar miktarı düzeltebilirsiniz.', 'Gönderilemeyen kayıt silinmez: Süt alımı\'nın en üstünde nedeniyle durur. Yöneticinize bildirin ya da "Telefondan sil"e basın.', 'Kayıt gönderilmeden çıkış yapmayın, telefonu değiştirmeyin. Kalite kaydı, yem teslimi ve konum için internet gerekir.'] },
  { id: 'uye-kapat', yonetici: true, soru: 'Kooperatiften ayrılan üyeyi nasıl kapatırım?', adimlar: ['Üyeler\'de üyeye dokunun > "Bilgilerini düzenle".', '"Üye aktif"i kapatıp kaydedin. Geçmiş kayıtları kalır, süt alımı listesinde görünmez.', 'Listede görmek için "Ayrılan üyeleri de göster"i açın.'] },
  { id: 'davet', yonetici: true, soru: 'Davet kodu ne işe yarar?', adimlar: ['Her üyenin bir davet kodu vardır (üyeye dokununca görünür).', 'Üye bu kodu kendi Agrovia\'sında Ayarlar > Kooperatifim\'e yazar; bağlanınca girdiğiniz süt onun uygulamasında görünür. Üye listesinde "Bağlı" yazar.'] },
  { id: 'cari', yonetici: true, soru: 'Üyeye ödeme, avans veya kesinti nasıl girilir?', adimlar: ['Finans > Cari hesaplar\'da "Kayıt ekle"ye basın; türünü (ödeme, avans, kesinti, tahsilat), üyeyi, tutarı ve tarihi seçip kaydedin.', 'Üyenin borcunu ve alacağını görmek için listede üyeye dokunun; hesap ekstresi açılır. Artı bakiye kooperatifin üyeye borçlu olduğunu, eksi bakiye üyenin kooperatife borçlu olduğunu gösterir.', 'Süt bedeli Finans > Aylık hesap\'ta girdiğiniz fiyattan, yem satışları Depo\'dan kendiliğinden gelir; bunları elle yazmayın.'] },
  { id: 'odeme-listesi', yonetici: true, soru: 'Ay sonu ödeme listesi nasıl hazırlanır?', adimlar: ['Önce Finans > Aylık hesap\'ta o ayın süt fiyatını kaydedin.', 'Finans > Ödeme listesi\'nde ayı seçin. Ödenecek tutar: süt bedelinden yem, avans, kesinti ve yapılmış ödemeler düşülmüş nettir.', 'Şimdi ödemeyeceğiniz üyelerin işaretini kaldırın, "Ödendi işaretle"ye basın, tarihi seçip "Ödendi olarak kaydet"e basın. Ödemeler üyelerin carisine yazılır.'] },
  { id: 'mustahsil', yonetici: true, soru: 'Müstahsil dökümü nasıl hazırlanır, stopaj ve Bağ-Kur nasıl kesilir?', adimlar: ['Önce Finans > Aylık hesap\'ta o ayın süt fiyatını kaydedin.', 'Finans > Müstahsil dökümü\'nde "Oranları gir"e basıp stopaj, Bağ-Kur ve borsa payı yüzdelerini yazın. Oranları mali müşavirinize sorun; Agrovia oran önermez. Kesilmeyecek olana 0 yazın.', 'Bağ-Kur kesilmeyecek üye varsa üyenin adına dokunup "Bu üyeden Bağ-Kur kesilmesin"i işaretleyin.', 'Ay bitince "Kesintileri carilere işle"ye basın; tutarlar üyelerin carisine yazılır ve ödeme listesinden düşer. "Excel\'e indir" ile listeyi muhasebecinize verin. Liste müstahsil makbuzunun yerine geçmez.'] },
  { id: 'kredi-limiti', yonetici: true, soru: 'Üyeye borç (kredi) limiti nasıl konur?', adimlar: ['Finans > Cari hesaplar\'da "Genel limiti değiştir" ile bütün üyeler için tek limit yazın.', 'Bir üyeye farklı limit vermek için üyeye dokunup hesap ekstresinden üyeye özel limit yazın.', 'Cariye yem satışı limiti aşarsa kırmızı uyarı çıkar; satış yalnız yönetici onaylarsa kaydedilir.'] },
  { id: 'yem-sat', yonetici: true, soru: 'Üyeye yem satışı nasıl girilir?', adimlar: ['Depo\'da "Yem sat"a basın; üyeyi, yemi ve miktarı seçin. Birim fiyat fiyat listesinden gelir.', 'Ödemeyi seçin: "Cariye yaz" üyenin borcuna yazar ve ay sonunda süt ödemesinden düşülür; "Peşin" cariye yazmaz.', 'Teslimi seçin (Depodan aldı veya Araçla götürüldü), "Satışı kaydet"e basın. Miktar depodan düşer.', 'Yem fiyatlarını Özet\'teki "Yem fiyatları" kartından değiştirirsiniz.'] },
  { id: 'depo-stok', yonetici: true, soru: 'Depodaki yem stoğu nasıl tutulur?', adimlar: ['Depo > Stok\'ta yeme dokunun ve ilk iş olarak "Sayım" ile depodaki miktarı girin.', 'Fabrikadan yem gelince "Fabrikadan alış", bozulan veya kaybolan için "Fire / kayıp" girin. Satışlar kendiliğinden düşer.', 'Aynı yerde kritik seviyeyi yazarsanız stok o seviyeye inince "Azaldı" uyarısı çıkar.'] },
  { id: 'kalite', yonetici: true, soru: 'Süt kalitesi tahlili ve kalite primi nasıl girilir?', adimlar: ['Finans > Süt kalitesi\'nde "Tahlil gir"e basıp üyenin tahlil sonucunu ve tarihini yazın.', '"Prim kuralları" ile hangi değere ne kadar prim veya kesinti uygulanacağını belirleyin.', '"Primleri cariye işle" ile ayın primleri üyelerin carisine yazılır.'] },
  { id: 'bsks', yonetici: true, soru: 'BSKS icmali nasıl hazırlanır?', adimlar: ['Finans > BSKS icmal\'de ayı seçin; üyelerin süt miktarları kendiliğinden gelir.', 'Her üyenin işletme numarasını ve sağmal inek sayısını bir kez yazıp "Bilgileri kaydet"e basın.', '"Excel\'e indir" ile listeyi alın. TC kimlik numarası Agrovia\'da tutulmaz; dosyaya siz eklersiniz.'] },
  { id: 'calisan', yonetici: true, soru: 'Süt toplayıcı veya çalışan nasıl eklenir?', adimlar: ['Çalışanlar > "Çalışan ekle"ye basın; adını yazın, görevini (süt toplayıcı veya yönetici) seçin.', 'Süt toplayıcı için "Davet kodu oluştur"a basıp kodu WhatsApp ile gönderin; şifresini kendisi belirler. Kod 3 gün geçerlidir ve bir kez kullanılır.', 'Hesabı siz açmak isterseniz "Ben açayım"ı seçin: kullanıcı adını ve geçici şifreyi çalışana verin; ilk girişte kendi şifresini belirler.', 'Çalışana dokunup "Üyelerini ata" ile hangi üyelerin sütünü toplayacağını seçin. "Ekranını önizle" ile onun ne gördüğüne bakabilirsiniz.', 'İşten ayrılan çalışanı aynı yerden "Pasifleştir" ile kapatın; girdiği kayıtlar kalır.'] },
  { id: 'itiraz', yonetici: true, soru: 'Üye süt kaydına itiraz etti, nasıl cevap veririm?', adimlar: ['Özet\'te bekleyen işlerden "itiraz" satırına dokunun; itiraz yoksa satır görünmez.', 'Kayıt doğruysa "Kayıt doğru"ya basın, isterseniz üyeye not yazın. Yanlışsa "Kaydı düzelt" ile Süt alımı\'nda o gün ve üye açılır.', 'Sonuç üyenin kendi uygulamasında görünür.'] },
  { id: 'konum', yonetici: true, soru: 'Süt toplayıcının nerede olduğunu nasıl görürüm?', adimlar: ['Çalışanlar > "Mesai saatleri" kartında mesai günlerini ve saatlerini girin (kurulumda da sorulur). Konum yalnız bu saatlerde alınır.', 'Toplayıcı kendi telefonunda uygulamayı açınca konum paylaşımını okuyup onaylar; mesai boyunca ekranında "Konumunuz paylaşılıyor" yazar.', 'Çalışanlar > "Konumlar" haritasında her toplayıcının günlük güzergâhını, süt kaydı yaptığı yerleri ve son konumunu görürsünüz. Konum uygulama açıkken birkaç dakikada bir alınır; telefon cepte kilitliyken alınmaz. Kayıtlar 90 gün sonra silinir.'] },
  { id: 'uzak-kayit', yonetici: true, soru: '"Uzak kayıt" ne demek, toplama noktası nasıl onaylanır?', adimlar: ['Toplayıcı bir üyenin sütünü ilk kez kaydettiği yer, o üyenin toplama noktası olarak önerilir. Çalışanlar > Konumlar kartının altındaki "Toplama noktaları" bölümünde öneriyi Onayla (doğruysa) veya Kaldır (yanlışsa; sonraki süt kaydı yeniden önerir).', 'Nokta onaylandıktan sonra süt kaydı bu noktaya seçtiğiniz sınırdan (varsayılan 1 km) uzakta yapılırsa kayıt "uzak kayıt" olarak işaretlenir: haritada kırmızı halkalı görünür ve toplayıcının satırında yazar. Konum doğruluğu payı düşülür; süt kaydı engellenmez.', 'Üye gerçekten başka yerde süt veriyorsa uzak kaydın yanındaki "Noktayı buraya taşı" ile toplama noktasını yeni yere alın.'] },
  { id: 'rota', yonetici: true, soru: 'Süt toplama rotası nasıl kurulur?', adimlar: ['Rotalar sekmesinde "Rota ekle"ye basın: rotaya ad verin, süt toplayıcıyı seçin, vaktini (sabah, akşam, gün içinde) ve sıklığını (her gün, 2 günde bir, seçili günler veya serbest) seçin.', 'Rotayı açıp "Durak ekle" ile üyeleri uğrama sırasıyla ekleyin; köy adına dokununca o köyün rotasız üyelerinin hepsi seçilir. Sırayı oklarla değiştirir, ✕ ile çıkarırsınız. Bir üye yalnız bir rotada olur; başka rotadaki üyeyi eklerseniz oradan çıkar ve sütünü bu rotanın toplayıcısı toplar.', 'Rota kartında bugün kaç durağa uğrandığını, toplanan sütü, sıradaki durağı ve son 7 günü görürsünüz. Rota sayfasında duraklar haritada numaralı görünür, planlanan km ve son 14 gün yazar.'] },
  { id: 'rota-topla', soru: 'Rotamda toplamaya nasıl başlarım, nasıl bitiririm?', adimlar: ['Özet\'teki "Bugünkü rotalarım"dan "Toplamaya başla"ya basın; rotanın günü olmasa da başlatılabilir.', 'Süt alımı rotanın sırasıyla açılır, sıradaki durak vurgulanır. Sütü yazıp kaydedin; üye o gün süt vermediyse "Süt yok"a basın.', 'İşiniz bitince "Bitir"e basın. Kaydettiğiniz süt yanlışsa düzeltmesini kooperatif yöneticinizden isteyin.'] },
  { id: 'yem-goturme', soru: 'Üyeye yem nasıl götürülür, teslim nasıl işaretlenir?', adimlar: ['Yönetici Depo > Götürülecek bölümünde "Yem gönder"e basar: üyeyi, yemi, kaç torba olduğunu, kimin götüreceğini (önce üyenin süt toplayıcısı gelir) ve hangi gün götürüleceğini seçer. Bu kayıt bekler: depodan düşmez, cariye yazılmaz.', 'Götürecek çalışan telefonunda Özet\'teki "Götürülecek yem" kartında listeyi görür (fiyat görmez). Süt alımında da o üyenin satırında "yem" rozeti çıkar. Yemi bırakınca "Teslim ettim" der ve yemi bıraktığı yerin fotoğrafını çeker (fotoğrafsız teslim olmaz).', 'Teslim edilince bugünün tarihiyle depodan düşer; "Cariye yaz" seçildiyse üyenin carisine borç olur ve gönderi Satışlar\'a geçer. Çalışan işaretleyemezse yönetici gönderiye dokunup "Teslim edildi" diyebilir. Götüreni değiştirmek veya iptal etmek de oradan yapılır.', 'Üye, çiftlik uygulamasının Yem sayfasında yemin yolda olduğunu ve kimin getireceğini, teslim edilince de teslimi ve bırakıldığı yerin fotoğrafını görür; "Stoğuma ekle" ile kendi yem stoğuna tek dokunuşla ekler.'] },
  { id: 'ciftlige-gec', soru: 'Çiftliğim de var, ona nasıl geçerim?', adimlar: ['Sağ üstteki kişi simgesine (Hesabım) basın.', '"Çiftlik uygulamasına geç"e basın.', 'Geri dönmek için çiftlik uygulamasında Diğer > Kooperatif paneli.'] },
  { id: 'hesabim', soru: 'Yazıyı nasıl büyütürüm, rengi nasıl değiştiririm, nasıl çıkarım?', adimlar: ['Sağ üstteki kişi simgesine (Hesabım) basın.', '"Yazı boyutu"ndan Normal, Büyük veya Çok büyük seçin. Renkler "Renkleri değiştir"in içindedir; bu seçimler yalnız sizin ekranınızı değiştirir.', 'Çıkmak için en alttaki "Çıkış yap"a basın. Yardım ve sorun bildirme de aynı yerdedir.'] },
  { id: 'bakiye-yukle', yonetici: true, soru: 'Üyelerin eski borç ve alacaklarını Excel\'den nasıl yüklerim?', adimlar: ['Üyeler > "Üye ve bakiye yükle"ye, sonra "Şablonu indir"e basın.', 'Dosyada her üyenin borcunu veya alacağını kendi sütununa yazın, dosyayı kaydedin.', '"Dosya seç" ile yükleyin. Kimin ne kadar borçlu veya alacaklı yazılacağı liste olarak gösterilir; kontrol edip onaylayınca kaydedilir.', 'Hatalı satır varsa hiçbir şey kaydedilmez; satır numarası söylenir. Aynı dosyayı ikinci kez yüklemek borcu iki kez yazmaz.'] },
];
