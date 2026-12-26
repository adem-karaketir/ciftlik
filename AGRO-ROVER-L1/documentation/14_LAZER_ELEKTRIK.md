# 14 – Lazerin elektrik ve güvenlik hattı (0.13, 26 Aralık 2026)

Şema: `electronics/AGRO_ROVER_L1_lazer_semasi.pdf` (5 sayfa; ilk sayfa herkes için genel bakış). Kaynak `electronics/lazer_sema.py`, denetim `electronics/lazer_denetim_sonuc.md`. Lazerin içi tasarlanmaz; satın alınan **kapalı** modülün beslemesi ve kesme hattı çizilir.

**Modülün güvenlik belgesi, lazer güvenlik uzmanı ve elektrik mühendisi onayı olmadan lazere enerji verilmez.**

## Kararlar

1. **Lazerin kendi bataryası var.** 0.12'de iki batarya yan yana düşünülmüştü. Dolulukları farklıysa aralarında denetimsiz akım geçer ve satıcının izni belirsizdir. Ayrı batarya bunu kaldırır, lazer arızası aracın gücünü düşürmez, bataryadan istenen akım 25 A'ya iner. **Bedeli:** lazerli çalışma en kötü durumda 2,2 yerine yaklaşık 1,6 saat.
2. **Lazer yalnız hepsi sağlanınca çalışır:** araç stopları serbest, "basılı tut" basılı, anahtar açık, bakım kapağı kapalı, muhafaza aşağıda, dört köşe yerde. Biri bozulunca lazer güvenlik rölesi (SL) iki kontaktörü ve modülün iki güvenlik girişini birlikte keser.
3. **Kendiliğinden geri gelmez.** Operatör LAZER KURMA düğmesine yeniden basar. Engebeli tarlada bu sık olabilir; kaç kez olduğu önce lazersiz denemede sayılır. Otomatik geri gelme ancak uzman onayıyla düşünülür.
4. **Düğme bırakılınca lazer beklemez.** Araç 1 saniye içinde yumuşak durur, lazer hemen kesilir.
5. **Yazılım yalnız izin verebilir veya kesebilir;** güvenlik kontaklarını atlayamaz.
6. **Uyarı lambaları modülün beslemesine bağlıdır;** güç varsa yanar.

Anahtar, uzaktan kesme girişi, elle yeniden kurma, ışık çıkış uyarısı ve ışığı kapatan kapak, yüksek sınıflı lazerlerde aranan özelliklerdir ([UNSW kontrol listesi](https://research.unsw.edu.au/document/Laser%20product%20safety%20standard%20checklist%20%284%29.pdf); standardın kendisi okunmadı).

## Denetim

Lazer devresi ana araç devresiyle birlikte sınandı: 22 güvenlik durdurucusunun her biri lazeri tek başına kesti; tek bir kontak yapışık veya kopukken de hepsi kesti. Ana aracın eski sınamaları da yeniden geçti. **Mantık denetimidir; gerçek deney, güvenlik düzeyi (PL) hesabı ve uzman onayı yerine geçmez.**

## Kapanmayan konular

1. **Çamurlu zemin anahtarı.** Anahtar basılı kalırsa ve muhafaza aşağıdayken o köşede boşluk oluşursa zincir görmez. Kart, muhafaza her kalktığında dört anahtarın da açıldığını denetler; bu yazılım önlemidir ve yetmeyebilir. Köşe başına farklı ikinci algılayıcı veya ışık ölçümü uzmanla seçilmeli.
2. **Eteğin ortasındaki çukur.** Köşe anahtarları bunu görmez. Sızıntı ölçülmeden zincir yeterli sayılmaz.
3. **Modülün güvenlik girişi.** Kaç kanal, hangi gerilim, tepki süresi bilinmiyor. Şemadaki iki kuru kontak varsayımdır.
4. **Ürün seçimi.** SL, SR1/SR2 kontak çoğaltma, algılayıcılar, kontaktörler ve soğutucu seçilmedi.
5. **Lazer kutusu.** Bu parçalar ana elektronik kutusuna sığmaz; ayrı IP65 kutu gerekir. Yeri 3B çizimde yok.
6. **Şarj kapağı.** İki şarj prizi aynı kapağın altına alınmalı ve S8 kapağa bağlanmalı; 3B çizimde şimdi tek priz var.

Güvenlik hattının parçaları yaklaşık 43–118 bin TL (pay hariç, çoğu tahmin; `06_MALIYET.md`). Üreticiye sorulacaklar ve deneme sırası şemanın L5 sayfasındadır.
