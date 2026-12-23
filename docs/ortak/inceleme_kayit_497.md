# Agrovia 4.97 yeniden incelemesi

**Karar — Yayına uygun değil.** 23 Aralık 2026. Kaynak `claude/bold-carson-4lxn71` · `3297ca6c514b816870cfe7f49a2f7eca7a4d47f0`. Önce kayit_kaybi_497.md, sonra 4.93 bulguları, 4.94 ve 4.96 ele alındı. Satırlar bu commit’e aittir. 78 = `supabase/migrations/20270215000001_kayit_kaybi_3.sql`.

## Yayın engelleri

### Y1 · Yüksek · Ölçümlerden hesaplanan ilaçlı süt azalırken yeniden sorulmuyor

`src/domain/inekSut.ts:79–89`, `src/data/yazSut.ts:83–88`, `src/pages/SutFormlari.tsx:212–233,248`, 78 satır 62–82.

1. Sabah A için 4 L ilaçlı, B için 6 L normal ölçüm kaydet. Başka ayrım yok. Aynı gün A’yı 2, B’yi 8 yap. İşaretleri koru.
2. Gerçek gunHesapla çıktısı toplam 10, ilaçlı 2. toplu, silinen ve ilacliDusen üçü de null. Yerel PostgreSQL’de 76 testindeki pg_temp.yaz ile aynı güne sırasıyla `[[1,4,true],[2,6,false]]` ve `[[1,2,true],[2,8,false]]` verildi. Normal işlev onaylı işlev çağrılmadan 10/4 ve 10/2 döndürdü. Testte aktif tedavi tanımlanmadı.
3. Satışa ayrılabilir miktar 6’dan 8 L’ye çıktı. Ölçümü düzeltmek meşru olabilir. Risk, azalış için vaat edilen ikinci kararın hiç alınmaması. Tedaviye ilişkin genel kutu miktar değişimine bağlı değil.

Neden ve öneri — Azalma kontrolü toplu girişin yerini ölçüm alınca çalışıyor. Diğer dalda önce gerçek aday miktarı hesaplayın. Eski miktardan küçükse gün, sağım, eski ve yeni litre ile sürüme bağlı açık onay isteyin. Onay yoksa sunucu da reddetsin veya güvenli miktarı korusun. A silinir, B kalır örneğini ayrıca sınayın. Son ölçümü silme kontrolü buna yetmez.

### Y2 · Yüksek · Günlük form aynı korumayı atlıyor

`src/pages/SutFormlari.tsx:96–108`, `src/domain/sutBirlestir.ts:126–135`, `src/data/yazSut.ts:43–68`, 78 satır 78–98.

1. 10 L günlük kayıtta 4 L ayrılmışken yalnız ilaçlı alanını 1 yap. Diğer alanlar değişmesin ve kapasite yeterli olsun.
2. gunBirlestir çıktısı 1 L ve boş çakışma listesi. Formdaki özel koşul sıfıra bakıyor. Günlük yazım doğrudan milk_days tablosuna gidiyor. Ayrı bir SQL kontrolünde Y1 sonrası işletme sahibi rolüyle aynı gün 2’den 1’e doğrudan güncellendi, toplam 10 kaldı.
3. İlk örnekte satışa ayrılabilir süt 6’dan 9 L’ye çıkar. Aynı gün hayvan ölçümleri daha yüksek ilaçlı miktar gösteriyorsa tutarsızlık da oluşabilir.

Öneri — Günlük kayıt, çevrimdışı birleştirme ve eski istemcinin doğrudan güncellemesi dahil bütün yazımları aynı veritabanı kuralına bağlayın. Mevcut ölçümlerle çelişen azaltmayı önce ölçümler düzeltilene dek durdurun. Yeni onay eski genel onaydan devralınmasın.

### Y3 · Yüksek · Tek halef var ama tamamlanma izi kaybolabiliyor

`src/data/tekSefer.ts:42–45,64–75,112–134`, `src/data/koopPara.ts:174–185`, 78 satır 108–126.

1. Ortak depoda sunucuya ulaşmamış tek işlem bırak. A sekmesi 500 TL’yi halef numarasıyla başarıyla göndersin. B’de aynı form açık kalsın.
2. A’nın başarılı dönüşte halef izini silmesinin hemen ardından, bitti yazılmadan B’de Kaydet’i çalıştır. İki bağımsız modül ve ortak depo taklidinde iki ayrı numara çıktı. Bu iki numarayı yerel koop_cari_ekle_tek işlevine aynı üyeyle verdim. İkisi de 1 döndürdü, iki ayrı −500 TL hareketi eklendi. Bu bir cari defter deneyi, banka transferi yapılmadı.
3. Yarışı zorlamadan ikinci tekrar için yalnız bitti içeren yazıma kota hatası ver. A başarı döndü, depoda sıfır iz kaldı. B yine yeni numara üretti. Silme ile yazma arasında sayfa kapanırsa da aynı boşluk kalır. Bu kapanma kod sırasından çıkarımdır.

Öneri — Başarıda mevcut bekleyen izi silmeden aynı anahtarı tek yazımla tamamlandı durumuna geçirip doğrulayın. Başarısız olursa önceki numarayı saklayın ve yeniden sorgulatın. İlk işlemden itibaren aynı ödeme taslağına kalıcı bir sunucu kimliği bağlayın. Ortak numara yoksa ayrı tarayıcılar birbirinin tekrarını tanıyamaz. Bilerek yapılan ikinci ödeme için açık kullanıcı kararı korunsun.

### Y4 · Yüksek · Eski sekme açıkken kuyruk geçişinde kayıt silinebiliyor

`src/data/bekleyen.ts:49–50,90–115,127–149,194–198`.

1. Eski tek listede geçerli A kaydı olsun. 4.97 listeyi ayrı anahtarlara taşırken son aynılık kontrolünü geçsin.
2. 114. satırdaki silmeden hemen önce eski biçimde çalışan sekme ortak listeye B’yi ekleyip A ve B’yi geri okusun. Yeni sekme şimdi eski anahtarı silsin.
3. Ortak depo taklidinde eski yazıcı iki kayıt okudu. Geçişten sonra yalnız #A kaldı. B geri gelmedi. Bu deney eski yazıcının liste davranışını taklit eder. İki yeni sekmenin farklı anahtarlara yazdığı test geçti.

Öneri — Eski yazıcılar devreden çıkana kadar kaynak listeyi silmeyin. Taşınan ve gönderilen kimlikleri kalıcı takip ederek yeniden okumayı güvenli hale getirin. Eski istemcinin uymadığı yeni bir kilit tek başına çözmez. Geçiş testine son kontrol ile silme arasındaki eski yazımı ekleyin.

## Bölüm 7 yanıtları

**1. 4.93 tekrarları.** Durumlar asıl örnek ve aynı riskin diğer yollarını birlikte değerlendirir.

| Bulgu | Durum | Kanıt |
|---|---|---|
| E1 | Kısmen | Elle 10/4 → ilaçsız 10 örneği artık soruluyor. Y1 ve Y2 açık. |
| E2 | Kısmen | Aynı eski numarayı gören iki sekme tek halef alıyor. Y3 açık. |
| E3 | Giderildi | İki Sarı arasında onay taşınmadı. 14+20 → 15+19 yeniden soruldu. Eski yazılı onay geçmedi. src/data/yazSut.ts 15–17, 78–88 ve src/domain/sutBirlestir.ts 44, 104–129. |
| E4 | Kısmen | 4.97 + 4.97 eşzamanlı iki ekleme ve yeniden açma geçti. Geçişte Y4 açık. |
| E5 | Giderildi | Boş, yanlış numaralı, eksik ve tanınmayan sonuçlarda yeni gönderim durdu. Okunamayan izde soru var. src/data/koopPara.ts 129–136, 174–185. |

**2. Süt yolları.** Y1 ve Y2 dışında son ölçümü kaldırma uyarısı geçti. Eski önyüzün olağan toplu girişten ölçüme geçişinde 78 eski ilaçlı miktarı koruyor veya toplam yetmezse reddediyor. Her durumda hata döndüğü söylenemez. Eski günlük yazım Y2’ye açık. İncelenen uygulama kaynaklarında ayrı bir günlük sağım içe aktarma yazıcısı bulmadım. Karne teslimatı ayrı işlem. Eski uygulama paketini gerçek cihazda çalıştırmadım.

**3. Üç sekme.** PostgreSQL 17.12’de üç bağımsız bağlantı aynı eski numarayı kapattı, üçü aynı halefi aldı. 500/500/600 TL denemesinde iki eş istek 1 döndürdü, farklı tutar 22023 aldı, tek −500 TL satırı kaldı. Kazanan sıra değişebilir. Sunucudaki tek halef kuralı bozulmadı. Ortak izin kaybı Y3’te farklı işlem başlatıyor. Sunucuda kapatma sonrası eski iz hâlâ duruyorsa tekrar sorgu aynı halefi buluyor.

**4. Eski liste.** Kota doluyken sağlam kayıt okunabildi ve kaynak liste kaldı. Kota açılınca bir sağlam kayıt ve bir okunamayan satır ayrıldı. İki yeni sekmede özgün E4 kapanmış. Eski ve yeni birlikte çalışınca Y4 geçerli.

**5. Bölüm 4 ve 5 ile önceki orta önemdekiler**

- Yuvarlama giderildi. 10,04 + 10,04 artık 20,0 L. 4,35 → 4,4 ve günlük iki sağım da sınandı. `src/data/kayitKaybi3.test.ts:196–204`.
- HTTP durumu giderildi. 504 + 50400, 408 ve 499 belirsiz kalıyor. `src/data/tekSefer.ts:78–86`.
- Son ölçüm giderildi. Toplam ölçüme eşitken son ölçümü silmek de onay istiyor. `src/domain/inekSut.ts:70–84`, `src/data/kayitKaybi3.test.ts:214–219`.
- **Düşük · 4.92 anahtarı** — `src/data/tekSefer.ts:15,48–54,104–105`. Eski agrovia_islem_cari_ önekiyle iz bırakıp yeniden gönderince sorgu yapılmadan yeni gönderim başladı. Davranış değişmedi. 4.92’nin üretimde kullanılmadığı ve adreslerin ayrı olduğu kabulüyle üretim geçişi için ek kod istemiyorum. Aynı önizleme adresini kullanan deneme cihazlarında önce defter kontrol edilmeli. 4.93 raporunda da bu koşul vardı.
- **Orta · Eksik sayfa kısmen giderildi** — `src/data/sayfala.ts:18–34`, `src/data/yazSut.ts:103–105`. Üç satırlık kaynak ve iki satır sınırıyla her sayfada count=3 ise üçü geldi. İlkinde iki kayıt ve count=3, ikincide boş liste ve count=null verince iki satırla hatasız döndü. Baştan count=null da aynı sonucu verdi. Bu, yanıt taklididir. Yazım için ilk kesin sayıyı koruyun, eksik/değişen sayı ve tavanda eksik okumada yazmayın. Ekran listelerinde 100 eşiğini parasal toplamlar için uygun bulmuyorum. Örneğin 3 kayıt, 2 satırlık servis sınırında son hareket görünmez. Tamlık bilgisi isteyin.
- Ortak kilit veya IndexedDB her yerde zorunlu değil. Ancak Y3 ve Y4 tek halef ve ayrı satırların sınırlarını gösteriyor. Eski süt kaynağını tahmin etmeme kararına katılıyorum. Kaynağı saklamadan ilerlemek için Y1 ve Y2 dahil her azalışta karar alınmalı.

**6. 78’in yetkileri, kilitleri ve tekrar kurulumu.** 78 satır 17–34, 90–101, 108–126 ve `supabase/migrations/20270212000001_kayit_kaybi.sql:18–21`. Süt işlevi çağıranın yetkisi ve üyelik kontrolüyle çalışıyor. Sürümlü yol işletme/gün kilidini sonra günlük satırı kilitliyor. İç çağrı aynı işlemde aynı gün kilidini alıyor. Para sonucunda yönetici kontrolü, benzersiz işlem anahtarı, sonra satır kilidi var. Girişsiz role çalıştırma verilmemiş. Denenen sırada ters kilitlenme veya yetki genişlemesi görmedim. Bu tüm eşzamanlı sıralamalar için garanti sağlamaz. 78’i tekrar uyguladım, 7/7 SQL örneği geçti. Bu sonuç doğrudan tablo yazımındaki Y2’yi kapatmıyor.

## 4.94 · Ortak telefon

1. **Orta · Çıkışın tamamlandığı doğrulanmadan işaret silinebiliyor.** `src/lib/cikis.ts:18–25`, `src/state/AppContext.tsx:79–88,126–127,179–184`. Her iki signOut çağrısına hata döndüren ve oturumu saklayan taklitte cikisYarim false oldu. Sayfa açılışında yeniden deneme atlanabilir. Kurulu auth-js normal çevrimdışı yerel çıkışta önce cihaz oturumunu temizliyor. Sıradan bağlantı kesintisinde eski hesabın açıldığını gözlemedim. Yerel oturumun kalktığını doğrulamadan işareti kaldırmayın. Kalıcı depo hata testini ekleyin.
2. **Orta · Sekmeler arası kopya yarışı, kod incelemesinden risk.** `src/lib/kopya.ts:43–54,63–67`, `src/data/VeriContext.tsx:38–49`, `src/data/kaynak.ts:434`. A sekmesinde veri yanıtını geciktirin, B’de çıkış ve yeni giriş yapın, A’nın oturum olayını yanıt sonrasına erteleyin. Nesil sayacı sekmeye özel. Eski yazım tüm kopyaları temizleyebilir. Ayrıca kim ile dönen benId eşleştirilmiyor. Aynı sekmedeki olağan yarış testi geçti. Gerçek cihazda başka kişinin verisine erişim doğrulanmadı. Ortak oturum sürümünü aynı depolama işleminde ve kullanıcı kimliğini yazmadan önce denetleyin. Geç kalan hatada da yeni kullanıcının kopyasını temizlemeyin.
3. **Orta · Genel 404 kopyayı sildirebilir.** `src/data/kaynak.ts:260–262,275–281`, `src/data/VeriContext.tsx:41–44`. getUser için kullanıcı boş ve geçici yönlendirme hatası 404 döndürülürse kod bunu oturum reddi sayar. 429 ve 5xx aynı gruba girmiyor. Bu bir kod yolu değerlendirmesidir. Kesin hesap reddini hizmet hata koduyla ayırın. Belirsiz durumda erişimi durdurup kopyayı silmeden tekrar deneyin.
4. **Orta · Bellek ve eksik bakiye riski.** `src/data/kaynak.ts:264–270`, `src/lib/kopya.ts:49–54`. İki UUID, tarih, tutar ve kısa açıklamayla üretilen 50.000 örnek hareket yalnız JSON olarak 7.350.001 bayt tuttu. Bu cihazın tepe bellek ölçümü değildir. 50.001 hareketle en eski hareket bakiyeye etki ediyorsa yalnız son 50.000’in toplamı eksik kalır. Sınır uyarısını koruyun. Bakiye, devir ve dışa aktarım için tek tutarlı sunucu hesabı ve sayfalı liste öneriyorum. Düşük bellekli telefonda çevrimdışı açılış ve dışa aktarımı ölçün.
5. Yetki matrisi beş sonuçta geçti. `supabase/tests/yetki_matrisi_testleri.sql:205–213` seçili roller ve örnekler için kanıt sağlıyor. Sekme değişimi, gecikmiş istekler, gerçek depolama hizmeti ya da her işlevin tüm geçerli parametre birleşimleri bu kapsamda değil. 30 günlük çevrimdışı erişim kararını değiştirmeyi önermiyorum. Bağlantı yokken üyelik iptalinin anlık öğrenilemeyeceği bilinmeli.

## 4.96 · Otomatik veritabanı testleri

- **Yüksek · Giderildi, 77 gerekli.** `supabase/migrations/20270214000001_koop_sut_yeniden.sql:11–38`, `supabase/tests/kooperatif_7_testleri.sql:106–116`. PostgreSQL 17.12’de 76’ya kadar kurunca T5 aynı sütü yeniden gönderirken satır yetkisi hatası verdi. 77 ve 78 dahil kurulumda 15/15 geçti. Eşit miktarı atlamadan önce atama ve tarih kontrollerinin korunmasını uygun buluyorum. 77’siz kurulum için yayın onayı vermiyorum.
- **Düşük · Otomasyon kapsamı rapordan dar.** `docs/ortak/veritabani_testi_496.md:6–8`, `.github/workflows/test.yml:5–8`. Açık çekme isteği olmayan claude veya codex dalına gönderim, push filtresiyle eşleşmez. main, gelistirme/** ve çekme isteği olayları tanımlı. Raporu düzeltin veya istenen dalları ekleyin. İnceleme sırasında tetikleme deneyi yapılmadı.
- Fotoğraf kuralları ve 13/14 teslimat dosyaları yerelde tamamlandı. Taklit depolama gerçek yüklemeyi kanıtlamıyor. Kural gevşetme deneylerini bağımsız tekrarlamadım.

## Deney sınırları ve kabul

- GitHub’dan alınan kaynakların yerel kopyasında 11 dosya, 157/157 birim testi geçti. 41’i kayitKaybi3 içinde. Tüm proje paketi çalıştırılmadı.
- Yerel PostgreSQL 17.12, Supabase taklidi ve 78 kurulum dosyasıyla 35 SQL test dosyası ayrı bağlantılarda SQL hatası olmadan tamamlandı. 75/76/78 kayıt testleri 10/10, 8/8, 7/7. 16.16 üzerinde de bu üç paket geçti. Yerel sürücü kullanıldı. sina.sh, tam yedek dönüşü ve GitHub iş akışı ayrıca çalıştırılmadı.
- Yerel Chromium ve sahte sunucu ile kayitkaybi 8/8, ortaktelefon 8/8, cevrimdisi 7/7. İlk yerel kurulumdaki eksik API bağımlılığı tamamlandıktan sonra kayıt paketi tekrarlandı. kooppara iki koşuda 15/16 ve 13/16. İlkinde 38. dosya eksikliği senaryosu zaman aşımına uğradı. İkincide buna tank özeti ve art arda sekme kaydı da eklendi. İki 4.97 ödeme senaryosu ilk turda geçti. Tam tarayıcı onayı vermiyorum. Y3 ve Y4 sonuçları bu zaman aşımlarından bağımsız, kontrollü depo sıralamasıyla üretildi.
- Üretim, gerçek Groq, gerçek telefon ve canlı veritabanı kullanılmadı. Kod, pano ve SQL dosyaları değiştirilmedi.

**Yeniden inceleme koşulu** — Y1–Y4 için düzeltme öncesi başarısız ve sonrası başarılı testleri ekleyin. İlaçlı miktarın onaysız düşmediğini, aynı taslakta tek cari hareket kaldığını ve eski/yeni sekme geçişinde A ile B’nin birer kez korunduğunu doğrulayın. Tarayıcı zaman aşımlarını ayırıp ödeme paketini temiz çalıştırın. Bu aşamada yayına uygun değil.
