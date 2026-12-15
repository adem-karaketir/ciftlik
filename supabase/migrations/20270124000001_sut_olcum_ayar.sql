-- 56. dosya (Sürüm 4.35): hayvan bazlı süt girişinde sağım sayısı ve haftalık ölçüm günü.
-- Tekrar çalıştırılabilir.
--  sagim_sayisi: 2 = sabah + akşam (varsayılan), 1 = günde tek sağım (kayıtlar 'tek' sağım olarak yazılır).
--  olcum_gunu : boş = her gün inek inek ölçülür; 0-6 = yalnız haftanın o günü (0 Pazar, 1 Pazartesi … 6 Cumartesi)
--               inek inek ölçülür, diğer günler günün toplamı girilir.
alter table public.farm_settings add column if not exists sagim_sayisi smallint not null default 2;
alter table public.farm_settings add column if not exists olcum_gunu smallint;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'farm_settings_sagim_sayisi_kontrol') then
    alter table public.farm_settings add constraint farm_settings_sagim_sayisi_kontrol check (sagim_sayisi in (1, 2));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'farm_settings_olcum_gunu_kontrol') then
    alter table public.farm_settings add constraint farm_settings_olcum_gunu_kontrol check (olcum_gunu is null or olcum_gunu between 0 and 6);
  end if;
end $$;

comment on column public.farm_settings.sagim_sayisi is 'Hayvan bazlı süt: 2 = sabah + akşam, 1 = günde tek sağım';
comment on column public.farm_settings.olcum_gunu is 'Hayvan bazlı süt: boş = her gün ölçüm; 0-6 = yalnız haftanın o günü inek inek ölçüm (0 Pazar)';
