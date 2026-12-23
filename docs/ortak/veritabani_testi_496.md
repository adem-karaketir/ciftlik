# Sürüm 4.96 – veritabanı testleri kendiliğinden çalışıyor (23 Aralık 2026)

Dal: `claude/bold-carson-4lxn71`. Main'de ve canlıda değil. 77. dosya canlıda çalıştırılmadı.

## Ne yapıldı
- `npm run veritabani` (`scripts/veritabani/sina.sh`): geçici, boş bir PostgreSQL açar. 77 dosyayı kurar, her dosyayı üst üste iki kez dener (ilk kurulum dosyası hariç), 34 test dosyasını, aynı anda iki bağlantı isteyen iki testi ve yedekten dönüş tatbikatını çalıştırır. Yaklaşık yarım dakika sürer. Canlıya bağlanmaz.
- GitHub'daki "Test" akışına ayrı bir iş eklendi: aynı sınama PostgreSQL 17'de çalışır. Main ve `gelistirme/*` dallarına gönderimde ve açık çekme isteği olan dallarda başlar; çekme isteği olmayan `claude/*` ve `codex/*` dallarında başlamaz (4.98'de düzeltilen bilgi).
- Fotoğraf kuralları için ilk testler: `supabase/tests/foto_testleri.sql` (5 klasör × 9 kişi × oku/ekle/değiştir/sil, taşıma, bozuk yollar, alanların herkese kapalı olması). 14 kuralın her biri tek tek gevşetilerek denendi: 11'i yakalandı. Kalan üçü (hayvan fotoğrafı değiştirme ve silme, görev fotoğrafı silme) açık doğurmuyor, çünkü okuma kuralı aynı kişileri zaten durduruyor.

## Bulunan hata
**Süt toplayıcı aynı sütü yeniden gönderince hata alıyor.** Canlı veritabanı PostgreSQL 17.12. Bu sürümde "varsa güncelle" yazımı, miktar aynı olsa bile güncelleme yetkisi arıyor; toplayıcıda bu yetki yok.
- Ne zaman olur: günlük (sabah/akşam ayrılmamış) süt alımında kayıt yazılır ama cevabı kaybolursa ve toplayıcı yeniden Kaydet'e basarsa. Liste bütün olarak reddedilir; aynı listedeki yeni üyelerin sütü de yazılmaz. Kayıtlı süt bozulmaz.
- Neden önce görülmedi: testler PostgreSQL 16'da çalışıyordu, orada hata çıkmıyor.
- Canlıda deneme yapılmadı. Canlının sürümü, işlevi ve kuralları okundu; hata aynı sürümde yerelde üretildi.
- Düzeltme: `20270214000001_koop_sut_yeniden.sql` (77. dosya). Miktarı aynı olan satır atlanır; yetkiler değişmez. `kooperatif_7_testleri.sql` içindeki T5 bunu sınar; düzeltme olmadan 17'de kalır.
- Aynı yazımı kullanan başka işlev tarandı: `inek_sut_kaydet` etkilenmiyor (ekleyen kişi güncelleyebiliyor).

## Testlerde düzeltilen
`kooperatif_13` ve `kooperatif_14` testleri yüklenmemiş fotoğrafla teslim yapıyordu; artık önce fotoğraf kaydı eklenir. Yüklenmemiş fotoğrafın reddedildiği de sınanır.

## Sınır
Supabase'in giriş, depolama, zamanlayıcı ve bildirim bölümleri taklittir (`_yerel_supabase_taklidi.sql`). Gerçek dosya yükleme ve gerçek bildirim bu testlerle kanıtlanmaz.
