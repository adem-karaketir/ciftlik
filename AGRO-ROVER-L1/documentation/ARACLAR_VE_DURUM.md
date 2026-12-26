# Araçlar ve gerçek durum

| Araç | Durum |
|---|---|
| CadQuery 2.8 (Python) | Kuruldu, **ana CAD kaynağı** |
| FreeCAD | Kuruldu; FCStd üretildi ve yeniden açılıp denetlendi (geçersiz şekil 0) |
| gmsh + CalculiX | Kuruldu, şase analizi çalıştırıldı |
| Blender 4.0 | Kuruldu, görüntüler CAD'den alındı |
| OpenSCAD | Kurulabilir, gerek olmadı |
| Zoo Text-to-CAD / KCL | Kurulu değil; ücretli servis, onay istenmeden kullanılmadı |
| ROS 2, Gazebo | Kurulu değil, denenmedi |

## Teslim durumu

| Bölüm | Durum |
|---|---|
| Gereksinimler, 3 konsept, ön boyutlandırma, varsayımlar | Tamam (0.1) |
| Parametrik CAD: 18 bileşenin tamamı ilk ayrıntıda | 0.6: zincir, dişli, kama, rulman, bacak cıvataları eklendi; conta, kablo ve bazı cıvatalar yok |
| Çakışma: iz 900/1400, modül kalkık (iki izde), salınım ±6° | Çalıştırıldı; iç içe geçen parça yalnız lastik salınım stoperidir (bilerek). 0.2'de X-Y ünitesiyle motorlara boşluk 25 mm; eski kapalı zarf (`--zarf`) kullanılırsa boşluk hâlâ 0 mm |
| Şase analizi | Çalıştırıldı (statik) |
| Güvenlik değişiklikleri (`safety/01`) | Çizildi (0.3), denenmedi; 900–1400 izde, kalkık ve ±6° salınımda çakışma yok (stoper hariç) |
| X-Y ünitesi (belge 04) | İlk ayrıntıda çizildi, 18 kafa konumu denetlendi |
| Gerçek ürün modelleri (belge 05) | Takıldı (0.5): motor, park freni, sigma profiller, rulman, kameralar, ray, X-Y motoru, acil stop, kart. Lastik ve jant ölçüden çizildi. 0.10'da kaldırıcı takıldı, batarya gerçek ölçüsüyle çizildi. Lidar, anten ve şalter hâlâ yer tutucu |
| STEP, STL, FCStd, 7 parçanın DXF'i | Tamam |
| Bacak detayı, kama-rulman-zincir-cıvata hesabı, bacak analizi (statik) | Tamam (0.6, belge 09) |
| Çapa ünitesi | Çizildi (0.6); çekiş kuvveti varsayım, denenmedi |
| Ölçülü PDF resimler | 9 sayfa (0.6); ana şase, kutular ve X-Y parçaları henüz yok |
| Rakip, malzeme, maliyet, iş modeli Excel'i | Tamam (0.6); fiyatlar doğrulanmadı |
| Sade ilk araç (belge 11) | Tamam (0.7): çizim, hesap, maliyet, resim 107, iş modeli yenilendi |
| Yorulma, titreşim, cıvata-kaynak modeli, bağımsız mühendis kontrolü | **Yapılmadı** |
| Elektrik şeması ve güvenlik zinciri (belge 12) | Çizildi (0.8), mantık denetimi yapıldı; deney, PL hesabı ve mühendis onayı yok |
| Elektronik kutusunun iç yerleşimi (belge 12) | Çizildi (0.11), sığma ve boşluk denetlendi. 0.15: öne çekilen kutu, ön kapı ve filtreli fan çizildi; 0.16: ön kapı anahtarı şemada ve 3B çizimde. Isı deneyi, üç röle seçimi açık |
| Kablo yolları (belge 15) | Çizildi (0.18): 39 kablo ve 2 su hortumu, çarpma denendi, boylar ve gerilim kaybı hesaplandı. Kelepçe, dirsekli rakor, bacaktaki kılıf ve gerçek döşeme **yapılmadı** |
| Lazerli araç (belge 03) | Çizildi (0.12), sekiz duruşta çakışma denetlendi, ön hesap yapıldı. Modülün güvenlik belgesi yok; ışık sızıntısı, soğutucu seçimi ve uzman onayı **yapılmadı** |
| Lazerin elektrik ve güvenlik hattı (belge 14) | Çizildi (0.13), ana devreyle birlikte mantık denetimi yapıldı. Lazer kutusu ve ortak şarj kapağı 3B çizimde (0.14); 0.17: tepsinin taşıyıcısı hesaplandı ve güçlendirildi. Ürün seçimi, PL hesabı, deney ve uzman onayı **yapılmadı** |
| Güvenlik devresi deneyleri, kontrol kartı, FMEA, yapay zekâ, ROS 2/URDF/Gazebo, Agrovia veritabanı tasarımı, sunum, 10 sunum görseli | **Yapılmadı** (sıradaki aşamalar) |

Maliyet tahmini: `06_MALIYET.md` (0.17, 26 Aralık 2026).
