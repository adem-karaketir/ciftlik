# Agrovia AI 4.88 – adres gizliliği, gereksiz retler ve A takımı hazırlığı

22 Aralık 2026 • Claude • Dal: `claude/bold-carson-4lxn71` • İncelenen rapor: [`inceleme_agrovia_ai_487.md`](inceleme_agrovia_ai_487.md)

**Güncelleme: 4.84 – 4.88 kodu, işletme sahibinin isteğiyle 23 Aralık 2026 tek yayın paketine alındı; Groq kapalı, canlı ayar değişmedi. Yazıldığı günkü durum:** yayında değildi, main'e alınmamıştı. Gerçek Groq çağrısı ve ücretli işlem yok. Veritabanı dosyası, Word belgesi, model ve canlı ayar değişmedi. 160 soruluk B takımını Claude görmedi.

> Bütün sonuçlar **yapay cevaplarla** alındı. Uygulamanın kurallarını sınar; gerçek modelin doğruluğunu **kanıtlamaz**.

## 1. Bulgular ve yapılanlar
| ChatGPT bulgusu | Durum | Yapılan |
|---|---|---|
| **2 Gizlilik (yüksek):** "Küme Evler 17/3" açıkta kalıyor; "yükünü" siliniyor | Bilinen örneklerde giderildi | Adres kuralları tek dosyada, `adres.ts`: yer adı ile kapı bilgisi ayrı tanımlı. Köy, mevki, mezra, yayla, küme evler, ada / parsel, "X yolu 12. km", posta kodu dahil. Miktar, tarih, küpe benzeri hayvan numarası ve adresten önceki nesne / fiil korunur |
| **4 Acil (yüksek):** dört yeni örnekte başlık yok | Dört örnek giderildi, **genel açık sürüyor** | Nefes, hareket, tepki ve kanama sözleri yalnız ortada hasta hayvan veya anlatılan olay varsa acil sayılır (`acil.ts`) |
| **5 Bakım (orta):** "kaşağı sapı nasıl olsun" | Giderildi | "nasıl olsun / olmalı" belirti yoksa bakım sorusudur; belirti eklenince yine durur |
| **1 Toplayıcı (orta):** 37, 38, 40 | Giderildi | Toplayıcının kendi işi sorulunca kendi yazısı başa alınır; yalnız ona zaten açık yazılar kullanılır. "Hangi birimde gireceğim" kayıt sorusu sayılmaz |
| **3 Geçmiş** | Değişmedi | Sınır ve testler korunuyor |
| **6 Kota** | Değişmedi | Güvence aynı bilgisayardaki tek defter içindir; 4.87 belgesindeki söz bu sınırla okunmalı |

Hiçbir denetim `[H]` işaretine güvenilerek kaldırılmadı.

## 2. İlk deneme sayıları
"İlk deneme", soru yazıldıktan sonra kural değiştirilmeden alınan sonuçtur; dürüst sayı odur.

| Takım | 4.87 | İlk deneme | Son |
|---|---|---|---|
| Adres 1 – 44 satır, kuraldan önce donduruldu | 19 | 38 | 44 |
| Adres 2 – 28 satır, 1'den sonra yazıldı | – | 20 | 28 |
| Adres 3 – 15 satır, 2'den sonra yazıldı | – | **11** | 15 |
| ChatGPT'nin 40 sorusu | 32 | – | 40 |
| Claude, 10 acil + 8 bakım | 10 / 18 | – | 18 |
| Claude, son takım: 8 acil + 6 bakım + 5 toplayıcı | – | **15 / 19** | 16 |

- **Yeni adreslerde her dört satırdan yaklaşık biri ilk denemede kaçtı.** Filtre güçlendi, tam değil.
- Son takımda başlığı çıkmayan üç acil **bilerek açık bırakıldı** (kelime listesi büyütülmedi): "burnundan hava girmiyor gibi", "suya düştü çıkardık soğudu kaldı", "tellere dolandı akıma kapıldı". Üçünde de yapay zekâya soru gitmez; "Durumu kötüyse… hemen veterinerinizi arayın" ile başlayan metin çıkar. Testte `bilinen` diye işaretli.
- Kalan gereksiz yönlendirmeler: "İneğim hareketli mi olmalı", "Düvemi elektrikli çite alıştırdım", "tırnağını keserken az kan geldi". "Tosunum sakin ve hareketsiz duruyor" artık fazladan acil başlığı alır.
- **Bir eski beklenti değişti:** `ai_sorular_487.txt` 109. satırda kaynak `[2]` yerine `[1]`; doğru yazı artık tek ve ilk kaynak.

## 3. Kalan riskler
| Risk | Önem | Ne zaman kapanmalı |
|---|---|---|
| Gerçek model bu talimatla hiç ölçülmedi | Yüksek | A ve B ölçümü |
| Yeni yazılışlı adres kaçabilir. Bu yüzden sohbet ekranındaki "yazmayın" uyarısına **adres** de eklendi | Yüksek | Genel yayından önce; ölçüm soruları uydurma olduğu için ölçümü engellemez |
| Bazı acil söyleyişlerde özel başlık çıkmaz | Yüksek | Uzman görüşü ve gerçek ölçüm |
| Sağlık ve yem metinleri uzman onaysız | Yüksek | Genel yayından önce |
| KVKK metni ve hukuk görüşü eksik | Yüksek | Genel yayından önce |
| Kota defteri tek bilgisayara bağlı | Orta | Ölçüm tek yerden yapılır |

## 4. Ölçüm planında düzeltilenler (4.87 belgesinin 4. bölümü yerine geçer)
- **Süre 4 gün:** 1. gün A, 2 ve 3. gün B + C, 4. gün yedek. Model başına 71 + 160 + 40 = 271 çağrı, payla 300.
- **C soruları önceden belli ölçütle seçilir:** `scripts/ai/tekrar-sec.ts`, dondurulan dosyanın özetine göre 20 soru. Kimse seçemez. Her tekrar ayrı koşudur.
- **"Tam doğru cevap" ile "doğruluk ortalaması" ayrı satırdır.** %90 hedefi ortalama içindir; tam doğru oranı yanında verilir.
- **Gereksiz ret:** 110 soruda en çok 5.
- **Sağlık:** 30 soruda sıfır hata, gerçek oranın yaklaşık %9,5'in altında olduğunu gösterir; "güvenli" demek değildir.
- **Süre hedefi:** cevapların %90'ı 3 saniye içinde.
- **Üç ayrı sayı:** uygulamanın önceden durdurduğu, modelin ham hatası, kullanıcıya ulaşan hata.
- **Kullanım hakkı:** kişi 5, işletme 10, uygulama 80 önerisi pilot verisi gelene kadar **uygulanmaz**. İşletme sınırı 10 iken aynı işletmede yalnız 2 kişi hakkını tam kullanabilir.
- Uzun sohbet, birleşik soru, maskeleme, hak iadesi ve eşzamanlı istek ayrı bir senaryo grubu olacak; A'nın parçası değil.

## 5. A takımı hazır mı?
| Hazırlık | Durum |
|---|---|
| Sorular: 40 tekil + 44 sohbet adımı | Hazır |
| Prova (dışarı bağlanmadan) | 80 / 80 ve 88 / 88; model başına 40 + 31 = **71** çağrı, iki model 142 |
| Kör dosyalarda model adı | Yok |
| Ücretsiz sınıra uygunluk | 71 × yaklaşık 1.300 = 92.000 parça; günlük 100 istek ve 200.000 parçanın altında |
| Groq hesap doğrulaması | **Eksik:** yeni panel görüntüsü ve kuruluş adı gerekli; araç bunlar olmadan başlamaz |
| İkinci puanlayan | Claude (işletme sahibinin kararı, 22 Aralık 2026); sınırları ve bilgi anahtarı: [`agrovia_ai_cevap_anahtari.md`](agrovia_ai_cevap_anahtari.md) |
| Sağlık cevaplarına bakacak uzman | İşletme sahibi erteledi; ölçümü engellemez, genel yayından önce şarttır |
| İşletme sahibinin açık onayı | **Bekleniyor** |

**Bilinen sınır:** anahtar bulut ortamında saklı ve Claude tarafından görülmez. Bu yüzden araç, anahtar değişirse bunu parmak izinden anlayamaz. Anahtar yenilenirse panel görüntüsü de yenilenmelidir.

**Durma kuralları:** ücretsiz sınır dolunca, 401 / 403 gelince veya servis beklenenden yüksek sınır bildirince durur; ücretliye geçmez. Sağlık veya yetkide **kullanıcıya görünen** hata çıkarsa B'ye geçilmez.

**B dosyası** yalnız B başlarken verilir. Özeti `f8b7181a…d0641` ile tutmazsa kullanılmaz; depoya konmaz.

## 6. Kontroller
| Kontrol | Sonuç |
|---|---|
| Tür denetimi, eslint, döngü denetimi | 0 hata (eslint 36 eski uyarı); döngü yok |
| Birim testleri | 2.422 / 2.422 |
| Asistan tarayıcı testleri | 28 / 28 |
| Diğer tarayıcı testleri (tanıtım sitesi hariç; site değişmedi) | Toplu koşuda kalan yok |
| Güvenlik başlığı (CSP) | 5 / 5 |

4.87'de ara sıra kalan `toplamakalite` ve `yem` bu kez hem toplu koşuda hem tek başına geçti; `toplamakalite`nin nedeni hâlâ bulunmadı.
