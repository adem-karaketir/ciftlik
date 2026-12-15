-- 57. dosya (Sürüm 4.36): besi hedef (kesim) ağırlığı. Tekrar çalıştırılabilir.
--  besi_hedef_kg: boş = hedef yok; 50–2000 kg. Besi ekranında her hayvanın hedefe kalan günü bu değerle hesaplanır.
alter table public.farm_settings add column if not exists besi_hedef_kg numeric;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'farm_settings_besi_hedef_kontrol') then
    alter table public.farm_settings add constraint farm_settings_besi_hedef_kontrol check (besi_hedef_kg is null or besi_hedef_kg between 50 and 2000);
  end if;
end $$;
comment on column public.farm_settings.besi_hedef_kg is 'Besi hedef (kesim) ağırlığı, kg; boş = hedef yok';
