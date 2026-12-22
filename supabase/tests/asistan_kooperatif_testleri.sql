-- Agrovia 73. veritabanı dosyası (20270210000001_asistan_kooperatif.sql, Agrovia AI kooperatif panelinde) testleri. 74. dosya da çalıştırılmış olmalı.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon, service_role;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000b101', 'aik-kurucu@agrovia.test', now()), ('00000000-0000-0000-0000-00000000b102', 'aik-yonetici@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000b103', 'aik-toplayici@agrovia.test', now()), ('00000000-0000-0000-0000-00000000b104', 'aik-baska@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000b105', 'aik-pasif@agrovia.test', now()), ('00000000-0000-0000-0000-00000000b106', 'aik-ciftci@agrovia.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000b101');
insert into public.farms (id, ad) values ('b1000000-0000-0000-0000-000000000001', 'AIK Çiftlik');
insert into public.farm_members (farm_id, user_id, rol, aktif) values
  ('b1000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000b106', 'sahip', true), ('b1000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000b102', 'yonetici', true);
insert into public.kooperatifler (id, ad) values ('b2000000-0000-0000-0000-000000000001', 'AIK Koop 1'), ('b2000000-0000-0000-0000-000000000002', 'AIK Koop 2');
insert into public.kooperatif_yetkilileri (kooperatif_id, eposta, rol, aktif) values
  ('b2000000-0000-0000-0000-000000000001', 'aik-yonetici@agrovia.test', 'yonetici', true), ('b2000000-0000-0000-0000-000000000001', 'aik-toplayici@agrovia.test', 'personel', true),
  ('b2000000-0000-0000-0000-000000000001', 'aik-pasif@agrovia.test', 'personel', false), ('b2000000-0000-0000-0000-000000000002', 'aik-baska@agrovia.test', 'yonetici', true);
create or replace function pg_temp.olarak(p uuid, p_ek jsonb default '{}') returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated', 'app_metadata', p_ek)::text, true);
  perform set_config('request.jwt.claim.sub', p::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
-- Sunucu işlevinin yaptığı gibi: o anki oturumun doğrulanmış içeriğiyle, sunucu yetkisiyle soru başlatır (74. dosya)
create or replace function pg_temp.basla_koop(p uuid) returns jsonb language sql security definer as $$ select public.ai_sunucu_baslat(current_setting('request.jwt.claims')::jsonb, null, p) $$;
create or replace function pg_temp.basla(p uuid) returns jsonb language sql security definer as $$ select public.ai_sunucu_baslat(current_setting('request.jwt.claims')::jsonb, p) $$;
create or replace function pg_temp.sebep(p uuid) returns text language sql as $$ select pg_temp.basla_koop(p) ->> 'sebep' $$;
grant execute on function pg_temp.olarak(uuid, jsonb), pg_temp.basla(uuid), pg_temp.basla_koop(uuid), pg_temp.sebep(uuid) to authenticated, anon, service_role;

-- 1: kapalıyken görünmez; tablo ve iç işlev istemciye kapalı
update public.ai_ayar set durum = 'kapali', kisi_sinir = 10, isletme_sinir = 25, genel_sinir = 45;
select pg_temp.olarak('00000000-0000-0000-0000-00000000b102');
do $$ declare j jsonb; begin
  j := public.ai_koop_durum('b2000000-0000-0000-0000-000000000001');
  if (j ->> 'gorunur')::boolean or j ->> 'sebep' <> 'kapali' then raise exception 'T1 %', j; end if;
  begin perform 1 from public.ai_kooperatif; raise exception 'T1 okundu'; exception when insufficient_privilege then null; end;
  begin insert into public.ai_kooperatif (kooperatif_id, secili) values ('b2000000-0000-0000-0000-000000000001', true); raise exception 'T1 yazıldı'; exception when insufficient_privilege then null; end;
  begin perform public._ai_denetle_koop('b2000000-0000-0000-0000-000000000001'); raise exception 'T1 iç işlev'; exception when insufficient_privilege then null; end;
  begin perform public.ai_koop_sec('b2000000-0000-0000-0000-000000000001', true); raise exception 'T1 seç'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (1, 'Kapalıyken kooperatifte görünmez; tablo, iç işlev ve seçme istemciye kapalı', 'geçti'); end $$;
reset role; set local role anon;
do $$ begin
  begin perform public.ai_koop_durum('b2000000-0000-0000-0000-000000000001'); raise exception 'T2'; exception when insufficient_privilege then null; end;
  begin perform public.ai_sunucu_baslat('{}', null, 'b2000000-0000-0000-0000-000000000001'); raise exception 'T2'; exception when insufficient_privilege then null; end;
  begin perform public.ai_koop_kapat('b2000000-0000-0000-0000-000000000001', true); raise exception 'T2'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (2, 'Giriş yapmamış ziyaretçi kooperatif AI işlevlerini çağıramaz', 'geçti'); end $$;
reset role;

-- 3: "yalnız ben" durumunda kooperatif yetkilisi göremez; platform yöneticisi de yetkilisi olmadığı kooperatif adına soramaz
update public.ai_ayar set durum = 'yalniz_yonetici';
select pg_temp.olarak('00000000-0000-0000-0000-00000000b102');
do $$ begin if pg_temp.sebep('b2000000-0000-0000-0000-000000000001') <> 'kapali' then raise exception 'T3 yetkili sordu'; end if; end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000b101');
do $$ begin if pg_temp.sebep('b2000000-0000-0000-0000-000000000001') <> 'uye_degil' then raise exception 'T3 platform yöneticisi sordu'; end if;
  insert into _sonuc values (3, '"Yalnız ben" durumunda kooperatifte kapalı; platform yöneticisi yetkilisi olmadığı kooperatif adına soramaz', 'geçti'); end $$;

-- 4: seçili kooperatif; yetkisiz herkes reddedilir; rol sunucudan gelir
do $$ begin perform public.ai_ayarla('secili', 'taklit', 'taklit', 10, 25, 45); end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000b102');
do $$ begin if pg_temp.sebep('b2000000-0000-0000-0000-000000000001') <> 'kapali' then raise exception 'T4 seçilmeden sordu'; end if; end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000b101');
do $$ declare j jsonb; begin
  perform public.ai_koop_sec('b2000000-0000-0000-0000-000000000001', true); j := public.ai_yonetim_ozet();
  if not exists (select 1 from jsonb_array_elements(j -> 'kooperatifler') x where x ->> 'ad' = 'AIK Koop 1' and (x ->> 'secili')::boolean)
     or not exists (select 1 from jsonb_array_elements(j -> 'kooperatifler') x where x ->> 'ad' = 'AIK Koop 2' and not (x ->> 'secili')::boolean)
     or jsonb_array_length(j -> 'isletmeler') < 1 then raise exception 'T4 özet %', j; end if; end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000b102');
do $$ declare j jsonb; begin j := pg_temp.basla_koop('b2000000-0000-0000-0000-000000000001');
  if not (j ->> 'izin')::boolean or j ->> 'rol' <> 'yonetici' or (j ->> 'kalan')::int <> 9 then raise exception 'T4 yönetici %', j; end if; end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000b103');
do $$ declare j jsonb; begin j := pg_temp.basla_koop('b2000000-0000-0000-0000-000000000001');
  if not (j ->> 'izin')::boolean or j ->> 'rol' <> 'personel' then raise exception 'T4 toplayıcı %', j; end if; end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000b103', '{"sifre_degistir": true}');
do $$ begin if pg_temp.sebep('b2000000-0000-0000-0000-000000000001') <> 'uye_degil' then raise exception 'T4 geçici şifre'; end if; end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000b104');
do $$ begin
  if pg_temp.sebep('b2000000-0000-0000-0000-000000000001') <> 'uye_degil' then raise exception 'T4 başka kooperatif'; end if;
  if pg_temp.sebep('b2000000-0000-0000-0000-000000000002') <> 'kapali' then raise exception 'T4 seçilmeyen kooperatif'; end if;
  if pg_temp.sebep(null) <> 'uye_degil' then raise exception 'T4 boş'; end if; end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000b105');
do $$ begin if pg_temp.sebep('b2000000-0000-0000-0000-000000000001') <> 'uye_degil' then raise exception 'T4 pasif'; end if; end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000b106');
do $$ begin
  if pg_temp.sebep('b2000000-0000-0000-0000-000000000001') <> 'uye_degil' then raise exception 'T4 çiftçi'; end if;
  if pg_temp.sebep('b1000000-0000-0000-0000-000000000001') <> 'uye_degil' then raise exception 'T4 çiftlik kimliği kooperatif gibi'; end if;
  insert into _sonuc values (4, 'Yalnız seçilen kooperatifin aktif yetkilisi sorar; başka kooperatif, pasif çalışan, çiftçi, geçici şifre reddedilir; rol sunucudan gelir', 'geçti'); end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000b103');
do $$ begin if pg_temp.basla('b2000000-0000-0000-0000-000000000001') ->> 'sebep' <> 'uye_degil' then raise exception 'T4 kooperatif kimliği çiftlik gibi'; end if; end $$;

-- 5: sınırlar
reset role;
delete from public.ai_kullanim;
insert into public.ai_kullanim (user_id, farm_id, sonuc, zaman) select '00000000-0000-0000-0000-00000000b102', 'b1000000-0000-0000-0000-000000000001', 'tamam', public._ai_gun_basi() from generate_series(1, 10);
select pg_temp.olarak('00000000-0000-0000-0000-00000000b102');
do $$ begin if pg_temp.sebep('b2000000-0000-0000-0000-000000000001') <> 'kota_kisi' then raise exception 'T5 kişi sınırı ortak değil'; end if; end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000b103');
do $$ begin if (public.ai_koop_durum('b2000000-0000-0000-0000-000000000001') ->> 'kalan')::int <> 10 then raise exception 'T5 çiftlik sorusu kooperatife sayıldı'; end if; end $$;
reset role;
update public.ai_ayar set isletme_sinir = 3;
insert into public.ai_kullanim (user_id, kooperatif_id, sonuc, zaman) select '00000000-0000-0000-0000-00000000b102', 'b2000000-0000-0000-0000-000000000001', 'tamam', public._ai_gun_basi() from generate_series(1, 3);
select pg_temp.olarak('00000000-0000-0000-0000-00000000b103');
do $$ begin if pg_temp.sebep('b2000000-0000-0000-0000-000000000001') <> 'kota_isletme' then raise exception 'T5 kooperatif sınırı'; end if; end $$;
reset role;
update public.ai_ayar set isletme_sinir = 100, genel_sinir = 13;
select pg_temp.olarak('00000000-0000-0000-0000-00000000b103');
do $$ begin if pg_temp.sebep('b2000000-0000-0000-0000-000000000001') <> 'kota_genel' then raise exception 'T5 genel sınır'; end if; end $$;
reset role;
update public.ai_ayar set genel_sinir = 1000; delete from public.ai_kullanim;
select pg_temp.olarak('00000000-0000-0000-0000-00000000b103');
do $$ begin for n in 1..3 loop if pg_temp.sebep('b2000000-0000-0000-0000-000000000001') is not null then raise exception 'T5 soru %', n; end if; end loop;
  if pg_temp.sebep('b2000000-0000-0000-0000-000000000001') <> 'hiz' then raise exception 'T5 hız'; end if;
  insert into _sonuc values (5, 'Kişi sınırı çiftlik ve kooperatifte ortak; kooperatif, platform ve dakikada 3 soru sınırı çalışır', 'geçti'); end $$;

-- 6: kapatma yalnız kooperatif yöneticisinde
do $$ begin begin perform public.ai_koop_kapat('b2000000-0000-0000-0000-000000000001', true); raise exception 'T6 toplayıcı kapattı'; exception when insufficient_privilege then null; end; end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000b104');
do $$ begin begin perform public.ai_koop_kapat('b2000000-0000-0000-0000-000000000001', true); raise exception 'T6 başka yönetici kapattı'; exception when insufficient_privilege then null; end;
  begin perform public.ai_koop_kapat(null, true); raise exception 'T6 boş'; exception when insufficient_privilege then null; end; end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000b102');
do $$ declare j jsonb; begin
  perform public.ai_koop_kapat('b2000000-0000-0000-0000-000000000001', true); j := public.ai_koop_durum('b2000000-0000-0000-0000-000000000001');
  if (j ->> 'gorunur')::boolean or not (j ->> 'isletme_kapali')::boolean then raise exception 'T6 kapanmadı %', j; end if;
  perform public.ai_koop_kapat('b2000000-0000-0000-0000-000000000001', false);
  if not (public.ai_koop_durum('b2000000-0000-0000-0000-000000000001') ->> 'gorunur')::boolean then raise exception 'T6 geri açılınca seçim kayboldu'; end if;
  insert into _sonuc values (6, 'Yalnız o kooperatifin yöneticisi kapatıp açar; açınca platform seçimi korunur', 'geçti'); end $$;

-- 7: kayıt ya çiftliğe ya kooperatife ait; kooperatif silinince kayıtlar gider
reset role;
do $$ begin
  begin insert into public.ai_kullanim (user_id) values ('00000000-0000-0000-0000-00000000b102'); raise exception 'T7 yersiz'; exception when check_violation then null; end;
  begin insert into public.ai_kullanim (user_id, farm_id, kooperatif_id) values ('00000000-0000-0000-0000-00000000b102', 'b1000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000001'); raise exception 'T7 iki yer'; exception when check_violation then null; end;
  update public.kooperatifler set aktif = false where id = 'b2000000-0000-0000-0000-000000000001'; end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000b102');
do $$ begin if pg_temp.sebep('b2000000-0000-0000-0000-000000000001') <> 'uye_degil' then raise exception 'T7 kapalı kooperatif sordu'; end if;
  insert into _sonuc values (7, 'Kayıt tek yere aittir; pasif kooperatif soramaz', 'geçti'); end $$;
reset role;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
