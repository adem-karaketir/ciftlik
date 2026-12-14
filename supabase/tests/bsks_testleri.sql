-- Agrovia 52. veritabanı dosyası (20270120000001_bsks_icmal.sql, Sürüm 4.18) testleri.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000f401', 'kurucu@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000f402', 'mudur@koop-m.test', now()),
  ('00000000-0000-0000-0000-00000000f403', 'mudur@koop-n.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000f401');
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
select pg_temp.olarak('00000000-0000-0000-0000-00000000f401');
insert into _k select 'a', public.platform_kooperatif_kaydet(null, 'M Kooperatifi', 'Konya', '', 'mudur@koop-m.test');
insert into _k select 'b', public.platform_kooperatif_kaydet(null, 'N Kooperatifi', 'Konya', '', 'mudur@koop-n.test');
select pg_temp.olarak('00000000-0000-0000-0000-00000000f403');
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) values (pg_temp.k('b'), '9', 'N Üye');
insert into _k select 'un', id from public.kooperatif_uyeleri where uye_no = '9';
select pg_temp.olarak('00000000-0000-0000-0000-00000000f402');
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) values (pg_temp.k('a'), '1', 'Üye 1');
insert into _k select 'u1', id from public.kooperatif_uyeleri where uye_no = '1';
insert into public.kooperatif_uye_bsks (uye_id, kooperatif_id, isletme_no, inek_sayisi) values (pg_temp.k('u1'), pg_temp.k('a'), 'TR420000123456', 12);
update public.kooperatif_uye_bsks set inek_sayisi = 14 where uye_id = pg_temp.k('u1');
do $$ begin
  if (select inek_sayisi from public.kooperatif_uye_bsks) <> 14 then raise exception 'T1'; end if;
  begin insert into public.kooperatif_uye_bsks (uye_id, kooperatif_id, isletme_no) values (pg_temp.k('un'), pg_temp.k('a'), 'TR420000000001');
    raise exception 'T1 başka kooperatifin üyesi'; exception when insufficient_privilege then null; end;
  begin update public.kooperatif_uye_bsks set isletme_no = '12345' where uye_id = pg_temp.k('u1');
    raise exception 'T1 yanlış işletme no'; exception when check_violation then null; end;
  insert into _sonuc values (1, 'Yönetici işletme no ve inek sayısını yazar; başka kooperatifin üyesine ve yanlış biçimde yazılamaz', 'geçti');
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000f403');
do $$ begin
  if exists (select 1 from public.kooperatif_uye_bsks) then raise exception 'T2 başka kooperatif gördü'; end if;
  insert into _sonuc values (2, 'Başka kooperatifin yöneticisi göremez', 'geçti');
end $$;
reset role;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
