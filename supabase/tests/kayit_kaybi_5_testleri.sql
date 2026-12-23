-- Agrovia 81. veritabanı dosyası (20270218000001_kayit_kaybi_5.sql, Sürüm 5.1) testleri. Tek işlemde çalışır, sonunda geri alınır.
-- "E1 tekrar": 79. dosyadaki hâliyle başarısız olur (yeniden oluşturulan günde ilaçlı süt 0 görünür).
\set ON_ERROR_STOP 1
begin;
create temp table _sonuc (no int, test text, sonuc text); grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) values ('00000000-0000-0000-0000-00000000e501', 'sahip6@agrovia.test', now());
insert into public.farms (id, ad) values ('e9500000-0000-0000-0000-000000000001', 'Çiftlik P'), ('e9500000-0000-0000-0000-000000000002', 'Çiftlik R');
insert into public.farm_members (farm_id, user_id, rol) select ('e9500000-0000-0000-0000-00000000000' || g)::uuid, '00000000-0000-0000-0000-00000000e501', 'sahip' from generate_series(1, 2) g;
insert into public.animals (id, farm_id, kupe, cinsiyet, dogum_tarihi) select ('ea500000-0000-0000-0000-00000000000' || g)::uuid, 'e9500000-0000-0000-0000-000000000001', 'TRP' || g, 'D', '2022-01-01' from generate_series(1, 2) g;
create function pg_temp.hata(p text) returns text language plpgsql as $$ begin execute p; return 'yok'; exception when others then return sqlstate; end $$;
create function pg_temp.gun(g date) returns public.milk_days language sql as $$ select * from public.milk_days where farm_id = 'e9500000-0000-0000-0000-000000000001' and tarih = g $$;
-- 10 L gün; 1. inek 4 L ilaçlı, 2. inek 6 L
create function pg_temp.olc(g date) returns void language sql as $$
  insert into public.cow_milk_records (farm_id, animal_id, tarih, sagim, litre, ilacli) values ('e9500000-0000-0000-0000-000000000001', 'ea500000-0000-0000-0000-000000000001', g, 'sabah', 4, true),
    ('e9500000-0000-0000-0000-000000000001', 'ea500000-0000-0000-0000-000000000002', g, 'sabah', 6, false) $$;
create function pg_temp.yeni(g date, p_toplam numeric, p_ilacli numeric) returns void language sql as $$
  insert into public.milk_days (farm_id, tarih, sabah_l, toplam_l, ilacli_l) values ('e9500000-0000-0000-0000-000000000001', g, p_toplam, p_toplam, p_ilacli) $$;
select pg_temp.olc(g) from unnest(array['2023-07-01', '2023-07-03', '2023-07-05', '2023-07-07']::date[]) g;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000e501","role":"authenticated"}', true);
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000e501', true); perform set_config('role', 'authenticated', true); end $$;

-- 1 (E1 tekrar): gün satırı yokken ilaçlı 0 ile oluşturulursa ölçümlerdeki 4 L ayrılır
do $$ begin
  perform pg_temp.yeni('2023-07-01', 10, 0);
  if (pg_temp.gun('2023-07-01')).ilacli_l <> 4 or (pg_temp.gun('2023-07-01')).satisa_ayrilan_l <> 6 then raise exception 'T1 %', pg_temp.gun('2023-07-01'); end if;
  perform pg_temp.yeni('2023-07-03', 10, 5); if (pg_temp.gun('2023-07-03')).ilacli_l <> 5 then raise exception 'T1 fazlası korunmadı'; end if;
  perform pg_temp.yeni('2023-07-09', 10, 0); if (pg_temp.gun('2023-07-09')).ilacli_l <> 0 then raise exception 'T1 ölçümsüz gün'; end if;
  insert into _sonuc values (1, 'Yeni günde ilaçlı süt ölçümlerin altında kalmaz; satılabilir en çok 6 L', 'geçti');
end $$;
-- 2: sığmıyorsa reddedilir; ekle-ya-da-güncelle yolu da aynı
do $$ begin
  if pg_temp.hata($q$select pg_temp.yeni('2023-07-05', 3, 0)$q$) <> 'P0001' then raise exception 'T2 sığmayan'; end if;
  insert into public.milk_days (farm_id, tarih, sabah_l, toplam_l, ilacli_l) values ('e9500000-0000-0000-0000-000000000001', '2023-07-05', 10, 10, 0)
    on conflict (farm_id, tarih) do update set toplam_l = excluded.toplam_l, ilacli_l = excluded.ilacli_l;
  if (pg_temp.gun('2023-07-05')).ilacli_l <> 4 then raise exception 'T2 upsert'; end if;
  insert into public.milk_days (farm_id, tarih, sabah_l, toplam_l, ilacli_l) values ('e9500000-0000-0000-0000-000000000001', '2023-07-05', 12, 12, 0)
    on conflict (farm_id, tarih) do update set toplam_l = excluded.toplam_l, ilacli_l = excluded.ilacli_l, tarih = excluded.tarih, farm_id = excluded.farm_id;
  if (pg_temp.gun('2023-07-05')).ilacli_l <> 4 or (pg_temp.gun('2023-07-05')).toplam_l <> 12 then raise exception 'T2 ikinci upsert'; end if;
  insert into _sonuc values (2, 'Ölçümler güne sığmıyorsa kayıt reddedilir; aynı güne yeniden yazma çalışır', 'geçti');
end $$;
-- 3 (E1 tekrar): gün taşınamaz
do $$ begin
  if pg_temp.hata($q$update public.milk_days set tarih = '2023-06-30' where tarih = '2023-07-01'$q$) <> 'P0001' then raise exception 'T3 tarih'; end if;
  if pg_temp.hata($q$update public.milk_days set farm_id = 'e9500000-0000-0000-0000-000000000002' where tarih = '2023-07-01'$q$) <> 'P0001' then raise exception 'T3 işletme'; end if;
  update public.milk_days set notlar = 'n', toplam_l = 11 where tarih = '2023-07-01'; if (pg_temp.gun('2023-07-01')).toplam_l <> 11 then raise exception 'T3 olağan düzeltme'; end if;
  insert into _sonuc values (3, 'Gün başka tarihe ya da işletmeye taşınamaz; olağan düzeltme çalışır', 'geçti');
end $$;
-- 4 (E1 tekrar): sahip de tek günü doğrudan silemez
do $$ begin
  if pg_temp.hata($q$delete from public.milk_days where tarih = '2023-07-01'$q$) <> '42501' or (pg_temp.gun('2023-07-01')).id is null then raise exception 'T4 silindi'; end if;
  insert into _sonuc values (4, 'Süt günü doğrudan silinemez', 'geçti');
end $$;
-- 5: hayvan bazlı kayıt, gün satırı yokken de doğru kurar
do $$ declare r jsonb; begin
  r := public.inek_sut_kaydet_surumlu('e9500000-0000-0000-0000-000000000001', '2023-07-07', 'sabah', '[]', 0, 0, 0, false, null, 0);
  if (r->>'toplam')::numeric <> 10 or (pg_temp.gun('2023-07-07')).ilacli_l <> 4 then raise exception 'T5 %', r; end if;
  insert into _sonuc values (5, 'Hayvan bazlı kayıt yeni günü ölçümlerden doğru kurar', 'geçti');
end $$;
-- 6: örnek veri temizleme ve işletme silme çalışır
do $$ begin
  if pg_temp.hata($q$select public.ornek_veri_temizle('e9500000-0000-0000-0000-000000000001', true, true)$q$) <> 'yok' then raise exception 'T6 örnek temizleme: %', pg_temp.hata($q$select public.ornek_veri_temizle('e9500000-0000-0000-0000-000000000001', true, true)$q$); end if;
  if exists (select 1 from public.milk_days where farm_id = 'e9500000-0000-0000-0000-000000000001') then raise exception 'T6 gün kaldı'; end if;
end $$;
reset role;
do $$ begin
  insert into public.milk_days (farm_id, tarih, sabah_l, toplam_l) values ('e9500000-0000-0000-0000-000000000002', '2023-07-01', 5, 5);
  delete from public.farms where id = 'e9500000-0000-0000-0000-000000000002';
  if exists (select 1 from public.milk_days where farm_id = 'e9500000-0000-0000-0000-000000000002') then raise exception 'T6 işletme silinince gün kaldı'; end if;
  insert into _sonuc values (6, 'Örnek veri temizleme ve işletme silme çalışır', 'geçti');
end $$;
select no, test, sonuc from _sonuc order by no;
rollback;
