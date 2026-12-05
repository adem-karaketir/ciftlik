-- =====================================================================
-- Agrovia – Sürüm 3.38: Kişisel görünüm tercihleri kullanıcının hesabında saklanır
-- Tekrar çalıştırılabilir (if not exists). Supabase > SQL Editor'de bir kez Run.
--
-- Her kullanıcı (sahip, yönetici, personel) temasını, yazı boyutunu ve gebelik çubuğu görünümünü
-- kendisi seçer; seçim hesabına yazılır ve başka cihazda da aynı gelir. Başka kullanıcıları etkilemez.
-- user_preferences tablosunun mevcut kuralı (tercih_kendi) geçerlidir: herkes yalnız kendi satırını okur/yazar.
-- Bu dosya çalıştırılmadan önce seçimler o cihazda, kullanıcıya özel saklanır; uygulama bozulmaz.
-- =====================================================================

alter table public.user_preferences add column if not exists gorunum jsonb;

-- Biçim denetimi: nesne olmalı ve küçük olmalı (kötüye kullanıma karşı)
alter table public.user_preferences drop constraint if exists user_preferences_gorunum_check;
alter table public.user_preferences add constraint user_preferences_gorunum_check
  check (gorunum is null or (jsonb_typeof(gorunum) = 'object' and pg_column_size(gorunum) < 2000));

notify pgrst, 'reload schema';
