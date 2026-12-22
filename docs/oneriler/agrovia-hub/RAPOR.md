# Agrovia Hub – kısa analiz, test raporu ve öneriler (22 Aralık 2026)

**Durum: Sürüm 4.89 olarak uygulamaya eklendi ve 23 Aralık 2026'da yayınlandı. Veritabanı ve canlı ayarlar değişmedi. Aşağıdaki inceleme, ilk önizleme içindir; geçerli kararlar hemen altındadır.**
Dosya: `agrovia-hub-onizleme.html` (tek dosya, internete bağlanmaz). Kaynağı ve denemeleri: `kaynak/` (`python3 yap.py` üretir, `node dene.cjs` dener).

> **Karar (işletme sahibi, 22 Aralık 2026):** Farm, mevcut Agrovia çiftlik uygulamasına doğrudan bağlanır; **süt ve besi ayrı çiftlik olmaz**, ikisi aynı çiftliğin içindedir. Bu nedenle önizlemedeki "Süt Çiftliği / Besi Çiftliği" ayrımı geçerli değildir ve bölüm 9'daki ilk sıra değişti: önce Hub ekranı ve Farm bağlantısı yapıldı (`/hub`, `src/pages/Hub.tsx`; yalnız çalışma dalında, canlıda değil). Coop mevcut kooperatif panelini açar; Milk, Vet ve Sense "Yakında" görünür. Açılışta davranış değişmedi: çiftçi doğrudan çiftliğini, kooperatif yetkilisi panelini görür.
>
> **İkinci karar (22 Aralık 2026):** Milk, kooperatifte çalışan sütçünün (süt toplayıcı, `personel`) mevcut ekranını açar; ayrı sistem ve ayrı kayıt yoktur. Yönetici bu ekranı var olan toplayıcı önizlemesiyle görür, sütçü tanımlı değilse Süt alımına gider. Sütçü hesabında Coop kapalıdır ("Yönetici hesabı gerekli"). Vet ve Sense tıklanınca "Yakında" konsept sayfası açılır; örnek ekran uydurmadır, kayıt okumaz ve yazmaz.
>
> **Üçüncü karar (22 Aralık 2026):** Tek giriş vardır. Uygulama açılınca ve girişten sonra ilk ürün seçimi görünür; ürüne girilince o açılış boyunca yeniden sorulmaz. Bildirim veya bağlantıyla açılan sayfaya doğrudan gidilir. İçeride üstteki amblem, yalnız hesabın girebildiği ürünleri ve "Agrovia ana sayfa"yı gösterir. Tanıtım sitesinden açılan örnek modda ürün orada seçildiği için sorulmaz. Sahip denediğinde menüyü ancak şans eseri buldu; bu yüzden Ana Panel ve kooperatif Özet sayfasının başına, birden çok ürünü olan hesaplar için "Agrovia Farm – Ürün değiştir" düğmesi kondu.

## 1. Bugün ne var, ne eksik?

| Konu | Bugünkü durum | Eksik |
|---|---|---|
| Farm | Hub belgesindeki işlevlerin çoğu var | Feed Pro, akıllı cihazlar |
| Birden çok çiftlik | Veritabanı uygun: `farm_members` (çiftlik + kişi) ve her çiftlik için ayrı RLS | Uygulama tek çiftlik yüklüyor: `src/data/kaynak.ts` içinde `limit(1)`; seçim ekranı yok |
| Coop | Panel, yönetici / personel / toplayıcı rolleri var. Üyelik yönetim yetkisi vermiyor | Birden çok kooperatif arasında seçim |
| Milk | Coop içinde rota, süt alımı, kalite, antibiyotik ve ret var | Ayrı saha ekranı, araç kaydı, fabrika teslimatı, bağımsız toplayıcı |
| Vet | Yok | Hekim rolü, çiftçinin verdiği izin kaydı |
| Sense | Yok | Cihaz, eşleştirme ve ölçüm kayıtları; gerçek ürün |
| AI | Farm ve Coop'ta ortak sohbet var | Milk, Vet ve Sense bağlamı |
| Hesap değiştirme | Aynı anda tek oturum | Hesap başına ayrı oturum alanı |
| Abonelik | Çiftlik başına tek kayıt (`subscriptions`) | Ürün başına abonelik |
| Açılış tercihi | Yok | `user_preferences` buna uygun yer |
| Kaydedilmemiş form uyarısı | Bulunamadı | Ortak uyarı |
| İnternetsiz kayıt | Süt kaydı kişi + çiftlik bazında ayrılmış | Milk için araç ve işletme bilgisi |

Yeniden kullanılabilir: `AppShell` menüsü, `AsistanSohbet`, `bekleyen.ts` kuyruğu, tema ve yazı ayarları, kooperatif toplama ekranları.

## 2. Coop ve Milk sorumlulukları

- **Coop** fiyatı, üyeyi, hakedişi ve ödemeyi yönetir; güzergâhı tanımlar.
- **Milk** sahada çalışır: sıradaki durak, süt alımı, test, ret, tank, teslim.
- İkisi **aynı teslimat kaydını** kullanır (`kooperatif_sut`, `kooperatif_sut_sagim`). Milk için ikinci bir süt tablosu açılmamalı.
- Çift kayıt önlemi: bugünkü kural üye + tarih + öğün başına tek kayıttır. Aynı öğünde iki teslimat gerekirse her kayda telefonda verilen tek seferlik kimlik eklenmeli.

## 3. Riskler

1. **İki çiftliği olan kişi bugün ikincisini göremez.** Hub'dan önce çözülmesi gereken asıl konu bu.
2. **Çoklu hesap** en riskli parça. Şifre saklanmaz; her hesabın oturumu ayrı tutulur, tek hesap etkin olur, geçişte canlı bağlantılar ve ekran verisi kapatılır.
3. Kart görünmesi yetki değildir. Yetkiyi her zaman sunucu (RLS) belirler. Vet ve Sense tabloları açılırken RLS aynı dosyada gelmeli.
4. Telefonda saklanan bazı bilgiler hesap bazında ayrılmamış (AI bilgi onayı, bildirim işareti). Çoklu hesaptan önce düzeltilmeli.

## 4. Gereksiz karmaşıklık gördüğüm yerler

- **Milk'i ayrı sistem yapmak.** Aynı kaydın iki yerde tutulmasına ve hakediş farkına yol açar.
- **Çoklu hesabı ilk aşamaya koymak.** Kişi bütün işletmelerine tek hesapla erişebildiği için aciliyeti düşük.
- **Vet ve Sense için şimdiden tablo açmak.** Ürün kesinleşmeden yapılan tablo sonra değişir; önce tanıtım ekranı yeterli.
- **Tek alanı olan kişiye her açılışta Hub göstermek.** Bir dokunuş fazladır; belgedeki gibi doğrudan işine girmeli.

## 5. Yerleşim kararı

Geniş ekranda **2 büyük + 3 küçük** öneriyorum. Her gün kullanılan Farm ve Coop öne çıkar, yanlarda boşluk kalmaz. Diğer düzen önizlemede tek düğmeyle karşılaştırılabilir. Telefonda belgedeki 2 + 2 + geniş Sense düzeni uygulandı.

## 6. Test raporu

Önizleme, Chromium'da `dene.cjs` ile denendi; tarayıcı hatası ve dış ağ isteği çıkmadı.
**"Geçti", önizlemedeki örnek davranışın doğru olduğunu gösterir; gerçek sistemde çalıştığını göstermez.**

| No | Senaryo | Önizleme | Gerçek sistemde |
|---|---|---|---|
| 1 | İlk kayıt ve ürün seçimi | Geçti | Yok, yapılacak |
| 2 | Tek çiftliğe otomatik giriş | Geçti | Kod bugün tek çiftliği açıyor (okundu, bu işte çalıştırılmadı) |
| 3 | İki çiftlik arasında geçiş | Geçti | Yok; kod tek çiftlik yüklüyor |
| 4 | Aynı hesapta çiftlik sahibi ve yönetici | Geçti | İki panel var; ortak geçiş yok |
| 5 | Yönetici olmayan üye | Geçti | Üyelik ve yönetim yetkisi ayrı tablolarda (okundu) |
| 6 | Farklı kooperatifte farklı rol | Geçti | Tablo uygun (okundu); seçim ekranı yok |
| 7 | Şoför yalnız atandığı alanı görür | Geçti | Toplayıcıya üye atama var; araç ataması yok |
| 8 | Hekim yalnız izinli işletmeleri görür | Geçti | Yok, test edilemez |
| 9 | Cihaz sahibine Cihazlarım | Geçti | Yok, test edilemez |
| 10 | Cihazı olmayana Keşfet | Geçti | Yok, test edilemez |
| 11 | Hesaplara ayrı tercihler | Geçti | Yok; çoklu hesap desteklenmiyor |
| 12 | Beklerken işletme değişimi | Geçti | Yok; işletme değişimi yok |
| 13 | İnternetsiz kayıt ve yeniden bağlantı | Geçti | Süt kaydında var; Milk ekranı için yok |
| 14 | Yetkisi kaldırılan kullanıcı | Geçti | RLS var (okundu); Hub yönlendirmesi yok |
| 15 | Süresi dolmuş abonelik | Geçti | Ürün başına abonelik yok |
| 16 | AI konuşmasının ayrılması | Geçti | Farm ve Coop ayrı; Hub geçişi yok |
| 17 | Yeniden açılışta son alan | Geçti | Yok, yapılacak |
| 18 | Android geri tuşu, mobil geri | Tarayıcının geri komutuyla ve aşağı çekmeyle geçti | Gerçek telefonda denenmedi |
| 19 | Tarayıcı geri ve ileri | Geçti | Hub için yok |
| 20 | 360, 390, 820 ve 1440 px | Geçti: taşma yok, düğmeler en az 44 px, yazı kontrastı en az 4,5 (fotoğraf üstündeki yazı gözle kontrol edildi) | – |

Ek denemeler: kaydedilmemiş form uyarısı, Sense kurulumu, Farm ↔ Sense gidiş dönüşü, davet kodu, Feed Pro'da çift aktarım, istenen özel akış; hepsi geçti.
Denenmedi: Safari / iPhone, ekran okuyucu, gerçek kullanıcı.

## 7. Eklediklerim

- "Kaldığın yer" düğmesi, büyük yazı seçeneği, rehberli akış.
- Demo menüsü: internet yok, yavaş internet, yetki kaldırma, abonelik bitirme, yeniden açılış.
- "Son geçişlerde ne oldu?" listesi: neyin temizlendiğini gösterir.
- Şoför ve veteriner hekim için iki örnek hesap daha.

## 8. Fotoğraflar

Hepsi Pexels lisanslıdır; seçilerek kullanıldı ve dosyaya gömüldü.

| Kart | Kaynak | Not |
|---|---|---|
| Farm | Uygulamadaki `bb-yem` | Kapadokya fotoğrafı gerekli |
| Coop | https://www.pexels.com/photo/milk-processing-in-a-factory-2889347/ | Süt işleme tesisi; gerçek toplama merkezi fotoğrafı daha iyi olur |
| Milk | https://www.pexels.com/photo/white-tank-truck-on-road-16023092/ | Genel tanker; süt tankeri olduğu doğrulanmadı |
| Vet | Uygulamadaki `bb-saglik` | Muayene eden hekim fotoğrafı gerekli |
| Sense | https://www.pexels.com/photo/a-cow-with-an-ear-tag-10936222/ ve https://www.pexels.com/photo/head-of-cow-17151658/ | Sıradan kulak küpesi; gerçek ürün fotoğrafı gerekli |

## 9. Önerilen sıra (her biri ayrı onayla)

1. Çoklu çiftlik ve kooperatif seçimi, üst çubuktan geçiş, form uyarısı.
2. Hub ekranı ve açılış tercihi; Vet ve Sense yalnız "Yakında" tanıtımı.
3. Milk saha ekranı, Coop'taki kayıtların üzerinde.
4. Ürün başına abonelik.
5. Çoklu hesap.
6. Vet izin sistemi. Sense ise gerçek cihaz seçildikten sonra.
