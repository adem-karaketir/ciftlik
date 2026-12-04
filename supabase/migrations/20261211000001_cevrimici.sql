-- Agrovia – kullanıcıların çevrimiçi / son görülme durumu (Prompt Bölüm 2.2; Sürüm 3.14)
-- Önce 20261210000001_personel.sql çalıştırılmış olmalıdır. Tekrar çalıştırılması güvenlidir.
--
-- * Uygulama açık ve ekranda olduğu sürece her 2 dakikada bir ben_buradayim() çağrılır.
-- * Son 3 dakika içinde sinyal gelen kullanıcı "Çevrimiçi" sayılır; değilse "son görülme" zamanı gösterilir.
-- * Bu bilgi denetim kaydına (audit_log) yazılmaz; ayrı ve küçük bir tabloda kullanıcı başına tek satır tutulur.
-- * Yalnız işletme sahibi, yalnız kendi işletmesinin kullanıcılarının durumunu görür (personel_listesi).

create table if not exists public.son_gorulme (
  user_id uuid primary key references auth.users(id) on delete cascade,
  zaman timestamptz not null default now()
);
alter table public.son_gorulme enable row level security;
revoke all on public.son_gorulme from anon, authenticated;

create or replace function public.ben_buradayim() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  insert into public.son_gorulme (user_id, zaman) values (auth.uid(), now())
  on conflict (user_id) do update set zaman = excluded.zaman
  where public.son_gorulme.zaman < now() - interval '30 seconds';  -- çok sık çağrıda yazma yapılmaz
end $$;
revoke all on function public.ben_buradayim() from public, anon;
grant execute on function public.ben_buradayim() to authenticated;

-- Liste artık son görülme zamanını da döndürür (dönüş sütunları değiştiği için önce kaldırılır)
drop function if exists public.personel_listesi(uuid);
create function public.personel_listesi(p_farm uuid)
returns table (user_id uuid, ad_soyad text, rol text, aktif boolean, kullanici_adi text, eposta text, son_giris timestamptz, ben boolean, son_gorulme timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.sahip_mi(p_farm) then raise exception 'Kullanıcı listesini yalnız işletme sahibi görür.' using errcode = '42501'; end if;
  return query
    select m.user_id, m.ad_soyad, m.rol::text, m.aktif, p.kullanici_adi,
           case when u.email like '%@personel.agrovia.invalid' then null else u.email::text end,
           u.last_sign_in_at, m.user_id = auth.uid(), g.zaman
    from public.farm_members m
    join auth.users u on u.id = m.user_id
    left join public.user_profiles p on p.user_id = m.user_id
    left join public.son_gorulme g on g.user_id = m.user_id
    where m.farm_id = p_farm
    order by (m.rol = 'sahip') desc, m.aktif desc, m.ad_soyad;
end $$;
revoke all on function public.personel_listesi(uuid) from public, anon;
grant execute on function public.personel_listesi(uuid) to authenticated;
