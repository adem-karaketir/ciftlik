# E-posta servisini bağlama (pilot öncesi)

**Neden:** Hesap onayı, davet ve "şifremi unuttum" e-postaları şu an büyük olasılıkla Supabase'in deneme servisinden gidiyor. O servis yalnız proje ekibinin adreslerine gönderir; dışarıdan bir çiftçi onay e-postası alamaz, hesabını açamaz. 24 Aralık 2026'da bakıldı: agrovia.com.tr için hiç e-posta kaydı (MX, SPF, DKIM) yok. İşletme sahibi Supabase ekranına baktı: "Enable custom SMTP" kapalı (1. adım tamam, 2. adımdan devam edilir).

**Öneri:** Resend. Ücretsiz planı günde 100, ayda 3.000 e-posta; pilot için yeterli. Alan adımız Vercel'de yönetildiği için kayıtları kendisi ekleyebilir. Ücretli plana geçiş yok.

**Kural:** Şifre ve gizli anahtar sohbete, belgeye veya depoya yazılmaz. Yalnız ilgili sitenin kendi kutusuna yapıştırılır.

1. **Şu anki durumu gör.** Supabase › Agrovia projesi › Authentication › Emails › SMTP Settings. "Enable custom SMTP" kapalıysa devam edin.
2. **Hesap aç.** resend.com › Sign up. İki adımlı girişi açın.
3. **Alan adını ekle.** Resend › Domains › Add Domain › `bildirim.agrovia.com.tr`, bölge olarak Avrupa (İrlanda). "Auto Configure" düğmesine basıp Vercel hesabınızla izin verin. Durum "Verified" olana kadar bekleyin (genellikle 5–10 dakika).
4. **Anahtar oluştur.** Resend › API Keys › Create. Yetki: yalnız gönderme ("Sending access"), alan adı: `bildirim.agrovia.com.tr`. Anahtar bir kez görünür; kopyalayın.
5. **Supabase'e yaz.** 1. adımdaki ekranda "Enable custom SMTP" açılır:
   - Sender email: `hesap@bildirim.agrovia.com.tr` • Sender name: `Agrovia`
   - Host: `smtp.resend.com` • Port: `465` • Username: `resend` • Password: 4. adımdaki anahtar › Save
6. **Sınır.** Authentication › Rate Limits: kaydedince saatte 30 e-posta olur; pilot için yeterli.
7. **Dene.** Ekipte olmayan, size ait başka bir adresle "Şifremi unuttum" veya yeni kayıt deneyin. E-posta gelen kutusuna düşüyor mu, spam'e mi gidiyor, düğme app.agrovia.com.tr'yi açıyor mu bakın.

**Geri dönüş:** "Enable custom SMTP" kapatılır; eski durum geri gelir. Uygulama kodu değişmez.

**Unutulmasın:** Resend yeni bir hizmet sağlayıcıdır; e-posta adresleri ona gider. Bağlanınca KVKK metninin "Kimlere aktarılır" bölümüne eklenir (Claude). `destek@agrovia.com.tr` posta kutusu ayrı iştir; bu adımlar e-posta **almayı** açmaz.

Kaynaklar: supabase.com/docs/guides/auth/auth-smtp, resend.com/docs/send-with-supabase-smtp, resend.com/docs/knowledge-base/vercel, resend.com/docs/knowledge-base/account-quotas-and-limits
