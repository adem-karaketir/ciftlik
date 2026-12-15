-- Sürüm 4.33 (55. dosya) – kooperatif pilotu hazırlığı
--  1) Davet kodu güvenli rastgele sayıyla üretilir (random() yerine gen_random_uuid(); ek eklenti gerekmez).
--  2) Davet kodu 30 gün geçerlidir (davet_bitis). Süresi dolan kodla bağlanılamaz; yönetici "Yeni kod" ile yeniler.
--     Mevcut kodlara bu dosya çalıştığı andan itibaren 30 gün süre verilir.
--  3) koop_davet_bilgi: yönetici kod ile son geçerlilik tarihini birlikte alır (eski koop_davet_kodlari aynen kalır).
--  4) koop_davet_yenile: yönetici, bağlanmamış üyenin kodunu yeniler (yeni kod + 30 gün).
--  5) Üye telefonu için biçim denetimi (yalnız rakam, boşluk, +, -, parantez); eski kayıtlar için NOT VALID.
-- Tekrar çalıştırılabilir.

create or replace function public._koop_davet_kodu_bicim() returns text
language plpgsql volatile set search_path = public, pg_temp as $$
declare
  v_harf constant text := 'ACDEFGHJKMNPRTUVWXY34679'; -- 24 karışmayan karakter
  v_kod text := ''; v_b bytea; v_i int; v_x int;
begin
  while length(v_kod) < 6 loop
    v_b := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
    -- uuid'nin sürüm/çeşit bitleri (6. ve 8. bayt) atlanır; 240 ve üstü reddedilir (eşit dağılım)
    foreach v_i in array array[0,1,2,3,4,5,7,9,10,11,12,13,14,15] loop
      v_x := get_byte(v_b, v_i);
      if v_x < 240 and length(v_kod) < 6 then v_kod := v_kod || substr(v_harf, 1 + (v_x % 24), 1); end if;
    end loop;
  end loop;
  return substr(v_kod, 1, 3) || '-' || substr(v_kod, 4, 3);
end $$;

alter table public.kooperatif_uyeleri add column if not exists davet_bitis timestamptz;
update public.kooperatif_uyeleri set davet_bitis = now() + interval '30 days' where davet_bitis is null;
alter table public.kooperatif_uyeleri alter column davet_bitis set default now() + interval '30 days';

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'kooperatif_uyeleri_telefon_bicim') then
    alter table public.kooperatif_uyeleri add constraint kooperatif_uyeleri_telefon_bicim
      check (telefon is null or telefon ~ '^[0-9 +()-]{7,20}$') not valid;
  end if;
end $$;

-- Çalışan kodu ve süresini değiştiremez; yeni üyede ikisi de sunucuda verilir
create or replace function public._koop_uye_koru() returns trigger language plpgsql as $$
begin
  if current_user = 'authenticated' then
    if tg_op = 'INSERT' then
      new.farm_id := null; new.davet_kodu := public._koop_davet_kodu_bicim(); new.davet_bitis := now() + interval '30 days';
      new.bagli_sut := false; new.tank_paylas := false; new.tank_degisim := null;
    else
      new.farm_id := old.farm_id; new.davet_kodu := old.davet_kodu; new.davet_bitis := old.davet_bitis; new.kooperatif_id := old.kooperatif_id;
      new.bagli_sut := old.bagli_sut; new.tank_paylas := old.tank_paylas; new.tank_degisim := old.tank_degisim;
    end if;
  end if;
  if tg_op = 'UPDATE' and new.farm_id is distinct from old.farm_id then new.tank_paylas := false; end if;
  return new;
end $$;

-- Bağlanma: süresi dolan kod reddedilir (aynı çiftlik yeniden bağlanıyorsa süre aranmaz)
create or replace function public.kooperatif_baglan(p_kod text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_farm uuid := public._sahip_ciftlik(); v_kod text; u record;
begin
  if v_farm is null then raise exception 'Kooperatife yalnız çiftlik sahibi bağlanabilir.' using errcode = '42501'; end if;
  if (select count(*) from public.kooperatif_kod_denemeleri where user_id = auth.uid() and zaman > now() - interval '1 hour') >= 10 then
    raise exception 'Çok fazla yanlış davet kodu denendi. Bir saat sonra tekrar deneyin.' using errcode = '54000';
  end if;
  v_kod := upper(regexp_replace(coalesce(p_kod, ''), '[^A-Za-z0-9]', '', 'g'));
  if length(v_kod) <> 6 then raise exception 'Davet kodu 6 karakterdir (ör. K7M-4PX).' using errcode = '22023'; end if;
  v_kod := substr(v_kod, 1, 3) || '-' || substr(v_kod, 4, 3);
  select ku.id, ku.uye_no, ku.ad, ku.farm_id, ku.aktif, ku.davet_bitis, k.ad as koop_ad, k.aktif as koop_aktif into u
  from public.kooperatif_uyeleri ku join public.kooperatifler k on k.id = ku.kooperatif_id where ku.davet_kodu = v_kod;
  if u.id is null or not u.koop_aktif or not u.aktif then
    insert into public.kooperatif_kod_denemeleri (user_id) values (auth.uid());
    delete from public.kooperatif_kod_denemeleri where zaman < now() - interval '1 day';
    return jsonb_build_object('hata', 'Bu davet kodu bulunamadı. Kodu kooperatifinizden kontrol edin.');
  end if;
  if u.farm_id is not null and u.farm_id <> v_farm then raise exception 'Bu davet kodu başka bir çiftliğe bağlı. Kooperatifinizle görüşün.' using errcode = '42501'; end if;
  if u.farm_id is null and u.davet_bitis is not null and u.davet_bitis < now() then
    insert into public.kooperatif_kod_denemeleri (user_id) values (auth.uid());
    return jsonb_build_object('hata', 'Bu davet kodunun süresi dolmuş. Kooperatifinizden yeni kod isteyin.');
  end if;
  update public.kooperatif_uyeleri set farm_id = v_farm, bagli_sut = true where id = u.id;
  perform public._koop_karne_geriye(u.id);
  return jsonb_build_object('kooperatif', u.koop_ad, 'uye_no', u.uye_no, 'ad', u.ad, 'bagli_sut', true);
end $$;
revoke all on function public.kooperatif_baglan(text) from public, anon;
grant execute on function public.kooperatif_baglan(text) to authenticated;

create or replace function public.koop_davet_bilgi(p_koop uuid) returns table (uye_id uuid, davet_kodu text, davet_bitis timestamptz)
language sql stable security definer set search_path = public, pg_temp as $$
  select u.id, u.davet_kodu, u.davet_bitis from public.kooperatif_uyeleri u
  where u.kooperatif_id = p_koop and public.kooperatif_yonetici_mi(p_koop)
$$;
revoke all on function public.koop_davet_bilgi(uuid) from public, anon;
grant execute on function public.koop_davet_bilgi(uuid) to authenticated;

create or replace function public.koop_davet_yenile(p_uye uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_koop uuid; v_farm uuid; v_kod text; v_bitis timestamptz := now() + interval '30 days';
begin
  select kooperatif_id, farm_id into v_koop, v_farm from public.kooperatif_uyeleri where id = p_uye;
  if v_koop is null then raise exception 'Üye bulunamadı.' using errcode = 'P0002'; end if;
  perform public._koop_yonetici_sart(v_koop);
  if v_farm is not null then raise exception 'Bu üye Agrovia''ya zaten bağlı; yeni koda gerek yok.' using errcode = '22023'; end if;
  loop
    v_kod := public._koop_davet_kodu_bicim();
    exit when not exists (select 1 from public.kooperatif_uyeleri where davet_kodu = v_kod);
  end loop;
  -- tetikleyici 'authenticated' kullanıcıda kodu korur; bu işlev tanımlayıcı hakla çalıştığı için güncelleme geçer
  update public.kooperatif_uyeleri set davet_kodu = v_kod, davet_bitis = v_bitis where id = p_uye;
  return jsonb_build_object('davet_kodu', v_kod, 'davet_bitis', v_bitis);
end $$;
revoke all on function public.koop_davet_yenile(uuid) from public, anon;
grant execute on function public.koop_davet_yenile(uuid) to authenticated;
