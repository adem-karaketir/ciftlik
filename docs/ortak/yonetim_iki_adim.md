# Yönetim paneline iki adımlı giriş (Sürüm 5.8)

Panel, şifreden sonra telefondaki uygulamanın verdiği 6 haneli kodu ister. Ücretsizdir (Supabase'in kendi özelliği). Çiftçi, personel ve kooperatif girişleri değişmez.

**Kurulum (işletme sahibi, bir kez):** bilgisayarda Yönetim › Ayarlar › İki adımlı giriş › "Telefonumu eşleştir" › kareyi iPhone kamerasıyla okut › Parolalar uygulamasına ekle › çıkan 6 rakamı yaz. Sonra ikinci bir cihaz daha eşleştir.

**Bilinmesi gerekenler**
- Kod girilince, aynı hesabın kod girilmemiş diğer cihazlardaki oturumu kapanır (Supabase'in kuralı). Oralarda yeniden giriş yapılır; kayıtlar silinmez.
- Kod, oturum kapanana kadar o cihazda bir kez istenir.
- Kilit veritabanındadır (87. dosya, `platform_yonetici_mi`). Telefon eşleştirilmemişse eski düzen sürer.
- Sahibin kendi çiftliği ve oradaki Agrovia AI kod istemez.

**Bütün eşleştirilmiş cihazlar kaybolursa:** Supabase hesabına girilir, SQL Editor'de çalıştırılır (e-posta yerine kendi adresi yazılır). Panel yeniden yalnız şifreyle açılır; hemen yeni telefon eşleştirilir.

```sql
delete from auth.mfa_factors where user_id = (select id from auth.users where email = 'e-posta');
```

Bu yüzden Supabase hesabının kendisinde de iki adımlı giriş açık olmalıdır.
