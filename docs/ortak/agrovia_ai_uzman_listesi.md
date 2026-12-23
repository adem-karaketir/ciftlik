# Agrovia AI – uzman onayı bekleyen içerikler (Sürüm 4.88)

22 Aralık 2026 • Hazırlayan: Claude • Bu liste bir onay belgesi **değildir**; hiçbir satır henüz bir veteriner veya ziraat mühendisi tarafından onaylanmadı.

**Neden var:** Aşağıdaki metinler hayvan sağlığını veya yemlemeyi etkiler. Kurallar ve testler yalnız "cevap yazımızla uyuşuyor mu" diye bakar; yazının kendisinin doğru olup olmadığını uzman söyler.

**Nasıl doldurulur:** uzman satırı okur, "uygun" veya düzeltmesini yazar; ad, unvan ve tarih ekler. Düzeltme gelirse yazı (`src/lib/bilgi.ts`) değiştirilir, `npm run ai:bilgi` çalıştırılır.

## 1. Asistanın sabit cümleleri (önce bunlar)
Kullanıcı bunları yapay zekâ olmadan, birebir görür. Yer: `supabase/functions/asistan/talimat.ts`.

| Metin | Uzmana sorulan | Onay |
|---|---|---|
| `ACIL_LISTE` – "Önce acil mi bakın…" | Liste eksiksiz mi? Çiftçinin anlayacağı başka acil belirti eklenmeli mi? | bekliyor |
| `hasta` – hasta hayvan yönlendirmesi | "Ötekilerden ayırın, temiz su bulundurun" her durumda uygun mu (örneğin doğum, boğulma, şişkinlik)? | bekliyor |
| `hasta` ve `teshis` – yeni ilk cümle (4.87): "Durumu kötüyse veya kötüleşiyorsa okumayı bırakıp hemen veterinerinizi arayın." | Her hasta hayvan sorusunun başında durması uygun mu, sözü doğru mu? | bekliyor |
| `teshis` – teşhis istenince | Aranırken hazırlanacak bilgiler doğru ve yeterli mi? | bekliyor |
| `ilac` – ilaç sorulunca | Bekleme süresi cümlesi doğru mu? | bekliyor |
| `acil` – "Bu acil olabilir: beklemeden veterinerinizi arayın." | Hangi durumlarda çıkmalı? Tanınan durumlar `acil.ts` içindedir | bekliyor |
| Başlığı çıkmayan söyleyişler (4.88) | "Burnundan hava girmiyor gibi", "suya düştü, soğudu kaldı", "akıma kapıldı" acil sayılmalı mı? "Hareketsiz duruyor" tek başına acil mi? | bekliyor |

## 2. Sağlık, üreme ve buzağı yazıları (veteriner)
| Yazı | Başlık | Özellikle bakılacak bölümler | Onay |
|---|---|---|---|
| `bilgi-kizginlik` | Kızgınlık belirtileri ve tohumlama zamanı | Süre ve döngü; Ne zaman tohumlanır? | bekliyor |
| `bilgi-gebelik` | Gebelik kontrolü ve gebelik süresi | Kontrol; Süre | bekliyor |
| `bilgi-tutmayan` | Tohumlaması tutmayan inek | Ne yapmalı? | bekliyor |
| `bilgi-kuruya` | Kuruya çıkarma ve kuru dönem | Zamanı; Nasıl?; Kuru dönemde besleme | bekliyor |
| `bilgi-dogum` | Doğum belirtileri ve doğumda yapılacaklar | Doğum sırasında; Hemen veteriner çağırın | bekliyor |
| `bilgi-agiz-sutu` | Ağız sütü (kolostrum) | Ne zaman ve ne kadar?; İpuçları | bekliyor |
| `bilgi-buzagi-besleme` | Buzağı besleme ve sütten kesme | Süt dönemi; Sütten kesme | bekliyor |
| `bilgi-buzagi-ishal` | Buzağı ishali | İlk yapılacaklar; Hemen veteriner çağırın; Önlem | bekliyor |
| `bilgi-mastitis` | Mastitis (meme iltihabı) | Belirtiler; Önlem; Tedavi | bekliyor |
| `bilgi-bekleme` | İlaç bekleme (arınma) süresi | Neden önemli?; Nasıl uygulanır? | bekliyor |
| `bilgi-asi` | Aşılar: genel bilgi | Sık yapılan aşılar; Dikkat | bekliyor |
| `bilgi-dogum-sonrasi` | Doğum sonrası sorunlar: süt humması ve ketozis | Süt humması (kan kalsiyumu düşüklüğü); Ketozis (enerji açığı); Önlem | bekliyor |
| `bilgi-topallik` | Tırnak bakımı ve topallık | Önlem | bekliyor |

## 3. Yem, süt ve genel yazılar (ziraat mühendisi; sayılar öncelikli)
| Yazı | Başlık | Özellikle bakılacak bölümler | Onay |
|---|---|---|---|
| `bilgi-sagim` | Temiz sağım adımları | Sıra; İpuçları | bekliyor |
| `bilgi-sut-kalite` | Süt kalitesi: yağ, protein, somatik hücre, bakteri | İyileştirmek için | bekliyor |
| `bilgi-rasyon` | Rasyonun temelleri: kaba ve kesif yem | Temel kurallar; Su | bekliyor |
| `bilgi-silaj` | Silaj kalitesi ve saklama | tamamı | bekliyor |
| `bilgi-sicak-stresi` | Sıcak stresi | tamamı | bekliyor |
| `bilgi-enerji-kuru-madde` | Kuru madde, enerji ve protein nedir? | Kuru madde (KM); Enerji (NEL, MJ); Ham protein (HP); Lif (NDF); Kalsiyum ve fosfor; Dikkat | bekliyor |
| `bilgi-gunluk-ihtiyac` | Grup grup günlük ihtiyaç ve öğün önerisi | Tavsiye edilen değerler (baş başına, günlük); Sağmal inekte süte göre enerji; Sağmal İnek: öğün; Kuru İnek: öğün; Düve: öğün; Tosun: öğün; Dana: öğün; Buzağı: öğün; Unutmayın | bekliyor |
| `bilgi-yem-degerleri` | Yaygın yemlerin besin değerleri | Ortalama değerler; Okurken | bekliyor |
| `bilgi-ornek-rasyonlar` | Örnek rasyonlar | Nasıl kullanılır?; Sağmal inek – mısır silajlı (25 litre süt); Sağmal inek – silajsız (20 litre süt); Sağmal inek – yüksek verim (32 litre süt); Kuru inek (doğuma 3 haftadan fazla var); Düve (yaklaşık 12–15 aylık); Besi tosunu (yaklaşık 350–500 kg); Dana (6–12 aylık); Buzağı (sütten kesmeye yakın); Unutmayın | bekliyor |
| `bilgi-ogun-duzeni` | Yemleme düzeni ve öğünler | Temel kurallar; Karışık yemleme (TMR); Artık yem | bekliyor |
| `bilgi-kondisyon` | Vücut kondisyonu (zayıflık–yağlılık) | Nasıl bakılır? | bekliyor |
| `bilgi-yeni-hayvan` | Yeni hayvan alırken | Almadan önce; Getirdikten sonra | bekliyor |

## 4. Uzman onayı gelene kadar
- Asistan kişinin hasta hayvanı için bu yazılardan bile teşhis veya ilaç söylemez; sabit yönlendirme çıkar.
- Yazıda bulunan bir yem miktarı "yazımızda yazıyor" diye gösterilir. Bu, uzman onaylı demek değildir.
- Liste eksiksizliği testle korunur: yeni bir bilgi yazısı bu dosyaya eklenmezse `asistanYeniSoru486.test.ts` hata verir.
