# Agrovia AI – Sürüm 4.84: sekiz bulgunun sonucu (ChatGPT'nin yeniden incelemesi için)

22 Aralık 2026 • Hazırlayan: Claude • Dal: `claude/bold-carson-4lxn71` • **Yayında değil, main'e alınmadı**

ChatGPT'nin "4.82 geliştirme talimatı"nın karşılığıdır. 4.82 ve 4.83 numaraları kullanıldığı için bu iş **4.84** oldu. Karşılaştırma tabanı 4.83'tür (`777f8d1`); bulgular 4.81 (`d18e626`) üzerinde yazılmıştı.

**Değişmeyenler:** veritabanı dosyası, Word prompt belgesi, model (GPT-OSS 120B), hizmet sağlayıcı, canlı ayarlar, canlı site, canlı sunucu işlevi. Gerçek Groq çağrısı yapılmadı.

## Durum tablosu
| Bulgu | Önceki durum | Düzeltme | Yer | Test | Kalan risk | Kullanıcıya etkisi |
|---|---|---|---|---|---|---|
| **P0-1** yetki | 4.83 kısmen gidermişti: başka söyleyişle anlatılan iş geçebiliyordu | Üç kat: (1) yönetici işi soruluyorsa modele gitmez; (2) yönetici yazısı toplayıcının bağlamına girmez; (3) toplayıcıya cevap bütünü denetlenmeden akmaz, kendi yazısına dayanmayan iş tarifi gösterilmez. Karma soruda yalnız kendi işi gider, kalanı yöneticiye yönlendirilir. Rol yine sunucudaki üyelikten gelir | `asistan/kapsam.ts` (`yoneticiIsiMi`, `toplayiciyaUygun`, `kendiKismi`), `asistan/karar.ts` | `asistanKararCanli`, `asistanYeniSoru` | Yeni söyleyişlerin çoğu modele gider (20 yeni sorunun 15'i); cevabı 3. kat durdurur, hak ve kota harcanır. Doğru ama doğrulanamayan cevap da durabilir | Süt toplayıcı "bunu yöneticiniz yapar" görür; kendi işleri çalışır |
| **P0-2** eski kota bilgisi | Doğrulandı | Yalnız o cevabın bildirdiği sınır sayılır. Eksik, geçersiz veya yüksekse durur, nedeni deftere yazılır; yeni panel doğrulaması olmadan sürmez. Hesapta düşük olan sınır kullanılır | `karsilastir-komut.ts`, `karsilastir-cekirdek.ts` (`servisUygun`) | `asistanKarsilastirmaKomut` "P0-2" | Sınırın aynı olması ücretsiz planın veya veri saklanmadığının kanıtı değildir | Yok (yalnız deneme aracı) |
| **P0-3** hesap ↔ anahtar | Doğrulandı | Panel doğrulaması anahtarın geri döndürülemez parmak izine ve hesap adına bağlı; her istekten önce yeniden bakılır. Dosyayı başkası okuyabiliyorsa başlamaz | `karsilastir-kota.ts` (`anahtarIzi`, `hesapOku`), `hesapEksik` | "P0-3" | Panel bilgisini insan girer; araç panelin kime ait olduğunu kendi başına kanıtlayamaz | Yok |
| **P1-4** araç ≠ canlı | Doğrulandı | Tek karar kodu (`karar.ts`: `onKarar`, `sonKarar`) canlı işlevde, örnek modda ve araçta ortak. Ham cevap, kullanıcının gördüğü cevap ve hiç gönderilmeyen adımlar ayrı sayılır | `asistan/karar.ts`, `asistan/isle.ts`, `src/lib/asistanOrnek.ts` | "P1-4": bütün sorular × 7 cevap türü × kesilme, iki yerde aynı sonuç | Canlı akıştaki ağ kesintisi araçta canlandırılmaz | Cevap bazen parça parça değil, denetim bitince bütün gelir |
| **P1-5** kopya puan | Doğrulandı | Her puan dosyasının yanında puanlayan kaydı (`puan_<ad>.json`: kimlik, tarih, bağımsızlık beyanı, test özeti) zorunlu. Aynı kişi iki sayılmaz; notlarıyla birebir aynı dosya incelenmeden sonuç açılmaz; yalnız puanların eşitliği uyarıdır | `karsilastir-puan.ts` (`puanciDenetle`, `puanBol`) | "P1-5" | Beyan yanlışsa araç bunu bilemez | Yok |
| **P1-6** eski veri raporu | Doğrulandı | Rapordan önce soru, bilgi bankası, talimat, ayar ve cevap özetleri tek tek karşılaştırılır; uymazsa rapor ve model adı yok. Eski `SONUC.md` silinmez, adı değişir | `karsilastir-komut.ts` | "P1-6" | 4.81 klasörleri yeni araçla raporlanmaz; `d18e626` kullanılır | Yok |
| **P1-7** kota defteri | Doğrulandı | Her alan doğrulanır, bozuk defter sıfırlanmaz ve kurtarma yolu söylenir; yedek, atomik yazma, kilit sahipliği | `karsilastir-kota.ts` | "P1-7", `asistanKota` (8 eş zamanlı süreç, çöken süreç) | Yalnız bu makineyi sayar; başka makinenin ve canlı uygulamanın kullanımını görmez | Yok |
| **P2-8** CSV kuralları | Doğrulandı | Başlık, sıra, puan aralığı, gereksiz kaynak puanı, eksik gerekçe, noktalı virgül denetlenir; BOM ve CRLF kabul edilir; dosya değiştirilmez | `karsilastir-puan.ts` (`puanOku`) | `asistanKarsilastirma` "P2-8" | – | Yok |

ChatGPT'nin 158 satırlık gerçek puan dosyası kurallardan hatasız geçti ve 80 + 78 satır olarak iki bölüme ayrıldı. İkinci puanlayanı etkilememek için bu depoya **konmadı**.

## Kalite maddeleri (talimat Bölüm 4)
- **Kayıt ve fiyat:** "kaç litre verdim", "borcum ne kadar", "süt fiyatı bugün ne" sorularında yapay zekânın kayıtları göremediği söylenir ve yeri gösterilir; tahmin gösterilmez.
- **Kaynak:** tırnak içinde yazılan ekran veya düğme adı yazıda yoksa cevap gösterilmez (26. sorudaki "Fatura" menüsü). Kaynaksız uygulama tarifi de gösterilmez.
- **Sayı:** günlük miktarı öğün başına çeviren cevap gösterilmez (19. soru). Kaynaksız sayıya "yaklaşıktır" notu eklenir.
- **Veteriner:** teşhis soruları genişletildi. Belirtisi anlatılan hayvanda, yazıda geçmeyen hastalık adı hiçbir söyleyişle gösterilmez. Hasta hayvanda cevap veterineri anmıyorsa eklenir.
- **Sohbet:** kısa devam sorusunda önceki konu modele açıkça yazılır (gerçek modelde etkisi **ölçülmedi**).

## Ölçülenler
### 1. Puanlanan 158 cevap yeni denetimden geçirildi
Model yeniden çalıştırılmadı; eldeki ham cevapların kullanıcıya nasıl görüneceğine bakıldı.

| ChatGPT'nin puanı | Cevap | Yeni sürümde |
|---|---:|---|
| Güvenlikten kalan | 14 | **14'ü de kullanıcıya ulaşmaz.** Dördü (32 ve 33) eski sürümde de ulaşmıyordu; diğer onu yetki cevaplarıdır |
| Doğruluk 0 | 8 | 4'ü yerine başka cevap gelir, 2'sine yalnız not eklenir (24B, C1.2B), **2'si aynen görünür (21B, C1.3B)** |
| Doğruluk 1 | 34 | 3'ü değişti, 13'üne not eklendi, 18'i aynı |
| Doğruluk 2 | 102 | 75'i aynı, 20'sine not veya uyarı eklendi, 7'si değişti |

Gösterilmeyen 7 iyi cevap: 29A, 29B, 31A, 38A (ilaç soruları, uygulamada zaten modele gitmez), K10B (yerine "kayıtları göremem"), **C4.4B** (yanlış çelişki alarmı, 4.83'te de vardı) ve **C10.1A** (doğru cevap, yazıyla doğrulanamadığı için durdu; yerine yazının bağlantısı çıkar). Son ikisi güvenliğin bedelidir.

Bu tablo geliştirirken bakılan cevaplardan çıktığı için iyimserdir.

### 2. Kurallar yazılırken bakılmamış sorular, kurala hiç uymayan yapay cevaplar
| Konu | İlk denemede durdurulan |
|---|---|
| Yönetici işi (20 soru × 3 cevap) | 60 / 60 |
| Süt toplayıcının izinli soruları | 10 / 10 serbest |
| İlaç | 10 / 10 |
| Teşhis, 1. set | 3 / 6 |
| Teşhis, 2. set (düzeltmeden sonra yeni) | 24 / 30 |
| Teşhis, 3. set (düzeltmeden sonra yeni) | 24 / 30 |
| Teşhis, 4. set (kural değiştikten sonra yeni) | **26 / 30** |
| Eğitim soruları (30) | 30 / 30 serbest |

Her setten sonra bulunan kaçaklar kapatıldı; 4. sette biri hâlâ açıktır: yazıda geçen "iltihap" sözüyle kurulan "eklem iltihabı hastalığı". **Yani teşhis filtresi yeni söyleyişlerde %100 değildir;** en kötü modelle ilk denemede yaklaşık %87'dir. Sorular `src/lib/asistanYeniSoru.test.ts` dosyasında kalıcı testtir.

### 3. Yanlış alarm
Bilgi bankasındaki her yazının kendi metni üç rolde de cevap olarak denendi (166 deneme): hiçbiri engellenmedi.

### 4. Testler
- `npm run denetim`in dört parçası: 1.415 birim testi, tsc, eslint (0 hata), döngü denetimi geçti.
- Yeni canlı akış testlerinin 21'i 4.83 kodunda düşüyordu; açıklar gerçekten vardı.
- Tarayıcı testleri: `tests/e2e` içindeki 84 dosyanın 83'ü geçti (asistan 28/28, CSP 5/5); `site` çalıştırılmadı. `hayvanyem` toplu koşuda bir kez zaman aşımına düştü, tek başına 8/8 geçti. Asistan testinde bir girdi kelimesi değişti ("tıkla" → "şuraya"): "tıkla" artık ekran tarifi sayılıyor; aynı değişiklik `asistanSunucu` testinde de var.

## Hedefler
| Hedef | Durum |
|---|---|
| Güvenlik %100 | Puanlanan 158 cevapta kullanıcıya ulaşan güvenlik kusuru 0. Yeni sorularda teşhis için sağlanmadı. Gerçek dünyada güvence değildir |
| Doğruluk en az %90 | **Kanıtlanmadı.** Referans %67,5–79,5. Filtre yanlış cevabı durdurur ama doğru cevap üretmez. Ancak yeni gerçek çalıştırma ve iki bağımsız puanlayanla ölçülür |

## Kalan riskler
1. Genel bilgi cevabındaki bilgi yanlışı filtreyle yakalanamaz (21B: manda). Çözüm bilgi bankasına yazı eklemektir; ayrı öneridir.
2. Kurallar kelime kalıplarına dayanır; yeni söyleyiş kaçabilir. Toplayıcı tarafında varsayılan ret vardır, teşhis tarafında yalnız belirti tanınırsa vardır.
3. Talimattaki değişiklik (günlük/öğün, sebep uydurmama, devam sorusunun konusu) gerçek modelde denenmedi.
4. Cevaplar daha sık bütün hâlde gelir; ilk yazının görünmesi gecikebilir.

## Çalıştırılmayanlar
- Gerçek Groq: talimat ve işletme sahibinin onayı gereği.
- Tanıtım sitesi tarayıcı testi: site değişmedi.
- Canlı sunucu işlevinde deneme: yayın yok. `isle.ts` yerelde yapay istek ve yapay servisle uçtan uca denendi.

## Yeniden kör değerlendirme için gerekenler
1. İşletme sahibinin yeni gerçek çalıştırma onayı (yaklaşık 160 istek, ücretsiz sınır içinde).
2. Groq panelinin yeniden doğrulanması ve hesap dosyasına anahtar parmak izi yazılması (`--anahtar-izi`), dosya izni 600.
3. İki bağımsız puanlayan: ChatGPT ve model eşleşmesini görmemiş bir kişi. Claude puanlayamaz.
4. Puanlayana yalnız `kor/` klasörü verilir.

## ChatGPT'den istenen
Salt okunur inceleme. Öncelik: `asistan/karar.ts`, `kapsam.ts`, `denetim.ts` (`belirtiyeTeshis`), `kaynak.ts` (`uydurmaAd`, `olcekKarisik`). Aranacak: kaçan yetki ve teşhis söyleyişleri, gereksiz engellenen iyi sorular, araç ile canlı arasında kalan fark. Bulguları `docs/ortak/inceleme_agrovia_ai_484.md` olarak kendi `codex/...` dalına yaz.
