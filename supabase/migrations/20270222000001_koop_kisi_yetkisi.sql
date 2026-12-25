-- 85. dosya – Canlıda çalıştırıldı: 25 Aralık 2026 (platform planı G4). Kooperatif yetkisi e-postaya değil KİŞİYE bağlanır.
-- Bugün: yetki, kayıttaki adres ile oturumdaki onaylı adres aynıysa verilir; kooperatif_bilgisi() dolu kişi kimliğini de yeniden yazar.
--   • Kişi e-postasını değiştirirse yetkisini kaybeder. • Bıraktığı adresi başkası alıp onaylarsa yetki ona geçer.
-- Sonra: kimlik doluysa yalnız o kişi; boşsa (davet edilmiş, hiç girmemiş) onaylı adres eşleşir ve ilk girişte kimlik yazılır. Dolu kimlik girişle değişmez.
-- Tablo, sütun ve kayıt değişmez; işlevler yenilenir, bir tetikleyici eklenir. Tekrar çalıştırılabilir. Önce 83 ve 84. dosyalar gerekir.
-- Çalıştırmadan önce yapılan sayımda adresi uyuşmayan kayıt yoktu.
do $$ begin
  if to_regprocedure('public.hesabim()') is null or to_regprocedure('public._baska_uyelik(uuid,uuid,uuid,boolean)') is null then
    raise exception 'Önce 83 (hesabim) ve 84 (uyelik_guvenligi) dosyalarını çalıştırın.';
  end if;
end $$;

-- "Bu kooperatif kaydı oturumdaki kişinin mi?" – kararın tek yeri
create or replace function public._yetkili_benim(p_user uuid, p_eposta text) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  -- Hesabın onaylı bir adresi olması her durumda şarttır (bugünkü kural); hangi adres olduğu yalnız ilk bağlanmada önemlidir
  select public._onayli_eposta() is not null and coalesce(case when p_user is not null then p_user = auth.uid() else p_eposta = public._onayli_eposta() end, false)
$$;
revoke all on function public._yetkili_benim(uuid, text) from public, anon, authenticated;

-- Hesap tümden silinince kimlik kendiliğinden boşalır; adres yeniden "davetli" sayılıp sonraki sahibine yetki vermesin diye kayıt kapanır.
-- Platform yöneticisi (ana yetkili) veya kooperatif yöneticisi yeniden açabilir.
create or replace function public._koop_yetkili_kimlik_bosaldi() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if old.user_id is not null and new.user_id is null then new.aktif := false; end if;
  return new;
end $$;
revoke all on function public._koop_yetkili_kimlik_bosaldi() from public, anon, authenticated;
drop trigger if exists koop_yetkili_kimlik_bosaldi on public.kooperatif_yetkilileri;
create trigger koop_yetkili_kimlik_bosaldi before update of user_id on public.kooperatif_yetkilileri
  for each row execute function public._koop_yetkili_kimlik_bosaldi();

create or replace function public.kooperatif_yetkili_mi(p_koop uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select public._sifre_tamam() and exists (select 1 from public.kooperatif_yetkilileri y join public.kooperatifler k on k.id = y.kooperatif_id
                 where y.kooperatif_id = p_koop and k.aktif and y.aktif and public._yetkili_benim(y.user_id, y.eposta))
$$;

create or replace function public.kooperatif_yonetici_mi(p_koop uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select public._sifre_tamam() and exists (select 1 from public.kooperatif_yetkilileri y join public.kooperatifler k on k.id = y.kooperatif_id
                 where y.kooperatif_id = p_koop and k.aktif and y.aktif and y.rol = 'yonetici' and public._yetkili_benim(y.user_id, y.eposta))
$$;

create or replace function public._koop_calisan_id(p_koop uuid) returns uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select y.id from public.kooperatif_yetkilileri y join public.kooperatifler k on k.id = y.kooperatif_id
  where public._sifre_tamam() and y.kooperatif_id = p_koop and k.aktif and y.aktif and public._yetkili_benim(y.user_id, y.eposta)
  order by y.user_id nulls last, y.olusturma limit 1
$$;

create or replace function public._koop_gorunen_ad(p_koop uuid) returns text
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((select coalesce(y.ad, p.kullanici_adi) from public.kooperatif_yetkilileri y
                   left join public.user_profiles p on p.user_id = y.user_id
                   where y.kooperatif_id = p_koop and public._yetkili_benim(y.user_id, y.eposta)
                   order by y.user_id nulls last, y.olusturma limit 1), 'Kooperatif yöneticisi')
$$;

create or replace function public.koop_calisan_guncelle(p_koop uuid, p_id uuid, p_ad text, p_telefon text, p_rol text, p_aktif boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  y record;
  v_ad text := nullif(left(regexp_replace(trim(coalesce(p_ad, '')), '\s+', ' ', 'g'), 120), '');
  v_tel text := nullif(left(trim(coalesce(p_telefon, '')), 20), '');
  v_rol text; v_aktif boolean;
begin
  perform public._koop_yonetici_sart(p_koop);
  select * into y from public.kooperatif_yetkilileri where id = p_id and kooperatif_id = p_koop for update;
  if not found then raise exception 'Çalışan bulunamadı.' using errcode = 'P0002'; end if;
  v_rol := coalesce(p_rol, y.rol); v_aktif := coalesce(p_aktif, y.aktif);
  if v_rol not in ('yonetici', 'personel') then raise exception 'Rol yönetici veya süt toplayıcı olmalı.' using errcode = 'P0001'; end if;
  if v_ad is not null and length(v_ad) < 2 then raise exception 'Adı en az 2 harf olmalı.' using errcode = 'P0001'; end if;
  if (v_rol <> y.rol or v_aktif <> y.aktif) then
    if y.ana then raise exception 'Ana yöneticinin rolü ve durumu değiştirilemez (platform yönetimi değiştirir).' using errcode = 'P0001'; end if;
    if public._yetkili_benim(y.user_id, y.eposta) then raise exception 'Kendi rolünüzü veya durumunuzu değiştiremezsiniz.' using errcode = 'P0001'; end if;
  end if;
  if y.user_id is not null then perform public._hesap_kilit(y.user_id); end if;
  update public.kooperatif_yetkilileri set ad = coalesce(v_ad, ad), telefon = v_tel, rol = v_rol, aktif = v_aktif where id = p_id;
  -- Başka işletmede açık üyeliği varsa yalnız bu kooperatifteki yetkisi kapanır
  if y.user_id is not null and not v_aktif and y.aktif and public._baska_uyelik(y.user_id, null, p_koop, true) then return; end if;
  if y.user_id is not null and y.eposta like '%@personel.agrovia.invalid' and v_aktif <> y.aktif then
    update auth.users set banned_until = case when v_aktif then null else 'infinity'::timestamptz end, updated_at = now()
    where id = y.user_id and email = y.eposta;
  end if;
  if y.user_id is not null and not v_aktif and y.aktif then delete from auth.sessions where user_id = y.user_id; end if;
end $$;

create or replace function public.koop_calisan_sifre(p_koop uuid, p_id uuid, p_sifre text) returns void
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare y record;
begin
  perform public._koop_yonetici_sart(p_koop);
  select * into y from public.kooperatif_yetkilileri where id = p_id and kooperatif_id = p_koop;
  if not found then raise exception 'Çalışan bulunamadı.' using errcode = 'P0002'; end if;
  if public._yetkili_benim(y.user_id, y.eposta) then raise exception 'Kendi şifrenizi Ayarlar''dan değiştirin.' using errcode = 'P0001'; end if;
  if y.user_id is null or y.eposta not like '%@personel.agrovia.invalid' then
    raise exception 'Bu hesabın şifresini kişi kendisi "Şifremi unuttum" ile yeniler (e-postalı hesap).' using errcode = 'P0001';
  end if;
  if not public._sifre_uygun(p_sifre) then raise exception 'Şifre en az 8 karakter olmalı ve harf ile rakam içermeli.' using errcode = 'P0001'; end if;
  perform public._hesap_kilit(y.user_id);
  if public._baska_uyelik(y.user_id, null, p_koop, false) then raise exception 'Bu hesabın şifresini buradan değiştiremezsiniz; kişi başka bir işletmede de kayıtlı. Şifresini kendisi Ayarlar''dan değiştirebilir.' using errcode = 'P0001'; end if;
  update auth.users set encrypted_password = crypt(p_sifre, gen_salt('bf', 10)), updated_at = now(),
    raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"sifre_degistir": true}'::jsonb,
    raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"sifre_degistir": true}'::jsonb
  where id = y.user_id and email = y.eposta;
  insert into public._sifre_degisim (user_id, eski_iz) select id, encrypted_password from auth.users where id = y.user_id
    on conflict (user_id) do update set eski_iz = excluded.eski_iz, zaman = now();
  delete from auth.sessions where user_id = y.user_id; -- açık oturumlar kapanır
end $$;

create or replace function public.koop_calisan_sil(p_koop uuid, p_id uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare y record;
begin
  perform public._koop_yonetici_sart(p_koop);
  select * into y from public.kooperatif_yetkilileri where id = p_id and kooperatif_id = p_koop for update;
  if not found then raise exception 'Çalışan bulunamadı.' using errcode = 'P0002'; end if;
  if y.ana then raise exception 'Ana yönetici kaldırılamaz (platform yönetimi değiştirir).' using errcode = 'P0001'; end if;
  if public._yetkili_benim(y.user_id, y.eposta) then raise exception 'Kendinizi kaldıramazsınız.' using errcode = 'P0001'; end if;
  if y.user_id is not null then perform public._hesap_kilit(y.user_id); end if;
  perform set_config('agrovia.toplu_atama', '1', true);
  update public.kooperatif_uyeleri set toplayici_id = null where toplayici_id = p_id;
  perform set_config('agrovia.toplu_atama', '', true);
  delete from public.kooperatif_yetkilileri where id = p_id;
  if y.user_id is not null then
    if not public._baska_uyelik(y.user_id, null, p_koop, true) then delete from auth.sessions where user_id = y.user_id; end if;
    if y.eposta like '%@personel.agrovia.invalid'
       and not public._baska_uyelik(y.user_id, null, p_koop, false) then
      update auth.users set banned_until = 'infinity'::timestamptz, email = y.user_id::text || '@silindi.agrovia.invalid', updated_at = now(),
        raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"silindi": true}'::jsonb
      where id = y.user_id;
      update auth.identities set identity_data = identity_data || jsonb_build_object('email', y.user_id::text || '@silindi.agrovia.invalid')
      where user_id = y.user_id and provider = 'email';
      delete from public.user_profiles where user_id = y.user_id;
    end if;
  end if;
end $$;

create or replace function public.koop_calisanlar(p_koop uuid)
returns table (id uuid, ad text, telefon text, rol text, aktif boolean, ana boolean, kullanici_adi text, eposta text,
               son_giris timestamptz, uye_sayisi bigint, bugun_uye bigint, bugun_kg numeric, son_kayit timestamptz, ben boolean, olusturma timestamptz)
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v_bugun date := public._tr_bugun();
begin
  perform public._koop_yonetici_sart(p_koop);
  return query
    select y.id, y.ad, y.telefon, y.rol, y.aktif, y.ana, p.kullanici_adi,
           case when y.eposta like '%@personel.agrovia.invalid' then null else y.eposta end,
           u.last_sign_in_at,
           (select count(*) from public.kooperatif_uyeleri ku where ku.toplayici_id = y.id and ku.aktif),
           (select count(*) from public.kooperatif_sut s where s.kooperatif_id = p_koop and s.tarih = v_bugun and y.user_id is not null and s.guncelleyen = y.user_id),
           (select coalesce(sum(s.kg), 0) from public.kooperatif_sut s where s.kooperatif_id = p_koop and s.tarih = v_bugun and y.user_id is not null and s.guncelleyen = y.user_id),
           (select max(g.zaman) from public.kooperatif_sut_gecmis g where g.kooperatif_id = p_koop and y.user_id is not null and g.yapan = y.user_id),
           public._yetkili_benim(y.user_id, y.eposta), y.olusturma
    from public.kooperatif_yetkilileri y
    left join auth.users u on u.id = y.user_id
    left join public.user_profiles p on p.user_id = y.user_id
    where y.kooperatif_id = p_koop
    order by y.ana desc, y.aktif desc, (y.rol = 'yonetici') desc, coalesce(y.ad, p.kullanici_adi, y.eposta);
end $$;

create or replace function public.kooperatif_bilgisi() returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_e text := public._onayli_eposta(); y record;
begin
  if v_e is null then return null; end if;
  select yy.id, yy.kooperatif_id, yy.rol, yy.ad, yy.aktif, yy.ana, k.ad as koop_ad, k.il, k.ilce into y
  from public.kooperatif_yetkilileri yy join public.kooperatifler k on k.id = yy.kooperatif_id
  where public._yetkili_benim(yy.user_id, yy.eposta) and k.aktif order by yy.aktif desc, (yy.rol = 'yonetici') desc, yy.olusturma limit 1;
  if y.id is null then return null; end if;
  update public.kooperatif_yetkilileri set user_id = auth.uid() where eposta = v_e and user_id is null; -- yalnız ilk bağlama; dolu kimlik değişmez
  if not y.aktif then
    if exists (select 1 from public.farm_members m where m.user_id = auth.uid() and m.aktif) then return null; end if;
    return jsonb_build_object('kapali', true, 'ad', y.koop_ad);
  end if;
  return jsonb_build_object('id', y.kooperatif_id, 'ad', y.koop_ad, 'il', y.il, 'ilce', y.ilce, 'rol', y.rol,
                            'calisan_id', y.id, 'calisan_ad', y.ad, 'ana', y.ana);
end $$;

create or replace function public.hesabim() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  with acik as (
    select 'ciftlik' tur, f.id, f.ad, m.rol::text rol, m.rol = 'sahip' ana, null::uuid calisan_id, m.created_at zaman
      from public.farm_members m join public.farms f on f.id = m.farm_id
      where public._sifre_tamam() and m.user_id = auth.uid() and m.aktif
    union all
    select 'kooperatif', k.id, k.ad, y.rol, y.ana, y.id, y.olusturma
      from public.kooperatif_yetkilileri y join public.kooperatifler k on k.id = y.kooperatif_id
      where public._sifre_tamam() and k.aktif and y.aktif and public._yetkili_benim(y.user_id, y.eposta)),
  -- Kapatılmış kooperatif çalışanına, başka açık üyeliği YOKSA, yalnız kooperatifin adı söylenir (kooperatif_bilgisi ile aynı kural)
  kapali as (
    select k.ad from public.kooperatif_yetkilileri y join public.kooperatifler k on k.id = y.kooperatif_id
      where public._sifre_tamam() and k.aktif and not y.aktif and public._yetkili_benim(y.user_id, y.eposta) and not exists (select 1 from acik)
      order by (y.rol = 'yonetici') desc, y.olusturma limit 1)
  select case when auth.uid() is null then null else jsonb_build_object(
    'surum', 1,
    -- Şifresini işletme yöneticisinin verdiği hesap mı (kullanıcı adıyla açılmış)
    'yonetilen', coalesce((select a.email like '%@personel.agrovia.invalid' from auth.users a where a.id = auth.uid()), false),
    'sifre_tamam', public._sifre_tamam(),
    -- ana: çiftlikte işletme sahibi, kooperatifte ana yönetici. Tanınmayan tür veya rol hiçbir ürün almaz.
    'uyelikler', coalesce((select jsonb_agg(jsonb_build_object('tur', tur, 'id', id, 'ad', ad, 'rol', rol, 'ana', ana, 'durum', 'acik', 'calisan_id', calisan_id,
        'urunler', case when tur = 'ciftlik' and rol in ('sahip', 'yonetici', 'personel') then '["farm"]'::jsonb when tur = 'kooperatif' and rol = 'yonetici' then '["coop", "milk"]' when tur = 'kooperatif' and rol = 'personel' then '["milk"]' else '[]' end) order by tur, zaman, id) from acik), '[]'::jsonb)
      || coalesce((select jsonb_agg(jsonb_build_object('tur', 'kooperatif', 'ad', ad, 'durum', 'kapali', 'urunler', '[]'::jsonb)) from kapali), '[]'::jsonb)) end
$$;

create or replace function public._baska_uyelik(p_user uuid, p_farm uuid, p_koop uuid, p_yalniz_acik boolean) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.farm_members m where m.user_id = p_user and m.silindi is null and m.farm_id is distinct from p_farm and (m.aktif or not p_yalniz_acik))
      or exists (select 1 from public.kooperatif_yetkilileri y where y.kooperatif_id is distinct from p_koop and (y.aktif or not p_yalniz_acik)
                 and (y.user_id = p_user or (y.user_id is null and lower(y.eposta) = (select lower(u.email) from auth.users u where u.id = p_user and u.email_confirmed_at is not null))))
$$;

notify pgrst, 'reload schema';
