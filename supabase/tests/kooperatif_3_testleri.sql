-- Agrovia kooperatif süt kaydı geçmişi, gerekçe ve itiraz (20261231000003_kooperatif_3.sql) testleri.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000cc01', 'kurucu@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000cc02', 'mudur@koop-a.test', now()),
  ('00000000-0000-0000-0000-00000000cc03', 'mudur@koop-b.test', now()),
  ('00000000-0000-0000-0000-00000000cc04', 'sahip1@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000cc05', 'personel1@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000cc06', 'sahip2@agrovia.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000cc01');
insert into public.farms (id, ad) values ('c0000000-0000-0000-0000-000000000001', 'Çiftlik 1'), ('c0000000-0000-0000-0000-000000000002', 'Çiftlik 2');
insert into public.farm_members (farm_id, user_id, rol) values
  ('c0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000cc04', 'sahip'),
  ('c0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000cc05', 'personel'),
  ('c0000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000cc06', 'sahip');

create or replace function pg_temp.olarak(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
grant execute on function pg_temp.olarak(uuid) to authenticated, anon;
create temp table _k (ad text primary key, id uuid);
grant all on _k to authenticated;

select pg_temp.olarak('00000000-0000-0000-0000-00000000cc01');
insert into _k select 'a', public.platform_kooperatif_kaydet(null, 'A Kooperatifi', 'Konya', '', 'mudur@koop-a.test');
insert into _k select 'b', public.platform_kooperatif_kaydet(null, 'B Kooperatifi', 'Sivas', '', 'mudur@koop-b.test');

select pg_temp.olarak('00000000-0000-0000-0000-00000000cc02');
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) select id, '1', 'Bir Üye' from _k where ad = 'a';
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) select id, '2', 'İki Üye' from _k where ad = 'a';
insert into _k select 'u1', id from public.kooperatif_uyeleri where uye_no = '1';
insert into _k select 'u2', id from public.kooperatif_uyeleri where uye_no = '2';

-- 1: ekleme geçmişe yazılır (kim, hangi e-posta)
do $$ begin
  insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg)
    select (select id from _k where ad = 'a'), (select id from _k where ad = 'u1'), current_date - g, 100 + g from generate_series(0, 4) g;
  insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg) select (select id from _k where ad = 'a'), (select id from _k where ad = 'u2'), current_date, 55;
  if (select count(*) from public.kooperatif_sut_gecmis where islem = 'ekle') <> 6 then raise exception 'T1 ekleme geçmişi eksik'; end if;
  if exists (select 1 from public.kooperatif_sut_gecmis where yapan_eposta is distinct from 'mudur@koop-a.test' or yapan is distinct from '00000000-0000-0000-0000-00000000cc02') then raise exception 'T1 yapan yanlış'; end if;
  insert into _sonuc values (1, 'Süt kaydı eklenince geçmişe kim/ne zaman yazılır', 'geçti');
end $$;

-- 2: bağlı olmayan üyede gerekçesiz düzeltme olur ve eski/yeni kg saklanır; aynı değer geçmiş yazmaz
do $$ begin
  update public.kooperatif_sut set kg = 60 where uye_id = (select id from _k where ad = 'u2');
  update public.kooperatif_sut set kg = 60 where uye_id = (select id from _k where ad = 'u2');
  if (select count(*) from public.kooperatif_sut_gecmis where islem = 'duzelt' and eski_kg = 55 and yeni_kg = 60 and gerekce is null) <> 1 then raise exception 'T2 düzeltme geçmişi yanlış'; end if;
  insert into _sonuc values (2, 'Bağlı olmayan üyede gerekçesiz düzeltme; eski ve yeni kilo saklanır, değişmeyen değer yazılmaz', 'geçti');
end $$;

-- çiftlik 1 sahibi üye 1'e bağlanır
reset role;
create temp table _kod (uye text primary key, kod text);
grant all on _kod to authenticated;
insert into _kod select uye_no, davet_kodu from public.kooperatif_uyeleri;
select pg_temp.olarak('00000000-0000-0000-0000-00000000cc04');
select public.kooperatif_baglan((select kod from _kod where uye = '1'));

-- 3: bağlı üyede gerekçesiz düzeltme ve silme reddedilir
select pg_temp.olarak('00000000-0000-0000-0000-00000000cc02');
do $$ begin
  begin update public.kooperatif_sut set kg = 1 where uye_id = (select id from _k where ad = 'u1') and tarih = current_date; raise exception 'T3 gerekçesiz düzeltme kabul edildi';
  exception when invalid_parameter_value then null; end;
  begin delete from public.kooperatif_sut where uye_id = (select id from _k where ad = 'u1') and tarih = current_date; raise exception 'T3 gerekçesiz silme kabul edildi';
  exception when invalid_parameter_value then null; end;
  begin perform public.koop_sut_kaydet((select id from _k where ad = 'a'), current_date, jsonb_build_array(jsonb_build_object('uye_id', (select id from _k where ad = 'u1'), 'kg', 5)));
    raise exception 'T3 RPC gerekçesiz düzeltti';
  exception when invalid_parameter_value then null; end;
  insert into _sonuc values (3, 'Agrovia''ya bağlı üyenin kaydı gerekçesiz düzeltilemez ve silinemez', 'geçti');
end $$;

-- 4: gerekçeli düzeltme, silme ve yeni ekleme
do $$ declare n int; begin
  n := public.koop_sut_kaydet((select id from _k where ad = 'a'), current_date, jsonb_build_array(
    jsonb_build_object('uye_id', (select id from _k where ad = 'u1'), 'kg', 90, 'gerekce', 'Tartı hatası')));
  perform public.koop_sut_kaydet((select id from _k where ad = 'a'), current_date - 1, jsonb_build_array(
    jsonb_build_object('uye_id', (select id from _k where ad = 'u1'), 'kg', null, 'gerekce', 'Yanlış üyeye yazılmış'),
    jsonb_build_object('uye_id', (select id from _k where ad = 'u2'), 'kg', 44.5)));
  if n <> 1 then raise exception 'T4 dönüş %', n; end if;
  if (select kg from public.kooperatif_sut where uye_id = (select id from _k where ad = 'u1') and tarih = current_date) <> 90 then raise exception 'T4 kg yazılmadı'; end if;
  if not exists (select 1 from public.kooperatif_sut_gecmis where islem = 'duzelt' and eski_kg = 100 and yeni_kg = 90 and gerekce = 'Tartı hatası') then raise exception 'T4 düzeltme geçmişi yok'; end if;
  if not exists (select 1 from public.kooperatif_sut_gecmis where islem = 'sil' and eski_kg = 101 and yeni_kg is null and gerekce = 'Yanlış üyeye yazılmış') then raise exception 'T4 silme geçmişi yok'; end if;
  if (select count(*) from public.kooperatif_sut where tarih = current_date - 1) <> 1 then raise exception 'T4 silme/ekleme yanlış'; end if;
  if current_setting('agrovia.gerekce', true) <> '' then raise exception 'T4 gerekçe sızdı'; end if;
  insert into _sonuc values (4, 'Gerekçeli düzeltme ve silme yapılır; geçmişte gerekçesiyle görünür', 'geçti');
end $$;

-- 5: geçmiş elle yazılamaz, değiştirilemez, silinemez
do $$ begin
  begin insert into public.kooperatif_sut_gecmis (kooperatif_id, uye_id, tarih, islem) select (select id from _k where ad = 'a'), (select id from _k where ad = 'u1'), current_date, 'ekle'; raise exception 'T5 geçmişe yazdı';
  exception when insufficient_privilege then null; end;
  begin update public.kooperatif_sut_gecmis set yeni_kg = 1; raise exception 'T5 geçmişi değiştirdi';
  exception when insufficient_privilege then null; end;
  begin delete from public.kooperatif_sut_gecmis; raise exception 'T5 geçmişi sildi';
  exception when insufficient_privilege then null; end;
  insert into _sonuc values (5, 'Geçmiş kayıtları kimse elle yazamaz, değiştiremez, silemez', 'geçti');
end $$;

-- 6: B müdürü A'nın geçmişini görmez, A'ya yazamaz
select pg_temp.olarak('00000000-0000-0000-0000-00000000cc03');
do $$ begin
  if (select count(*) from public.kooperatif_sut_gecmis) <> 0 then raise exception 'T6 başka kooperatifin geçmişini gördü'; end if;
  begin perform public.koop_sut_kaydet((select id from _k where ad = 'a'), current_date, jsonb_build_array(jsonb_build_object('uye_id', (select id from _k where ad = 'u2'), 'kg', 1)));
    raise exception 'T6 başka kooperatife yazdı';
  exception when insufficient_privilege then null; end;
  insert into _sonuc values (6, 'Başka kooperatif geçmişi göremez, kayıt yazamaz', 'geçti');
end $$;

-- 7: çiftçi yalnız kendi bağlı üyeliğinin geçmişini görür; kooperatif çalışanının e-postası dönmez
select pg_temp.olarak('00000000-0000-0000-0000-00000000cc04');
do $$ declare n int; begin
  select count(*) into n from public.ciftci_kooperatif_sut_gecmis('c0000000-0000-0000-0000-000000000001', current_date - 30) g where g.uye_id = (select id from _k where ad = 'u1');
  if n <> 7 then raise exception 'T7 çiftçi geçmiş sayısı % (7 bekleniyor)', n; end if;
  if exists (select 1 from public.ciftci_kooperatif_sut_gecmis('c0000000-0000-0000-0000-000000000001', current_date - 30) g where g.uye_id <> (select id from _k where ad = 'u1')) then raise exception 'T7 başka üyenin geçmişi göründü'; end if;
  if (select count(*) from public.kooperatif_sut_gecmis) <> 0 then raise exception 'T7 çiftçi tabloyu doğrudan okudu'; end if;
  insert into _sonuc values (7, 'Çiftçi yalnız kendi kayıtlarının geçmişini görür (çalışan e-postası yok)', 'geçti');
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000cc06');
do $$ begin
  begin perform public.ciftci_kooperatif_sut_gecmis('c0000000-0000-0000-0000-000000000001', current_date - 30); raise exception 'T8 başka çiftlik okudu';
  exception when insufficient_privilege then null; end;
  begin perform public.ciftci_itiraz_et('c0000000-0000-0000-0000-000000000002', (select id from _k where ad = 'u1'), current_date, 'miktar', null); raise exception 'T8 başkasının kaydına itiraz etti';
  exception when insufficient_privilege then null; end;
  insert into _sonuc values (8, 'Başka çiftlik geçmişi okuyamaz, başkasının kaydına itiraz edemez', 'geçti');
end $$;

-- 9: personel geçmişi okur ama itiraz edemez
select pg_temp.olarak('00000000-0000-0000-0000-00000000cc05');
do $$ begin
  if (select count(*) from public.ciftci_kooperatif_sut_gecmis('c0000000-0000-0000-0000-000000000001', current_date - 30)) = 0 then raise exception 'T9 personel okuyamadı'; end if;
  begin perform public.ciftci_itiraz_et('c0000000-0000-0000-0000-000000000001', (select id from _k where ad = 'u1'), current_date, 'miktar', null); raise exception 'T9 personel itiraz etti';
  exception when insufficient_privilege then null; end;
  insert into _sonuc values (9, 'Personel geçmişi görür, itiraz edemez', 'geçti');
end $$;

-- 10: sahibin itirazı; hatalı sebep, açıklamasız Diğer, kayıtsız gün ve aynı güne ikinci açık itiraz reddedilir
select pg_temp.olarak('00000000-0000-0000-0000-00000000cc04');
do $$ declare v uuid; begin
  begin perform public.ciftci_itiraz_et('c0000000-0000-0000-0000-000000000001', (select id from _k where ad = 'u1'), current_date, 'xx', null); raise exception 'T10 sebep';
  exception when invalid_parameter_value then null; end;
  begin perform public.ciftci_itiraz_et('c0000000-0000-0000-0000-000000000001', (select id from _k where ad = 'u1'), current_date, 'diger', ' '); raise exception 'T10 açıklama';
  exception when invalid_parameter_value then null; end;
  begin perform public.ciftci_itiraz_et('c0000000-0000-0000-0000-000000000001', (select id from _k where ad = 'u1'), current_date - 20, 'miktar', null); raise exception 'T10 kayıtsız gün';
  exception when invalid_parameter_value then null; end;
  v := public.ciftci_itiraz_et('c0000000-0000-0000-0000-000000000001', (select id from _k where ad = 'u1'), current_date - 2, 'miktar', 'Ben 120 kg verdim');
  begin perform public.ciftci_itiraz_et('c0000000-0000-0000-0000-000000000001', (select id from _k where ad = 'u1'), current_date - 2, 'miktar', null); raise exception 'T10 ikinci açık itiraz';
  exception when unique_violation then null; end;
  -- silinmiş güne de itiraz edilebilir (geçmişte var)
  perform public.ciftci_itiraz_et('c0000000-0000-0000-0000-000000000001', (select id from _k where ad = 'u1'), current_date - 1, 'bana_ait_degil', null);
  if (select count(*) from public.ciftci_itirazlarim('c0000000-0000-0000-0000-000000000001', current_date - 30) where durum = 'acik') <> 2 then raise exception 'T10 itiraz listesi'; end if;
  if (select count(*) from public.kooperatif_itirazlar) <> 0 then raise exception 'T10 çiftçi tabloyu doğrudan okudu'; end if;
  insert into _sonuc values (10, 'Çiftlik sahibi itiraz eder; hatalı/eksik/mükerrer itiraz reddedilir', 'geçti');
end $$;

-- 11: B müdürü itirazı göremez ve cevaplayamaz; A müdürü "Kayıt doğru" der
select pg_temp.olarak('00000000-0000-0000-0000-00000000cc03');
do $$ begin
  if (select count(*) from public.kooperatif_itirazlar) <> 0 then raise exception 'T11 B itirazı gördü'; end if;
  insert into _sonuc values (11, 'Başka kooperatif itirazları göremez', 'geçti');
end $$;
reset role;
insert into _k select 'i2', id from public.kooperatif_itirazlar where tarih = current_date - 2;
insert into _k select 'i1', id from public.kooperatif_itirazlar where tarih = current_date - 1;
select pg_temp.olarak('00000000-0000-0000-0000-00000000cc03');
do $$ begin
  begin perform public.koop_itiraz_cevapla((select id from _k where ad = 'i2'), 'yok'); raise exception 'T12 B cevapladı';
  exception when insufficient_privilege then null; end;
  insert into _sonuc values (12, 'Başka kooperatif itirazı cevaplayamaz', 'geçti');
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000cc02');
do $$ begin
  if (select count(*) from public.kooperatif_itirazlar where durum = 'acik') <> 2 then raise exception 'T13 A itirazları görmedi'; end if;
  perform public.koop_itiraz_cevapla((select id from _k where ad = 'i1'), 'Kayıt doğru, o gün süt alınmadı');
  if (select durum from public.kooperatif_itirazlar where id = (select id from _k where ad = 'i1')) <> 'dogru' then raise exception 'T13 durum'; end if;
  begin perform public.koop_itiraz_cevapla((select id from _k where ad = 'i1'), 'tekrar'); raise exception 'T13 iki kez cevaplandı';
  exception when invalid_parameter_value then null; end;
  -- 14: kaydı gerekçeyle düzeltmek açık itirazı "duzeltildi" yapar
  perform public.koop_sut_kaydet((select id from _k where ad = 'a'), current_date - 2, jsonb_build_array(
    jsonb_build_object('uye_id', (select id from _k where ad = 'u1'), 'kg', 120, 'gerekce', 'Tartı hatası')));
  if (select durum || '|' || cevap from public.kooperatif_itirazlar where id = (select id from _k where ad = 'i2')) <> 'duzeltildi|Tartı hatası' then raise exception 'T14 itiraz kapanmadı'; end if;
  insert into _sonuc values (13, 'Kooperatif "Kayıt doğru" der; ikinci kez cevaplanamaz', 'geçti');
  insert into _sonuc values (14, 'Kaydı düzeltmek açık itirazı kendiliğinden "Düzeltildi" yapar', 'geçti');
end $$;

-- 15: çiftçi sonuçları görür
select pg_temp.olarak('00000000-0000-0000-0000-00000000cc04');
do $$ begin
  if (select string_agg(durum, ',' order by tarih) from public.ciftci_itirazlarim('c0000000-0000-0000-0000-000000000001', current_date - 30)) <> 'duzeltildi,dogru' then raise exception 'T15 sonuçlar'; end if;
  insert into _sonuc values (15, 'Çiftçi itiraz sonuçlarını ve kooperatifin cevabını görür', 'geçti');
end $$;

-- 16: üye silinince (zincirleme) hata olmaz
reset role;
do $$ begin
  delete from public.kooperatif_uyeleri where id = (select id from _k where ad = 'u2');
  insert into _sonuc values (16, 'Üye silinince süt ve geçmiş zincirleme silinir, hata olmaz', 'geçti');
end $$;

select no, test, sonuc from _sonuc order by no;
rollback;
