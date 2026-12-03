-- Agrovia – kullanıcı adıyla giriş
-- Hesap her zaman e-postayla açılır; kullanıcı isterse Ayarlar'dan bir kullanıcı adı belirler ve girişte e-posta yerine onu yazabilir.
-- Güvenlik:
--  * Kullanıcı adından e-posta yalnız şifre DOĞRUYSA döner; böylece kullanıcı adı yazarak kimsenin e-postası öğrenilemez.
--  * Aynı kullanıcı adına 15 dakikada 5 hatalı denemeden sonra giriş geçici olarak kilitlenir.
-- Tekrar çalıştırılması güvenlidir.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  kullanici_adi text not null unique check (kullanici_adi ~ '^[a-z0-9][a-z0-9._]{2,29}$'),
  updated_at timestamptz not null default now()
);
alter table public.user_profiles enable row level security;
drop policy if exists profil_sec on public.user_profiles;
drop policy if exists profil_ekle on public.user_profiles;
drop policy if exists profil_guncelle on public.user_profiles;
drop policy if exists profil_sil on public.user_profiles;
create policy profil_sec on public.user_profiles for select to authenticated using (user_id = auth.uid());
create policy profil_ekle on public.user_profiles for insert to authenticated with check (user_id = auth.uid());
create policy profil_guncelle on public.user_profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy profil_sil on public.user_profiles for delete to authenticated using (user_id = auth.uid());
grant select, insert, update, delete on public.user_profiles to authenticated;

-- Hatalı giriş denemeleri (yalnız aşağıdaki fonksiyon yazar ve okur)
create table if not exists public.giris_denemeleri (
  kullanici_adi text not null,
  zaman timestamptz not null default now()
);
create index if not exists giris_denemeleri_ad on public.giris_denemeleri (kullanici_adi, zaman);
alter table public.giris_denemeleri enable row level security;
revoke all on public.giris_denemeleri from anon, authenticated;

-- Kullanıcı adı + şifre doğruysa hesabın e-postasını döndürür; değilse boş döner.
create or replace function public.kullanici_eposta(p_kullanici text, p_sifre text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare v_ad text := lower(trim(coalesce(p_kullanici, ''))); v_eposta text;
begin
  delete from public.giris_denemeleri where zaman < now() - interval '1 day';
  if (select count(*) from public.giris_denemeleri where kullanici_adi = v_ad and zaman > now() - interval '15 minutes') >= 5 then
    raise exception 'Çok fazla hatalı deneme yapıldı. 15 dakika sonra tekrar deneyin.';
  end if;
  select u.email into v_eposta
  from public.user_profiles p join auth.users u on u.id = p.user_id
  where p.kullanici_adi = v_ad and u.encrypted_password is not null
    and u.encrypted_password = crypt(coalesce(p_sifre, ''), u.encrypted_password);
  if v_eposta is null then
    insert into public.giris_denemeleri (kullanici_adi) values (v_ad);
  else
    delete from public.giris_denemeleri where kullanici_adi = v_ad;
  end if;
  return v_eposta;
end $$;
revoke execute on function public.kullanici_eposta(text, text) from public;
grant execute on function public.kullanici_eposta(text, text) to anon, authenticated;
