-- Agrovia güvenlik (RLS) ve iş kuralı testleri. Tek işlem içinde çalışır ve sonunda geri alınır (veri bırakmaz).
-- Supabase SQL Editor'de veya yerel test veritabanında çalıştırılabilir. Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;
-- Abonelik kuralları (T40 ve sonrası) deneme dönemi kapalıyken denenir; açıkken herkes yazabilir (20270128000001_beta_donemi.sql)
update public.platform_ayarlari set deger = 'kapali' where anahtar = 'beta';

-- Test kullanıcıları ve işletmeleri
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'test-sahip@agrovia.test'),
  ('00000000-0000-0000-0000-0000000000b1', 'test-personel@agrovia.test'),
  ('00000000-0000-0000-0000-0000000000c1', 'test-baska-isletme@agrovia.test');
insert into public.farms (id, ad) values ('10000000-0000-0000-0000-000000000001', 'Test Çiftliği 1'), ('20000000-0000-0000-0000-000000000002', 'Test Çiftliği 2');
insert into public.farm_members (farm_id, user_id, rol) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a1', 'sahip'),
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000b1', 'personel'),
  ('20000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-0000000000c1', 'sahip');
insert into public.animals (farm_id, kupe, isim, cinsiyet, dogum_tarihi) values
  ('10000000-0000-0000-0000-000000000001', 'TR-T1', 'Birinci', 'D', '2022-01-01'),
  ('20000000-0000-0000-0000-000000000002', 'TR-T2', 'Başka', 'D', '2022-01-01');
insert into public.coop_ledger (farm_id, tarih, tur, aciklama, tutar, miktar, birim) values
  ('10000000-0000-0000-0000-000000000001', '2026-01-01', 'acilis', 'Açılış', 12500, null, null),
  ('10000000-0000-0000-0000-000000000001', '2026-01-03', 'sut', 'Süt', 10000.50, 470, 'kg'),
  ('10000000-0000-0000-0000-000000000001', '2026-01-05', 'yem', 'Yem', -6850, 10, 'torba'),
  ('10000000-0000-0000-0000-000000000001', '2026-01-31', 'kesinti', 'Aidat', -250, null, null),
  ('10000000-0000-0000-0000-000000000001', '2026-02-10', 'tahsil', 'Tahsilat', -15000, null, null),
  ('10000000-0000-0000-0000-000000000001', '2026-02-12', 'sut', 'Süt', 9000, 420, 'kg');

create or replace function pg_temp.olarak(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
grant execute on function pg_temp.olarak(uuid) to authenticated, anon;

-- 1–2: işletmeler birbirini göremez
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  if (select count(*) from public.animals) <> 1 or not exists (select 1 from public.animals where kupe = 'TR-T1') then raise exception 'T1 sahip yalnız kendi hayvanını görmeli'; end if;
  insert into _sonuc values (1, 'Sahip yalnız kendi işletmesinin hayvanını görür', 'geçti');
  if (select count(*) from public.farms) <> 1 then raise exception 'T2 başka işletme görünmemeli'; end if;
  insert into _sonuc values (2, 'Başka işletme listede görünmez', 'geçti');
end $$;
-- 2b: sahip ayarları değiştirebilir (ayar satırı işletmeyle otomatik oluşur)
do $$ declare n int; begin
  update public.farm_settings set kg_l = 1.030; get diagnostics n = row_count;
  if n <> 1 then raise exception 'T2b sahip ayarı güncelleyemedi'; end if;
  insert into _sonuc values (15, 'İşletme açılınca ayarlar oluşur; sahip ayarları değiştirebilir', 'geçti');
end $$;
-- 3: sahip kooperatif carisini görür; devir zinciri
do $$ declare o record; s record; begin
  if (select count(*) from public.coop_ledger) <> 6 then raise exception 'T3 sahip carisini görmeli'; end if;
  select * into o from public.koop_karne('10000000-0000-0000-0000-000000000001', '2026-01-01');
  select * into s from public.koop_karne('10000000-0000-0000-0000-000000000001', '2026-02-01');
  if o.devreden <> 0 or o.acilis <> 12500 or o.ay_net <> 2900.50 or o.ay_sonu <> 15400.50 then raise exception 'T3 ocak karnesi yanlış: %', o; end if;
  if s.devreden <> o.ay_sonu then raise exception 'T3 şubat devredeni ocak ay sonuna eşit değil'; end if;
  if s.para <> -15000 or s.ay_sonu <> o.ay_sonu + 9000 - 15000 then raise exception 'T3 şubat karnesi yanlış: %', s; end if;
  insert into _sonuc values (3, 'Karne: açılış, ay net, devir zinciri (ocak sonu = şubat devreden)', 'geçti');
end $$;
-- 4: yanlış hareket işaretleri ve mükerrer kaynak engellenir
do $$ declare k uuid := gen_random_uuid(); begin
  begin insert into public.coop_ledger (farm_id, tarih, tur, aciklama, tutar) values ('10000000-0000-0000-0000-000000000001', '2026-02-15', 'yem', 'Yanlış işaret', 500);
    raise exception 'T4 artı yem kabul edildi'; exception when check_violation then null; end;
  insert into public.coop_ledger (farm_id, tarih, tur, aciklama, tutar, kaynak_tablo, kaynak_id) values ('10000000-0000-0000-0000-000000000001', '2026-02-15', 'sut', 'Teslimat', 100, 'milk_deliveries', k);
  begin insert into public.coop_ledger (farm_id, tarih, tur, aciklama, tutar, kaynak_tablo, kaynak_id) values ('10000000-0000-0000-0000-000000000001', '2026-02-15', 'sut', 'Aynı teslimat', 100, 'milk_deliveries', k);
    raise exception 'T4 aynı kaynak iki kez yazıldı'; exception when unique_violation then null; end;
  insert into _sonuc values (4, 'Yanlış işaretli ve mükerrer cari hareket engellenir', 'geçti');
end $$;
-- 5: cari hareket değiştirilemez/silinemez (ters kayıt kuralı)
do $$ declare n int; begin
  update public.coop_ledger set tutar = 1 where tur = 'sut'; get diagnostics n = row_count;
  if n <> 0 then raise exception 'T5 cari hareket güncellendi'; end if;
  insert into _sonuc values (5, 'Kooperatif hareketi sonradan değiştirilemez', 'geçti');
exception when insufficient_privilege then insert into _sonuc values (5, 'Kooperatif hareketi sonradan değiştirilemez', 'geçti');
end $$;
-- 6: kapalı ay
do $$ begin
  insert into public.coop_month_close (farm_id, ay, devreden, ay_net, para, kapanis) values ('10000000-0000-0000-0000-000000000001', '2026-01-01', 0, 2900.5, 0, 15400.5);
  begin insert into public.coop_ledger (farm_id, tarih, tur, aciklama, tutar) values ('10000000-0000-0000-0000-000000000001', '2026-01-20', 'kesinti', 'Kapalı aya', -10);
    raise exception 'T6 kapalı aya hareket eklendi'; exception when raise_exception then
      if sqlerrm not like 'Bu ay kapatılmış%' then raise; end if; end;
  insert into _sonuc values (6, 'Kapalı aya hareket eklenemez', 'geçti');
end $$;
-- 7: süt kaydı kuralı
do $$ begin
  begin insert into public.milk_days (farm_id, tarih, toplam_l, buzagi_l) values ('10000000-0000-0000-0000-000000000001', '2026-02-01', 10, 20);
    raise exception 'T7 toplamı aşan dağılım kabul edildi'; exception when check_violation then null; end;
  insert into public.milk_days (farm_id, tarih, toplam_l, buzagi_l, harici_l) values ('10000000-0000-0000-0000-000000000001', '2026-02-01', 280, 15, 5);
  if (select satisa_ayrilan_l from public.milk_days where tarih = '2026-02-01') <> 260 then raise exception 'T7 satışa ayrılan yanlış'; end if;
  insert into _sonuc values (7, 'Süt: dağılım toplamı aşamaz, satışa ayrılan otomatik', 'geçti');
end $$;

-- 8–11: sınırlı personel
reset role;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000b1');
do $$ declare n int; begin
  if (select count(*) from public.coop_ledger) <> 0 then raise exception 'T8 personel cariyi görmemeli'; end if;
  if (select count(*) from public.animals) <> 1 then raise exception 'T8 personel kendi işletmesinin hayvanını görmeli'; end if;
  insert into _sonuc values (8, 'Sınırlı personel kooperatif carisini göremez, hayvanları görür', 'geçti');
  begin insert into public.coop_ledger (farm_id, tarih, tur, aciklama, tutar) values ('10000000-0000-0000-0000-000000000001', '2026-02-20', 'sut', 'Personel', 5);
    raise exception 'T9 personel cari hareket ekledi'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (9, 'Sınırlı personel cari hareket ekleyemez', 'geçti');
  insert into public.milk_days (farm_id, tarih, toplam_l) values ('10000000-0000-0000-0000-000000000001', '2026-02-02', 270);
  delete from public.animals where kupe = 'TR-T1'; get diagnostics n = row_count;
  if n <> 0 then raise exception 'T10 personel hayvan sildi'; end if;
  insert into _sonuc values (10, 'Sınırlı personel süt girer, hayvan silemez', 'geçti');
  if (select count(*) from public.farm_settings) <> 1 then raise exception 'T11 personel ayarları okuyabilmeli'; end if;
  update public.farm_settings set sut_takip = 'hayvan'; get diagnostics n = row_count;
  if n <> 0 then raise exception 'T11 personel ayar değiştirdi'; end if;
  insert into _sonuc values (11, 'Sınırlı personel gelişmiş ayarları değiştiremez', 'geçti');
end $$;

-- 12: başka işletmenin sahibi birinci işletmeye yazamaz
reset role;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000c1');
do $$ begin
  if (select count(*) from public.animals) <> 1 or exists (select 1 from public.animals where kupe = 'TR-T1') then raise exception 'T12 başka işletmenin hayvanı görüldü'; end if;
  begin insert into public.animals (farm_id, kupe, cinsiyet, dogum_tarihi) values ('10000000-0000-0000-0000-000000000001', 'SIZMA', 'E', '2023-01-01');
    raise exception 'T12 başka işletmeye hayvan eklendi'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (12, 'Başka işletmenin sahibi birinci işletmeye veri yazamaz', 'geçti');
end $$;

-- 16: personel süt teslim eder → cariye otomatik süt alacağı düşer, tank azalır; teslimatı değiştiremez/silemez
reset role;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000b1');
do $$ declare t0 numeric; t1 numeric; n int; begin
  select tank_l into t0 from public.v_tank where farm_id = '10000000-0000-0000-0000-000000000001';
  insert into public.milk_deliveries (farm_id, tarih, teslim_kg, kabul_kg, kg_l, birim_fiyat) values ('10000000-0000-0000-0000-000000000001', '2026-02-20', 206, 200, 1.03, 20);
  select tank_l into t1 from public.v_tank where farm_id = '10000000-0000-0000-0000-000000000001';
  if round(t0 - t1, 1) <> 200 then raise exception 'T16 tank teslimat kadar azalmadı: % → %', t0, t1; end if;
  begin update public.milk_deliveries set kabul_kg = 1 where farm_id = '10000000-0000-0000-0000-000000000001';
    raise exception 'T16 personel teslimatı değiştirdi'; exception when insufficient_privilege then null; end;
  delete from public.milk_deliveries where farm_id = '10000000-0000-0000-0000-000000000001'; get diagnostics n = row_count;
  if n <> 0 then raise exception 'T16 personel teslimat sildi'; end if;
end $$;
reset role;
do $$ begin
  if not exists (select 1 from public.coop_ledger where farm_id = '10000000-0000-0000-0000-000000000001' and tur = 'sut' and tutar = 4000 and miktar = 200 and kaynak_tablo = 'milk_deliveries')
    then raise exception 'T16 teslimat cariye işlenmedi'; end if;
  insert into _sonuc values (16, 'Süt teslimatı cariye otomatik işlenir, tank azalır; personel teslimatı değiştiremez', 'geçti');
end $$;

-- 17: sahip teslimatı silerse cariye ters kayıt atılır (cari satırı silinmez), bakiye eski hâline döner
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ declare b0 numeric; b1 numeric; begin
  select sum(tutar) into b0 from public.coop_ledger;
  delete from public.milk_deliveries where farm_id = '10000000-0000-0000-0000-000000000001';
  select sum(tutar) into b1 from public.coop_ledger;
  if b0 - b1 <> 4000 then raise exception 'T17 iptal bakiyeye yansımadı: % → %', b0, b1; end if;
  if not exists (select 1 from public.coop_ledger where kaynak_tablo = 'milk_deliveries_iptal' and ters_kayit_id is not null) then raise exception 'T17 ters kayıt yok'; end if;
  insert into _sonuc values (17, 'Teslimat silinince cariye ters kayıt atılır', 'geçti');
end $$;

-- 18: kooperatiften yem alımı cariye borç yazar; iptal ters kayıt düşer; personel alım giremez
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ declare f uuid; m uuid; b0 numeric; b1 numeric; b2 numeric; begin
  insert into public.feeds (farm_id, ad, grup, torba_kg, fiyat_urunu) values ('10000000-0000-0000-0000-000000000001', 'Test süt yemi', 'Süt yemi', 50, 'sut_yemi') returning id into f;
  select sum(tutar) into b0 from public.coop_ledger;
  insert into public.stock_movements (farm_id, feed_id, tarih, tur, kg, torba_adet, torba_fiyat, birim_fiyat_kg, tedarikci)
    values ('10000000-0000-0000-0000-000000000001', f, public.bugun_tr(), 'alim', 500, 10, 685, 13.7, 'Kooperatif') returning id into m;
  select sum(tutar) into b1 from public.coop_ledger;
  if b0 - b1 <> 6850 then raise exception 'T18 alım cariye yazılmadı: % → %', b0, b1; end if;
  if (select stok_kg from public.v_feed_stock where feed_id = f) <> 500 then raise exception 'T18 stok artmadı'; end if;
  insert into public.stock_movements (farm_id, feed_id, tarih, tur, kg, ters_kayit_id) values ('10000000-0000-0000-0000-000000000001', f, public.bugun_tr(), 'alim', 0, m);
  select sum(tutar) into b2 from public.coop_ledger;
  if b2 <> b0 then raise exception 'T18 iptal cariye yansımadı: % → %', b0, b2; end if;
  if (select stok_kg from public.v_feed_stock where feed_id = f) <> 0 then raise exception 'T18 iptal stoğu geri almadı'; end if;
  begin
    insert into public.stock_movements (farm_id, feed_id, tarih, tur, kg, ters_kayit_id) values ('10000000-0000-0000-0000-000000000001', f, public.bugun_tr(), 'alim', 0, m);
    raise exception 'T18 aynı alım iki kez iptal edildi';
  exception when unique_violation then null; end;
  insert into public.stock_movements (farm_id, feed_id, tarih, tur, kg, tedarikci) values ('10000000-0000-0000-0000-000000000001', f, public.bugun_tr(), 'alim', 100, 'Diğer');
  if (select sum(tutar) from public.coop_ledger) <> b0 then raise exception 'T18 başka tedarikçi cariye yazıldı'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000b1');
do $$ begin
  begin
    insert into public.stock_movements (farm_id, feed_id, tarih, tur, kg, tedarikci)
      select farm_id, id, public.bugun_tr(), 'alim', 50, 'Diğer' from public.feeds where ad = 'Test süt yemi';
    raise exception 'T18 personel yem alımı girdi';
  exception when insufficient_privilege then null; end;
  insert into _sonuc values (18, 'Kooperatif yem alımı cariye borç yazar, iptali ters kayıt düşer; personel alım giremez', 'geçti');
end $$;

-- 19: günlük rasyon tüketimi stoktan düşer, aynı gün iki kez düşmez; rasyonu yalnız yönetici değiştirir
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ declare f uuid; r uuid; n int; s numeric; begin
  insert into public.feeds (farm_id, ad, grup) values ('10000000-0000-0000-0000-000000000001', 'Test saman', 'Kaba yem') returning id into f;
  insert into public.stock_movements (farm_id, feed_id, tarih, tur, kg) values ('10000000-0000-0000-0000-000000000001', f, public.bugun_tr() - 3, 'duzeltme', 1000);
  insert into public.rations (farm_id, hedef, grup_adi, baslangic) values ('10000000-0000-0000-0000-000000000001', 'grup', 'Düve', public.bugun_tr() - 10) returning id into r;
  insert into public.ration_items values (r, f, 4);
  perform public.yem_tuketim_isle('10000000-0000-0000-0000-000000000001');
  select count(*), sum(kg) into n, s from public.stock_movements where feed_id = f and tur = 'tuketim';
  if n <> 3 or s >= 0 or s % 12 <> 0 then raise exception 'T19 tüketim yanlış: % satır, % kg', n, s; end if;
  if public.yem_tuketim_isle('10000000-0000-0000-0000-000000000001') <> 0 then raise exception 'T19 tüketim iki kez yazıldı'; end if;
  perform public.rasyon_kaydet('10000000-0000-0000-0000-000000000001', 'Düve', jsonb_build_array(jsonb_build_object('feed_id', f, 'kg', 5)));
  if (select bitis from public.rations where id = r) <> public.bugun_tr() then raise exception 'T19 eski rasyon kapanmadı'; end if;
  if (select kg_bas_gun from public.ration_items i join public.rations x on x.id = i.ration_id where x.grup_adi = 'Düve' and x.bitis is null and x.farm_id = '10000000-0000-0000-0000-000000000001') <> 5 then raise exception 'T19 yeni rasyon yok'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000b1');
do $$ begin
  begin
    perform public.rasyon_kaydet('10000000-0000-0000-0000-000000000001', 'Düve', '[]'::jsonb);
    raise exception 'T19 personel rasyonu değiştirdi';
  exception when insufficient_privilege then null; end;
  perform public.yem_tuketim_isle('10000000-0000-0000-0000-000000000001');
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000c1');
do $$ begin
  begin
    perform public.yem_tuketim_isle('10000000-0000-0000-0000-000000000001');
    raise exception 'T19 başka işletme tüketim çalıştırdı';
  exception when insufficient_privilege then null; end;
  insert into _sonuc values (19, 'Rasyon tüketimi günde bir kez stoktan düşer; rasyonu yalnız yönetici değiştirir', 'geçti');
end $$;

-- 20: kullanıcı adıyla giriş: e-posta yalnız şifre doğruysa döner; 5 hatalı denemede kilitlenir; profil yalnız sahibine görünür
reset role;
update auth.users set encrypted_password = extensions.crypt('Dogru-Sifre-1', extensions.gen_salt('bf')) where id = '00000000-0000-0000-0000-0000000000a1';
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
insert into public.user_profiles (kullanici_adi) values ('test.sahip');
select pg_temp.olarak('00000000-0000-0000-0000-0000000000b1');
do $$ begin
  if exists (select 1 from public.user_profiles) then raise exception 'T20 başkasının profili göründü'; end if;
  begin insert into public.user_profiles (kullanici_adi) values ('test.sahip'); raise exception 'T20 aynı kullanıcı adı alındı';
  exception when unique_violation then null; end;
  begin insert into public.user_profiles (kullanici_adi) values ('Büyük Harf'); raise exception 'T20 geçersiz kullanıcı adı alındı';
  exception when check_violation then null; end;
end $$;
reset role;
select set_config('request.jwt.claims', '', true), set_config('request.jwt.claim.sub', '', true), set_config('role', 'anon', true);
do $$ declare i int; begin
  if public.kullanici_eposta(' Test.Sahip ', 'Dogru-Sifre-1') is distinct from 'test-sahip@agrovia.test' then raise exception 'T20 doğru şifreyle e-posta dönmedi'; end if;
  if public.kullanici_eposta('test.sahip', 'yanlis') is not null then raise exception 'T20 yanlış şifreyle e-posta döndü'; end if;
  if public.kullanici_eposta('olmayan.kisi', 'x') is not null then raise exception 'T20 olmayan kullanıcı'; end if;
  for i in 1..4 loop perform public.kullanici_eposta('test.sahip', 'yanlis'); end loop;
  begin perform public.kullanici_eposta('test.sahip', 'Dogru-Sifre-1'); raise exception 'T20 kilit çalışmadı';
  exception when raise_exception then if sqlerrm like 'T20%' then raise; end if; end;
  begin perform count(*) from public.giris_denemeleri; raise exception 'T20 anon deneme tablosunu okudu';
  exception when insufficient_privilege then null; end;
  insert into _sonuc values (20, 'Kullanıcı adıyla giriş: e-posta yalnız doğru şifreyle döner, 5 hatada kilit', 'geçti');
end $$;

-- 21: elle girilen cari hareket iptal edilir (bir kez); otomatik kayıt buradan iptal edilmez; ay kapatma ve yeniden açma
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ declare h uuid; b0 numeric; oto uuid; begin
  select sum(tutar) into b0 from public.coop_ledger;
  insert into public.coop_ledger (farm_id, tarih, tur, aciklama, tutar) values ('10000000-0000-0000-0000-000000000001', public.bugun_tr(), 'kesinti', 'Aidat', -500) returning id into h;
  insert into public.coop_ledger (farm_id, tarih, tur, aciklama, tutar, ters_kayit_id) values ('10000000-0000-0000-0000-000000000001', public.bugun_tr(), 'kesinti', '-', 0, h);
  if (select sum(tutar) from public.coop_ledger) <> b0 then raise exception 'T21 iptal bakiyeyi geri getirmedi'; end if;
  if not exists (select 1 from public.coop_ledger where ters_kayit_id = h and aciklama = 'İptal: Aidat' and tutar = 500) then raise exception 'T21 ters kayıt yanlış'; end if;
  begin insert into public.coop_ledger (farm_id, tarih, tur, aciklama, tutar, ters_kayit_id) values ('10000000-0000-0000-0000-000000000001', public.bugun_tr(), 'kesinti', '-', 0, h);
    raise exception 'T21 iki kez iptal edildi'; exception when unique_violation then null; end;
  select id into oto from public.coop_ledger where kaynak_tablo = 'stock_movements' and ters_kayit_id is null limit 1;
  begin insert into public.coop_ledger (farm_id, tarih, tur, aciklama, tutar, ters_kayit_id) values ('10000000-0000-0000-0000-000000000001', public.bugun_tr(), 'yem', '-', 0, oto);
    raise exception 'T21 otomatik kayıt elle iptal edildi'; exception when raise_exception then if sqlerrm like 'T21%' then raise; end if; end;
  -- Şubat 2026 kapatılır: rakamlar karneyle aynı, o aya hareket eklenemez
  perform public.koop_ay_kapat('10000000-0000-0000-0000-000000000001', '2026-02-15');
  if (select kapanis from public.coop_month_close where farm_id = '10000000-0000-0000-0000-000000000001' and ay = '2026-02-01')
     <> (select ay_sonu from public.koop_karne('10000000-0000-0000-0000-000000000001', '2026-02-01')) then raise exception 'T21 kapanış karneyle uyuşmuyor'; end if;
  begin insert into public.coop_ledger (farm_id, tarih, tur, aciklama, tutar) values ('10000000-0000-0000-0000-000000000001', '2026-02-20', 'kesinti', 'x', -1);
    raise exception 'T21 kapalı aya eklendi'; exception when raise_exception then if sqlerrm like 'T21%' then raise; end if; end;
  begin perform public.koop_ay_kapat('10000000-0000-0000-0000-000000000001', public.bugun_tr());
    raise exception 'T21 bu ay kapatıldı'; exception when raise_exception then if sqlerrm like 'T21%' then raise; end if; end;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000b1');
do $$ begin
  begin perform public.koop_ay_ac('10000000-0000-0000-0000-000000000001', '2026-02-01', 'personel denemesi');
    raise exception 'T21 personel ayı açtı'; exception when insufficient_privilege then null; end;
  begin perform public.koop_ay_kapat('10000000-0000-0000-0000-000000000001', '2026-03-01');
    raise exception 'T21 personel ay kapattı'; exception when insufficient_privilege then null; end;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  perform public.koop_ay_ac('10000000-0000-0000-0000-000000000001', '2026-02-01', 'Eksik aidat girilecek');
  insert into public.coop_ledger (farm_id, tarih, tur, aciklama, tutar) values ('10000000-0000-0000-0000-000000000001', '2026-02-20', 'kesinti', 'Eksik aidat', -100);
  insert into _sonuc values (21, 'Cari: elle hareket bir kez iptal edilir; ay kapatılır, yalnız sahip gerekçeyle yeniden açar', 'geçti');
end $$;

-- 22: kendi kendine kayıt – işletmesi olmayan hesap kendi işletmesini kurar ve sahibi olur; bağlı hesap ikinci işletme kuramaz
reset role;
insert into auth.users (id, email, email_confirmed_at) values ('00000000-0000-0000-0000-0000000000d1', 'test-yeni-kayit@agrovia.test', now());
select pg_temp.olarak('00000000-0000-0000-0000-0000000000d1');
do $$ declare v uuid; begin
  begin perform public.isletme_olustur(' x '); raise exception 'T22 çok kısa ad kabul edildi'; exception when raise_exception then
    if sqlerrm not like 'İşletme adı%' then raise; end if; end;
  v := public.isletme_olustur('  Yeni   Kayıt Çiftliği ', 'Deneme Kişi');
  if (select ad from public.farms where id = v) <> 'Yeni Kayıt Çiftliği' then raise exception 'T22 ad temizlenmedi'; end if;
  if not public.sahip_mi(v) then raise exception 'T22 kuran kişi sahip olmadı'; end if;
  if not exists (select 1 from public.farm_settings where farm_id = v) then raise exception 'T22 ayarlar oluşmadı'; end if;
  update public.farms set isletme_tipi = 'karma', kurulum_tamam = true where id = v;
  update public.farm_settings set sut_alici = 'kooperatif', yem_tedarik = 'bayi', tank_kapasite_l = 2000 where farm_id = v;
  begin perform public.isletme_olustur('İkinci Çiftlik'); raise exception 'T22 ikinci işletme kuruldu'; exception when raise_exception then
    if sqlerrm not like '%zaten bir işletmeye bağlı%' then raise; end if; end;
  if (select count(*) from public.animals) <> 0 then raise exception 'T22 yeni işletme başka işletmenin hayvanını gördü'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000b1');
do $$ begin
  begin perform public.isletme_olustur('Personelin Çiftliği'); raise exception 'T22 personel işletme kurdu'; exception when raise_exception then
    if sqlerrm not like '%zaten bir işletmeye bağlı%' then raise; end if; end;
  insert into _sonuc values (22, 'Kayıt: yeni hesap kendi işletmesini kurup sahibi olur; bağlı hesap ikinci işletme kuramaz', 'geçti');
end $$;

-- 23: personel hesabı – yalnız sahip açar; kullanıcı adı + geçici şifreyle giriş; şifre sıfırlama, rol, pasifleştirme
reset role;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ declare v uuid; begin
  begin perform public.personel_ac('10000000-0000-0000-0000-000000000001', 'ali.sagimci', 'Ali Yılmaz', 'personel', 'kisa1'); raise exception 'T23 zayıf şifre kabul edildi';
    exception when raise_exception then if sqlerrm not like 'Şifre en az%' then raise; end if; end;
  v := public.personel_ac('10000000-0000-0000-0000-000000000001', ' Ali.Sagimci ', 'Ali  Yılmaz', 'personel', 'Gecici123');
  begin perform public.personel_ac('10000000-0000-0000-0000-000000000001', 'ali.sagimci', 'Başka Ali', 'personel', 'Gecici123'); raise exception 'T23 aynı kullanıcı adı açıldı';
    exception when raise_exception then if sqlerrm not like '%alınmış%' then raise; end if; end;
  if (select count(*) from public.personel_listesi('10000000-0000-0000-0000-000000000001') where kullanici_adi = 'ali.sagimci' and rol = 'personel' and aktif and eposta is null) <> 1 then
    raise exception 'T23 listede yok'; end if;
  perform public.personel_rol('10000000-0000-0000-0000-000000000001', v, 'yonetici');
  begin perform public.personel_rol('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a1', 'personel'); raise exception 'T23 sahip kendini düşürdü';
    exception when raise_exception then if sqlerrm not like '%personeli değil%' then raise; end if; end;
  begin perform public.personel_sifre('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000c1', 'Yeni12345'); raise exception 'T23 başka işletmenin şifresi değişti';
    exception when raise_exception then if sqlerrm not like '%personeli değil%' then raise; end if; end;
  begin update public.farm_members set rol = 'personel' where user_id = '00000000-0000-0000-0000-0000000000a1'; raise exception 'T23 sahip satırı değişti';
    exception when raise_exception then if sqlerrm not like 'İşletme sahibinin%' then raise; end if; end;
end $$;
-- kullanıcı adıyla giriş geçici şifreyle çalışır
reset role;
set role anon;
do $$ begin
  if public.kullanici_eposta('ali.sagimci', 'Gecici123') <> 'ali.sagimci@personel.agrovia.invalid' then raise exception 'T23 kullanıcı adıyla giriş olmadı'; end if;
  begin perform public.personel_ac('10000000-0000-0000-0000-000000000001', 'anon.ac', 'Anon', 'personel', 'Gecici123'); raise exception 'T23 anon hesap açtı';
    exception when insufficient_privilege then null; end;
end $$;
reset role;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000b1');
do $$ begin
  begin perform public.personel_ac('10000000-0000-0000-0000-000000000001', 'gizli.hesap', 'Gizli', 'yonetici', 'Gecici123'); raise exception 'T23 personel hesap açtı';
    exception when insufficient_privilege then null; end;
  begin perform public.personel_listesi('10000000-0000-0000-0000-000000000001'); raise exception 'T23 personel listeyi gördü';
    exception when insufficient_privilege then null; end;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ declare v uuid := (select user_id from public.personel_listesi('10000000-0000-0000-0000-000000000001') where kullanici_adi = 'ali.sagimci'); begin
  perform public.personel_sifre('10000000-0000-0000-0000-000000000001', v, 'Yeni12345');
  perform public.personel_durum('10000000-0000-0000-0000-000000000001', v, false);
end $$;
reset role;
do $$ declare v uuid := (select user_id from public.user_profiles where kullanici_adi = 'ali.sagimci'); begin
  if public.kullanici_eposta('ali.sagimci', 'Yeni12345') is null then raise exception 'T23 yeni şifre çalışmadı'; end if;
  if (select banned_until from auth.users where id = v) is null or (select aktif from public.farm_members where user_id = v) then raise exception 'T23 pasifleşmedi'; end if;
  if not (select (raw_user_meta_data ->> 'sifre_degistir')::boolean from auth.users where id = v) then raise exception 'T23 şifre değiştirme istenmedi'; end if;
  if (select count(*) from auth.identities where user_id = v) <> 1 then raise exception 'T23 kimlik satırı yok'; end if;
  insert into _sonuc values (23, 'Personel: yalnız sahip kullanıcı adıyla hesap açar; şifre sıfırlar, rol değiştirir, pasifleştirir; sahip satırı korunur', 'geçti');
end $$;

-- 24: çevrimiçi durumu – kullanıcı yalnız kendi sinyalini yazar; tabloyu doğrudan kimse okuyamaz; sahip listede görür
reset role;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000b1');
do $$ begin
  perform public.ben_buradayim();
  begin perform count(*) from public.son_gorulme; raise exception 'T24 tablo doğrudan okundu'; exception when insufficient_privilege then null; end;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  if (select son_gorulme from public.personel_listesi('10000000-0000-0000-0000-000000000001') where user_id = '00000000-0000-0000-0000-0000000000b1') is null then
    raise exception 'T24 son görülme listede yok'; end if;
  if (select son_gorulme from public.personel_listesi('10000000-0000-0000-0000-000000000001') where user_id = '00000000-0000-0000-0000-0000000000a1') is not null then
    raise exception 'T24 sinyal göndermeyen çevrimiçi göründü'; end if;
  insert into _sonuc values (24, 'Çevrimiçi: kullanıcı yalnız kendi sinyalini yazar, tablo doğrudan okunamaz, sahip listede görür', 'geçti');
end $$;

-- 25: görevler – yalnız yönetici/sahip görev verir; atanan tamamlar, başkası tamamlayamaz; durum doğrudan değiştirilemez; tekrar oluşur; iptal
reset role;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ declare g1 uuid; g2 uuid; begin
  insert into public.tasks (farm_id, baslik, atanan, baslangic, son_tarih, tekrar) values
    ('10000000-0000-0000-0000-000000000001', 'Buzağıları besle', '00000000-0000-0000-0000-0000000000b1', public.bugun_tr() - 3, public.bugun_tr() - 3, 'gunluk') returning id into g1;
  insert into public.tasks (farm_id, baslik, atanan) values ('10000000-0000-0000-0000-000000000001', 'Faturaları dosyala', '00000000-0000-0000-0000-0000000000a1') returning id into g2;
  begin insert into public.tasks (farm_id, baslik, atanan) values ('10000000-0000-0000-0000-000000000001', 'Yanlış kişi', '00000000-0000-0000-0000-0000000000c1');
    raise exception 'T25 başka işletmenin kullanıcısına görev verildi'; exception when raise_exception then if sqlerrm not like 'Görev yalnız%' then raise; end if; end;
  if (select count(*) from public.uye_listesi('10000000-0000-0000-0000-000000000001')) < 2 then raise exception 'T25 üye listesi'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000b1');
do $$ declare g1 uuid := (select id from public.tasks where baslik = 'Buzağıları besle' and durum = 'bekliyor'); g2 uuid := (select id from public.tasks where baslik = 'Faturaları dosyala'); begin
  begin insert into public.tasks (farm_id, baslik) values ('10000000-0000-0000-0000-000000000001', 'Personel görevi'); raise exception 'T25 personel görev verdi';
    exception when insufficient_privilege then null; end;
  begin update public.tasks set durum = 'yapildi' where id = g1; if found then raise exception 'T25 personel doğrudan güncelledi'; end if;
    exception when insufficient_privilege then null; end;
  begin perform public.gorev_tamamla(g2); raise exception 'T25 başkasının görevi tamamlandı'; exception when insufficient_privilege then null; end;
  begin perform public.gorev_iptal(g1, 'deneme'); raise exception 'T25 personel iptal etti'; exception when insufficient_privilege then null; end;
  perform public.gorev_tamamla(g1, 'Hepsi içti');
  if (select durum from public.tasks where id = g1) <> 'yapildi' or (select yapan from public.tasks where id = g1) <> auth.uid() then raise exception 'T25 tamamlanmadı'; end if;
  if (select baslangic from public.tasks where onceki_id = g1) <> public.bugun_tr() + 1 then raise exception 'T25 sonraki tekrar yarın değil'; end if;
  begin perform public.gorev_tamamla(g1); raise exception 'T25 iki kez tamamlandı'; exception when raise_exception then if sqlerrm not like '%tamamlanmış%' then raise; end if; end;
  perform public.gorev_geri_al(g1);
  perform public.gorev_tamamla(g1);
  if (select count(*) from public.tasks where onceki_id = g1) <> 1 then raise exception 'T25 tekrar iki kez oluştu'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000c1');
do $$ begin
  if exists (select 1 from public.tasks where farm_id = '10000000-0000-0000-0000-000000000001') then raise exception 'T25 başka işletme görevleri gördü'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ declare g2 uuid := (select id from public.tasks where baslik = 'Faturaları dosyala'); begin
  begin update public.tasks set durum = 'iptal' where id = g2; raise exception 'T25 yönetici durumu doğrudan değiştirdi'; exception when raise_exception then if sqlerrm not like 'Görevin durumu%' then raise; end if; end;
  update public.tasks set baslik = 'Faturaları klasöre dosyala', oncelik = 'acil' where id = g2;
  perform public.gorev_iptal(g2, 'Gerek kalmadı');
  if (select durum from public.tasks where id = g2) <> 'iptal' then raise exception 'T25 iptal olmadı'; end if;
  if (select count(*) from public.audit_log where tablo = 'tasks') < 4 then raise exception 'T25 denetim kaydı yok'; end if;
  insert into _sonuc values (25, 'Görevler: yönetici verir, atanan tamamlar, durum yalnız fonksiyonla değişir, tekrar bir kez oluşur, iptal', 'geçti');
end $$;

-- 26: işlem geçmişi – sahip kendi işletmesinin denetim kaydını kim yaptı bilgisiyle görür; personel ve başka işletme göremez; kayıt değiştirilemez
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  if not exists (select 1 from public.audit_log where farm_id = '10000000-0000-0000-0000-000000000001' and tablo = 'tasks' and kullanici = auth.uid()) then raise exception 'T26 sahip kendi işlemini görmedi'; end if;
  if not exists (select 1 from public.audit_log where farm_id = '10000000-0000-0000-0000-000000000001' and kullanici = '00000000-0000-0000-0000-0000000000b1') then raise exception 'T26 personelin işlemi kişisiyle görünmedi'; end if;
  begin update public.audit_log set islem = 'X' where farm_id = '10000000-0000-0000-0000-000000000001'; raise exception 'T26 denetim kaydı değişti'; exception when insufficient_privilege then null; end;
  begin delete from public.audit_log where farm_id = '10000000-0000-0000-0000-000000000001'; raise exception 'T26 denetim kaydı silindi'; exception when insufficient_privilege then null; end;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000b1');
do $$ begin
  if exists (select 1 from public.audit_log) then raise exception 'T26 personel işlem geçmişini gördü'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000c1');
do $$ begin
  if exists (select 1 from public.audit_log where farm_id = '10000000-0000-0000-0000-000000000001') then raise exception 'T26 başka işletme gördü'; end if;
  insert into _sonuc values (26, 'İşlem geçmişi: yalnız sahip görür (kişi bilgisiyle), kayıtlar değiştirilemez/silinemez', 'geçti');
end $$;

-- 27: gelişmiş ayarlar – görev aç/kapa ve fotoğraf ayarını personel değiştiremez; zorunlu fotoğrafta fotoğrafsız tamamlanamaz; fotoğraf yolu kendi görev klasöründe olmalı
reset role;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ declare g uuid; begin
  update public.farm_settings set gorev_acik = true, gorev_foto = 'zorunlu' where farm_id = '10000000-0000-0000-0000-000000000001';
  insert into public.tasks (farm_id, baslik, atanan) values ('10000000-0000-0000-0000-000000000001', 'Ahırı temizle (foto)', '00000000-0000-0000-0000-0000000000b1') returning id into g;
  begin insert into public.tasks (farm_id, baslik, yapildi_foto) values ('10000000-0000-0000-0000-000000000001', 'Hileli', 'x/y.jpg'); raise exception 'T27 yeni görevde foto'; exception when raise_exception then if sqlerrm not like 'Yeni görevde%' then raise; end if; end;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000b1');
do $$ declare g uuid := (select id from public.tasks where baslik = 'Ahırı temizle (foto)'); n int; begin
  update public.farm_settings set gorev_foto = 'kapali' where farm_id = '10000000-0000-0000-0000-000000000001';
  get diagnostics n = row_count; if n > 0 then raise exception 'T27 personel ayarı değiştirdi'; end if;
  begin perform public.gorev_tamamla(g); raise exception 'T27 fotoğrafsız tamamlandı'; exception when raise_exception then if sqlerrm not like '%zorunludur%' then raise; end if; end;
  begin perform public.gorev_tamamla(g, null, '20000000-0000-0000-0000-000000000002/' || g || '/a.jpg'); raise exception 'T27 başka klasör kabul edildi'; exception when raise_exception then if sqlerrm not like 'Fotoğraf yolu%' then raise; end if; end;
  perform public.gorev_tamamla(g, 'Temizlendi', '10000000-0000-0000-0000-000000000001/' || g || '/1.jpg');
  if (select yapildi_foto from public.tasks where id = g) is null then raise exception 'T27 foto kaydedilmedi'; end if;
  perform public.gorev_geri_al(g);
  if (select yapildi_foto from public.tasks where id = g) is not null then raise exception 'T27 geri alınca foto kalmış'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ declare g uuid := (select id from public.tasks where baslik = 'Ahırı temizle (foto)'); begin
  begin update public.tasks set yapildi_foto = 'x' where id = g; raise exception 'T27 foto doğrudan değişti'; exception when raise_exception then if sqlerrm not like 'Görevin durumu%' then raise; end if; end;
  update public.farm_settings set gorev_foto = 'istege' where farm_id = '10000000-0000-0000-0000-000000000001';
  perform public.gorev_tamamla(g);
  insert into _sonuc values (27, 'Gelişmiş ayar: görev/fotoğraf ayarını yalnız yönetici değiştirir; zorunlu fotoğraf ve fotoğraf klasörü denetlenir', 'geçti');
end $$;

-- 28: hayvan bazlı süt – personel ineğin sabah/akşam ölçümünü girer ve düzeltir (upsert), "ölçülmedi" boş litreyle tutulur; ileri tarih ve başka işletme reddedilir
select pg_temp.olarak('00000000-0000-0000-0000-0000000000b1');
do $$ declare a uuid := (select id from public.animals where farm_id = '10000000-0000-0000-0000-000000000001' order by kupe limit 1); begin
  insert into public.cow_milk_records (farm_id, animal_id, tarih, sagim, litre) values ('10000000-0000-0000-0000-000000000001', a, public.bugun_tr(), 'sabah', 12.5)
    on conflict (animal_id, tarih, sagim) do update set litre = excluded.litre;
  insert into public.cow_milk_records (farm_id, animal_id, tarih, sagim, litre) values ('10000000-0000-0000-0000-000000000001', a, public.bugun_tr(), 'sabah', 13)
    on conflict (animal_id, tarih, sagim) do update set litre = excluded.litre;
  if (select count(*) from public.cow_milk_records where animal_id = a and tarih = public.bugun_tr()) <> 1 then raise exception 'T28 çift kayıt'; end if;
  if (select litre from public.cow_milk_records where animal_id = a and tarih = public.bugun_tr() and sagim = 'sabah') <> 13 then raise exception 'T28 düzeltilmedi'; end if;
  update public.cow_milk_records set litre = null where animal_id = a and tarih = public.bugun_tr() and sagim = 'sabah';
  begin insert into public.cow_milk_records (farm_id, animal_id, tarih, sagim, litre) values ('10000000-0000-0000-0000-000000000001', a, public.bugun_tr() + 1, 'aksam', 10);
    raise exception 'T28 ileri tarih kabul edildi'; exception when check_violation then null; end;
  begin insert into public.cow_milk_records (farm_id, animal_id, tarih, sagim, litre) values ('10000000-0000-0000-0000-000000000001', a, public.bugun_tr(), 'aksam', -1);
    raise exception 'T28 eksi litre kabul edildi'; exception when check_violation then null; end;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000c1');
do $$ begin
  if (select count(*) from public.cow_milk_records) > 0 then raise exception 'T28 başka işletme ölçümleri gördü'; end if;
  begin insert into public.cow_milk_records (farm_id, animal_id, tarih, sagim, litre)
    select '10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000'::uuid, public.bugun_tr(), 'aksam', 5;
    raise exception 'T28 başka işletmeye yazdı'; exception when insufficient_privilege or check_violation then null; end;  -- 48. dosyadan beri hayvan denetimi önce reddeder
  insert into _sonuc values (28, 'Hayvan bazlı süt: personel ölçüm girer/düzeltir, ölçülmedi boş tutulur; ileri tarih, eksi litre ve başka işletme reddedilir', 'geçti');
end $$;

-- 29: panel düzeni – her kullanıcı yalnız kendi düzenini yazar/okur; düzen nesne olmalı
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  insert into public.user_preferences (user_id, panel_duzen) values (auth.uid(), '{"masa":{"kolonlar":[["hava"],[],["rakamlar"]],"gizli":["inek"]}}')
    on conflict (user_id) do update set panel_duzen = excluded.panel_duzen;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000b1');
do $$ declare n int; begin
  insert into public.user_preferences (user_id, panel_duzen) values (auth.uid(), '{"tel":{"kolonlar":[["isler"]],"gizli":[]}}')
    on conflict (user_id) do update set panel_duzen = excluded.panel_duzen;
  if (select count(*) from public.user_preferences) <> 1 then raise exception 'T29 başkasının düzenini gördü'; end if;
  update public.user_preferences set panel_duzen = '{}' where user_id = '00000000-0000-0000-0000-0000000000a1';
  get diagnostics n = row_count; if n > 0 then raise exception 'T29 başkasının düzenini değiştirdi'; end if;
  begin insert into public.user_preferences (user_id, panel_duzen) values ('00000000-0000-0000-0000-0000000000a1', '{}');
    raise exception 'T29 başkası adına satır ekledi'; exception when insufficient_privilege or unique_violation then null; end;
  begin update public.user_preferences set panel_duzen = '[1,2]' where user_id = auth.uid(); raise exception 'T29 dizi kabul edildi'; exception when check_violation then null; end;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  if (select panel_duzen->'masa'->'gizli'->>0 from public.user_preferences where user_id = auth.uid()) <> 'inek' then raise exception 'T29 düzen bozuldu'; end if;
  insert into _sonuc values (29, 'Panel düzeni: kullanıcı yalnız kendi düzenini okur/yazar; geçersiz biçim reddedilir', 'geçti');
end $$;

-- 30: aşı – sahip aşı türü tanımlar, personel tanımlayamaz; personel aşı kaydı girer/düzeltir ama silemez; sonraki tarih aşıdan sonra olmalı; başka işletme göremez/yazamaz
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  insert into public.vaccine_types (farm_id, ad, tekrar_gun, hatirlatma_gun, kimlere) values ('10000000-0000-0000-0000-000000000001', 'Şap', 180, 14, 'hepsi');
  begin insert into public.vaccine_types (farm_id, ad) values ('10000000-0000-0000-0000-000000000001', 'Şap'); raise exception 'T30 aynı ad iki kez'; exception when unique_violation then null; end;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000b1');
do $$ declare a uuid := (select id from public.animals where farm_id = '10000000-0000-0000-0000-000000000001' order by kupe limit 1);
  t uuid := (select id from public.vaccine_types where ad = 'Şap'); v uuid; n int; begin
  if t is null then raise exception 'T30 personel aşı listesini göremedi'; end if;
  begin insert into public.vaccine_types (farm_id, ad) values ('10000000-0000-0000-0000-000000000001', 'Brusella'); raise exception 'T30 personel aşı türü ekledi'; exception when insufficient_privilege then null; end;
  update public.vaccine_types set tekrar_gun = 1 where id = t; get diagnostics n = row_count; if n > 0 then raise exception 'T30 personel aşı türünü değiştirdi'; end if;
  insert into public.vaccinations (farm_id, animal_id, vaccine_type_id, asi_adi, tarih, sonraki_tarih, lot) values ('10000000-0000-0000-0000-000000000001', a, t, 'Şap', public.bugun_tr(), public.bugun_tr() + 180, 'L1') returning id into v;
  update public.vaccinations set lot = 'L2' where id = v; get diagnostics n = row_count; if n <> 1 then raise exception 'T30 personel düzeltemedi'; end if;
  delete from public.vaccinations where id = v; get diagnostics n = row_count; if n > 0 then raise exception 'T30 personel sildi'; end if;
  begin insert into public.vaccinations (farm_id, animal_id, asi_adi, tarih, sonraki_tarih) values ('10000000-0000-0000-0000-000000000001', a, 'Şap', public.bugun_tr(), public.bugun_tr());
    raise exception 'T30 sonraki tarih = aşı tarihi kabul edildi'; exception when check_violation then null; end;
  begin insert into public.vaccinations (farm_id, animal_id, asi_adi, tarih) values ('10000000-0000-0000-0000-000000000001', a, 'Şap', public.bugun_tr() + 1);
    raise exception 'T30 ileri tarih kabul edildi'; exception when check_violation then null; end;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000c1');
do $$ begin
  if (select count(*) from public.vaccinations) + (select count(*) from public.vaccine_types) > 0 then raise exception 'T30 başka işletmenin aşılarını gördü'; end if;
  begin insert into public.vaccinations (farm_id, animal_id, asi_adi, tarih) select '10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000'::uuid, 'X', public.bugun_tr();
    raise exception 'T30 başka işletmeye yazdı'; exception when insufficient_privilege or check_violation then null; end;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ declare n int; begin
  if (select lot from public.vaccinations where asi_adi = 'Şap' and farm_id = '10000000-0000-0000-0000-000000000001' order by created_at desc limit 1) <> 'L2' then raise exception 'T30 kayıt yok'; end if;
  delete from public.vaccinations where farm_id = '10000000-0000-0000-0000-000000000001'; get diagnostics n = row_count; if n < 1 then raise exception 'T30 sahip silemedi'; end if;
  if not exists (select 1 from public.audit_log where tablo = 'vaccinations' and islem = 'DELETE') then raise exception 'T30 denetim kaydı yok'; end if;
  insert into _sonuc values (30, 'Aşı: tür listesini yalnız sahip/yönetici değiştirir; personel aşı girer/düzeltir, silemez; tarih kuralları; başka işletme göremez', 'geçti');
end $$;

-- 31: sağım sırası – yalnız sahip/yönetici değiştirir; liste (dizi) olmalı
select pg_temp.olarak('00000000-0000-0000-0000-0000000000b1');
do $$ declare n int; begin
  update public.farm_settings set sagim_sirasi = '["x"]' where farm_id = '10000000-0000-0000-0000-000000000001';
  get diagnostics n = row_count; if n > 0 then raise exception 'T31 personel sağım sırasını değiştirdi'; end if;
  if (select sagim_sirasi from public.farm_settings where farm_id = '10000000-0000-0000-0000-000000000001') is null then raise exception 'T31 personel sırayı okuyamadı'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ declare n int; begin
  update public.farm_settings set sagim_sirasi = '["a","b"]' where farm_id = '10000000-0000-0000-0000-000000000001';
  get diagnostics n = row_count; if n <> 1 then raise exception 'T31 sahip kaydedemedi'; end if;
  begin update public.farm_settings set sagim_sirasi = '{"a":1}' where farm_id = '10000000-0000-0000-0000-000000000001'; raise exception 'T31 nesne kabul edildi'; exception when check_violation then null; end;
  insert into _sonuc values (31, 'Sağım sırası: yalnız sahip/yönetici değiştirir, personel okur; liste biçimi denetlenir', 'geçti');
end $$;

-- 32: soy bağlantıları – anne dişi, baba erkek, aynı işletmeden ve yavrudan önce doğmuş olmalı
reset role;
select set_config('test.baska_hayvan', (select id::text from public.animals where kupe = 'TR-T2'), true);
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ declare anne uuid := (select id from public.animals where kupe = 'TR-T1'); baba uuid; yavru uuid; begin
  insert into public.animals (farm_id, kupe, cinsiyet, dogum_tarihi) values ('10000000-0000-0000-0000-000000000001', 'TR-BOGA', 'E', '2020-01-01') returning id into baba;
  insert into public.animals (farm_id, kupe, cinsiyet, dogum_tarihi, anne_id, baba_id) values ('10000000-0000-0000-0000-000000000001', 'TR-YAVRU', 'D', '2024-03-01', anne, baba) returning id into yavru;
  begin update public.animals set anne_id = yavru where id = anne; raise exception 'T32 torun anne yapıldı (döngü)'; exception when check_violation then null; end;
  begin update public.animals set baba_id = anne where id = yavru; raise exception 'T32 dişi baba yapıldı'; exception when check_violation then null; end;
  begin update public.animals set anne_id = baba where id = yavru; raise exception 'T32 erkek anne yapıldı'; exception when check_violation then null; end;
  begin update public.animals set baba_id = current_setting('test.baska_hayvan')::uuid where id = yavru; raise exception 'T32 başka işletmenin hayvanı baba yapıldı'; exception when check_violation then null; end;
  insert into _sonuc values (32, 'Soy: anne dişi, baba erkek, aynı işletmeden ve yavrudan önce doğmuş olmalı (döngü engellenir)', 'geçti');
end $$;

-- 33: doğum ertelemesi – personel "henüz doğmadı" kaydı girebilir; ikiz yavru anne bağlantısıyla eklenir
select pg_temp.olarak('00000000-0000-0000-0000-0000000000b1');
do $$ declare anne uuid := (select id from public.animals where kupe = 'TR-T1'); n int; begin
  insert into public.breeding_events (farm_id, animal_id, olay, tarih, sonuc) values ('10000000-0000-0000-0000-000000000001', anne, 'dogum_erteleme', public.bugun_tr(), '2');
  insert into public.breeding_events (farm_id, animal_id, olay, tarih, sonuc, notlar) values ('10000000-0000-0000-0000-000000000001', anne, 'dogum', public.bugun_tr(), null, 'İkiz');
  insert into public.animals (farm_id, kupe, kupe_gecici, cinsiyet, dogum_tarihi, anne_id) values
    ('10000000-0000-0000-0000-000000000001', 'GEÇİCİ-T1-1', true, 'D', public.bugun_tr(), anne),
    ('10000000-0000-0000-0000-000000000001', 'GEÇİCİ-T1-2', true, 'E', public.bugun_tr(), anne);
  insert into public.animals (farm_id, kupe, kupe_gecici, cinsiyet, dogum_tarihi, anne_id, yasam, cikis_tarihi, cikis_nedeni) values
    ('10000000-0000-0000-0000-000000000001', 'GEÇİCİ-T1-3', true, 'E', public.bugun_tr(), anne, 'Öldü', public.bugun_tr(), 'Ölü doğum');
  select count(*) into n from public.animals where anne_id = anne and kupe like 'GEÇİCİ-T1-%'; if n <> 3 then raise exception 'T33 yavrular eklenmedi (%)', n; end if;
  insert into _sonuc values (33, 'Doğum: "henüz doğmadı" ertelemesi, ikiz ve ölü yavru kaydı (personel)', 'geçti');
end $$;

-- 34: gelir-gider – yalnız sahip/yönetici görür ve yazar; tutar pozitif; başka işletmenin hayvanı bağlanamaz; işlem geçmişine yazılır
select pg_temp.olarak('00000000-0000-0000-0000-0000000000b1');
do $$ declare n int; begin
  begin insert into public.finance_entries (farm_id, tarih, tur, kategori, tutar) values ('10000000-0000-0000-0000-000000000001', public.bugun_tr(), 'gider', 'İşçilik', 100);
    raise exception 'T34 personel gelir-gider yazdı'; exception when insufficient_privilege then null; end;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ declare n int; begin
  insert into public.finance_entries (farm_id, tarih, tur, kategori, tutar, animal_id) values ('10000000-0000-0000-0000-000000000001', public.bugun_tr(), 'gider', 'Veteriner/ilaç', 750, (select id from public.animals where kupe = 'TR-T1'));
  begin insert into public.finance_entries (farm_id, tarih, tur, kategori, tutar) values ('10000000-0000-0000-0000-000000000001', public.bugun_tr(), 'gelir', 'Gübre', 0); raise exception 'T34 sıfır tutar kabul edildi'; exception when check_violation then null; end;
  begin insert into public.finance_entries (farm_id, tarih, tur, kategori, tutar, animal_id) values ('10000000-0000-0000-0000-000000000001', public.bugun_tr(), 'gelir', 'Diğer', 5, current_setting('test.baska_hayvan')::uuid);
    raise exception 'T34 başka işletmenin hayvanı bağlandı'; exception when check_violation then null; end;
  update public.animals set alis_fiyati = 45000, cikis_tutari = 60000 where kupe = 'TR-T1';
  begin update public.animals set alis_fiyati = -1 where kupe = 'TR-T1'; raise exception 'T34 eksi alış fiyatı'; exception when check_violation then null; end;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000b1');
do $$ declare n int; begin
  select count(*) into n from public.finance_entries; if n <> 0 then raise exception 'T34 personel gelir-gideri gördü'; end if;
end $$;
reset role;
do $$ begin
  if not exists (select 1 from public.audit_log where tablo = 'finance_entries' and islem = 'INSERT') then raise exception 'T34 işlem geçmişine yazılmadı'; end if;
  insert into _sonuc values (34, 'Gelir-gider: yalnız sahip/yönetici; tutar pozitif; başka işletmenin hayvanı bağlanamaz; işlem geçmişi', 'geçti');
end $$;

-- 35: kişisel görünüm – her kullanıcı kendi temasını yazar; başkasınınkini göremez/değiştiremez; panel düzeni bozulmaz; biçim nesne olmalı
select pg_temp.olarak('00000000-0000-0000-0000-0000000000b1');
do $$ declare n int; begin
  insert into public.user_preferences (user_id, gorunum) values (auth.uid(), '{"skin":"gece","gebelikGorunum":"donem"}')
    on conflict (user_id) do update set gorunum = excluded.gorunum;
  if (select count(*) from public.user_preferences where gorunum is not null and user_id <> auth.uid()) <> 0 then raise exception 'T35 başkasının görünümünü gördü'; end if;
  update public.user_preferences set gorunum = '{"skin":"klasik"}' where user_id = '00000000-0000-0000-0000-0000000000a1';
  get diagnostics n = row_count; if n > 0 then raise exception 'T35 başkasının görünümünü değiştirdi'; end if;
  begin update public.user_preferences set gorunum = '"gece"' where user_id = auth.uid(); raise exception 'T35 metin kabul edildi'; exception when check_violation then null; end;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  insert into public.user_preferences (user_id, gorunum) values (auth.uid(), '{"skin":"vadi"}') on conflict (user_id) do update set gorunum = excluded.gorunum;
  if (select gorunum->>'skin' from public.user_preferences where user_id = auth.uid()) <> 'vadi' then raise exception 'T35 kendi görünümü yazılmadı'; end if;
  if (select panel_duzen->'masa'->'gizli'->>0 from public.user_preferences where user_id = auth.uid()) <> 'inek' then raise exception 'T35 panel düzeni bozuldu'; end if;
  insert into _sonuc values (35, 'Kişisel görünüm: kullanıcı yalnız kendi temasını okur/yazar; panel düzenine dokunmaz; geçersiz biçim reddedilir', 'geçti');
end $$;

-- 13: giriş yapmamış (anon) hiçbir veriye erişemez
reset role;
select set_config('request.jwt.claims', '', true), set_config('request.jwt.claim.sub', '', true), set_config('role', 'anon', true);
do $$ begin
  begin perform count(*) from public.animals; raise exception 'T13 anon tabloyu okudu'; exception when insufficient_privilege then null; end;
  begin perform public.ben_buradayim(); raise exception 'T13 anon sinyal gönderdi'; exception when insufficient_privilege then null; end;
  begin perform public.isletme_olustur('Anon Çiftliği'); raise exception 'T13 anon işletme kurdu'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (13, 'Giriş yapmamış kullanıcı hiçbir tabloyu okuyamaz', 'geçti');
end $$;

-- 14: denetim kaydı
reset role;
do $$ begin
  if (select count(*) from public.audit_log where tablo = 'milk_days' and islem = 'INSERT') < 2 then raise exception 'T14 denetim kaydı yazılmadı'; end if;
  insert into _sonuc values (14, 'Değişiklikler denetim kaydına yazılır', 'geçti');
end $$;

-- 36–38: örnek verilerin temizlenmesi (Sürüm 3.52)
reset role;
insert into public.animals (id, farm_id, kupe, cinsiyet, dogum_tarihi, is_demo) values ('d0000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-000000000001', 'TR-DEMO', 'D', '2020-01-01', true);
insert into public.animals (farm_id, kupe, cinsiyet, dogum_tarihi, anne_id) values ('10000000-0000-0000-0000-000000000001', 'TR-GERCEK-YAVRU', 'D', '2025-01-01', 'd0000000-0000-0000-0000-0000000000a1');
insert into public.feeds (id, farm_id, ad, grup, is_demo) values ('d0000000-0000-0000-0000-0000000000f1', '10000000-0000-0000-0000-000000000001', 'Örnek yem', 'Süt yemi', true);
insert into public.stock_movements (farm_id, feed_id, tarih, tur, kg, torba_adet, torba_fiyat, tedarikci) values ('10000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-0000000000f1', '2026-03-05', 'alim', 500, 10, 650, 'Kooperatif');
insert into public.coop_ledger (farm_id, tarih, tur, aciklama, tutar, is_demo) values ('10000000-0000-0000-0000-000000000001', '2026-04-20', 'tahsil', 'Örnek tahsilat', -1000, true);
insert into public.coop_month_close (farm_id, ay, devreden, ay_net, para, kapanis) values ('10000000-0000-0000-0000-000000000001', '2026-04-01', 0, 0, 0, 0) on conflict do nothing;
insert into public.tasks (farm_id, baslik, animal_id) values ('10000000-0000-0000-0000-000000000001', 'Örnek hayvana görev', 'd0000000-0000-0000-0000-0000000000a1');
select pg_temp.olarak('00000000-0000-0000-0000-0000000000b1');
do $$ begin
  begin perform public.ornek_veri_temizle('10000000-0000-0000-0000-000000000001', false, true); raise exception 'T36 personel temizleyebildi';
  exception when insufficient_privilege then null; end;
  insert into _sonuc values (36, 'Örnek verileri yalnız işletme sahibi temizler', 'geçti');
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ declare v jsonb; n_cari int; n_hay int; n_uye int; n_den int; begin
  v := public.ornek_veri_temizle('10000000-0000-0000-0000-000000000001', false, false);
  n_cari := (select count(*) from public.coop_ledger) - 2; n_hay := (select count(*) from public.animals) - 1; n_uye := (select count(*) from public.farm_members where farm_id = '10000000-0000-0000-0000-000000000001');
  if (v->>'hayvan')::int <> 1 or (v->>'yem')::int <> 1 or (v->>'yem_hareket')::int <> 1 or (v->>'cari')::int <> 2 or (v->>'gorev')::int <> 1 then raise exception 'T37 önizleme yanlış: %', v; end if;
  if not exists (select 1 from public.animals where kupe = 'TR-DEMO') then raise exception 'T37 önizleme sildi'; end if;
  v := public.ornek_veri_temizle('10000000-0000-0000-0000-000000000001', false, true);
  if exists (select 1 from public.animals where is_demo) or exists (select 1 from public.coop_ledger where is_demo) or exists (select 1 from public.feeds where is_demo)
    or exists (select 1 from public.coop_ledger where aciklama like '%Örnek yem%') or exists (select 1 from public.tasks where baslik = 'Örnek hayvana görev') then raise exception 'T37 örnek kayıt kaldı'; end if;
  if (select anne_id from public.animals where kupe = 'TR-GERCEK-YAVRU') is not null or (select count(*) from public.animals) <> n_hay then raise exception 'T37 gerçek hayvan bozuldu'; end if;
  if (select count(*) from public.coop_ledger) <> n_cari then raise exception 'T37 gerçek cari silindi'; end if;
  insert into _sonuc values (37, 'Yalnız örnek kayıtlar ve onlara bağlı kayıtlar silinir; önizleme silmez; kapalı ay engellemez', 'geçti');
  n_den := (select count(*) from public.audit_log where farm_id = '10000000-0000-0000-0000-000000000001');
  v := public.ornek_veri_temizle('10000000-0000-0000-0000-000000000001', true, true);
  if exists (select 1 from public.animals) or exists (select 1 from public.coop_ledger) or exists (select 1 from public.coop_month_close) or exists (select 1 from public.tasks) then raise exception 'T38 kayıt kaldı'; end if;
  -- 48. dosyadan beri eski denetim kayıtları silinmez; temizlik yalnız tek özet satırı ekler
  if (select count(*) from public.audit_log where farm_id = '10000000-0000-0000-0000-000000000001') <> n_den + 1
     or (select count(*) from public.audit_log where farm_id = '10000000-0000-0000-0000-000000000001' and tablo = 'ornek_veri_temizle' and yeni->>'kapsam' = 'tum_kayitlar') <> 1
    then raise exception 'T38 denetim kayıtları korunmalı, tek özet satırı eklenmeli'; end if;
  if (select count(*) from public.farm_members where farm_id = '10000000-0000-0000-0000-000000000001') <> n_uye then raise exception 'T38 kullanıcılar silindi'; end if;
  insert into _sonuc values (38, 'Tüm kayıtlar silinir; işletme, kullanıcılar ve eski denetim kayıtları kalır; tek özet satırı eklenir', 'geçti');
end $$;
reset role;
do $$ begin
  if (select count(*) from public.animals where farm_id = '20000000-0000-0000-0000-000000000002') <> 1 then raise exception 'T38 başka işletmenin kaydı silindi'; end if;
end $$;

-- 39: tartım (Sürüm 3.57)
reset role;
insert into public.animals (id, farm_id, kupe, cinsiyet, dogum_tarihi, amac) values ('e0000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-000000000001', 'TR-BESI', 'E', '2025-01-01', 'Besi');
select pg_temp.olarak('00000000-0000-0000-0000-0000000000b1');
do $$ declare v_id uuid; begin
  insert into public.weighings (farm_id, animal_id, tarih, kg) values ('10000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-0000000000a1', current_date - 30, 300);
  insert into public.weighings (farm_id, animal_id, tarih, kg) values ('10000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-0000000000a1', current_date, 340)
    on conflict (animal_id, tarih) do update set kg = excluded.kg;
  insert into public.weighings (farm_id, animal_id, tarih, kg, yontem) values ('10000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-0000000000a1', current_date, 345, 'serit')
    on conflict (animal_id, tarih) do update set kg = excluded.kg, yontem = excluded.yontem;
  if (select count(*) from public.weighings) <> 2 or (select kg from public.weighings where tarih = current_date) <> 345 then raise exception 'T39 aynı gün güncellenmedi'; end if;
  begin insert into public.weighings (farm_id, animal_id, tarih, kg) values ('10000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-0000000000a1', current_date - 1, 0); raise exception 'T39 0 kg kabul edildi'; exception when check_violation then null; end;
  begin insert into public.weighings (farm_id, animal_id, tarih, kg) values ('10000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-0000000000a1', current_date + 2, 300); raise exception 'T39 ileri tarih kabul edildi'; exception when check_violation then null; end;
  begin insert into public.weighings (farm_id, animal_id, tarih, kg) values ('20000000-0000-0000-0000-000000000002', 'e0000000-0000-0000-0000-0000000000a1', current_date - 2, 300); raise exception 'T39 başka işletmeye yazdı'; exception when insufficient_privilege or check_violation then null; end;
  select id into v_id from public.weighings where tarih = current_date;
  delete from public.weighings where id = v_id;
  if not exists (select 1 from public.weighings where id = v_id) then null; end if;
end $$;
reset role;
do $$ begin if (select count(*) from public.weighings) <> 2 then raise exception 'T39 personel tartım sildi'; end if; end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000c1');
do $$ begin if exists (select 1 from public.weighings) then raise exception 'T39 başka işletme tartımı gördü'; end if; end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  delete from public.weighings where tarih = current_date;
  if (select count(*) from public.weighings) <> 1 then raise exception 'T39 sahip silemedi'; end if;
  insert into _sonuc values (39, 'Tartım: personel girer/düzeltir (aynı gün tek kayıt), silemez; sahip siler; kg ve tarih denetimi; başka işletme göremez', 'geçti');
end $$;

-- 40: abonelik – yeni işletmeye 60 gün deneme; kullanıcı aboneliği değiştiremez; platform ekranları kapalı
reset role;
insert into auth.users (id, email, email_confirmed_at) values ('00000000-0000-0000-0000-0000000000e1', 'test-abone@agrovia.test', now());
select pg_temp.olarak('00000000-0000-0000-0000-0000000000e1');
do $$ declare v_farm uuid; v jsonb; begin
  v_farm := public.isletme_olustur('Yeni Çiftlik');
  v := public.abonelik_bilgisi(v_farm);
  if v->>'durum' <> 'deneme' or (v->>'yazma')::boolean is not true or (v->>'bitis')::timestamptz < now() + interval '59 days' then raise exception 'T40 deneme açılmadı: %', v; end if;
  begin update public.subscriptions set durum = 'aktif', bitis = now() + interval '10 years' where farm_id = v_farm; exception when insufficient_privilege then null; end;
  if (select durum from public.subscriptions where farm_id = v_farm) <> 'deneme' then raise exception 'T40 kullanıcı aboneliğini değiştirdi'; end if;
  begin perform public.abonelik_bilgisi('10000000-0000-0000-0000-000000000001'); raise exception 'T40 başka işletmenin aboneliğini okudu'; exception when insufficient_privilege then null; end;
  begin perform * from public.platform_isletmeler(); raise exception 'T40 platform listesi açıldı'; exception when insufficient_privilege then null; end;
  begin perform public.platform_abonelik_guncelle(v_farm, 'kurucu', 'aktif', null); raise exception 'T40 kendini kurucu yaptı'; exception when insufficient_privilege then null; end;
  begin perform public.platform_kurucu_ayarla('test-abone@agrovia.test'); raise exception 'T40 kurucu fonksiyonu çağrıldı'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (40, 'Abonelik: yeni işletmeye 60 gün deneme; kullanıcı aboneliğini değiştiremez; platform ekranları ve kurucu ataması kapalı', 'geçti');
end $$;

-- 41: paket sınırları ve salt okunur
reset role;
update public.subscriptions set plan_kod = 'kucuk', durum = 'aktif', bitis = now() + interval '1 month' where farm_id = '10000000-0000-0000-0000-000000000001';
insert into public.animals (farm_id, kupe, cinsiyet, dogum_tarihi) select '10000000-0000-0000-0000-000000000001', 'TR-S' || g, 'D', '2022-01-01' from generate_series(1, 49) g;
insert into public.animals (farm_id, kupe, cinsiyet, dogum_tarihi, is_demo) values ('10000000-0000-0000-0000-000000000001', 'TR-ORNEK-X', 'D', '2022-01-01', true);
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ declare e record; begin
  begin insert into public.animals (farm_id, kupe, cinsiyet, dogum_tarihi) values ('10000000-0000-0000-0000-000000000001', 'TR-S51', 'D', '2022-01-01'); raise exception 'T41 51. hayvan eklendi';
  exception when raise_exception then if sqlerrm not like '%hayvan sınırı%' then raise; end if; end;
  update public.animals set yasam = 'Satıldı', cikis_tarihi = current_date where kupe = 'TR-S1';
  insert into public.animals (farm_id, kupe, cinsiyet, dogum_tarihi) values ('10000000-0000-0000-0000-000000000001', 'TR-S51', 'D', '2022-01-01');
  begin update public.animals set yasam = 'Aktif', cikis_tarihi = null where kupe = 'TR-S1'; raise exception 'T41 arşivden geri alma sınırı aştı';
  exception when raise_exception then if sqlerrm not like '%hayvan sınırı%' then raise; end if; end;
end $$;
reset role;
do $$ begin
  insert into public.farm_members (farm_id, user_id, rol) values ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000e1', 'personel'); -- Küçük: 3 kullanıcı (5.31)
  begin insert into public.farm_members (farm_id, user_id, rol) values ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000c1', 'personel'); raise exception 'T41 4. kullanıcı eklendi';
  exception when raise_exception then if sqlerrm not like '%kullanıcı sınırı%' then raise; end if; end;
end $$;
delete from public.farm_members where farm_id = '10000000-0000-0000-0000-000000000001' and user_id = '00000000-0000-0000-0000-0000000000e1';
update public.subscriptions set bitis = now() - interval '3 days' where farm_id = '10000000-0000-0000-0000-000000000001';
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  if (public.abonelik_bilgisi('10000000-0000-0000-0000-000000000001'))->>'durum' <> 'gecikmede' then raise exception 'T41 ek süre yok'; end if;
  insert into public.milk_days (farm_id, tarih, toplam_l) values ('10000000-0000-0000-0000-000000000001', current_date - 40, 100);
end $$;
reset role;
update public.subscriptions set bitis = now() - interval '8 days' where farm_id = '10000000-0000-0000-0000-000000000001';
select pg_temp.olarak('00000000-0000-0000-0000-0000000000b1');
do $$ begin
  if (public.abonelik_bilgisi('10000000-0000-0000-0000-000000000001'))->>'yazma' <> 'false' then raise exception 'T41 salt okunur olmadı'; end if;
  begin insert into public.milk_days (farm_id, tarih, toplam_l) values ('10000000-0000-0000-0000-000000000001', current_date - 41, 100); raise exception 'T41 salt okunurda yazdı';
  exception when raise_exception then if sqlerrm not like '%salt okunur%' then raise; end if; end;
  begin update public.weighings set kg = 1 where true; raise exception 'T41 salt okunurda güncelledi';
  exception when raise_exception then if sqlerrm not like '%salt okunur%' then raise; end if; end;
  if (select count(*) from public.animals where farm_id = '10000000-0000-0000-0000-000000000001') < 30 then raise exception 'T41 salt okunurda okunamadı'; end if;
  insert into _sonuc values (41, 'Paket sınırı: hayvan (örnekler hariç, arşivden geri alma dahil) ve kullanıcı; bitişten sonra 7 gün ek süre, sonra salt okunur (okunur, yazılamaz)', 'geçti');
end $$;

-- 42: platform yöneticisi
reset role;
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-0000000000c1');
select pg_temp.olarak('00000000-0000-0000-0000-0000000000c1');
do $$ declare n int; begin
  select count(*) into n from public.platform_isletmeler() where farm_id = '10000000-0000-0000-0000-000000000001' and durum = 'sona_erdi' and hayvan = 50;
  if n <> 1 then raise exception 'T42 platform listesi yanlış'; end if;
  if exists (select 1 from public.animals where farm_id = '10000000-0000-0000-0000-000000000001') then raise exception 'T42 platform yöneticisi işletme verisini gördü'; end if;
  perform public.platform_abonelik_guncelle('10000000-0000-0000-0000-000000000001', 'orta', 'aktif', now() + interval '1 year', 'yillik', 'Havale', 12000, 'Ödeme alındı');
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  if (public.abonelik_bilgisi('10000000-0000-0000-0000-000000000001'))->>'durum' <> 'aktif' then raise exception 'T42 abonelik açılmadı'; end if;
  insert into public.milk_days (farm_id, tarih, toplam_l) values ('10000000-0000-0000-0000-000000000001', current_date - 42, 100);
  if not exists (select 1 from public.subscription_events where farm_id = '10000000-0000-0000-0000-000000000001' and tutar = 12000) then raise exception 'T42 ödeme geçmişi yok'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000b1');
do $$ begin
  if exists (select 1 from public.subscription_events) then raise exception 'T42 personel ödeme geçmişini gördü'; end if;
  insert into _sonuc values (42, 'Platform yöneticisi: işletme listesi (işletme verisi görmez), aboneliği açar/uzatır; ödeme geçmişini yalnız sahip görür', 'geçti');
end $$;
reset role;

-- 43: profil fotoğrafı (Sürüm 3.60)
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  insert into public.user_preferences (user_id, profil_foto) values ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a1/1.jpg')
    on conflict (user_id) do update set profil_foto = excluded.profil_foto;
  begin update public.user_preferences set profil_foto = '00000000-0000-0000-0000-0000000000b1/1.jpg' where user_id = auth.uid(); raise exception 'T43 başkasının klasörü kabul edildi';
  exception when check_violation then null; end;
  if public.profil_foto_gorebilir('../etc/passwd') then raise exception 'T43 geçersiz yol'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000b1');
do $$ begin
  if not public.profil_foto_gorebilir('00000000-0000-0000-0000-0000000000a1/1.jpg') then raise exception 'T43 aynı işletmedeki kullanıcı göremedi'; end if;
  if (select foto from public.uye_listesi('10000000-0000-0000-0000-000000000001') where user_id = '00000000-0000-0000-0000-0000000000a1') is distinct from '00000000-0000-0000-0000-0000000000a1/1.jpg' then raise exception 'T43 üye listesinde fotoğraf yok'; end if;
  if exists (select 1 from public.user_preferences where user_id = '00000000-0000-0000-0000-0000000000a1') then raise exception 'T43 başkasının tercihleri okundu'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000c1');
do $$ begin
  if public.profil_foto_gorebilir('00000000-0000-0000-0000-0000000000a1/1.jpg') then raise exception 'T43 başka işletme gördü'; end if;
  if not public.profil_foto_gorebilir('00000000-0000-0000-0000-0000000000c1/2.jpg') then raise exception 'T43 kendi fotoğrafını göremedi'; end if;
  insert into _sonuc values (43, 'Profil fotoğrafı: kullanıcı yalnız kendi klasörüne yazar; aynı işletmedekiler görür, başka işletme göremez; üye listesinde fotoğraf yolu', 'geçti');
end $$;
reset role;

-- 44: kullanıcıyı işletmeden çıkarma (Sürüm 3.63)
create temp table _sil (ad text, id uuid);
grant all on _sil to authenticated;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ declare y uuid; p uuid; begin
  y := public.personel_ac('10000000-0000-0000-0000-000000000001', 'sil.yonetici', 'Sil Yönetici', 'yonetici', 'Gecici123');
  p := public.personel_ac('10000000-0000-0000-0000-000000000001', 'sil.personel', 'Sil Personel', 'personel', 'Gecici123');
  insert into _sil values ('y', y), ('p', p);
  insert into public.tasks (farm_id, baslik, atanan) values ('10000000-0000-0000-0000-000000000001', 'Silme görevi', p);
end $$;
reset role;
insert into auth.sessions (user_id) select id from _sil;
select pg_temp.olarak((select id from _sil where ad = 'y'));
do $$ declare y uuid := (select id from _sil where ad = 'y'); p uuid := (select id from _sil where ad = 'p'); begin
  if (select count(*) from public.personel_listesi('10000000-0000-0000-0000-000000000001')) < 3 then raise exception 'T44 yönetici listeyi göremedi'; end if;
  begin perform public.personel_sil('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a1'); raise exception 'T44 sahip çıkarıldı';
  exception when raise_exception then if sqlerrm not like '%sahibi çıkarılamaz%' then raise; end if; end;
  begin perform public.personel_sil('10000000-0000-0000-0000-000000000001', y); raise exception 'T44 kendini çıkardı';
  exception when raise_exception then if sqlerrm not like '%Kendinizi%' then raise; end if; end;
  begin perform public.personel_ac('10000000-0000-0000-0000-000000000001', 'yon.acamaz', 'Olmaz', 'personel', 'Gecici123'); raise exception 'T44 yönetici hesap açtı';
  exception when insufficient_privilege then null; end;
  perform public.personel_sil('10000000-0000-0000-0000-000000000001', p);
  if exists (select 1 from public.tasks where baslik = 'Silme görevi' and atanan is not null) then raise exception 'T44 görev herkese açılmadı'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000b1');
do $$ begin
  begin perform public.personel_sil('10000000-0000-0000-0000-000000000001', (select id from _sil where ad = 'y')); raise exception 'T44 personel kullanıcı çıkardı';
  exception when insufficient_privilege then null; end;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000c1');
do $$ begin
  begin perform public.personel_sil('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000b1'); raise exception 'T44 başka işletme çıkardı';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ declare p uuid := (select id from _sil where ad = 'p'); begin
  if (select banned_until from auth.users where id = p) is distinct from 'infinity'::timestamptz then raise exception 'T44 hesap kapanmadı'; end if;
  if exists (select 1 from auth.sessions where user_id = p) then raise exception 'T44 oturum kapanmadı'; end if;
  if exists (select 1 from public.user_profiles where kullanici_adi = 'sil.personel') then raise exception 'T44 kullanıcı adı boşa çıkmadı'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ declare y uuid := (select id from _sil where ad = 'y'); p uuid := (select id from _sil where ad = 'p'); begin
  if not (select silindi from public.personel_listesi('10000000-0000-0000-0000-000000000001') where user_id = p) then raise exception 'T44 listede silindi işareti yok'; end if;
  if exists (select 1 from public.uye_listesi('10000000-0000-0000-0000-000000000001') where user_id = p) then raise exception 'T44 çıkarılan üye listesinde'; end if;
  begin perform public.personel_durum('10000000-0000-0000-0000-000000000001', p, true); raise exception 'T44 çıkarılan yeniden etkinleşti';
  exception when raise_exception then if sqlerrm not like '%personeli değil%' then raise; end if; end;
  begin update public.farm_members set aktif = true where user_id = p; raise exception 'T44 doğrudan geri açıldı';
  exception when raise_exception then if sqlerrm not like '%yeniden açılamaz%' then raise; end if; end;
  perform public.personel_ac('10000000-0000-0000-0000-000000000001', 'sil.personel', 'Yeni Personel', 'personel', 'Gecici123');
  perform public.personel_sil('10000000-0000-0000-0000-000000000001', y);
  insert into _sonuc values (44, 'Kullanıcıyı işletmeden çıkarma: sahip herkesi, yönetici yalnız personeli; kendini/sahibi çıkaramaz; hesap ve oturum kapanır, kullanıcı adı boşa çıkar, görev herkese açılır; geri açılamaz', 'geçti');
end $$;
reset role;

-- 45: yönetim paneli ve duyurular (Sürüm 3.64)
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  begin perform public.platform_ozet(); raise exception 'T45 yönetici olmayan özeti gördü'; exception when insufficient_privilege then null; end;
  begin perform * from public.platform_duyurular(); raise exception 'T45 yönetici olmayan duyuru listesini gördü'; exception when insufficient_privilege then null; end;
  begin perform public.platform_duyuru_kaydet(null, 'Sahte', 'Sahte duyuru', 'herkes', 'bilgi', null); raise exception 'T45 yönetici olmayan duyuru yazdı'; exception when insufficient_privilege then null; end;
  begin perform * from public.duyurular; raise exception 'T45 duyuru tablosu doğrudan okundu'; exception when insufficient_privilege then null; end;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000c1');
do $$ declare o jsonb; begin
  o := public.platform_ozet();
  if (o->>'isletme')::int < 2 or jsonb_array_length(o->'aylik') <> 12 or (o->>'hayvan') is null then raise exception 'T45 özet yanlış: %', o; end if;
  perform public.platform_duyuru_kaydet(null, 'Herkese', 'Yeni özellik geldi', 'herkes', 'bilgi', null);
  perform public.platform_duyuru_kaydet(null, 'Sahiplere', 'Abonelik hatırlatması', 'sahipler', 'onemli', now() + interval '7 days');
  begin perform public.platform_duyuru_kaydet(null, 'Eski', 'Geçmiş tarih', 'herkes', 'bilgi', now() - interval '1 day'); raise exception 'T45 geçmiş bitiş kabul edildi';
  exception when raise_exception then if sqlerrm not like '%ileride%' then raise; end if; end;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000b1');
do $$ begin
  if (select count(*) from public.duyurularim()) <> 1 or not exists (select 1 from public.duyurularim() where baslik = 'Herkese') then raise exception 'T45 personel hedefi yanlış'; end if;
  perform public.duyuru_okundu_isaretle((select id from public.duyurularim() where baslik = 'Herkese'));
  if exists (select 1 from public.duyurularim()) then raise exception 'T45 okunan duyuru yeniden göründü'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  if (select count(*) from public.duyurularim()) <> 2 then raise exception 'T45 sahip iki duyuruyu görmedi'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000c1');
do $$ begin
  if (select okuyan from public.platform_duyurular() where baslik = 'Herkese') <> 1 then raise exception 'T45 okuyan sayısı yanlış'; end if;
  perform public.platform_duyuru_durum((select id from public.platform_duyurular() where baslik = 'Sahiplere'), false);
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-0000000000a1');
do $$ begin
  if exists (select 1 from public.duyurularim() where baslik = 'Sahiplere') then raise exception 'T45 kaldırılan duyuru göründü'; end if;
  insert into _sonuc values (45, 'Yönetim paneli: özet ve duyuru yazma yalnız platform yöneticisine; duyuru hedefe (herkes/sahipler) gider, okununca kaybolur, kaldırılınca görünmez', 'geçti');
end $$;
reset role;

select no, test, sonuc from _sonuc order by no;
rollback;
