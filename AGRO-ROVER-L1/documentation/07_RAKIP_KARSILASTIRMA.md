# 07 – Rakip karşılaştırması (25 Aralık 2026)

> Rakamlar arama sonuçlarındandır; üretici sayfaları tek tek açılıp doğrulanmadı. Kaynaklar çeliştiğinde ikisi de yazıldı. Teklif ve karar öncesinde üreticiden doğrulanmalı.

## Küçük tarla robotları

| | Ağırlık | Tahrik ve hız | Enerji | İz / iş genişliği | Ot yöntemi | Fiyat |
|---|---|---|---|---|---|---|
| **AGRO ROVER L1 (biz, tasarım)** | 309 kg | 4 × 40 Nm motor, zincir; otonom 1,4 km/sa | 5,1 kWh; çapada 3,7 sa | iz 90–140 cm; 90 cm | çapa + sıra üstü X-Y (lazer yuvası boş) | prototip 600 bin – 1 milyon TL parça |
| farm-ng Amiga (ABD) | 113–150 kg | 4 çeker, 250 W dişli motor (geliştirici sayfasında 500 W), 9,1 km/sa | 2 × 44 V 15 Ah, 3–8 sa | iz 91–229 cm | takım taşıyıcı | 12.990 $ (eski olabilecek ilan) |
| Naïo Oz (Fransa) | 150 kg (başka kaynaklarda 110–160) | 4 çeker, 1,8 km/sa | 2,6 kWh, 8 saate kadar | 44–62 cm | mekanik | 32–35 bin $ (resmî değil) |
| Aigen Element (ABD) | bulunamadı | 4 çeker, dolgu lastik, IP65 | 350 W güneş paneli | – | 4 mekanik kol | 50–55 bin $ |
| Odd.Bot Maverick (Hollanda) | 400–500 kg | 4 tekerin 2'si tahrikli | 1–3 batarya, her biri 8 sa | 1,5–2,25 m | **sıra üstü** mekanik kol, 2 ha/gün | 95.000–106.950 € |
| FarmDroid FD20 (Danimarka) | 900–1.250 kg | 0,95 km/sa | 1,6 kW güneş, 6 kWh | 1,6–2,3 m iz, 3,5 m iş | sıra arası ve üstü, 6 ha/gün | yaklaşık 95.000 € |

## Lazerli makineler

| | Yapı | Lazer | Hız | Fiyat |
|---|---|---|---|---|
| Carbon Robotics LaserWeeder | 4.309 kg, 175 beygir traktör | CO₂, 150 W, 8 modül | 0,2–0,6 ha/sa | 750 bin – 1 milyon $ (aracı site) |
| Carbon Robotics G2 | 1.928 kg'dan başlar | diyot 240 W | en çok 4,8 km/sa (G2 600) | sorulmalı |
| WeedBot Lumina (Letonya) | traktör, kuyruk mili jeneratörü | 12 lazer, tepe 12 kW | 0,6–1,5 km/sa, 6 m | 300–350 bin €; kira 1.000 €/ha'dan |
| Pixelfarming Robot One (Hollanda) | 1.100–2.300 kg otonom | CO₂, 100–130 W, 10 kol | – | 355.000 €'dan |
| **Sadektech Lazershot (Türkiye)** | traktöre çekilir, 1–3 modül | modülde 4 CO₂ lazer + 2 kamera | yazmıyor | yazmıyor; Adana'da saha testi yapmış |

Türkiye'de ayrıca Tanakademi (çapa + ilaçlama, 45.000 TL ilan), Orbiba, Farmo ve Afara (pamuk toplama) var. **Lazerde yerli rakip Sadektech'tir ve sahaya bizden önce çıkmıştır.**

## Ne öğrendik

| Bulgu | Kararımız |
|---|---|
| Lazerli makinelerin hepsi ağır, güçlü ve pahalı. 300 kg'lık bataryalı araçta satılan lazer bulunamadı. | Lazer ilk ürün **değil**. Yuvası hazır bekler. |
| Odd.Bot, lazerciler ve FarmDroid sıra **üstündeki** otu hedefliyor. | Asıl değer sıra üstünde; X-Y ünitesi doğru yönde. Sıra arası çapa, işin kolay kısmıdır. |
| Amiga boyalı yumuşak çelik kullanıyor, 12.990 $. | Pahalı malzemeye gerek yok. Bizim **parça maliyetimiz bile** Amiga'nın bu ilan fiyatına yakın veya üstünde: maliyet düşmeden araç olarak satılamaz. |
| Aigen dolgu lastik, IP65 kullanıyor. | Seri üretimde dolgu lastik; motor IP52 yetmez, IP67 istenmeli. |
| Amiga iz ayarını 91–229 cm yapıyor. | 90–140 cm aralığımız sebze için yeterli. |
| FarmDroid eğimi %5–10 ile sınırlıyor. | %18 hedefimiz iddialı; ilk saha sınırı **%10** olsun. |
| Rakiplerin park freni bilgisi bulunamadı. | Kendi risk hesabımızla dört freni koruyoruz (belge 09). |

## Bizim yerimiz

Traktöre sığmayan veya traktör sokulmak istenmeyen **küçük ve parçalı sebze tarlaları**: dar gövde, 5 cm adımlı iz, değişen takım, Türkçe servis, Agrovia kayıtlarıyla bağlantı. Hız yarışında büyük makinelerle yarışamayız.

## Kaynaklar

[Amiga mağaza](https://store.farm-ng.com/products/la-maquina-amiga) · [Amiga forum](https://discourse.farm-ng.com/t/inquiry-on-amiga-specifications/551) · [Naïo Oz](https://www.naio-technologies.com/en/oz/) · [Oz, Omblet](https://omblet.com/robots/naio-oz) · [FarmDroid 2025 belgesi](https://farmdroid.com/wp-content/uploads/Factsheet-FD20-metricimperial-2025.pdf) · [robot fiyat tablosu](https://www.topfarmrobots.com/guides/farm-robot-price-table) · [Aigen](https://aigen.io/agriculture) · [Aigen fiyat haberi](https://www.futurefarming.com/tech-in-focus/field-robots/aigen-launches-solar-powered-element-gen2-robot-for-weeding-crops/) · [Maverick](https://odd.bot/maverick) · [LaserWeeder](https://carbonrobotics.com/laserweeder) · [Lumina](https://www.futurefarming.com/weedbot-lumina/) · [lazer karşılaştırması](https://agtecher.com/en/laserweeder/) · [Robot One](https://www.futurefarming.com/pixelfarming-robot-one-chemical-free-weed-control/) · [Sadektech](https://sadektech.com/) · [Tanakademi](https://tanakademi.com/products/otonom-tarim-robotu)
