-- Agrovia 36. veritabanı dosyası (Sürüm 3.90) – kooperatifin yem fiyat listesi ve canlı ekranlar (Bölüm 43.5.13 adım 3'ün ilk kısmı).
--  1) kooperatif_yem_fiyatlari: kooperatifin sattığı yemler ve fiyatları. Kooperatif yetkilileri yazar; kooperatife bağlı
--     çiftliklerin üyeleri yalnız okur. Fiyat değişince önceki fiyat ve güncelleme zamanı kendiliğinden tutulur.
--  2) Kalemi "süt yemi / besi yemi / buzağı yemi" olarak işaretlenmiş TORBA fiyatı değişince, kooperatife bağlı her çiftliğin
--     fiyat listesine o günün fiyatı olarak yazılır (kaynak: kooperatif duyurusu). Kooperatif çiftliğin başka verisini görmez.
--  3) Canlı ekranlar: ilgili tablolar Supabase Realtime yayınına eklenir (satır güvenliği yine geçerlidir; herkes yalnız
--     görmeye yetkili olduğu değişikliği alır).
-- Tekrar çalıştırılabilir. 35. dosyadan sonra çalıştırılır.

create table if not exists public.kooperatif_yem_fiyatlari (
  id uuid primary key default gen_random_uuid(),
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  ad text not null check (length(trim(ad)) between 2 and 60),
  urun public.fiyat_urunu check (urun is null or urun in ('sut_yemi', 'besi_yemi', 'buzagi_yemi')),
  birim text not null default 'torba' check (birim in ('torba', 'kg', 'balya')),
  torba_kg numeric(5,1) check (torba_kg is null or torba_kg between 1 and 2000),
  fiyat numeric(12,2) not null check (fiyat > 0 and fiyat < 1000000),
  onceki_fiyat numeric(12,2),
  guncelleme timestamptz not null default now(),
  guncelleyen text,
  sira int not null default 0,
  aktif boolean not null default true,
  olusturma timestamptz not null default now()
);
create unique index if not exists kooperatif_yem_urun_tek on public.kooperatif_yem_fiyatlari (kooperatif_id, urun) where urun is not null;
create index if not exists kooperatif_yem_koop on public.kooperatif_yem_fiyatlari (kooperatif_id);

alter table public.kooperatif_yem_fiyatlari enable row level security;
revoke all on public.kooperatif_yem_fiyatlari from anon;
grant select, insert, update, delete on public.kooperatif_yem_fiyatlari to authenticated;

-- Çiftlik bu kooperatife bağlı mı ve kullanıcı o çiftliğin üyesi mi
create or replace function public.kooperatif_ciftcisi_mi(p_koop uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.kooperatif_uyeleri u where u.kooperatif_id = p_koop and u.farm_id is not null and public.uye_mi(u.farm_id))
$$;
revoke all on function public.kooperatif_ciftcisi_mi(uuid) from public, anon;
grant execute on function public.kooperatif_ciftcisi_mi(uuid) to authenticated;

drop policy if exists koop_yem_sec on public.kooperatif_yem_fiyatlari;
create policy koop_yem_sec on public.kooperatif_yem_fiyatlari for select to authenticated
  using (public.kooperatif_yetkili_mi(kooperatif_id) or public.kooperatif_ciftcisi_mi(kooperatif_id));
drop policy if exists koop_yem_yaz on public.kooperatif_yem_fiyatlari;
create policy koop_yem_yaz on public.kooperatif_yem_fiyatlari for insert to authenticated with check (public.kooperatif_yetkili_mi(kooperatif_id));
drop policy if exists koop_yem_guncelle on public.kooperatif_yem_fiyatlari;
create policy koop_yem_guncelle on public.kooperatif_yem_fiyatlari for update to authenticated
  using (public.kooperatif_yetkili_mi(kooperatif_id)) with check (public.kooperatif_yetkili_mi(kooperatif_id));
drop policy if exists koop_yem_sil on public.kooperatif_yem_fiyatlari;
create policy koop_yem_sil on public.kooperatif_yem_fiyatlari for delete to authenticated using (public.kooperatif_yetkili_mi(kooperatif_id));

-- Fiyat değişince önceki fiyat, zaman ve yapan kendiliğinden yazılır
create or replace function public._koop_yem_once() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.ad := trim(new.ad);
  if tg_op = 'INSERT' then
    new.onceki_fiyat := null; new.guncelleme := now();
    new.guncelleyen := coalesce((select email from auth.users where id = auth.uid()), new.guncelleyen);
  elsif new.fiyat is distinct from old.fiyat then
    new.onceki_fiyat := old.fiyat; new.guncelleme := now();
    new.guncelleyen := coalesce((select email from auth.users where id = auth.uid()), new.guncelleyen);
  else
    new.onceki_fiyat := old.onceki_fiyat; new.guncelleme := old.guncelleme; new.guncelleyen := old.guncelleyen;
  end if;
  new.kooperatif_id := coalesce(old.kooperatif_id, new.kooperatif_id);
  return new;
end $$;
drop trigger if exists kooperatif_yem_once on public.kooperatif_yem_fiyatlari;
create trigger kooperatif_yem_once before insert or update on public.kooperatif_yem_fiyatlari
  for each row execute function public._koop_yem_once();
revoke all on function public._koop_yem_once() from public, anon, authenticated;

-- Yem türüne bağlı torba fiyatı bağlı çiftliklerin fiyat listesine yazılır (o güne ait kooperatif kaydı varsa güncellenir)
create or replace function public._koop_yem_ciftlige() returns trigger
language plpgsql security definer set search_path = public as $$
declare f record; v_bugun date := public._tr_bugun(); v_ad text;
begin
  if new.urun is null or not new.aktif or new.birim <> 'torba' then return null; end if;
  if tg_op = 'UPDATE' and new.fiyat = old.fiyat and new.urun is not distinct from old.urun and new.torba_kg is not distinct from old.torba_kg
     and new.aktif = old.aktif and new.birim = old.birim then return null; end if;
  select ad into v_ad from public.kooperatifler where id = new.kooperatif_id;
  for f in select distinct farm_id from public.kooperatif_uyeleri where kooperatif_id = new.kooperatif_id and farm_id is not null loop
    begin
      delete from public.price_entries where farm_id = f.farm_id and urun = new.urun and gecerlilik = v_bugun and kaynak = 'kooperatif_duyurusu';
      insert into public.price_entries (farm_id, urun, torba_kg, fiyat, gecerlilik, kaynak, aciklama, created_by)
        values (f.farm_id, new.urun, coalesce(new.torba_kg, 50), new.fiyat, v_bugun, 'kooperatif_duyurusu', left(coalesce(v_ad, 'Kooperatif') || ' – ' || new.ad, 200), null);
    exception when others then null; -- çiftliğin aboneliği salt okunursa vb. o çiftlik atlanır; kooperatifin kaydı bozulmaz
    end;
  end loop;
  return null;
end $$;
revoke all on function public._koop_yem_ciftlige() from public, anon, authenticated;
drop trigger if exists kooperatif_yem_ciftlige on public.kooperatif_yem_fiyatlari;
create trigger kooperatif_yem_ciftlige after insert or update on public.kooperatif_yem_fiyatlari
  for each row execute function public._koop_yem_ciftlige();

-- Canlı ekranlar: Realtime yayınına ekle (yayın yoksa – yerel deneme – atlanır)
do $$
declare t text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then return; end if;
  foreach t in array array['kooperatif_yem_fiyatlari', 'kooperatif_sut', 'kooperatif_itirazlar', 'kooperatif_ayri_sut', 'kooperatif_uyeleri',
                           'milk_deliveries', 'milk_days', 'coop_ledger', 'price_entries', 'animals', 'treatments', 'tasks'] loop
    if to_regclass('public.' || t) is not null and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
