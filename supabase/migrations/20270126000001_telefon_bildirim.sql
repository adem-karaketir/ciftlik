-- 58. dosya (Sürüm 4.37): telefona bildirim (web push). Tekrar çalıştırılabilir.
--
-- Nasıl çalışır:
--  * Telefon "bildirim izni" verince tarayıcının verdiği abonelik push_abonelik tablosuna yazılır (kişi yalnız kendisininkini görür).
--  * Uygulama açıldıkça önümüzdeki 14 günün hatırlatma özeti push_plan tablosuna yazılır (push_plan_yaz). Hesap telefondaki
--    hatırlatma kurallarıyla aynıdır; bildirim ekrandakiyle birebir tutar.
--  * Her sabah 07:30'da (Türkiye) pg_cron, "bildirim" Edge Function'ını çağırır; o günün planı telefonlara gönderilir.
--  * Bildirim imza anahtarı (VAPID) Edge Function'ın ilk çalışmasında Supabase içinde üretilir ve push_anahtar tablosunda durur.
--    Gizli yarısını hiçbir kullanıcı, uygulama veya geliştirici görmez (tabloya yalnız sunucu erişir); açık yarısı push_acik_anahtar()
--    ile okunur.

create table if not exists public.push_abonelik (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  endpoint text not null unique check (endpoint like 'https://%' and length(endpoint) <= 1000),
  p256dh text not null check (length(p256dh) between 20 and 200),
  auth text not null check (length(auth) between 8 and 100),
  cihaz text check (cihaz is null or length(cihaz) <= 120),
  created_at timestamptz not null default now(),
  son_basari timestamptz,
  son_hata text
);
create index if not exists push_abonelik_user on public.push_abonelik(user_id);
alter table public.push_abonelik enable row level security;
drop policy if exists push_abonelik_kendi on public.push_abonelik;
create policy push_abonelik_kendi on public.push_abonelik for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.push_abonelik from anon;
grant select, insert, update, delete on public.push_abonelik to authenticated;
grant select, insert, update, delete on public.push_abonelik to service_role;

create table if not exists public.push_plan (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  farm_id uuid not null references public.farms(id) on delete cascade,
  gun date not null,
  baslik text not null check (length(baslik) between 1 and 120),
  metin text not null check (length(metin) <= 400),
  hedef text not null default '/gorevler' check (hedef like '/%' and length(hedef) <= 200),
  gonderildi timestamptz,
  primary key (user_id, farm_id, gun)
);
create index if not exists push_plan_gun on public.push_plan(gun) where gonderildi is null;
alter table public.push_plan enable row level security;
drop policy if exists push_plan_kendi on public.push_plan;
create policy push_plan_kendi on public.push_plan for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.push_plan from anon, authenticated;
grant select on public.push_plan to authenticated;
grant select, insert, update, delete on public.push_plan to service_role;

-- Yalnız sunucu (service_role) erişir: hiçbir politika yok, anon/authenticated yetkisi yok.
create table if not exists public.push_anahtar (
  id smallint primary key default 1 check (id = 1),
  public_key text not null,
  private_jwk jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.push_anahtar enable row level security;
revoke all on public.push_anahtar from anon, authenticated;
grant select, insert on public.push_anahtar to service_role;

create or replace function public.push_acik_anahtar() returns text
language sql stable security definer set search_path = public, pg_temp as $$
  select public_key from public.push_anahtar where id = 1
$$;
revoke all on function public.push_acik_anahtar() from public, anon;
grant execute on function public.push_acik_anahtar() to authenticated;

-- Planı yazar: bu kullanıcı + işletme için bugünden sonraki gönderilmemiş satırlar silinip yenileri yazılır.
-- p_plan: [{gun, baslik, metin, hedef}], en çok 31 gün; yalnız işletmenin üyesi yazabilir. Gönderilmiş gün değişmez.
create or replace function public.push_plan_yaz(p_farm uuid, p_plan jsonb) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_bugun date := (now() at time zone 'Europe/Istanbul')::date;
  n integer;
begin
  if auth.uid() is null or not public.uye_mi(p_farm) then raise exception 'Bu işletmeye yetkiniz yok.' using errcode = '42501'; end if;
  if jsonb_typeof(coalesce(p_plan, '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(p_plan, '[]'::jsonb)) > 31 then
    raise exception 'Geçersiz bildirim planı.';
  end if;
  delete from public.push_plan where user_id = auth.uid() and farm_id = p_farm and gun >= v_bugun and gonderildi is null;
  insert into public.push_plan (user_id, farm_id, gun, baslik, metin, hedef)
  select auth.uid(), p_farm, (e->>'gun')::date, left(e->>'baslik', 120), left(coalesce(e->>'metin', ''), 400),
         case when coalesce(e->>'hedef', '') like '/%' then left(e->>'hedef', 200) else '/gorevler' end
    from jsonb_array_elements(coalesce(p_plan, '[]'::jsonb)) e
   where (e->>'gun')::date between v_bugun and v_bugun + 31 and coalesce(e->>'baslik', '') <> ''
  on conflict (user_id, farm_id, gun) do nothing;
  get diagnostics n = row_count;
  -- 7 günden eski satırlar temizlenir
  delete from public.push_plan where user_id = auth.uid() and gun < v_bugun - 7;
  return n;
end $$;
revoke all on function public.push_plan_yaz(uuid, jsonb) from public, anon;
grant execute on function public.push_plan_yaz(uuid, jsonb) to authenticated;

-- Bildirimi kapatan kullanıcının planı da silinir
create or replace function public.push_kapat() returns void
language sql security definer set search_path = public, pg_temp as $$
  delete from public.push_plan where user_id = auth.uid() and gonderildi is null;
$$;
revoke all on function public.push_kapat() from public, anon;
grant execute on function public.push_kapat() to authenticated;

-- Her sabah 07:30 (Türkiye, UTC+3) = 04:30 UTC: Edge Function çağrılır
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;
do $$ begin
  if exists (select 1 from cron.job where jobname = 'agrovia-bildirim') then perform cron.unschedule('agrovia-bildirim'); end if;
  perform cron.schedule('agrovia-bildirim', '30 4 * * *',
    $c$ select net.http_post(url := 'https://irwjnsymjdtzafzoksfa.supabase.co/functions/v1/bildirim',
         headers := '{"Content-Type": "application/json"}'::jsonb, body := '{"gonder": true}'::jsonb, timeout_milliseconds := 60000) $c$);
end $$;
