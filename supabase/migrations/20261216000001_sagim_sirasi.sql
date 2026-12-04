-- =====================================================================
-- Agrovia – Sürüm 3.26: Sağım sırası (Prompt Bölüm 25.2)
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run.
--
-- * farm_settings.sagim_sirasi: hayvan bazlı süt girişinde ineklerin sağımhanedeki sırası (hayvan id'lerinden oluşan liste).
--   Listede olmayan (yeni) inekler sonda küpe sırasıyla gelir. Yalnız sahip/yönetici değiştirir (farm_settings yetkileri geçerli).
-- Uygulama bu dosya çalıştırılmadan da çalışır; sıra küpe numarasına göre kalır.
-- =====================================================================

alter table public.farm_settings add column if not exists sagim_sirasi jsonb not null default '[]'::jsonb;
alter table public.farm_settings drop constraint if exists farm_settings_sagim_sirasi_dizi;
alter table public.farm_settings add constraint farm_settings_sagim_sirasi_dizi
  check (jsonb_typeof(sagim_sirasi) = 'array' and jsonb_array_length(sagim_sirasi) <= 2000);

notify pgrst, 'reload schema';
