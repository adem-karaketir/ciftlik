-- Agrovia 76. veritabanı dosyası (20270213000001_kayit_kaybi_2.sql, Sürüm 4.93) testleri. Tek işlemde çalışır, sonunda geri alınır.
-- Depo kökünden çalıştırın (ortak örnek dosyasını okur): psql -d agrovia_test -f supabase/tests/kayit_kaybi_2_testleri.sql
\set ON_ERROR_STOP 1
\set ornekler `cat supabase/tests/sut_kurali_ornekleri.json`
begin;
create temp table _sonuc (no int, test text, sonuc text); grant all on _sonuc to authenticated, anon;
create temp table _ornek as select (row_number() over ())::int as no, x from jsonb_array_elements(:'ornekler'::jsonb) x; grant select on _ornek to authenticated;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000e201', 'kurucu3@agrovia.test', now()), ('00000000-0000-0000-0000-00000000e202', 'mudur@koop-h.test', now()),
  ('00000000-0000-0000-0000-00000000e203', 'mudur@koop-i.test', now()), ('00000000-0000-0000-0000-00000000e204', 'sahip3@agrovia.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000e201');
insert into public.farms (id, ad) values ('e2000000-0000-0000-0000-000000000001', 'Çiftlik H');
insert into public.farm_members (farm_id, user_id, rol) values ('e2000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000e204', 'sahip');
insert into public.animals (id, farm_id, kupe, cinsiyet, dogum_tarihi) select ('e3000000-0000-0000-0000-00000000020' || g)::uuid, 'e2000000-0000-0000-0000-000000000001', 'TRH' || g, 'D', '2022-01-01' from generate_series(1, 3) g;
create function pg_temp.olarak(p uuid) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p::text, true); perform set_config('role', 'authenticated', true); end $$;
create function pg_temp.hata(p text) returns text language plpgsql as $$ begin execute p; return 'yok'; exception when others then return sqlstate; end $$;
create function pg_temp.h(n int) returns uuid language sql as $$ select ('e3000000-0000-0000-0000-00000000020' || n)::uuid $$;
create function pg_temp.yaz(p_gun date, p_sagim text, p_olcum jsonb) returns jsonb language sql as $$
  select public.inek_sut_kaydet('e2000000-0000-0000-0000-000000000001', p_gun, p_sagim,
    (select coalesce(jsonb_agg(jsonb_build_object('animal_id', pg_temp.h((x->>0)::int), 'litre', x->1, 'ilacli', x->2)), '[]') from jsonb_array_elements(p_olcum) x), 0, 0, 0, false, null) $$;
create temp table _k (ad text primary key, id uuid); grant all on _k to authenticated;
create function pg_temp.k(p text) returns uuid language sql security definer as $$ select id from _k where ad = p $$;
create function pg_temp.defter() returns bigint language sql security definer as $$ select count(*) from public.kooperatif_cari where kooperatif_id = pg_temp.k('a') $$;

select pg_temp.olarak('00000000-0000-0000-0000-00000000e204');
-- 1: telefondaki hesapla (gunHesapla) aynı kural: ortak örnek dosyası (src/domain/sutKurali.test.ts de aynısını okur)
do $$ declare c record; g date; r jsonb; b jsonb; m record; begin
  for c in select no, x from _ornek order by no loop
    g := date '2024-01-01' + c.no;
    -- gün satırı ölçümlerden önce: 81. dosyadan beri ölçümle uyuşmayan gün sonradan oluşturulamaz (örnekler eski kayıtları da kapsar)
    if c.x->'eski' <> 'null'::jsonb then
      insert into public.milk_days (farm_id, tarih, sabah_l, aksam_l, toplam_l, ilacli_l, tek_giris) values ('e2000000-0000-0000-0000-000000000001', g,
        (c.x#>>'{eski,sabah}')::numeric, (c.x#>>'{eski,aksam}')::numeric, (c.x#>>'{eski,toplam}')::numeric, (c.x#>>'{eski,ilacli}')::numeric, (c.x#>>'{eski,tek}')::boolean);
    end if;
    insert into public.cow_milk_records (farm_id, animal_id, tarih, sagim, litre, ilacli)
      select 'e2000000-0000-0000-0000-000000000001', pg_temp.h((o->>0)::int), g, (o->>1)::public.sagim, (o->>2)::numeric, (o->>3)::boolean from jsonb_array_elements(c.x->'once') o;
    b := c.x->'sonuc';
    -- 78. dosya: korunan ilaçlı süt yeni toplamdan çoksa kayıt yazılmaz (azalmayı kullanıcı onaylamalı: kayit_kaybi_3_testleri.sql, 4)
    if (b->>'ilacli')::numeric > (b->>'toplam')::numeric then
      if pg_temp.hata(format('select pg_temp.yaz(%L, %L, %L)', g, c.x->>'sagim', c.x->'kayit')) <> 'P0001' then raise exception 'T1 örnek %: ilaçlı süt toplamdan çok yazıldı', c.no; end if;
      continue;
    end if;
    r := pg_temp.yaz(g, c.x->>'sagim', c.x->'kayit') - 'kural';
    if r <> b then raise exception 'T1 örnek %: beklenen %, gelen % (%)', c.no, b, r, c.x; end if;
    select sabah_l, aksam_l, toplam_l, ilacli_l, tek_giris into m from public.milk_days where tarih = g;
    if jsonb_build_object('sabah', m.sabah_l, 'aksam', m.aksam_l, 'toplam', m.toplam_l, 'ilacli', m.ilacli_l, 'tek', m.tek_giris) <> b then raise exception 'T1 örnek % satırı: %', c.no, m; end if;
  end loop;
  if (select count(*) from _ornek) < 100 then raise exception 'T1 örnekler okunamadı'; end if;
  insert into _sonuc values (1, (select count(*) from _ornek) || ' örnekte veritabanı telefonla aynı sonucu verir ve yazar', 'geçti');
end $$;
-- 2 (S2, S3): incelemedeki senaryolar
do $$ declare r jsonb; begin
  insert into public.milk_days (farm_id, tarih, sabah_l, toplam_l) values ('e2000000-0000-0000-0000-000000000001', '2023-01-01', 80, 80);
  r := pg_temp.yaz('2023-01-01', 'aksam', '[[1,12,false]]'); if (r->>'toplam')::numeric <> 92 then raise exception 'T2 toplu sabah korunmadı: %', r; end if;
  perform pg_temp.yaz('2023-01-02', 'sabah', '[[1,10,false]]'); perform pg_temp.yaz('2023-01-02', 'aksam', '[[1,20,false]]');
  r := pg_temp.yaz('2023-01-02', 'sabah', '[[1,null,false]]'); if (r->>'toplam')::numeric <> 20 or r->'sabah' <> 'null'::jsonb then raise exception 'T2 silinen sağım toplamda kaldı: %', r; end if;
  insert into _sonuc values (2, 'Son ölçüm silinince toplam düşer; başka sağım toplu girilen miktara dokunmaz', 'geçti');
end $$;
-- 3 (S1): tedavisi süren ineğin ölçümü, telefon ilaçsız dese de ilaçlıdır; sınır günleri
do $$ declare r jsonb; begin
  insert into public.treatments (farm_id, animal_id, ilac, baslangic, sut_bekleme_bitis) values ('e2000000-0000-0000-0000-000000000001', pg_temp.h(1), 'Deneme', '2023-02-10', '2023-02-12');
  r := pg_temp.yaz('2023-02-10', 'sabah', '[[1,10,false],[2,5,false]]'); if (r->>'ilacli')::numeric <> 10 then raise exception 'T3 ilk gün: %', r; end if;
  r := pg_temp.yaz('2023-02-12', 'sabah', '[[1,10,false]]'); if (r->>'ilacli')::numeric <> 10 then raise exception 'T3 son gün: %', r; end if;
  r := pg_temp.yaz('2023-02-09', 'sabah', '[[1,10,false]]'); if (r->>'ilacli')::numeric <> 0 then raise exception 'T3 önceki gün: %', r; end if;
  r := pg_temp.yaz('2023-02-13', 'sabah', '[[1,10,false]]'); if (r->>'ilacli')::numeric <> 0 then raise exception 'T3 sonraki gün: %', r; end if;
  insert into _sonuc values (3, 'Süt beklemesi süren ineğin ölçümü ilaçlı yazılır (yalnız tedavi günlerinde)', 'geçti');
end $$;
-- 4: sürümlü kaydetme yeni kuralı kullanır, cevabında kural numarası (76 ya da sonraki dosya) döner
do $$ declare r jsonb; begin
  r := public.inek_sut_kaydet_surumlu('e2000000-0000-0000-0000-000000000001', '2023-03-01', 'sabah', jsonb_build_array(jsonb_build_object('animal_id', pg_temp.h(1), 'litre', 7, 'ilacli', false)), 0, 0, 0, false, null, 0);
  if coalesce((r->>'kural')::int, 0) < 76 or (r->>'toplam')::numeric <> 7 then raise exception 'T4 %', r; end if;
  insert into _sonuc values (4, 'Sürümlü kayıt yeni kuralı kullanır ve bildirir', 'geçti');
end $$;
reset role;

select pg_temp.olarak('00000000-0000-0000-0000-00000000e201');
insert into _k select 'a', public.platform_kooperatif_kaydet(null, 'H Kooperatifi', 'Konya', '', 'mudur@koop-h.test');
insert into _k select 'b', public.platform_kooperatif_kaydet(null, 'I Kooperatifi', 'Konya', '', 'mudur@koop-i.test');
select pg_temp.olarak('00000000-0000-0000-0000-00000000e202');
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) values (pg_temp.k('a'), '1', 'Üye 1');
insert into _k select 'u1', id from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('a');
create function pg_temp.ode(p uuid) returns text language sql as $$ select format('select public.koop_cari_ekle_tek(%L, ''odeme'', %L, ''Kasım'', %L, %L)', pg_temp.k('a'), public._tr_bugun(), jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u1'), 'tutar', 500)), p) $$;
do $$ declare y uuid := 'e5000000-0000-4000-8000-000000000201'; q uuid := 'e5000000-0000-4000-8000-000000000202'; h text; begin
  h := pg_temp.hata(pg_temp.ode(y)); if h <> 'yok' then raise exception 'T5 ödeme %', h; end if;
  if public.koop_islem_kapat(pg_temp.k('a'), y) is distinct from 1 then raise exception 'T5 yazılmış kayıt bulunamadı'; end if;
  h := pg_temp.hata(pg_temp.ode(y)); if h <> 'yok' or pg_temp.defter() <> 1 then raise exception 'T5 yazılmış numara bozuldu %', h; end if;
  insert into _sonuc values (5, 'Yazılmış kayıt sorulunca satır sayısı döner, numara bozulmaz', 'geçti');
  if public.koop_islem_kapat(pg_temp.k('a'), q) is not null or public.koop_islem_kapat(pg_temp.k('a'), q) is not null then raise exception 'T6 yazılmamış kayıt yazılmış göründü'; end if;
  h := pg_temp.hata(pg_temp.ode(q)); if h <> '22023' or pg_temp.defter() <> 1 then raise exception 'T6 geciken istek yazdı: %', h; end if;
  insert into _sonuc values (6, 'Yazılmamış numara kapanır; geciken eski istek artık yazamaz', 'geçti');
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000e203');
do $$ begin
  if pg_temp.hata(format('select public.koop_islem_kapat(%L, %L)', pg_temp.k('a'), 'e5000000-0000-4000-8000-000000000201')) <> '42501' then raise exception 'T7 yabancı yönetici sordu'; end if;
  insert into _sonuc values (7, 'Başka kooperatifin yöneticisi soramaz ve numara kapatamaz', 'geçti'); end $$;
reset role;
do $$ begin
  if has_function_privilege('anon', 'public.koop_islem_kapat(uuid,uuid)', 'execute') or has_function_privilege('anon', 'public.inek_sut_kaydet(uuid,date,text,jsonb,numeric,numeric,numeric,boolean,text)', 'execute') then raise exception 'T8 anon çağırabiliyor'; end if;
  insert into _sonuc values (8, 'Oturumsuz kullanıcı çağıramaz', 'geçti'); end $$;
select * from _sonuc order by no;
rollback;
