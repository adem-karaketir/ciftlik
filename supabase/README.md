# Agrovia veritabanı (Supabase)

| Dosya | Ne yapar |
|---|---|
| `migrations/20261202000001_temel_sema.sql` | Tablolar, işletme bazlı güvenlik kuralları (RLS), denetim kaydı, kooperatif karnesi fonksiyonu |
| `migrations/20261203000001_sut_teslimat_tank.sql` | Teslimatın cariye otomatik işlenmesi, tank sayımı, Türkiye saatine göre tarih kontrolü |
| `migrations/20261204000001_hayvan_foto.sql` | Hayvan fotoğrafları için kapalı depolama alanı ve işletme bazlı erişim kuralları |
| `migrations/20261205000001_yem.sql` | Kooperatif yem alımının cariye borç yazılması, alım iptali, günlük rasyon tüketimi, rasyon kaydı |
| `migrations/20261206000001_kullanici_adi.sql` | Kullanıcı adıyla giriş (e-posta yalnız şifre doğruysa bulunur; 5 hatalı denemede 15 dk kilit) |
| `migrations/20261207000001_finans.sql` | Elle cari hareketin iptali (ters kayıt), ay kapatma ve gerekçeyle yeniden açma |
| `migrations/20261208000001_kurulum.sql` | İşletme konumu (ülke, il, ilçe, köy/mahalle, koordinat) ve ilk kurulum durumu |
| `migrations/20261209000001_kayit.sql` | Kendi kendine kayıt: işletmesi olmayan yeni hesap kendi işletmesini kurar (sahibi olur); işletme tipi, süt alıcısı, yem tedariki |
| `migrations/20261210000001_personel.sql` | İşletme sahibinin personele kullanıcı adı + geçici şifreyle hesap açması, şifre sıfırlama, rol değiştirme, pasifleştirme |
| `migrations/20261211000001_cevrimici.sql` | Kullanıcıların çevrimiçi / son görülme durumu (Ayarlar > Kullanıcılar) |
| `migrations/20261212000001_gorev.sql` | Görevler (iş atama): görev verme, tamamlama, geri alma, iptal, tekrar |
| `migrations/20261213000001_gelismis_ayar.sql` | Gelişmiş ayarlar: görev atama aç/kapa, iş bitince fotoğraf (gorev-foto alanı) |
| `migrations/20261214000001_panel_duzen.sql` | Ana panel düzeni kullanıcının hesabında saklanır |
| `migrations/20261215000001_asi.sql` | Aşı türleri (işletmenin aşı listesi) ve hayvan bazlı aşı kayıtları |
| `migrations/20261216000001_sagim_sirasi.sql` | Hayvan bazlı süt girişinde ineklerin sağım sırası |
| `migrations/20261217000001_soy.sql` | Soy ağacı: işletmedeki babaya bağlantı (baba_id) ve anne/baba denetimi |
| `migrations/20261218000001_dogum.sql` | Doğum ekranı: "Henüz doğmadı" ertelemesi |
| `migrations/20261219000001_gelir_gider.sql` | Gelir-gider kayıtları (finance_entries), hayvan alış fiyatı/tarihi ve satış/kesim tutarı |
| `migrations/20261221000001_yem_turleri.sql` | İsteğe bağlı: eski "Kaba yem" kayıtlarını Saman / Silaj / Kuru ot türüne taşır |
| `migrations/20261220000001_kisisel_gorunum.sql` | Kişisel görünüm tercihleri (tema, yazı boyutu, gebelik çubuğu) kullanıcının hesabında (user_preferences.gorunum) |
| `migrations/20261223000001_ornek_temizle.sql` | Örnek verileri temizle (Ayarlar): yalnız örnek kayıtlar veya bütün kayıtlar; önce sayılar gösterilir, yalnız işletme sahibi |
| `migrations/20261231000001_kooperatif.sql` | Kooperatif paneli: kooperatifler, yetkilileri (onaylı e-postayla), üyeleri (davet kodu) ve günlük süt alımı; yalnız kendi kooperatifi; Yönetim > Kooperatifler fonksiyonları |
| `migrations/20261231000002_kooperatif_2.sql` | Kooperatif 2. aşama: aylık süt fiyatı; çiftlik sahibinin davet koduyla bağlanması / bağı kaldırması; çiftçinin kooperatifin kendisi için girdiği sütü ve fiyatı okuması (yalnız okuma) |
| `migrations/20261231000003_kooperatif_3.sql` | Kooperatif süt kaydı geçmişi (her ekleme/düzeltme/silme kim, ne zaman, gerekçe); bağlı üyede gerekçe zorunlu; çiftçinin itirazı ve kooperatifin cevabı |
| `seed/demo.sql` | Örnek veriler (tümü `is_demo = true`). `npm run seed:demo` ile yeniden üretilir |
| `sahip-ekle.sql` | İşletme sahibi hesabını örnek işletmeye bağlar |
| `tests/rls_testleri.sql` | 38 güvenlik ve iş kuralı testi; her şeyi geri alır, veri bırakmaz |
| `tests/kooperatif_testleri.sql` | Kooperatif paneli için 11 güvenlik testi (başka kooperatif, onaysız e-posta, çiftçi erişemez); her şeyi geri alır |
| `tests/kooperatif_2_testleri.sql` | Kooperatif 2. aşama için 11 test (davet kodu, deneme sınırı, çiftçinin okuması) |
| `tests/kooperatif_3_testleri.sql` | Kayıt geçmişi, gerekçe ve itiraz için 16 test (geçmiş değiştirilemez, başka kooperatif/çiftlik göremez, personel itiraz edemez) |
| `tests/kayit_kaybi_testleri.sql` | 75. dosya için 10 test (süt sürüm denetimi, ödemenin iki kez yazılmaması, yetki); her şeyi geri alır |
| `tests/kayit_kaybi_2_testleri.sql` | 76. dosya için 8 test; `tests/sut_kurali_ornekleri.json` içindeki 200 ortak örneği okur (telefonun hesabı da aynı örneklerle denetlenir), her şeyi geri alır |
| `tests/kayit_kaybi_3_testleri.sql` | 78. dosya için 7 test (ilaçlı süt yalnız onayla azalır, ödeme numarasının tek halefi, yetki); her şeyi geri alır |
| `tests/kayit_kaybi_4_testleri.sql` | 79. dosya için 7 test (ilaçlı süt hiçbir yoldan onaysız azalmaz, onaylı günlük kayıt, yetki); her şeyi geri alır |
| `tests/kayit_kaybi_es_zaman.sh` | 75., 76. ve 78. dosya için aynı anda iki bağlantı; **yalnız yerel deneme veritabanında** |
| `tests/_yerel_supabase_taklidi.sql` | Yalnız yerel PostgreSQL testi için; **Supabase'te çalıştırılmaz** |

## Kurulum sırası (Supabase > SQL Editor)
1. `migrations/20261202000001_temel_sema.sql` → Run
2. `migrations/20261203000001_sut_teslimat_tank.sql` → Run
3. `migrations/20261204000001_hayvan_foto.sql` → Run
3b. `migrations/20261205000001_yem.sql` → Run
3c. `migrations/20261206000001_kullanici_adi.sql` → Run
3d. `migrations/20261207000001_finans.sql` → Run
3e. `migrations/20261208000001_kurulum.sql` → Run
3f. `migrations/20261209000001_kayit.sql` → Run
3g. `migrations/20261210000001_personel.sql` → Run
3h. `migrations/20261211000001_cevrimici.sql` → Run
3i. `migrations/20261212000001_gorev.sql` → Run
3j. `migrations/20261213000001_gelismis_ayar.sql` → Run
3k. `migrations/20261214000001_panel_duzen.sql` → Run
3l. `migrations/20261215000001_asi.sql` → Run
3m. `migrations/20261216000001_sagim_sirasi.sql` → Run
3n. `migrations/20261217000001_soy.sql` → Run
3o. `migrations/20261218000001_dogum.sql` → Run
3p. `migrations/20261219000001_gelir_gider.sql` → Run
3q. `migrations/20261220000001_kisisel_gorunum.sql` → Run
3r. `migrations/20261221000001_yem_turleri.sql` → Run (isteğe bağlı)
3s. `migrations/20261222000001_inek_laktasyon.sql` → Run
3t. `migrations/20261223000001_ornek_temizle.sql` → Run
3u. Sonraki tüm `migrations/` dosyaları tarih sırasıyla (en son `20261231000003_kooperatif_3.sql`) → Run
4. `seed/demo.sql` → Run
5. Authentication > Users > Add user > **Send invitation** (işletme sahibinin e-postası)
6. `sahip-ekle.sql` (e-postayı değiştirerek) → Run
7. `tests/rls_testleri.sql` → Run → 38 satırın hepsi "geçti" olmalı
8. `tests/kooperatif_testleri.sql` → Run → 11 satırın hepsi "geçti" olmalı (isteğe bağlı)

## Giriş ayarları (Authentication)
- **Sign In / Providers:** "Allow new users to sign up" **açık** ve **"Confirm email" açık** (Sürüm 3.10: e-postayla kayıt; hesap, e-postadaki bağlantıya dokunulunca açılır, Bölüm 39.2). Kayıt olan kişi yalnız kendi yeni işletmesini kurabilir; başka işletmenin verisini göremez.
- Kayıt kapatılmak istenirse bu ayar kapatılır; uygulamadaki kayıt formu o zaman "Yeni kayıt şu an kapalı" der.
- **URL Configuration:** Site URL `https://ciftlik-eta.vercel.app`; Redirect URLs'e `https://ciftlik-eta.vercel.app/**`

## Yerel test
```bash
createdb agrovia_test
psql -d agrovia_test -f supabase/tests/_yerel_supabase_taklidi.sql -f supabase/migrations/20261202000001_temel_sema.sql -f supabase/migrations/20261203000001_sut_teslimat_tank.sql
psql -d agrovia_test -f supabase/seed/demo.sql
psql -d agrovia_test -f supabase/tests/rls_testleri.sql
```
