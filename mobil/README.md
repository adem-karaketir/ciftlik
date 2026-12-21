# Agrovia Android (deneme)

Sürüm 4.65. Capacitor kabuğu: telefona kurulan uygulama **canlı siteyi (https://app.agrovia.com.tr) açar**.
Sitedeki her güncelleme uygulamaya kendiliğinden gelir; APK'yı yeniden kurmak yalnız bu klasör değişince gerekir.

## APK nasıl üretilir
GitHub › Actions › **Android APK** › *Run workflow* (veya `mobil/` değişip main'e gönderilince kendiliğinden).
Bitince APK iki yerde olur: GitHub › Releases › **deneme-apk** (agrovia-deneme.apk) ve iş akışının "Artifacts" bölümü.

## Telefona kurulum
1. agrovia-deneme.apk dosyasını telefona indirin, dokunun.
2. "Bilinmeyen kaynaklardan yüklemeye izin ver" sorulursa o tarayıcı / dosya uygulaması için izin verin.
3. Play Protect uyarısı çıkarsa "Yine de yükle".

Deneme imzası her derlemede değişebilir; yeni APK "uygulama yüklenmedi" derse eskisini kaldırıp yenisini kurun
(verileriniz sunucuda durur; yalnız telefonda bekleyen, gönderilmemiş süt kaydı varsa önce internete bağlanıp gönderin).

## Ne var, ne yok
- Var: giriş, bütün ekranlar, kamera ile küpe/hayvan fotoğrafı, konum, internetsiz süt kaydı (bir kez açıldıktan sonra),
  Excel/PDF/CSV dosyası (İndirilenler klasörüne kaydedilir ve paylaşma menüsü açılır – `DosyaKoprusu.java`).
- Yok (sonraki aşama, Bölüm 37): telefona bildirim (Android WebView web bildirimini desteklemez; yerel bildirim eklentisi gerekir),
  Play Store sürümü (sahibin sakladığı imza anahtarı ile AAB), iPhone sürümü.

## Yapı
- `capacitor.config.json` – uygulama kimliği `tr.com.agrovia.app` (Play Store'da kalıcıdır), adres, kullanıcı aracısına `AgroviaAndroid/1`.
- `www/hata.html` – internet yokken açılan sayfa.
- `android/` – yerel proje (simgeler public/brand/icon-maskable-512.png'den üretildi). `assets/` ve eklenti klasörü `npx cap sync android` ile üretilir, depoda yoktur.
- Web tarafı: `src/lib/dosyaIndir.ts` (indirme tek yerde; köprü varsa ona verir), `BildirimKarti` uygulamada ayrı açıklama gösterir.
