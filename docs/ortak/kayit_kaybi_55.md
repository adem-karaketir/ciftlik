# Sürüm 5.5 – 5.4 incelemesinin düzeltmeleri

> **Güncelleme (24 Aralık 2026):** işletme sahibinin onayıyla 5.1–5.5 birlikte yayınlandı; 81. ve 82. dosyalar canlıda çalıştırıldı ve doğrulandı. Aşağıdaki durum satırı yazıldığı güne aittir.

Codex üç turda inceledi. Karşılaştırma tabanı `b8be296` (Sürüm 5.4). **Durum:** hazır, test edildi, canlıda ve main'de değil. Yalnız önyüz; yeni veritabanı dosyası yok, 81 ve 82 aynı. Son karar: **yayın engeli yok**.

## Bulgular ve düzeltme

| Bulgu | Düzeltme |
|---|---|
| Bir sekme tarayıcı kilidine (Web Locks), kilidi alamayan öteki IndexedDB'ye bakabiliyordu; ikisi de "bizde" diyordu | Karar her zaman tek yerde: IndexedDB. Tarayıcı kilidi yalnız ektir, tek başına yetki vermez (`src/lib/sahiplik.ts`) |
| Dondurulan sekmenin sahipliği 2 dakikada düşüyor, uyanınca yine de gönderiyordu | Süre, bir isteğin en uzun süresi (10 dk) + uzatma aralığı (20 sn) + pay (1 dk). Yazmadan hemen önce sahiplik yeniden sorulur |
| Önceki turda süre son uzatmadan sayıldığı için 9 dk 50 sn donma hâlâ çift gönderebiliyordu | Uzatma aralığı ve pay süreye eklendi; deney teste çevrildi |
| Sahiplik alınamadığında kayıt telefonda sıkışabiliyordu | Artan aralıkla yeniden denenir (15 sn → 5 dk). Kilit deposu hiç açılmıyorsa kullanıcıya sorulur: "Başka pencere yok, gönder" |
| "Sunucuya yazılmamıştır" sözü kanıtsızdı | Yazı "yazıldığı doğrulanamadı" oldu |

**5.4 raporunda düzeltme:** o raporda "sahiplik kurulamıyorsa kayıt gönderilmez ve silinmez" yazıyordu; 5.4 kodu bu durumda siliyordu. Söz 5.5 ile doğru oldu.

## Testler

- `src/data/kayitKaybi9.test.ts` (yeni, 19 test). vitest 113 dosya / 2711 test, `tsc`, `eslint` temiz; döngüsel bağımlılık yok.
- Veritabanı sınaması (PostgreSQL 17.12): 82 dosya iki kez kuruldu, 39/39 SQL testi, üç eşzamanlılık betiği, yedekten dönüş geçti.
- Son kodla: `ikisekme` 16/16, gerçek PostgreSQL ile 8/8, `cevrimdisi` 9/9, `csp` 5/5, `site` 13/13. Tarayıcı testlerinin tamamı (89 dosya) süre payı eklenmeden önceki kodla koşuldu: 88'i ilk seferde, `hayvanyem` ağır yükte zaman aşımından sonra tek başına üç kez geçti.
- Codex'in bağımsız deneyleri: 10/10; toplam 37/37.

## Bilinen sınırlar

- Son denetimden sonra, istek yola çıkarken 10 dakikadan uzun donan sekme (tarayıcı kilidi varsa 1 gün). Tam çözüm sunucuda istek numarası ister (veritabanı değişikliği).
- Kapanan sekmenin kaydı, tarayıcı kilidi yoksa yaklaşık 11 dakika bekleyebilir.
- Açık kalmış 5.0 sekmesi bu kuralı bilmez. Aynı değer sunucuda birleştirildiği için ikinci kez eklenmez.
- Gerçek iPhone'da ve canlı veritabanında denenmedi. Donma sahte saatle sınandı.
