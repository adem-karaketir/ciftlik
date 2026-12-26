# 14 – Lazerin elektrik ve güvenlik hattı (0.14, 26 Aralık 2026)

Şema: `electronics/AGRO_ROVER_L1_lazer_semasi.pdf` (6 sayfa; ilk sayfa herkes için genel bakış). Kaynak `electronics/lazer_sema.py`, denetim `electronics/lazer_denetim_sonuc.md`. Lazerin içi tasarlanmaz; satın alınan **kapalı** modülün beslemesi ve kesme hattı çizilir.

**Modülün güvenlik belgesi, lazer güvenlik uzmanı ve elektrik mühendisi onayı olmadan lazere enerji verilmez.**

## Kararlar

1. **Lazerin kendi bataryası var.** 0.12'de iki batarya yan yana düşünülmüştü. Dolulukları farklıysa aralarında denetimsiz akım geçer ve satıcının izni belirsizdir. Ayrı batarya bunu kaldırır, lazer arızası aracın gücünü düşürmez, bataryadan istenen akım 25 A'ya iner. **Bedeli:** lazerli çalışma en kötü durumda 2,2 yerine yaklaşık 1,6 saat. Tasarım bu öneriyle ilerliyor; son söz sahibindir, sonradan değiştirilebilir.
2. **Lazer yalnız hepsi sağlanınca çalışır:** araç stopları serbest, "basılı tut" basılı, anahtar açık, bakım kapağı kapalı, muhafaza aşağıda, dört köşe yerde. Biri bozulunca lazer güvenlik rölesi (SL) iki kontaktörü ve modülün iki güvenlik girişini birlikte keser.
3. **Kendiliğinden geri gelmez.** Operatör LAZER KURMA düğmesine yeniden basar. Engebeli tarlada bu sık olabilir; kaç kez olduğu önce lazersiz denemede sayılır. Otomatik geri gelme ancak uzman onayıyla düşünülür.
4. **Düğme bırakılınca lazer beklemez.** Araç 1 saniye içinde yumuşak durur, lazer hemen kesilir.
5. **Yazılım yalnız izin verebilir veya kesebilir;** güvenlik kontaklarını atlayamaz.
6. **Uyarı lambaları modülün beslemesine bağlıdır;** güç varsa yanar.

Anahtar, uzaktan kesme girişi, elle yeniden kurma, ışık çıkış uyarısı ve ışığı kapatan kapak, yüksek sınıflı lazerlerde aranan özelliklerdir ([UNSW kontrol listesi](https://research.unsw.edu.au/document/Laser%20product%20safety%20standard%20checklist%20%284%29.pdf); standardın kendisi okunmadı).

## Denetim

Lazer devresi ana araç devresiyle birlikte sınandı: 23 güvenlik durdurucusunun (0.16'da ön kapı eklendi) her biri lazeri tek başına kesti; tek bir kontak yapışık veya kopukken de hepsi kesti. Ana aracın eski sınamaları da yeniden geçti. **Mantık denetimidir; gerçek deney, güvenlik düzeyi (PL) hesabı ve uzman onayı yerine geçmez.**

## Kapanmayan konular

1. **Çamurlu zemin anahtarı.** Anahtar basılı kalırsa ve muhafaza aşağıdayken o köşede boşluk oluşursa zincir görmez. Kart, muhafaza her kalktığında dört anahtarın da açıldığını denetler; bu yazılım önlemidir ve yetmeyebilir. Köşe başına farklı ikinci algılayıcı veya ışık ölçümü uzmanla seçilmeli.
2. **Eteğin ortasındaki çukur.** Köşe anahtarları bunu görmez. Sızıntı ölçülmeden zincir yeterli sayılmaz.
3. **Modülün güvenlik girişi.** Kaç kanal, hangi gerilim, tepki süresi bilinmiyor. Şemadaki iki kuru kontak varsayımdır.
4. **Ürün seçimi.** SL, SR1/SR2 kontak çoğaltma, algılayıcılar, kontaktörler ve soğutucu seçilmedi.
5. **Ön elektronik kutusuna ulaşım: 0.15'te çözüldü.** Ön kapı açılır, kutu öne çekilir; soğutucu ve lazer kutusu yerinde kalır (belge 12).
6. **Güneş ve ısı.** Kutunun içi hesapta dışarıdan yaklaşık 16 °C sıcak olur; güneş dahil değil. Gölgelik ve ölçüm gerekir.

## Lazer kutusu (0.14)

Kaynak `cad/lazer_kutusu.py`; yerleşim şemanın L6 sayfasında, görüntüler `renders/png/16`–`18`.

- **Yer:** gövdenin ön üstünde, soğutucunun sağında. Soğutucu 13 cm sola kaydı. Dış ölçü 244 × 308 × 189 mm.
- **Taşıma:** ikisi 4 mm tepside durur; yük altı dikmeyle şase raylarına iner, plastik gövdeye binmez. **0.17:** hesap, tepsinin tek başına yetmediğini gösterdi (dururken 9 mm çökme, sert çukurda kalıcı eğilme). Gövde tavanının altına iki enine çelik kiriş (20 × 30 × 2) ve yan bağlar kondu; hesapta akmaya güvenlik en az 6. Ayrıntı: `calculations/tasiyici_hesap_sonuc.md`. Kaynak, cıvata ve titreşim yorulması hesaplanmadı.
- **Operatör:** lazer şalteri, anahtar ve LAZER KURMA düğmesi kutunun sağ yanında. İki kırmızı uyarı lambası ayrı ayaklarda; aracın en yüksek noktası artık 115 cm.
- **Kablo:** tabandaki contalı geçitten gövdeye iner. Kabloların yolu 0.18'de çizildi (belge 15).
- **Şarj:** iki priz sol arka yanda tek kapağın altında; kapak anahtarı (S8) çizildi.
- **Lazer ana sigortası (F15):** 0.18'den beri sol yanda, bataryanın yanında.
- **Ağırlık:** araç yaklaşık 11 kg arttı; 0.17'de 317, kablolarla (0.18) yaklaşık 321 kg.
- **Denetim:** lazerli yedi duruş ve çapalı araç denendi, yeni çakışma yok; yalnız bilinen salınım durdurucusu teması var.
- **Ölçüler:** kontaktör ve röleler ana kutudaki ürünlerin ölçüsüyle, ötekiler tahminle çizildi. Ürün seçilince kutu yeniden denetlenir.

Güvenlik hattının parçaları yaklaşık 48–130 bin TL (0.17, pay hariç, çoğu tahmin; `06_MALIYET.md`). Üreticiye sorulacaklar ve deneme sırası şemanın L5 sayfasındadır.
