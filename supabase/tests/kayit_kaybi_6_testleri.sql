-- Agrovia 82. veritabanı dosyası (20270219000001_kayit_kaybi_6.sql, Sürüm 5.2) testleri. Tek işlemde çalışır, sonunda geri alınır.
-- "E1/E2 tekrar": 81. dosyadaki hâliyle başarısız olur. İşlem sonu denetimi "set constraints all immediate" ile burada çalıştırılır.
\set ON_ERROR_STOP 1
begin;
create temp table _sonuc (no int, test text, sonuc text); grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) select ('00000000-0000-0000-0000-00000000e60' || g)::uuid, 'k6' || g || '@agrovia.test', now() from generate_series(1, 4) g;
insert into public.farms (id, ad) values ('e9600000-0000-0000-0000-000000000001', 'Çiftlik S');
insert into public.farm_members (farm_id, user_id, rol) values ('e9600000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000e601', 'sahip');
insert into public.animals (id, farm_id, kupe, cinsiyet, dogum_tarihi) select ('ea600000-0000-0000-0000-00000000000' || g)::uuid, 'e9600000-0000-0000-0000-000000000001', 'TRS' || g, 'D', '2022-01-01' from generate_series(1, 2) g;
insert into public.kooperatifler (id, ad) values ('e4600000-0000-0000-0000-000000000001', 'Koop Altı');
insert into public.kooperatif_yetkilileri (kooperatif_id, eposta, rol) values ('e4600000-0000-0000-0000-000000000001', 'k62@agrovia.test', 'yonetici'), ('e4600000-0000-0000-0000-000000000001', 'k63@agrovia.test', 'yonetici');
insert into public.kooperatif_uyeleri (id, kooperatif_id, uye_no, ad) values ('e6600000-0000-0000-0000-000000000001', 'e4600000-0000-0000-0000-000000000001', '1', 'Üye');
create function pg_temp.kim(n int) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claims', format('{"sub":"00000000-0000-0000-0000-00000000e60%s","role":"authenticated","email":"k6%s@agrovia.test"}', n, n), true);
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000e60' || n, true); perform set_config('role', 'authenticated', true); end $$;
-- Her çağrı ayrı bir istek gibi: işlem sonu denetimi de hemen çalışır
create function pg_temp.hata(p text) returns text language plpgsql as $$ begin execute p; set constraints all immediate; set constraints all deferred; return 'yok'; exception when others then return sqlstate; end $$;
create function pg_temp.gun(g date) returns public.milk_days language sql as $$ select * from public.milk_days where farm_id = 'e9600000-0000-0000-0000-000000000001' and tarih = g $$;
create function pg_temp.olc(g date, l1 numeric default 4, l2 numeric default 6) returns void language sql as $$
  insert into public.cow_milk_records (farm_id, animal_id, tarih, sagim, litre, ilacli) values ('e9600000-0000-0000-0000-000000000001', 'ea600000-0000-0000-0000-000000000001', g, 'sabah', l1, true),
    ('e9600000-0000-0000-0000-000000000001', 'ea600000-0000-0000-0000-000000000002', g, 'sabah', l2, false) on conflict (animal_id, tarih, sagim) do update set litre = excluded.litre, ilacli = excluded.ilacli $$;
create function pg_temp.yaz(g date, p_toplam numeric, p_ilacli numeric, p_buzagi numeric default 0) returns void language sql as $$
  insert into public.milk_days (farm_id, tarih, sabah_l, toplam_l, ilacli_l, buzagi_l) values ('e9600000-0000-0000-0000-000000000001', g, p_toplam, p_toplam, p_ilacli, p_buzagi)
    on conflict (farm_id, tarih) do update set sabah_l = excluded.sabah_l, toplam_l = excluded.toplam_l, ilacli_l = excluded.ilacli_l, buzagi_l = excluded.buzagi_l $$;
select pg_temp.kim(1);

-- 1 (E1 tekrar): gün 10/0 kayıtlıyken 4 L ilaçlı ölçüm yazılır, sonra gün yine 10/0 gönderilir
do $$ begin
  if pg_temp.hata($q$select pg_temp.yaz('2023-08-01', 10, 0)$q$) <> 'yok' or (pg_temp.gun('2023-08-01')).ilacli_l <> 0 then raise exception 'T1 kurulum'; end if;
  if pg_temp.hata($q$select pg_temp.olc('2023-08-01')$q$) <> 'yok' then raise exception 'T1 ölçüm'; end if;
  if (pg_temp.gun('2023-08-01')).ilacli_l <> 4 or (pg_temp.gun('2023-08-01')).satisa_ayrilan_l <> 6 then raise exception 'T1 ölçümden sonra %', pg_temp.gun('2023-08-01'); end if;
  if pg_temp.hata($q$select pg_temp.yaz('2023-08-01', 10, 0)$q$) <> 'yok' or (pg_temp.gun('2023-08-01')).ilacli_l <> 4 then raise exception 'T1 yeniden yazınca'; end if;
  insert into _sonuc values (1, 'Var olan güne sonradan yazılan ilaçlı ölçüm: satılabilir 10 L değil 6 L', 'geçti');
end $$;
-- 2: ölçüm sonradan ilaçlı işaretlenir ya da artar; elle ayrılmış fazlası korunur; sığmayan ölçüm bütünüyle reddedilir
do $$ begin
  perform pg_temp.hata($q$select pg_temp.yaz('2023-08-02', 10, 7)$q$); perform pg_temp.hata($q$select pg_temp.olc('2023-08-02')$q$);
  if (pg_temp.gun('2023-08-02')).ilacli_l <> 7 then raise exception 'T2 fazlası korunmadı'; end if;
  if pg_temp.hata($q$update public.cow_milk_records set ilacli = true where tarih = '2023-08-02'$q$) <> 'yok' or (pg_temp.gun('2023-08-02')).ilacli_l <> 10 then raise exception 'T2 işaret'; end if;
  perform pg_temp.hata($q$select pg_temp.yaz('2023-08-03', 10, 0, 8)$q$);
  if pg_temp.hata($q$select pg_temp.olc('2023-08-03')$q$) <> 'P0001' or exists (select 1 from public.cow_milk_records where tarih = '2023-08-03') or (pg_temp.gun('2023-08-03')).ilacli_l <> 0 then raise exception 'T2 sığmayan'; end if;
  insert into _sonuc values (2, 'Elle ayrılan fazlası korunur; güne sığmayan ilaçlı ölçüm iz bırakmadan reddedilir', 'geçti');
end $$;
-- 3: hayvan bazlı kayıt ve onaylı azaltma eskisi gibi; sürüm fazladan artmaz
do $$ declare r jsonb; f uuid := 'e9600000-0000-0000-0000-000000000001'; o jsonb := '[{"animal_id":"ea600000-0000-0000-0000-000000000001","litre":4,"ilacli":true},{"animal_id":"ea600000-0000-0000-0000-000000000002","litre":6,"ilacli":false}]'; begin
  if pg_temp.hata(format('select public.inek_sut_kaydet_surumlu(%L, %L, %L, %L, 0, 0, 0, false, null, 0)', f, '2023-08-04', 'sabah', o)) <> 'yok' then raise exception 'T3 ilk'; end if;
  if (pg_temp.gun('2023-08-04')).ilacli_l <> 4 or (pg_temp.gun('2023-08-04')).version <> 1 then raise exception 'T3 %', pg_temp.gun('2023-08-04'); end if;
  -- ilaçlı ölçüm 20 L olur: günün toplamı aynı işlemde büyüdüğü için reddedilmez
  if pg_temp.hata(format('select public.inek_sut_kaydet_surumlu(%L, %L, %L, %L, 0, 0, 0, false, null, 1)', f, '2023-08-04', 'sabah', replace(o::text, '4,', '20,'))) <> 'yok' or (pg_temp.gun('2023-08-04')).ilacli_l <> 20 or (pg_temp.gun('2023-08-04')).toplam_l <> 26 then raise exception 'T3 artış %', pg_temp.gun('2023-08-04'); end if;
  if pg_temp.hata(format('select public.inek_sut_kaydet_onayli(%L, %L, %L, %L, 0, 0, 0, false, null, 2, 0)', f, '2023-08-04', 'sabah', replace(o::text, 'true', 'false'))) <> 'yok' or (pg_temp.gun('2023-08-04')).ilacli_l <> 0 then raise exception 'T3 onaylı azaltma %', pg_temp.gun('2023-08-04'); end if;
  if pg_temp.hata(format('select public.gun_sut_kaydet_onayli(%L, %L, 2, 10, null, 10, 0, 0, 0, 3, false, false, null)', f, '2023-08-01')) not in ('P0001', 'PT409') then raise exception 'T3 ölçümün altına onay'; end if;
  insert into _sonuc values (3, 'Hayvan bazlı kayıt, büyüyen gün ve onaylı azaltma eskisi gibi', 'geçti');
end $$;
-- 4: eskiden kalmış uyuşmayan gün değiştirilmez; listelenir ve fazlası tanka katılmaz; gün kaydedilince düzelir
reset role;
insert into public.farm_settings (farm_id) values ('e9600000-0000-0000-0000-000000000001') on conflict do nothing;
do $$ begin set constraints all immediate; delete from public.cow_milk_records where farm_id = 'e9600000-0000-0000-0000-000000000001'; delete from public.milk_days where farm_id = 'e9600000-0000-0000-0000-000000000001'; end $$;
set local session_replication_role = replica;
select pg_temp.yaz('2023-08-05', 10, 0), pg_temp.olc('2023-08-05');
set local session_replication_role = origin;
select pg_temp.kim(1);
do $$ begin
  if (pg_temp.gun('2023-08-05')).ilacli_l <> 0 then raise exception 'T4 kendiliğinden değişti'; end if;
  if (select array_agg(array[gunde_l, olcumde_l, fark_l]) from public.sut_ilacli_farklari('e9600000-0000-0000-0000-000000000001')) is distinct from array[array[0, 4, 4]]::numeric[] then raise exception 'T4 liste'; end if;
  if (select tank_l from public.tank_hesapla('e9600000-0000-0000-0000-000000000001')) <> 6 then raise exception 'T4 tank %', (select tank_l from public.tank_hesapla('e9600000-0000-0000-0000-000000000001')); end if;
  perform pg_temp.hata($q$update public.milk_days set notlar = 'n' where tarih = '2023-08-05'$q$);
  if (pg_temp.gun('2023-08-05')).ilacli_l <> 4 or exists (select 1 from public.sut_ilacli_farklari('e9600000-0000-0000-0000-000000000001')) then raise exception 'T4 düzelmedi'; end if;
  if (select tank_l from public.tank_hesapla('e9600000-0000-0000-0000-000000000001')) <> 6 then raise exception 'T4 tank sonra'; end if;
  insert into _sonuc values (4, 'Eski uyuşmazlık listelenir, satılabilir süte katılmaz, gün kaydedilince düzelir', 'geçti');
end $$;
select pg_temp.kim(4);
do $$ begin
  if exists (select 1 from public.sut_ilacli_farklari('e9600000-0000-0000-0000-000000000001')) then raise exception 'T5 başkası gördü'; end if;
  insert into _sonuc values (5, 'Başka kişi bu işletmenin listesini göremez', 'geçti');
end $$;

-- 6 (E2 tekrar): aynı ödeme iki ayrı numarayla
create function pg_temp.ode(n int, p_tutar numeric default 500, b text default '{}') returns jsonb language sql as $$
  select public.koop_cari_ekle_tekil('e4600000-0000-0000-0000-000000000001', 'odeme', public._tr_bugun(), 'Kasım', jsonb_build_array(jsonb_build_object('uye_id', 'e6600000-0000-0000-0000-000000000001', 'tutar', p_tutar)), ('e5600000-0000-4000-8000-00000000000' || n)::uuid, b::uuid[]) $$;
create function pg_temp.defter() returns text language sql security definer as $$ select count(*) || '/' || coalesce(sum(tutar), 0)::int from public.kooperatif_cari where kooperatif_id = 'e4600000-0000-0000-0000-000000000001' $$;
select pg_temp.kim(2);
do $$ declare r jsonb; begin
  if pg_temp.ode(1) <> '{"durum":"yazildi","sonuc":1}' then raise exception 'T6 ilk'; end if;
  r := pg_temp.ode(2); if r->>'durum' <> 'benzer' or r->>'islem' <> 'e5600000-0000-4000-8000-000000000001' or pg_temp.defter() <> '1/-500' then raise exception 'T6 ikinci % %', r, pg_temp.defter(); end if;
  if pg_temp.ode(1)->>'durum' <> 'yazildi' or pg_temp.defter() <> '1/-500' then raise exception 'T6 aynı numara'; end if;
  if pg_temp.ode(3, 600)->>'durum' <> 'yazildi' or pg_temp.defter() <> '2/-1100' then raise exception 'T6 farklı tutar'; end if;
  if pg_temp.ode(2, 500, '{e5600000-0000-4000-8000-000000000001}')->>'durum' <> 'yazildi' or pg_temp.defter() <> '3/-1600' then raise exception 'T6 bilerek ikinci'; end if;
  if pg_temp.ode(4, 500, '{e5600000-0000-4000-8000-000000000001}')->>'islem' <> 'e5600000-0000-4000-8000-000000000002' then raise exception 'T6 üçüncü'; end if;
  insert into _sonuc values (6, 'Aynı ödeme iki numarayla gelirse tek satır; bilerek ikinci ödeme ve farklı tutar yazılır', 'geçti');
end $$;
-- 7: kapanan numara, başka yönetici, yetkisiz kişi, eski kayıt
do $$ begin
  perform public.koop_islem_sonuc('e4600000-0000-0000-0000-000000000001', 'e5600000-0000-4000-8000-000000000005');
  if pg_temp.hata('select pg_temp.ode(5, 700)') <> '22023' then raise exception 'T7 kapalı numara'; end if;
  perform pg_temp.kim(3); if pg_temp.ode(6)->>'durum' <> 'yazildi' then raise exception 'T7 başka yönetici'; end if;
  perform pg_temp.kim(4); if pg_temp.hata('select pg_temp.ode(7)') <> '42501' then raise exception 'T7 yetkisiz %', pg_temp.hata('select pg_temp.ode(7)'); end if;
end $$;
reset role;
update public.kooperatif_islem set zaman = now() - interval '11 minutes' where kooperatif_id = 'e4600000-0000-0000-0000-000000000001';
select pg_temp.kim(2);
do $$ begin
  if pg_temp.ode(8)->>'durum' <> 'yazildi' then raise exception 'T7 on dakika sonra yasak kalmamalı'; end if;
  insert into _sonuc values (7, 'Kapanan numara yazamaz, yetkisiz yazamaz; on dakika sonra aynı kayıt serbesttir', 'geçti');
end $$;
select no, test, sonuc from _sonuc order by no;
rollback;
