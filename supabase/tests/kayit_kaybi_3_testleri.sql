-- Agrovia 78. veritabanı dosyası (20270215000001_kayit_kaybi_3.sql, Sürüm 4.97) testleri. Tek işlemde çalışır, sonunda geri alınır.
-- Sürüm 4.98: onaylı kayıt onaylanan miktarı da alır (79. dosya); testler bütün dosyalar kurulduktan sonra çalışır.
-- Depo kökünden çalıştırın (ortak örnek dosyasını okur): psql -d agrovia_test -f supabase/tests/kayit_kaybi_3_testleri.sql
\set ON_ERROR_STOP 1
\set ornekler `cat supabase/tests/sut_kurali_ornekleri.json`
begin;
create temp table _sonuc (no int, test text, sonuc text); grant all on _sonuc to authenticated, anon;
create temp table _ornek as select (row_number() over ())::int as no, x from jsonb_array_elements(:'ornekler'::jsonb) x; grant select on _ornek to authenticated;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000e301', 'kurucu4@agrovia.test', now()), ('00000000-0000-0000-0000-00000000e302', 'mudur@koop-j.test', now()),
  ('00000000-0000-0000-0000-00000000e303', 'mudur@koop-l.test', now()), ('00000000-0000-0000-0000-00000000e304', 'sahip4@agrovia.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000e301');
insert into public.farms (id, ad) values ('e7000000-0000-0000-0000-000000000001', 'Çiftlik J');
insert into public.farm_members (farm_id, user_id, rol) values ('e7000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000e304', 'sahip');
insert into public.animals (id, farm_id, kupe, cinsiyet, dogum_tarihi) select ('e8000000-0000-0000-0000-00000000030' || g)::uuid, 'e7000000-0000-0000-0000-000000000001', 'TRJ' || g, 'D', '2022-01-01' from generate_series(1, 3) g;
create function pg_temp.olarak(p uuid) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p::text, true); perform set_config('role', 'authenticated', true); end $$;
create function pg_temp.hata(p text) returns text language plpgsql as $$ begin execute p; return 'yok'; exception when others then return sqlstate; end $$;
create function pg_temp.h(n int) returns uuid language sql as $$ select ('e8000000-0000-0000-0000-00000000030' || n)::uuid $$;
create function pg_temp.o(p_olcum jsonb) returns jsonb language sql as $$
  select coalesce(jsonb_agg(jsonb_build_object('animal_id', pg_temp.h((x->>0)::int), 'litre', x->1, 'ilacli', x->2)), '[]') from jsonb_array_elements(p_olcum) x $$;
create function pg_temp.surum(g date) returns int language sql as $$ select coalesce((select version from public.milk_days where farm_id = 'e7000000-0000-0000-0000-000000000001' and tarih = g), 0) $$;
create function pg_temp.yaz(g date, p_sagim text, p_olcum jsonb, p_onayli numeric) returns jsonb language sql as $$
  select case when p_onayli is not null then public.inek_sut_kaydet_onayli('e7000000-0000-0000-0000-000000000001', g, p_sagim, pg_temp.o(p_olcum), 0, 0, 0, false, null, pg_temp.surum(g), p_onayli)
    else public.inek_sut_kaydet_surumlu('e7000000-0000-0000-0000-000000000001', g, p_sagim, pg_temp.o(p_olcum), 0, 0, 0, false, null, pg_temp.surum(g)) end $$;
create temp table _k (ad text primary key, id uuid); grant all on _k to authenticated;
create function pg_temp.k(p text) returns uuid language sql security definer as $$ select id from _k where ad = p $$;
create function pg_temp.defter() returns bigint language sql security definer as $$ select count(*) from public.kooperatif_cari where kooperatif_id = pg_temp.k('a') $$;

select pg_temp.olarak('00000000-0000-0000-0000-00000000e304');
-- 1 (E1): 40 L toplu sabah, 4 L'si ilaçlı diye ayrılmış; ölçümlerin toplamı da 40 L. İlaçlı süt onaysız satışa geçmez
do $$ declare r jsonb; g date := '2023-05-01'; begin
  insert into public.milk_days (farm_id, tarih, sabah_l, toplam_l, ilacli_l) values ('e7000000-0000-0000-0000-000000000001', g, 40, 40, 4), ('e7000000-0000-0000-0000-000000000001', g + 1, 40, 40, 4);
  r := pg_temp.yaz(g, 'sabah', '[[1,20,false],[2,20,false]]', null);
  if (r->>'ilacli')::numeric <> 4 or (r->>'toplam')::numeric <> 40 or (r->>'kural')::int < 78 then raise exception 'T1 onaysız azaldı: %', r; end if;
  if (select ilacli_l from public.milk_days where tarih = g) <> 4 then raise exception 'T1 satır'; end if;
  r := pg_temp.yaz(g + 1, 'sabah', '[[1,20,false],[2,20,false]]', 0);
  if (r->>'ilacli')::numeric <> 0 or (select ilacli_l from public.milk_days where tarih = g + 1) <> 0 then raise exception 'T1 onaylı azalmadı: %', r; end if;
  insert into _sonuc values (1, 'Elle ayrılan ilaçlı süt onaysız azalmaz, onaylanınca azalır', 'geçti');
end $$;
-- 2: onay aynı işlemdeki sonraki kayda taşmaz
do $$ declare r jsonb; g date := '2023-05-03'; begin
  insert into public.milk_days (farm_id, tarih, sabah_l, toplam_l, ilacli_l) values ('e7000000-0000-0000-0000-000000000001', g, 40, 40, 4);
  r := pg_temp.yaz(g, 'sabah', '[[1,40,false]]', null);
  if (r->>'ilacli')::numeric <> 4 then raise exception 'T2 onay sonraki kayda taştı: %', r; end if;
  insert into _sonuc values (2, 'Onay yalnız kendi kaydı için geçer', 'geçti');
end $$;
-- 3: onaylı kayıtta sürüm koşulu ve tedavi kuralı geçerli kalır
do $$ declare r jsonb; g date := '2023-05-05'; e text; begin
  insert into public.milk_days (farm_id, tarih, sabah_l, toplam_l, ilacli_l) values ('e7000000-0000-0000-0000-000000000001', g, 40, 40, 30);
  insert into public.treatments (farm_id, animal_id, ilac, baslangic, sut_bekleme_bitis) values ('e7000000-0000-0000-0000-000000000001', pg_temp.h(1), 'Deneme', g, g + 1);
  e := pg_temp.hata(format('select public.inek_sut_kaydet_onayli(%L, %L, ''sabah'', pg_temp.o(''[[1,5,false]]''), 0, 0, 0, false, null, 99, 0)', 'e7000000-0000-0000-0000-000000000001', g));
  if e <> 'PT409' then raise exception 'T3 sürüm: %', e; end if;
  r := pg_temp.yaz(g, 'sabah', '[[1,20,false],[2,20,false]]', 0);
  if (r->>'ilacli')::numeric <> 20 then raise exception 'T3 tedavideki ineğin sütü satışa geçti: %', r; end if;
  insert into _sonuc values (3, 'Onaylı kayıtta da sürüm koşulu ve ilaç bekleme kuralı geçerli', 'geçti');
end $$;
-- 4: ortak örneklerde onaylı kayıt da telefonla (gunHesapla, ilacliAzalt) aynı sonucu verir
do $$ declare c record; g date; r jsonb; b jsonb; n int := 0; begin
  for c in select no, x from _ornek order by no loop
    g := date '2024-01-01' + c.no;
    -- gün satırı ölçümlerden önce: 81. dosyadan beri ölçümle uyuşmayan gün sonradan oluşturulamaz (örnekler eski kayıtları da kapsar)
    if c.x->'eski' <> 'null'::jsonb then
      insert into public.milk_days (farm_id, tarih, sabah_l, aksam_l, toplam_l, ilacli_l, tek_giris) values ('e7000000-0000-0000-0000-000000000001', g,
        (c.x#>>'{eski,sabah}')::numeric, (c.x#>>'{eski,aksam}')::numeric, (c.x#>>'{eski,toplam}')::numeric, (c.x#>>'{eski,ilacli}')::numeric, (c.x#>>'{eski,tek}')::boolean);
    end if;
    insert into public.cow_milk_records (farm_id, animal_id, tarih, sagim, litre, ilacli)
      select 'e7000000-0000-0000-0000-000000000001', pg_temp.h((o->>0)::int), g, (o->>1)::public.sagim, (o->>2)::numeric, (o->>3)::boolean from jsonb_array_elements(c.x->'once') o;
    b := c.x->'sonuc'; if c.x ? 'onayli' then b := b || jsonb_build_object('ilacli', c.x->'onayli'); n := n + 1; end if;
    r := pg_temp.yaz(g, c.x->>'sagim', c.x->'kayit', (b->>'ilacli')::numeric) - 'kural';
    if r <> b then raise exception 'T4 örnek %: beklenen %, gelen % (%)', c.no, b, r, c.x; end if;
  end loop;
  if n < 5 then raise exception 'T4 ilaçlı sütü azalan örnek yok'; end if;
  insert into _sonuc values (4, 'Onaylı kayıt ortak örneklerde telefonla aynı (' || n || ' örnekte ilaçlı süt azalır)', 'geçti');
end $$;
reset role;

select pg_temp.olarak('00000000-0000-0000-0000-00000000e301');
insert into _k select 'a', public.platform_kooperatif_kaydet(null, 'J Kooperatifi', 'Konya', '', 'mudur@koop-j.test');
insert into _k select 'b', public.platform_kooperatif_kaydet(null, 'L Kooperatifi', 'Konya', '', 'mudur@koop-l.test');
select pg_temp.olarak('00000000-0000-0000-0000-00000000e302');
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) values (pg_temp.k('a'), '1', 'Üye 1');
create function pg_temp.ode(p_no uuid, p_tutar numeric) returns int language sql as $$
  select public.koop_cari_ekle_tek(pg_temp.k('a'), 'odeme', public._tr_bugun(), 'Deneme', (select jsonb_build_array(jsonb_build_object('uye_id', id, 'tutar', p_tutar)) from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('a')), p_no) $$;
-- 5 (E2, E5): yazılan işlem "yazildi"; yazılmayan kapanır ve her soruda AYNI halef numarası döner
do $$ declare r jsonb; r2 jsonb; n1 uuid := gen_random_uuid(); n2 uuid := gen_random_uuid(); h uuid; begin
  perform pg_temp.ode(n1, 500);
  r := public.koop_islem_sonuc(pg_temp.k('a'), n1);
  if r <> jsonb_build_object('islem', n1, 'durum', 'yazildi', 'sonuc', 1) then raise exception 'T5 yazılan: %', r; end if;
  r := public.koop_islem_sonuc(pg_temp.k('a'), n2); r2 := public.koop_islem_sonuc(pg_temp.k('a'), n2); h := (r->>'halef')::uuid;
  if r->>'durum' <> 'kapatildi' or r->>'islem' <> n2::text or h is null or h = n2 or r <> r2 then raise exception 'T5 kapatılan: % / %', r, r2; end if;
  if pg_temp.hata(format('select pg_temp.ode(%L, 500)', n2)) <> '22023' then raise exception 'T5 kapanan numara yazdı'; end if;
  -- iki sekme de halef numarasıyla gönderir: tek kayıt; içerik farklıysa 22023
  perform pg_temp.ode(h, 700); perform pg_temp.ode(h, 700);
  if pg_temp.hata(format('select pg_temp.ode(%L, 701)', h)) <> '22023' then raise exception 'T5 farklı içerik kabul edildi'; end if;
  if pg_temp.defter() <> 2 then raise exception 'T5 defter: %', pg_temp.defter(); end if;
  r := public.koop_islem_sonuc(pg_temp.k('a'), h); if r->>'durum' <> 'yazildi' then raise exception 'T5 halef: %', r; end if;
  insert into _sonuc values (5, 'İşlem sonucu açıkça söylenir; kapanan işlemin tek halefi vardır, tek ödeme yazılır', 'geçti');
end $$;
-- 6: 76. dosyanın kapattığı numaraya da (halefi boş) halef verilir; eski işlev çalışmaya devam eder
do $$ declare n uuid := gen_random_uuid(); r jsonb; begin
  if public.koop_islem_kapat(pg_temp.k('a'), n) is not null then raise exception 'T6 kapat'; end if;
  r := public.koop_islem_sonuc(pg_temp.k('a'), n); if r->>'durum' <> 'kapatildi' or r->>'halef' is null then raise exception 'T6 %', r; end if;
  if public.koop_islem_kapat(pg_temp.k('a'), n) is not null then raise exception 'T6 ikinci kapat'; end if;
  insert into _sonuc values (6, 'Eski sayfanın kapattığı işleme de halef verilir', 'geçti');
end $$;
-- 7: yetki
do $$ declare e text; n uuid := gen_random_uuid(); begin
  perform pg_temp.olarak('00000000-0000-0000-0000-00000000e303');
  e := pg_temp.hata(format('select public.koop_islem_sonuc(%L, %L)', pg_temp.k('a'), n)); if e <> '42501' then raise exception 'T7 başka kooperatif: %', e; end if;
  e := pg_temp.hata(format('select public.inek_sut_kaydet_onayli(%L, %L, ''sabah'', ''[]'', 0, 0, 0, false, null, 0, 0)', 'e7000000-0000-0000-0000-000000000001', '2023-06-01')); if e <> '42501' then raise exception 'T7 başka işletme: %', e; end if;
  perform set_config('role', 'anon', true);
  e := pg_temp.hata(format('select public.koop_islem_sonuc(%L, %L)', n, n)); if e <> '42501' then raise exception 'T7 oturumsuz: %', e; end if;
  e := pg_temp.hata(format('select public.inek_sut_kaydet_onayli(%L, %L, ''sabah'', ''[]'', 0, 0, 0, false, null, 0, 0)', 'e7000000-0000-0000-0000-000000000001', '2023-06-01')); if e <> '42501' then raise exception 'T7 oturumsuz süt: %', e; end if;
  insert into _sonuc values (7, 'Başka işletme/kooperatif ve oturumsuz kullanıcı kullanamaz', 'geçti');
end $$;
reset role;
select no, test, sonuc from _sonuc order by no;
rollback;
