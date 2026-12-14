-- Agrovia 51. veritabanı dosyası (20270119000001_sut_kalitesi.sql, Sürüm 4.17) testleri:
-- tahlil girişi yalnız yöneticide, toplayıcı göremez, başka kooperatifin üyesine yazılamaz, ileri tarih yok,
-- boş tahlil yok, çiftçi yalnız kendi üyeliğinin tahlillerini ve kuralları okur.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000f301', 'kurucu@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000f302', 'mudur@koop-k.test', now()),
  ('00000000-0000-0000-0000-00000000f303', 'mudur@koop-l.test', now()),
  ('00000000-0000-0000-0000-00000000f304', 'sahip@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000f305', 'baska@agrovia.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000f301');
insert into public.farms (id, ad) values ('f3000000-0000-0000-0000-000000000001', 'Çiftlik K'), ('f3000000-0000-0000-0000-000000000002', 'Çiftlik B');
insert into public.farm_members (farm_id, user_id, rol) values ('f3000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000f304', 'sahip'),
  ('f3000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000f305', 'sahip');
create or replace function pg_temp.olarak(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated', 'app_metadata', '{}'::json)::text, true);
  perform set_config('request.jwt.claim.sub', p::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
grant execute on function pg_temp.olarak(uuid) to authenticated, anon;
create temp table _k (ad text primary key, id uuid);
grant all on _k to authenticated;
create or replace function pg_temp.k(p text) returns uuid language sql security definer as $$ select id from _k where ad = p $$;
grant execute on function pg_temp.k(text) to authenticated;

select pg_temp.olarak('00000000-0000-0000-0000-00000000f301');
insert into _k select 'a', public.platform_kooperatif_kaydet(null, 'K Kooperatifi', 'Konya', '', 'mudur@koop-k.test');
insert into _k select 'b', public.platform_kooperatif_kaydet(null, 'L Kooperatifi', 'Konya', '', 'mudur@koop-l.test');
select pg_temp.olarak('00000000-0000-0000-0000-00000000f303');
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) values (pg_temp.k('b'), '9', 'L Üye');
insert into _k select 'ul', id from public.kooperatif_uyeleri where uye_no = '9';
select pg_temp.olarak('00000000-0000-0000-0000-00000000f302');
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) values (pg_temp.k('a'), '1', 'Üye 1'), (pg_temp.k('a'), '2', 'Üye 2');
insert into _k select 'u' || uye_no, id from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('a');
insert into _k select 'top', public.koop_calisan_ac(pg_temp.k('a'), 'k.toplayici', 'K Toplayıcı', null, 'personel', 'Gecici123');

-- 1: yönetici tahlil ve kural yazar
insert into public.kooperatif_sut_kalite (kooperatif_id, uye_id, tarih, yag, protein, shs, bakteri) values
  (pg_temp.k('a'), pg_temp.k('u1'), public._tr_bugun() - 3, 3.8, 3.3, 180, 40),
  (pg_temp.k('a'), pg_temp.k('u2'), public._tr_bugun() - 3, null, null, 620, null);
insert into public.kooperatif_kalite_ayar (kooperatif_id, kurallar) values (pg_temp.k('a'), '{"yagRef":3.6,"yagTL":0.1}');
update public.kooperatif_sut_kalite set yag = 3.9 where uye_id = pg_temp.k('u1');
do $$ begin
  if (select count(*) from public.kooperatif_sut_kalite) <> 2 then raise exception 'T1 tahlil sayısı'; end if;
  if (select guncelleyen from public.kooperatif_sut_kalite where uye_id = pg_temp.k('u1')) <> '00000000-0000-0000-0000-00000000f302' then raise exception 'T1 güncelleyen'; end if;
  insert into _sonuc values (1, 'Yönetici tahlil (eksik değerli de) ve kural yazar, düzeltir', 'geçti');
end $$;

-- 2: kurallar
do $$ begin
  begin insert into public.kooperatif_sut_kalite (kooperatif_id, uye_id, tarih) values (pg_temp.k('a'), pg_temp.k('u1'), public._tr_bugun() - 1);
    raise exception 'T2 boş tahlil girildi'; exception when check_violation then null; end;
  begin insert into public.kooperatif_sut_kalite (kooperatif_id, uye_id, tarih, yag) values (pg_temp.k('a'), pg_temp.k('u1'), public._tr_bugun() + 1, 3.5);
    raise exception 'T2 ileri tarih girildi'; exception when sqlstate '22023' then null; end;
  begin insert into public.kooperatif_sut_kalite (kooperatif_id, uye_id, tarih, yag) values (pg_temp.k('a'), pg_temp.k('ul'), public._tr_bugun(), 3.5);
    raise exception 'T2 başka kooperatifin üyesine yazıldı'; exception when insufficient_privilege then null; end;
  begin insert into public.kooperatif_sut_kalite (kooperatif_id, uye_id, tarih, yag) values (pg_temp.k('a'), pg_temp.k('u1'), public._tr_bugun(), 25);
    raise exception 'T2 yağ 25 girildi'; exception when check_violation then null; end;
  insert into _sonuc values (2, 'Boş tahlil, ileri tarih, başka kooperatifin üyesi ve olmayacak değer girilemez', 'geçti');
end $$;

-- 3: başka kooperatifin yöneticisi ve toplayıcı göremez/yazamaz
select pg_temp.olarak('00000000-0000-0000-0000-00000000f303');
do $$ begin
  if exists (select 1 from public.kooperatif_sut_kalite) or exists (select 1 from public.kooperatif_kalite_ayar) then raise exception 'T3 başka kooperatif gördü'; end if;
  begin insert into public.kooperatif_sut_kalite (kooperatif_id, uye_id, tarih, yag) values (pg_temp.k('a'), pg_temp.k('u1'), public._tr_bugun(), 3.5);
    raise exception 'T3 başka kooperatif yazdı'; exception when insufficient_privilege then null; end;
end $$;
reset role;
update auth.users set encrypted_password = extensions.crypt('Toplayici9', extensions.gen_salt('bf', 10)) where email = 'k.toplayici@personel.agrovia.invalid';
delete from public._sifre_degisim where user_id = (select id from auth.users where email = 'k.toplayici@personel.agrovia.invalid');
insert into _k select 'topu', id from auth.users where email = 'k.toplayici@personel.agrovia.invalid';
select pg_temp.olarak(pg_temp.k('topu'));
do $$ begin
  if exists (select 1 from public.kooperatif_sut_kalite) or exists (select 1 from public.kooperatif_kalite_ayar) then raise exception 'T3 toplayıcı gördü'; end if;
  begin insert into public.kooperatif_sut_kalite (kooperatif_id, uye_id, tarih, yag) values (pg_temp.k('a'), pg_temp.k('u1'), public._tr_bugun(), 3.5);
    raise exception 'T3 toplayıcı yazdı'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (3, 'Başka kooperatifin yöneticisi ve süt toplayıcı tahlil ve kuralları göremez, yazamaz', 'geçti');
end $$;

-- 4: çiftçi yalnız kendi üyeliğinin tahlilini ve kuralları okur
reset role;
update public.kooperatif_uyeleri set farm_id = 'f3000000-0000-0000-0000-000000000001' where id = pg_temp.k('u1');
select pg_temp.olarak('00000000-0000-0000-0000-00000000f304');
do $$ declare r record; n int; begin
  select count(*) into n from public.ciftci_kooperatif_kalite('f3000000-0000-0000-0000-000000000001', public._tr_bugun() - 30);
  if n <> 1 then raise exception 'T4 çiftçi % tahlil gördü', n; end if;
  select * into r from public.ciftci_kooperatif_kalite('f3000000-0000-0000-0000-000000000001', public._tr_bugun() - 30);
  if r.yag <> 3.9 or r.kurallar ->> 'yagRef' <> '3.6' then raise exception 'T4 değerler'; end if;
  if exists (select 1 from public.kooperatif_sut_kalite) then raise exception 'T4 çiftçi tabloyu doğrudan okudu'; end if;
  begin perform public.ciftci_kooperatif_kalite('f3000000-0000-0000-0000-000000000002', public._tr_bugun() - 30);
    raise exception 'T4 başka çiftliğin tahlilini okudu'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (4, 'Çiftçi yalnız kendi üyeliğinin tahlillerini ve kooperatifin kurallarını okur; başka çiftliği soramaz', 'geçti');
end $$;

reset role;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
