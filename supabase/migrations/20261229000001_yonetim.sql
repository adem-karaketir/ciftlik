-- =====================================================================
-- Agrovia – Sürüm 3.64: Yönetim paneli (yalnız platform yöneticisi) ve duyurular
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run.
-- ÖNCE 20261226000001_abonelik.sql çalıştırılmış olmalı (platform_admins, platform_yonetici_mi).
--
-- * platform_ozet(): toplam işletme/kullanıcı/hayvan, yeni kayıtlar, son 7/30 günde uygulamayı kullananlar,
--   abonelik dağılımı ve son 12 ayın aylık kayıt sayıları. İşletmelerin kayıtları (süt, para, hayvan ayrıntısı) GELMEZ.
-- * duyurular: platform yöneticisinin yazdığı kısa mesajlar (ör. "Yeni özellik: …"). Kullanıcı uygulamayı açınca
--   üstte görür, "Tamam" deyince bir daha görmez. Hedef: herkes veya yalnız işletme sahipleri. Bitiş tarihi verilebilir.
-- * Tablolara doğrudan erişim yoktur; okuma/yazma yalnız aşağıdaki fonksiyonlarla.
-- Uygulama bu dosya çalıştırılmadan da çalışır (yönetim panelinde "SQL eki gerekli" yazar, duyuru gösterilmez).
-- =====================================================================

create table if not exists public.duyurular (
  id uuid primary key default gen_random_uuid(),
  baslik text not null check (length(trim(baslik)) between 2 and 80),
  metin text not null check (length(trim(metin)) between 2 and 1000),
  hedef text not null default 'herkes' check (hedef in ('herkes', 'sahipler')),
  ton text not null default 'bilgi' check (ton in ('bilgi', 'onemli')),
  baslangic timestamptz not null default now(),
  bitis timestamptz,
  aktif boolean not null default true,
  olusturan uuid default auth.uid(),
  olusturma timestamptz not null default now()
);
create table if not exists public.duyuru_okundu (
  duyuru_id uuid not null references public.duyurular(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  zaman timestamptz not null default now(),
  primary key (duyuru_id, user_id)
);
alter table public.duyurular enable row level security;
alter table public.duyuru_okundu enable row level security;
revoke all on public.duyurular, public.duyuru_okundu from anon, authenticated;

-- Duyurunun hedef kitlesinde olan kullanıcılar (çıkarılmış üyeler hariç)
create or replace function public._duyuru_hedefi(p_hedef text) returns table (user_id uuid)
language sql stable security definer set search_path = public as $$
  select distinct m.user_id from public.farm_members m
  where m.aktif and (p_hedef = 'herkes' or m.rol = 'sahip')
$$;
revoke all on function public._duyuru_hedefi(text) from public, anon, authenticated;

-- Kullanıcı: okunmamış, yayında olan duyurularım (en yeni 3)
create or replace function public.duyurularim() returns table (id uuid, baslik text, metin text, ton text, baslangic timestamptz)
language sql stable security definer set search_path = public as $$
  select d.id, d.baslik, d.metin, d.ton, d.baslangic from public.duyurular d
  where d.aktif and d.baslangic <= now() and (d.bitis is null or d.bitis > now())
    and auth.uid() in (select h.user_id from public._duyuru_hedefi(d.hedef) h)
    and not exists (select 1 from public.duyuru_okundu o where o.duyuru_id = d.id and o.user_id = auth.uid())
  order by d.baslangic desc limit 3
$$;
revoke all on function public.duyurularim() from public, anon;
grant execute on function public.duyurularim() to authenticated;

create or replace function public.duyuru_okundu_isaretle(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  if not exists (select 1 from public.duyurular where id = p_id) then return; end if;
  insert into public.duyuru_okundu (duyuru_id, user_id) values (p_id, auth.uid()) on conflict do nothing;
end $$;
revoke all on function public.duyuru_okundu_isaretle(uuid) from public, anon;
grant execute on function public.duyuru_okundu_isaretle(uuid) to authenticated;

-- Yönetici: duyuru listesi (kaç kişiye gidiyor, kaçı okudu)
create or replace function public.platform_duyurular() returns table (
  id uuid, baslik text, metin text, hedef text, ton text, baslangic timestamptz, bitis timestamptz, aktif boolean, olusturma timestamptz,
  hedef_sayi bigint, okuyan bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu ekran yalnız platform yöneticisi içindir.' using errcode = '42501'; end if;
  return query
  select d.id, d.baslik, d.metin, d.hedef, d.ton, d.baslangic, d.bitis, d.aktif, d.olusturma,
    (select count(*) from public._duyuru_hedefi(d.hedef)),
    (select count(*) from public.duyuru_okundu o where o.duyuru_id = d.id)
  from public.duyurular d order by d.olusturma desc limit 100;
end $$;
revoke all on function public.platform_duyurular() from public, anon;
grant execute on function public.platform_duyurular() to authenticated;

-- Yönetici: duyuru yayınla / düzelt (p_id boşsa yeni)
create or replace function public.platform_duyuru_kaydet(p_id uuid, p_baslik text, p_metin text, p_hedef text, p_ton text, p_bitis timestamptz)
returns uuid language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu işlem yalnız platform yöneticisi içindir.' using errcode = '42501'; end if;
  if p_bitis is not null and p_bitis <= now() then raise exception 'Bitiş tarihi ileride olmalı.' using errcode = 'P0001'; end if;
  if p_id is null then
    insert into public.duyurular (baslik, metin, hedef, ton, bitis) values (trim(p_baslik), trim(p_metin), p_hedef, p_ton, p_bitis) returning id into v;
  else
    update public.duyurular set baslik = trim(p_baslik), metin = trim(p_metin), hedef = p_hedef, ton = p_ton, bitis = p_bitis where id = p_id returning id into v;
    if v is null then raise exception 'Duyuru bulunamadı.' using errcode = 'P0001'; end if;
  end if;
  return v;
end $$;
revoke all on function public.platform_duyuru_kaydet(uuid, text, text, text, text, timestamptz) from public, anon;
grant execute on function public.platform_duyuru_kaydet(uuid, text, text, text, text, timestamptz) to authenticated;

-- Yönetici: yayından kaldır / yeniden yayınla
create or replace function public.platform_duyuru_durum(p_id uuid, p_aktif boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu işlem yalnız platform yöneticisi içindir.' using errcode = '42501'; end if;
  update public.duyurular set aktif = p_aktif where id = p_id;
end $$;
revoke all on function public.platform_duyuru_durum(uuid, boolean) from public, anon;
grant execute on function public.platform_duyuru_durum(uuid, boolean) to authenticated;

-- Yönetici: genel özet (yalnız sayılar)
create or replace function public.platform_ozet() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu ekran yalnız platform yöneticisi içindir.' using errcode = '42501'; end if;
  -- kullanıcı: en az bir işletmede etkin üyeliği olan hesap. "Kullanan": son giriş veya uygulama açıkken gelen çevrimiçi sinyali.
  with k as (
    select u.id, u.created_at kayit, greatest(u.last_sign_in_at, (select g.zaman from public.son_gorulme g where g.user_id = u.id)) son
    from auth.users u where exists (select 1 from public.farm_members m where m.user_id = u.id and m.aktif)
  ), ay as (
    select a from generate_series(date_trunc('month', now()) - interval '11 months', date_trunc('month', now()), interval '1 month') a
  ), ab as (
    select case when s.plan_kod = 'kurucu' then 'kurucu' else (public.abonelik_etkin(f.id)).durum end d, count(*) n
    from public.farms f left join public.subscriptions s on s.farm_id = f.id group by 1
  )
  select jsonb_build_object(
    'isletme', (select count(*) from public.farms),
    'kullanici', (select count(*) from k),
    'sahip', (select count(distinct m.user_id) from public.farm_members m where m.aktif and m.rol = 'sahip'),
    'hayvan', (select count(*) from public.animals a where a.yasam = 'Aktif' and not a.is_demo),
    'yeni_kullanici_7', (select count(*) from k where kayit > now() - interval '7 days'),
    'yeni_kullanici_30', (select count(*) from k where kayit > now() - interval '30 days'),
    'yeni_isletme_7', (select count(*) from public.farms where created_at > now() - interval '7 days'),
    'yeni_isletme_30', (select count(*) from public.farms where created_at > now() - interval '30 days'),
    'aktif_1', (select count(*) from k where son > now() - interval '1 day'),
    'aktif_7', (select count(*) from k where son > now() - interval '7 days'),
    'aktif_30', (select count(*) from k where son > now() - interval '30 days'),
    'abonelik', coalesce((select jsonb_object_agg(d, n) from ab), '{}'::jsonb),
    'aylik', coalesce((select jsonb_agg(jsonb_build_object('ay', to_char(ay.a, 'YYYY-MM'),
        'kullanici', (select count(*) from k where date_trunc('month', k.kayit) = ay.a),
        'isletme', (select count(*) from public.farms f where date_trunc('month', f.created_at) = ay.a)) order by ay.a) from ay), '[]'::jsonb))
  into r;
  return r;
end $$;
revoke all on function public.platform_ozet() from public, anon;
grant execute on function public.platform_ozet() to authenticated;
