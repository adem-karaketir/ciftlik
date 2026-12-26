# Elektronik kutusu yerleşim denetimi (0.15)

> `python electronics/kutu_yerlesimi.py` üretir.

**Hata yok.**

- 52 cihaz ikişer ikişer karşılaştırıldı, iç içe geçen: yok.
- Bütün cihazlar kutunun içinde ve kapağa en az 5 mm uzakta. En yüksek: A1, 148 / 168 mm.
- Kart levhasının altında en yüksek cihaz K2: üstünde 19 mm kablo boşluğu var.
- 30 rakor deliği: birbirine, cihazlara ve kapağa çarpmıyor.
- Kart levhası 96° açılabiliyor (hedef en az 80°); altındaki sigortalara böyle ulaşılır.
- Isı: kutuda yaklaşık 79 W kayıp. İç hava dışarıdan kaç °C sıcak: filtre temiz (29 m³/saat) **6 °C**, filtre kirli (14 m³/saat) **10 °C**, fan durmuş (0 m³/saat) **25 °C**. 40 °C günde sırasıyla 46, 50, 65 °C. Fan havayı gövdenin dışından alır. Güneş ve sıcak noktalar dahil değil.
- Çevirici çevresi hava boşluğu: sol 12, sağ 18, ön 28, arka 34 mm. Üretici tam yükte yanlarda 5 (ısı kaynağı varsa 15), bir uçta 40, diğerinde 20 mm önerir; **arka uç 6 mm eksik** ve çevirici yatık durur. Bu yüzden tam gücünde (480 W) sürekli çalıştırılmaz.
- Fan ön duvarda, çeviricinin tam önünde; rakorlara çarpmıyor. Hava karşı köşeden, sağ duvardan çıkar.
- Lazerli araçta, kutu çekiliyken levha 87° açılır (hedef en az 80°).
- Hava çıkışının önü açık (12 mm).
- Çekilen ağırlık yaklaşık 11 kg; kızak çifti 45 kg sınıfı. Yol 305 mm: kutu soğutucunun ve lazer kutusunun altından tamamen çıkar.
- Arka kablolar (motor ve batarya) karşı köşeye bağlanır; kutu çekilince çapraz açılır. Kablo başına 91–123 mm pay yeter; kutu içerideyken en çok 126 mm yay yapar (yer 170 mm). Arkada 45 mm boşluk var, bu yüzden **dirsekli rakor** gerekir.
- Ön kablolar (21 adet) için 305 mm pay kapının arkasında durur: boşluğun yaklaşık %10'i.
- Klemens: 58 tel ucu, 66 yer; 8 yedek. Joystick, CAN, ısı ölçer ve kaldırıcı konum telleri doğrudan kontrol kartına gider.
- Şemadaki her saha cihazının klemensi var.
- Kablo kanalı doluluğu, bütün klemens telleri aynı yerden geçse bile yaklaşık %36 (sınır %50).
- İçeriğin ağırlığı yaklaşık 6.7 kg (0.10'da 9,5 kg varsayılmıştı).

**Kapsam dışı:** kabloların gerçek yolu ve bükülmesi, titreşim, su ve toz sızdırmazlığı, elektromanyetik uyum, gerçek ısı ölçümü. Ölçüsü tahmin olan cihazlar resimde kesik çizgilidir.
