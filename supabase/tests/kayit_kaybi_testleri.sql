-- Agrovia 75. veritabanı dosyası (20270212000001_kayit_kaybi.sql, Sürüm 4.92) testleri.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur.
-- Aynı anda iki bağlantı gerektiren testler: kayit_kaybi_es_zaman.sh
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000e101', 'kurucu2@agrovia.test', now()), ('00000000-0000-0000-0000-00000000e102', 'mudur@koop-e.test', now()),
  ('00000000-0000-0000-0000-00000000e103', 'mudur@koop-g.test', now()), ('00000000-0000-0000-0000-00000000e104', 'sahip2@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000e105', 'yabanci@agrovia.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000e101');
insert into public.farms (id, ad) values ('e1000000-0000-0000-0000-000000000001', 'Çiftlik E');
insert into public.farm_members (farm_id, user_id, rol) values ('e1000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000e104', 'sahip');
insert into public.animals (id, farm_id, kupe, cinsiyet, dogum_tarihi) values
  ('e3000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000001', 'TR1', 'D', '2022-01-01'), ('e3000000-0000-0000-0000-000000000002', 'e1000000-0000-0000-0000-000000000001', 'TR2', 'D', '2022-01-01');
create or replace function pg_temp.olarak(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
grant execute on function pg_temp.olarak(uuid) to authenticated, anon;
create or replace function pg_temp.yaz(p_olcum jsonb, p_buzagi numeric, p_not text, p_surum int) returns text language plpgsql as $$
begin
  perform public.inek_sut_kaydet_surumlu('e1000000-0000-0000-0000-000000000001', current_date - 1, 'sabah', p_olcum, p_buzagi, 0, 0, false, p_not, p_surum);
  return 'yazıldı';
exception when others then return sqlstate; end $$;
create or replace function pg_temp.hata(p text) returns text language plpgsql as $$ begin execute p; return 'yok'; exception when others then return sqlstate; end $$;
create temp table _k (ad text primary key, id uuid); grant all on _k to authenticated;
create or replace function pg_temp.k(p text) returns uuid language sql security definer as $$ select id from _k where ad = p $$;
create or replace function pg_temp.defter() returns table (n bigint, t numeric) language sql security definer as $$ select count(*), coalesce(sum(tutar), 0) from public.kooperatif_cari where kooperatif_id = pg_temp.k('a') $$;
create or replace function pg_temp.islemler() returns bigint language sql security definer as $$ select count(*) from public.kooperatif_islem $$;

-- 1-2: süt sürüm denetimi
select pg_temp.olarak('00000000-0000-0000-0000-00000000e104');
do $$ declare b jsonb := '[{"animal_id":"e3000000-0000-0000-0000-000000000002","litre":14,"ilacli":false}]'; a jsonb := '[{"animal_id":"e3000000-0000-0000-0000-000000000001","litre":10,"ilacli":false}]'; r record; begin
  if pg_temp.yaz(b, 2, 'B notu', 0) <> 'yazıldı' then raise exception 'T1 boş güne yazılamadı'; end if;
  if pg_temp.yaz(a, 0, null, 0) <> 'PT409' then raise exception 'T1 eski sürümle yazıldı'; end if;
  select toplam_l, buzagi_l, notlar, version into r from public.milk_days;
  if r.toplam_l <> 14 or r.buzagi_l <> 2 or r.notlar <> 'B notu' or r.version <> 1 then raise exception 'T1 reddedilen yazma iz bıraktı: %', r; end if;
  if pg_temp.yaz(a, 2, 'B notu', 1) <> 'yazıldı' then raise exception 'T1 güncel sürümle yazılamadı'; end if;
  select toplam_l, version into r from public.milk_days;
  if r.toplam_l <> 24 or r.version <> 2 then raise exception 'T1 birleşme yanlış: %', r; end if;
  insert into _sonuc values (1, 'Süt: eski sürümle gelen kayıt hiçbir şey yazmaz (PT409), güncel sürümle birleşir', 'geçti');
  -- günlük toplamın koşullu güncellenmesi (telefonun yaptığı)
  update public.milk_days set sabah_l = 99, toplam_l = 99 where farm_id = 'e1000000-0000-0000-0000-000000000001' and tarih = current_date - 1 and version = 1;
  if found then raise exception 'T2 eski sürümle güncellendi'; end if;
  insert into _sonuc values (2, 'Günlük kayıt: eski sürümle güncelleme satır bulmaz', 'geçti');
end $$;
-- 3: yetki
select pg_temp.olarak('00000000-0000-0000-0000-00000000e105');
do $$ begin
  if pg_temp.yaz('[]', 0, null, 2) <> '42501' then raise exception 'T3 yabancı yazdı'; end if;
  insert into _sonuc values (3, 'Süt: işletmenin üyesi olmayan yazamaz', 'geçti'); end $$;
reset role;

-- 4-8: cari tek sefer
select pg_temp.olarak('00000000-0000-0000-0000-00000000e101');
insert into _k select 'a', public.platform_kooperatif_kaydet(null, 'E Kooperatifi', 'Konya', '', 'mudur@koop-e.test');
insert into _k select 'g', public.platform_kooperatif_kaydet(null, 'G Kooperatifi', 'Konya', '', 'mudur@koop-g.test');
select pg_temp.olarak('00000000-0000-0000-0000-00000000e102');
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) select pg_temp.k('a'), g::text, 'Üye ' || g from generate_series(1, 2) g;
insert into _k select 'u' || uye_no, id from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('a');
do $$ declare d date := public._tr_bugun(); i uuid := 'e5000000-0000-4000-8000-000000000001'; s jsonb := jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u1'), 'tutar', 500), jsonb_build_object('uye_id', pg_temp.k('u2'), 'tutar', 300)); n int; t numeric; h text; begin
  n := public.koop_cari_ekle_tek(pg_temp.k('a'), 'odeme', d, 'Kasım', s, i); select x.t into t from pg_temp.defter() x;
  if n <> 2 or (select x.n from pg_temp.defter() x) <> 2 then raise exception 'T4 ilk kayıt yanlış %', n; end if;
  n := public.koop_cari_ekle_tek(pg_temp.k('a'), 'odeme', d, 'Kasım', s, i);
  if n <> 2 or (select x.n from pg_temp.defter() x) <> 2 or (select x.t from pg_temp.defter() x) <> t then raise exception 'T4 çift ödeme yazıldı'; end if;
  insert into _sonuc values (4, 'Cari: aynı işlem numarası ikinci kez yazmaz, ilk sonucu döndürür', 'geçti');
  h := pg_temp.hata(format('select public.koop_cari_ekle_tek(%L, ''odeme'', %L, ''Kasım'', %L, %L)', pg_temp.k('a'), d, jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u1'), 'tutar', 900)), i));
  if h <> '22023' or (select x.n from pg_temp.defter() x) <> 2 then raise exception 'T5 aynı numara farklı içerik: %', h; end if;
  insert into _sonuc values (5, 'Cari: aynı numarayla farklı içerik reddedilir', 'geçti');
  perform public.koop_cari_ekle_tek(pg_temp.k('a'), 'odeme', d, 'Kasım', s, 'e5000000-0000-4000-8000-000000000002');
  if (select x.n from pg_temp.defter() x) <> 4 then raise exception 'T6 bilerek ikinci ödeme yazılmadı'; end if;
  insert into _sonuc values (6, 'Cari: yeni numarayla aynı ödeme ayrı kayıttır', 'geçti');
  h := pg_temp.hata(format('select public.koop_cari_ekle_tek(%L, ''odeme'', %L, null, %L, %L)', pg_temp.k('a'), d, jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u1'), 'tutar', -5)), 'e5000000-0000-4000-8000-000000000003'));
  if h = 'yok' or pg_temp.islemler() <> 2 then raise exception 'T7 reddedilen kayıt numarayı tuttu: %', h; end if;
  perform public.koop_cari_ekle_tek(pg_temp.k('a'), 'odeme', d, null, jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u1'), 'tutar', 5)), 'e5000000-0000-4000-8000-000000000003');
  insert into _sonuc values (7, 'Cari: reddedilen kayıt iz bırakmaz, düzeltilip aynı numarayla gönderilebilir', 'geçti');
  if pg_temp.hata('select 1 from public.kooperatif_islem') <> '42501' then raise exception 'T8 tablo okunuyor'; end if;
  insert into _sonuc values (8, 'İşlem numaraları tablosu uygulamadan okunamaz', 'geçti');
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000e103');
do $$ declare h text; begin -- Sürüm 4.93: başarılı işlemin AYNI içeriği gönderilir; yalnız yetki hatası beklenir (eskiden boş liste herhangi bir hatayla geçiyordu)
  h := pg_temp.hata(format('select public.koop_cari_ekle_tek(%L, ''odeme'', %L, ''Kasım'', %L, %L)', pg_temp.k('a'), public._tr_bugun(),
    jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u1'), 'tutar', 500), jsonb_build_object('uye_id', pg_temp.k('u2'), 'tutar', 300)), 'e5000000-0000-4000-8000-000000000001'));
  if h <> '42501' then raise exception 'T9 başka kooperatifin yöneticisi sonucu gördü ya da başka hata aldı: %', h; end if;
  insert into _sonuc values (9, 'Cari: başka kooperatifin yöneticisi yazamaz, sonucu göremez', 'geçti'); end $$;
reset role;
do $$ begin
  if has_function_privilege('anon', 'public.koop_cari_ekle_tek(uuid,text,date,text,jsonb,uuid)', 'execute') or has_function_privilege('anon', 'public.inek_sut_kaydet_surumlu(uuid,date,text,jsonb,numeric,numeric,numeric,boolean,text,integer)', 'execute') then raise exception 'T10 anon çağırabiliyor'; end if;
  insert into _sonuc values (10, 'Yeni işlevleri oturumsuz kullanıcı çağıramaz', 'geçti'); end $$;
select * from _sonuc order by no;
rollback;
