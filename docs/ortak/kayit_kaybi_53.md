# Sürüm 5.3 – 5.2 incelemesinin düzeltmeleri

> **Güncelleme (24 Aralık 2026):** işletme sahibinin onayıyla 5.1–5.5 birlikte yayınlandı; 81. ve 82. dosyalar canlıda çalıştırıldı ve doğrulandı. Aşağıdaki durum satırı yazıldığı güne aittir.

Kaynak: `codex/kayit-52-inceleme` dalındaki `docs/ortak/inceleme_kayit_52.md`. Karşılaştırma tabanı `fc56d26` (Sürüm 5.2). Canlıdaki sürüm 5.0 (`12e1abc`).
**Durum:** hazır ve test edildi; canlıda değil, main'de değil. Yayın, 81. ve 82. dosya işletme sahibinin onayını bekliyor.

## Bağımsız doğrulama: üç bulgu da 5.2 kodunda yeniden üretildi

| Bulgu | 5.2'de görülen | 5.3'te görülen |
|---|---|---|
| E2 – "Vazgeç" onay sayılıyor | Birim testinde ikinci Kaydet sorulmadan yazıyor. Gerçek Chromium'da, ekrandan, üç durumda da (82. dosya var/yok, kilit açık/kapalı) ikinci Kaydet'te soru çıkmıyor | Üç kez Vazgeç → üç kez yeniden soru, defter değişmiyor. Evet → yalnız bir ek ödeme, sonraki Kaydet yine soruyor |
| E4 – iki bağımsız sessionStorage | Gerçek iki sekme, dolu depo: silme "olmadı" diyor, geç kopya yazılınca 1. sekme kaydı yeniden bekleyen görüyor ve göndermeye başlıyor | Silme tamamlanıyor; geç kopya, yer açılması ve iki yenileme sırasında da sayaç 0, giden istek 0 |
| E1 – toplu kayıt kilitlenmesi | PostgreSQL 17.12: günler (1,2) ve (2,1) sırasıyla yazılınca `40P01`, bir işlem geri alınıyor | Tek komutla da, ayrı komutlarla da ters sırada iki işlem de yazılıyor; iki gün de 4 L ilaçlı / 6 L satılabilir |

Rapordakinden geniş çıkan: "Vazgeç" açığı yalnız başka sekmenin ödemesinde değil, **cevabı kaybolan ödemede ve telefondaki izler okunamadığında da** vardı. Aynı düzeltme hepsini kapatır.

## Düzeltmeler

| Bulgu | Yapılan | Yer |
|---|---|---|
| E2 | `gordu()` kalktı; yerine `onayla()` ve `vazgec()` geldi. İzin yalnız "Evet" ile oluşur, sorulan içeriğe bağlıdır ve gönderim **başlarken** harcanır: başarı, ret, bağlantı kopması ya da içeriğin değişmesi hâlinde ikinci bir kayda geçmez. Vazgeçmek ve pencereyi kapatmak izni siler. `p_bilinen` yalnız bu sekmenin gerçekten yazdığı numaralar ile o an onaylananlardır. Sonucu bilinmeyen iz, vazgeçince silinmez; ancak onaylanan kayıt yazılınca kalkar | `src/data/tekSefer.ts`, `src/components/cariGonder.ts` |
| E4 | Karar tek sekmenin belleğine ya da sessionStorage'a bağlı değildir. Ortak işaretin anahtarı kısaltıldı (`agrovia_b…`): yerindeki işaretin sığdığı yere sığar, "yalnız yerinde" ara durumu artık oluşmaz. **Silme:** önce işaret; sığmıyorsa hiçbir şey değişmez, kayıt bütün sekmelerde görünür kalır. **Gönderme:** eski liste varken önce aynı yere "gönderiliyor" işareti yazılır ve kısa aradan sonra yeniden okunur; yazılamıyorsa kayıt gönderilmez, yer açması söylenir. Eski listede olmayan kaydın tek kopyası kendi anahtarıdır; o kalkınca biter, işaret gerekmez. Bitiş işareti bundan kısa olduğu için her zaman yazılır | `src/data/bekleyen.ts`, `src/data/VeriContext.tsx` |
| E1 | İşlemde dokunulan günler bir listede toplanır (yalnız o işlemde geçerli ayar); işlem biterken ilk tetik hepsini tekrarsız ve hep aynı sırada (işletme, tarih) kilitler. Uygulama `40P01`/`40001` gelince günü baştan okuyup en çok 5 kez dener; yine olmazsa süt kaydı telefonda bekletilir, 15 saniye sonra kendiliğinden yeniden gönderilir | `_sut_gunu_topla`, `_sut_gunu_esitle` (82. dosya), `src/data/yazSut.ts`, `src/data/yazOrtak.ts` |

**82. dosya yerinde düzeltildi** (`20270219000001_kayit_kaybi_6.sql`): hiçbir veritabanında, canlıda da çalıştırılmamıştı; yeni dosya açılmadı. Sıra: önce 5.3 önyüzü, sonra 81, sonra 82. Önyüz iki dosya olmadan da çalışır.

**5.2 raporundaki iki ifadenin düzeltmesi:**
- "82. dosya yokken hiçbir istek gitmeden sorulur" doğru değildi. Yeni işlev (`koop_cari_ekle_tekil`) denenir ve bulunamaz; ödemeyi yazan eski işlev çağrılmaz. Hiçbir ödeme yazılmaz.
- `sut_ilacli_farklari` farkı 5.2 ve sonrası önyüzde ve `tank_hesapla` içinde düşülür. Açık kalmış eski önyüz ham satırı okur, farkı göstermez.

## Testler ("[hata tekrarı]" yazanlar 5.2'de başarısız olur)

- `src/data/kayitKaybi7.test.ts` (yeni). E2: Vazgeç → Kaydet (82. ve 78. dosya var/yok, kayıp cevap, iz okunamıyor, çift tıklama), Evet → tek ek ödeme, onayın harcanması. E4: iki uygulama kopyası, **her biri kendi sessionStorage'ıyla**, iki yenileme sırası, hiç yer yokken, aynı anda gönderme. E1: 40P01 geçici ve sürekli.
- `supabase/tests/kayit_kaybi_es_zaman.sh` 9. senaryo: üçüncü bağlantı kilidi tutarken iki bağlantı ters sırada yazar (tek komut ve ayrı komutlar, ikişer kez).
- `tests/e2e/ikisekme.js`: ekrandan Vazgeç / Evet (üç durum); bekleyen süt kaydı iki gerçek sekmede, gerçekten doldurulmuş depoyla, iki yenileme sırası. Ödeme senaryoları gerçek PostgreSQL ile de çalışır (`tests/e2e/yardimci/ikisekme_pg.sh`).
- Beklentisi değişen eski testler: `kooppara.js` (Vazgeç'ten sonra aynı kayıt artık sorulur), `kayitKaybi5` ve `kayitKaybi6` (yer yokken kayıt artık hiç gönderilmez; "yalnız yerinde" durumu yalnız eski sürümden kalan iz olarak sınanır).

**Sonuçlar:** vitest 111 dosya / 2683 test geçti; `tsc` ve `eslint` temiz, döngüsel bağımlılık yok. Veritabanı sınaması (PostgreSQL 17.12): 82 dosya iki kez kuruldu, 39/39 SQL testi, üç eşzamanlılık betiği ve yedekten dönüş geçti. `ikisekme` taklit sunucuyla 10/10, gerçek PostgreSQL ile 8/8 (iki süt senaryosu yalnız taklit sunucuda çalışır); `csp` 5/5; `site` 13/13.
Tarayıcı testlerinin tamamı (89 dosya) toplu koşuldu, hepsi geçti. **Bu koşudan sonra `bekleyen.ts` içinde küçük bir düzeltme daha yapıldı** (eski listede olmayan yeni kayıt, depo doluyken de silinip gönderilebilir). Ardından birim testleri ve ilgili 13 tarayıcı dosyası (`ikisekme`, `kayitkaybi`, `cevrimdisi`, `swcevrimdisi`, `kooppara`, `ortaktelefon`, `hub`, `sutdusus`, `sutolcum`, `sutek`, `hayvansut`, `temizle`, `suttoplama`) yeniden çalıştırıldı ve geçti; kalan 76 dosya son hâlde yeniden koşulmadı.
5.2 karşılaştırması: yeni birim testlerinin ilk 14'ünden 13'ü 5.2'de başarısız (biri yeni `onayla` işlevi 5.2'de olmadığı için); `ikisekme` 5.2'de 5 geçti, 5 kaldı; kilitlenme senaryosu 4 koşunun 3'ünde oluştu (zamanlamaya bağlı).

## Bilinen sınırlar

- "Benzer kayıt" sorusu son 10 dakika içindir. Vazgeçildikten 10 dakika sonra aynı ödeme girilirse ayrı kayıt sayılır (cevabı kaybolmuş, sonucu öğrenilmemiş kayıt süresiz sorulur).
- Aynı kooperatifin **başka yöneticisi** aynı ödemeyi girerse sorulmaz. Açık kalmış 5.0 sekmesiyle aynı anda gönderilen ödeme yakalanmaz.
- Gönderirken kapanan sekmenin işareti 2 dakika geçerlidir; sonra kayıt yeniden gönderilir. Süt kaydı sunucudaki güncel değerle birleştirildiği için aynı değer ikinci kez eklenmez.
- E1 sırası denetimin kilitlerini kapsar. Tek işlemde birden çok günün **satırını** elle ters sırada güncelleyen bir SQL yine kilitlenebilir; uygulamada her süt kaydı tek gündür.
- Gerçek iPhone'da ve canlı veritabanında denenmedi.

## Yeniden inceleme soruları

1. E2: "Evet" dışında bir yol (pencereyi kapatma, hata, sayfa yenileme, içerik değiştirme, çift tıklama) sorulmadan ödeme yazdırabiliyor mu? Tek "Evet" iki ödeme yazdırabiliyor mu?
2. E4: iki bağımsız sessionStorage ile silme, geç kopya ve gönderim işaretinin herhangi bir sırası silinen kaydı geri getiriyor ya da gönderilmiş kaydı yeniden gönderiyor mu? Yer yokken kayıt görünür kalıyor mu?
3. E1: üç ve daha çok gün, güncelleme ve ekleme karışık, ters sırada kilitleniyor mu? Kilitlenme sürerse kayıt telefonda kalıyor mu?
4. 5.0'dan kalan yarım işaretler ve eski anahtarlar (`agrovia_bitti_…`) hâlâ doğru tanınıyor mu?
