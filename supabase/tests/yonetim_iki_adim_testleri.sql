-- Agrovia 87. veritabanı dosyası (20270224000001_yonetim_iki_adim.sql, Sürüm 5.8) testleri. Tek işlemde çalışır, sonunda geri alınır.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) values ('00000000-0000-0000-0000-000000008701', 'kurucu87@agrovia.test', now()), ('00000000-0000-0000-0000-000000008702', 'ciftci87@agrovia.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-000000008701');
insert into public.farms (id, ad) values ('87000000-0000-0000-0000-000000000001', 'Kurucu Çiftliği');
insert into public.farm_members (farm_id, user_id, rol) values ('87000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000008701', 'sahip') on conflict do nothing;
create or replace function pg_temp.olarak(p uuid, p_aal text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', (jsonb_build_object('sub', p, 'role', 'authenticated', 'app_metadata', '{}'::jsonb) || case when p_aal is null then '{}'::jsonb else jsonb_build_object('aal', p_aal) end)::text, true);
  perform set_config('request.jwt.claim.sub', p::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
grant execute on function pg_temp.olarak(uuid, text) to authenticated, anon;

select pg_temp.olarak('00000000-0000-0000-0000-000000008701', 'aal1');
do $$ begin
  if public.platform_yonetici_durum() <> 'kur' or not public.platform_yonetici_mi() then raise exception 'T1'; end if;
  perform public.platform_ozet();
  insert into _sonuc values (1, 'Telefon eşleştirilmemişse panel eskisi gibi açılır', 'geçti');
end $$;
reset role;
insert into auth.mfa_factors (user_id, friendly_name, status) values ('00000000-0000-0000-0000-000000008701', 'Yarım', 'unverified');
select pg_temp.olarak('00000000-0000-0000-0000-000000008701', 'aal1');
do $$ begin
  if public.platform_yonetici_durum() <> 'kur' or not public.platform_yonetici_mi() then raise exception 'T2'; end if;
  insert into _sonuc values (2, 'Yarım kalan eşleştirme kimseyi dışarıda bırakmaz', 'geçti');
end $$;
reset role;
update auth.mfa_factors set status = 'verified' where user_id = '00000000-0000-0000-0000-000000008701';

do $$ declare a text; f record; v_acik text := ''; begin
  foreach a in array array['aal1', null, 'aal3'] loop
    perform pg_temp.olarak('00000000-0000-0000-0000-000000008701', a);
    if public.platform_yonetici_durum() <> 'kod' or public.platform_yonetici_mi() then raise exception 'T3 %', a; end if;
  end loop;
  -- Yönetim işlevlerinin hepsi kodsuz oturumu reddeder (yeni eklenen de buraya kendiliğinden girer)
  for f in select p.oid::regprocedure::text imza, p.proname, (select string_agg('null::' || format_type(t, null), ', ') from unnest(p.proargtypes) t) arg from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname ~ '^(platform_|ai_(yonetim_ozet|ayarla|isletme_sec|koop_sec|servis_ayarla|onayla)$|destek_ayarla$)'
      and p.proname not in ('platform_yonetici_mi', 'platform_yonetici_durum') and has_function_privilege('authenticated', p.oid, 'execute') loop
    begin execute format('select public.%I(%s)', f.proname, coalesce(f.arg, '')); v_acik := v_acik || ' ' || f.imza; exception when insufficient_privilege then null; end;
  end loop;
  if v_acik <> '' then raise exception 'T3 kodsuz çalışan yönetim işlevi:%', v_acik; end if;
  insert into _sonuc values (3, 'Telefon eşleştirilince kodsuz oturum hiçbir yönetim işlevini çalıştıramaz', 'geçti');
  if (public.abonelik_bilgisi('87000000-0000-0000-0000-000000000001') ->> 'platform_yonetici') is distinct from 'true' then raise exception 'T4 menü'; end if;
  begin perform public.platform_hesabi_mi(); raise exception 'T4 iç işlev'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (4, 'Kendi çiftliğinde panel bağlantısı kodsuz da görünür; iç işlev dışarıya kapalıdır', 'geçti');
  perform pg_temp.olarak('00000000-0000-0000-0000-000000008701', 'aal2');
  if public.platform_yonetici_durum() <> 'tamam' or not public.platform_yonetici_mi() then raise exception 'T5'; end if;
  perform public.platform_ozet(); perform public.platform_sorunlar(); perform public.ai_yonetim_ozet();
  insert into _sonuc values (5, 'Kod girilmiş oturumda panel açılır', 'geçti');
  perform pg_temp.olarak('00000000-0000-0000-0000-000000008702', 'aal2');
  if public.platform_yonetici_durum() <> 'hayir' or public.platform_yonetici_mi() then raise exception 'T6'; end if;
  begin perform public.platform_ozet(); raise exception 'T6 özet'; exception when insufficient_privilege then null; end;
  begin perform public.abonelik_etkin('87000000-0000-0000-0000-000000000001'); raise exception 'T6 başka işletmenin aboneliği'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (6, 'Kendi hesabında iki adımlı giriş kullanan çiftçi yönetici olmaz, başka işletmenin aboneliğini soramaz', 'geçti');
end $$;
reset role;
do $$ begin
  update public.ai_ayar set durum = 'acik', saglayici = 'groq', zdr_onay = null, sinir_onay = null where id = 1;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000008701","aal":"aal1"}', true), set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000008701', true);
  if public._ai_yetki('87000000-0000-0000-0000-000000000001', null) is not null then raise exception 'T7 yöneticinin AI erişimi kapandı: %', public._ai_yetki('87000000-0000-0000-0000-000000000001', null); end if;
  insert into _sonuc values (7, 'Yöneticinin kendi çiftliğindeki AI erişimi kod istemez', 'geçti');
end $$;
set local role anon;
do $$ begin
  begin perform public.platform_yonetici_durum(); raise exception 'T8'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (8, 'Giriş yapmamış kişi durumu soramaz', 'geçti');
end $$;
reset role;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
