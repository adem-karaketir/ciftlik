-- =====================================================================
-- Agrovia – Sürüm 3.32: Gelir-gider kayıtları (Prompt Bölüm 11)
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run.
--
-- * finance_entries: elle girilen gelir ve giderler (işçilik, elektrik, gübre satışı, destek/prim …).
--   Süt geliri (teslimat), yem gideri (yem alımı), kooperatif kesintisi, tohumlama/ilaç masrafı,
--   hayvan satış/kesim geliri ve alış fiyatı kendi kayıtlarından okunur; burada ikinci kez tutulmaz.
--   Yalnız sahip ve yönetici görür ve değiştirir (sınırlı personel göremez). Her değişiklik işlem geçmişine yazılır.
-- * animals.alis_fiyati, alis_tarihi: satın alınan hayvanın alış fiyatı ve tarihi (gider).
-- * animals.cikis_tutari: satış veya kesimde elde edilen tutar (gelir).
-- Uygulama bu dosya çalıştırılmadan da çalışır; gelir-gider ekleme ve tutar alanları "SQL eki gerekli" der.
-- =====================================================================

alter table public.animals add column if not exists alis_fiyati numeric(12,2);
alter table public.animals add column if not exists cikis_tutari numeric(12,2);
alter table public.animals add column if not exists alis_tarihi date;
alter table public.animals drop constraint if exists animals_alis_fiyati_pozitif;
alter table public.animals add constraint animals_alis_fiyati_pozitif check (alis_fiyati is null or alis_fiyati >= 0);
alter table public.animals drop constraint if exists animals_cikis_tutari_pozitif;
alter table public.animals add constraint animals_cikis_tutari_pozitif check (cikis_tutari is null or cikis_tutari >= 0);

create table if not exists public.finance_entries (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  tarih date not null check (tarih <= current_date + 1),
  tur text not null check (tur in ('gelir','gider')),
  kategori text not null check (length(trim(kategori)) between 1 and 60),
  tutar numeric(12,2) not null check (tutar > 0 and tutar < 100000000),
  aciklama text check (aciklama is null or length(aciklama) <= 500),
  animal_id uuid references public.animals(id) on delete set null,
  tedarikci text check (tedarikci is null or length(tedarikci) <= 120),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(), created_by uuid default auth.uid(),
  updated_at timestamptz, updated_by uuid
);
create index if not exists finance_entries_farm_tarih on public.finance_entries (farm_id, tarih desc);
create index if not exists finance_entries_animal on public.finance_entries (animal_id) where animal_id is not null;

-- Hayvan aynı işletmenin hayvanı olmalı; güncellemede değiştiren ve zaman yazılır
create or replace function public.gelir_gider_kontrol() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.animal_id is not null and not exists (select 1 from public.animals a where a.id = new.animal_id and a.farm_id = new.farm_id) then
    raise exception 'Seçilen hayvan bu işletmede kayıtlı değil.' using errcode = 'check_violation';
  end if;
  if tg_op = 'UPDATE' then
    new.updated_at := now(); new.updated_by := auth.uid();
    new.farm_id := old.farm_id; new.created_at := old.created_at; new.created_by := old.created_by;
  end if;
  return new;
end $$;
drop trigger if exists finance_entries_kontrol on public.finance_entries;
create trigger finance_entries_kontrol before insert or update on public.finance_entries for each row execute function public.gelir_gider_kontrol();

drop trigger if exists finance_entries_denetim on public.finance_entries;
create trigger finance_entries_denetim after insert or update or delete on public.finance_entries for each row execute function public.denetim_trg();

alter table public.finance_entries enable row level security;
drop policy if exists gg_sec on public.finance_entries;
drop policy if exists gg_ekle on public.finance_entries;
drop policy if exists gg_guncelle on public.finance_entries;
drop policy if exists gg_sil on public.finance_entries;
create policy gg_sec on public.finance_entries for select to authenticated using (public.yonetici_mi(farm_id));
create policy gg_ekle on public.finance_entries for insert to authenticated with check (public.yonetici_mi(farm_id));
create policy gg_guncelle on public.finance_entries for update to authenticated using (public.yonetici_mi(farm_id)) with check (public.yonetici_mi(farm_id));
create policy gg_sil on public.finance_entries for delete to authenticated using (public.yonetici_mi(farm_id));
grant select, insert, update, delete on public.finance_entries to authenticated;

notify pgrst, 'reload schema';
