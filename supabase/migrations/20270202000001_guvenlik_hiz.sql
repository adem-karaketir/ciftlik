-- Sürüm 4.51 (65. veritabanı dosyası): dış test raporu 6, 3. grup (güvenlik ve altyapı). Tekrar çalıştırılabilir.
-- 1) Bildirim fonksiyonunu yalnız zamanlanmış görev tetikleyebilsin: sunucuda rastgele bir jeton üretilir (yalnız sunucu okur),
--    sabah görevi bu jetonu "x-agrovia-cron" başlığıyla gönderir; "bildirim" fonksiyonu jeton uyuşmazsa gönderim yapmaz.
--    Jeton hiçbir dosyada, depoda veya Vercel'de bulunmaz.
-- 2) _koop_uye_koru() için sabit search_path (Supabase güvenlik uyarısı).
-- 3) push_plan(farm_id) dizini (işletme silinirken ve işletmeye göre sorgularda tam tarama olmasın).
-- 4) e-Devlet küpe sorgusuna kullanıcı başına sınır: 10 dakikada 20, günde 300 sorgu (kupe_sorgu_izin).

-- 1) sunucu jetonları
create table if not exists public.sistem_jeton (
  ad text primary key,
  deger text not null,
  created_at timestamptz not null default now()
);
alter table public.sistem_jeton enable row level security;
revoke all on public.sistem_jeton from public, anon, authenticated;
grant select on public.sistem_jeton to service_role;
insert into public.sistem_jeton (ad, deger) values ('bildirim_cron', encode(extensions.gen_random_bytes(32), 'hex'))
  on conflict (ad) do nothing;

do $$ begin
  if exists (select 1 from cron.job where jobname = 'agrovia-bildirim') then perform cron.unschedule('agrovia-bildirim'); end if;
  perform cron.schedule('agrovia-bildirim', '30 4 * * *',
    $c$ select net.http_post(url := 'https://irwjnsymjdtzafzoksfa.supabase.co/functions/v1/bildirim',
         headers := jsonb_build_object('Content-Type', 'application/json',
                      'x-agrovia-cron', (select deger from public.sistem_jeton where ad = 'bildirim_cron')),
         body := '{"gonder": true}'::jsonb, timeout_milliseconds := 60000) $c$);
end $$;

-- 2) search_path
alter function public._koop_uye_koru() set search_path = public, pg_temp;

-- 3) dizin
create index if not exists push_plan_farm on public.push_plan(farm_id);

-- 4) küpe sorgusu sınırı
create table if not exists public.kupe_sorgu_log (
  user_id uuid not null references auth.users(id) on delete cascade,
  zaman timestamptz not null default now()
);
create index if not exists kupe_sorgu_log_user on public.kupe_sorgu_log(user_id, zaman desc);
alter table public.kupe_sorgu_log enable row level security;
revoke all on public.kupe_sorgu_log from public, anon, authenticated;

-- Sorgu hakkı varsa null döner ve sorgu kaydedilir; yoksa kullanıcıya gösterilecek mesaj döner.
create or replace function public.kupe_sorgu_izin() returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare v uuid := auth.uid();
begin
  if v is null then return 'e-Devlet sorgusu için giriş yapın.'; end if;
  if (select count(*) from public.kupe_sorgu_log where user_id = v and zaman > now() - interval '10 minutes') >= 20 then
    return 'Kısa sürede çok fazla küpe sorgusu yapıldı. Birkaç dakika sonra yeniden deneyin.';
  end if;
  if (select count(*) from public.kupe_sorgu_log where user_id = v and zaman > now() - interval '1 day') >= 300 then
    return 'Bugünkü küpe sorgusu sınırına (300) ulaşıldı. Yarın yeniden deneyin; toplu kayıt için e-Devlet hayvan listesi (PDF) yüklemesini kullanabilirsiniz.';
  end if;
  insert into public.kupe_sorgu_log (user_id) values (v);
  delete from public.kupe_sorgu_log where user_id = v and zaman < now() - interval '2 days';
  return null;
end $$;
revoke all on function public.kupe_sorgu_izin() from public, anon;
grant execute on function public.kupe_sorgu_izin() to authenticated;
