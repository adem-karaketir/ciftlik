-- Agrovia kooperatif–çiftlik entegrasyonu (20270102000001_kooperatif_4.sql) testleri:
-- tek kooperatif sınırı, bağlı süt modu (karneye kendiliğinden ve tek kez), ayrı tutulan süt uyarısı.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000dd01', 'kurucu@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000dd02', 'mudur@koop-a.test', now()),
  ('00000000-0000-0000-0000-00000000dd03', 'mudur@koop-b.test', now()),
  ('00000000-0000-0000-0000-00000000dd04', 'sahip1@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000dd05', 'personel1@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000dd06', 'sahip2@agrovia.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000dd01');
insert into public.farms (id, ad) values ('d0000000-0000-0000-0000-000000000001', 'Çiftlik 1'), ('d0000000-0000-0000-0000-000000000002', 'Çiftlik 2');
insert into public.farm_members (farm_id, user_id, rol) values
  ('d0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000dd04', 'sahip'),
  ('d0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000dd05', 'personel'),
  ('d0000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000dd06', 'sahip');

create or replace function pg_temp.olarak(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
grant execute on function pg_temp.olarak(uuid) to authenticated, anon;
create temp table _k (ad text primary key, id uuid);
grant all on _k to authenticated;
-- teslimat sayısı (RLS'siz, test için)
create or replace function pg_temp.teslim(p_farm uuid, p_tarih date default null) returns table (n bigint, kg numeric, otomatik bigint)
language sql security definer as $$
  select count(*), coalesce(sum(kabul_kg), 0), count(koop_uye_id) from public.milk_deliveries where farm_id = p_farm and (p_tarih is null or tarih = p_tarih) $$;
grant execute on function pg_temp.teslim(uuid, date) to authenticated;
create or replace function pg_temp.cari_net(p_farm uuid) returns numeric language sql security definer as $$
  select coalesce(sum(tutar), 0) from public.coop_ledger where farm_id = p_farm and tur = 'sut' $$;
grant execute on function pg_temp.cari_net(uuid) to authenticated;

select pg_temp.olarak('00000000-0000-0000-0000-00000000dd01');
insert into _k select 'a', public.platform_kooperatif_kaydet(null, 'A Kooperatifi', 'Konya', '', 'mudur@koop-a.test');
insert into _k select 'b', public.platform_kooperatif_kaydet(null, 'B Kooperatifi', 'Sivas', '', 'mudur@koop-b.test');

select pg_temp.olarak('00000000-0000-0000-0000-00000000dd02');
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) select id, '1', 'Bir Üye' from _k where ad = 'a';
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) select id, '2', 'İki Üye' from _k where ad = 'a';
insert into _k select 'u1', id from public.kooperatif_uyeleri where uye_no = '1';
insert into _k select 'u2', id from public.kooperatif_uyeleri where uye_no = '2';
-- son 5 günün sütü (fiyat henüz yok)
insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg)
  select (select id from _k where ad = 'a'), (select id from _k where ad = 'u1'), current_date - g, 100 + g from generate_series(1, 5) g;
select pg_temp.olarak('00000000-0000-0000-0000-00000000dd03');
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) select id, '7', 'B Üyesi' from _k where ad = 'b';
reset role;
insert into _k select 'ub', id from public.kooperatif_uyeleri where uye_no = '7';
create temp table _kod (uye text primary key, kod text);
grant all on _kod to authenticated;
insert into _kod select uye_no, davet_kodu from public.kooperatif_uyeleri;

-- 1: bağlanınca bağlı mod açık; fiyat yokken karneye fiyatsız yazılır (4.13)
select pg_temp.olarak('00000000-0000-0000-0000-00000000dd04');
do $$ declare r jsonb; begin
  r := public.kooperatif_baglan((select kod from _kod where uye = '1'));
  if not coalesce((r->>'bagli_sut')::boolean, false) then raise exception 'T1 bağlı mod açılmadı: %', r; end if;
  if not (select bagli_sut from public.ciftci_kooperatiflerim('d0000000-0000-0000-0000-000000000001') limit 1) then raise exception 'T1 üyelik listesinde bağlı mod yok'; end if;
  -- Sürüm 4.13: fiyat yokken de teslimat yazılır (tank boşalır), cariye geçmez
  if (select n from pg_temp.teslim('d0000000-0000-0000-0000-000000000001')) <> 5 then raise exception 'T1 fiyatsız gün karneye yazılmadı'; end if;
  if pg_temp.cari_net('d0000000-0000-0000-0000-000000000001') <> 0 then raise exception 'T1 fiyatsız gün cariye yazıldı'; end if;
  insert into _sonuc values (1, 'Davet koduyla bağlanınca bağlı süt modu açık başlar; fiyat yokken karneye fiyatsız yazılır, cariye geçmez', 'geçti');
end $$;

-- 2: tek kooperatif sınırı (başka kooperatif ve aynı kooperatifin başka üyeliği)
do $$ begin
  begin perform public.kooperatif_baglan((select kod from _kod where uye = '7')); raise exception 'T2 ikinci kooperatife bağlandı';
  exception when unique_violation then null; end;
  begin perform public.kooperatif_baglan((select kod from _kod where uye = '2')); raise exception 'T2 aynı kooperatifin ikinci üyeliğine bağlandı';
  exception when unique_violation then null; end;
  insert into _sonuc values (2, 'Çiftlik süt için aynı anda yalnız bir kooperatif üyeliğine bağlanabilir', 'geçti');
end $$;

-- 3: kooperatif ay fiyatını girince son günler karneye ve cariye tek kez yazılır
select pg_temp.olarak('00000000-0000-0000-0000-00000000dd02');
do $$ begin
  insert into public.kooperatif_fiyatlari (kooperatif_id, ay, fiyat)
    select (select id from _k where ad = 'a'), m, 20 from (select distinct date_trunc('month', current_date - g)::date m from generate_series(0, 6) g) x;
  if (select n from pg_temp.teslim('d0000000-0000-0000-0000-000000000001')) <> 5 or (select otomatik from pg_temp.teslim('d0000000-0000-0000-0000-000000000001')) <> 5 then raise exception 'T3 teslimat sayısı yanlış'; end if;
  if (select kg from pg_temp.teslim('d0000000-0000-0000-0000-000000000001')) <> 515 then raise exception 'T3 toplam kg yanlış'; end if;
  if pg_temp.cari_net('d0000000-0000-0000-0000-000000000001') <> 10300 then raise exception 'T3 cari yanlış: %', pg_temp.cari_net('d0000000-0000-0000-0000-000000000001'); end if;
  -- aynı fiyat yeniden yazılınca çift kayıt olmaz
  update public.kooperatif_fiyatlari set fiyat = 20 where kooperatif_id = (select id from _k where ad = 'a');
  if (select n from pg_temp.teslim('d0000000-0000-0000-0000-000000000001')) <> 5 then raise exception 'T3 çift kayıt'; end if;
  insert into _sonuc values (3, 'Fiyat girilince kooperatif sütü karneye ve cariye kendiliğinden ve tek kez yazılır', 'geçti');
end $$;

-- 4: kooperatif yeni gün girer, düzeltir ve siler → karne ve cari kendiliğinden düzelir
do $$ begin
  perform public.koop_sut_kaydet((select id from _k where ad = 'a'), current_date, jsonb_build_array(jsonb_build_object('uye_id', (select id from _k where ad = 'u1'), 'kg', 90)));
  if (select kg from pg_temp.teslim('d0000000-0000-0000-0000-000000000001', current_date)) <> 90 then raise exception 'T4 yeni gün yazılmadı'; end if;
  perform public.koop_sut_kaydet((select id from _k where ad = 'a'), current_date, jsonb_build_array(jsonb_build_object('uye_id', (select id from _k where ad = 'u1'), 'kg', 95, 'gerekce', 'Tartı hatası')));
  if (select n from pg_temp.teslim('d0000000-0000-0000-0000-000000000001', current_date)) <> 1 or (select kg from pg_temp.teslim('d0000000-0000-0000-0000-000000000001', current_date)) <> 95 then raise exception 'T4 düzeltme yansımadı'; end if;
  perform public.koop_sut_kaydet((select id from _k where ad = 'a'), current_date - 1, jsonb_build_array(jsonb_build_object('uye_id', (select id from _k where ad = 'u1'), 'kg', null, 'gerekce', 'Yanlış üyeye yazılmış')));
  if (select n from pg_temp.teslim('d0000000-0000-0000-0000-000000000001', current_date - 1)) <> 0 then raise exception 'T4 silme yansımadı'; end if;
  -- cari: 10300 - 101*20 (silinen) + 95*20 (bugün)
  if pg_temp.cari_net('d0000000-0000-0000-0000-000000000001') <> 10180 then raise exception 'T4 cari yanlış: %', pg_temp.cari_net('d0000000-0000-0000-0000-000000000001'); end if;
  insert into _sonuc values (4, 'Kooperatif düzeltir veya silerse karne iptal + yeni kayıtla düzelir, cari tutar doğru kalır', 'geçti');
end $$;

-- 5: kooperatif çiftliğin teslimatlarını göremez
do $$ begin
  if exists (select 1 from public.milk_deliveries) then raise exception 'T5 kooperatif teslimat gördü'; end if;
  if exists (select 1 from public.coop_ledger) then raise exception 'T5 kooperatif cari gördü'; end if;
  insert into _sonuc values (5, 'Kooperatif çiftliğin karne teslimatlarını ve carisini göremez', 'geçti');
end $$;

-- 6: çiftçi kooperatifin yazdığı teslimatı silemez, o günün üstüne elle teslimat giremez
select pg_temp.olarak('00000000-0000-0000-0000-00000000dd04');
do $$ begin
  begin delete from public.milk_deliveries where tarih = current_date and farm_id = 'd0000000-0000-0000-0000-000000000001'; raise exception 'T6 otomatik teslimat silindi';
  exception when insufficient_privilege then null; end;
  begin insert into public.milk_deliveries (farm_id, tarih, teslim_kg, kabul_kg, kg_l, birim_fiyat) values ('d0000000-0000-0000-0000-000000000001', current_date, 10, 10, 1.03, 20); raise exception 'T6 aynı güne elle teslimat girildi';
  exception when unique_violation then null; end;
  insert into _sonuc values (6, 'Bağlıyken çiftçi kooperatifin yazdığı teslimatı silemez ve o günün üstüne elle teslimat giremez', 'geçti');
end $$;

-- 7: çiftçinin kendi girdiği gün korunur (kooperatif sonra girse de çift sayılmaz)
do $$ begin
  insert into public.milk_deliveries (farm_id, tarih, teslim_kg, kabul_kg, kg_l, birim_fiyat) values ('d0000000-0000-0000-0000-000000000001', current_date - 1, 80, 80, 1.03, 20);
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000dd02');
do $$ begin
  perform public.koop_sut_kaydet((select id from _k where ad = 'a'), current_date - 1, jsonb_build_array(jsonb_build_object('uye_id', (select id from _k where ad = 'u1'), 'kg', 101)));
  if (select n from pg_temp.teslim('d0000000-0000-0000-0000-000000000001', current_date - 1)) <> 1 or (select otomatik from pg_temp.teslim('d0000000-0000-0000-0000-000000000001', current_date - 1)) <> 0 then raise exception 'T7 elle girilen gün çift sayıldı'; end if;
  insert into _sonuc values (7, 'Çiftçinin kendi girdiği gün korunur; kooperatif kaydı o gün karneye ikinci kez yazılmaz', 'geçti');
end $$;

-- 8: bağlı mod kapatılınca yeni kayıt yazılmaz; açılınca son 60 gün tamamlanır; yalnız sahip değiştirir
select pg_temp.olarak('00000000-0000-0000-0000-00000000dd05');
do $$ begin
  begin perform public.kooperatif_bagli_sut((select id from _k where ad = 'u1'), false); raise exception 'T8 personel değiştirdi';
  exception when insufficient_privilege then null; end;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000dd04');
select public.kooperatif_bagli_sut((select id from _k where ad = 'u1'), false);
select pg_temp.olarak('00000000-0000-0000-0000-00000000dd02');
insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg) select (select id from _k where ad = 'a'), (select id from _k where ad = 'u1'), current_date - 10, 77;
do $$ begin
  if (select n from pg_temp.teslim('d0000000-0000-0000-0000-000000000001', current_date - 10)) <> 0 then raise exception 'T8 kapalıyken yazıldı'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000dd04');
select public.kooperatif_bagli_sut((select id from _k where ad = 'u1'), true);
do $$ begin
  if (select kg from pg_temp.teslim('d0000000-0000-0000-0000-000000000001', current_date - 10)) <> 77 then raise exception 'T8 açılınca geriye dönük yazılmadı'; end if;
  insert into _sonuc values (8, 'Bağlı mod kapatılınca yazılmaz, açılınca son 60 gün tamamlanır; yalnız çiftlik sahibi değiştirir', 'geçti');
end $$;

-- 8b: çiftçinin ayı kapalıysa karneye yazılamaz ama kooperatifin kaydı yine kaydedilir
reset role;
insert into public.coop_month_close (farm_id, ay, devreden, ay_net, para, kapanis)
  values ('d0000000-0000-0000-0000-000000000001', date_trunc('month', current_date - 40)::date, 0, 0, 0, 0);
select pg_temp.olarak('00000000-0000-0000-0000-00000000dd02');
do $$ begin
  insert into public.kooperatif_fiyatlari (kooperatif_id, ay, fiyat) select (select id from _k where ad = 'a'), date_trunc('month', current_date - 40)::date, 20 on conflict do nothing;
  perform public.koop_sut_kaydet((select id from _k where ad = 'a'), current_date - 40, jsonb_build_array(jsonb_build_object('uye_id', (select id from _k where ad = 'u1'), 'kg', 66)));
  if not exists (select 1 from public.kooperatif_sut where uye_id = (select id from _k where ad = 'u1') and tarih = current_date - 40) then raise exception 'T8b kooperatif kaydı kaydedilmedi'; end if;
  if (select n from pg_temp.teslim('d0000000-0000-0000-0000-000000000001', current_date - 40)) <> 0 then raise exception 'T8b kapalı aya yazıldı'; end if;
  insert into _sonuc values (11, 'Çiftçinin ayı kapalıysa karneye yazılmaz, kooperatifin kaydı yine de kaydedilir', 'geçti');
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000dd04');

-- 9: ayrı tutulan süt: çiftçi bildirir, yalnız kendi kooperatifi görür
select pg_temp.olarak('00000000-0000-0000-0000-00000000dd05');
do $$ begin
  begin perform public.ciftci_ayri_sut_bildir('d0000000-0000-0000-0000-000000000001', current_date, true); raise exception 'T9 personel bildirdi';
  exception when insufficient_privilege then null; end;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000dd06');
do $$ begin
  begin perform public.ciftci_ayri_sut_bildir('d0000000-0000-0000-0000-000000000001', current_date, true); raise exception 'T9 başka çiftlik bildirdi';
  exception when insufficient_privilege then null; end;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000dd04');
select public.ciftci_ayri_sut_bildir('d0000000-0000-0000-0000-000000000001', current_date, true);
do $$ begin
  begin perform public.ciftci_ayri_sut_bildir('d0000000-0000-0000-0000-000000000001', current_date - 5, true); raise exception 'T9 eski tarih kabul edildi';
  exception when invalid_parameter_value then null; end;
  if (select count(*) from public.ciftci_ayri_sut_gunleri('d0000000-0000-0000-0000-000000000001')) <> 1 then raise exception 'T9 çiftçi kendi bildirimini görmüyor'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000dd02');
do $$ begin
  if (select count(*) from public.kooperatif_ayri_sut where tarih = current_date) <> 1 then raise exception 'T9 kooperatif uyarıyı görmüyor'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000dd03');
do $$ begin
  if exists (select 1 from public.kooperatif_ayri_sut) then raise exception 'T9 başka kooperatif uyarıyı gördü'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000dd04');
select public.ciftci_ayri_sut_bildir('d0000000-0000-0000-0000-000000000001', current_date, false);
do $$ begin
  if exists (select 1 from public.ciftci_ayri_sut_gunleri('d0000000-0000-0000-0000-000000000001')) then raise exception 'T9 geri alınmadı'; end if;
  insert into _sonuc values (9, 'Ayrı tutulan süt: sahip bildirir/geri alır; personel ve başka çiftlik bildiremez; yalnız kendi kooperatifi görür', 'geçti');
end $$;

-- 10: kooperatiften ayrılınca bağlı mod kapanır, karnedeki teslimatlar kalır ve artık silinebilir
do $$ declare n0 bigint; begin
  n0 := (select n from pg_temp.teslim('d0000000-0000-0000-0000-000000000001'));
  perform public.kooperatif_ayril((select id from _k where ad = 'u1'));
  if (select n from pg_temp.teslim('d0000000-0000-0000-0000-000000000001')) <> n0 then raise exception 'T10 ayrılınca teslimat silindi'; end if;
  delete from public.milk_deliveries where tarih = current_date and farm_id = 'd0000000-0000-0000-0000-000000000001';
  if (select n from pg_temp.teslim('d0000000-0000-0000-0000-000000000001', current_date)) <> 0 then raise exception 'T10 ayrıldıktan sonra silinemedi'; end if;
  -- artık başka kooperatife bağlanabilir
  perform public.kooperatif_baglan((select kod from _kod where uye = '7'));
  insert into _sonuc values (10, 'Ayrılınca bağlı mod kapanır, karnedeki teslimatlar kalır (silinebilir) ve başka kooperatife bağlanılabilir', 'geçti');
end $$;

select no, test, sonuc from _sonuc order by no;
rollback;
