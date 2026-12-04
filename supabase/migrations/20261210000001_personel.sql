-- Agrovia – işletme sahibinin personel hesabı açması (Prompt Bölüm 2.1, 39.2; Sürüm 3.13)
-- Önce 20261206000001_kullanici_adi.sql çalıştırılmış olmalıdır. Tekrar çalıştırılması güvenlidir.
--
-- * Personelin e-postası gerekmez: hesap KULLANICI ADI + geçici şifreyle açılır. Arka planda e-posta gönderilemeyen
--   ayrılmış bir adres kullanılır (<kullaniciadi>@personel.agrovia.invalid); personel girişte yalnız kullanıcı adını yazar.
-- * Personel ilk girişte geçici şifreyi kendi şifresiyle değiştirmek zorundadır (sifre_degistir işareti).
-- * Bu işlemleri yalnız işletmenin SAHİBİ, yalnız kendi işletmesinin sahip olmayan üyeleri için yapabilir.
-- * Gizli anahtar (service_role) gerekmez; işlemler aşağıdaki güvenli fonksiyonlarla veritabanında yapılır.

create extension if not exists pgcrypto with schema extensions;

-- Şifre kuralı: en az 8 karakter, en az bir harf ve bir rakam
create or replace function public._sifre_uygun(p text) returns boolean language sql immutable as $$
  select length(coalesce(p, '')) between 8 and 72 and p ~ '[A-Za-zÇĞİÖŞÜçğıöşü]' and p ~ '[0-9]' $$;
revoke all on function public._sifre_uygun(text) from public, anon, authenticated;

create or replace function public._personel_eposta(p_kadi text) returns text language sql immutable as $$
  select p_kadi || '@personel.agrovia.invalid' $$;
revoke all on function public._personel_eposta(text) from public, anon, authenticated;

-- Yeni personel hesabı
create or replace function public.personel_ac(p_farm uuid, p_kullanici text, p_ad_soyad text, p_rol text, p_sifre text) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_id uuid := gen_random_uuid();
  v_kadi text := lower(trim(coalesce(p_kullanici, '')));
  v_ad text := nullif(left(regexp_replace(trim(coalesce(p_ad_soyad, '')), '\s+', ' ', 'g'), 120), '');
  v_eposta text;
begin
  if not public.sahip_mi(p_farm) then
    raise exception 'Personel hesabını yalnız işletme sahibi açabilir.' using errcode = '42501';
  end if;
  if p_rol not in ('yonetici', 'personel') then raise exception 'Rol yönetici veya personel olmalı.' using errcode = 'P0001'; end if;
  if v_ad is null or length(v_ad) < 2 then raise exception 'Personelin adını soyadını yazın.' using errcode = 'P0001'; end if;
  if v_kadi !~ '^[a-z0-9][a-z0-9._]{2,29}$' then
    raise exception 'Kullanıcı adı 3–30 karakter olmalı; küçük harf, rakam, nokta ve alt çizgi kullanılabilir.' using errcode = 'P0001';
  end if;
  if not public._sifre_uygun(p_sifre) then
    raise exception 'Şifre en az 8 karakter olmalı ve harf ile rakam içermeli.' using errcode = 'P0001';
  end if;
  perform pg_advisory_xact_lock(hashtext('kullanici_adi:' || v_kadi));
  v_eposta := public._personel_eposta(v_kadi);
  if exists (select 1 from public.user_profiles where kullanici_adi = v_kadi) or exists (select 1 from auth.users where email = v_eposta) then
    raise exception 'Bu kullanıcı adı alınmış. Başka bir ad deneyin.' using errcode = 'P0001';
  end if;

  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current, reauthentication_token, phone_change, phone_change_token)
  values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_eposta, crypt(p_sifre, gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', jsonb_build_object('ad_soyad', v_ad, 'sifre_degistir', true, 'personel', true), now(), now(),
    '', '', '', '', '', '', '', '');
  insert into auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id::text, v_id, jsonb_build_object('sub', v_id::text, 'email', v_eposta, 'email_verified', true), 'email', now(), now(), now());

  insert into public.farm_members (farm_id, user_id, rol, ad_soyad) values (p_farm, v_id, p_rol::public.uye_rolu, v_ad);
  insert into public.user_profiles (user_id, kullanici_adi) values (v_id, v_kadi);
  return v_id;
end $$;

-- Sahip işlemlerinde hedef: aynı işletmenin sahip olmayan üyesi
create or replace function public._personel_hedef(p_farm uuid, p_user uuid) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.sahip_mi(p_farm) then raise exception 'Bu işlemi yalnız işletme sahibi yapabilir.' using errcode = '42501'; end if;
  if not exists (select 1 from public.farm_members where farm_id = p_farm and user_id = p_user and rol <> 'sahip') then
    raise exception 'Bu kullanıcı işletmenizin personeli değil.' using errcode = 'P0001';
  end if;
end $$;
revoke all on function public._personel_hedef(uuid, uuid) from public, anon, authenticated;

-- Şifre sıfırlama (yalnız kullanıcı adıyla açılmış personel hesapları; personel girişte yeniden değiştirir)
create or replace function public.personel_sifre(p_farm uuid, p_user uuid, p_sifre text) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform public._personel_hedef(p_farm, p_user);
  if not public._sifre_uygun(p_sifre) then
    raise exception 'Şifre en az 8 karakter olmalı ve harf ile rakam içermeli.' using errcode = 'P0001';
  end if;
  update auth.users set encrypted_password = crypt(p_sifre, gen_salt('bf')), updated_at = now(),
    raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"sifre_degistir": true}'::jsonb
  where id = p_user and email like '%@personel.agrovia.invalid';
  if not found then raise exception 'Bu hesabın şifresini kişi kendisi "Şifremi unuttum" ile yeniler (e-postalı hesap).' using errcode = 'P0001'; end if;
  delete from auth.sessions where user_id = p_user; -- açık oturumlar kapanır
end $$;

-- Rol değiştirme (yönetici ↔ personel)
create or replace function public.personel_rol(p_farm uuid, p_user uuid, p_rol text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public._personel_hedef(p_farm, p_user);
  if p_rol not in ('yonetici', 'personel') then raise exception 'Rol yönetici veya personel olmalı.' using errcode = 'P0001'; end if;
  update public.farm_members set rol = p_rol::public.uye_rolu where farm_id = p_farm and user_id = p_user;
end $$;

-- Pasifleştirme / yeniden etkinleştirme (kayıtları silinmez; pasif kullanıcı giriş yapamaz ve veri göremez)
create or replace function public.personel_durum(p_farm uuid, p_user uuid, p_aktif boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public._personel_hedef(p_farm, p_user);
  update public.farm_members set aktif = coalesce(p_aktif, false) where farm_id = p_farm and user_id = p_user;
  update auth.users set banned_until = case when p_aktif then null else 'infinity'::timestamptz end, updated_at = now()
  where id = p_user and email like '%@personel.agrovia.invalid';
  if not coalesce(p_aktif, false) then delete from auth.sessions where user_id = p_user; end if;
end $$;

-- İşletmenin kullanıcı listesi (yalnız sahip)
create or replace function public.personel_listesi(p_farm uuid)
returns table (user_id uuid, ad_soyad text, rol text, aktif boolean, kullanici_adi text, eposta text, son_giris timestamptz, ben boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.sahip_mi(p_farm) then raise exception 'Kullanıcı listesini yalnız işletme sahibi görür.' using errcode = '42501'; end if;
  return query
    select m.user_id, m.ad_soyad, m.rol::text, m.aktif, p.kullanici_adi,
           case when u.email like '%@personel.agrovia.invalid' then null else u.email::text end,
           u.last_sign_in_at, m.user_id = auth.uid()
    from public.farm_members m
    join auth.users u on u.id = m.user_id
    left join public.user_profiles p on p.user_id = m.user_id
    where m.farm_id = p_farm
    order by (m.rol = 'sahip') desc, m.aktif desc, m.ad_soyad;
end $$;

-- Personel ilk girişte yeni şifresini belirleyince işaret kalkar (istemci auth.updateUser ile de kaldırır; bu yedektir)
create or replace function public.sifre_degisti() returns void
language plpgsql security definer set search_path = public as $$
begin
  update auth.users set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) - 'sifre_degistir' where id = auth.uid();
end $$;

revoke all on function public.personel_ac(uuid, text, text, text, text) from public, anon;
revoke all on function public.personel_sifre(uuid, uuid, text) from public, anon;
revoke all on function public.personel_rol(uuid, uuid, text) from public, anon;
revoke all on function public.personel_durum(uuid, uuid, boolean) from public, anon;
revoke all on function public.personel_listesi(uuid) from public, anon;
revoke all on function public.sifre_degisti() from public, anon;
grant execute on function public.personel_ac(uuid, text, text, text, text) to authenticated;
grant execute on function public.personel_sifre(uuid, uuid, text) to authenticated;
grant execute on function public.personel_rol(uuid, uuid, text) to authenticated;
grant execute on function public.personel_durum(uuid, uuid, boolean) to authenticated;
grant execute on function public.personel_listesi(uuid) to authenticated;
grant execute on function public.sifre_degisti() to authenticated;

-- Sahip, üyelik tablosunda kendi sahiplik satırını değiştirip işletmeyi sahipsiz bırakamasın
-- (rol ve durum değişiklikleri yukarıdaki fonksiyonlarla yapılır)
create or replace function public.sahip_satiri_koru() returns trigger language plpgsql as $$
begin
  -- Yalnız uygulama kullanıcılarının doğrudan değişikliklerinde uygulanır (yönetim paneli ve zincirleme silmeler etkilenmez)
  if current_user not in ('authenticated', 'anon') then return coalesce(new, old); end if;
  if tg_op = 'DELETE' then
    if old.rol = 'sahip' then raise exception 'İşletme sahibinin üyeliği silinemez.' using errcode = 'P0001'; end if;
    return old;
  end if;
  if old.rol = 'sahip' and (new.rol <> 'sahip' or not new.aktif) then
    raise exception 'İşletme sahibinin rolü veya durumu değiştirilemez.' using errcode = 'P0001';
  end if;
  if new.rol = 'sahip' and old.rol <> 'sahip' then
    raise exception 'Bir kullanıcı sonradan sahip yapılamaz.' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists farm_members_sahip_koru on public.farm_members;
create trigger farm_members_sahip_koru before update or delete on public.farm_members for each row execute function public.sahip_satiri_koru();
