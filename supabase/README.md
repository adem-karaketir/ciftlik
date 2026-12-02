# Agrovia veritabanı (Supabase)

| Dosya | Ne yapar |
|---|---|
| `migrations/20261202000001_temel_sema.sql` | Tablolar, işletme bazlı güvenlik kuralları (RLS), denetim kaydı, kooperatif karnesi fonksiyonu |
| `seed/demo.sql` | Örnek veriler (tümü `is_demo = true`). `npm run seed:demo` ile yeniden üretilir |
| `sahip-ekle.sql` | İşletme sahibi hesabını örnek işletmeye bağlar |
| `tests/rls_testleri.sql` | 15 güvenlik ve iş kuralı testi; her şeyi geri alır, veri bırakmaz |
| `tests/_yerel_supabase_taklidi.sql` | Yalnız yerel PostgreSQL testi için; **Supabase'te çalıştırılmaz** |

## Kurulum sırası (Supabase > SQL Editor)
1. `migrations/20261202000001_temel_sema.sql` → Run
2. `seed/demo.sql` → Run
3. Authentication > Users > Add user > **Send invitation** (işletme sahibinin e-postası)
4. `sahip-ekle.sql` (e-postayı değiştirerek) → Run
5. `tests/rls_testleri.sql` → Run → 15 satırın hepsi "geçti" olmalı

## Giriş ayarları (Authentication)
- **Sign In / Providers:** "Allow new users to sign up" **kapalı** (dışarıdan kayıt yok, Bölüm 39.2)
- **URL Configuration:** Site URL `https://ciftlik-eta.vercel.app`; Redirect URLs'e `https://ciftlik-eta.vercel.app/**`

## Yerel test
```bash
createdb agrovia_test
psql -d agrovia_test -f supabase/tests/_yerel_supabase_taklidi.sql -f supabase/migrations/20261202000001_temel_sema.sql
psql -d agrovia_test -f supabase/seed/demo.sql
psql -d agrovia_test -f supabase/tests/rls_testleri.sql
```
