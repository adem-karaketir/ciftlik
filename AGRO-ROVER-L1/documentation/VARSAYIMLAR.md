# Varsayımlar

| No | Varsayım | Değer | Etkisi | Nasıl doğrulanır |
|---|---|---|---|---|
| V1 | Yuvarlanma direnci | 0,06 / 0,15 / 0,25 | Motor, enerji | Faz 1'de çekme testi |
| V2 | Tutunma katsayısı | 0,55 | En çok çekiş | Faz 1 |
| V3 | Tahrik verimi | 0,68 | Enerji | Akım ölçümü |
| V4 | Dinamik yük katsayısı | 2,5 | Şase, kızak | İvmeölçerle saha kaydı |
| V5 | Satın alınan parça ağırlıkları | CAD kodundaki `kg` | Toplam ağırlık | Ürün seçilince güncellenir |
| V6 | Modellenmeyen parçalar | 16 kg | Toplam ağırlık | Ayrıntılı CAD |
| V7 | Modül | 500 × 460 × 380 mm, 40 kg, gücü bilinmiyor | Her şey | Üretici verisi |
| V7b | X-Y ünitesi hızı | 0,5 m/s, 5 m/s² | Saha hızı | Tezgâh denemesi |
| V8 | Ot başına enerji | 100–400 J | Lazer hızı | Üretici ve saha verisi |
| V9 | Lastik | 400 × 100 mm (4.00-8) | Hız, açıklık | Alınacak lastik ölçülür |
| V10 | Batarya kullanım oranı | %80 | Süre | Batarya veri sayfası |
| V11 | Sıra araları (pancar ve patates dışında) | genel bilgi | İz aralığı | Yerinde ölçüm |

## 0.6'da eklenen varsayımlar

- Çapa ayağı çekişi 150 N, beş ayakta 750 N; tarlada ölçülecek.
- Fren açık tutma gücü dört frende 200 W; 50 W ancak üretici yazılı onay verirse.
- Otonom saha hızı 0,4 m/s (önceki kapasite hesabındaki 0,5 yanlıştı).
- İş modelindeki sarı hücreler: özellikle saniyede ot, yılda gün ve soğandaki el emeği ölçülmedi.

## 0.7'de değişenler

- Batarya 50 Ah, 25 kg; fiyatı 100 Ah ilanından türetildi (25.500–45.000 TL), doğrulanmadı.
- Fren tutma torku 46 Nm katalog değeridir (100 d/dk); açık tutma gücü dört frende 160 W, düşürülmüş 40 W üretici onayı ister.
- Fren fiyatı bir büyük boyun ilanıdır (üst sınır).
- İş modelinde günde 6,7 saat (0.10; önce 7,4) çalışma için dört adet 50 Ah batarya sayıldı.

## 0.8'de eklenenler (elektrik)

- Toplam akım en çok 46 A (gevşek kumlu %20 yokuş, 4 km/sa); kart 50 A ile sınırlar. Motorların duran hâldeki tepe akımı bilinmiyor.
- Kaldırıcı 2 × 24 V, birlikte en çok 10 A; motor sürücülerinin giriş kondansatörü toplam 4,7 mF sayıldı.
- El kumandası 8–20 bin, fren direnci 3–8 bin, iki kanallı tampon 15–30 bin TL: tahmin, teklif yok.

## 0.18'de eklenenler (kablo yolları)

- Kablo dış çapları tahmindir (16 mm² 10 mm, motor kablosu 11 mm, su hortumu 18 mm); ürün seçilmedi.
- Kutu içinde her kabloya 35 cm, her uca 8 cm, bacakta %25 sarkma payı eklendi.

## 0.17'de eklenenler (tepsi taşıyıcısı)

- Soğutucu 20 kg, lazer kutusu 12 kg sayıldı (ürün seçilmedi).
- Darbe: düşey 5 kat, yatay 2 kat ağırlık; tarlada ölçülmedi.

## 0.15'te eklenenler (çekmece ve fan)

- Fan filtreyle serbest debisinin yarısını, kirli filtreyle dörtte birini verir sayıldı.
- Kızak kesiti 12,7 × 45,7 mm, sac kutu ve kapağı 3,2 kg sayıldı; ürün seçilmedi.
- Kızak, menteşe, mandal, filtre ve fan 3–9 bin TL; ön kapı anahtarı (0.16) 2–7 bin TL: tahmin.

## 0.11'de eklenenler (elektronik kutusu)

- Kutu içi ısı 79 W, yüzey ısı geçişi 5,5 W/m²K sayıldı; cihaz kayıplarının çoğu tahmin.
- Ölçüsü bilinmeyen cihazlar cihaz listesinde "TAHMİN" yazılıdır. Rakor somunları standart ölçüyle alındı, ürün seçilmedi.

## 0.10'da değişenler

- Batarya artık ürün verisi: 22 kg, 480 × 360 × 90 mm, 48 V (enerji 2,4 kWh), 33.500 TL. Sürekli 50 A ve 54 V şarj kesme doğrulanmadı.
- Kaldırıcı pim hesabı kaldırıcı başına 2 × 1000 N ile yapıldı; darbeli yük ölçülmedi.

## 0.12'de eklenenler (lazer)

- Modül dış ölçüsü 432 × 203 × 229 mm arama sonucudur; flanş delikleri, fişler ve çalışma yönü tahmindir.
- Soğutucu 380 × 215 × 190 mm, 12 kg, 300 W: yer tutucu, ürün seçilmedi.
- Muhafaza eteği, fırça conta ve zemin anahtarları yer tutucudur; ışık sızıntısı hesaplanmadı ve ölçülmedi.
