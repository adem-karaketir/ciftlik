# 12 – Elektrik şeması ve elektronik kutusu (0.16, 26 Aralık 2026)

Şema: `electronics/AGRO_ROVER_L1_elektrik_semasi.pdf` (8 sayfa; 1. sayfa herkes için genel bakış). Kaynağı `electronics/sema.py`, denetim sonucu `electronics/denetim_sonuc.md`.

## Ana kararlar

1. **Durma yazılıma bağlı değil.** Stoplar, çarpma tamponları ve "basılı tut" düğmesi güvenlik rölelerine gider; röleler hem 48 V motor hattını hem frenleri iki ayrı kontakla keser. Kontrol kartı bu zinciri kuramaz ve atlayamaz.
2. **İlk araçta kablolu el kumandası.** Telsiz yerine 5 m kablo: kopan bağlantı kendiliğinden stop demektir ve sertifikalı telsiz almak gerekmez. Üç konumlu düğme bırakılınca kart aracı yumuşak durdurur; durdurmazsa 1 saniye sonra röle keser. Stop düğmesinde gecikme yoktur.
3. **15 hücreli batarya** (dolu 54,8 V). Motorun sınırı 60 V; 16 hücrede (58,4 V) pay kalmıyor.
4. **Fren direnci modülü.** Akım kesilince dönen motorların ürettiği gerilimi ısıya çevirir.
5. **Çarpma tamponlarında iki şerit.** İlk çizimde tek devre vardı; denetim, bir kontağın bozulmasının fark edilmeyeceğini gösterdi, iki kanala çevrildi.
6. **Kaldırıcı** yalnız araç dururken ve düğme basılıyken çalışır; bakım pimi takılıyken elektriği kesiktir.
7. **Bu şemada lazer bağlantısı yoktur.** Lazerin ayrı bataryası ve ayrı güvenlik hattı vardır: belge 14 (0.13). Raspberry Pi, internet ve bulut yalnız kayıt alır.

## Denetim ne gösterdi?

Program, çizilen devreyi okuyup kontakları tek tek açar ve kapatır. 18 durdurucunun her biri tek başına motoru, frenleri ve kaldırıcıyı kesti. Tek bir kontak yapışık veya kopukken bütün durdurucular yeniden denendi; hepsi kesti. Kapsam dışı kalanlar sonuç dosyasında yazılı. **Bu bir mantık denetimidir; gerçek deney, güvenlik düzeyi (PL) hesabı ve mühendis onayı yerine geçmez.**

## Maliyete etkisi

Yürüyen araç %15 pay dahil 401–727 bin TL'den **449–851 bin TL'ye** çıktı (0.9'da satıcı sayfalarından okunan fiyatlarla 448–865 bin). Sebep: üç güvenlik rölesi (bir sayılmıştı), el kumandası, fren direnci, iki kanallı tampon, daha yüksek gerilimli kontaktör ve **bir sayım hatası** (kaldırıcı iki adet, bir sayılmıştı). Yeni kalemlerin çoğu tahmindir, teklif alınmadı.

## 0.10: seçilen batarya şemaya uyuyor mu?

- **Gerilim:** uyuyor. Orbus'un şarj kesmesi 54 V görünüyor (arama sonucu), motor sınırı 60 V.
- **Akım: açık konu.** Şema BMS için en az 60 A istiyor; Orbus katalogda sürekli 50 A, bir kaynakta 25 A yazıyor. Hesaptaki en yüksek akım 46 A. Satıcı 50 A'yı yazılı onaylarsa kartın sınırı 45 A'ya indirilir; onaylamazsa iki batarya yan yana bağlanır veya başka ürün seçilir.
- Ana şalter aracın sağ yanına, şarj prizi sol yanına geçti; elektrik bağlantısı değişmedi.

## 0.11: elektronik kutusunun içi

Resim: `electronics/AGRO_ROVER_L1_elektronik_kutusu.pdf` (alt kat, üst kat ve delik planı, cihaz listesi, klemens listesi). Denetim: `electronics/kutu_denetim_sonuc.md`.

- **Şemadaki bütün cihazlar sığıyor**, ama kutunun derinliği 25'ten **28 cm'ye** çıktı. Dış ölçü 520 × 280 × 170 mm.
- **İki kat:** altta güç ve güvenlik cihazları, üstte menteşeli kart levhası. Levha arkaya 96° açılır; altındaki sigortalara böyle ulaşılır.
- Sinyal kabloları önden, batarya ve motor güç kabloları arkadan girer.
- Akım ölçer şönt yerine **halka tip** oldu; 100 A'lik şönte yer kalmıyordu, halka tip ayrıca devreden yalıtılmıştır.

### Çizerken bulunan sorunlar (açık)

1. **Isı.** Kapalı kutunun içi dışarıdan yaklaşık 26 °C sıcak oluyordu. **0.15'te filtreli fan çizildi** (aşağıda); deneyi yapılmadı.
2. **"Basılı tut" rölesi (SR2).** Şema 3 gecikmeli kontak ister; yerleşimde ölçüsü kullanılan Pilz PNOZ s5'te arama sonucuna göre 2 tane var. Ek kontak modülü veya başka model gerekir.
3. **Çarpma kenarı rölesi (SE).** PNOZ s4'ün emniyet kenarı için uygun olduğu bulunamadı; bu işe özel röle (ör. PNOZ e4.1p) sorulmalı. Ölçüsü tahmindir.
4. **Ön dolum rölesi (K3).** Finder 7S.14 belgesinde kesme gücü 24 V'ta 6 A, 110 V'ta 0,9 A; 48 V değeri rakamla yazmıyor. K3 akım altındayken açmamalı, üreticiye sorulmalı.
5. **Ana kontaktör.** Önceki listedeki C100 yerine Schaltbau **C310** (150 A tipi) alındı: bobin 12–24 V, yardımcı kontak ayna özellikli (üreticinin sayfasından okundu). Dış ölçüsü ve 80 V tipi yerine geçişi satıcıdan doğrulanmalı.

Üretici belgesinden okunan ölçüler: çevirici ([Mean Well DDR-480](https://www.meanwell.com/Upload/PDF/DDR-480/DDR-480-SPEC.PDF)), röleler ([Finder 7S](https://cdn.findernet.com/app/uploads/S7SEN.pdf)), fren kontaktörleri ([Siemens](https://docs.rs-online.com/ac0b/A700000015003529.pdf)). Pilz sitesi otomatik erişimi reddetti; Pilz ölçüleri arama sonucudur. Sigorta yuvaları, klemensler, fren direnci, akım ölçer, kontrol kartı ve küçük modüller **tahmini ölçüyle** çizildi (resimde kesik çizgi).

## 0.15: kutu çekmece oldu, filtreli fan eklendi

**Sorun:** 0.12'den beri soğutucu, 0.14'ten beri lazer kutusu bu kutunun üstünde duruyor; kapağını açmak için ikisini sökmek gerekiyordu. Kaynak: `cad/elektronik_cekmece.py`; görüntüler `renders/png/19` ve `20`.

**Kutuyu açma sırası:**

1. Ana şalteri ve lazer şalterini kapatın.
2. Gövdenin ön ucundaki iki mandalı çevirin. Ön uç bir kapı gibi sola açılır; ön stop düğmesi ve ön tampon da onunla döner.
3. Kutunun iki yanındaki topuzları sökün, kutuyu 30 cm öne çekin.
4. Kapağı kaldırın. Kart levhası lazerli araçta 87°, lazersiz araçta 96° açılır.

**Soğutma:** 80 mm'lik su geçirmez (IP68) fan, kapıdaki filtreden dış hava alır ve en çok ısınan çeviriciye üfler. Hava karşı köşeden çıkar. Filtre kapının içindedir. Eski 40 mm'lik iç fan kalktı; fanın elektrik bağlantısı aynıdır (M7).

| Durum | Hava (varsayım) | İç hava dışarıdan | 40 °C günde |
|---|---|---|---|
| Filtre temiz | 29 m³/saat | 6 °C sıcak | 46 °C |
| Filtre kirli | 14 m³/saat | 10 °C sıcak | 50 °C |
| Fan durmuş | 0 | 25 °C sıcak | 65 °C |

Fanın serbest debisi 58 m³/saat ([satıcı sayfası](https://uk.rs-online.com/web/p/axial-fans/8260890)); filtreyle yarısı, kirli filtreyle dörtte biri varsayıldı. Güneş dahil değil.

**Denetim:** 15 duruşta sürüş hâli, ayrıca kapı 5 açıda ve kutu 4 çekme boyunda denendi (90 ve 140 cm iz); yeni çakışma yok. Çekilen ağırlık yaklaşık 11 kg, kızak çifti [45 kg sınıfı](https://uk.rs-online.com/web/p/drawer-runners/2978084).

**Açık kalanlar:**

- Kapı anahtarı 0.16'da çizildi (aşağıda).
- Kart kutunun sıcaklığını ölçer (şema s.7, A8). Hangi sıcaklıkta uyaracağı ve duracağı belirlenmedi.
- Kablo payı hesaplandı (önde 30 cm, arkada 9–12 cm), kabloların yolu ve son payları 0.18'de belge 15'te. Arkada yalnız 45 mm yer olduğu için dirsekli rakor gerekir.
- Filtre toz ve ot altında ne kadar dayanır bilinmiyor; tarlada ölçülmeli. Panjurun su geçirmezliği denenmedi.
- Kızağın kesiti tahmindir; titreşimde dayanımı bilinmiyor. Taşıyıcı saclar 0.17'de hesaplandı (en çok 24 MPa). Çekilmiş kutuya yaslanılmaz.

## 0.16: ön kapı anahtarı (S19)

Kapı açılınca ön tampon ve ön stop yerinden ayrılır. Bu yüzden kapıya **S19** anahtarı kondu; stop düğmeleriyle aynı zincirdedir (şema s.4).

- Kapı açılınca motor gücü hemen kesilir, frenler kapanır, lazer de kesilir. Yazılım bunu atlayamaz.
- Kapı kapanınca araç kendiliğinden çalışmaz; KURMA düğmesine basılır.
- Anahtar kapının menteşeye uzak yanındadır (`renders/png/21`). İki ayrı kontağı vardır; biri yapışırsa röle farkı görür.
- Elektronik kutusuna bir kablo girişi (P31) ve bir klemens (X23) eklendi.

**Denetim:** 18 durdurucunun 18'i aracı, 23 güvenlik durdurucusunun 23'ü lazeri kesti; tek kontak arızalıyken de. Gerçek deney yapılmadı.

**Sınırı:** S19 ana gerilimi kesmez. Kutuyu açmadan önce ana şalter yine kapatılır. Bataryadan gelen kablo o zaman da gerilimli olabilir; kutunun hangi uçlarının canlı kaldığını elektrik mühendisi belirlemeli. Ürün seçilmedi; kodlu mıknatıslı, IP67 anahtar ve ölçüsü öneridir.

## Üreticiden alınacak bilgiler

- Kendrion: varistör değeri, kapanma süresi, tutma gücünü düşürme izni.
- RobStride: fiş uçları, 48 V hattında tepe akım, CAN zaman aşımı ayarı, akım kesildiğinde davranış. Kullanım kılavuzu depoda listeleniyor ama dosya açılmadı.
- Kontaktör: ≥ 80 V DC, ≥ 100 A kesme, ayna kontak belgesi. Arama sonucuna göre Albright SW80'in önerilen en yüksek kontak gerilimi 48 V; dolu bataryaya yetmez.
- Güvenlik röleleri: klemens numaraları ve gecikme ayarı.

Motor gerilimi ve haberleşme: [RobStride ürün tablosu](https://github.com/RobStride/Product_Information) (15–60 V). CAN 1 Mbit/s: [satıcı sayfası](https://openelab.io/fr/products/robstride04-qdd-120n-m-integrated-joint-motor-module) (arama sonucundan).

**Yapılmadı:** kutu içindeki kabloların tek tek yolu, ısı deneyi, kontrol kartının devre kartı, kablo demeti çizimi, yazılım.
