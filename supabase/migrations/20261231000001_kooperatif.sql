-- =====================================================================
-- Agrovia – Sürüm 3.75: Kooperatif paneli (1. aşama)
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run.
-- ÖNCE 20261226000001_abonelik.sql çalıştırılmış olmalı (platform_yonetici_mi).
--
-- * Kooperatifi platform yöneticisi açar ve yöneticisinin e-postasını yazar (Yönetim > Kooperatifler).
-- * O e-postayla "Hesap oluşturun" ile hesap açan ve e-postasını ONAYLAYAN kişi giriş yapınca
--   kooperatif paneli açılır (kooperatif_bilgisi). E-postası onaylanmamış hesap kooperatife giremez.
-- * Kooperatif yetkilisi yalnız KENDİ kooperatifinin üyelerini ve süt alım kayıtlarını görür/yazar.
--   Çiftçilerin kendi kayıtlarına (hayvan, süt, para) bu dosya hiçbir erişim vermez.
-- * Üyenin Agrovia'daki çiftliğine bağlanması (davet kodu) ve sütün karnesine düşmesi sonraki aşamadadır;
--   davet kodu ve farm_id sütunu şimdiden hazırdır.
-- Uygulama bu dosya çalıştırılmadan da çalışır (kooperatif yönlendirmesi yapılmaz, Yönetim'de "SQL eki gerekli" yazar).
-- =====================================================================

create table if not exists public.kooperatifler (
  id uuid primary key default gen_random_uuid(),
  ad text not null check (length(trim(ad)) between 3 and 120),
  il text not null default '' check (length(il) <= 40),
  ilce text not null default '' check (length(ilce) <= 40),
  aktif boolean not null default true,
  olusturma timestamptz not null default now()
);

create table if not exists public.kooperatif_yetkilileri (
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  eposta text not null check (eposta = lower(trim(eposta)) and eposta like '%_@_%._%'),
  rol text not null default 'yonetici' check (rol in ('yonetici', 'personel')),
  user_id uuid references auth.users(id) on delete set null,
  olusturma timestamptz not null default now(),
  primary key (kooperatif_id, eposta)
);
create index if not exists kooperatif_yetkilileri_eposta on public.kooperatif_yetkilileri (eposta);

-- Karışmayan harf/rakamlarla davet kodu (ör. K7M-4PX)
create or replace function public._koop_davet_kodu_bicim() returns text language sql volatile as $$
  select substr(k, 1, 3) || '-' || substr(k, 4, 3) from (
    select string_agg(substr('ACDEFGHJKMNPRTUVWXY34679', 1 + floor(random() * 24)::int, 1), '') k from generate_series(1, 6)) x
$$;

create table if not exists public.kooperatif_uyeleri (
  id uuid primary key default gen_random_uuid(),
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  uye_no text not null check (length(trim(uye_no)) between 1 and 20),
  ad text not null check (length(trim(ad)) between 2 and 80),
  telefon text check (telefon is null or length(telefon) <= 20),
  koy text check (koy is null or length(koy) <= 60),
  aktif boolean not null default true,
  farm_id uuid references public.farms(id) on delete set null,
  davet_kodu text not null unique default public._koop_davet_kodu_bicim(),
  olusturma timestamptz not null default now(),
  unique (kooperatif_id, uye_no)
);

create table if not exists public.kooperatif_sut (
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  uye_id uuid not null references public.kooperatif_uyeleri(id) on delete cascade,
  tarih date not null check (tarih <= current_date + 1),
  kg numeric(10,1) not null check (kg > 0 and kg < 100000),
  guncelleyen uuid default auth.uid(),
  guncelleme timestamptz not null default now(),
  primary key (uye_id, tarih)
);
create index if not exists kooperatif_sut_tarih on public.kooperatif_sut (kooperatif_id, tarih);

-- Üye ile süt kaydı aynı kooperatifin olmalı
create or replace function public._koop_sut_kontrol() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.kooperatif_uyeleri u where u.id = new.uye_id and u.kooperatif_id = new.kooperatif_id) then
    raise exception 'Üye bu kooperatife ait değil.' using errcode = '42501';
  end if;
  new.guncelleyen := auth.uid(); new.guncelleme := now();
  return new;
end $$;
drop trigger if exists kooperatif_sut_kontrol on public.kooperatif_sut;
create trigger kooperatif_sut_kontrol before insert or update on public.kooperatif_sut for each row execute function public._koop_sut_kontrol();

-- Oturumdaki kullanıcının ONAYLI e-postası (küçük harf); onaysızsa boş
create or replace function public._onayli_eposta() returns text
language sql stable security definer set search_path = public, auth as $$
  select lower(u.email) from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null
$$;
revoke all on function public._onayli_eposta() from public, anon, authenticated;

create or replace function public.kooperatif_yetkili_mi(p_koop uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.kooperatif_yetkilileri y join public.kooperatifler k on k.id = y.kooperatif_id
                 where y.kooperatif_id = p_koop and k.aktif and y.eposta = public._onayli_eposta())
$$;
revoke all on function public.kooperatif_yetkili_mi(uuid) from public, anon;
grant execute on function public.kooperatif_yetkili_mi(uuid) to authenticated;

-- Giriş yapan kişi bir kooperatifin yetkilisi mi? Öyleyse kooperatif bilgisi (yoksa null)
create or replace function public.kooperatif_bilgisi() returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_e text := public._onayli_eposta(); v jsonb;
begin
  if v_e is null then return null; end if;
  select jsonb_build_object('id', k.id, 'ad', k.ad, 'il', k.il, 'ilce', k.ilce, 'rol', y.rol) into v
  from public.kooperatif_yetkilileri y join public.kooperatifler k on k.id = y.kooperatif_id
  where y.eposta = v_e and k.aktif order by (y.rol = 'yonetici') desc, y.olusturma limit 1;
  if v is not null then
    update public.kooperatif_yetkilileri set user_id = auth.uid() where eposta = v_e and user_id is distinct from auth.uid();
  end if;
  return v;
end $$;
revoke all on function public.kooperatif_bilgisi() from public, anon;
grant execute on function public.kooperatif_bilgisi() to authenticated;

-- Erişim: yalnız kendi kooperatifinin yetkilisi
alter table public.kooperatifler enable row level security;
alter table public.kooperatif_yetkilileri enable row level security;
alter table public.kooperatif_uyeleri enable row level security;
alter table public.kooperatif_sut enable row level security;
revoke all on public.kooperatifler, public.kooperatif_yetkilileri, public.kooperatif_uyeleri, public.kooperatif_sut from anon, authenticated;
grant select on public.kooperatifler, public.kooperatif_yetkilileri to authenticated;
grant select, insert, update, delete on public.kooperatif_uyeleri, public.kooperatif_sut to authenticated;

drop policy if exists koop_oku on public.kooperatifler;
create policy koop_oku on public.kooperatifler for select to authenticated using (public.kooperatif_yetkili_mi(id));
drop policy if exists koop_yetkili_oku on public.kooperatif_yetkilileri;
create policy koop_yetkili_oku on public.kooperatif_yetkilileri for select to authenticated using (public.kooperatif_yetkili_mi(kooperatif_id));
drop policy if exists koop_uye_hepsi on public.kooperatif_uyeleri;
create policy koop_uye_hepsi on public.kooperatif_uyeleri for all to authenticated
  using (public.kooperatif_yetkili_mi(kooperatif_id)) with check (public.kooperatif_yetkili_mi(kooperatif_id));
drop policy if exists koop_sut_hepsi on public.kooperatif_sut;
create policy koop_sut_hepsi on public.kooperatif_sut for all to authenticated
  using (public.kooperatif_yetkili_mi(kooperatif_id)) with check (public.kooperatif_yetkili_mi(kooperatif_id));

-- Kooperatif yetkilisi farm_id'yi ve davet kodunu kendisi değiştiremez (bağlantıyı yalnız çiftçi kurar – sonraki aşama)
create or replace function public._koop_uye_koru() returns trigger language plpgsql as $$
begin
  if current_user = 'authenticated' then
    if tg_op = 'INSERT' then new.farm_id := null; new.davet_kodu := public._koop_davet_kodu_bicim();
    else new.farm_id := old.farm_id; new.davet_kodu := old.davet_kodu; new.kooperatif_id := old.kooperatif_id; end if;
  end if;
  return new;
end $$;
drop trigger if exists kooperatif_uye_koru on public.kooperatif_uyeleri;
create trigger kooperatif_uye_koru before insert or update on public.kooperatif_uyeleri for each row execute function public._koop_uye_koru();

-- ---------------- Platform yöneticisi ----------------
create or replace function public.platform_kooperatifler() returns table (
  id uuid, ad text, il text, ilce text, aktif boolean, olusturma timestamptz, yonetici_eposta text, giris_yapti boolean, uye bigint, bagli bigint, son_alim date)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu ekran yalnız platform yöneticisi içindir.' using errcode = '42501'; end if;
  return query
  select k.id, k.ad, k.il, k.ilce, k.aktif, k.olusturma,
    (select y.eposta from public.kooperatif_yetkilileri y where y.kooperatif_id = k.id and y.rol = 'yonetici' order by y.olusturma limit 1),
    exists (select 1 from public.kooperatif_yetkilileri y where y.kooperatif_id = k.id and y.user_id is not null),
    (select count(*) from public.kooperatif_uyeleri u where u.kooperatif_id = k.id and u.aktif),
    (select count(*) from public.kooperatif_uyeleri u where u.kooperatif_id = k.id and u.aktif and u.farm_id is not null),
    (select max(s.tarih) from public.kooperatif_sut s where s.kooperatif_id = k.id)
  from public.kooperatifler k order by k.olusturma desc;
end $$;
revoke all on function public.platform_kooperatifler() from public, anon;
grant execute on function public.platform_kooperatifler() to authenticated;

-- Kooperatif aç / düzenle; yönetici e-postasını ata (eskisinin yerine)
create or replace function public.platform_kooperatif_kaydet(p_id uuid, p_ad text, p_il text, p_ilce text, p_eposta text, p_aktif boolean default true) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid := p_id; v_e text := lower(trim(coalesce(p_eposta, '')));
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu işlem yalnız platform yöneticisi içindir.' using errcode = '42501'; end if;
  if v_e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Geçerli bir e-posta adresi yazın.' using errcode = '22023'; end if;
  if v_id is null then
    insert into public.kooperatifler (ad, il, ilce, aktif) values (trim(p_ad), trim(coalesce(p_il, '')), trim(coalesce(p_ilce, '')), coalesce(p_aktif, true)) returning id into v_id;
  else
    update public.kooperatifler set ad = trim(p_ad), il = trim(coalesce(p_il, '')), ilce = trim(coalesce(p_ilce, '')), aktif = coalesce(p_aktif, true) where id = v_id;
    if not found then raise exception 'Kooperatif bulunamadı.' using errcode = 'P0002'; end if;
  end if;
  delete from public.kooperatif_yetkilileri where kooperatif_id = v_id and rol = 'yonetici' and eposta <> v_e;
  insert into public.kooperatif_yetkilileri (kooperatif_id, eposta, rol) values (v_id, v_e, 'yonetici')
    on conflict (kooperatif_id, eposta) do update set rol = 'yonetici';
  return v_id;
end $$;
revoke all on function public.platform_kooperatif_kaydet(uuid, text, text, text, text, boolean) from public, anon;
grant execute on function public.platform_kooperatif_kaydet(uuid, text, text, text, text, boolean) to authenticated;
