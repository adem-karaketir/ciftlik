-- Agrovia 69. veritabanı dosyası (20270206000001_toplama_antibiyotik.sql, Sürüm 4.62) testleri: toplamada antibiyotik
-- hızlı testi – ayar kapalıyken sonuç girilmez, pozitif süt kaydı varken yazılmaz, pozitifken süt girilemez,
-- eski imza antibiyotik sonucunu korur, çiftçi sonucunu ve reddedilen litreyi görür.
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
insert into _k select 'ali', public.koop_calisan_ac(pg_temp.k('a'), 'ali.antibiyotik', 'Ali Toplayıcı', null, 'personel', 'gecici123');
reset role;
insert into _k select 'ali_u', pg_temp.kullanici('ali.antibiyotik');
update public.kooperatif_uyeleri set toplayici_id = pg_temp.k('ali') where id = pg_temp.k('u1');

-- 1: kalite açık, antibiyotik kapalı: sonuç girilemez; yalnız yönetici açar; ayar okununca "antibiyotik" anahtarı gelir
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe02');
do $$ declare j jsonb; begin
  perform public.koop_toplama_ayar_kaydet(pg_temp.k('a'), true, 8);
  j := public.koop_toplama_ayar(pg_temp.k('a'));
  if not (j ? 'antibiyotik') or (j->>'antibiyotik')::boolean then raise exception 'T1 başta: %', j; end if;
  if pg_temp.hata(format('select public.koop_toplama_kalite_yaz(%L, %L, public._tr_bugun(), ''sabah'', null, null, null, ''negatif'', null)', pg_temp.k('a'), pg_temp.k('u1'))) <> '22023' then raise exception 'T1 kapalıyken yazıldı'; end if;
  perform public.koop_toplama_ayar_kaydet(pg_temp.k('a'), true, 7, true);
  j := public.koop_toplama_ayar(pg_temp.k('a'));
  if not (j->>'antibiyotik')::boolean or (j->>'sinir')::numeric <> 7 then raise exception 'T1 sonra: %', j; end if;
  -- eski imza antibiyotik ayarını bozmaz
  perform public.koop_toplama_ayar_kaydet(pg_temp.k('a'), true, 6);
  if not (public.koop_toplama_ayar(pg_temp.k('a'))->>'antibiyotik')::boolean then raise exception 'T1 eski imza ayarı kapattı'; end if;
end $$;
select pg_temp.olarak(pg_temp.k('ali_u'));
do $$ begin
  if pg_temp.hata(format('select public.koop_toplama_ayar_kaydet(%L, true, 8, false)', pg_temp.k('a'))) <> '42501' then raise exception 'T1 toplayıcı ayarı değiştirdi'; end if;
  insert into _sonuc values (1, 'Antibiyotik testi ayrı gelişmiş ayar: kapalıyken sonuç girilmez, yalnız yönetici açar, eski imza ayarı bozmaz', 'geçti');
end $$;

-- 2: toplayıcı pozitif girer (reddedilen litreyle); pozitifken o sağıma süt girilemez, diğer sağıma girilir;
--    eski imza antibiyotik sonucunu korur; geçersiz değerler reddedilir
do $$ declare r public.kooperatif_toplama_kalite; begin
  perform public.koop_toplama_kalite_yaz(pg_temp.k('a'), pg_temp.k('u1'), public._tr_bugun(), 'sabah', 5, null, null, 'pozitif', 42.04);
  r := pg_temp.kayit(pg_temp.k('u1'), 'sabah');
  if r.antibiyotik <> 'pozitif' or r.red_litre <> 42 then raise exception 'T2 kayıt: %', r; end if;
  if pg_temp.hata(format('select public.koop_sut_vardiya_kaydet(%L, public._tr_bugun(), ''sabah'', %L::jsonb)', pg_temp.k('a'),
     json_build_array(json_build_object('uye_id', pg_temp.k('u1'), 'kg', 40))::text)) <> '22023' then raise exception 'T2 reddedilen süte kayıt girildi'; end if;
  perform public.koop_sut_vardiya_kaydet(pg_temp.k('a'), public._tr_bugun(), 'aksam', json_build_array(json_build_object('uye_id', pg_temp.k('u1'), 'kg', 30))::jsonb);
  if not exists (select 1 from public.kooperatif_sut_sagim where uye_id = pg_temp.k('u1') and vardiya = 'aksam') then raise exception 'T2 akşam sütü girilemedi'; end if;
  if exists (select 1 from public.kooperatif_sut_sagim where uye_id = pg_temp.k('u1') and vardiya = 'sabah') then raise exception 'T2 sabah sütü var'; end if;
  perform public.koop_toplama_kalite_yaz(pg_temp.k('a'), pg_temp.k('u1'), public._tr_bugun(), 'sabah', 4, 'negatif', 'N-5');
  r := pg_temp.kayit(pg_temp.k('u1'), 'sabah');
  if r.antibiyotik <> 'pozitif' or r.red_litre <> 42 or r.numune <> 'N-5' then raise exception 'T2 eski imza: %', r; end if;
  -- akşam sütü kayıtlıyken pozitif yazılamaz
  if pg_temp.hata(format('select public.koop_toplama_kalite_yaz(%L, %L, public._tr_bugun(), ''aksam'', null, null, null, ''pozitif'', null)', pg_temp.k('a'), pg_temp.k('u1'))) <> '22023' then raise exception 'T2 süt varken pozitif'; end if;
  if pg_temp.hata(format('select public.koop_toplama_kalite_yaz(%L, %L, public._tr_bugun(), ''aksam'', null, null, null, ''negatif'', 10)', pg_temp.k('a'), pg_temp.k('u1'))) <> '22023' then raise exception 'T2 negatifte red litre'; end if;
  if pg_temp.hata(format('select public.koop_toplama_kalite_yaz(%L, %L, public._tr_bugun(), ''aksam'', null, null, null, ''belki'', null)', pg_temp.k('a'), pg_temp.k('u1'))) <> '22023' then raise exception 'T2 geçersiz sonuç'; end if;
  perform public.koop_toplama_kalite_yaz(pg_temp.k('a'), pg_temp.k('u1'), public._tr_bugun(), 'aksam', null, null, null, 'negatif', null);
  if (pg_temp.kayit(pg_temp.k('u1'), 'aksam')).antibiyotik <> 'negatif' then raise exception 'T2 negatif kaydı'; end if;
  insert into _sonuc values (2, 'Pozitifte o sağıma süt girilmez (diğer sağıma girilir); süt varken pozitif yazılmaz; eski imza sonucu korur; geçersiz değer reddedilir', 'geçti');
end $$;

-- 3: günlük toplamada: yönetici sütü silip pozitif yazar; sonra süt girilemez; sonuç kaldırılınca girilir
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe02');
do $$ begin
  perform public.koop_sut_kaydet(pg_temp.k('a'), public._tr_bugun() - 1, json_build_array(json_build_object('uye_id', pg_temp.k('u2'), 'kg', 20))::jsonb);
  if pg_temp.hata(format('select public.koop_toplama_kalite_yaz(%L, %L, public._tr_bugun() - 1, ''gun'', null, null, null, ''pozitif'', 20)', pg_temp.k('a'), pg_temp.k('u2'))) <> '22023' then raise exception 'T3 süt varken pozitif'; end if;
  perform public.koop_sut_kaydet(pg_temp.k('a'), public._tr_bugun() - 1, json_build_array(json_build_object('uye_id', pg_temp.k('u2'), 'kg', null, 'gerekce', 'Antibiyotik testi pozitif – süt reddedildi'))::jsonb);
  perform public.koop_toplama_kalite_yaz(pg_temp.k('a'), pg_temp.k('u2'), public._tr_bugun() - 1, 'gun', null, null, null, 'pozitif', 20);
  if pg_temp.hata(format('select public.koop_sut_kaydet(%L, public._tr_bugun() - 1, %L::jsonb)', pg_temp.k('a'),
     json_build_array(json_build_object('uye_id', pg_temp.k('u2'), 'kg', 20))::text)) <> '22023' then raise exception 'T3 reddedilen güne süt girildi'; end if;
  perform public.koop_toplama_kalite_yaz(pg_temp.k('a'), pg_temp.k('u2'), public._tr_bugun() - 1, 'gun', null, null, null, null, null);
  if exists (select 1 from public.kooperatif_toplama_kalite where uye_id = pg_temp.k('u2')) then raise exception 'T3 boş kayıt silinmedi'; end if;
  perform public.koop_sut_kaydet(pg_temp.k('a'), public._tr_bugun() - 1, json_build_array(json_build_object('uye_id', pg_temp.k('u2'), 'kg', 20))::jsonb);
  if not exists (select 1 from public.kooperatif_sut where uye_id = pg_temp.k('u2')) then raise exception 'T3 süt girilemedi'; end if;
  -- antibiyotik kapatılınca yeni sonuç girilmez ama eski sonuç korunur
  perform public.koop_toplama_ayar_kaydet(pg_temp.k('a'), true, 6, false);
  if pg_temp.hata(format('select public.koop_toplama_kalite_yaz(%L, %L, public._tr_bugun(), ''aksam'', null, null, null, ''pozitif'', null)', pg_temp.k('a'), pg_temp.k('u1'))) <> '22023' then raise exception 'T3 kapalıyken yazdı'; end if;
  perform public.koop_toplama_kalite_yaz(pg_temp.k('a'), pg_temp.k('u1'), public._tr_bugun(), 'sabah', 3, null, null, 'pozitif', 42);
  insert into _sonuc values (3, 'Günlük toplamada yönetici sütü silip reddeder; reddedilen güne süt girilmez, sonuç kaldırılınca girilir; kapalıyken yeni sonuç yok', 'geçti');
end $$;

-- 4: çiftçi kendi sonucunu ve reddedilen litreyi görür
reset role;
update public.kooperatif_uyeleri set farm_id = 'fe000000-0000-0000-0000-000000000001' where id = pg_temp.k('u1');
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe04');
do $$ declare r record; begin
  select * into r from public.ciftci_kooperatif_toplama_kalite('fe000000-0000-0000-0000-000000000001', public._tr_bugun() - 30) where vardiya = 'sabah';
  if r.antibiyotik <> 'pozitif' or r.red_litre <> 42 or r.sicaklik <> 3 then raise exception 'T4 değerler: %', r; end if;
  insert into _sonuc values (4, 'Çiftçi antibiyotik sonucunu ve reddedilen litreyi görür', 'geçti');
end $$;

reset role;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
