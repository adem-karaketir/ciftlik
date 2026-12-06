-- =====================================================================
-- Agrovia – Sürüm 3.57: Besi ve tartım (Prompt Bölüm 16, 28)
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run.
--
-- * weighings: hayvanın tarihli canlı ağırlık ölçümleri. Bir hayvana aynı gün tek ölçüm (ikinci giriş öncekini günceller).
--   yontem: 'tarti' (kantar/baskül: gerçek tartım) veya 'serit' (şerit metre: tahmini ağırlık).
--   Günlük canlı ağırlık artışı uygulamada yalnız gerçek tartımlardan hesaplanır.
--   Tüm üyeler ekler/düzeltir (sahada personel tartar); silmeyi sahip ve yönetici yapar. Her değişiklik işlem geçmişine yazılır.
-- * farm_settings.karkas_randiman: tahmini değer için karkas randımanı (%; varsayılan 58).
-- Uygulama bu dosya çalıştırılmadan da çalışır; Besi sayfası "SQL eki gerekli" der.
-- =====================================================================

create table if not exists public.weighings (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  animal_id uuid not null references public.animals(id) on delete cascade,
  tarih date not null check (tarih <= public.bugun_tr()),
  kg numeric(6,1) not null check (kg > 0 and kg <= 2000),
  yontem text not null default 'tarti' check (yontem in ('tarti', 'serit')),
  notlar text check (notlar is null or length(notlar) <= 300),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(), created_by uuid default auth.uid(),
  updated_at timestamptz, updated_by uuid,
  unique (animal_id, tarih)
);
create index if not exists weighings_farm_tarih on public.weighings (farm_id, tarih desc);

-- Hayvan aynı işletmenin hayvanı olmalı; güncellemede değiştiren ve zaman yazılır
create or replace function public.tartim_kontrol() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.animals a where a.id = new.animal_id and a.farm_id = new.farm_id) then
    raise exception 'Seçilen hayvan bu işletmede kayıtlı değil.' using errcode = 'check_violation';
  end if;
  if tg_op = 'UPDATE' then
    new.updated_at := now(); new.updated_by := auth.uid();
    new.farm_id := old.farm_id; new.animal_id := old.animal_id; new.created_at := old.created_at; new.created_by := old.created_by;
  end if;
  return new;
end $$;
drop trigger if exists weighings_kontrol on public.weighings;
create trigger weighings_kontrol before insert or update on public.weighings for each row execute function public.tartim_kontrol();

drop trigger if exists weighings_denetim on public.weighings;
create trigger weighings_denetim after insert or update or delete on public.weighings for each row execute function public.denetim_trg();

alter table public.weighings enable row level security;
drop policy if exists tartim_sec on public.weighings;
drop policy if exists tartim_ekle on public.weighings;
drop policy if exists tartim_guncelle on public.weighings;
drop policy if exists tartim_sil on public.weighings;
create policy tartim_sec on public.weighings for select to authenticated using (public.uye_mi(farm_id));
create policy tartim_ekle on public.weighings for insert to authenticated with check (public.uye_mi(farm_id));
create policy tartim_guncelle on public.weighings for update to authenticated using (public.uye_mi(farm_id)) with check (public.uye_mi(farm_id));
create policy tartim_sil on public.weighings for delete to authenticated using (public.yonetici_mi(farm_id));
grant select, insert, update, delete on public.weighings to authenticated;

alter table public.farm_settings add column if not exists karkas_randiman numeric(4,1) not null default 58;
alter table public.farm_settings drop constraint if exists farm_settings_karkas_randiman_aralik;
alter table public.farm_settings add constraint farm_settings_karkas_randiman_aralik check (karkas_randiman between 40 and 75);

notify pgrst, 'reload schema';
