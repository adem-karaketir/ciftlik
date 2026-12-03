-- Agrovia güvenlik (RLS) ve iş kuralı testleri. Tek işlem içinde çalışır ve sonunda geri alınır (veri bırakmaz).
-- Supabase SQL Editor'de veya yerel test veritabanında çalıştırılabilir. Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;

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

-- 13: giriş yapmamış (anon) hiçbir veriye erişemez
reset role;
select set_config('request.jwt.claims', '', true), set_config('request.jwt.claim.sub', '', true), set_config('role', 'anon', true);
do $$ begin
  begin perform count(*) from public.animals; raise exception 'T13 anon tabloyu okudu'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (13, 'Giriş yapmamış kullanıcı hiçbir tabloyu okuyamaz', 'geçti');
end $$;

-- 14: denetim kaydı
reset role;
do $$ begin
  if (select count(*) from public.audit_log where tablo = 'milk_days' and islem = 'INSERT') < 2 then raise exception 'T14 denetim kaydı yazılmadı'; end if;
  insert into _sonuc values (14, 'Değişiklikler denetim kaydına yazılır', 'geçti');
end $$;

select no, test, sonuc from _sonuc order by no;
rollback;
