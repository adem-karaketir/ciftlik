-- =====================================================================
-- Agrovia – Sürüm 3.23: Ana panel düzeni kullanıcının hesabında saklanır
-- Tekrar çalıştırılabilir (if not exists). Supabase > SQL Editor'de bir kez Run.
--
-- Her kullanıcı (sahip, yönetici, personel) Ana Panel'deki kartların sırasını, sütununu ve
-- gizlenen kartları kendi düzeni olarak kaydeder; başka cihazda aynı düzen gelir.
-- user_preferences tablosunun mevcut kuralı (tercih_kendi) geçerlidir: herkes yalnız kendi satırını okur/yazar.
-- Bu dosya çalıştırılmadan önce düzen yalnız o cihazda (tarayıcıda) saklanır; uygulama bozulmaz.
-- =====================================================================

alter table public.user_preferences add column if not exists panel_duzen jsonb;

-- Biçim denetimi: nesne olmalı ve aşırı büyük olmamalı (kötüye kullanıma karşı)
alter table public.user_preferences drop constraint if exists user_preferences_panel_duzen_check;
alter table public.user_preferences add constraint user_preferences_panel_duzen_check
  check (panel_duzen is null or (jsonb_typeof(panel_duzen) = 'object' and pg_column_size(panel_duzen) < 8000));

-- Eski şemadaki tema listesi uygulamadaki temaları kapsamıyordu (vadi, panorama); satır eklenirken varsayılan kullanılır,
-- yine de ileride tema da hesaba yazılabilsin diye liste güncellenir.
alter table public.user_preferences drop constraint if exists user_preferences_tema_check;
alter table public.user_preferences add constraint user_preferences_tema_check
  check (tema in ('sistem','klasik','gece','gunes','dogal','vadi','panorama'));

notify pgrst, 'reload schema';
