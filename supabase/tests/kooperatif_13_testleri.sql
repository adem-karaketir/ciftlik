-- Agrovia yem teslimi (20270111000001_kooperatif_yem_teslim.sql) testleri.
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
create or replace function pg_temp.kullanici(p_kadi text) returns uuid language sql security definer as $$
  select user_id from public.user_profiles where kullanici_adi = p_kadi $$;
grant execute on function pg_temp.kullanici(text) to authenticated;
create or replace function pg_temp.hata(p_sql text) returns text language plpgsql as $$
begin execute p_sql; return 'yok';
exception when others then return sqlstate || ': ' || sqlerrm; end $$;
grant execute on function pg_temp.hata(text) to authenticated, anon;
-- RLS'siz okuyucular (yalnız test için)
create or replace function pg_temp.satis(p uuid) returns public.kooperatif_yem_satis language sql security definer as $$ select * from public.kooperatif_yem_satis where id = p $$;
grant execute on function pg_temp.satis(uuid) to authenticated;
create or replace function pg_temp.depo(p uuid) returns numeric language sql security definer as $$
  select coalesce(sum(miktar), 0) from public.kooperatif_depo_hareket where satis_id = p and not iptal $$;
grant execute on function pg_temp.depo(uuid) to authenticated;
create or replace function pg_temp.cari(p uuid) returns numeric language sql security definer as $$
  select coalesce(sum(tutar), 0) from public.kooperatif_cari where satis_id = p and not iptal $$;
grant execute on function pg_temp.cari(uuid) to authenticated;

select pg_temp.olarak('00000000-0000-0000-0000-00000000fd01');
insert into _k select 'a', public.platform_kooperatif_kaydet(null, 'A Kooperatifi', 'Konya', '', 'mudur@koop-a.test');
insert into _k select 'b', public.platform_kooperatif_kaydet(null, 'B Kooperatifi', 'Sivas', '', 'mudur@koop-b.test');
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd03');
do $$ begin perform public.kooperatif_bilgisi(); end $$;
insert into _k select 'bveli', public.koop_calisan_ac(pg_temp.k('b'), 'veli.b', 'B Çalışanı', null, 'personel', 'gecici123');
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
do $$ begin perform public.kooperatif_bilgisi(); end $$;
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad, koy) select pg_temp.k('a'), g::text, 'Üye ' || g, 'Yeşilova' from generate_series(1, 3) g;
insert into _k select 'u' || uye_no, id from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('a');
insert into _k select 'ali', public.koop_calisan_ac(pg_temp.k('a'), 'ali.yem', 'Ali Şoför', null, 'personel', 'gecici123');
insert into _k select 'veli', public.koop_calisan_ac(pg_temp.k('a'), 'veli.yem', 'Veli Toplayıcı', null, 'personel', 'gecici123');
insert into _k select 'pasif', public.koop_calisan_ac(pg_temp.k('a'), 'pasif.yem', 'Pasif Kişi', null, 'personel', 'gecici123');
insert into public.kooperatif_yem_fiyatlari (kooperatif_id, ad, birim, torba_kg, fiyat, urun) values (pg_temp.k('a'), 'Süt yemi', 'torba', 50, 785, 'sut_yemi');
insert into public.kooperatif_yem_fiyatlari (kooperatif_id, ad, birim, fiyat, aktif) values (pg_temp.k('a'), 'Eski yem', 'torba', 500, false);
insert into _k select 'sy', id from public.kooperatif_yem_fiyatlari where ad = 'Süt yemi';
insert into _k select 'eski', id from public.kooperatif_yem_fiyatlari where ad = 'Eski yem';
reset role;
update public.kooperatif_yetkilileri set aktif = false where id = pg_temp.k('pasif');
insert into _k select 'ali_u', pg_temp.kullanici('ali.yem');
insert into _k select 'veli_u', pg_temp.kullanici('veli.yem');
create temp table _kod (uye text primary key, kod text);
grant all on _kod to authenticated;
insert into _kod select uye_no, davet_kodu from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('a');

-- 1: götürülecek yemi yalnız yönetici yazar; kayıt bekler, depodan düşmez, cariye yazılmaz; götürecek kişi bu kooperatifin aktif çalışanı olmalı
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
do $$ declare a uuid := pg_temp.k('a'); s public.kooperatif_yem_satis; begin
  insert into _k select 'g1', public.koop_yem_gonder(a, pg_temp.k('u1'), pg_temp.k('sy'), 5, null, null, 'cari', pg_temp.k('ali'), ' Kapıya bırakılacak ');
  insert into _k select 'g2', public.koop_yem_gonder(a, pg_temp.k('u2'), pg_temp.k('sy'), 3, 800, public._tr_bugun() + 2, 'pesin', null, null);
  s := pg_temp.satis(pg_temp.k('g1'));
  if s.durum <> 'bekliyor' or s.teslim <> 'arac' or s.birim_fiyat <> 785 or s.teslim_calisan_id <> pg_temp.k('ali') or s.aciklama <> 'Kapıya bırakılacak' then raise exception 'T1 kayıt: %', s; end if;
  if pg_temp.depo(pg_temp.k('g1')) <> 0 or pg_temp.cari(pg_temp.k('g1')) <> 0 then raise exception 'T1 bekleyen kayıt depodan düştü / cariye yazıldı'; end if;
  if pg_temp.hata(format('select public.koop_yem_gonder(%L, %L, %L, 1, null, null, ''cari'', %L)', a, pg_temp.k('u1'), pg_temp.k('sy'), pg_temp.k('bveli'))) not like 'P0002%' then raise exception 'T1 başka kooperatifin çalışanı'; end if;
  if pg_temp.hata(format('select public.koop_yem_gonder(%L, %L, %L, 1, null, null, ''cari'', %L)', a, pg_temp.k('u1'), pg_temp.k('sy'), pg_temp.k('pasif'))) not like 'P0002%' then raise exception 'T1 pasif çalışan'; end if;
  if pg_temp.hata(format('select public.koop_yem_gonder(%L, %L, %L, 1, null, null, ''cari'', null)', a, pg_temp.k('u1'), pg_temp.k('eski'))) not like '22023%satışta değil%' then raise exception 'T1 pasif yem'; end if;
  if pg_temp.hata(format('select public.koop_yem_gonder(%L, %L, %L, 1, null, %L, ''cari'', null)', a, pg_temp.k('u1'), pg_temp.k('sy'), public._tr_bugun() + 90)) not like '22023%' then raise exception 'T1 çok ileri tarih'; end if;
  if pg_temp.hata(format('select public.koop_yem_gonder(%L, %L, %L, 0, null, null, ''cari'', null)', a, pg_temp.k('u1'), pg_temp.k('sy'))) not like '22023%' then raise exception 'T1 sıfır miktar'; end if;
end $$;
select pg_temp.olarak(pg_temp.k('ali_u'));
do $$ begin
  if pg_temp.hata(format('select public.koop_yem_gonder(%L, %L, %L, 1, null, null, ''cari'', %L)', pg_temp.k('a'), pg_temp.k('u1'), pg_temp.k('sy'), pg_temp.k('ali'))) not like '42501%' then raise exception 'T1 çalışan gönderi yazdı'; end if;
  if pg_temp.hata(format('select public.koop_yem_gonderi_ata(%L, %L)', pg_temp.k('g2'), pg_temp.k('ali'))) not like '42501%' then raise exception 'T1 çalışan kendine atadı'; end if;
  insert into _sonuc values (1, 'Götürülecek yemi yalnız yönetici yazar; kayıt bekler (depo ve cari değişmez); götürecek kişi bu kooperatifin aktif çalışanı olmalı', 'geçti');
end $$;

-- 2: çalışan yalnız kendisine atanan teslimleri görür, fiyat görmez; atama değişince liste değişir
select pg_temp.olarak(pg_temp.k('ali_u'));
do $$ declare n int; begin
  select count(*) into n from public.koop_yem_gorevlerim(pg_temp.k('a'), null);
  if n <> 1 then raise exception 'T2 ali görev sayısı %', n; end if;
  if (select uye_ad || '/' || koy || '/' || miktar from public.koop_yem_gorevlerim(pg_temp.k('a'), null)) <> 'Üye 1/Yeşilova/5.00' then raise exception 'T2 görev alanları'; end if;
  if exists (select 1 from information_schema.routines r join information_schema.parameters p on p.specific_name = r.specific_name
             where r.routine_name = 'koop_yem_gorevlerim' and p.parameter_name in ('birim_fiyat', 'tutar', 'fiyat')) then raise exception 'T2 fiyat görünüyor'; end if;
  if exists (select 1 from public.kooperatif_yem_satis) then raise exception 'T2 çalışan satış tablosunu okudu'; end if;
  if pg_temp.hata(format('select * from public.koop_yem_gorevlerim(%L, null)', pg_temp.k('b'))) not like '42501%' then raise exception 'T2 başka kooperatif'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
do $$ begin
  perform public.koop_yem_gonderi_ata(pg_temp.k('g2'), pg_temp.k('veli'));
  if pg_temp.hata(format('select public.koop_yem_gonderi_ata(%L, %L)', pg_temp.k('g2'), pg_temp.k('bveli'))) not like 'P0002%' then raise exception 'T2 başka kooperatif çalışanına atandı'; end if;
end $$;
select pg_temp.olarak(pg_temp.k('veli_u'));
do $$ begin
  if (select count(*) from public.koop_yem_gorevlerim(pg_temp.k('a'), null)) <> 1 then raise exception 'T2 veli görevi yok'; end if;
  insert into _sonuc values (2, 'Çalışan yalnız kendisine atanan teslimleri görür (üye, köy, yem, miktar; fiyat yok); yönetici götüreni değiştirir', 'geçti');
end $$;

-- 3: teslim: yalnız atanan çalışan veya yönetici; depodan düşer, cariye yazılır; ikinci kez teslim edilmez
select pg_temp.olarak(pg_temp.k('veli_u'));
do $$ begin
  if pg_temp.hata(format('select public.koop_yem_teslim(%L)', pg_temp.k('g1'))) not like '42501%' then raise exception 'T3 atanmayan teslim etti'; end if;
end $$;
select pg_temp.olarak(pg_temp.k('ali_u'));
do $$ declare s public.kooperatif_yem_satis; begin
  insert into storage.objects (bucket_id, name) values ('koop-teslim-foto', pg_temp.k('a') || '/' || pg_temp.k('g1') || '/1.jpg');
  perform public.koop_yem_teslim(pg_temp.k('g1'), pg_temp.k('a') || '/' || pg_temp.k('g1') || '/1.jpg');  -- 44. dosyadan beri çalışana fotoğraf zorunlu
  s := pg_temp.satis(pg_temp.k('g1'));
  if s.durum <> 'teslim' or s.tarih <> public._tr_bugun() or s.teslim_zaman is null or s.teslim_eden_ad is null then raise exception 'T3 teslim: %', s; end if;
  if pg_temp.depo(pg_temp.k('g1')) <> -5 or pg_temp.cari(pg_temp.k('g1')) <> -3925 then raise exception 'T3 depo/cari: % %', pg_temp.depo(pg_temp.k('g1')), pg_temp.cari(pg_temp.k('g1')); end if;
  if pg_temp.hata(format('select public.koop_yem_teslim(%L)', pg_temp.k('g1'))) not like '22023%zaten%' then raise exception 'T3 çift teslim'; end if;
  if (select durum from public.koop_yem_gorevlerim(pg_temp.k('a'), public._tr_bugun())) <> 'teslim' then raise exception 'T3 teslim edilen listede yok'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
do $$ begin
  perform public.koop_yem_teslim(pg_temp.k('g2'));
  if pg_temp.depo(pg_temp.k('g2')) <> -3 or pg_temp.cari(pg_temp.k('g2')) <> 0 then raise exception 'T3 peşin teslim'; end if;
  if pg_temp.hata(format('select public.koop_yem_gonderi_ata(%L, null)', pg_temp.k('g2'))) not like '22023%' then raise exception 'T3 teslimden sonra atama değişti'; end if;
  insert into _sonuc values (3, 'Teslimi yalnız atanan çalışan veya yönetici yapar; teslimde depodan düşer, cariye ise borç yazılır, peşinde cari değişmez; ikinci teslim yok', 'geçti');
end $$;

-- 4: bekleyen gönderi iptal edilir ve teslim edilemez; teslim edilmiş gönderinin iptali depo ve cariyi geri alır
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
do $$ begin
  insert into _k select 'g3', public.koop_yem_gonder(pg_temp.k('a'), pg_temp.k('u1'), pg_temp.k('sy'), 2, null, null, 'cari', pg_temp.k('ali'), null);
  perform public.koop_yem_satis_iptal(pg_temp.k('g3'), 'Üye vazgeçti');
  if pg_temp.hata(format('select public.koop_yem_teslim(%L)', pg_temp.k('g3'))) not like '22023%iptal%' then raise exception 'T4 iptal teslim edildi'; end if;
  insert into _k select 'g4', public.koop_yem_gonder(pg_temp.k('a'), pg_temp.k('u1'), pg_temp.k('sy'), 4, null, null, 'cari', pg_temp.k('ali'), null);
  perform public.koop_yem_teslim(pg_temp.k('g4'));
  perform public.koop_yem_satis_iptal(pg_temp.k('g4'), 'Yanlış yem');
  if pg_temp.depo(pg_temp.k('g4')) <> 0 or pg_temp.cari(pg_temp.k('g4')) <> 0 then raise exception 'T4 iptal geri almadı'; end if;
  insert into _k select 'g5', public.koop_yem_gonder(pg_temp.k('a'), pg_temp.k('u1'), pg_temp.k('sy'), 6, null, public._tr_bugun() + 1, 'cari', pg_temp.k('ali'), null);
  insert into _sonuc values (4, 'Bekleyen gönderi gerekçeyle iptal edilir ve sonra teslim edilemez; teslim edilmiş gönderinin iptali depo ve cariyi geri alır', 'geçti');
end $$;

-- 5: çiftçi kendi çiftliğine bağlı üyeliğin yolda olan ve teslim edilen yemini görür; iptaller ve başka çiftlikler görünmez
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd04');
do $$ begin perform public.kooperatif_baglan((select kod from _kod where uye = '1')); end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd06');
do $$ begin perform public.kooperatif_baglan((select kod from _kod where uye = '2')); end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd04');
do $$ declare r record; n int; begin
  select count(*) into n from public.ciftci_yem_teslimleri('fd000000-0000-0000-0000-000000000001', null);
  if n <> 2 then raise exception 'T5 çiftçi kayıt sayısı %', n; end if;
  select * into r from public.ciftci_yem_teslimleri('fd000000-0000-0000-0000-000000000001', null) limit 1;
  if r.durum <> 'bekliyor' or r.getiren <> 'Ali Şoför' or r.kooperatif <> 'A Kooperatifi' or r.urun <> 'sut_yemi' or r.miktar <> 6 then raise exception 'T5 yolda: %', r; end if;
  select * into r from public.ciftci_yem_teslimleri('fd000000-0000-0000-0000-000000000001', null) offset 1;
  if r.durum <> 'teslim' or r.tutar <> 3925 or r.teslim_zaman is null then raise exception 'T5 teslim: %', r; end if;
  if pg_temp.hata('select * from public.ciftci_yem_teslimleri(''fd000000-0000-0000-0000-000000000002'', null)') not like '42501%' then raise exception 'T5 başka çiftlik'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd06');
do $$ begin
  if (select count(*) from public.ciftci_yem_teslimleri('fd000000-0000-0000-0000-000000000002', null)) <> 1 then raise exception 'T5 çiftlik 2'; end if;
  insert into _sonuc values (5, 'Çiftçi yalnız kendi çiftliğinin yolda olan ve teslim edilen yemini görür (getiren, tutar, ürün türü); iptaller görünmez', 'geçti');
end $$;

reset role;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
