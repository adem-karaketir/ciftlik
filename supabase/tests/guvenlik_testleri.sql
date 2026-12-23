-- Agrovia güvenlik/performans sertleştirmesi (20270116000001_guvenlik_sertlestirme.sql) testleri.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000005a1', 'gs-sahip@agrovia.test'),
  ('00000000-0000-0000-0000-0000000005b1', 'gs-personel@agrovia.test'),
  ('00000000-0000-0000-0000-0000000005c1', 'gs-baska@agrovia.test');
insert into public.farms (id, ad) values ('15000000-0000-0000-0000-000000000001', 'GS Çiftliği 1'), ('25000000-0000-0000-0000-000000000002', 'GS Çiftliği 2');
insert into public.farm_members (farm_id, user_id, rol) values
  ('15000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000005a1', 'sahip'),
  ('15000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000005b1', 'personel'),
  ('25000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-0000000005c1', 'sahip');
insert into public.animals (id, farm_id, kupe, isim, cinsiyet, dogum_tarihi, giris, alis_fiyati, alis_tarihi) values
  ('a5000000-0000-0000-0000-000000000001', '15000000-0000-0000-0000-000000000001', 'TR-GS1', 'Birinci', 'D', '2022-01-01', 'Satın alındı', 50000, '2023-01-01'),
  ('a5000000-0000-0000-0000-000000000002', '25000000-0000-0000-0000-000000000002', 'TR-GS2', 'Başka', 'D', '2022-01-01', 'İşletmede doğdu', null, null);
insert into public.feeds (id, farm_id, ad, grup) values
  ('f5000000-0000-0000-0000-000000000001', '15000000-0000-0000-0000-000000000001', 'GS yem 1', 'Süt yemi'),
  ('f5000000-0000-0000-0000-000000000002', '25000000-0000-0000-0000-000000000002', 'GS yem 2', 'Süt yemi');
insert into public.vaccine_types (id, farm_id, ad) values
  ('e5000000-0000-0000-0000-000000000001', '15000000-0000-0000-0000-000000000001', 'Şap'),
  ('e5000000-0000-0000-0000-000000000002', '25000000-0000-0000-0000-000000000002', 'Şap');

create or replace function pg_temp.olarak(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
grant execute on function pg_temp.olarak(uuid) to authenticated, anon;
create or replace function pg_temp.hata(p_sql text) returns text language plpgsql as $$
begin execute p_sql; return 'yok';
exception when others then return sqlstate || ': ' || sqlerrm; end $$;
grant execute on function pg_temp.hata(text) to authenticated, anon;

-- 1: başka işletmenin sahibi, kendi işletmesine yazarken 1. işletmenin hayvanını/yemini/aşı türünü bağlayamaz
select pg_temp.olarak('00000000-0000-0000-0000-0000000005c1');
do $$ declare h text; v uuid; begin
  h := pg_temp.hata($q$insert into public.treatments (farm_id, animal_id, ilac, baslangic) values ('25000000-0000-0000-0000-000000000002', 'a5000000-0000-0000-0000-000000000001', 'X', public.bugun_tr())$q$);
  if h not like '23514: Seçilen hayvan bu işletmede kayıtlı değil.%' then raise exception 'T1 tedavi: %', h; end if;
  h := pg_temp.hata($q$insert into public.cow_milk_records (farm_id, animal_id, tarih, sagim, litre) values ('25000000-0000-0000-0000-000000000002', 'a5000000-0000-0000-0000-000000000001', public.bugun_tr(), 'aksam', 5)$q$);
  if h not like '23514: Seçilen hayvan%' then raise exception 'T1 inek sütü: %', h; end if;
  h := pg_temp.hata($q$insert into public.rations (farm_id, hedef, animal_id) values ('25000000-0000-0000-0000-000000000002', 'hayvan', 'a5000000-0000-0000-0000-000000000001')$q$);
  if h not like '23514: Seçilen hayvan%' then raise exception 'T1 rasyon: %', h; end if;
  h := pg_temp.hata($q$insert into public.tasks (farm_id, baslik, animal_id, created_by) values ('25000000-0000-0000-0000-000000000002', 'Görev', 'a5000000-0000-0000-0000-000000000001', auth.uid())$q$);
  if h not like '23514: Seçilen hayvan%' then raise exception 'T1 görev: %', h; end if;
  h := pg_temp.hata($q$insert into public.ear_tag_history (farm_id, animal_id, eski, yeni, gerekce) values ('25000000-0000-0000-0000-000000000002', 'a5000000-0000-0000-0000-000000000001', 'A', 'B', 'Test')$q$);
  if h not like '23514: Seçilen hayvan%' then raise exception 'T1 küpe geçmişi: %', h; end if;
  h := pg_temp.hata($q$insert into public.stock_movements (farm_id, feed_id, tarih, tur, kg) values ('25000000-0000-0000-0000-000000000002', 'f5000000-0000-0000-0000-000000000001', public.bugun_tr(), 'alim', 10)$q$);
  if h not like '23514: Seçilen yem bu işletmede kayıtlı değil.%' then raise exception 'T1 yem hareketi: %', h; end if;
  h := pg_temp.hata($q$insert into public.vaccinations (farm_id, animal_id, asi_adi, tarih, vaccine_type_id) values ('25000000-0000-0000-0000-000000000002', 'a5000000-0000-0000-0000-000000000002', 'Şap', public.bugun_tr(), 'e5000000-0000-0000-0000-000000000001')$q$);
  if h not like '23514: Seçilen aşı türü bu işletmede kayıtlı değil.%' then raise exception 'T1 aşı türü: %', h; end if;
  -- kendi hayvanı, kendi yemi ve aşı türüyle yazabilir
  insert into public.vaccinations (farm_id, animal_id, asi_adi, tarih, vaccine_type_id) values ('25000000-0000-0000-0000-000000000002', 'a5000000-0000-0000-0000-000000000002', 'Şap', public.bugun_tr(), 'e5000000-0000-0000-0000-000000000002') returning id into v;
  insert into public.stock_movements (farm_id, feed_id, tarih, tur, kg) values ('25000000-0000-0000-0000-000000000002', 'f5000000-0000-0000-0000-000000000002', public.bugun_tr(), 'alim', 10);
  -- var olan aşıyı başka işletmenin hayvanına taşıyamaz (eski açık: aşı düzeltme)
  h := pg_temp.hata(format($q$update public.vaccinations set animal_id = 'a5000000-0000-0000-0000-000000000001' where id = %L$q$, v));
  if h not like '23514: Seçilen hayvan%' then raise exception 'T1 aşı düzeltme: %', h; end if;
  insert into _sonuc values (1, 'Başka işletmenin hayvanı, yemi ve aşı türü kayda bağlanamaz; kendi kayıtlarıyla yazılır', 'geçti');
end $$;

-- 2: rasyon kalemine başka işletmenin yemi eklenemez
select pg_temp.olarak('00000000-0000-0000-0000-0000000005a1');
do $$ declare r uuid; h text; begin
  insert into public.rations (farm_id, hedef, grup_adi) values ('15000000-0000-0000-0000-000000000001', 'grup', 'Sağmal') returning id into r;
  h := pg_temp.hata(format($q$insert into public.ration_items (ration_id, feed_id, kg_bas_gun) values (%L, 'f5000000-0000-0000-0000-000000000002', 5)$q$, r));
  if h not like '23514: Seçilen yem bu işletmede kayıtlı değil.%' then raise exception 'T2 başka yem: %', h; end if;
  insert into public.ration_items (ration_id, feed_id, kg_bas_gun) values (r, 'f5000000-0000-0000-0000-000000000001', 5);
  insert into _sonuc values (2, 'Rasyon kalemine yalnız aynı işletmenin yemi eklenir', 'geçti');
end $$;

-- 3: alış fiyatını personel değiştiremez; diğer bilgileri düzeltebilir; sahip değiştirebilir
select pg_temp.olarak('00000000-0000-0000-0000-0000000005b1');
do $$ declare h text; n int; begin
  update public.animals set isim = 'Birinci-2', alis_fiyati = 50000, alis_tarihi = '2023-01-01' where id = 'a5000000-0000-0000-0000-000000000001';
  get diagnostics n = row_count; if n <> 1 then raise exception 'T3 personel isim düzeltemedi'; end if;
  h := pg_temp.hata($q$update public.animals set alis_fiyati = 1 where id = 'a5000000-0000-0000-0000-000000000001'$q$);
  if h not like '42501: Alış fiyatını yalnız işletme sahibi veya yönetici değiştirebilir.%' then raise exception 'T3 personel fiyat: %', h; end if;
  h := pg_temp.hata($q$update public.animals set alis_tarihi = '2024-01-01' where id = 'a5000000-0000-0000-0000-000000000001'$q$);
  if h not like '42501:%' then raise exception 'T3 personel tarih: %', h; end if;
  h := pg_temp.hata($q$insert into public.animals (farm_id, kupe, cinsiyet, dogum_tarihi, giris, alis_fiyati) values ('15000000-0000-0000-0000-000000000001', 'TR-GS3', 'D', '2023-01-01', 'Satın alındı', 9)$q$);
  if h not like '42501: Alış fiyatını yalnız işletme sahibi veya yönetici girebilir.%' then raise exception 'T3 personel yeni hayvan fiyatlı: %', h; end if;
  insert into public.animals (farm_id, kupe, cinsiyet, dogum_tarihi) values ('15000000-0000-0000-0000-000000000001', 'TR-GS3', 'D', '2023-01-01');
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000005a1');
do $$ begin
  update public.animals set alis_fiyati = 55000 where id = 'a5000000-0000-0000-0000-000000000001';
  if (select alis_fiyati from public.animals where id = 'a5000000-0000-0000-0000-000000000001') <> 55000 then raise exception 'T3 sahip değiştiremedi'; end if;
  insert into _sonuc values (3, 'Alış fiyatı/tarihi yalnız sahip/yönetici değiştirir; personel diğer bilgileri düzeltir', 'geçti');
end $$;

-- 4: tetikler yetki kaldırıldıktan sonra da çalışır (denetim kaydı yazılır), tetik fonksiyonu doğrudan çağrılamaz
reset role;
do $$ begin
  if not exists (select 1 from public.audit_log where tablo = 'animals' and kayit_id = 'a5000000-0000-0000-0000-000000000001' and islem = 'UPDATE') then
    raise exception 'T4 denetim tetiği çalışmadı'; end if;
  if has_function_privilege('authenticated', 'public.denetim_trg()', 'execute') or has_function_privilege('anon', 'public.abonelik_yazma_kontrol()', 'execute') then
    raise exception 'T4 tetik fonksiyonu açık'; end if;
  insert into _sonuc values (4, 'Tetik fonksiyonları kimseye açık değil; tetikler çalışmaya devam eder', 'geçti');
end $$;

-- (sütçü davet kodu işlevleri 80. dosyada bilerek açıldı: sütçünün henüz hesabı yoktur; yanlış kod denemesi sınırlıdır)
-- (destek numarası ve deneme dönemi bilgisi 4.19 ve 4.42 sürümlerinden beri bilerek herkese açıktır; kişisel bilgi içermez)
-- 5: giriş yapmamış kullanıcı yetki fonksiyonlarını çağıramaz; giriş yapan çağırır; kullanıcı adıyla giriş açık kalır
do $$ begin
  if has_function_privilege('anon', 'public.uye_mi(uuid)', 'execute') or has_function_privilege('anon', 'public.rol_var_mi(uuid, public.uye_rolu[])', 'execute')
     or has_function_privilege('anon', 'public.platform_yonetici_mi()', 'execute') then raise exception 'T5 anon yetki fonksiyonu çağırabiliyor'; end if;
  if not has_function_privilege('authenticated', 'public.uye_mi(uuid)', 'execute') or not has_function_privilege('authenticated', 'public.platform_yonetici_mi()', 'execute') then
    raise exception 'T5 giriş yapan kullanıcı yetki fonksiyonunu çağıramıyor'; end if;
  if not has_function_privilege('anon', 'public.kullanici_eposta(text, text)', 'execute') then raise exception 'T5 kullanıcı adıyla giriş kapandı'; end if;
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
             where n.nspname = 'public' and p.prosecdef and p.proname not in ('kullanici_eposta', 'destek_bilgisi', 'beta_acik', 'sutcu_davet_bak', 'sutcu_davet_kullan') and has_function_privilege('anon', p.oid, 'execute')) then
    raise exception 'T5 anon için açık güvenli fonksiyon kaldı'; end if;
  insert into _sonuc values (5, 'Giriş yapmamış kullanıcı yalnız kullanıcı adıyla giriş, destek numarası ve deneme dönemi fonksiyonlarını çağırabilir', 'geçti');
end $$;

-- 6: bütün public fonksiyonların arama yolu sabit
do $$ declare v text; begin
  select string_agg(p.oid::regprocedure::text, ', ') into v from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.prokind = 'f' and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%');
  if v is not null then raise exception 'T6 arama yolu sabit olmayan: %', v; end if;
  insert into _sonuc values (6, 'Bütün fonksiyonların arama yolu sabit', 'geçti');
end $$;

-- 7: kullanıcı adıyla giriş kilidi adres başına; başka adresten doğru şifre çalışır; toplam sınır 30
update auth.users set encrypted_password = extensions.crypt('Dogru-Sifre-1', extensions.gen_salt('bf')) where id = '00000000-0000-0000-0000-0000000005a1';
select pg_temp.olarak('00000000-0000-0000-0000-0000000005a1');
insert into public.user_profiles (kullanici_adi) values ('gs.sahip');
reset role;
select set_config('request.jwt.claims', '', true), set_config('request.jwt.claim.sub', '', true), set_config('role', 'anon', true);
do $$ declare i int; h text; begin
  perform set_config('request.headers', '{"x-forwarded-for": "203.0.113.5, 10.0.0.1"}', true);
  for i in 1..5 loop perform public.kullanici_eposta('gs.sahip', 'yanlis'); end loop;
  begin perform public.kullanici_eposta('gs.sahip', 'Dogru-Sifre-1'); raise exception 'T7 aynı adreste kilit çalışmadı';
  exception when raise_exception then if sqlerrm like 'T7%' then raise; end if; end;
  -- sahibi başka adresten (telefonundan) girebilir
  perform set_config('request.headers', '{"cf-connecting-ip": "198.51.100.7", "x-forwarded-for": "203.0.113.5"}', true);
  if public.kullanici_eposta('gs.sahip', 'Dogru-Sifre-1') is distinct from 'gs-sahip@agrovia.test' then raise exception 'T7 başka adresten giriş kilitlendi'; end if;
  -- farklı adreslerden toplam 30 hatalı deneme kullanıcı adını kilitler
  for i in 1..25 loop
    perform set_config('request.headers', json_build_object('x-forwarded-for', '192.0.2.' || i)::text, true);
    perform public.kullanici_eposta('gs.sahip', 'yanlis');
  end loop;
  perform set_config('request.headers', '{"x-real-ip": "198.51.100.99"}', true);
  begin perform public.kullanici_eposta('gs.sahip', 'Dogru-Sifre-1'); raise exception 'T7 toplam sınır çalışmadı';
  exception when raise_exception then if sqlerrm like 'T7%' then raise; end if; end;
  insert into _sonuc values (7, 'Giriş kilidi adres başına (5); başka adresten doğru şifre çalışır; toplam 30 denemede ad kilitlenir', 'geçti');
end $$;

-- 8: politikalar ayrıldıktan sonra yetki aynı: personel yem/aşı türü/üye ekleyemez, sahip ekler
reset role;
select pg_temp.olarak('00000000-0000-0000-0000-0000000005b1');
do $$ declare h text; begin
  h := pg_temp.hata($q$insert into public.feeds (farm_id, ad, grup) values ('15000000-0000-0000-0000-000000000001', 'P yem', 'Süt yemi')$q$);
  if h not like '42501%' then raise exception 'T8 personel yem ekledi: %', h; end if;
  h := pg_temp.hata($q$insert into public.vaccine_types (farm_id, ad) values ('15000000-0000-0000-0000-000000000001', 'Brusella')$q$);
  if h not like '42501%' then raise exception 'T8 personel aşı türü ekledi: %', h; end if;
  h := pg_temp.hata($q$insert into public.farm_members (farm_id, user_id, rol) values ('15000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000005c1', 'yonetici')$q$);
  if h not like '42501%' then raise exception 'T8 personel üye ekledi: %', h; end if;
  if (select count(*) from public.feeds) <> 1 then raise exception 'T8 personel yemleri göremedi'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000005a1');
do $$ declare n int; begin
  insert into public.feeds (farm_id, ad, grup) values ('15000000-0000-0000-0000-000000000001', 'S yem', 'Süt yemi');
  update public.feeds set min_stok_kg = 100 where ad = 'S yem'; get diagnostics n = row_count; if n <> 1 then raise exception 'T8 sahip güncelleyemedi'; end if;
  delete from public.feeds where ad = 'S yem'; get diagnostics n = row_count; if n <> 1 then raise exception 'T8 sahip silemedi'; end if;
  insert into _sonuc values (8, 'Ayrılan politikalarla yetki aynı: personel yem/aşı türü/üye ekleyemez; sahip ekler, düzeltir, siler', 'geçti');
end $$;

-- 9: tablo yapısı: birincil anahtarlar var, tekrarlanan dizin yok, çalışan bağlantıları duruyor
reset role;
do $$ begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.giris_denemeleri'::regclass and contype = 'p')
     or not exists (select 1 from pg_constraint where conrelid = 'public.kooperatif_kod_denemeleri'::regclass and contype = 'p') then raise exception 'T9 birincil anahtar yok'; end if;
  if exists (select 1 from pg_constraint where conname = 'kooperatif_yetkilileri_id_tek') then raise exception 'T9 tekrarlanan dizin duruyor'; end if;
  if (select count(*) from pg_constraint where contype = 'f' and confrelid = 'public.kooperatif_yetkilileri'::regclass) < 5 then raise exception 'T9 çalışan bağlantıları kayboldu'; end if;
  if (select count(*) from pg_indexes where schemaname = 'public' and indexname in ('breeding_events_farm_ix', 'tasks_atanan_ix', 'vaccinations_tur_ix', 'subscriptions_plan_ix')) <> 4 then raise exception 'T9 dizinler eksik'; end if;
  insert into _sonuc values (9, 'Deneme tablolarında birincil anahtar var; tekrarlanan dizin kaldırıldı; çalışan bağlantıları ve yeni dizinler duruyor', 'geçti');
end $$;

select no, test, sonuc from _sonuc order by no;
rollback;
