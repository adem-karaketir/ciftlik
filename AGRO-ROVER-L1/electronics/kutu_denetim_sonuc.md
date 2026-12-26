# Elektronik kutusu yerleşim denetimi (0.11)

> `python electronics/kutu_yerlesimi.py` üretir.

**Hata yok.**

- 53 cihaz ikişer ikişer karşılaştırıldı, iç içe geçen: yok.
- Bütün cihazlar kutunun içinde ve kapağa en az 5 mm uzakta. En yüksek: M7, 152 / 168 mm.
- Kart levhasının altında en yüksek cihaz K2: üstünde 19 mm kablo boşluğu var.
- 30 rakor deliği: birbirine, cihazlara ve kapağa çarpmıyor.
- Kart levhası 96° açılabiliyor (hedef en az 80°); altındaki sigortalara böyle ulaşılır.
- Isı: kutuda yaklaşık 79 W kayıp, 0.56 m² yüzey, 5,5 W/m²K ile iç hava dışarıdan **yaklaşık 26 °C** sıcak. 40 °C günde 66 °C; güneş ve gövde içi ısınma dahil değil.
- Çevirici çevresi hava boşluğu: sol 12, sağ 18, ön 28, arka 34 mm. Üretici tam yükte yanlarda 5 (ısı kaynağı varsa 15), bir uçta 40, diğerinde 20 mm önerir; **arka uç 6 mm eksik** ve çevirici yatık durur. Bu yüzden tam gücünde (480 W) sürekli çalıştırılmaz.
- Çözüm önerisi: filtreli 40 m³/saat dış hava fanı farkı yaklaşık 6 °C'ye indirir (hesap; çizilmedi, toz ve su koruması ayrıca çözülmeli).
- Klemens: 58 tel ucu, 66 yer; 8 yedek. Joystick, CAN, ısı ölçer ve kaldırıcı konum telleri doğrudan kontrol kartına gider.
- Şemadaki her saha cihazının klemensi var.
- Kablo kanalı doluluğu, bütün klemens telleri aynı yerden geçse bile yaklaşık %36 (sınır %50).
- İçeriğin ağırlığı yaklaşık 6.7 kg (0.10'da 9,5 kg varsayılmıştı).

**Kapsam dışı:** kabloların gerçek yolu ve bükülmesi, titreşim, su ve toz sızdırmazlığı, elektromanyetik uyum, gerçek ısı ölçümü. Ölçüsü tahmin olan cihazlar resimde kesik çizgilidir.
