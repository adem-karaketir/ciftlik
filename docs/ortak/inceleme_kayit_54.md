# Agrovia 5.4 · Süt kuyruğu yeniden incelemesi

23 Aralık 2026 · ChatGPT · `claude/bold-carson-4lxn71` · `b8be29603bc6765fdbef7a2708a0270f3e5591d4` · Taban `5c15634`

**Karar — Yayın engeli var.** 5.3'teki iki hata, aynı yöntemi kullanan sekmelerde kapandı. Bir sekmenin kilit isteği reddedildiğinde diğer sekme hâlâ gönderirken silme başarılı dönebiliyor. Yayından önce tek bir ortak karar mekanizması ve kilitsiz silmenin kaldırılması gerekiyor.

## Dört sorunun yanıtı

| Soru | Bağımsız sonuç |
|---|---|
| 1. Silme ve gönderme | Aynı yöntemle istek sürerken silme sonucu `gonderiliyor`. Silme önce tamamlanırsa geç kopyadan sonra sıfır çağrı. Yöntemler ayrışınca gönderim sürerken `silindi` döndü. |
| 2. Dolu depo | Yeni kayıt, eski liste boş, gerçek localStorage kotası dolu. İki ve üç sekmede yalnız Web Locks veya yalnız IndexedDB ile dört kombinasyonda da tek yazıcı çağrısı. Üç sekmenin biri Web Locks, diğer ikisi IndexedDB kullanınca iki denemenin ikisinde de iki çağrı. Eski listede de bulunan kayıt için işarete hiç alan kalmayınca iki yöntemde de sıfır çağrı, bir bekleyen. |
| 3. Bitiş işareti | Kısa kalıcı anahtarı geçici işaretle ezen 5.3 yolu kaldırılmış. 5.0 yerindeki işaretinin alan varken taşınması, eski uzun anahtar ve yeni işaretle geç kopya denemelerinde sıfır gönderim. 5.4 kodunda kalıcı işareti ezen yol bulmadım. Eski açık istemciler ve hiç taşınamamış eski işaretler için evrensel güvence yok. |
| 4. Sahiplik alınamazsa | Gönderim durdu, bir kayıt görünür kaldı. Kilit geri geldiğinde yeniden çağırınca bir kez gönderildi. Açık ve sürekli çevrimiçi ekranda kilit düzelince kendiliğinden gönderim garanti edilmiyor. Ayrıca doğrudan silme hâlâ mümkün. |

## Bulgular

### 1. Farklı kilit yöntemleri aynı kaydı eşzamanlı sahipleniyor — yüksek, yayın engeli

**Konum** `src/lib/sahiplik.ts:33–54`, `src/data/bekleyen.ts:250–259,307–330`.

**Tekrar** Aynı kökenden iki sayfada aynı A kaydını açın. İlkinde gerçek Web Locks ile gönderimi başlatın. Yazıcı yanıtını 650 ms bekletin. İkinci sayfada yalnız kilit isteğinin reddedilmesini taklit edin ve ilk yazıcı çağrısı başladıktan sonra silin. İkinci sayfa gerçek IndexedDB'ye geçiyor. Üç tekrarda da ilk çağrı henüz bitmemişken silme `silindi` döndü. Kontrol grubunda her iki sayfa aynı yöntemi kullanınca `gonderiliyor` döndü. Aynı adı kullanmak iki farklı kilit deposunu birleştirmiyor.

**Etki** Kullanıcı kaydı kaldırdığını düşünürken gönderim tamamlanabilir. Dolu depoda farklı yöntemlerle aynı yeni kaydı iki yazıcı çağrısı işleyebilir. Kalıcı çift süt satırı veya iki kat litre gösterilmedi. Yöntem farkını testte bilinçli oluşturdum, sahadaki sıklığı bilinmiyor.

**Düzeltme** Tüm uyumlu sekmelerin silme ve gönderme işlemleri aynı yetkili depoda sıralansın. Örneğin IndexedDB sahipliğini ortak zorunlu adım yapın, Web Locks varsa yalnız ek koordinasyon sağlasın. Ortak karar verilemiyorsa her iki işlemi de erteleyin. Geçici hatada başka bağımsız kilide geçmeyin. Tek sekmede kilit reddi, üç sekmede karışık yöntem ve yoldaki istek sırasında silme testlerini ekleyin.

### 2. Sahiplik yokken doğrudan silme — yüksek, aynı yayın engelinin ikinci yolu

**Konum** `src/data/bekleyen.ts:250–259`, `src/lib/sahiplik.ts:23–29,44–50`, `src/components/SorunluSutler.tsx:40–47`.

**Tekrar** Her iki yöntem de kapalıyken A için Sil çağrısı `silindi` döndü, bekleyen sıfırlandı. Başka sayfa IndexedDB ile A'yı gönderirken silen sayfada iki yöntem de kullanılamadığında yine sonuç `silindi` oldu. 258. satır o sayfadaki başarısızlığı bütün sekmelere genelliyor. Açılış zaman aşımı da aynı sonuca gidebilir.

**Düzeltme** Sahiplik yoksa `silinemedi` dönün, kaydı koruyun. Kullanıcıya bağlantı veya kilit sorunu gösterin. Silme penceresindeki “Sunucuya yazılmamıştır” kesinliğini kaldırın. Cevabı kaybolmuş veya devam eden işlemde bu bilgi doğrulanamıyor.

### 3. Bekleme sonrası otomatik tekrar eksik — orta

**Konum** `src/data/bekleyen.ts:327–335`, `src/data/VeriContext.tsx:59–84,113–136,154–162`, `src/data/kayitKaybi8.test.ts:55–59`.

**Tekrar** Çevrimiçi sayfada bir kayıt beklerken sahipliği kullanılamaz yapın. Gönderim durunca desteği geri verin. Birim testi gönderimi elle tekrar çağırıyor. Uygulamada tekrar yükleme ve internetin geri gelmesi gönderimi tetikleyebilir. 15 saniye zamanlayıcısı yeni kayıt saklanırken kuruluyor. Kilit hatasından sonra sürekli tekrar kurulmuyor. Dakikalık kontrol veriyi tazeliyor.

**Düzeltme** Çevrimiçi ve bekleyen kayıt varsa kilit hatası veya meşguliyet sonrası sınırlı, artan aralıklı tek bir zamanlayıcı kurun. Çıkışta ve işletme değişiminde iptal edin. Sahte saatle hiçbir düğmeye basmadan başarıyı doğrulayın.

## Kapsam

10 hedefli Vitest dosyasında 179/179 geçti. Ek deneylerde gerçek Chromium sayfaları, bağımsız sessionStorage, ortak localStorage, Web Locks ve IndexedDB kullanıldı. Uygulamanın kuyruk modülü çalıştı. Ağ sınırı yerine çağrı sayan gecikmeli süt yazıcısı kullanıldı. Silme sonucu işlev dönüşüdür, ekranda başarı bildirimi görüldüğü iddia edilmiyor. Tam tarayıcı paketi, fiziksel iPhone ve canlı sistem çalıştırılmadı. Kod ve veritabanında değişiklik yapılmadı.

**Yayına geçiş ölçütü** Bir sekmedeki kilit hatası diğerinin sahipliğini geçersiz kılamamalı. Ortak karar yokken silme ve gönderim durmalı. Üçüncü bulgu tek başına yayını engellemez.
