-- =====================================================================
-- Agrovia – Sürüm 3.63: Kullanıcıyı işletmeden çıkarma (silme)
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run.
-- Önce 20261210000001_personel.sql ve 20261211000001_cevrimici.sql çalıştırılmış olmalıdır.
--
-- * İşletme sahibi, sahip olmayan her kullanıcıyı; yönetici yalnız sınırlı personeli işletmeden çıkarabilir.
--   Kimse kendini ve işletme sahibini çıkaramaz.
-- * Çıkarılan kullanıcı listede görünmez, giriş yapamaz ve işletmenin hiçbir verisini göremez; açık oturumları kapanır.
--   Kullanıcı adıyla açılmış personel hesabı kalıcı olarak kapatılır ve kullanıcı adı yeniden kullanılabilir olur.
-- * Kullanıcının girdiği kayıtlar SİLİNMEZ; işlem geçmişinde adı görünmeye devam eder (üyelik satırı "silindi" işaretiyle kalır).
-- * Ona atanmış, henüz yapılmamış görevler "herkese" açılır.
-- * Çıkarma geri alınamaz (geri alınabilir olan "Pasifleştir"dir). Kullanıcı sayısı paketteki sınırdan düşer.
-- * Yönetici artık kullanıcı listesini görebilir (personel_listesi); hesap açma, şifre, yetki ve pasifleştirme yine yalnız sahiptedir.
-- Uygulama bu dosya çalıştırılmadan da çalışır; "İşletmeden çıkar" düğmesi "SQL eki gerekli" der.
-- =====================================================================

alter table public.farm_members add column if not exists silindi timestamptz;
alter table public.farm_members add column if not exists silen uuid;

-- Sahip işlemlerinde hedef: aynı işletmenin sahip olmayan, çıkarılmamış üyesi
create or replace function public._personel_hedef(p_farm uuid, p_user uuid) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.sahip_mi(p_farm) then raise exception 'Bu işlemi yalnız işletme sahibi yapabilir.' using errcode = '42501'; end if;
  if not exists (select 1 from public.farm_members where farm_id = p_farm and user_id = p_user and rol <> 'sahip' and silindi is null) then
    raise exception 'Bu kullanıcı işletmenizin personeli değil.' using errcode = 'P0001';
  end if;
end $$;
revoke all on function public._personel_hedef(uuid, uuid) from public, anon, authenticated;

-- Kullanıcıyı işletmeden çıkar
create or replace function public.personel_sil(p_farm uuid, p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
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

  update public.farm_members set aktif = false, silindi = now(), silen = auth.uid() where farm_id = p_farm and user_id = p_user;
  -- Yapılmamış görevleri herkese aç
  update public.tasks set atanan = null, updated_at = now() where farm_id = p_farm and atanan = p_user and durum = 'bekliyor';
  delete from auth.sessions where user_id = p_user;

  -- Kullanıcı adıyla açılmış personel hesabı başka işletmede yoksa kalıcı olarak kapatılır, kullanıcı adı boşa çıkar
  select email like '%@personel.agrovia.invalid' into v_personel from auth.users where id = p_user;
  select exists (select 1 from public.farm_members where user_id = p_user and silindi is null) into v_baska;
  if coalesce(v_personel, false) and not v_baska then
    update auth.users set banned_until = 'infinity'::timestamptz, email = p_user::text || '@silindi.agrovia.invalid', updated_at = now(),
      raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"silindi": true}'::jsonb
    where id = p_user;
    update auth.identities set identity_data = identity_data || jsonb_build_object('email', p_user::text || '@silindi.agrovia.invalid')
    where user_id = p_user and provider = 'email';
    delete from public.user_profiles where user_id = p_user;
  end if;
end $$;
revoke all on function public.personel_sil(uuid, uuid) from public, anon;

-- Çıkarılan üyelik uygulamadan doğrudan geri açılamaz, silindi işareti elle değiştirilemez
create or replace function public.silinen_uye_koru() returns trigger language plpgsql as $$
begin
  if current_user not in ('authenticated', 'anon') then return coalesce(new, old); end if;
  if tg_op = 'DELETE' then return old; end if;
  if old.silindi is not null then raise exception 'İşletmeden çıkarılan kullanıcı yeniden açılamaz; yeni hesap açın.' using errcode = 'P0001'; end if;
  if new.silindi is distinct from old.silindi or new.silen is distinct from old.silen then
    raise exception 'Kullanıcıyı çıkarmak için "İşletmeden çıkar" kullanın.' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists farm_members_silinen_koru on public.farm_members;
create trigger farm_members_silinen_koru before update on public.farm_members for each row execute function public.silinen_uye_koru();
grant execute on function public.personel_sil(uuid, uuid) to authenticated;

-- Kullanıcı listesi: sahip ve yönetici görür; çıkarılanlar da döner (işlem geçmişinde adları görünsün), "silindi" işaretiyle
drop function if exists public.personel_listesi(uuid);
create function public.personel_listesi(p_farm uuid)
returns table (user_id uuid, ad_soyad text, rol text, aktif boolean, kullanici_adi text, eposta text, son_giris timestamptz, ben boolean, son_gorulme timestamptz, silindi boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.yonetici_mi(p_farm) then raise exception 'Kullanıcı listesini yalnız işletme sahibi ve yönetici görür.' using errcode = '42501'; end if;
  return query
    select m.user_id, m.ad_soyad, m.rol::text, m.aktif, p.kullanici_adi,
           case when u.email like '%@personel.agrovia.invalid' or u.email like '%@silindi.agrovia.invalid' then null else u.email::text end,
           u.last_sign_in_at, m.user_id = auth.uid(), g.zaman, m.silindi is not null
    from public.farm_members m
    join auth.users u on u.id = m.user_id
    left join public.user_profiles p on p.user_id = m.user_id
    left join public.son_gorulme g on g.user_id = m.user_id
    where m.farm_id = p_farm
    order by (m.rol = 'sahip') desc, m.aktif desc, m.ad_soyad;
end $$;
revoke all on function public.personel_listesi(uuid) from public, anon;
grant execute on function public.personel_listesi(uuid) to authenticated;

notify pgrst, 'reload schema';
