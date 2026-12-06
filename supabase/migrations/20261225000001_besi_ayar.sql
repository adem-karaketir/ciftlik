-- =====================================================================
-- Agrovia – Sürüm 3.58: Besi takibi gelişmiş ayarlarda aç/kapa (Prompt Bölüm 16, 25.1)
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run.
--
-- * farm_settings.besi_acik: Besi ekranı, hayvan sayfasındaki Tartım düğmesi ve kartı görünsün mü.
--   Varsayılan kapalı (işletme sahibinin kararı). Yalnız sahip/yönetici değiştirir (mevcut farm_settings yetkisi).
--   Kapatmak tartım kayıtlarını silmez; yeniden açınca hepsi görünür.
-- Uygulama bu dosya çalıştırılmadan da çalışır; besi kapalı görünür, Ayarlar "SQL eki gerekli" der.
-- =====================================================================

alter table public.farm_settings add column if not exists besi_acik boolean not null default false;

notify pgrst, 'reload schema';
