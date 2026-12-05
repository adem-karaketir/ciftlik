-- =====================================================================
-- Agrovia – Sürüm 3.30: Doğum ekranı (Prompt Bölüm 15.8)
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run.
--
-- * Üreme olaylarına "dogum_erteleme" eklenir: doğumu gelen hayvanda "Henüz doğmadı" seçilince
--   doğum uyarısı 1, 2 veya 3 gün ertelenir (sonuc sütununa gün sayısı yazılır). Hayvan gebe kalır.
-- Doğum, ölü doğum, ikiz/üçüz yavru ve anne kaybı mevcut tablolarla kaydedilir; bu dosya yalnız erteleme için gerekir.
-- Uygulama bu dosya çalıştırılmadan da çalışır; yalnız "Henüz doğmadı" ertelemesi "SQL eki gerekli" der.
-- =====================================================================

alter type public.ureme_olayi add value if not exists 'dogum_erteleme';

notify pgrst, 'reload schema';
