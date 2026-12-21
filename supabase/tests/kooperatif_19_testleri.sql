-- Agrovia 68. veritabanı dosyası (20270205000001_toplama_kalite.sql, Sürüm 4.58) testleri: süt toplamada kalite
-- (sıcaklık, alkol testi, numune no) – gelişmiş ayar kapalıyken yazılamaz, ayarı yalnız yönetici değiştirir,
-- toplayıcı yalnız kendi üyesine ve son iki güne yazar, boş kayıt silinir, çiftçi yalnız kendi kaydını okur.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000fe01', 'kurucu@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000fe02', 'mudur@koop-a.test', now()),
  ('00000000-0000-0000-0000-00000000fe03', 'mudur@koop-b.test', now()),
  ('00000000-0000-0000-0000-00000000fe04', 'sahip@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000fe05', 'baska@agrovia.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000fe01');
insert into public.farms (id, ad) values ('fe000000-0000-0000-0000-000000000001', 'Çiftlik T'), ('fe000000-0000-0000-0000-000000000002', 'Çiftlik U');
insert into public.farm_members (farm_id, user_id, rol) values ('fe000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000fe04', 'sahip'),
  ('fe000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000fe05', 'sahip');
create or replace function pg_temp.olarak(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated', 'app_metadata', '{}'::json)::text, true);
  perform set_config('request.jwt.claim.sub', p::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
grant execute on function pg_temp.olarak(uuid) to authenticated, anon;
create temp table _k (ad text primary key, id uuid);
grant all on _k to authenticated;
create or replace function pg_temp.k(p text) returns uuid language sql security definer as $$ select id from _k where ad = p $$;
grant execute on function pg_temp.k(text) to authenticated;
create or replace function pg_temp.kullanici(p_kadi text) returns uuid language sql security definer as $$
  select user_id from public.user_profiles where kullanici_adi = p_kadi $$;
grant execute on function pg_temp.kullanici(text) to authenticated;
create or replace function pg_temp.kayit(p uuid, p_v text) returns public.kooperatif_toplama_kalite language sql security definer as $$
  select * from public.kooperatif_toplama_kalite where uye_id = p and tarih = public._tr_bugun() and vardiya = p_v $$;
grant execute on function pg_temp.kayit(uuid, text) to authenticated;
create or replace function pg_temp.hata(p_sql text) returns text language plpgsql as $$
begin execute p_sql; return 'yok';
exception when others then return sqlstate; end $$;
grant execute on function pg_temp.hata(text) to authenticated, anon;

select pg_temp.olarak('00000000-0000-0000-0000-00000000fe01');
insert into _k select 'a', public.platform_kooperatif_kaydet(null, 'A Kooperatifi', 'Konya', '', 'mudur@koop-a.test');
insert into _k select 'b', public.platform_kooperatif_kaydet(null, 'B Kooperatifi', 'Sivas', '', 'mudur@koop-b.test');
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe03');
do $$ begin perform public.kooperatif_bilgisi(); end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe02');
do $$ begin perform public.kooperatif_bilgisi(); end $$;
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) values (pg_temp.k('a'), '1', 'Ahmet'), (pg_temp.k('a'), '2', 'Mehmet');
insert into _k select 'u' || uye_no, id from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('a');
insert into _k select 'ali', public.koop_calisan_ac(pg_temp.k('a'), 'ali.kalite', 'Ali Toplayıcı', null, 'personel', 'gecici123');
reset role;
insert into _k select 'ali_u', pg_temp.kullanici('ali.kalite');
update public.kooperatif_uyeleri set toplayici_id = pg_temp.k('ali') where id = pg_temp.k('u1');

-- 1: başta kapalı (sınır 8); kapalıyken yazılamaz; yalnız yönetici açar ve sınırı belirler; geçersiz sınır reddedilir
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe02');
do $$ declare j jsonb; begin
  j := public.koop_toplama_ayar(pg_temp.k('a'));
  if (j->>'acik')::boolean or (j->>'sinir')::numeric <> 8 then raise exception 'T1 başta: %', j; end if;
  if pg_temp.hata(format('select public.koop_toplama_kalite_yaz(%L, %L, public._tr_bugun(), ''gun'', 4, ''negatif'', ''N1'')', pg_temp.k('a'), pg_temp.k('u1'))) <> '22023' then raise exception 'T1 kapalıyken yazıldı'; end if;
  if pg_temp.hata(format('select public.koop_toplama_ayar_kaydet(%L, true, 0.5)', pg_temp.k('a'))) <> '22023' then raise exception 'T1 geçersiz sınır'; end if;
  perform public.koop_toplama_ayar_kaydet(pg_temp.k('a'), true, 6.04);
  j := public.koop_toplama_ayar(pg_temp.k('a'));
  if not (j->>'acik')::boolean or (j->>'sinir')::numeric <> 6 then raise exception 'T1 sonra: %', j; end if;
end $$;
select pg_temp.olarak(pg_temp.k('ali_u'));
do $$ begin
  if (public.koop_toplama_ayar(pg_temp.k('a'))->>'sinir')::numeric <> 6 then raise exception 'T1 toplayıcı ayarı okuyamadı'; end if;
  if pg_temp.hata(format('select public.koop_toplama_ayar_kaydet(%L, false, 8)', pg_temp.k('a'))) <> '42501' then raise exception 'T1 toplayıcı ayarı değiştirdi'; end if;
  insert into _sonuc values (1, 'Gelişmiş ayar: başta kapalı, kapalıyken kayıt yok; yalnız yönetici açar ve sıcaklık sınırını belirler; çalışan okur', 'geçti');
end $$;

-- 2: toplayıcı kendi üyesine yazar (sağım ayrı ayrı), güncellenir, boşaltılınca silinir; geçersiz değer reddedilir
do $$ declare r public.kooperatif_toplama_kalite; begin
  perform public.koop_toplama_kalite_yaz(pg_temp.k('a'), pg_temp.k('u1'), public._tr_bugun(), 'sabah', 4.26, 'negatif', '  N-101 ');
  perform public.koop_toplama_kalite_yaz(pg_temp.k('a'), pg_temp.k('u1'), public._tr_bugun(), 'aksam', 9.5, 'pozitif', null);
  r := pg_temp.kayit(pg_temp.k('u1'), 'sabah');
  if r.sicaklik <> 4.3 or r.alkol <> 'negatif' or r.numune <> 'N-101' or r.guncelleyen_ad is null then raise exception 'T2 sabah: %', r; end if;
  if (pg_temp.kayit(pg_temp.k('u1'), 'aksam')).alkol <> 'pozitif' then raise exception 'T2 akşam'; end if;
  perform public.koop_toplama_kalite_yaz(pg_temp.k('a'), pg_temp.k('u1'), public._tr_bugun(), 'sabah', null, null, 'N-102');
  r := pg_temp.kayit(pg_temp.k('u1'), 'sabah');
  if r.sicaklik is not null or r.alkol is not null or r.numune <> 'N-102' then raise exception 'T2 güncelleme: %', r; end if;
  perform public.koop_toplama_kalite_yaz(pg_temp.k('a'), pg_temp.k('u1'), public._tr_bugun(), 'sabah', null, null, '  ');
  if (pg_temp.kayit(pg_temp.k('u1'), 'sabah')).uye_id is not null then raise exception 'T2 boş kayıt silinmedi'; end if;
  if pg_temp.hata(format('select public.koop_toplama_kalite_yaz(%L, %L, public._tr_bugun(), ''gun'', 60, null, null)', pg_temp.k('a'), pg_temp.k('u1'))) <> '22023' then raise exception 'T2 sıcaklık'; end if;
  if pg_temp.hata(format('select public.koop_toplama_kalite_yaz(%L, %L, public._tr_bugun(), ''gun'', null, ''belki'', null)', pg_temp.k('a'), pg_temp.k('u1'))) <> '22023' then raise exception 'T2 alkol'; end if;
  if pg_temp.hata(format('select public.koop_toplama_kalite_yaz(%L, %L, public._tr_bugun(), ''ogle'', 4, null, null)', pg_temp.k('a'), pg_temp.k('u1'))) <> '22023' then raise exception 'T2 sağım'; end if;
  if pg_temp.hata(format('select public.koop_toplama_kalite_yaz(%L, %L, public._tr_bugun() + 1, ''gun'', 4, null, null)', pg_temp.k('a'), pg_temp.k('u1'))) <> '22023' then raise exception 'T2 ileri tarih'; end if;
  insert into _sonuc values (2, 'Toplayıcı kendi üyesine sabah/akşam ayrı yazar, günceller, boşaltınca silinir; geçersiz sıcaklık, alkol, sağım, ileri tarih reddedilir', 'geçti');
end $$;

-- 3: toplayıcı atanmamış üyeye ve üç günden eskiye yazamaz; yönetici yazar; başka kooperatifin yöneticisi yazamaz ve göremez
do $$ begin
  if pg_temp.hata(format('select public.koop_toplama_kalite_yaz(%L, %L, public._tr_bugun(), ''gun'', 4, null, null)', pg_temp.k('a'), pg_temp.k('u2'))) <> '42501' then raise exception 'T3 atanmamış üye'; end if;
  if pg_temp.hata(format('select public.koop_toplama_kalite_yaz(%L, %L, public._tr_bugun() - 3, ''gun'', 4, null, null)', pg_temp.k('a'), pg_temp.k('u1'))) <> '42501' then raise exception 'T3 eski gün'; end if;
  if (select count(*) from public.kooperatif_toplama_kalite where uye_id = pg_temp.k('u2')) <> 0 then raise exception 'T3'; end if;
  if pg_temp.hata('insert into public.kooperatif_toplama_kalite (kooperatif_id, uye_id, tarih, vardiya, sicaklik) values (''' || pg_temp.k('a') || ''', ''' || pg_temp.k('u1') || ''', public._tr_bugun(), ''gun'', 3)') <> '42501' then raise exception 'T3 doğrudan yazdı'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe02');
do $$ begin
  perform public.koop_toplama_kalite_yaz(pg_temp.k('a'), pg_temp.k('u2'), public._tr_bugun() - 10, 'gun', 7, 'negatif', null);
  if (select count(*) from public.kooperatif_toplama_kalite where kooperatif_id = pg_temp.k('a')) <> 2 then raise exception 'T3 yönetici göremedi'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe03');
do $$ begin
  if pg_temp.hata(format('select public.koop_toplama_kalite_yaz(%L, %L, public._tr_bugun(), ''gun'', 4, null, null)', pg_temp.k('a'), pg_temp.k('u1'))) <> '42501' then raise exception 'T3 başka kooperatif yazdı'; end if;
  if pg_temp.hata(format('select public.koop_toplama_ayar(%L)', pg_temp.k('a'))) <> '42501' then raise exception 'T3 başka kooperatif ayarı okudu'; end if;
  if (select count(*) from public.kooperatif_toplama_kalite) <> 0 then raise exception 'T3 başka kooperatif gördü'; end if;
  insert into _sonuc values (3, 'Toplayıcı atanmamış üyeye ve üç günden eskiye yazamaz, tabloya doğrudan yazamaz; yönetici yazar; başka kooperatif yazamaz, göremez', 'geçti');
end $$;

-- 4: çiftçi yalnız kendi üyeliğinin kayıtlarını (sıcaklık sınırıyla) okur
reset role;
update public.kooperatif_uyeleri set farm_id = 'fe000000-0000-0000-0000-000000000001' where id = pg_temp.k('u1');
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe04');
do $$ declare r record; n int; begin
  select count(*) into n from public.ciftci_kooperatif_toplama_kalite('fe000000-0000-0000-0000-000000000001', public._tr_bugun() - 30);
  if n <> 1 then raise exception 'T4 çiftçi % kayıt gördü', n; end if;
  select * into r from public.ciftci_kooperatif_toplama_kalite('fe000000-0000-0000-0000-000000000001', public._tr_bugun() - 30);
  if r.alkol <> 'pozitif' or r.sicaklik <> 9.5 or r.sinir <> 6 or r.vardiya <> 'aksam' then raise exception 'T4 değerler: %', r; end if;
  if exists (select 1 from public.kooperatif_toplama_kalite) then raise exception 'T4 çiftçi tabloyu doğrudan okudu'; end if;
  begin perform public.ciftci_kooperatif_toplama_kalite('fe000000-0000-0000-0000-000000000002', public._tr_bugun() - 30);
    raise exception 'T4 başka çiftliği okudu'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (4, 'Çiftçi yalnız kendi üyeliğinin kayıtlarını ve sıcaklık sınırını okur; başka çiftliği soramaz', 'geçti');
end $$;

reset role;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
