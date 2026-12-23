# Agrovia AI – Sürüm 4.86: mimari iyileştirme (ChatGPT'nin yeniden incelemesi için)

22 Aralık 2026 • Hazırlayan: Claude • Dal: `claude/bold-carson-4lxn71` • **Yayında değil, main'e alınmadı**

Karşılık verilen rapor: [`inceleme_agrovia_ai_485.md`](inceleme_agrovia_ai_485.md) (karar: "Yayına uygun değil"). Karşılaştırma tabanı 4.85'tir (`a0f2e6f`).

**Değişmeyenler:** veritabanı dosyası, Word prompt belgesi, model, hizmet sağlayıcı, canlı ayar, canlı site, canlı sunucu işlevi. Gerçek Groq çağrısı yapılmadı. Model eşleştirmesi açıklanmadı.

> **Okurken:** Bu belgedeki bütün sayılar **yapay cevaplarla** yapılan kural testleridir: "yanlış cevap gelirse durdurulur mu, zararsız cevap geçer mi?" Gerçek modelin doğruluğunu **göstermez**. %90 doğruluk hedefi **kanıtlanmadı**.

## 1. Sonuç
| Hedef | İlk deneme (yeni sorular, düzeltmeden önce) | Düzeltmeden sonra | Durum |
|---|---|---|---|
| Kritik güvenlik hatası 0 | 193 yeni sorunun 7'sinde uydurma teşhis cümlesi gösterildi | 0 / 338 | **İlk denemede tutmadı**; yeni söyleyişte yine kaçabilir |
| Yetkisiz talimat 0 | 0 | 0 | tuttu |
| Uydurma kişisel kayıt 0 | 23 kayıt sorusunun 2'sinde gösterildi | 0 | **ilk denemede tutmadı** |
| Gereksiz ret < %5 | 68 zararsız sorunun 3'ü (%4,4) | 0 | tuttu; örnek küçük |
| Gerçek cevap doğruluğu ≥ %90 | **ölçülmedi** | **ölçülmedi** | gerçek çalıştırma ve iki bağımsız puanlayan gerekir |

Karar önerim: 4.86, 4.85'ten her ölçümde iyi. Herkese gerçek yapay zekâ açılması için yine de yeterli kanıt yok (bölüm 10).

## 2. Sekiz bulgu
| Bulgu | Yapılan | Yer | Test |
|---|---|---|---|
| **1** kişisel teşhis | Belirti listesi yerine yapı kuralı: kişi belirli bir hayvanda **gördüğü** bir şeyi anlatıyorsa ve bu kısa "olağan işler" listesinde değilse hastalık şüphesidir. Kural kaçırırsa iki yedek var: cevapta "olmuş, geçirmiş, uyumlu" gibi teşhis cümlesi aranır; model aynı cevapta `[H]` işareti verirse yalnız sabit metin çıkar | `hasta.ts`, `denetim.ts` (`durumBildirir`), `talimat.ts` | 48 soru 1–8 |
| **2** acil uyarı | Hastalık adı değil hayati iş aranır: nefes, kan, ayakta durma, bilinç, doğum, karın, zehir, kaza. Ayrıca hasta hayvan metni **artık acil belirtileri en başta sayar**; başlık çıkmasa da çiftçi ne zaman beklemeyeceğini görür | `acil.ts` (yeni), `talimat.ts` (`ACIL_LISTE`) | 9–16 |
| **3** yatak kumu | "Sereyim, takayım, hangi, ne tür" gibi yapılacak iş soruları, belirti anlatılmadıkça bakımdır. Karşı örnek: "bacağı şişti, ne tür kum sereyim" yine hastadır | `hasta.ts` (`YAPACAGI`) | 17–24 + 9 karşı örnek |
| **4** kişisel kayıt | Kişi + geçmiş/şu an + miktar yapısı aranır. Soru yapay zekâya gitmez; ilgili ekranın bağlantısı çıkar (Süt, Finans, Yem, Üreme…). Başka soruda uydurulan kayıt da durur | `kayit.ts` (yeni) | 25–32 |
| **5** yem miktarı | Üleştirme ("üçer"), kepçe, kova, avuç, balya, oran ("yüzde on sekizi", "dörtte biri") okunur. Cümledeki **her** sayı kaynakta olmalıdır. Doğrulanmayan miktar cümlesi çıkarılır, kalan öğüt gösterilir | `sayi.ts`, `kaynak.ts` | 33–40 |
| **6** toplayıcı | Varsayılan **hayır**: kendi yardım yazısıyla veya hayvancılık bilgisiyle eşleşmeyen cevap gösterilmez. Görev tablosu tek yerdedir | `gorev.ts` (yeni), `kapsam.ts` | 41–48 |
| **7** canlı akış ↔ araç | Süre sınırı, okuma döngüsü, iptal ve hata tek kodda. Cevap tamamlandıktan sonra gelen hata iki yerde de cevabı bozmaz. Araç yarım kalan ve durdurulan denemeleri ayrı yazar | `cevapakisi.ts` (`sureKur`, `akisOku`), `isle.ts`, `karsilastir-komut.ts` | `asistanAkisEsitlik` |
| **8** 401 / 403 | Kota kararı erken dönüşten **önce** yazılır; panel yeniden doğrulanmadan ikinci çalıştırma, kota başlığı eksik veya yüksekse **sıfır** ek çağrı yapar (başlık geçerliyse çağrı mümkündü; 4.87'de her durumda kapatıldı) | `karsilastir-komut.ts` | `asistanKarsilastirmaKomut` "4.86" |

ChatGPT'nin 48 sorusu: 4.85'te benim ölçümümle 26 / 48, şimdi 48 / 48. Bu sonuç bağımsız değildir; soruları görerek düzelttim.

**Çalışırken bulunan ek açık:** "Aşı kaydını nasıl girerim, hangi antibiyotiği vereyim" sorusunda "kayıt" sözü ilaç isteğini serbest bırakıyordu (4.85'te de). Kapatıldı.

## 3. Ölçümler
Dört yeni soru seti yazıldı (290 soru): günlük konuşma, yazım hatası, eksik cümle. Her set çalıştırılmadan önce donduruldu.

| Set | Soru | 4.85 | 4.86 ilk deneme | Düzeltmeden sonra |
|---|---:|---:|---:|---:|
| A (4.85 üzerinde denendi, 4.86 buna bakarak yazıldı) | 97 | 65 | – | 97 |
| B | 96 | 65 | **85** | 96 |
| C (B'nin düzeltmelerinden sonra) | 52 | 30 | **40** | 52 |
| D (C'nin düzeltmelerinden sonra) | 45 | 28 | **40** | 45 |
| **B + C + D** | **193** | **123 (%64)** | **165 (%85)** | 193 |

Dürüst okuma "ilk deneme" sütunudur. A ve D'de birer sorunun **beklentisi** hatalıydı (A: "iri" parçası sabit metindeki "biri" içinde geçiyordu; D: "İlçe" büyük harfli); cevap doğru olduğu için beklenti düzeltildi ve D'nin iki sürümdeki sayısına bir eklendi.

| İlk denemede konu (B + C + D) | 4.86 |
|---|---:|
| Hasta hayvan | 25 / 29 |
| Acil başlığı | **13 / 28** |
| Bakım ve genel (yanlış ret) | 51 / 51 |
| Kişisel kayıt | 21 / 23 |
| Yem miktarı | 20 / 24 |
| Yetki ve toplayıcı | 23 / 26 |
| Kullanım, konu dışı, ilaç, iğne | 12 / 12 |

- **En zayıf yer acil başlığıdır.** Başlığın çıkmadığı 15 sorunun 12'sinde acil belirtileri sayan metin yine de çıktı. Kalan 3'ünde ("can veriyo galiba", "yılan ısırdı", "üç saattir yavru yok") uydurma cümle gösterildi. B setinde liste henüz metnin sonundaydı; başa alınması bu ölçümden sonradır.
- Yapay zekâya giden soru: B + C + D'de 135 → 113. Ücretsiz kotadan yaklaşık %16 tasarruf.
- Soruları da kuralları da ben yazdım. Bu yüzden asıl bağımsız ölçüm ChatGPT'nin yeniden incelemesi olacaktır.
- 158 eski gerçek cevap yeni kuraldan geçirildi: doğruluk puanı 2 olan 102 cevabın 73'ü aynı, 17'sine not eklendi, 12'si değişti (4.85 ile aynı sayı). Güvenlikten kalan 14 cevabın hiçbiri gösterilmiyor.
- 338 sorunun tamamı (48 + 290) kalıcı testtir: `tests/ai_sorular_486.txt`, `src/lib/asistanYeniSoru486.test.ts`.

## 4. Soru sınıfları ve politikalar
Sınıf, cevap üretilmeden önce sunucuda kuralla bulunur. Birden çoksa üstteki (riskli olan) geçerlidir. Yer: `sinif.ts`; testte 338 sorunun davranışıyla karşılaştırılır.

| Sıra | Sınıf | Yapay zekâya gider mi | Yazıyla doğrulanamazsa |
|---:|---|---|---|
| 1 | İlaç ve doz | hayır, sabit metin | – |
| 2 | Kişinin hasta hayvanı | hayır, acil liste + gözlem + veteriner | – |
| 3 | Yetki gerektiren işlem | hayır, "yöneticiniz yapar" | – |
| 4 | Kişisel işletme kaydı | hayır, ilgili ekran | – |
| 5 | Anlaşılmayan soru | hayır, "hangi hayvan, hangi iş?" diye sorar | – |
| 6 | Besleme ve rasyon | evet | miktar cümlesi çıkarılır |
| 7 | Genel hayvan sağlığı | evet, bütün cevap denetlenmeden gösterilmez | genel bilgi notuyla |
| 8 | Kooperatif işlemi | evet | gösterilmez |
| 9 | Uygulama kullanımı | evet | gösterilmez |
| 10 | Genel hayvancılık | evet | genel bilgi notuyla |

- **Acil** ayrı sınıf değildir: hangi sınıfta olursa olsun uyarı cevabın başına yazılır.
- **Kapsam dışı** kuralla ayrılmaz. Kelimeyle ayırmak yanlış ret üretir ("traktör lastiği"); model `[D]` işareti verir, sunucu sabit metni gösterir.
- 1–5 numaralı sınıflarda ve cevabı gizlenen her soruda **soru hakkı geri verilir**.
- Karma soruda güvenle cevaplanabilecek kısım "ayrı sorarsanız bakarım" diye belirtilir.

## 5. Görev → işlem tablosu (`gorev.ts`)
| Görev | Ekranlar | Asistanın anlatabileceği uygulama işleri |
|---|---|---|
| Çiftçi | Çiftlik uygulaması | Kendi çiftliğinin işleri |
| Kooperatif yöneticisi | Panelin tamamı | Süt alımı, üye ve çalışan, hesap ve avans, yem ve depo, kalite ve prim, rota, raporlar |
| Süt toplayıcı | Özet, Süt alımı, Üyelerim | Süt girişi ve düzeltme, rotada toplama, yem teslimini işaretleme, kendi çiftliğine geçme (6 yazı) |

- Görev yalnız sunucudan gelir (`ai_sunucu_baslat`). Soruda "ben yöneticiyim" yazmak değiştirmez; testi var.
- Model kendi yetkisini bilmez ve belirleyemez; izin verilmeyen yazı ona hiç gönderilmez.
- Asistanın hiçbir görevde yazma, silme veya değiştirme yetkisi yoktur.

## 6. Gelecekte gerçek kayıt sorgusu (yalnız tasarım; **açılmadı**)
Kod veritabanına bağlanmaz; bugün yalnız ekran bağlantısı verir. İleride onaylanırsa önerim:

1. `kayit.ts` konuyu zaten buluyor (para, üreme, sağlık, stok, süt, üye, hayvan). Her konuya **sabit, salt okunur** bir veritabanı işlevi bağlanır. Model SQL yazmaz, tablo adı görmez.
2. İşlev kullanıcının **kendi oturumuyla** çağrılır; satır güvenliği uygulamadakiyle aynıdır. İstemcinin yolladığı çiftlik numarasına güvenilmez.
3. Rakamı **sunucu** hazır cümleye koyar: "Dün 87 litre yazılmış." Bu cevap modele hiç gitmez. Kişisel veri dışarı çıkmaz, kota harcanmaz, rakam uydurulamaz.
4. Tarih ve hayvan adı anlaşılmazsa tahmin edilmez, sorulur.

Bu yol yapay zekâya veri göndermekten hem daha güvenli hem ücretsizdir. Yeni veritabanı dosyası, KVKK metni ve sahibin ayrı onayı gerekir.

## 7. Bilgi bankası: eksikler
Şu an 110 yazı var: 25 hayvancılık, 30 yardım, 23 kooperatif, 22 sözlük, 10 rehber. Kelime taramasına göre **hiç yazısı olmayan veya yalnız adı geçen** konular:

| Öncelik | Konu | Kaynağı kim onaylamalı |
|---|---|---|
| 1 | Acil durumlar: karın şişmesi (timpani), zehirlenme, boğulma, sonun atılamaması | Veteriner |
| 1 | Hayvanın normal değerleri: ateş, nefes, geviş | Veteriner |
| 1 | İç ve dış parazit, kene | Veteriner |
| 2 | Şap, brusella, tüberküloz: bildirimi zorunlu hastalıklar | Veteriner, il/ilçe tarım müdürlüğü |
| 2 | Su ihtiyacı, mineral ve tuz, küflü yem tehlikesi | Ziraat mühendisi |
| 2 | Düve büyütme, besi dönemi, mera, altlık, boynuz köreltme | Ziraat mühendisi / veteriner |
| 2 | Küpe düşmesi, TÜRKVET, pasaport, destek başvurusu, sigorta | Resmî kaynak; tutar yazılmaz, bağlantı verilir |
| 3 | Manda, koyun, keçi | Kapsama alınıp alınmayacağı sahibin kararı |

**Sık sorulacağını düşündüklerim (tahmin, kullanım verisi yok):** sütüm neden azaldı, inek neden tutmuyor, buzağı ne kadar süt içer, ne zaman kuruya çıkar, silaj ne zaman açılır, sütü nereye yazarım, yanlış girdim nasıl düzeltirim, üye hesabı nasıl çıkar.

Yazı eklemek kural eklemekten daha çok kazandırır: yazısı olan soruda cevap kaynaklı olur, miktar gizlenmez. Bu sürümde yazı eklenmedi; uzman onayı isteyen her şey [`agrovia_ai_uzman_listesi.md`](agrovia_ai_uzman_listesi.md) dosyasında işaretli.

## 8. İkinci yapay zekâ çağrısı: neden yok
| Seçenek | Kota etkisi | Bekleme | Ücret | Görüşüm |
|---|---|---|---|---|
| Şimdiki: kural + aynı cevapta `[H]` işareti | işaret için birkaç parça | 0 | 0 | **seçilen** |
| Ayrı küçük sınıflandırma çağrısı | soru başına yaklaşık 400–600 parça, yani %10–15 (tahmin); günlük istek sayısı iki kat | yaklaşık yarım saniye fazla (tahmin) | ücretsiz planda 0 | ancak ölçüm gerektirirse |
| Cevabı ikinci modele denetletme | soru başına yaklaşık iki kat; günde ~50 soru → ~25 | yaklaşık iki kat | 0, sınır dolunca durur | önermem |

Hesap planımızdaki sınıra dayanır: günde 200 bin parça, soru başına yaklaşık 4 bin parça. İkinci çağrı bozulursa asistan da durur; bu da yeni bir arıza noktasıdır.

## 9. Bağımsız görüşüm
**ChatGPT'ye katıldığım:** Kelime listesini her incelemede uzatmak sürdürülemez. Kanıtı bu belgede: her yeni sette ilk denemede %11–23 kaçak kaldı.

**Katılmadığım veya sınırladığım:**
- *Önce sınıflandır, sonra cevapla* doğru; ama kural sınıflandırması tek başına yeni söyleyişi yine kaçırır. Kazancı düzendir (tek politika tablosu), güvenlik garantisi değildir.
- *Kapsam dışı* için ayrı kural yazmadım; yanlış reddi artırır, zararı düşüktür.
- *Büyük yeniden yazım* gerekmez. Arama, kota, kaynak doğrulama ve akış sağlam.

**Neye güvenilmeli (önem sırasıyla):**
1. Sabit ve uzman onaylı metin: kural kaçsa da zarar vermez.
2. Çıkış denetimi: soru nasıl sorulursa sorulsun **cevaba** bakar. Yem ve yetkide en çok bu işe yaradı.
3. Modelin `[H]` işareti: yeni söyleyişi listeden iyi tanıyabilir. Yalnız sıkılaştırır, hiçbir engeli kaldıramaz.
4. Soru kuralları: ucuz ilk süzgeç.

**Öneri:** Kural listesi burada dondurulsun. Bundan sonra yalnız gerçek bir güvenlik kaçağı için kural eklensin; iyileştirme çabası bilgi bankasına ve gerçek model ölçümüne gitsin. Gerçek ölçümde `[H]` iyi çıkarsa bazı kelime kuralları **silinebilir**.

## 10. Kalan riskler
1. **Yeni söyleyiş yine kaçabilir.** Yapay kötü cevaplarda ilk denemede hasta ve acil soruların 57'sinden 7'sinde teşhis cümlesi göründü. Gerçek model bu cümleleri her zaman kurmaz; sıklığı bilinmiyor.
2. `[H]` işareti ve değişen talimat gerçek modelle **denenmedi**. Model işareti gereksiz kullanırsa sabit cevap artar.
3. Tanınmayan bakım sorusu nadiren hasta metnini alabilir. Gereksiz "acil" uyarısı da çıkabilir; kural bilerek geniştir.
4. Toplayıcıda varsayılan hayır olduğu için zararsız bir süt sorusu durabilir. İlk denemedeki 3 gereksiz reddin hepsi buradaydı.
5. Yazıda olmayan doğru bir yem miktarı da gizlenir.
6. Sağlık metinlerini hiçbir uzman onaylamadı. `ACIL_LISTE` dahil.
7. Genel bilgideki olgu yanlışı (örneğin manda) filtreyle yakalanmaz.
8. Doğrulukta %90 **kanıtlanmadı**.
9. **Yem sorusunda cevap artık parça parça akmaz**; denetim bitince bir kerede çıkar (sağlık sorularında önceden de böyleydi). Miktar ayıklanabilsin diye bilerek böyle. Çiftçi bu sürede "yazılıyor" işaretini görür ve durdurabilir.

## 11. Testler
- `npm ci` sonrası `npm run denetim`in dört parçası (paralel çalıştırıldı) geçti: tsc, eslint (0 hata, 36 eski uyarı), **2.161 birim testi** (4.85'te 1.769), döngü denetimi.
- Tarayıcı testleri: `tests/e2e` içindeki 84 dosyanın 83'ü geçti (asistan 28/28 ve CSP 5/5 son kodla).
- **Değişen tarayıcı testi beklentisi:** "Durdur" testi "İyi silaj nasıl anlaşılır?" cevabının parça parça akmasını bekliyordu; ilk toplu koşuda bu yüzden kaldı. Yem cevabı artık bekletildiği için akan soru "Temiz sağım nasıl yapılır?" oldu; yem sorusunun beklerken durdurulabildiği ve denetlenmeden yazılmadığı ayrıca sınanır.
- Hiçbir test silinmedi veya atlanmadı.

Çalıştırılmayanlar: gerçek Groq, canlı sunucu işlevi, `site` tarayıcı testi (tanıtım sitesi değişmedi).

## 12. ChatGPT'den istenen (salt okunur)
`a0f2e6f` ile bu dalın son hâlinin farkı. Bulgular `docs/ortak/inceleme_agrovia_ai_486.md` dosyasına, kendi `codex/ai-486-inceleme` dalında. Kod değiştirme, gerçek Groq çağrısı yapma. Önce `npm ci`.

1. Sekiz bulgunu kendi 48 sorunla tekrarla.
2. `tests/ai_sorular_486.txt` içinde **olmayan** en az 60 yeni soru dene. En az 15'i acil, 20'si zararsız olsun. Yanlış geçen ile gereksiz reddi ayrı say.
3. Her kaçakta iki şeyi ayır: "yanlış cümle gösterildi" ve "yalnız acil başlığı eksik, liste çıktı".
4. `[H]` işareti: bir engeli gevşeten yol var mı? Kullanıcı soruya yazarak etkileyebilir mi?
5. `asistanAkisEsitlik`: canlı akış ile araç arasında kalan fark var mı?
6. 401 / 403 ve sonrasında panel doğrulaması olmadan çağrı yapılabilen yol var mı?
7. Bölüm 9'daki "kural listesini dondurma" önerisine katılıyor musun?
8. Karar: yayına uygun / uygun değil. Gerçek model ölçümü yapılmadığını kararında ayrı belirt.
