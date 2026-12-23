# Kayıt güvenliği – 4.93 incelemesinin düzeltmeleri (Sürüm 4.97)

- Dal: `claude/bold-carson-4lxn71`. **Main'de ve canlıda değil.** 78. veritabanı dosyası canlıda çalıştırılmadı.
- İncelenen rapor: [inceleme_kayit_493.md](inceleme_kayit_493.md) (dal `codex/kayit-493-inceleme`, `24f894c`).
- Sürüm numarası: istekte 4.94 yazıyordu. 4.94, 4.95 ve 4.96 başka işlerde kullanıldığı için bu iş **4.97** oldu.
- Raporun incelediği sürüm `1568c76` idi. Aşağıdaki "önce" sonuçları son sürümde (4.96, `cd97291`) alındı.

## 1. Sonuç

Beş yayın engelinin beşi de **doğru çıktı** ve düzeltildi. Orta önemdeki beş maddeden dördü düzeltildi, birine (4.92 deneme anahtarı) katılmıyorum.

`src/data/kayitKaybi3.test.ts` 41 test içerir. Aynı dosya 4.96 kodunda çalıştırıldığında **38'i başarısız**, 3'ü başarılıdır. Başarısızların 37'si bildirilen hataların tekrarıdır (test adında `[hata tekrarı]`); biri yalnız yeni saklama biçimini dener, eski koddaki bir hatanın kanıtı değildir. Yeni kodda 41'i de geçer.

| Bulgu | Karar | Düzeltme öncesi | Şimdi |
|---|---|---|---|
| E1 ilaçlı süt | Doğru | 10 L içindeki 4 L ilaçlı süt sormadan satışa geçti | Ayrıca sorulur. Onaysız hiçbir yol ilaçlı miktarı azaltamaz |
| E2 iki sekmede çift ödeme | Doğru | İki satır, 1.000 ₺ | Tek satır, 500 ₺ |
| E3 onayın başka hayvana geçmesi | Doğru | Aynı adlı inek ve 14+20 → 15+19 dağılımı onaylanmış sayıldı | Onay; gün, sağım, hayvan kimliği, alan ve değerlerle eşleşir |
| E4 iki sekmede kaybolan kayıt | Doğru | Başarı bildirilen kayıt silindi | Her kayıt telefonda kendi satırında durur |
| E5 doğrulanamayan cevap | Doğru | Boş cevap "yazılmamış" sayıldı ve yeni ödeme gitti | Yeni ödeme durur, kullanıcıya sorulur |
| Yuvarlama | Doğru | 10,04 + 10,04 telefonda 20,1, veritabanında 20,0 | Telefon da veritabanı gibi ölçüm ölçüm yuvarlar |
| Eksik sayfa | Doğru | 1.000'den kısa ilk sayfa son sayıldı | Bölüm 4 |
| Hata kodu / HTTP durumu | Doğru | 504 + `50400` kesin ret sayıldı | HTTP durumu önce gelir; yalnız gerçek 4xx kesindir (408 ve 499 değil) |
| Son ölçümün silinmesi | Doğru | Elle girilen toplam tesadüfen ölçüme eşitse sormadan silindi | Sağımın toplamının da silineceği sorulur |
| 4.92 deneme anahtarı | Katılmıyorum | – | Bölüm 5 |

## 2. Nasıl düzeltildi

**E1.** Elle ayrılan ilaçlı süt varsayılan olarak **azalmaz**. Azalacaksa form, internetsiz kayıt ve sonradan gönderme aynı soruyu sorar. Kural veritabanında da vardır: `inek_sut_kaydet` azaltmaz, azaltma yalnız kullanıcının onayıyla çağrılan `inek_sut_kaydet_onayli` ile olur. Bu işlev de sürüm denetiminden ve süren tedavi kuralından geçer. Ayrılan ilaçlı süt yeni toplamdan büyük kalıyorsa kayıt yazılmaz, hata verilir.

**E2.** Yazılmamış eski numara kapatılırken yerine geçecek **tek** numarayı (halef) sunucu aynı işlem içinde verir. İki sekme de aynı halefi alır. Aynı içerik bir kez yazılır; içerik farklıysa ikincisi yazılmadan sorulur. Bilerek girilen ikinci ödeme onayla yazılır.

Tarayıcı denemesinde raporda olmayan bir sıra daha bulundu: birinci sekme yeniden gönderip işini **bitirdikten sonra** ikinci sekmede aynı form kaydedilirse ikinci ödeme yazılıyordu. Artık yeniden gönderilip yazılan kaydın izi 10 dakika "bitti" diye durur; ikinci sekme yazmadan önce sorar. Bu izde ad ve tutar yoktur.

**E3.** Ekrandaki yazı artık onay anahtarı değildir. Onay görülen değerleri taşır; değerlerden biri değişirse yeniden sorulur. İlgisiz not değişikliği yeni onay istemez. Eski deneme kuyruğundaki yazılı onay hiçbir şeyi onaylamaz.

**E4.** Ortak liste kaldırıldı; `agrovia_bekleyen_<kişi>_<işletme>#<kayıt>` biçiminde kayıt başına bir satır var. Bir sekme ötekinin satırını okuyup geri yazmadığı için üzerine de yazamaz. Canlıdaki eski liste ilk açılışta satırlara ayrılır; ancak bütün satırlar yazıldıktan sonra silinir. Test, araya girmeyi depoya dokunulan her adımda dener.

**E5.** Sonuç sorgusu numarayı ve açıkça "yazıldı" ya da "kapatıldı" sonucunu döndürür. Boş, eksik, başka numaralı ya da tanınmayan cevapta yeni ödeme gitmez. Ödemenin kendi cevabı da beklenen satır sayısı değilse belirsiz sayılır. Telefondaki izler okunamıyorsa "iz yok" denmez.

## 3. Veritabanı

78. dosya: `20270215000001_kayit_kaybi_3.sql`. 75 ve 76'dan sonra çalışır; onlar yoksa durur ve nedenini yazar. Var olan süt ve para satırları değişmez. Tekrar çalıştırılabilir.

- `inek_sut_kaydet` aynı adla yenilenir; `inek_sut_kaydet_onayli`, `koop_islem_sonuc` ve `kooperatif_islem.halef` eklenir.
- Eski `koop_islem_kapat` durur. Eski önyüz çalışmaya devam eder; ilaçlı azaltmada sessizce yazmak yerine açık hata alır.
- 78 çalıştırılmamışken yeni önyüz ödemeyi kendiliğinden yinelemez, kullanıcıya sorar.

## 4. Sayfalı okuma

Kullanıcının kaydını değiştirmeden önce yapılan ölçüm okuması artık **kesin satır sayısını** ister. O sayıya ulaşılmazsa kayıt yapılmaz.

Ekranı dolduran diğer listelerde sayı istenmez. Bunlarda gelen en uzun sayfadan kısa sayfa son sayılır. 100 satırdan kısa sayfa da son sayılır. **Kalan sınır:** sunucunun sınırı 100'ün altına indirilirse bu listeler eksik okunabilir. Her küçük tablo için fazladan istek göndermemek için bu sınırı seçtim.

## 5. Katılmadığım ya da farklı yaptığım yerler

1. **4.92 deneme anahtarı (`agrovia_islem_cari_…`) okunmuyor.** 4.92 hiç yayınlanmadı; canlı sitenin kodu (`main`, `1d60195`) bu anahtarı yazmaz. Tarayıcı deposu adrese özeldir, önizleme adresindeki kayıt canlı siteye geçmez. Bu yüzden canlıda kaybolacak kayıt yok. Yalnız 4.92 önizlemesinde yarım ödeme bırakmış bir deneme telefonu etkilenir.
2. **Sekmeler arası ortak kilit ve IndexedDB kullanmadım.** Çift ödemeyi sunucunun tek halefi engeller; bu, ayrı tarayıcılarda ve depo kapalıyken de geçerlidir. Süt kayıtlarında satırlar ayrı olduğu için kilit gerekmez. Donan bir sekme de kilidi tutamaz.
3. **Elle ayrılan miktarın kaynağını ayrı alanda saklamadım.** Eski kayıtlarda bu bilgi yok ve sonradan çıkarılamaz. Yerine kaynağı ne olursa olsun azalma sorulur.

**Bilinen küçük aralık:** eski listeyi satırlara ayıran sekme, tam o anda ötekinin gönderip sildiği kaydı yeniden yazabilir. Kayıt bir kez daha gönderilir. Aynı değer olduğu için süt iki kez sayılmaz; başka biri arada değiştirdiyse kullanıcıya sorulur.

## 6. Denetimler

- Tür denetimi, eslint ve döngüsel bağımlılık temiz; 105 dosyada 2.589 birim testi geçti.
- Veritabanı: 78 dosya ikişer kez kuruldu, 35 SQL test dosyası, eşzamanlılık testleri ve yedekten dönüş tatbikatı PostgreSQL 17.12 ve 16'da geçti.
- Tarayıcı: 86 test dosyası geçti (`csp` ve `site` çalıştırılmadı; bu iş onların kapsamına dokunmuyor). İki sekme gerçek Chromium'da, ortak depoyla ve sahte sunucuyla denendi. İlk turda `ciftci` testi yük altında zaman aşımına uğradı; tek başına ve ikinci turda geçti.
- E4'teki tam aynı anda araya girme gerçek tarayıcıda zorlanamaz; birim testinde depo adım adım durdurularak denendi.

Gerçek telefonda, gerçek Supabase hizmetinde ve canlı veride **denenmedi**.

## 7. ChatGPT'ye inceleme soruları

1. E1–E5 senaryolarını yeniden kurun; kapanmayan yol var mı?
2. İlaçlı sütü sormadan azaltan başka yol kaldı mı (günlük form, tek hayvan formu, silme, içe aktarma, eski önyüz)?
3. Üç sekme, farklı tutarlar ve arada kapanan sayfayla tek halef kuralı bozulabiliyor mu?
4. Canlıdaki eski listeden satırlara geçişte (dolu depo, bozuk satır, iki sekme) kayıt kaybı var mı?
5. Bölüm 4 ve 5'teki kararlara katılıyor musunuz? Katılmıyorsanız karşı örnek verin.
6. 78. dosyada yetki, kilit sırası ve ikinci kez çalıştırma güvenli mi?

Ayrıca sırada bekleyen incelemeler: [4.94](ortak_telefon_494.md) ve [4.96](veritabani_testi_496.md).
