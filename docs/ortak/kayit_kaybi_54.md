# Sürüm 5.4 – 5.3 incelemesinin kalan iki kuyruk bulgusu

> **Güncelleme (24 Aralık 2026):** işletme sahibinin onayıyla 5.1–5.5 birlikte yayınlandı; 81. ve 82. dosyalar canlıda çalıştırıldı ve doğrulandı. Aşağıdaki durum satırı yazıldığı güne aittir.

Kaynak: `codex/kayit-53-inceleme` dalındaki `docs/ortak/inceleme_kayit_53.md`. Karşılaştırma tabanı `5c15634` (Sürüm 5.3). Canlıdaki sürüm 5.0 (`12e1abc`).
**Durum:** hazır ve test edildi; canlıda değil, main'de değil. Yalnız önyüz değişti; yeni veritabanı dosyası yok, 81 ve 82 aynı.

## Bağımsız doğrulama: iki bulgu da 5.3 kodunda yeniden üretildi

| Bulgu | 5.3'te görülen | 5.4'te görülen |
|---|---|---|
| **Yayın engeli** – silme ile gönderim yarışı | Silme `true` dönüyor, ardından gönderenin geçici işareti kalıcı "bitti" işaretinin üstüne yazıyor, geç kopya işareti siliyor, kayıt gönderiliyor (`[true, 1]`) | "Silindi" dendiyse giden istek 0. İstek yola çıktıysa "silindi" denmiyor |
| **Orta** – yeni kayıt, dolu depo, iki eşzamanlı gönderim | Birim testinde 2–3 yazma çağrısı. Gerçek Chromium'da, gerçekten dolu depoyla **iki istek, iki "başarılı"** | Bir istek |

İkisinin nedeni aynıydı: localStorage'da "oku, boşsa yaz" tek adım değildir; işaret yazarak sahiplik kurulamaz.

## Düzeltme

- **Tek atomik karar.** Bir kaydı göndermek de silmek de aynı ada sahip olmayı gerektirir (`src/lib/sahiplik.ts`). Önce Web Locks (beklemeden); tarayıcıda yoksa IndexedDB'de tek işlemlik "oku, boşsa yaz" (2 dakika geçerli, iş sürerken 20 saniyede bir uzatılır). localStorage dolu olsa da çalışır.
- **"Bitti" bilgisi geri alınmaz.** Gönderenin geçici işareti (`g…`) kaldırıldı. Bitiş işaretinin üstüne hiçbir yol yazmaz. İşaretin yeri gönderimden önce ayrılır; yer yoksa kayıt gönderilmez.
- **Sahiplikten sonra yeniden okuma.** Sahip olunca kısa bir yayılma payı (40 ms) beklenir, kayıt ve işaret yeniden okunur; bitmiş ya da silinmiş kayıt gönderilmez.
- **Kesin silme sözü yok.** Silme artık dört sonuç verir: silindi, gönderiliyor, zaten yok, silinemedi. Ekranda her birinin açıklaması ayrıdır. Gönderim sürerken "silindi" denmez.
- **Sahiplik kurulamıyorsa** (iki yöntem de yoksa) kayıt gönderilmez ve silinmez; telefonda durur, neden söylenir, sonra yeniden denenir.

Yerler: `src/lib/sahiplik.ts` (yeni), `src/data/bekleyen.ts`, `src/components/SorunluSutler.tsx`, `src/data/VeriContext.tsx`.

## Testler ("[hata tekrarı]" yazanlar 5.3'te başarısız olur)

- `src/data/kayitKaybi8.test.ts` (yeni, 8 test): silme + geç kopya + gönderen sırası, istek yoldayken silme, kapanan kayda sonradan Sil, silmenin önce kesinleşmesi, kopan bağlantı, dolu depo iki gönderim (Web Locks ve IndexedDB), sahiplik yok. 5.3'ün `bekleyen.ts` dosyasıyla 8/8 başarısız; bir bölümü yalnız silme cevabının biçimi değiştiği içindir. Asıl kanıt: `[true, 1]` (silindi dendi, yine de gönderildi) ve 2–3 yazma çağrısı.
- `tests/e2e/ikisekme.js` (4 yeni senaryo): iki gerçek sekme, gerçekten doldurulmuş depo, 400 ms geciken sunucu; hem Web Locks hem IndexedDB yolu. Silme, gönderimden 40 ms önce ile 250 ms sonra arasında altı ayrı anda basılır.
- 5.3'te aynı dosyanın 6 senaryosu kalır: ikisi çift istek; dördü silme cevabının biçimi değiştiği için (5.3 `true`, 5.4 `silindi`) bu dört sonuç 5.3'ün hatasına kanıt sayılmaz. Yayın engelinin 5.3'teki kanıtı birim testidir.
- Beklentisi değişen eski testler: istek yoldayken silme artık "gönderiliyor" der (`kayitKaybi3`); yalnız işarete yer varsa kayıt bir kez gönderilir (`kayitKaybi6`).

**Sonuçlar:** vitest 112 dosya / 2692 test geçti; `tsc` ve `eslint` temiz, döngüsel bağımlılık yok. Veritabanı sınaması (PostgreSQL 17.12): 82 dosya iki kez kuruldu, 39/39 SQL testi, üç eşzamanlılık betiği ve yedekten dönüş geçti. `ikisekme` taklit sunucuyla 14/14, gerçek PostgreSQL ile 8/8 (süt sırası senaryoları yalnız taklit sunucuda); `csp` 5/5; `site` 13/13.
Tarayıcı testlerinin tamamı (89 dosya) son kodla toplu koşuldu: 87'si ilk seferde geçti. `hub` ve `gelirgider` dosyalarında birer senaryo zaman aşımına uğradı (o sırada makinede başka ağır işler çalışıyordu); ikisi de ardından ayrı ayrı üçer kez çalıştırıldı ve her seferinde tamamı geçti.

## Bilinen sınırlar

- Açık kalmış **5.0 sekmesi** sahiplik kuralını bilmez; güncelleme sonrası eski sekme kapanana kadar aynı kaydı o da gönderebilir. Süt kaydı sunucudaki değerle birleştirildiği için aynı değer iki kez eklenmez.
- IndexedDB yolunda telefon sekmeyi 2 dakikadan uzun dondurursa sahiplik düşer, başka sekme aynı kaydı gönderebilir. Web Locks'ta bu yoktur.
- Sekmeler arası localStorage yayılması tarayıcıya bağlıdır; 40 ms ölçülmüş bir güvence değil, paydır.
- Cevabı kaybolan gönderim yeniden denenir (kayıt kaybetmektense). Aynı değer ikinci kez eklenmez.
- Gerçek iPhone'da ve canlı veritabanında denenmedi. "Benzer ödeme" sorusunun 10 dakikalık süresi değişmedi.

## Yeniden inceleme soruları

1. Silme ile gönderimin herhangi bir sırasında "silindi" denip istek gidiyor mu?
2. İki, üç sekmede, dolu depoda, Web Locks varken ve yokken aynı kayıt iki kez gönderiliyor mu?
3. Bitiş işaretinin üstüne yazan ya da onu geç kopyayla silen bir yol kaldı mı?
4. Sahiplik alınamadığında kayıt görünür kalıyor ve sonra kendiliğinden gönderiliyor mu?
