-- Agrovia kooperatif kredi limiti (20270204000001_koop_kredi_limiti.sql, Sürüm 4.56) testleri.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000fd01', 'kurucu@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000fd02', 'mudur@koop-a.test', now()),
  ('00000000-0000-0000-0000-00000000fd03', 'mudur@koop-b.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000fd01');
create or replace function pg_temp.olarak(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
grant execute on function pg_temp.olarak(uuid) to authenticated, anon;
create temp table _k (ad text primary key, id uuid);
grant all on _k to authenticated;
create or replace function pg_temp.k(p text) returns uuid language sql security definer as $$ select id from _k where ad = p $$;
grant execute on function pg_temp.k(text) to authenticated;
create or replace function pg_temp.hata(p_sql text) returns text language plpgsql as $$
begin execute p_sql; return 'yok';
exception when others then return sqlstate || ': ' || sqlerrm; end $$;
grant execute on function pg_temp.hata(text) to authenticated, anon;

select pg_temp.olarak('00000000-0000-0000-0000-00000000fd01');
insert into _k select 'a', public.platform_kooperatif_kaydet(null, 'A Kooperatifi', 'Konya', '', 'mudur@koop-a.test');
insert into _k select 'b', public.platform_kooperatif_kaydet(null, 'B Kooperatifi', 'Konya', '', 'mudur@koop-b.test');
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
do $$ begin perform public.kooperatif_bilgisi(); end $$;
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) values (pg_temp.k('a'), '1', 'Ahmet'), (pg_temp.k('a'), '2', 'Mehmet');
insert into _k select 'u1', id from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('a') and uye_no = '1';
insert into _k select 'u2', id from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('a') and uye_no = '2';
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd03');
do $$ begin perform public.kooperatif_bilgisi(); end $$;
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) values (pg_temp.k('b'), '1', 'Ali');
insert into _k select 'b1', id from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('b');

-- 1: başta limit yok; genel ve üyeye özel limit yazılır, okunur; değiştirilir; kaldırılır
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
do $$ declare j jsonb; begin
  j := public.koop_kredi_limitleri(pg_temp.k('a'));
  if j->'genel' <> 'null'::jsonb or j->'uyeler' <> '{}'::jsonb then raise exception 'T1 başta: %', j; end if;
  perform public.koop_kredi_limit_ayarla(pg_temp.k('a'), null, 20000);
  perform public.koop_kredi_limit_ayarla(pg_temp.k('a'), pg_temp.k('u1'), 5000.456);
  j := public.koop_kredi_limitleri(pg_temp.k('a'));
  if (j->>'genel')::numeric <> 20000 or (j->'uyeler'->>pg_temp.k('u1')::text)::numeric <> 5000.46 or j->'uyeler' ? pg_temp.k('u2')::text then raise exception 'T1 yazım: %', j; end if;
  perform public.koop_kredi_limit_ayarla(pg_temp.k('a'), null, 25000);
  if (public.koop_kredi_limitleri(pg_temp.k('a'))->>'genel')::numeric <> 25000 then raise exception 'T1 değişmedi'; end if;
  perform public.koop_kredi_limit_ayarla(pg_temp.k('a'), pg_temp.k('u1'), null);
  j := public.koop_kredi_limitleri(pg_temp.k('a'));
  if j->'uyeler' <> '{}'::jsonb or (j->>'genel')::numeric <> 25000 then raise exception 'T1 üye limiti kalkmadı: %', j; end if;
  insert into _sonuc values (1, 'Genel ve üyeye özel limit yazılır, değiştirilir, kaldırılır (kuruş yuvarlanır)', 'geçti');
end $$;

-- 2: geçersiz limit ve başka kooperatifin üyesi reddedilir
do $$ begin
  if pg_temp.hata(format('select public.koop_kredi_limit_ayarla(%L, null, 0)', pg_temp.k('a'))) not like '22023%' then raise exception 'T2 sıfır kabul edildi'; end if;
  if pg_temp.hata(format('select public.koop_kredi_limit_ayarla(%L, null, -5)', pg_temp.k('a'))) not like '22023%' then raise exception 'T2 eksi kabul edildi'; end if;
  if pg_temp.hata(format('select public.koop_kredi_limit_ayarla(%L, %L, 100)', pg_temp.k('a'), pg_temp.k('b1'))) not like 'P0002%' then raise exception 'T2 başka kooperatifin üyesi'; end if;
  insert into _sonuc values (2, 'Sıfır/eksi limit ve başka kooperatifin üyesi reddedilir', 'geçti');
end $$;

-- 3: başka kooperatifin yöneticisi okuyamaz, yazamaz; tabloya doğrudan erişilemez
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd03');
do $$ begin
  if pg_temp.hata(format('select public.koop_kredi_limitleri(%L)', pg_temp.k('a'))) not like '42501%' then raise exception 'T3 başka kooperatif okudu'; end if;
  if pg_temp.hata(format('select public.koop_kredi_limit_ayarla(%L, null, 1)', pg_temp.k('a'))) not like '42501%' then raise exception 'T3 başka kooperatif yazdı'; end if;
  if pg_temp.hata('select count(*) from public.kooperatif_kredi_limiti') not like '42501%' then raise exception 'T3 tablo okundu'; end if;
  if pg_temp.hata(format('insert into public.kooperatif_kredi_limiti (kooperatif_id, limit_tl) values (%L, 1)', pg_temp.k('b'))) not like '42501%' then raise exception 'T3 tabloya yazıldı'; end if;
  insert into _sonuc values (3, 'Başka kooperatifin yöneticisi limitleri okuyamaz, değiştiremez; tabloya doğrudan erişilemez', 'geçti');
end $$;

-- 4: üye silinince limiti de silinir
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
do $$ begin
  perform public.koop_kredi_limit_ayarla(pg_temp.k('a'), pg_temp.k('u2'), 3000);
  reset role;
  delete from public.kooperatif_uyeleri where id = pg_temp.k('u2');
  if exists (select 1 from public.kooperatif_kredi_limiti where uye_id = pg_temp.k('u2')) then raise exception 'T4 limit kaldı'; end if;
  insert into _sonuc values (4, 'Üye silinince üyeye özel limit de silinir', 'geçti');
end $$;

reset role;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
