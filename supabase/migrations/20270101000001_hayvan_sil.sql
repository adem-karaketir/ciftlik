-- =====================================================================
-- Agrovia – Sürüm 3.86: Hayvanı kalıcı silme yetkisi işletme sahibine ek olarak YÖNETİCİYE de verilir.
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run.
--
-- Uygulamada hayvan sayfasının en altındaki "Kalıcı olarak sil" (kutuya SİL yazılarak) yanlış veya iki kez
-- girilmiş hayvan içindir. Hayvanın süt, üreme, tedavi, aşı ve tartım kayıtları da silinir (temel şemadaki
-- "on delete cascade"); gelir-gider satırları kalır. Personel silemez. Silme denetim kaydına yazılır.
-- Bu dosya çalıştırılmadan önce yalnız işletme sahibi silebilir (temel şemadaki animals_sil kuralı).
-- =====================================================================
drop policy if exists animals_sil on public.animals;
create policy animals_sil on public.animals for delete to authenticated using (public.yonetici_mi(farm_id));
