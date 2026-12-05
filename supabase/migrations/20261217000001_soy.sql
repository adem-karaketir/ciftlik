-- =====================================================================
-- Agrovia – Sürüm 3.28: Soy ağacı (Prompt Bölüm 8)
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run.
--
-- * animals.baba_id: baba işletmedeki bir erkek hayvansa ona bağlanır (anne_id gibi).
--   İşletme dışı anne/baba (ör. sperma adı) mevcut anne_metin / baba_metin sütunlarına yazılır.
-- * soy_kontrol tetikleyicisi: anne dişi, baba erkek olmalı; ikisi de aynı işletmeden ve
--   yavrudan önce doğmuş olmalı. Doğum tarihi şartı döngüsel bağlantıyı (kendi torununu anne
--   yapmak gibi) kendiliğinden engeller.
-- Uygulama bu dosya çalıştırılmadan da çalışır; yalnız babayı işletmedeki boğaya bağlamak
-- "SQL eki gerekli" der.
-- =====================================================================

alter table public.animals add column if not exists baba_id uuid references public.animals(id) on delete set null;
alter table public.animals drop constraint if exists animals_baba_kendisi;
alter table public.animals add constraint animals_baba_kendisi check (baba_id is null or baba_id <> id);
create index if not exists animals_anne_idx on public.animals (anne_id) where anne_id is not null;
create index if not exists animals_baba_idx on public.animals (baba_id) where baba_id is not null;

create or replace function public.soy_kontrol() returns trigger
language plpgsql security definer set search_path = public as $$
declare p record;
begin
  if new.anne_id is not null then
    select farm_id, cinsiyet, dogum_tarihi into p from public.animals where id = new.anne_id;
    if not found or p.farm_id <> new.farm_id then raise exception 'Anne bu işletmede kayıtlı değil.' using errcode = 'check_violation'; end if;
    if p.cinsiyet <> 'D' then raise exception 'Anne olarak dişi bir hayvan seçilmeli.' using errcode = 'check_violation'; end if;
    if p.dogum_tarihi >= new.dogum_tarihi then raise exception 'Anne, yavrudan önce doğmuş olmalı.' using errcode = 'check_violation'; end if;
  end if;
  if new.baba_id is not null then
    select farm_id, cinsiyet, dogum_tarihi into p from public.animals where id = new.baba_id;
    if not found or p.farm_id <> new.farm_id then raise exception 'Baba bu işletmede kayıtlı değil.' using errcode = 'check_violation'; end if;
    if p.cinsiyet <> 'E' then raise exception 'Baba olarak erkek bir hayvan seçilmeli.' using errcode = 'check_violation'; end if;
    if p.dogum_tarihi >= new.dogum_tarihi then raise exception 'Baba, yavrudan önce doğmuş olmalı.' using errcode = 'check_violation'; end if;
  end if;
  return new;
end $$;

drop trigger if exists soy_kontrol_trg on public.animals;
create trigger soy_kontrol_trg before insert or update of anne_id, baba_id, dogum_tarihi on public.animals
  for each row execute function public.soy_kontrol();

notify pgrst, 'reload schema';
