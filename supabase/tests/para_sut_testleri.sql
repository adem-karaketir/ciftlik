-- Agrovia 49. veritabanı dosyası (20270117000001_para_sut_dogrulugu.sql, Sürüm 4.13) testleri:
-- fiyatsız kooperatif teslimatı, teslimatın değiştirilemezliği, toplayıcının tarih sınırı (doğrudan yazmada), "20 torba".
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000f101', 'kurucu@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000f102', 'mudur@koop-p.test', now()),
  ('00000000-0000-0000-0000-00000000f104', 'sahip@agrovia.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000f101');
insert into public.farms (id, ad) values ('f1000000-0000-0000-0000-000000000001', 'Çiftlik P');
insert into public.farm_members (farm_id, user_id, rol) values ('f1000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000f104', 'sahip');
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
create or replace function pg_temp.kullanici(p_kadi text) returns uuid language sql security definer as $$ select user_id from public.user_profiles where kullanici_adi = p_kadi $$;
grant execute on function pg_temp.kullanici(text) to authenticated;
create or replace function pg_temp.teslim(p_tarih date) returns table (n bigint, fiyatsiz bigint, kg numeric) language sql security definer as $$
  select count(*), count(*) filter (where birim_fiyat is null), coalesce(sum(kabul_kg), 0) from public.milk_deliveries where farm_id = 'f1000000-0000-0000-0000-000000000001' and tarih = p_tarih $$;
grant execute on function pg_temp.teslim(date) to authenticated;
create or replace function pg_temp.cari() returns numeric language sql security definer as $$
  select coalesce(sum(tutar), 0) from public.coop_ledger where farm_id = 'f1000000-0000-0000-0000-000000000001' and tur = 'sut' $$;
grant execute on function pg_temp.cari() to authenticated;

select pg_temp.olarak('00000000-0000-0000-0000-00000000f101');
insert into _k select 'a', public.platform_kooperatif_kaydet(null, 'P Kooperatifi', 'Konya', '', 'mudur@koop-p.test');
select pg_temp.olarak('00000000-0000-0000-0000-00000000f102');
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) select pg_temp.k('a'), g::text, 'Üye ' || g from generate_series(1, 2) g;
insert into _k select 'u' || uye_no, id from public.kooperatif_uyeleri;
reset role;
create temp table _kod as select uye_no, davet_kodu from public.kooperatif_uyeleri;
grant all on _kod to authenticated;

-- 1: fiyat yokken kooperatif sütü karneye fiyatsız yazılır (tank boşalır), cariye geçmez; fiyat gelince fiyatlı olur, cariye tek kez geçer
select pg_temp.olarak('00000000-0000-0000-0000-00000000f104');
do $$ begin perform public.kooperatif_baglan((select davet_kodu from _kod where uye_no = '1')); end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000f102');
do $$ declare d date := public._tr_bugun() - 1; begin
  perform public.koop_sut_kaydet(pg_temp.k('a'), d, jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u1'), 'kg', 120.5)));
  if (select n from pg_temp.teslim(d)) <> 1 or (select fiyatsiz from pg_temp.teslim(d)) <> 1 or (select kg from pg_temp.teslim(d)) <> 120.5 then raise exception 'T1 fiyatsız teslimat yazılmadı'; end if;
  if pg_temp.cari() <> 0 then raise exception 'T1 fiyatsız süt cariye yazıldı'; end if;
  -- kooperatif miktarı düzeltir: fiyatsız kayıt yenilenir, çift olmaz
  perform public.koop_sut_kaydet(pg_temp.k('a'), d, jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u1'), 'kg', 110, 'gerekce', 'Tartı hatası')));
  if (select n from pg_temp.teslim(d)) <> 1 or (select kg from pg_temp.teslim(d)) <> 110 then raise exception 'T1 düzeltme yansımadı'; end if;
  insert into public.kooperatif_fiyatlari (kooperatif_id, ay, fiyat) values (pg_temp.k('a'), date_trunc('month', d)::date, 20);
  if (select n from pg_temp.teslim(d)) <> 1 or (select fiyatsiz from pg_temp.teslim(d)) <> 0 then raise exception 'T1 fiyat gelince teslimat fiyatlanmadı'; end if;
  if pg_temp.cari() <> 2200 then raise exception 'T1 cari yanlış: %', pg_temp.cari(); end if;
  update public.kooperatif_fiyatlari set fiyat = 20 where kooperatif_id = pg_temp.k('a');
  if pg_temp.cari() <> 2200 then raise exception 'T1 aynı fiyat çift yazdı: %', pg_temp.cari(); end if;
  insert into _sonuc values (1, 'Fiyatsız ayda kooperatif sütü karneye fiyatsız yazılır, cariye geçmez; fiyat girilince fiyatlanır ve cariye tek kez geçer', 'geçti');
end $$;
reset role;

-- 2: çiftçi elle fiyatsız teslimat giremez; teslimatın kilo/fiyat/tarihi değiştirilemez (not değişebilir)
do $$ declare v uuid; begin
  begin insert into public.milk_deliveries (farm_id, tarih, teslim_kg, kabul_kg, kg_l, birim_fiyat) values ('f1000000-0000-0000-0000-000000000001', public._tr_bugun() - 3, 50, 50, 1.03, null);
    raise exception 'T2 elle fiyatsız teslimat girildi'; exception when check_violation or not_null_violation then null; when others then if sqlerrm like 'T2%' then raise; end if; raise exception 'T2 beklenmeyen: % %', sqlstate, sqlerrm; end;
  insert into public.milk_deliveries (farm_id, tarih, teslim_kg, kabul_kg, kg_l, birim_fiyat) values ('f1000000-0000-0000-0000-000000000001', public._tr_bugun() - 3, 50, 50, 1.03, 20) returning id into v;
  begin update public.milk_deliveries set kabul_kg = 40 where id = v; raise exception 'T2 kilo değişti'; exception when insufficient_privilege then null; end;
  begin update public.milk_deliveries set birim_fiyat = 25 where id = v; raise exception 'T2 fiyat değişti'; exception when insufficient_privilege then null; end;
  begin update public.milk_deliveries set tarih = tarih - 1 where id = v; raise exception 'T2 tarih değişti'; exception when insufficient_privilege then null; end;
  update public.milk_deliveries set notlar = 'Yağ oranı iyi' where id = v;
  insert into _sonuc values (2, 'Elle fiyatsız teslimat girilemez; teslimatın kilo, fiyat ve tarihi sonradan değiştirilemez, not değişebilir', 'geçti');
end $$;

-- 3: süt toplayıcı tabloya doğrudan yazsa da yalnız bugün ve önceki iki güne yazabilir; yönetici eski güne yazabilir
select pg_temp.olarak('00000000-0000-0000-0000-00000000f102');
insert into _k select 'ali', public.koop_calisan_ac(pg_temp.k('a'), 'p.toplayici', 'P Toplayıcı', null, 'personel', 'gecici123');
do $$ begin perform public.koop_uye_ata(pg_temp.k('a'), pg_temp.k('ali'), array[pg_temp.k('u2')]); end $$;
select pg_temp.olarak(pg_temp.kullanici('p.toplayici'));
do $$ begin
  begin insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg) values (pg_temp.k('a'), pg_temp.k('u2'), public._tr_bugun() - 5, 50);
    raise exception 'T3 toplayıcı eski güne yazdı'; exception when insufficient_privilege then null; end;
  begin insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg) values (pg_temp.k('a'), pg_temp.k('u2'), public._tr_bugun() + 1, 50);
    raise exception 'T3 toplayıcı ileri güne yazdı'; exception when insufficient_privilege or check_violation then null; end;
  insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg) values (pg_temp.k('a'), pg_temp.k('u2'), public._tr_bugun() - 2, 50);
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000f102');
do $$ begin
  insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg) values (pg_temp.k('a'), pg_temp.k('u2'), public._tr_bugun() - 20, 60);
  insert into _sonuc values (3, 'Süt toplayıcı doğrudan yazmada da yalnız bugün ve önceki iki güne yazabilir; yönetici eski güne yazabilir', 'geçti');
end $$;
reset role;

-- 4: kooperatiften yem alımı carisinde "20 torba" / "2.5 torba"
do $$ declare f uuid; begin
  insert into public.feeds (farm_id, ad, grup, torba_kg) values ('f1000000-0000-0000-0000-000000000001', 'P yem', 'Süt yemi', 50) returning id into f;
  insert into public.stock_movements (farm_id, feed_id, tarih, tur, kg, torba_adet, torba_fiyat, tedarikci) values ('f1000000-0000-0000-0000-000000000001', f, public.bugun_tr(), 'alim', 1000, 20, 600, 'Kooperatif');
  insert into public.stock_movements (farm_id, feed_id, tarih, tur, kg, torba_adet, torba_fiyat, tedarikci) values ('f1000000-0000-0000-0000-000000000001', f, public.bugun_tr(), 'alim', 125, 2.5, 600, 'Kooperatif');
  if not exists (select 1 from public.coop_ledger where aciklama = 'Yem alımı – P yem (20 torba)') then raise exception 'T4 20 torba yazımı: %', (select string_agg(aciklama, ' | ') from public.coop_ledger where tur = 'yem'); end if;
  if not exists (select 1 from public.coop_ledger where aciklama = 'Yem alımı – P yem (2.5 torba)') then raise exception 'T4 2.5 torba yazımı'; end if;
  insert into _sonuc values (4, 'Kooperatiften yem alımının cari açıklaması "20 torba" (".0" yok), kesirli "2.5 torba"', 'geçti');
end $$;

select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
