-- Agrovia 80. veritabanı dosyası – süt toplayıcı (sütçü) davet kodu.
-- Kooperatif yöneticisi sütçünün adını yazar, 8 karakterli bir kod alır (ör. K7M4-PXRT) ve sütçüye iletir. Sütçü kodu yazar,
-- kullanıcı adını ve kendi şifresini belirler; hesabı açılır. Üreticinin kodu 6 karakterdir; uygulama ikisini uzunluğundan ayırır.
-- Kurallar:
-- - Kod TEK KULLANIMLIKTIR, 3 gün geçerlidir, yönetici iptal edebilir. Kodu veren yönetici görevden ayrılırsa kod da geçersiz olur.
-- - Kodun kendisi saklanmaz, yalnız özeti saklanır: yönetici kodu bir kez görür, unutulursa yenisini oluşturur.
-- - Bu kod yalnız "süt toplayıcı" görevi verir; yönetici yetkisi veremez.
-- - Kodu ve hesabı açan iki işlev giriş yapmamış kişiye açıktır (sütçünün henüz hesabı yoktur). Aynı adresten saatte en çok 20 yanlış kod denenir.
-- Yöneticinin kullanıcı adı ve geçici şifreyle hesap açması (koop_calisan_ac) aynen sürer; hesap açan ortak bölüm tek yere alındı.
-- Var olan kayıtlara dokunmaz. Eski ön yüzle de çalışır. Tekrar çalıştırılabilir.
-- 48. dosya (20270116000001_guvenlik_sertlestirme.sql) yeniden çalıştırılırsa bu dosya da yeniden çalıştırılmalı.

do $$ begin
  if to_regprocedure('public.koop_calisan_ac(uuid, text, text, text, text, text)') is null or to_regprocedure('public._istek_ip()') is null
     or to_regprocedure('public._koop_calisan_id(uuid)') is null then
    raise exception 'Önce önceki veritabanı dosyaları çalıştırılmalı.';
  end if;
end $$;

-- ---------------------------------------------------------------- 1) Tablolar (doğrudan erişim yok; yalnız aşağıdaki işlevler)
create table if not exists public.kooperatif_sutcu_davetleri (
  id uuid primary key default gen_random_uuid(),
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  ad text not null check (length(ad) between 2 and 120),
  telefon text check (telefon is null or length(telefon) <= 20),
  kod_iz text not null,
  bitis timestamptz not null,
  veren uuid references public.kooperatif_yetkilileri(id) on delete cascade,
  olusturma timestamptz not null default now(),
  kullanma timestamptz
);
create unique index if not exists kooperatif_sutcu_davetleri_kod on public.kooperatif_sutcu_davetleri (kod_iz);
create index if not exists kooperatif_sutcu_davetleri_koop on public.kooperatif_sutcu_davetleri (kooperatif_id, olusturma);
create index if not exists kooperatif_sutcu_davetleri_veren on public.kooperatif_sutcu_davetleri (veren);
alter table public.kooperatif_sutcu_davetleri enable row level security;
revoke all on public.kooperatif_sutcu_davetleri from public, anon, authenticated;
comment on table public.kooperatif_sutcu_davetleri is 'Süt toplayıcı davetleri. kod_iz kodun sha256 özetidir; kodun kendisi saklanmaz.';

create table if not exists public.sutcu_kod_denemeleri (
  id bigint generated always as identity primary key,
  ip text not null default '',
  zaman timestamptz not null default now()
);
create index if not exists sutcu_kod_denemeleri_ip on public.sutcu_kod_denemeleri (ip, zaman);
alter table public.sutcu_kod_denemeleri enable row level security;
revoke all on public.sutcu_kod_denemeleri from public, anon, authenticated;

-- ---------------------------------------------------------------- 2) Ortak hesap açma
-- p_gecici: şifreyi yönetici verdiyse true (ilk girişte değiştirilir), kişi kendisi belirlediyse false
create or replace function public._koop_calisan_olustur(p_koop uuid, p_kullanici text, p_ad text, p_telefon text, p_rol text, p_sifre text, p_gecici boolean) returns uuid
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare
  v_uid uuid := gen_random_uuid(); v_id uuid;
  v_kadi text := lower(trim(coalesce(p_kullanici, '')));
  v_ad text := nullif(left(regexp_replace(trim(coalesce(p_ad, '')), '\s+', ' ', 'g'), 120), '');
  v_tel text := nullif(left(trim(coalesce(p_telefon, '')), 20), '');
  v_eposta text;
begin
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
    '{"provider":"email","providers":["email"]}'::jsonb || case when p_gecici then '{"sifre_degistir":true}'::jsonb else '{}'::jsonb end,
    jsonb_build_object('ad_soyad', v_ad, 'personel', true, 'kooperatif', true) || case when p_gecici then '{"sifre_degistir":true}'::jsonb else '{}'::jsonb end, now(), now(),
    '', '', '', '', '', '', '', '');
  insert into auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_uid::text, v_uid, jsonb_build_object('sub', v_uid::text, 'email', v_eposta, 'email_verified', true), 'email', now(), now(), now());
  if p_gecici then
    insert into public._sifre_degisim (user_id, eski_iz) select id, encrypted_password from auth.users where id = v_uid
      on conflict (user_id) do update set eski_iz = excluded.eski_iz, zaman = now();
  end if;
  insert into public.user_profiles (user_id, kullanici_adi) values (v_uid, v_kadi);
  insert into public.kooperatif_yetkilileri (kooperatif_id, eposta, rol, user_id, ad, telefon, aktif, ana)
  values (p_koop, v_eposta, p_rol, v_uid, v_ad, v_tel, true, false) returning id into v_id;
  return v_id;
end $$;
revoke all on function public._koop_calisan_olustur(uuid, text, text, text, text, text, boolean) from public, anon, authenticated;

-- Yöneticinin hesap açması: davranışı değişmedi
create or replace function public.koop_calisan_ac(p_koop uuid, p_kullanici text, p_ad text, p_telefon text, p_rol text, p_sifre text) returns uuid
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
begin
  perform public._koop_yonetici_sart(p_koop);
  return public._koop_calisan_olustur(p_koop, p_kullanici, p_ad, p_telefon, p_rol, p_sifre, true);
end $$;
revoke all on function public.koop_calisan_ac(uuid, text, text, text, text, text) from public, anon;
grant execute on function public.koop_calisan_ac(uuid, text, text, text, text, text) to authenticated;

-- ---------------------------------------------------------------- 3) Kod
create or replace function public._sutcu_kod_uret() returns text
language plpgsql volatile set search_path = public, pg_temp as $$
declare v text;
begin
  -- iki üretici kodundan (12 karışmayan karakter) 8'i alınır: 24^8, yaklaşık 110 milyar olasılık
  v := replace(public._koop_davet_kodu_bicim() || public._koop_davet_kodu_bicim(), '-', '');
  return substr(v, 1, 4) || '-' || substr(v, 5, 4);
end $$;
revoke all on function public._sutcu_kod_uret() from public, anon, authenticated;

create or replace function public._sutcu_kod_iz(p_kod text) returns text
language sql immutable set search_path = public, pg_temp as $$
  select encode(sha256(convert_to('sutcu:' || regexp_replace(upper(coalesce(p_kod, '')), '[^A-Z0-9]', '', 'g'), 'UTF8')), 'hex') $$;
revoke all on function public._sutcu_kod_iz(text) from public, anon, authenticated;

-- Geçerli davet: kullanılmamış, süresi dolmamış, kooperatifi ve kodu veren yöneticisi etkin
create or replace function public._sutcu_davet_bul(p_kod text) returns uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select d.id from public.kooperatif_sutcu_davetleri d join public.kooperatifler k on k.id = d.kooperatif_id
    join public.kooperatif_yetkilileri y on y.id = d.veren and y.kooperatif_id = d.kooperatif_id
  where d.kod_iz = public._sutcu_kod_iz(p_kod) and d.kullanma is null and d.bitis > now() and k.aktif and y.aktif and y.rol = 'yonetici' $$;
revoke all on function public._sutcu_davet_bul(text) from public, anon, authenticated;

-- ---------------------------------------------------------------- 4) Yönetici: kod ver / yenile, bekleyenleri gör, iptal et
-- p_id verilirse o davetin kodu yenilenir (eski kod o anda geçersiz olur). Kod yalnız bu cevapta görünür.
create or replace function public.koop_sutcu_davet_ver(p_koop uuid, p_ad text, p_telefon text, p_id uuid default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_ad text := nullif(left(regexp_replace(trim(coalesce(p_ad, '')), '\s+', ' ', 'g'), 120), '');
  v_tel text := nullif(left(trim(coalesce(p_telefon, '')), 20), '');
  v_kod text := public._sutcu_kod_uret(); v_bitis timestamptz := now() + interval '3 days'; v_id uuid; v_veren uuid;
begin
  perform public._koop_yonetici_sart(p_koop);
  v_veren := public._koop_calisan_id(p_koop);
  if p_id is not null then
    update public.kooperatif_sutcu_davetleri set kod_iz = public._sutcu_kod_iz(v_kod), bitis = v_bitis, veren = v_veren
      where id = p_id and kooperatif_id = p_koop and kullanma is null returning id, ad into v_id, v_ad;
    if v_id is null then raise exception 'Bu davet artık yok ya da kullanılmış. Listeyi yenileyin.' using errcode = 'P0001'; end if;
  else
    if v_ad is null or length(v_ad) < 2 then raise exception 'Sütçünün adını soyadını yazın.' using errcode = 'P0001'; end if;
    delete from public.kooperatif_sutcu_davetleri where kooperatif_id = p_koop and bitis < now() - interval '30 days';
    if (select count(*) from public.kooperatif_sutcu_davetleri where kooperatif_id = p_koop and kullanma is null) >= 50 then
      raise exception 'Bekleyen 50 davet var. Kullanılmayanları iptal edip yeniden deneyin.' using errcode = '54000';
    end if;
    insert into public.kooperatif_sutcu_davetleri (kooperatif_id, ad, telefon, kod_iz, bitis, veren)
      values (p_koop, v_ad, v_tel, public._sutcu_kod_iz(v_kod), v_bitis, v_veren) returning id into v_id;
  end if;
  return jsonb_build_object('id', v_id, 'ad', v_ad, 'kod', v_kod, 'bitis', v_bitis);
end $$;
revoke all on function public.koop_sutcu_davet_ver(uuid, text, text, uuid) from public, anon;
grant execute on function public.koop_sutcu_davet_ver(uuid, text, text, uuid) to authenticated;

-- Henüz kullanılmamış davetler (süresi dolanlar da görünür; yönetici yeniler ya da siler). Kod dönmez.
create or replace function public.koop_sutcu_davetleri(p_koop uuid)
returns table (id uuid, ad text, telefon text, bitis timestamptz, gecerli boolean)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  perform public._koop_yonetici_sart(p_koop);
  return query select d.id, d.ad, d.telefon, d.bitis, d.bitis > now() and coalesce(y.aktif and y.rol = 'yonetici', false)
    from public.kooperatif_sutcu_davetleri d left join public.kooperatif_yetkilileri y on y.id = d.veren
    where d.kooperatif_id = p_koop and d.kullanma is null and d.bitis > now() - interval '30 days' order by d.olusturma desc;
end $$;
revoke all on function public.koop_sutcu_davetleri(uuid) from public, anon;
grant execute on function public.koop_sutcu_davetleri(uuid) to authenticated;

create or replace function public.koop_sutcu_davet_iptal(p_koop uuid, p_id uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform public._koop_yonetici_sart(p_koop);
  delete from public.kooperatif_sutcu_davetleri where id = p_id and kooperatif_id = p_koop and kullanma is null;
  if not found then raise exception 'Bu davet artık yok ya da kullanılmış. Listeyi yenileyin.' using errcode = 'P0001'; end if;
end $$;
revoke all on function public.koop_sutcu_davet_iptal(uuid, uuid) from public, anon;
grant execute on function public.koop_sutcu_davet_iptal(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------- 5) Sütçü: koda bak, hesabını aç (giriş yapmadan)
-- Hatalar istisna değil cevap olarak döner: istisna, deneme kaydını da geri alırdı.
create or replace function public._sutcu_deneme_doldu() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select count(*) >= 20 from public.sutcu_kod_denemeleri where ip = public._istek_ip() and zaman > now() - interval '1 hour' $$;
revoke all on function public._sutcu_deneme_doldu() from public, anon, authenticated;

create or replace function public._sutcu_yanlis_kod() returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  delete from public.sutcu_kod_denemeleri where zaman < now() - interval '1 day';
  insert into public.sutcu_kod_denemeleri (ip) values (public._istek_ip());
  return jsonb_build_object('hata', 'Bu kod geçerli değil. Yanlış yazılmış, süresi dolmuş ya da kullanılmış olabilir; kooperatif yöneticinizden yeni kod isteyin.');
end $$;
revoke all on function public._sutcu_yanlis_kod() from public, anon, authenticated;

create or replace function public.sutcu_davet_bak(p_kod text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_id uuid;
begin
  if public._sutcu_deneme_doldu() then return jsonb_build_object('hata', 'Çok fazla yanlış kod denendi. Bir saat sonra tekrar deneyin.'); end if;
  v_id := public._sutcu_davet_bul(p_kod);
  if v_id is null then return public._sutcu_yanlis_kod(); end if;
  return (select jsonb_build_object('kooperatif', k.ad, 'ad', d.ad, 'bitis', d.bitis)
    from public.kooperatif_sutcu_davetleri d join public.kooperatifler k on k.id = d.kooperatif_id where d.id = v_id);
end $$;
revoke all on function public.sutcu_davet_bak(text) from public;
grant execute on function public.sutcu_davet_bak(text) to anon, authenticated;

create or replace function public.sutcu_davet_kullan(p_kod text, p_kullanici text, p_sifre text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_id uuid; d public.kooperatif_sutcu_davetleri;
begin
  if public._sutcu_deneme_doldu() then return jsonb_build_object('hata', 'Çok fazla yanlış kod denendi. Bir saat sonra tekrar deneyin.'); end if;
  v_id := public._sutcu_davet_bul(p_kod);
  -- Satır kilitlenir ve yeniden bakılır: aynı kodu aynı anda iki kişi kullanamaz, iptal edilen kod kullanılamaz
  if v_id is not null then
    select * into d from public.kooperatif_sutcu_davetleri where id = v_id for update;
    v_id := public._sutcu_davet_bul(p_kod);
  end if;
  if v_id is null then return public._sutcu_yanlis_kod(); end if;
  begin
    perform public._koop_calisan_olustur(d.kooperatif_id, p_kullanici, d.ad, d.telefon, 'personel', p_sifre, false);
  exception when raise_exception or program_limit_exceeded then
    return jsonb_build_object('hata', sqlerrm); -- ör. kullanıcı adı alınmış: kod harcanmaz
  end;
  update public.kooperatif_sutcu_davetleri set kullanma = now() where id = v_id;
  return jsonb_build_object('tamam', true, 'kullanici', lower(trim(p_kullanici)));
end $$;
revoke all on function public.sutcu_davet_kullan(text, text, text) from public;
grant execute on function public.sutcu_davet_kullan(text, text, text) to anon, authenticated;

notify pgrst, 'reload schema';
