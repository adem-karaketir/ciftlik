# Sürüm 4.94 – ortak telefon, cari sınırı ve yetki testleri

23 Aralık 2026 · Claude · Dal: `claude/bold-carson-4lxn71` · **main'de ve canlıda değil.** Yeni veritabanı dosyası **yok**. Kaynak: ChatGPT'nin [4.89 teknik denetimindeki](teknik_denetim_489.md) açık maddeler (4. ortak cihaz, 5. cari hesap, yetki testleri).

## 1. Düzeltilenler

| Konu | Sorun | Yeni davranış | Yer | Test |
|---|---|---|---|---|
| İnternetsiz çıkış | Sunucuya ulaşılamayınca oturum telefonda kalıyordu; sayfa yenilenince önceki kişi yeniden açılıyordu | Oturum telefondan her durumda silinir. Yarıda kesilen çıkış sonraki açılışta tamamlanır | `lib/cikis.ts`, `state/AppContext.tsx` | `ortaktelefon`, `cikis.test` |
| Telefondaki kopya | Süresizdi | **30 gün** geçerli; eski kopya internetsiz açılmaz ve silinir | `lib/kopya.ts` | aynı |
| Çıkarılan / kapatılan kişi | Kopyası telefonda kalıyor, internetsiz açılabiliyordu | Sunucu üyeliği veya hesabı reddedince silinir. Telefon hiç internete çıkmazsa 30 gün sınırı işler | `data/VeriContext.tsx` | aynı |
| Çıkış anındaki yükleme | Yolda olan yükleme, silinen kopyayı geri yazabiliyordu | Çıkıştan önce başlamış yükleme kopya yazamaz | `lib/kopya.ts` | aynı |
| Gönderilmemiş süt | Çıkarken uyarı yoktu | Sayı söylenir: "Vazgeç / Yine de çık". Çıkılırsa kayıt telefonda, kişiye bağlı durur | `pages/Ayarlar.tsx` | aynı |
| Sunucu yoğunluğu (429) | "Erişim yok" sanılıyordu | "Sunucudan cevap alınamadı" yazar; kopya silinmez | `data/kaynak.ts` | aynı |
| Cari hareket sınırı | 5.000'den sonra **en yeni** hareketler okunmuyor, bakiye yanlış oluyordu | Sınır 50.000; yeniden eskiye okunur; dolarsa şerit uyarır | `data/kaynak.ts` | `ortaktelefon` (5.001 hareket) |
| Süt günü ve teslimat | 800 gün ve 3.000 teslimatla sınırlıydı; süt günü sınırı uyarısızdı | 8.000 gün, 20.000 teslimat; süt günü ve rasyon da uyarı listesinde | `data/kaynak.ts` | tip ve genel testler; ayrı büyük veri testi yok |
| Kalite primi (**yeni bulgu**) | 1.000'den çok üyede kalan üyelerin primi "işlenmemiş" görünüyordu; ikinci kez yazılabilirdi | Bütün satırlar sayfa sayfa okunur | `data/koopKalite.ts` | `buyukVeri.test` |
| Harita (küçük) | Sayfadan hızlı çıkınca harita kitaplığı hata yazıyordu | Yakınlaştırma animasyonsuz, kapanırken durdurulur | üç harita bileşeni | `koopcalisan` çıktısı |

`ortaktelefon` senaryoları eski kodda (`16d2e49`) başarısız, yeni kodda geçiyor. "Çıkış yarım kalırsa" senaryosu yeni davranışı sınar, hata tekrarı değildir.

## 2. Yetki testleri

`supabase/tests/yetki_matrisi_testleri.sql`: 10 rol ve girişsiz ziyaretçi, işletme/kooperatif bağlı 58 tablo, iki görünüm ve 134 işlev çağrısı. Okuma, ekleme, değiştirme ve silme denenir. Yabancı işletme, çıkarılmış üye, pasif çalışan ve girişsiz kişi için **açık bulunmadı**. Yeni eklenen tablo ve işlevler teste kendiliğinden girer. Testin kendisi de denendi: bilerek açılan sekiz deliğin hepsini yakaladı.

İki eski güvenlik testi (`rls_testleri`, `guvenlik_testleri`) sonradan kesinleşen kararlara (deneme dönemi, herkese açık destek numarası) uydurulmadığı için yarıda duruyordu; güncellendi, ikisi de sonuna kadar çalışıyor. Kural gevşetilmedi: destek numarası ve deneme dönemi bilgisi bilerek herkese açıktır, kişisel bilgi içermez.

Sınamadıklarım: fotoğraf deposunun izinleri (yerelde depo yok) ve canlı veritabanı. Bilinen küçük nokta: işletmenin tahmin edilemeyen numarasını bilen girişli biri `abonelik_etkin` ile aboneliğin açık olup olmadığını öğrenebilir; başka bilgi alamaz.

## 3. Öneriden farklı çözülen
**Dönem öncesi devir sunucudan alınmadı.** Bakiye, eski dönem ve Excel bugün aynı listeden hesaplanıyor. Devri sunucudan, dönemi telefondan almak iki ayrı hesap doğurur; bu ikisi ayrışabilir. Yılda yaklaşık 800 harekette 50.000 satır onlarca yıl yeter. Sınıra yaklaşan bir işletme olursa sunucu devri o zaman doğru çözüm olur.

## 4. İşletme sahibinin kararı
Telefondaki kopyanın süresi **30 gün** (`KOPYA_GUN`). Claude 7 gün önermişti; işletme sahibi 23 Aralık 2026'da 30 günü seçti. Bilinen sonuç: işten çıkarılan kişi telefonunu internete hiç bağlamazsa eski verileri en çok 30 gün görebilir; internete bağlanınca kopya silinir.

## 5. ChatGPT için salt okunur inceleme soruları
`16d2e49..dalın son commit'i` farkı. 4.93 incelemesinden ayrı yapılır.
1. Çıkış ile yükleme, yeni giriş veya ikinci sekme çakışınca kopya veya oturum geri gelebilir mi?
2. Geçici sunucu hatası, geçerli kullanıcının kopyasını sildirebilir mi?
3. Cari sınırının yükseltilmesi eski telefonda belleği zorlar mı?
4. Yetki testinin göremeyeceği bir açık türü var mı?
Bulgular: `codex/telefon-494-inceleme` dalında `docs/ortak/inceleme_telefon_494.md`. Kod değiştirme.

## 6. Çalıştırılan testler
Birim testleri 2.544/2.544; tip denetimi, kod denetimi ve döngü denetimi temiz; bütün veritabanı test dosyaları yerel veritabanında; tarayıcı senaryolarının tamamı; güvenlik başlığı (CSP) 5/5. `karrasyon` toplu koşuda bir kez zaman aşımına uğradı (o sırada kaynak dosyası değiştirilmişti); ardından beş kez, dördü aynı anda, 4/4 geçti. Gerçek telefon ve canlı sunucuyla denenmedi.
