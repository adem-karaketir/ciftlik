# Platform dönüşümü – 1. aşama: tek hesap özeti

**Durum (23 Aralık 2026):** hazır, yerelde test edildi, Codex inceledi. **Canlıda çalıştırılmadı, ekranlara bağlanmadı.** Plan: [platform_plani.md](platform_plani.md).

## Ne eklendi?

| Parça | Yer | Görevi |
|---|---|---|
| `hesabim()` | `supabase/migrations/20270220000001_hesabim.sql` (83. dosya) | Giriş yapan kişinin bütün çiftlik ve kooperatif üyeliklerini, rolünü ve ürünlerini tek listede verir. Yalnız okur, yetki vermez |
| Okuyucu | `src/domain/hesap.ts`, `src/data/hesapKaynak.ts` | Cevabı sıkı denetler; tanımadığını uydurmaz. Birden çok işletme varsa **ilkini kendiliğinden seçmez** |
| Testler | `supabase/tests/hesabim_testleri.sql` (11), `src/domain/hesap.test.ts` (12) | Aşağıdaki prova |

Hiçbir tablo, sütun ya da eski işlev değişmedi. Geri alma: `drop function public.hesabim();`

## Geçiş provası (uydurma verilerle)

Yerel PostgreSQL 17.12'de, tek işlem içinde, sonunda geri alınarak:

- Listelenen açık üyelikler, bugünkü yetki işlevleriyle birebir aynı.
- Kendi çiftliğinin sahibi ve bir kooperatifin sütçüsü olan kişi yalnız **Farm ve Milk** görür. Kooperatif üyeliği kapanınca çiftliği etkilenmez.
- Kapatılmış üyelikte, başka açık üyelik yoksa, yalnız kooperatifin adı söylenir; numara ve rol sızmaz.
- Telefon, e-posta ve kişi numarası dönmez. Girişsiz çağrılamaz, başkasının numarasıyla sorulamaz.

## Bugünkü rol matrisi

Veritabanındaki geçerli satır güvenliği kurallarından çıkarıldı. "Görür" okuma, "yazar" ekleme ve değiştirmedir. Silme çoğu yerde yöneticiye, bazı yerlerde yalnız sahibe açıktır. Sunucu işlevleriyle yapılan işler (ör. süt günü, davet) ayrıca kendi denetimini yapar.

**Farm (çiftlik)**

| Konu | Sahip | Yönetici | Personel |
|---|---|---|---|
| Hayvan, süt, aşı, tartım, görev | görür, yazar | görür, yazar | görür; aşı, tartım, küpe yazar |
| Yem listesi, rasyon, fiyat | görür, yazar | görür, yazar | yalnız görür |
| Yem tüketimi ve fire | yazar | yazar | yazar |
| **Gelir-gider, kooperatif hesabı** | görür, yazar | görür, yazar | **göremez** |
| İşletme adı, üyeler | yazar | yalnız görür | yalnız görür |
| İşlem geçmişi | görür | göremez | göremez |

**Coop / Milk (kooperatif)**

| Konu | Yönetici | Sütçü (personel) |
|---|---|---|
| Üyeler | hepsini görür, yazar | yalnız kendi topladıklarını görür |
| Süt alımı | hepsini görür, düzeltir, siler | yalnız kendi üyelerininkini görür, ekler |
| Süt fiyatı, kalite ayarı, kooperatif ayarı | yazar | göremez |
| Yem fiyatı | yazar | görür |
| Güzergâh ve sefer | hepsini görür | yalnız kendininkini görür |

Bu matris 4. haftadaki tek izin işlevinin (`izin_var_mi`) başlangıç listesidir. Yeni işlev önce yalnız karşılaştırma yapar; fark çıkarsa bugünkü kural geçerlidir.

## Güvenlik taslakları (84 ve 85. dosyalar, canlıda ÇALIŞTIRILMADI)

Üyelik güvenliği (G1, G2, G3, G9) ve kooperatif yetkisinin kişiye bağlanması (G4) yazıldı ve yerelde sınandı: 85 dosya sıfırdan iki kez kuruldu, bütün SQL sınamaları geçti. Tablo, sütun ve kayıt değişmez.

**SQL dosyaları ve ayrıntılı anlatım bu depoda yoktur.** Depo herkese açıktır ve açıklar canlıda henüz kapanmamıştır. Dosyalar işletme sahibinin özel sayfasındadır; canlıya alındıktan ya da depo gizli yapıldıktan sonra buraya eklenir. 83. dosyanın sınaması da 85'e dayandığı için onlarla birliktedir.

## Ürün sınırı kodda korunuyor

`src/lib/mimari.test.ts` artık dört kuralı daha denetler:

1. Coop dosyaları çiftliğin iç dosyalarını kullanamaz.
2. İki ürünün buluştuğu dört köprü dosyası adıyla yazılıdır; liste gerçekle aynı olmak zorundadır.
3. Çiftlik ekranları Coop yönetim ekranlarını açamaz.
4. Ortak katman hiçbir ürüne bağlı olamaz. Bugün bilinen iki eski bağ vardır (`lib/bilgi.ts` → besin, `lib/hava.ts` → hayvan); testte adıyla durur, yenisi eklenemez.

Bunun için yanlış yerde duran üç ortak parça taşındı, davranışları değişmedi: arama (`src/lib/ara.ts`), fotoğraf düğmesi (`src/components/FotoDugmesi.tsx`), ürün fiyat kodu (`src/domain/fiyat.ts`).

## Sonraki adım (ayrı onay ister)

1. 5.1–5.5 yayını, 81 ve 82. dosyalar, yedek.
2. 83. dosya canlıda çalıştırılır; sonuç yalnız okunup bugünküyle karşılaştırılır.
3. 84 ve 85. dosyalar ayrı onayla çalıştırılır (G3 ve G4 bugün de gerekli).
4. Fark yoksa ürün listesi bu özetten okunur; işlev yoksa bugünkü yol sürer.
