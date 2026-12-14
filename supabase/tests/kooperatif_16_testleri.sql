-- Agrovia kooperatif yem fiyat geçmişi (20270114000001_kooperatif_yem_gecmis.sql) testleri.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000fd01', 'kurucu@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000fd02', 'mudur@koop-a.test', now()),
  ('00000000-0000-0000-0000-00000000fd03', 'mudur@koop-b.test', now()),
  ('00000000-0000-0000-0000-00000000fd04', 'sahip1@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000fd06', 'sahip2@agrovia.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000fd01');
insert into public.farms (id, ad) values ('fd000000-0000-0000-0000-000000000001', 'Çiftlik 1'), ('fd000000-0000-0000-0000-000000000002', 'Çiftlik 2');
insert into public.farm_members (farm_id, user_id, rol) values
  ('fd000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000fd04', 'sahip'),
  ('fd000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000fd06', 'sahip');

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
create temp table _kod (uye text primary key, kod text);
grant all on _kod to authenticated;
-- RLS'siz: kalemin geçmişi (fiyatlar sırayla)
create or replace function pg_temp.gecmis(p_yem uuid) returns text language sql security definer as $$
  select coalesce(string_agg(fiyat::text, ',' order by zaman, id), '') from public.kooperatif_yem_fiyat_gecmisi where yem_id = p_yem $$;
grant execute on function pg_temp.gecmis(uuid) to authenticated;
create or replace function pg_temp.hata(p_sql text) returns text language plpgsql as $$
begin execute p_sql; return 'yok';
exception when others then return sqlstate || ': ' || sqlerrm; end $$;
grant execute on function pg_temp.hata(text) to authenticated, anon;

select pg_temp.olarak('00000000-0000-0000-0000-00000000fd01');
insert into _k select 'a', public.platform_kooperatif_kaydet(null, 'A Kooperatifi', 'Konya', '', 'mudur@koop-a.test');
insert into _k select 'b', public.platform_kooperatif_kaydet(null, 'B Kooperatifi', 'Konya', '', 'mudur@koop-b.test');
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd03');
do $$ begin perform public.kooperatif_bilgisi(); end $$;
insert into public.kooperatif_yem_fiyatlari (kooperatif_id, ad, birim, fiyat) values (pg_temp.k('b'), 'B samanı', 'balya', 200);
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
do $$ begin perform public.kooperatif_bilgisi(); end $$;
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) select pg_temp.k('a'), g::text, 'Üye ' || g from generate_series(1, 2) g;
insert into _k select 'u' || uye_no, id from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('a');

-- 1: yeni kalem eklenince ve fiyatı değişince geçmişe yazılır; ad veya sıra değişince yazılmaz
do $$ declare y uuid; begin
  insert into public.kooperatif_yem_fiyatlari (kooperatif_id, ad, birim, fiyat) values (pg_temp.k('a'), 'Yonca balyası', 'balya', 340) returning id into y;
  insert into _k values ('yonca', y);
  if pg_temp.gecmis(y) <> '340.00' then raise exception 'T1 eklenince yazılmadı: %', pg_temp.gecmis(y); end if;
  update public.kooperatif_yem_fiyatlari set ad = 'Yonca balyası (kuru)', sira = 3 where id = y;
  if pg_temp.gecmis(y) <> '340.00' then raise exception 'T1 ad değişince yazıldı: %', pg_temp.gecmis(y); end if;
  update public.kooperatif_yem_fiyatlari set fiyat = 360 where id = y;
  if pg_temp.gecmis(y) <> '340.00,360.00' then raise exception 'T1 fiyat değişince yazılmadı: %', pg_temp.gecmis(y); end if;
  insert into _sonuc values (1, 'Kooperatif yeni ürün ekleyince ve fiyatını değiştirince geçmişe yazılır; ad veya sıra değişince yazılmaz', 'geçti');
end $$;

-- 2: geçmiş elle yazılamaz, değiştirilemez, silinemez (yetkili bile)
do $$ begin
  if pg_temp.hata(format('insert into public.kooperatif_yem_fiyat_gecmisi (yem_id, kooperatif_id, fiyat) values (%L, %L, 1)', pg_temp.k('yonca'), pg_temp.k('a'))) not like '42501%' then raise exception 'T2 elle yazıldı'; end if;
  if pg_temp.hata('update public.kooperatif_yem_fiyat_gecmisi set fiyat = 1') not like '42501%' then raise exception 'T2 değiştirildi'; end if;
  if pg_temp.hata('delete from public.kooperatif_yem_fiyat_gecmisi') not like '42501%' then raise exception 'T2 silindi'; end if;
  if (select count(*) from public.kooperatif_yem_fiyat_gecmisi where yem_id = pg_temp.k('yonca')) <> 2 then raise exception 'T2 yetkili kendi geçmişini göremiyor'; end if;
  if exists (select 1 from public.kooperatif_yem_fiyat_gecmisi where kooperatif_id = pg_temp.k('b')) then raise exception 'T2 başka kooperatifin geçmişi göründü'; end if;
  insert into _sonuc values (2, 'Geçmişi yalnız veritabanı yazar (elle ekleme, değiştirme, silme yok); kooperatif yalnız kendi geçmişini görür', 'geçti');
end $$;
reset role;
insert into _kod select uye_no, davet_kodu from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('a');

-- 3: bağlı çiftçi görür; bağlı olmayan çiftçi görmez
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd06');
do $$ begin
  if exists (select 1 from public.kooperatif_yem_fiyat_gecmisi) then raise exception 'T3 bağlı olmayan çiftçi gördü'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd04');
do $$ begin
  if exists (select 1 from public.kooperatif_yem_fiyat_gecmisi) then raise exception 'T3 bağlanmadan gördü'; end if;
  perform public.kooperatif_baglan((select kod from _kod where uye = '1'));
  if (select string_agg(fiyat::text, ',' order by zaman, id) from public.kooperatif_yem_fiyat_gecmisi) <> '340.00,360.00' then raise exception 'T3 bağlı çiftçi geçmişi göremedi'; end if;
  insert into _sonuc values (3, 'Kooperatife bağlı çiftçi geçmişi görür; bağlı olmayan çiftçi ve başka kooperatifin ürünleri görünmez', 'geçti');
end $$;

-- 4: kalem silinince geçmişi de silinir; dosya tekrar çalıştırılınca geçmiş çoğalmaz
reset role;
do $$ declare n int; begin
  n := (select count(*) from public.kooperatif_yem_fiyat_gecmisi);
  insert into public.kooperatif_yem_fiyat_gecmisi (yem_id, kooperatif_id, fiyat, torba_kg, zaman)
    select y.id, y.kooperatif_id, y.fiyat, y.torba_kg, y.guncelleme from public.kooperatif_yem_fiyatlari y
    where not exists (select 1 from public.kooperatif_yem_fiyat_gecmisi g where g.yem_id = y.id and g.zaman = y.guncelleme);
  if (select count(*) from public.kooperatif_yem_fiyat_gecmisi) <> n then raise exception 'T4 başlangıç yazması tekrarladı'; end if;
  delete from public.kooperatif_yem_fiyatlari where id = pg_temp.k('yonca');
  if pg_temp.gecmis(pg_temp.k('yonca')) <> '' then raise exception 'T4 silinen kalemin geçmişi kaldı'; end if;
  insert into _sonuc values (4, 'Kalem listeden silinince geçmişi de silinir; dosya yeniden çalıştırılınca geçmiş çoğalmaz', 'geçti');
end $$;

reset role;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
