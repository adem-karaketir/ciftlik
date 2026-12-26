# 12 – Elektrik şeması (0.8, 26 Aralık 2026)

Şema: `electronics/AGRO_ROVER_L1_elektrik_semasi.pdf` (8 sayfa; 1. sayfa herkes için genel bakış). Kaynağı `electronics/sema.py`, denetim sonucu `electronics/denetim_sonuc.md`.

## Ana kararlar

1. **Durma yazılıma bağlı değil.** Stoplar, çarpma tamponları ve "basılı tut" düğmesi güvenlik rölelerine gider; röleler hem 48 V motor hattını hem frenleri iki ayrı kontakla keser. Kontrol kartı bu zinciri kuramaz ve atlayamaz.
2. **İlk araçta kablolu el kumandası.** Telsiz yerine 5 m kablo: kopan bağlantı kendiliğinden stop demektir ve sertifikalı telsiz almak gerekmez. Üç konumlu düğme bırakılınca kart aracı yumuşak durdurur; durdurmazsa 1 saniye sonra röle keser. Stop düğmesinde gecikme yoktur.
3. **15 hücreli batarya** (dolu 54,8 V). Motorun sınırı 60 V; 16 hücrede (58,4 V) pay kalmıyor.
4. **Fren direnci modülü.** Akım kesilince dönen motorların ürettiği gerilimi ısıya çevirir.
5. **Çarpma tamponlarında iki şerit.** İlk çizimde tek devre vardı; denetim, bir kontağın bozulmasının fark edilmeyeceğini gösterdi, iki kanala çevrildi.
6. **Kaldırıcı** yalnız araç dururken ve düğme basılıyken çalışır; bakım pimi takılıyken elektriği kesiktir.
7. **Lazer için bağlantı yoktur.** Raspberry Pi, internet ve bulut yalnız kayıt alır.

## Denetim ne gösterdi?

Program, çizilen devreyi okuyup kontakları tek tek açar ve kapatır. 17 durdurucunun her biri tek başına motoru, frenleri ve kaldırıcıyı kesti. Tek bir kontak yapışık veya kopukken bütün durdurucular yeniden denendi; hepsi kesti. Kapsam dışı kalanlar sonuç dosyasında yazılı. **Bu bir mantık denetimidir; gerçek deney, güvenlik düzeyi (PL) hesabı ve mühendis onayı yerine geçmez.**

## Maliyete etkisi

Yürüyen araç %15 pay dahil 401–727 bin TL'den **449–851 bin TL'ye** çıktı (0.9'da satıcı sayfalarından okunan fiyatlarla 448–865 bin). Sebep: üç güvenlik rölesi (bir sayılmıştı), el kumandası, fren direnci, iki kanallı tampon, daha yüksek gerilimli kontaktör ve **bir sayım hatası** (kaldırıcı iki adet, bir sayılmıştı). Yeni kalemlerin çoğu tahmindir, teklif alınmadı.

## 0.10: seçilen batarya şemaya uyuyor mu?

- **Gerilim:** uyuyor. Orbus'un şarj kesmesi 54 V görünüyor (arama sonucu), motor sınırı 60 V.
- **Akım: açık konu.** Şema BMS için en az 60 A istiyor; Orbus katalogda sürekli 50 A, bir kaynakta 25 A yazıyor. Hesaptaki en yüksek akım 46 A. Satıcı 50 A'yı yazılı onaylarsa kartın sınırı 45 A'ya indirilir; onaylamazsa iki batarya yan yana bağlanır veya başka ürün seçilir.
- Ana şalter aracın sağ yanına, şarj prizi sol yanına geçti; elektrik bağlantısı değişmedi.

## Üreticiden alınacak bilgiler

- Kendrion: varistör değeri, kapanma süresi, tutma gücünü düşürme izni.
- RobStride: fiş uçları, 48 V hattında tepe akım, CAN zaman aşımı ayarı, akım kesildiğinde davranış. Kullanım kılavuzu depoda listeleniyor ama dosya açılmadı.
- Kontaktör: ≥ 80 V DC, ≥ 100 A kesme, ayna kontak belgesi. Arama sonucuna göre Albright SW80'in önerilen en yüksek kontak gerilimi 48 V; dolu bataryaya yetmez.
- Güvenlik röleleri: klemens numaraları ve gecikme ayarı.

Motor gerilimi ve haberleşme: [RobStride ürün tablosu](https://github.com/RobStride/Product_Information) (15–60 V). CAN 1 Mbit/s: [satıcı sayfası](https://openelab.io/fr/products/robstride04-qdd-120n-m-integrated-joint-motor-module) (arama sonucundan).

**Yapılmadı:** elektronik kutusunun içine yerleşim çizimi (yeni parçaların sığdığı denetlenmedi), kontrol kartının devre kartı, kablo demeti çizimi, yazılım.
