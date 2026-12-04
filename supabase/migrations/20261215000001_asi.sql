-- =====================================================================
-- Agrovia – Sürüm 3.24: Aşı türleri ve aşı kayıtları (Prompt Bölüm 12)
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run.
--
-- * vaccine_types: işletmenin aşı listesi (şap, brusella, LSD ...), tekrar aralığı (gün), varsayılan hatırlatma.
--   Listeyi yalnız sahip/yönetici değiştirir; herkes görür.
-- * vaccinations: hayvan bazlı aşı kaydı (tarih, doz, seri/lot, uygulayan, sonraki tarih). Toplu aşıda her hayvana ayrı satır.
--   Tüm üyeler ekler/düzeltir (sahada personel yapar); silmeyi yalnız sahip yapar. Her değişiklik denetim kaydına yazılır.
-- Uygulama bu dosya çalıştırılmadan da çalışır; Aşı ve ilaç sayfası "SQL eki gerekli" der.
-- =====================================================================

create table if not exists public.vaccine_types (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  ad text not null check (length(trim(ad)) between 1 and 80),
  tekrar_gun int check (tekrar_gun is null or tekrar_gun between 1 and 1825),   -- null: tek sefer
  hatirlatma_gun int not null default 7 check (hatirlatma_gun between 0 and 60),
  kimlere text not null default 'hepsi' check (kimlere in ('hepsi', 'inek_duve', 'buzagi', 'disi')),
  notlar text,
  aktif boolean not null default true,
  created_at timestamptz not null default now(), created_by uuid default auth.uid(),
  unique (farm_id, ad)
);

create table if not exists public.vaccinations (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  animal_id uuid not null references public.animals(id) on delete cascade,
  vaccine_type_id uuid references public.vaccine_types(id) on delete set null,
  asi_adi text not null check (length(trim(asi_adi)) between 1 and 80),
  tarih date not null check (tarih <= public.bugun_tr()),
  doz text, lot text, uygulayan text,
  sonraki_tarih date check (sonraki_tarih is null or sonraki_tarih > tarih),
  notlar text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(), created_by uuid default auth.uid()
);
-- Aynı aşı büyük/küçük harf farkıyla iki kez eklenmesin
create unique index if not exists vaccine_types_ad_tekil on public.vaccine_types (farm_id, lower(trim(ad)));
create index if not exists vaccinations_farm_tarih on public.vaccinations (farm_id, tarih desc);
create index if not exists vaccinations_hayvan on public.vaccinations (animal_id, tarih desc);

alter table public.vaccine_types enable row level security;
alter table public.vaccinations enable row level security;
drop policy if exists asi_tur_sec on public.vaccine_types;
drop policy if exists asi_tur_yaz on public.vaccine_types;
drop policy if exists asi_sec on public.vaccinations;
drop policy if exists asi_ekle on public.vaccinations;
drop policy if exists asi_guncelle on public.vaccinations;
drop policy if exists asi_sil on public.vaccinations;
create policy asi_tur_sec on public.vaccine_types for select to authenticated using (public.uye_mi(farm_id));
create policy asi_tur_yaz on public.vaccine_types for all to authenticated using (public.yonetici_mi(farm_id)) with check (public.yonetici_mi(farm_id));
create policy asi_sec on public.vaccinations for select to authenticated using (public.uye_mi(farm_id));
create policy asi_ekle on public.vaccinations for insert to authenticated
  with check (public.uye_mi(farm_id) and exists (select 1 from public.animals a where a.id = animal_id and a.farm_id = vaccinations.farm_id));
create policy asi_guncelle on public.vaccinations for update to authenticated using (public.uye_mi(farm_id)) with check (public.uye_mi(farm_id));
create policy asi_sil on public.vaccinations for delete to authenticated using (public.sahip_mi(farm_id));
grant select, insert, update, delete on public.vaccine_types, public.vaccinations to authenticated;

drop trigger if exists vaccine_types_denetim on public.vaccine_types;
create trigger vaccine_types_denetim after insert or update or delete on public.vaccine_types for each row execute function public.denetim_trg();
drop trigger if exists vaccinations_denetim on public.vaccinations;
create trigger vaccinations_denetim after insert or update or delete on public.vaccinations for each row execute function public.denetim_trg();

notify pgrst, 'reload schema';
