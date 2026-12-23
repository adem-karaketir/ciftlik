-- Agrovia 79. veritabanı dosyası (20270216000001_kayit_kaybi_4.sql, Sürüm 4.98) testleri. Tek işlemde çalışır, sonunda geri alınır.
-- "Y1/Y2 tekrar": 78. dosyadaki hâliyle başarısız olur (ilaçlı süt sessizce azalır).
\set ON_ERROR_STOP 1
begin;
create temp table _sonuc (no int, test text, sonuc text); grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000e401', 'kurucu5@agrovia.test', now()), ('00000000-0000-0000-0000-00000000e402', 'mudur@koop-m.test', now()),
  ('00000000-0000-0000-0000-00000000e403', 'mudur@koop-n.test', now()), ('00000000-0000-0000-0000-00000000e404', 'sahip5@agrovia.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000e401');
insert into public.farms (id, ad) values ('e9000000-0000-0000-0000-000000000001', 'Çiftlik M');
insert into public.farm_members (farm_id, user_id, rol) values ('e9000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000e404', 'sahip');
insert into public.animals (id, farm_id, kupe, cinsiyet, dogum_tarihi) select ('ea000000-0000-0000-0000-00000000040' || g)::uuid, 'e9000000-0000-0000-0000-000000000001', 'TRM' || g, 'D', '2022-01-01' from generate_series(1, 3) g;
create function pg_temp.olarak(p uuid) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p::text, true); perform set_config('role', 'authenticated', true); end $$;
create function pg_temp.hata(p text) returns text language plpgsql as $$ begin execute p; return 'yok'; exception when others then return sqlstate; end $$;
create function pg_temp.h(n int) returns uuid language sql as $$ select ('ea000000-0000-0000-0000-00000000040' || n)::uuid $$;
create function pg_temp.o(p_olcum jsonb) returns jsonb language sql as $$
  select coalesce(jsonb_agg(jsonb_build_object('animal_id', pg_temp.h((x->>0)::int), 'litre', x->1, 'ilacli', x->2)), '[]') from jsonb_array_elements(p_olcum) x $$;
create function pg_temp.surum(g date) returns int language sql as $$ select coalesce((select version from public.milk_days where farm_id = 'e9000000-0000-0000-0000-000000000001' and tarih = g), 0) $$;
create function pg_temp.yaz(g date, p_sagim text, p_olcum jsonb, p_onayli numeric) returns jsonb language sql as $$
  select case when p_onayli is not null then public.inek_sut_kaydet_onayli('e9000000-0000-0000-0000-000000000001', g, p_sagim, pg_temp.o(p_olcum), 0, 0, 0, false, null, pg_temp.surum(g), p_onayli)
    else public.inek_sut_kaydet_surumlu('e9000000-0000-0000-0000-000000000001', g, p_sagim, pg_temp.o(p_olcum), 0, 0, 0, false, null, pg_temp.surum(g)) end $$;
create function pg_temp.gun(g date) returns public.milk_days language sql as $$ select * from public.milk_days where farm_id = 'e9000000-0000-0000-0000-000000000001' and tarih = g $$;
create function pg_temp.kur(g date) returns void language sql as $$
  insert into public.cow_milk_records (farm_id, animal_id, tarih, sagim, litre, ilacli) values ('e9000000-0000-0000-0000-000000000001', pg_temp.h(1), g, 'sabah', 4, true), ('e9000000-0000-0000-0000-000000000001', pg_temp.h(2), g, 'sabah', 6, false);
  insert into public.milk_days (farm_id, tarih, sabah_l, toplam_l, ilacli_l) values ('e9000000-0000-0000-0000-000000000001', g, 10, 10, 4) $$;
create function pg_temp.gunluk(g date, p_toplam numeric, p_ilacli numeric, p_surum int default null) returns int language sql as $$
  select public.gun_sut_kaydet_onayli('e9000000-0000-0000-0000-000000000001', g, coalesce(p_surum, pg_temp.surum(g)), p_toplam, null, p_toplam, 0, 0, 0, p_ilacli, false, false, 'n') $$;

select pg_temp.olarak('00000000-0000-0000-0000-00000000e404');
-- 1 (Y1 tekrar): ölçülmüş ilaçlı süt. A 4 ilaçlı + B 6 → A 2 + B 8; ve A silinir, B kalır
do $$ declare r jsonb; g date := '2023-05-01'; begin
  perform pg_temp.kur(g); perform pg_temp.kur(g + 1); perform pg_temp.kur(g + 2);
  r := pg_temp.yaz(g, 'sabah', '[[1,2,true],[2,8,false]]', null);
  if (r->>'ilacli')::numeric <> 4 or (pg_temp.gun(g)).ilacli_l <> 4 or (pg_temp.gun(g)).toplam_l <> 10 then raise exception 'T1 onaysız azaldı: %', r; end if;
  r := pg_temp.yaz(g + 1, 'sabah', '[[1,null,true],[2,6,false]]', null);
  if (r->>'ilacli')::numeric <> 4 or (r->>'toplam')::numeric <> 6 or (pg_temp.gun(g + 1)).ilacli_l <> 4 then raise exception 'T1 A silinince azaldı: %', r; end if;
  r := pg_temp.yaz(g + 2, 'sabah', '[[1,2,true],[2,8,false]]', 2);
  if (r->>'ilacli')::numeric <> 2 or (pg_temp.gun(g + 2)).ilacli_l <> 2 then raise exception 'T1 onaylı azalmadı: %', r; end if;
  insert into _sonuc values (1, 'Ölçülmüş ilaçlı süt onaysız azalmaz (değişme ve silme), onaylanan miktara iner', 'geçti');
end $$;
-- 2: onaylanandan daha aşağı inilmez (kullanıcı 2 L gördü, bu arada ölçüm 0 olduysa 2 kalır); onay eksikse yazılmaz
do $$ declare r jsonb; g date := '2023-05-05'; begin
  perform pg_temp.kur(g); r := pg_temp.yaz(g, 'sabah', '[[1,4,false],[2,6,false]]', 2);
  if (r->>'ilacli')::numeric <> 2 or (pg_temp.gun(g)).ilacli_l <> 2 then raise exception 'T2 %', r; end if;
  if pg_temp.hata(format('select public.inek_sut_kaydet_onayli(%L, %L, ''sabah'', ''[]'', 0, 0, 0, false, null, %s, null)', 'e9000000-0000-0000-0000-000000000001', g, pg_temp.surum(g))) <> '22023' then raise exception 'T2 onaysız miktar'; end if;
  insert into _sonuc values (2, 'Yalnız kullanıcının gördüğü miktara kadar azalır', 'geçti');
end $$;
-- 3 (Y2 tekrar): günlük formun doğrudan güncellemesi (eski sayfa, internetsiz kayıt) ve upsert
do $$ declare g date := '2023-05-07'; begin
  insert into public.milk_days (farm_id, tarih, sabah_l, toplam_l, ilacli_l) values ('e9000000-0000-0000-0000-000000000001', g, 10, 10, 4);
  update public.milk_days set ilacli_l = 1, sabah_l = 12, toplam_l = 12 where tarih = g;
  if (pg_temp.gun(g)).ilacli_l <> 4 or (pg_temp.gun(g)).toplam_l <> 12 then raise exception 'T3 güncelleme: %', pg_temp.gun(g); end if;
  insert into public.milk_days (farm_id, tarih, sabah_l, toplam_l, ilacli_l, ilacli_ayri_onay) values ('e9000000-0000-0000-0000-000000000001', g, 11, 11, 0, true)
    on conflict (farm_id, tarih) do update set sabah_l = excluded.sabah_l, toplam_l = excluded.toplam_l, ilacli_l = excluded.ilacli_l, ilacli_ayri_onay = excluded.ilacli_ayri_onay;
  if (pg_temp.gun(g)).ilacli_l <> 4 or (pg_temp.gun(g)).toplam_l <> 11 then raise exception 'T3 upsert: %', pg_temp.gun(g); end if;
  if pg_temp.hata(format('update public.milk_days set sabah_l = 3, toplam_l = 3, ilacli_l = 0 where tarih = %L', g)) <> 'P0001' then raise exception 'T3 sığmayan'; end if;
  update public.milk_days set ilacli_l = 6 where tarih = g; if (pg_temp.gun(g)).ilacli_l <> 6 then raise exception 'T3 artış'; end if;
  insert into _sonuc values (3, 'Doğrudan güncelleme ilaçlı sütü azaltamaz, kaydın kalanı yazılır; artış serbest', 'geçti');
end $$;
-- 4 (Y2): onaylı günlük kayıt: sürüm, ölçüm sınırı, onayın taşmaması
do $$ declare g date := '2023-05-09'; begin
  insert into public.milk_days (farm_id, tarih, sabah_l, toplam_l, ilacli_l) values ('e9000000-0000-0000-0000-000000000001', g, 10, 10, 4);
  if pg_temp.hata(format('select pg_temp.gunluk(%L, 10, 1, 99)', g)) <> 'PT409' then raise exception 'T4 sürüm'; end if;
  if pg_temp.gunluk(g, 10, 1) <> 2 or (pg_temp.gun(g)).ilacli_l <> 1 then raise exception 'T4 onaylı: %', pg_temp.gun(g); end if;
  update public.milk_days set ilacli_l = 0 where tarih = g; if (pg_temp.gun(g)).ilacli_l <> 1 then raise exception 'T4 onay sonraki yazmaya taştı'; end if;
  perform pg_temp.kur(g + 1);
  if pg_temp.hata(format('select pg_temp.gunluk(%L, 10, 1)', g + 1)) <> 'P0001' or (pg_temp.gun(g + 1)).ilacli_l <> 4 then raise exception 'T4 ölçümün altına indi'; end if;
  if pg_temp.hata(format('select pg_temp.gunluk(%L, 10, 1)', g + 5)) <> 'PT409' then raise exception 'T4 olmayan gün'; end if;
  insert into _sonuc values (4, 'Onaylı günlük kayıt: sürüm koşullu, ölçümdeki ilaçlının altına inmez, onay taşmaz', 'geçti');
end $$;
-- 5: iç ayar telefondan konsa bile ölçülmüş ilaçlının altına inilmez
do $$ declare g date := '2023-05-15'; begin
  perform pg_temp.kur(g); perform set_config('agrovia.ilacli_onay', '0', true); update public.milk_days set ilacli_l = 0 where tarih = g; perform set_config('agrovia.ilacli_onay', '', true);
  if (pg_temp.gun(g)).ilacli_l <> 4 then raise exception 'T5 %', pg_temp.gun(g); end if;
  insert into _sonuc values (5, 'Onay olsa da ölçümlerdeki ilaçlı sütün altına inilmez', 'geçti');
end $$;
-- 6: yetki
do $$ declare q text := format('select public.gun_sut_kaydet_onayli(%L, %L, 1, 10, null, 10, 0, 0, 0, 1, false, false, null)', 'e9000000-0000-0000-0000-000000000001', '2023-05-15'); begin
  perform pg_temp.olarak('00000000-0000-0000-0000-00000000e403'); if pg_temp.hata(q) <> '42501' then raise exception 'T6 başka işletme'; end if;
  perform set_config('role', 'anon', true); if pg_temp.hata(q) <> '42501' then raise exception 'T6 oturumsuz'; end if;
  insert into _sonuc values (6, 'Başka işletme ve oturumsuz kullanıcı kullanamaz', 'geçti');
end $$;
reset role;
do $$ begin if to_regprocedure('public.inek_sut_kaydet_onayli(uuid, date, text, jsonb, numeric, numeric, numeric, boolean, text, integer)') is not null then raise exception 'T7 78 hâli duruyor'; end if; insert into _sonuc values (7, 'Miktarsız onay işlevi kalmadı', 'geçti'); end $$;
select no, test, sonuc from _sonuc order by no;
rollback;
