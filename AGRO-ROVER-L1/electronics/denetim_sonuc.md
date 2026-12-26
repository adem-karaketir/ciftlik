# Elektrik şeması denetimi (0.11)

> `python electronics/sema.py` üretir. Denetim **çizilen devrenin kendisini** okur: her kontağı açıp kapatarak motor hattına, fren bobinine ve kaldırıcıya akım yolu kalıyor mu diye bakar. Gerçek deney değildir; röleler kusursuz kabul edilir, aynı anda tek arıza sınanır. Kablo kısa devresi yalnız kontağın iki ucu arasında sınandı.

| Sınama | Sonuç | Sayı |
|---|---|---|
| Normal çalışma: motor hattı canlı, dört fren açık | GEÇTİ |  |
| 17 durdurucunun her biri tek başına motoru, freni ve kaldırıcıyı keser | GEÇTİ | 17/17 |
| Stop geri çekilince araç kendiliğinden çalışmaz (kurma ister) | GEÇTİ | 12/12 |
| Şalter açılınca kurma olmadan hareket yok (yazılım bütün çıkışlarını açsa bile) | GEÇTİ |  |
| Tek kontak yapışırsa: her durdurucu yine keser | GEÇTİ | 1019/1019; bunların 935 tanesinde araç arızayla yürüyebiliyordu |
| Tek kontak kopuk kalırsa: her durdurucu yine keser | GEÇTİ | 1020/1020; bunların 306 tanesinde araç arızayla yürüyebiliyordu |
| Yapışan kontaktör bir sonraki basışta yakalanır, araç çalışmaz | GEÇTİ | 5/5 |
| Buton kontağı yapışırsa iki kanal farkı yakalanır, yeniden kurulmaz | GEÇTİ | 26/26 |
| Bakım pimi takılıyken kaldırıcı enerjisiz | GEÇTİ |  |
| KURMA düğmesi sıkışık kalırsa araç kendiliğinden kurulmaz | GEÇTİ |  |
| Denetimin sağlaması: güvenlik kontakları bilerek köprülenince tehlike görülüyor | GEÇTİ |  |

Çizim denetimi (bağsız uç, yanlış tele değen uç, kopuk tel, üst üste yazı): temiz.

**Kapsam dışı bırakılanlar:** ana şalter Q1'in ve bekçi çıkışı Q6'nın kendisi yapışırsa o tek durdurucu çalışmaz; acil stoplar bu durumda da keser. İki arızanın aynı anda olması sınanmadı.
