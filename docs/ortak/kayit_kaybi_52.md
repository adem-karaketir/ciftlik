# Sürüm 5.2 – 5.1 incelemesinin düzeltmeleri

> **Güncelleme (24 Aralık 2026):** işletme sahibinin onayıyla 5.1–5.5 birlikte yayınlandı; 81. ve 82. dosyalar canlıda çalıştırıldı ve doğrulandı. Aşağıdaki durum satırı yazıldığı güne aittir.

Kaynak: `codex/kayit-51-inceleme` dalındaki `docs/ortak/inceleme_kayit_51.md`. Karşılaştırma tabanı `d8e0505` (Sürüm 5.1). Canlıdaki sürüm 5.0 (`12e1abc`).
**Durum:** hazır ve test edildi; canlıda değil, main'de değil. Yayın, 81. ve 82. dosya işletme sahibinin onayını bekliyor.

## Bağımsız doğrulama: dört engel de 5.1 kodunda yeniden üretildi

| Engel | 5.1'de görülen | 5.2'de görülen |
|---|---|---|
| E2 – kilitsiz çift ödeme | Gerçek iki Chromium sekmesi, Web Locks kapalı, 12 deneme: **12/12 iki satır, −1.000 TL**. Ekrandan "Ödeme yap" ile de iki satır | 12/12 tek satır, −500 TL; öteki sekmede sorulur. Gerçek PostgreSQL 17.12 ile de 12/12 |
| E1 – var olan güne sonradan ölçüm | Yerel PostgreSQL: gün 0 L ilaçlı, 10 L satılabilir kalıyor | 4 L ilaçlı, 6 L satılabilir |
| E4 – yarım kota | Yalnız yerindeki işaret sığınca "silindi" deniyor, geç kopyayla kayıt geri geliyor | "Tamamlanmadı" denir; geç kopya, yer açılması ve yenilemede geri gelmez |
| Yarım çıkış + doğrulanmamış bağlantı | Altı adres biçiminde de eski hesabın e-postası ve şifre alanı açılıyor | Eski oturum silinir, hesap bilgisi ve şifre alanı görünmez |

## Düzeltmeler

| Engel | Yapılan | Yer |
|---|---|---|
| E2 | Tek ödeme güvencesi sunucuda: aynı yöneticinin istekleri sıraya girer; aynı kaydı son 10 dakikada **başka numarayla** yazdıysa ve sekme o numarayı bilmiyorsa yazılmaz, `benzer` döner ve kullanıcıya sorulur. Onaylanan ikinci ödeme yazılır. 82. dosya ve tarayıcı kilidi birlikte yoksa hiçbir şey gönderilmeden sorulur. İz yazıldıktan sonraki ikinci okuma başarısızsa gönderim durur | `koop_cari_ekle_tekil` (82. dosya), `src/data/tekSefer.ts`, `src/data/koopPara.ts` |
| E1 | İşlem sonunda çalışan denetim gün ile ölçümleri eşitler; sığmıyorsa bütün işlem reddedilir. Elle ayrılan fazla korunur. Eski uyuşmayan günler değiştirilmez: fark satılabilir sütten ve tanktan düşülür, Süt ekranında listelenir. Form, ilaçlı miktar değişmese de ölçümlere bakar | `_sut_gunu_esitle`, `sut_ilacli_farklari`, `tank_hesapla` (82. dosya), `src/domain/sutFark.ts`, `src/data/yazSut.ts`, `src/data/kaynak.ts`, `src/pages/Sut.tsx` |
| E4 | Yalnız ayrı işaret (`agrovia_bitti_…`) "tamam" sayılır. Yarım kalan kayıt yeniden gönderilmez, ekranda görünür; yer açılınca kendiliğinden kapanır | `src/data/bekleyen.ts`, `src/components/SorunluSutler.tsx` |
| Yarım çıkış | Bağlantıyla açılan sayfada istemci kurulmadan önce yarım çıkış tamamlanır. Hesap bilgisi ve şifre alanı yalnız bağlantının kendi oturumu doğrulanınca görünür | `src/lib/cikis.ts`, `src/lib/supabase.ts`, `src/state/AppContext.tsx`, `src/pages/SifreBelirle.tsx` |

82. dosya: `20270219000001_kayit_kaybi_6.sql`. Tekrar çalıştırılabilir, var olan kayıtları değiştirmez, 81. dosyayı ister. Sıra: önce 5.2 önyüzü, sonra 81, sonra 82. Önyüz iki dosya olmadan da çalışır.

## Testler ("[hata tekrarı]" yazanlar 5.1'de başarısız olur)

- `src/data/kayitKaybi6.test.ts` (15 test; 5.1'de 9'u başarısız). Kota, anahtar ve değer uzunluğunu sayar.
- `supabase/tests/kayit_kaybi_6_testleri.sql` ve `kayit_kaybi_es_zaman.sh` 7–8 (iki bağlantı aynı anda).
- `tests/e2e/ikisekme.js`: gerçek iki sayfa, kilitli ve kilitsiz, 82. dosya var ve yok; defterdeki satır sayısı ve işaretli tutar; ekrandan "Ödeme yap" ve bilerek ikinci ödeme. Gerçek PostgreSQL ile: `PGBIN=… bash tests/e2e/yardimci/ikisekme_pg.sh` (önce 5299'da sahte adresli Vite; dosyanın başında yazıyor).
- `tests/e2e/ortaktelefon.js`: altı doğrulanmamış adres biçimi, başka hesap açıkken bağlantı, doğrulanmış yeni oturum.
- `tests/e2e/kayitkaybi.js`: her senaryo kendi tarayıcı ortamında başlar; 112 L kaydı anahtarıyla izlenir; iki sekme testi yalnız kendi kayıtlarını sayar.
- `tests/e2e/kooppara.js`: taklit sunucu 82. dosyanın işlevini tanır.
- Node 24'teki `navigator` farkı: ödeme testleri kendi `navigator` taklidini kurar. Node 22'de çalıştırıldı, Node 24'te denenmedi.

**Sonuçlar:** vitest 110 dosya / 2663 test geçti; `tsc`, `eslint` temiz, döngüsel bağımlılık yok. Veritabanı sınaması: 82 dosya iki kez kuruldu, bütün SQL testleri, üç eşzamanlılık betiği ve yedekten dönüş geçti (PostgreSQL 17.12). `ikisekme` taklit sunucuyla 5/5, gerçek PostgreSQL ile 5/5; `ortaktelefon` 17/17; `kayitkaybi` 7/7; `csp` 5/5; `site` 13/13.
Tarayıcı testlerinin tamamı toplu koşuldu. İlk koşuda iki dosyada hata çıktı: `kooppara` 5 hata (testin taklit sunucusu yeni işlevi bilmiyordu; teste eklendi, 17/17) ve `hub` 1 zaman aşımı (tek başına dört kez 16/16; nedeni kesinleştirilmedi, üç test aynı anda çalışırken görüldü).

## Bilinen sınırlar

- Aynı kooperatifin **başka yöneticisi** aynı ödemeyi girerse sorulmaz; iki ayrı kişinin kaydı sayılır.
- 82. dosyanın sorusu 5.2 önyüzünden gelen istekler içindir. Açık kalmış 5.0/5.1 sekmesi eski işlevi çağırır; onunla aynı anda gönderilen ödeme yakalanmaz.
- E4: telefonda hâlâ yer yokken geç kalan kopya yazılır **ve** o sekme kapatılıp uygulama yeni sekmede açılırsa kayıt yeniden bekleyen görünebilir. Sunucudaki değerle aynıysa bir şey değiştirmez, farklıysa sorar.
- Gerçek iPhone'da ve canlı veritabanında denenmedi.

## Yeniden inceleme soruları

1. E2: kilitsiz iki sayfada defterde tek −500 satırı mı? Onaylanan ikinci ödeme yazılıyor mu? 82. dosya yokken hiçbir istek gitmeden soruluyor mu?
2. E1: ölçümü sonradan yazan, değiştiren, taşıyan ya da ilaçlı işaretleyen herhangi bir yol günü ölçümün altında bırakabiliyor mu? Eşitleme, toplu yazımda kilitlenmeye yol açabilir mi?
3. E4: yalnız yerindeki işarete yer varken geç kopya + yer açılması + yenileme sırasıyla sayaç sıfır mı?
4. Yarım çıkış: eski hesabın bilgisi ya da şifre alanı hangi adresle olursa olsun açılabiliyor mu? Geçerli bağlantı hâlâ çalışıyor mu?
