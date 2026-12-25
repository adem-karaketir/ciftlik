-- 84. dosya – ÜYELİK GÜVENLİĞİ (platform planı G1, G2, G3, G9). Canlıda çalıştırıldı: 25 Aralık 2026.
-- Tekrar çalıştırılabilir. Tablo, sütun ve satır değişmez; yalnız işlevler yenilenir. Önyüz değişikliği gerekmez.
--   G1  Bir işletme, başka işletmede de kayıtlı kişinin şifresini sıfırlayamaz (yoksa onun öbür işletmesine girebilirdi).
--   G2  "Pasifleştir" yalnız o işletmedeki yetkiyi kapatır; başka açık üyeliği olanın hesabı ve oturumu sürer.
--   G3  Kullanıcı adıyla açılmış hesap (personel, süt toplayıcı) çiftlik kuramaz.
--   G9  Personel silmek, kişinin kooperatif hesabını kapatmaz; "son üyelik mi" kararı iki üründe de tek yerden verilir.
-- Bugün kullanıcı adlı hesaplar tek işletmeye ait olduğu için G1, G2 ve G9 günlük kullanımda fark yaratmaz; G3 bugün de geçerlidir.
-- Yetkiyi DARALTAN düzeltmedir: sorun çıkarsa eski güvensiz işlev geri yüklenmez, ileriye dönük düzeltilir.

-- Kişinin, verilen işletme DIŞINDA üyeliği var mı? p_yalniz_acik: pasif üyelik sayılmasın
create or replace function public._baska_uyelik(p_user uuid, p_farm uuid, p_koop uuid, p_yalniz_acik boolean) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.farm_members m where m.user_id = p_user and m.silindi is null and m.farm_id is distinct from p_farm and (m.aktif or not p_yalniz_acik))
      or exists (select 1 from public.kooperatif_yetkilileri y where y.kooperatif_id is distinct from p_koop and (y.aktif or not p_yalniz_acik)
                 and (y.user_id = p_user or lower(y.eposta) = (select lower(u.email) from auth.users u where u.id = p_user)))
$$;
revoke all on function public._baska_uyelik(uuid, uuid, uuid, boolean) from public, anon, authenticated;

-- İki işletme aynı kişiyi aynı anda çıkarırsa ikisi de "öbüründe var" demesin: karar hesap satırı kilitlenerek sırayla verilir
create or replace function public._hesap_kilit(p_user uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$ begin perform 1 from auth.users where id = p_user for update; end $$;
revoke all on function public._hesap_kilit(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------- G1: şifre sıfırlama
create or replace function public.personel_sifre(p_farm uuid, p_user uuid, p_sifre text) returns void
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
begin
  perform public._personel_hedef(p_farm, p_user);
  if not public._sifre_uygun(p_sifre) then
    raise exception 'Şifre en az 8 karakter olmalı ve harf ile rakam içermeli.' using errcode = 'P0001';
  end if;
  perform public._hesap_kilit(p_user);
  if public._baska_uyelik(p_user, p_farm, null, false) then raise exception 'Bu hesabın şifresini buradan değiştiremezsiniz; kişi başka bir işletmede de kayıtlı. Şifresini kendisi Ayarlar''dan değiştirebilir.' using errcode = 'P0001'; end if;
  update auth.users set encrypted_password = crypt(p_sifre, gen_salt('bf', 10)), updated_at = now(),
    raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"sifre_degistir": true}'::jsonb,
    raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"sifre_degistir": true}'::jsonb
  where id = p_user and email like '%@personel.agrovia.invalid';
  if not found then raise exception 'Bu hesabın şifresini kişi kendisi "Şifremi unuttum" ile yeniler (e-postalı hesap).' using errcode = 'P0001'; end if;
  insert into public._sifre_degisim (user_id, eski_iz) select id, encrypted_password from auth.users where id = p_user
    on conflict (user_id) do update set eski_iz = excluded.eski_iz, zaman = now();
  delete from auth.sessions where user_id = p_user; -- açık oturumlar kapanır
end $$;

create or replace function public.koop_calisan_sifre(p_koop uuid, p_id uuid, p_sifre text) returns void
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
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

-- ---------------------------------------------------------------- G2: pasifleştirme
create or replace function public.personel_durum(p_farm uuid, p_user uuid, p_aktif boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform public._personel_hedef(p_farm, p_user);
  -- kilit sırası personel_sil ile aynı (önce üyelik, sonra hesap): iki yönetici aynı anda işlem yaparsa birbirini kilitlemesin
  perform 1 from public.farm_members where farm_id = p_farm and user_id = p_user for update;
  perform public._hesap_kilit(p_user);
  update public.farm_members set aktif = coalesce(p_aktif, false) where farm_id = p_farm and user_id = p_user;
  -- Başka işletmede açık üyeliği varsa yalnız bu işletmedeki yetkisi kapanır; hesabı ve oturumu sürer (tablo kuralları üyeliğe bakar)
  if not coalesce(p_aktif, false) and public._baska_uyelik(p_user, p_farm, null, true) then return; end if;
  update auth.users set banned_until = case when coalesce(p_aktif, false) then null else 'infinity'::timestamptz end, updated_at = now()
  where id = p_user and email like '%@personel.agrovia.invalid';
  if not coalesce(p_aktif, false) then delete from auth.sessions where user_id = p_user; end if;
end $$;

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
    if y.eposta = public._onayli_eposta() then raise exception 'Kendi rolünüzü veya durumunuzu değiştiremezsiniz.' using errcode = 'P0001'; end if;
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

-- ---------------------------------------------------------------- G9: çıkarma
create or replace function public.personel_sil(p_farm uuid, p_user uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_rol public.uye_rolu;
  v_personel boolean;
  v_baska boolean;
begin
  if not public.yonetici_mi(p_farm) then
    raise exception 'Kullanıcıyı yalnız işletme sahibi veya yönetici çıkarabilir.' using errcode = '42501';
  end if;
  if p_user = auth.uid() then raise exception 'Kendinizi işletmeden çıkaramazsınız.' using errcode = 'P0001'; end if;
  select rol into v_rol from public.farm_members where farm_id = p_farm and user_id = p_user and silindi is null for update;
  if not found then raise exception 'Bu kullanıcı işletmenizde bulunamadı.' using errcode = 'P0001'; end if;
  if v_rol = 'sahip' then raise exception 'İşletme sahibi çıkarılamaz.' using errcode = 'P0001'; end if;
  if v_rol = 'yonetici' and not public.sahip_mi(p_farm) then
    raise exception 'Yöneticiyi yalnız işletme sahibi çıkarabilir.' using errcode = 'P0001';
  end if;

  perform public._hesap_kilit(p_user);
  update public.farm_members set aktif = false, silindi = now(), silen = auth.uid() where farm_id = p_farm and user_id = p_user;
  -- Yapılmamış görevleri herkese aç
  update public.tasks set atanan = null, updated_at = now() where farm_id = p_farm and atanan = p_user and durum = 'bekliyor';

  -- Açık başka üyelik (çiftlik veya kooperatif) varsa oturum kapatılmaz; "son üyelik mi" kararı iki üründe de aynı yerde verilir
  if not public._baska_uyelik(p_user, p_farm, null, true) then delete from auth.sessions where user_id = p_user; end if;
  -- Kullanıcı adıyla açılmış personel hesabı başka işletmede yoksa kalıcı olarak kapatılır, kullanıcı adı boşa çıkar
  select email like '%@personel.agrovia.invalid' into v_personel from auth.users where id = p_user;
  v_baska := public._baska_uyelik(p_user, p_farm, null, false);
  if coalesce(v_personel, false) and not v_baska then
    update auth.users set banned_until = 'infinity'::timestamptz, email = p_user::text || '@silindi.agrovia.invalid', updated_at = now(),
      raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"silindi": true}'::jsonb
    where id = p_user;
    update auth.identities set identity_data = identity_data || jsonb_build_object('email', p_user::text || '@silindi.agrovia.invalid')
    where user_id = p_user and provider = 'email';
    delete from public.user_profiles where user_id = p_user;
  end if;
end $$;

create or replace function public.koop_calisan_sil(p_koop uuid, p_id uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare y record;
begin
  perform public._koop_yonetici_sart(p_koop);
  select * into y from public.kooperatif_yetkilileri where id = p_id and kooperatif_id = p_koop for update;
  if not found then raise exception 'Çalışan bulunamadı.' using errcode = 'P0002'; end if;
  if y.ana then raise exception 'Ana yönetici kaldırılamaz (platform yönetimi değiştirir).' using errcode = 'P0001'; end if;
  if y.eposta = public._onayli_eposta() then raise exception 'Kendinizi kaldıramazsınız.' using errcode = 'P0001'; end if;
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

-- ---------------------------------------------------------------- G3: çiftlik kurma
create or replace function public.isletme_olustur(p_ad text, p_ad_soyad text default null) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_id uuid;
  v_ad text := regexp_replace(trim(coalesce(p_ad, '')), '\s+', ' ', 'g');
begin
  if auth.uid() is null then
    raise exception 'Oturum bulunamadı. Lütfen yeniden giriş yapın.' using errcode = '42501';
  end if;
  -- Aynı anda iki istek gelirse ikinci işletme oluşmasın
  perform pg_advisory_xact_lock(hashtext('isletme_olustur:' || auth.uid()::text));
  if exists (select 1 from public.farm_members where user_id = auth.uid()) then
    raise exception 'Bu hesap zaten bir işletmeye bağlı.' using errcode = 'P0001';
  end if;
  -- Kullanıcı adıyla açılmış hesap (personel, süt toplayıcı) çiftlik kuramaz: şifresini onu açan işletme sıfırlayabilir, yani kurulan çiftliğe de girebilirdi
  if public._onayli_eposta() is null then
    raise exception 'Çiftlik kurmak için önce e-posta adresinizi onaylayın.' using errcode = 'P0001';
  end if;
  if public._onayli_eposta() like '%@personel.agrovia.invalid' then
    raise exception 'Bu hesap size bir işletme tarafından açılmış. Kendi çiftliğinizi kurmak için kendi e-postanızla yeni hesap açın.' using errcode = 'P0001';
  end if;
  if length(v_ad) < 2 or length(v_ad) > 120 then
    raise exception 'İşletme adı 2–120 karakter olmalı.' using errcode = 'P0001';
  end if;

  insert into public.farms (ad, kurulum_tamam, created_by) values (v_ad, false, auth.uid()) returning id into v_id;
  insert into public.farm_members (farm_id, user_id, rol, ad_soyad)
    values (v_id, auth.uid(), 'sahip', nullif(left(trim(coalesce(p_ad_soyad, '')), 120), ''));
  return v_id;
end $$;

notify pgrst, 'reload schema';
