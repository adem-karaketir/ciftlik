-- Agrovia 89. veritabanı dosyası (20270301000001_sut_gunu_sil.sql, Sürüm 5.22) testleri. Tek işlemde çalışır, sonunda geri alınır.
\set ON_ERROR_STOP 1
begin;
create temp table _sonuc (no int, test text, sonuc text); grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) select ('00000000-0000-0000-0000-00000000890' || g)::uuid, 'ss' || g || '@agrovia.test', now() from generate_series(1, 4) g;
insert into public.farms (id, ad) values ('e8900000-0000-0000-0000-000000000001', 'Çiftlik S'), ('e8900000-0000-0000-0000-000000000002', 'Çiftlik T');
insert into public.farm_members (farm_id, user_id, rol) values
  ('e8900000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000008901', 'sahip'), ('e8900000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000008902', 'yonetici'),
  ('e8900000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000008903', 'personel'), ('e8900000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000008904', 'sahip');
insert into public.animals (id, farm_id, kupe, cinsiyet, dogum_tarihi) values ('ea890000-0000-0000-0000-000000000001', 'e8900000-0000-0000-0000-000000000001', 'TRS1', 'D', '2020-01-01');
insert into public.milk_days (farm_id, tarih, sabah_l, toplam_l, ilacli_l) select 'e8900000-0000-0000-0000-000000000001', g, 200, 200, 0 from unnest(array['2023-07-01', '2023-07-02', '2023-07-03', '2023-08-01']::date[]) g;
insert into public.milk_days (farm_id, tarih, sabah_l, toplam_l) values ('e8900000-0000-0000-0000-000000000002', '2023-07-01', 200, 200);
insert into public.cow_milk_records (farm_id, animal_id, tarih, sagim, litre, ilacli) values
  ('e8900000-0000-0000-0000-000000000001', 'ea890000-0000-0000-0000-000000000001', '2023-07-02', 'sabah', 9, true), ('e8900000-0000-0000-0000-000000000001', 'ea890000-0000-0000-0000-000000000001', '2023-07-03', 'sabah', 5, false);
insert into public.coop_month_close (farm_id, ay, devreden, ay_net, para, kapanis, durum) values ('e8900000-0000-0000-0000-000000000001', '2023-08-01', 0, 0, 0, 0, 'kapali');
create function pg_temp.kisi(p text) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true); perform set_config('request.jwt.claim.sub', p, true); perform set_config('role', 'authenticated', true); end $$;
create function pg_temp.sil(g date, l numeric, f int default 1) returns text language plpgsql as $$ begin
  return public.gun_sut_sil(('e8900000-0000-0000-0000-00000000000' || f)::uuid, g, l)::text; exception when others then return sqlstate; end $$;
create function pg_temp.var(g date) returns boolean language sql as $$ select exists (select 1 from public.milk_days where farm_id = 'e8900000-0000-0000-0000-000000000001' and tarih = g) $$;

do $$ begin
  perform pg_temp.kisi('00000000-0000-0000-0000-000000008903');
  if pg_temp.sil('2023-07-01', 200) <> '42501' or not pg_temp.var('2023-07-01') then raise exception 'T1 personel'; end if;
  perform pg_temp.kisi('00000000-0000-0000-0000-000000008904');
  if pg_temp.sil('2023-07-01', 200) <> '42501' then raise exception 'T1 başka işletme'; end if;
  insert into _sonuc values (1, 'Personel ve başka işletmenin sahibi silemez', 'geçti');
  perform pg_temp.kisi('00000000-0000-0000-0000-000000008901');
  if pg_temp.sil('2023-07-01', 180) <> 'PT409' or pg_temp.sil('2023-07-01', null) <> 'PT409' or pg_temp.sil('2023-06-01', 0) <> 'PT409' or not pg_temp.var('2023-07-01') then raise exception 'T2'; end if;
  insert into _sonuc values (2, 'Ekranda görülen miktar kayıtlıdan farklıysa silinmez', 'geçti');
  if pg_temp.sil('2023-08-01', 200) <> 'P0001' or not pg_temp.var('2023-08-01') then raise exception 'T3'; end if;
  insert into _sonuc values (3, 'Kapatılmış ayın sütü silinmez', 'geçti');
  if pg_temp.sil('2023-07-01', 200) <> '0' or pg_temp.var('2023-07-01') then raise exception 'T4'; end if;
  insert into _sonuc values (4, 'Sahip yanlış girilen günü siler', 'geçti');
  perform pg_temp.kisi('00000000-0000-0000-0000-000000008902');
  if pg_temp.sil('2023-07-02', 200) <> '1' then raise exception 'T5 silme'; end if;
  if pg_temp.var('2023-07-02') or exists (select 1 from public.cow_milk_records where tarih = '2023-07-02') then raise exception 'T5'; end if;
  insert into public.milk_days (farm_id, tarih, sabah_l, toplam_l, ilacli_l) values ('e8900000-0000-0000-0000-000000000001', '2023-07-02', 50, 50, 0);
  if (select ilacli_l from public.milk_days where tarih = '2023-07-02') <> 0 then raise exception 'T5 yeniden giriş'; end if;
  insert into _sonuc values (5, 'Yönetici siler; inek ölçümleri de gider, gün yeniden girilebilir', 'geçti');
  begin delete from public.milk_days where tarih = '2023-07-02'; raise exception 'T6'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (6, 'Doğrudan silme kapalı kalır', 'geçti');
end $$;
reset role;
-- Kalan süt: 1 Tem yok, 2 Tem 50, 3 Tem 200, 1 Ağu 200. 3 Temmuz'da 220 L teslim edilirse 3 Temmuz silinemez
insert into public.milk_deliveries (farm_id, tarih, teslim_kg, kabul_kg, kg_l, birim_fiyat) values ('e8900000-0000-0000-0000-000000000001', '2023-07-03', 220, 220, 1, 10);
do $$ begin
  perform pg_temp.kisi('00000000-0000-0000-0000-000000008901');
  if pg_temp.sil('2023-07-03', 200) <> 'P0001' or not pg_temp.var('2023-07-03') or not exists (select 1 from public.cow_milk_records where tarih = '2023-07-03') then raise exception 'T7'; end if;
  delete from public.milk_deliveries where farm_id = 'e8900000-0000-0000-0000-000000000001' and tarih = '2023-07-03';
  if pg_temp.sil('2023-07-03', 200) <> '1' then raise exception 'T7 teslimat iptalinden sonra'; end if;
  insert into _sonuc values (7, 'Teslim edilmiş süt silinmez (ölçümler de durur); teslimat iptal edilince silinir', 'geçti');
end $$;
reset role;
do $$ begin
  if (select count(*) from public.audit_log where farm_id = 'e8900000-0000-0000-0000-000000000001' and tablo = 'milk_days' and islem = 'DELETE' and kullanici is not null) <> 3 then raise exception 'T8 %', (select count(*) from public.audit_log where tablo = 'milk_days' and islem = 'DELETE'); end if;
  if has_function_privilege('anon', 'public.gun_sut_sil(uuid, date, numeric)', 'execute') then raise exception 'T8 anon'; end if;
  insert into _sonuc values (8, 'Silme İşlem geçmişine kişiyle yazılır; girişsiz çağrılamaz', 'geçti');
end $$;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
