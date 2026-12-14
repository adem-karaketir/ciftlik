-- Agrovia 50. veritabanı dosyası (Sürüm 4.14) – güvenlik (DUET raporu 2, Paket 2).
-- 1) Geçici şifreyle açılan personel/çalışan hesabında "ilk girişte şifreni değiştir" işareti kullanıcının kendisinin
--    değiştiremediği yere (app_metadata) taşınır ve veritabanında uygulanır: şifre değişmeden işletme ve kooperatif
--    verisine erişilemez. Şifre değişti mi, eski şifre özetiyle karşılaştırılarak anlaşılır. Şifre özeti bcrypt 10 tur.
-- 2) Süt toplayıcı ve personel üyenin davet kodunu göremez (yalnız kooperatif yöneticisi; sütun yetkisi + fonksiyon).
-- 3) Tedavide ilaç bekleme bitiş tarihlerini yalnız kaydı giren kişi veya sahip/yönetici değiştirir.
-- 4) Hayvan silinince ona bağlı görevler silinmez, hayvan bağlantısı boşalır (önceden ekran önce bağı koparıyordu).
-- Tekrar çalıştırılabilir. 49. dosyadan sonra çalıştırılır.

-- ---------- 1) Şifre değiştirme zorunluluğu ----------
create table if not exists public._sifre_degisim (
  user_id uuid primary key references auth.users(id) on delete cascade,
  eski_iz text not null,
  zaman timestamptz not null default now()
);
alter table public._sifre_degisim enable row level security; -- politika yok: yalnız güvenli fonksiyonlar erişir
revoke all on public._sifre_degisim from public, anon, authenticated;

-- Oturumdaki kişinin şifresini değiştirmesi gerekmiyor mu (işaret oturum anahtarındaki app_metadata'dan okunur)
create or replace function public._sifre_tamam() returns boolean
language sql stable set search_path = public, pg_temp as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'sifre_degistir')::boolean, false) is not true $$;
grant execute on function public._sifre_tamam() to authenticated;

-- Mevcut işaretli hesaplar (kullanıcı tarafında işaret taşıyanlar) taşınır
insert into public._sifre_degisim (user_id, eski_iz)
  select id, encrypted_password from auth.users
  where (raw_user_meta_data ->> 'sifre_degistir')::boolean is true and encrypted_password is not null
on conflict (user_id) do nothing;
update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"sifre_degistir": true}'::jsonb
  where (raw_user_meta_data ->> 'sifre_degistir')::boolean is true and (raw_app_meta_data ->> 'sifre_degistir') is null;

-- Kişi yeni şifresini kaydedince çağırır; şifre gerçekten değiştiyse işaret kalkar
create or replace function public.sifre_degisti() returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_iz text;
begin
  if auth.uid() is null then return; end if;
  select eski_iz into v_iz from public._sifre_degisim where user_id = auth.uid();
  if v_iz is not null and v_iz = (select encrypted_password from auth.users where id = auth.uid()) then
    raise exception 'Önce yeni şifrenizi kaydedin.' using errcode = '42501';
  end if;
  delete from public._sifre_degisim where user_id = auth.uid();
  update auth.users set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) - 'sifre_degistir',
                        raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) - 'sifre_degistir'
  where id = auth.uid();
end $$;
revoke all on function public.sifre_degisti() from public, anon;
grant execute on function public.sifre_degisti() to authenticated;

-- Yetki fonksiyonları: şifresini değiştirmesi gereken kişi işletme/kooperatif verisine erişemez
create or replace function public.uye_mi(p_farm uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select public._sifre_tamam() and exists (select 1 from public.farm_members m
                 where m.farm_id = p_farm and m.user_id = auth.uid() and m.aktif)
$$;
create or replace function public.rol_var_mi(p_farm uuid, p_roller public.uye_rolu[]) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select public._sifre_tamam() and exists (select 1 from public.farm_members m
                 where m.farm_id = p_farm and m.user_id = auth.uid() and m.aktif and m.rol = any (p_roller))
$$;
create or replace function public.kooperatif_yetkili_mi(p_koop uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select public._sifre_tamam() and exists (select 1 from public.kooperatif_yetkilileri y join public.kooperatifler k on k.id = y.kooperatif_id
                 where y.kooperatif_id = p_koop and k.aktif and y.aktif and y.eposta = public._onayli_eposta())
$$;
create or replace function public.kooperatif_yonetici_mi(p_koop uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select public._sifre_tamam() and exists (select 1 from public.kooperatif_yetkilileri y join public.kooperatifler k on k.id = y.kooperatif_id
                 where y.kooperatif_id = p_koop and k.aktif and y.aktif and y.rol = 'yonetici' and y.eposta = public._onayli_eposta())
$$;
create or replace function public._koop_calisan_id(p_koop uuid) returns uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select y.id from public.kooperatif_yetkilileri y join public.kooperatifler k on k.id = y.kooperatif_id
  where public._sifre_tamam() and y.kooperatif_id = p_koop and k.aktif and y.aktif and y.eposta = public._onayli_eposta() limit 1
$$;

-- Hesap açma ve şifre sıfırlama: işaret app_metadata'ya da yazılır, eski şifre özeti saklanır, bcrypt 10 tur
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
  values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_eposta, crypt(p_sifre, gen_salt('bf', 10)), now(),
    '{"provider":"email","providers":["email"],"sifre_degistir":true}', jsonb_build_object('ad_soyad', v_ad, 'sifre_degistir', true, 'personel', true), now(), now(),
    '', '', '', '', '', '', '', '');
  insert into auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id::text, v_id, jsonb_build_object('sub', v_id::text, 'email', v_eposta, 'email_verified', true), 'email', now(), now(), now());
  insert into public._sifre_degisim (user_id, eski_iz) select id, encrypted_password from auth.users where id = v_id
    on conflict (user_id) do update set eski_iz = excluded.eski_iz, zaman = now();

  insert into public.farm_members (farm_id, user_id, rol, ad_soyad) values (p_farm, v_id, p_rol::public.uye_rolu, v_ad);
  insert into public.user_profiles (user_id, kullanici_adi) values (v_id, v_kadi);
  return v_id;
end $$;

create or replace function public.personel_sifre(p_farm uuid, p_user uuid, p_sifre text) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform public._personel_hedef(p_farm, p_user);
  if not public._sifre_uygun(p_sifre) then
    raise exception 'Şifre en az 8 karakter olmalı ve harf ile rakam içermeli.' using errcode = 'P0001';
  end if;
  update auth.users set encrypted_password = crypt(p_sifre, gen_salt('bf', 10)), updated_at = now(),
    raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"sifre_degistir": true}'::jsonb,
    raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"sifre_degistir": true}'::jsonb
  where id = p_user and email like '%@personel.agrovia.invalid';
  if not found then raise exception 'Bu hesabın şifresini kişi kendisi "Şifremi unuttum" ile yeniler (e-postalı hesap).' using errcode = 'P0001'; end if;
  insert into public._sifre_degisim (user_id, eski_iz) select id, encrypted_password from auth.users where id = p_user
    on conflict (user_id) do update set eski_iz = excluded.eski_iz, zaman = now();
  delete from auth.sessions where user_id = p_user; -- açık oturumlar kapanır
end $$;

create or replace function public.koop_calisan_ac(p_koop uuid, p_kullanici text, p_ad text, p_telefon text, p_rol text, p_sifre text) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_uid uuid := gen_random_uuid(); v_id uuid;
  v_kadi text := lower(trim(coalesce(p_kullanici, '')));
  v_ad text := nullif(left(regexp_replace(trim(coalesce(p_ad, '')), '\s+', ' ', 'g'), 120), '');
  v_tel text := nullif(left(trim(coalesce(p_telefon, '')), 20), '');
  v_eposta text;
begin
  perform public._koop_yonetici_sart(p_koop);
  if p_rol is null or p_rol not in ('yonetici', 'personel') then raise exception 'Rol yönetici veya süt toplayıcı olmalı.' using errcode = 'P0001'; end if;
  if v_ad is null or length(v_ad) < 2 then raise exception 'Çalışanın adını soyadını yazın.' using errcode = 'P0001'; end if;
  if v_kadi !~ '^[a-z0-9][a-z0-9._]{2,29}$' then
    raise exception 'Kullanıcı adı 3–30 karakter olmalı; küçük harf, rakam, nokta ve alt çizgi kullanılabilir.' using errcode = 'P0001';
  end if;
  if not public._sifre_uygun(p_sifre) then raise exception 'Şifre en az 8 karakter olmalı ve harf ile rakam içermeli.' using errcode = 'P0001'; end if;
  if (select count(*) from public.kooperatif_yetkilileri where kooperatif_id = p_koop) >= 200 then
    raise exception 'Bir kooperatifte en çok 200 çalışan hesabı açılabilir.' using errcode = '54000';
  end if;
  perform pg_advisory_xact_lock(hashtext('kullanici_adi:' || v_kadi));
  v_eposta := public._personel_eposta(v_kadi);
  if exists (select 1 from public.user_profiles where kullanici_adi = v_kadi) or exists (select 1 from auth.users where email = v_eposta) then
    raise exception 'Bu kullanıcı adı alınmış. Başka bir ad deneyin.' using errcode = 'P0001';
  end if;

  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current, reauthentication_token, phone_change, phone_change_token)
  values ('00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated', v_eposta, crypt(p_sifre, gen_salt('bf', 10)), now(),
    '{"provider":"email","providers":["email"],"sifre_degistir":true}', jsonb_build_object('ad_soyad', v_ad, 'sifre_degistir', true, 'personel', true, 'kooperatif', true), now(), now(),
    '', '', '', '', '', '', '', '');
  insert into auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_uid::text, v_uid, jsonb_build_object('sub', v_uid::text, 'email', v_eposta, 'email_verified', true), 'email', now(), now(), now());
  insert into public._sifre_degisim (user_id, eski_iz) select id, encrypted_password from auth.users where id = v_uid
    on conflict (user_id) do update set eski_iz = excluded.eski_iz, zaman = now();
  insert into public.user_profiles (user_id, kullanici_adi) values (v_uid, v_kadi);
  insert into public.kooperatif_yetkilileri (kooperatif_id, eposta, rol, user_id, ad, telefon, aktif, ana)
  values (p_koop, v_eposta, p_rol, v_uid, v_ad, v_tel, true, false) returning id into v_id;
  return v_id;
end $$;

create or replace function public.koop_calisan_sifre(p_koop uuid, p_id uuid, p_sifre text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare y record;
begin
  perform public._koop_yonetici_sart(p_koop);
  select * into y from public.kooperatif_yetkilileri where id = p_id and kooperatif_id = p_koop;
  if not found then raise exception 'Çalışan bulunamadı.' using errcode = 'P0002'; end if;
  if y.eposta = public._onayli_eposta() then raise exception 'Kendi şifrenizi Ayarlar''dan değiştirin.' using errcode = 'P0001'; end if;
  if y.user_id is null or y.eposta not like '%@personel.agrovia.invalid' then
    raise exception 'Bu hesabın şifresini kişi kendisi "Şifremi unuttum" ile yeniler (e-postalı hesap).' using errcode = 'P0001';
  end if;
  if not public._sifre_uygun(p_sifre) then raise exception 'Şifre en az 8 karakter olmalı ve harf ile rakam içermeli.' using errcode = 'P0001'; end if;
  update auth.users set encrypted_password = crypt(p_sifre, gen_salt('bf', 10)), updated_at = now(),
    raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"sifre_degistir": true}'::jsonb,
    raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"sifre_degistir": true}'::jsonb
  where id = y.user_id and email = y.eposta;
  insert into public._sifre_degisim (user_id, eski_iz) select id, encrypted_password from auth.users where id = y.user_id
    on conflict (user_id) do update set eski_iz = excluded.eski_iz, zaman = now();
  delete from auth.sessions where user_id = y.user_id; -- açık oturumlar kapanır
end $$;

-- ---------- 2) Davet kodu yalnız kooperatif yöneticisine ----------
do $$
declare v_kolon text;
begin
  revoke select on public.kooperatif_uyeleri from authenticated, anon;
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into v_kolon
  from information_schema.columns where table_schema = 'public' and table_name = 'kooperatif_uyeleri' and column_name <> 'davet_kodu';
  execute format('grant select (%s) on public.kooperatif_uyeleri to authenticated', v_kolon);
end $$;

create or replace function public.koop_davet_kodlari(p_koop uuid) returns table (uye_id uuid, davet_kodu text)
language sql stable security definer set search_path = public, pg_temp as $$
  select u.id, u.davet_kodu from public.kooperatif_uyeleri u
  where u.kooperatif_id = p_koop and public.kooperatif_yonetici_mi(p_koop)
$$;
revoke all on function public.koop_davet_kodlari(uuid) from public, anon;
grant execute on function public.koop_davet_kodlari(uuid) to authenticated;

-- ---------- 3) İlaç bekleme tarihleri ----------
create or replace function public._tedavi_bekleme_koru() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or public.yonetici_mi(new.farm_id) then return new; end if;
  if (new.sut_bekleme_bitis, new.et_bekleme_bitis) is distinct from (old.sut_bekleme_bitis, old.et_bekleme_bitis)
     and old.created_by is distinct from auth.uid() then
    raise exception 'İlaç bekleme tarihlerini yalnız kaydı giren kişi veya işletme sahibi/yöneticisi değiştirebilir.' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function public._tedavi_bekleme_koru() from public, anon, authenticated;
drop trigger if exists treatments_bekleme_koru on public.treatments;
create trigger treatments_bekleme_koru before update of sut_bekleme_bitis, et_bekleme_bitis on public.treatments
  for each row execute function public._tedavi_bekleme_koru();

-- ---------- 4) Hayvan silinince görev kalır ----------
do $$
declare v_ad text;
begin
  select c.conname into v_ad from pg_constraint c
  where c.conrelid = 'public.tasks'::regclass and c.contype = 'f' and c.confrelid = 'public.animals'::regclass and c.confdeltype <> 'n';
  if v_ad is not null then
    execute format('alter table public.tasks drop constraint %I', v_ad);
    alter table public.tasks add constraint tasks_animal_id_fkey foreign key (animal_id) references public.animals(id) on delete set null;
  end if;
end $$;
