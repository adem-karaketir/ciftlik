-- =====================================================================
-- Agrovia – Sürüm 3.59: Abonelik altyapısı (Prompt Bölüm 2.3, Aşama 3)
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run.
--
-- * plans: paketler (Deneme, Küçük ≤30 hayvan/2 kullanıcı, Orta ≤100/5, Büyük ≤300/10, Kurumsal, Kurucu). Fiyatlar sonra girilir.
-- * subscriptions: işletme başına tek satır (paket, durum deneme/aktif/iptal, bitiş, dönem). Kullanıcılar yalnız okur;
--   değişiklik yalnız platform yöneticisi fonksiyonlarıyla (ileride ödeme sağlayıcısının sunucu fonksiyonuyla) yapılır.
-- * subscription_events: abonelik/ödeme geçmişi (deneme başladı, paket değişti, ödeme alındı …).
-- * Yeni işletmeye 60 gün ücretsiz deneme otomatik açılır; bu dosya çalıştırıldığında mevcut işletmelere de bugünden 60 gün.
-- * Etkin durum: deneme (bitişe kadar) • aktif • gecikmede (aktif aboneliğin bitişinden sonra 7 gün ek süre) • sona_erdi.
--   sona_erdi: işletme SALT OKUNUR olur (kayıtlar görülür, Excel'e aktarılır; yeni kayıt/değişiklik/silme yapılamaz).
--   Veriler hiçbir durumda silinmez. Ayarlar ve kullanıcı yönetimi salt okunurda da açıktır.
-- * Paket sınırları sunucuda denetlenir: aktif hayvan sayısı (örnek hayvanlar hariç) ve aktif kullanıcı sayısı.
-- * platform_admins: platform yöneticileri (işletme verisini görmez; yalnız işletme adı, sayılar ve abonelik).
--   İlk yönetici SQL Editor'den platform_kurucu_ayarla('e-posta') ile atanır (bu fonksiyon uygulamadan çağrılamaz).
-- Uygulama bu dosya çalıştırılmadan da çalışır (abonelik bölümü "SQL eki gerekli" der, sınır uygulanmaz).
-- =====================================================================

create table if not exists public.plans (
  kod text primary key check (kod ~ '^[a-z_]{2,20}$'),
  ad text not null,
  hayvan_limit int check (hayvan_limit is null or hayvan_limit > 0),
  kullanici_limit int check (kullanici_limit is null or kullanici_limit > 0),
  aylik_fiyat numeric(10,2) check (aylik_fiyat is null or aylik_fiyat >= 0),
  yillik_fiyat numeric(10,2) check (yillik_fiyat is null or yillik_fiyat >= 0),
  aciklama text,
  satista boolean not null default true,
  sira int not null default 0
);
insert into public.plans (kod, ad, hayvan_limit, kullanici_limit, aciklama, satista, sira) values
  ('deneme', 'Deneme', null, null, '60 gün ücretsiz, tüm özellikler', false, 0),
  ('kucuk', 'Küçük', 30, 2, '30 hayvana kadar, 2 kullanıcı, tüm özellikler', true, 1),
  ('orta', 'Orta', 100, 5, '100 hayvana kadar, 5 kullanıcı, tüm özellikler', true, 2),
  ('buyuk', 'Büyük', 300, 10, '300 hayvana kadar, 10 kullanıcı, tüm özellikler, öncelikli destek', true, 3),
  ('kurumsal', 'Kurumsal', null, null, '300+ hayvan, birlik ve kooperatifler; teklif ile', true, 4),
  ('kurucu', 'Kurucu işletme', null, null, 'Süresiz ücretsiz', false, 9)
on conflict (kod) do update set ad = excluded.ad, hayvan_limit = excluded.hayvan_limit, kullanici_limit = excluded.kullanici_limit,
  aciklama = excluded.aciklama, satista = excluded.satista, sira = excluded.sira;

create table if not exists public.subscriptions (
  farm_id uuid primary key references public.farms(id) on delete cascade,
  plan_kod text not null references public.plans(kod),
  durum text not null default 'deneme' check (durum in ('deneme', 'aktif', 'iptal')),
  baslangic timestamptz not null default now(),
  bitis timestamptz,
  donem text check (donem is null or donem in ('aylik', 'yillik')),
  notlar text check (notlar is null or length(notlar) <= 500),
  updated_at timestamptz not null default now(), updated_by uuid
);

create table if not exists public.subscription_events (
  id bigint generated always as identity primary key,
  farm_id uuid not null references public.farms(id) on delete cascade,
  zaman timestamptz not null default now(),
  islem text not null,
  plan_kod text, durum text, bitis timestamptz,
  tutar numeric(12,2) check (tutar is null or tutar >= 0),
  notlar text,
  yapan uuid default auth.uid()
);
create index if not exists subscription_events_farm on public.subscription_events (farm_id, zaman desc);

create table if not exists public.platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Sürüm 5.8: 87. dosya bu işlevi iki adımlı girişle sıkılaştırır; bu dosya sonradan yeniden çalıştırılırsa o denetim geri alınmaz
do $kur$ begin
  if to_regprocedure('public.platform_hesabi_mi()') is null then
    create or replace function public.platform_yonetici_mi() returns boolean
    language sql stable security definer set search_path = public as $$
      select exists (select 1 from public.platform_admins where user_id = auth.uid())
    $$;
  end if;
end $kur$;

-- Etkin durum ve yazma izni
create or replace function public.abonelik_etkin(p_farm uuid, out durum text, out yazma boolean)
language plpgsql stable security definer set search_path = public as $$
declare s public.subscriptions;
begin
  select * into s from public.subscriptions where farm_id = p_farm;
  if not found or s.plan_kod = 'kurucu' then durum := 'aktif'; yazma := true; return; end if;
  if s.durum = 'deneme' then
    if s.bitis is null or s.bitis > now() then durum := 'deneme'; else durum := 'sona_erdi'; end if;
  elsif s.bitis is null or s.bitis > now() then durum := 'aktif';           -- iptal edilen abonelik, ödenmiş dönem bitene kadar sürer
  elsif s.durum = 'aktif' and s.bitis + interval '7 days' > now() then durum := 'gecikmede';
  else durum := 'sona_erdi';
  end if;
  yazma := durum <> 'sona_erdi';
end $$;

-- Uygulamanın okuduğu özet (üye olunan işletme için)
create or replace function public.abonelik_bilgisi(p_farm uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s public.subscriptions; p public.plans; e record; v_hayvan int; v_kul int;
begin
  if not public.uye_mi(p_farm) then raise exception 'Bu işletmeye erişiminiz yok.' using errcode = '42501'; end if;
  select * into s from public.subscriptions where farm_id = p_farm;
  select * into p from public.plans where kod = coalesce(s.plan_kod, 'deneme');
  select * into e from public.abonelik_etkin(p_farm);
  select count(*) into v_hayvan from public.animals where farm_id = p_farm and yasam = 'Aktif' and not is_demo;
  select count(*) into v_kul from public.farm_members where farm_id = p_farm and aktif;
  return jsonb_build_object('plan_kod', p.kod, 'plan_ad', p.ad, 'durum', e.durum, 'yazma', e.yazma, 'kayit_durum', s.durum,
    'baslangic', s.baslangic, 'bitis', s.bitis, 'donem', s.donem, 'hayvan_limit', p.hayvan_limit, 'kullanici_limit', p.kullanici_limit,
    'hayvan', v_hayvan, 'kullanici', v_kul, 'platform_yonetici', public.platform_yonetici_mi());
end $$;

-- Yeni işletmeye 60 gün deneme
create or replace function public.abonelik_deneme_ac() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.subscriptions (farm_id, plan_kod, durum, bitis) values (new.id, 'deneme', 'deneme', now() + interval '60 days')
  on conflict (farm_id) do nothing;
  insert into public.subscription_events (farm_id, islem, plan_kod, durum, bitis, yapan) values (new.id, 'Deneme başladı (60 gün)', 'deneme', 'deneme', now() + interval '60 days', null);
  return new;
end $$;
drop trigger if exists farms_abonelik on public.farms;
create trigger farms_abonelik after insert on public.farms for each row execute function public.abonelik_deneme_ac();

-- Mevcut işletmeler: bugünden 60 gün deneme
insert into public.subscription_events (farm_id, islem, plan_kod, durum, bitis, yapan)
select f.id, 'Deneme başladı (60 gün)', 'deneme', 'deneme', now() + interval '60 days', null
from public.farms f where not exists (select 1 from public.subscriptions s where s.farm_id = f.id);
insert into public.subscriptions (farm_id, plan_kod, durum, bitis)
select f.id, 'deneme', 'deneme', now() + interval '60 days' from public.farms f
on conflict (farm_id) do nothing;

-- Salt okunur: abonelik sona erince veri giren tablolarda ekleme/değiştirme/silme engellenir
create or replace function public.abonelik_yazma_kontrol() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_farm uuid := coalesce(new.farm_id, old.farm_id); e record;
begin
  if current_setting('agrovia.temizlik', true) = 'acik' then return coalesce(new, old); end if;
  select * into e from public.abonelik_etkin(v_farm);
  if not e.yazma then
    raise exception 'Abonelik süreniz doldu; hesabınız salt okunur. Kayıtlarınızı görebilir ve Excel''e aktarabilirsiniz. Yeni kayıt için Ayarlar › Abonelik''ten aboneliğinizi yenileyin.' using errcode = 'P0001';
  end if;
  return coalesce(new, old);
end $$;

do $$
declare t text;
begin
  foreach t in array array['animals','breeding_events','treatments','milk_days','milk_deliveries','cow_milk_records','coop_ledger','coop_month_close',
    'stock_movements','feeds','rations','price_entries','tasks','vaccinations','vaccine_types','finance_entries','weighings','ear_tag_history'] loop
    if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = t and column_name = 'farm_id') then
      execute format('drop trigger if exists %I on public.%I', t || '_abonelik', t);
      execute format('create trigger %I before insert or update or delete on public.%I for each row execute function public.abonelik_yazma_kontrol()', t || '_abonelik', t);
    end if;
  end loop;
end $$;

-- Paket sınırı: aktif hayvan (örnekler hariç)
create or replace function public.abonelik_hayvan_siniri() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_limit int; v_say int;
begin
  if new.yasam <> 'Aktif' or new.is_demo then return new; end if;
  if tg_op = 'UPDATE' and old.yasam = 'Aktif' and not old.is_demo then return new; end if;
  select p.hayvan_limit into v_limit from public.subscriptions s join public.plans p on p.kod = s.plan_kod where s.farm_id = new.farm_id;
  if v_limit is null then return new; end if;
  select count(*) into v_say from public.animals where farm_id = new.farm_id and yasam = 'Aktif' and not is_demo and id <> new.id;
  if v_say >= v_limit then
    raise exception 'Paketinizin hayvan sınırı doldu (% hayvan). Daha fazla hayvan için Ayarlar › Abonelik''ten paketinizi yükseltin.', v_limit using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists animals_paket_siniri on public.animals;
create trigger animals_paket_siniri before insert or update of yasam, is_demo on public.animals for each row execute function public.abonelik_hayvan_siniri();

-- Paket sınırı: aktif kullanıcı
create or replace function public.abonelik_kullanici_siniri() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_limit int; v_say int;
begin
  if not new.aktif then return new; end if;
  if tg_op = 'UPDATE' and old.aktif then return new; end if;
  select p.kullanici_limit into v_limit from public.subscriptions s join public.plans p on p.kod = s.plan_kod where s.farm_id = new.farm_id;
  if v_limit is null then return new; end if;
  select count(*) into v_say from public.farm_members where farm_id = new.farm_id and aktif and user_id <> new.user_id;
  if v_say >= v_limit then
    raise exception 'Paketinizin kullanıcı sınırı doldu (% kullanıcı). Daha fazla kullanıcı için Ayarlar › Abonelik''ten paketinizi yükseltin.', v_limit using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists farm_members_paket_siniri on public.farm_members;
create trigger farm_members_paket_siniri before insert or update of aktif on public.farm_members for each row execute function public.abonelik_kullanici_siniri();

-- Platform yöneticisi: işletme listesi (işletme verisi yok; yalnız ad, il, sahip, sayılar, abonelik)
create or replace function public.platform_isletmeler() returns table (
  farm_id uuid, ad text, il text, olusturma timestamptz, sahip_ad text, sahip_eposta text, hayvan bigint, kullanici bigint,
  plan_kod text, kayit_durum text, durum text, bitis timestamptz, donem text, notlar text, son_giris timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu ekran yalnız platform yöneticisi içindir.' using errcode = '42501'; end if;
  return query
  select f.id, f.ad, f.il, f.created_at,
    (select m.ad_soyad from public.farm_members m where m.farm_id = f.id and m.rol = 'sahip' order by m.created_at limit 1),
    (select u.email::text from public.farm_members m join auth.users u on u.id = m.user_id where m.farm_id = f.id and m.rol = 'sahip' order by m.created_at limit 1),
    (select count(*) from public.animals a where a.farm_id = f.id and a.yasam = 'Aktif' and not a.is_demo),
    (select count(*) from public.farm_members m where m.farm_id = f.id and m.aktif),
    s.plan_kod, s.durum, (public.abonelik_etkin(f.id)).durum, s.bitis, s.donem, s.notlar,
    (select max(u.last_sign_in_at) from public.farm_members m join auth.users u on u.id = m.user_id where m.farm_id = f.id)
  from public.farms f left join public.subscriptions s on s.farm_id = f.id
  order by f.created_at desc;
end $$;

-- Platform yöneticisi: abonelik değiştir (havale/EFT ile ödeme, paket değişikliği, süre uzatma, iptal)
create or replace function public.platform_abonelik_guncelle(p_farm uuid, p_plan text, p_durum text, p_bitis timestamptz,
  p_donem text default null, p_notlar text default null, p_tutar numeric default null, p_islem text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu işlem yalnız platform yöneticisi içindir.' using errcode = '42501'; end if;
  if not exists (select 1 from public.plans where kod = p_plan) then raise exception 'Paket bulunamadı.' using errcode = 'P0001'; end if;
  if p_durum not in ('deneme', 'aktif', 'iptal') then raise exception 'Geçersiz durum.' using errcode = 'P0001'; end if;
  if p_plan <> 'kurucu' and p_durum <> 'iptal' and p_bitis is null then raise exception 'Bitiş tarihi girin.' using errcode = 'P0001'; end if;
  insert into public.subscriptions (farm_id, plan_kod, durum, bitis, donem, notlar, updated_at, updated_by)
  values (p_farm, p_plan, p_durum, p_bitis, p_donem, nullif(trim(coalesce(p_notlar, '')), ''), now(), auth.uid())
  on conflict (farm_id) do update set plan_kod = excluded.plan_kod, durum = excluded.durum, bitis = excluded.bitis, donem = excluded.donem,
    notlar = excluded.notlar, updated_at = now(), updated_by = auth.uid();
  insert into public.subscription_events (farm_id, islem, plan_kod, durum, bitis, tutar, notlar)
  values (p_farm, coalesce(nullif(trim(p_islem), ''), 'Abonelik güncellendi'), p_plan, p_durum, p_bitis, p_tutar, nullif(trim(coalesce(p_notlar, '')), ''));
end $$;

-- İlk platform yöneticisini ve kurucu işletmeyi atar. YALNIZ SQL Editor'den çalıştırılır (uygulamadan çağrılamaz).
create or replace function public.platform_kurucu_ayarla(p_eposta text) returns text
language plpgsql security definer set search_path = public as $$
declare v_user uuid; v_n int;
begin
  select id into v_user from auth.users where lower(email) = lower(trim(p_eposta));
  if v_user is null then raise exception 'Bu e-postayla kullanıcı bulunamadı.'; end if;
  insert into public.platform_admins (user_id) values (v_user) on conflict do nothing;
  update public.subscriptions s set plan_kod = 'kurucu', durum = 'aktif', bitis = null, updated_at = now()
  where s.farm_id in (select farm_id from public.farm_members where user_id = v_user and rol = 'sahip');
  get diagnostics v_n = row_count;
  insert into public.subscription_events (farm_id, islem, plan_kod, durum, yapan)
  select farm_id, 'Kurucu işletme (süresiz ücretsiz)', 'kurucu', 'aktif', null from public.farm_members where user_id = v_user and rol = 'sahip';
  return 'Platform yöneticisi atandı; kurucu yapılan işletme sayısı: ' || v_n;
end $$;

-- Yetkiler
alter table public.plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.subscription_events enable row level security;
alter table public.platform_admins enable row level security;
drop policy if exists paket_sec on public.plans;
drop policy if exists abonelik_sec on public.subscriptions;
drop policy if exists abonelik_olay_sec on public.subscription_events;
create policy paket_sec on public.plans for select to anon, authenticated using (true);
create policy abonelik_sec on public.subscriptions for select to authenticated using (public.uye_mi(farm_id) or public.platform_yonetici_mi());
create policy abonelik_olay_sec on public.subscription_events for select to authenticated using (public.sahip_mi(farm_id) or public.platform_yonetici_mi());
grant select on public.plans to anon, authenticated;
grant select on public.subscriptions, public.subscription_events to authenticated;
revoke all on public.platform_admins from anon, authenticated;

revoke all on function public.platform_kurucu_ayarla(text) from public, anon, authenticated;
revoke all on function public.abonelik_bilgisi(uuid) from public, anon;
grant execute on function public.abonelik_bilgisi(uuid) to authenticated;
revoke all on function public.platform_isletmeler() from public, anon;
grant execute on function public.platform_isletmeler() to authenticated;
revoke all on function public.platform_abonelik_guncelle(uuid, text, text, timestamptz, text, text, numeric, text) from public, anon;
grant execute on function public.platform_abonelik_guncelle(uuid, text, text, timestamptz, text, text, numeric, text) to authenticated;
revoke all on function public.abonelik_etkin(uuid) from public, anon;
grant execute on function public.abonelik_etkin(uuid) to authenticated;

notify pgrst, 'reload schema';
