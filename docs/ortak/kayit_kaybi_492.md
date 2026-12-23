# Sürüm 4.92 – Kayıt kaybı ve çift ödeme düzeltmeleri

23 Aralık 2026 · Claude · Dal: `claude/bold-carson-4lxn71` · **main'de ve canlıda değil**, 75. veritabanı dosyası canlıda **çalıştırılmadı**. İçinde ChatGPT'nin `codex/teknik-denetim-489` dalı (`9790204`) olduğu gibi birleştirildi.

## 1. Raporda (4.89) eksik kalan üç konu

### 1.1 Boş bırakılan kutu, başka telefonun kaydını siliyordu
Rapor "A telefonu sabahı, B akşamı değiştirirse" durumunu yazmıştı. Aynı hata daha basit bir durumda da vardı ve sonucu daha ağırdı.

- **Örnek:** İki kişi aynı sabah sağımını iki telefondan giriyor. A'da internet yok; 1. ineğe 10 L yazıyor, 2. ineği boş bırakıyor. B bu arada 2. ineğe 14 L yazıyor. A'nın interneti gelince boş kutu "2. ineğin ölçümünü sil" diye gidiyordu. 14 litre, buzağı sütü ve B'nin notu siliniyordu. İki ekranda da uyarı çıkmıyordu.
- **Neden:** Telefon "bu kutuya dokunmadım" ile "bu ölçümü sildim"i ayırmadan hepsini gönderiyordu.
- **Çözüm:** Her kutunun form açıldığındaki değeri de saklanır. Dokunulmayan kutu gönderilmez. Bilerek silinen ölçüm yine silinir.

### 1.2 Cevap yolda kaybolunca ödeme iki kez yazılabiliyordu
- **Örnek:** Yönetici 50.000 TL ödeme kaydediyor. Sunucu yazıyor, ama cevap telefona gelmeden internet kopuyor. Ekran "internet yok" diyor, yönetici yeniden Kaydet'e basıyor. Üyenin hesabına iki ödeme yazılıyor.
- **Neden:** Veritabanı ikinci isteğin aynı kayıt olduğunu bilemiyordu.
- **Çözüm:** Her kayıt bir işlem numarasıyla gider. Sonuç belli değilse numara telefonda kalır; aynı bilgiler yeniden kaydedilince aynı numara gider, veritabanı ikinci kez yazmaz. Ekran artık "kayıt yazılmış olabilir, önce üyenin hesabına bakın" der. Bilerek girilen ikinci aynı ödeme ayrı kayıttır.
- **Not:** Bu koruma 75. dosya çalıştırılınca başlar. O zamana kadar yalnız ekrandaki uyarı vardır.

### 1.3 Uygulamada yazan destek adresi bize ait görünmüyor
- **Durum:** Uygulama ve KVKK metni `destek@agrovia.com` adresini gösteriyor. 23 Aralık 2026'daki salt okunur kontrolde `agrovia.com` satılık alan adı sunucularındaydı ve e-posta kabul etmiyordu. Bizim alan adımız `agrovia.com.tr`; onda da e-posta kurulu değil.
- **Sonuç:** Abonelik ve KVKK başvurusu yazan kişinin iletisi bize ulaşmaz. Alan adını başkası alırsa iletiler ona gidebilir.
- **Kodda değiştirilmedi:** Çalışmayan bir adresi başka bir çalışmayan adresle değiştirmek sorunu çözmez. Önce sahibin `destek@agrovia.com.tr` kutusunu açması, deneme iletisinin gelmesi gerekir; sonra tek satır değişir (`src/lib/yasal.ts`).

## 2. Düzeltmeler ve testleri

| Hata | Düzeltme | Yer | Hata tekrarı testi |
|---|---|---|---|
| Boş kutu / eski ekran başka telefonun sütünü siler | Üç taraflı birleştirme: açılıştaki değer, benimki, sunucudaki | `src/domain/sutBirlestir.ts`, `src/data/yazSut.ts` | `kayitKaybi.test.ts`, `sutBirlestir.test.ts`, e2e `kayitkaybi` |
| Aynı değer iki yerde değişince son yazan kazanır | Yazılmaz; iki değer gösterilir: "Kayıtlı olanı göster" / "Benimkini yaz" | `src/pages/SutFormlari.tsx` | aynı |
| Okuma ile yazma arasına başka telefon girer | Sürüm denetimi. Günlük süt: `milk_days.version` ile koşullu güncelleme. Hayvan bazlı: 75. dosya | `yazSut.ts`, 75. dosya | aynı + `kayit_kaybi_es_zaman.sh` |
| Sunucunun reddettiği kayıt telefondan silinir | Nedeniyle saklanır; Süt sayfasında "Yeniden gönder", "Günü aç", "Sil" | `src/data/bekleyen.ts`, `src/components/SorunluSutler.tsx` | aynı |
| Tek bozuk satır bütün sırayı kilitler | Bozuk metin ayrı yere alınır, sağlamlar gider | `bekleyen.ts` | aynı |
| Kayıt yazıldı, ekran yenilenemedi: "Kaydedilemedi" | "Kayıt yazıldı, aynı kaydı yeniden girmeyin"; ekran 6 saniye sonra yeniden denenir | `yaz.ts`, `yazHayvan.ts`, `VeriContext.tsx` | `kayitKaybi.test.ts` |
| Cevap kaybolunca çift ödeme, tahsilat, kesinti, kalite primi | İşlem numarası | `src/data/tekSefer.ts`, 75. dosya | `tekSefer.test.ts`, SQL testleri, e2e `kooppara` |
| Sunucu hatasında yönetici çiftçi sayılır | Bir kez daha sorulur, sonra son bilinen durum; hata belleğe yazılmaz | `src/data/koopKaynak.ts` | `tekSefer.test.ts` |

Kayıt ve ödeme testleri düzeltmeden önceki kodda (`bb34c46`) çalıştırıldı: 21 testten 15'i başarısız oldu. Düzeltmeyle hepsi geçiyor. **Bütün denetim:** tsc ve madge temiz, eslint 0 hata, 2.482 birim testi, 85 tarayıcı testi, güvenlik başlığı (CSP) testi, yerel PostgreSQL'de 10 SQL testi ve 6 eşzamanlılık kontrolü geçti; 75. dosya iki kez çalıştırıldı. Hepsi sahte servislerle ve örnek veriyle; gerçek telefon ve canlı veritabanı denenmedi.

## 3. Mevcut veriler ve uyumluluk
- Var olan hiçbir satır değişmez. 75. dosya yalnız bir tablo (`kooperatif_islem`) ve iki işlev ekler; eskiler yerinde kalır.
- Yeni uygulama 75. dosya olmadan da çalışır (eski işlevlere döner). Eski uygulama 75. dosyadan sonra da çalışır.
- Telefonda eski sürümden kalan bekleyen kayıtlar okunur ve gönderilir. Açılış değeri olmadığı için boş alan "dokunulmamış" sayılır; dolu alan farklıysa kullanıcıya sorulur.

## 4. Kalan sınırlar
- Eski sürümü açık kalan telefon, sayfa yenilenene kadar eski biçimde yazar ve başka telefonun değerini ezebilir.
- 75. dosya çalıştırılana kadar hayvan bazlı sütte okuma ile yazma arasında çok kısa bir çakışma aralığı kalır. 54. dosya da yoksa eski iki adımlı yol kullanılır (54. dosya canlıda vardır).
- İşlem numarası yalnız kooperatifin cari kayıtlarında var. Yem satışı, çiftçi tarafındaki finans, stok, teslimat ve sağlık kayıtlarında cevap kaybolursa çift kayıt hâlâ olabilir.
- Aynı üyeye iki yöneticinin iki ayrı telefondan ödeme yazması engellenmez; bunlar iki ayrı kayıttır.
- Aynı tarayıcının iki sekmesi aynı anda telefondaki sıraya yazarsa tek işlem gibi korunmaz.
- 4.89 raporundaki şu işler bu pakette yok: ortak telefonda çevrimdışı kopyanın süresi, 5.000 satırı aşan cari devir, yedekten dönüş tatbikatı, rol testleri.

## 5. ChatGPT'den istenen inceleme (salt okunur)
Bulguları `codex/kayit-492-inceleme` dalında `docs/ortak/inceleme_kayit_492.md` dosyasına yaz. Kod değiştirme, canlı veritabanına ve gerçek Groq'a bağlanma.
1. `sutBirlestir.ts`: kullanıcının değerinin veya başka telefonun değerinin **sessizce** kaybolduğu bir sıra kurabiliyor musun? Eski biçim bekleyen kayıtlar dahil.
2. 75. dosya: yetki, kilit sırası (kilitlenme olur mu), aynı numara farklı içerik, tekrar çalıştırma.
3. `bekleyen.ts`: iki liste arasında taşırken uygulama kapanırsa kayıp veya çift gönderim olur mu?
4. `tekSefer.ts`: hangi hata "belirsiz" sayılmalı, eksik var mı?
5. Eksik test ve bölüm 4'te yazılmamış sınır var mı?
