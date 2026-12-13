-- Agrovia üyenin toplama noktası ve uzak kayıt (20270109000001_kooperatif_toplama_noktasi.sql) testleri.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000fe01', 'kurucu@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000fe02', 'mudur@koop-a.test', now()),
  ('00000000-0000-0000-0000-00000000fe03', 'mudur@koop-b.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000fe01');

create or replace function pg_temp.olarak(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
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
create or replace function pg_temp.nokta(p_calisan uuid) returns int language sql security definer as $$
  select count(*)::int from public.kooperatif_konum where calisan_id = p_calisan $$;
grant execute on function pg_temp.nokta(uuid) to authenticated;
-- bugünün ISO günü (Türkiye saatiyle)
create or replace function pg_temp.bugun_gun() returns smallint language sql as $$ select extract(isodow from (now() at time zone 'Europe/Istanbul'))::smallint $$;
grant execute on function pg_temp.bugun_gun() to authenticated;

select pg_temp.olarak('00000000-0000-0000-0000-00000000fe01');
insert into _k select 'a', public.platform_kooperatif_kaydet(null, 'A Kooperatifi', 'Konya', '', 'mudur@koop-a.test');
insert into _k select 'b', public.platform_kooperatif_kaydet(null, 'B Kooperatifi', 'Sivas', '', 'mudur@koop-b.test');
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe03');
do $$ begin perform public.kooperatif_bilgisi(); end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe02');
do $$ begin perform public.kooperatif_bilgisi(); end $$;
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) select pg_temp.k('a'), g::text, 'Üye ' || g from generate_series(1, 3) g;
insert into _k select 'u' || uye_no, id from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('a');
insert into _k select 'ali', public.koop_calisan_ac(pg_temp.k('a'), 'ali.nokta', 'Ali Toplayıcı', null, 'personel', 'gecici123');
insert into _k select 'ayse', public.koop_calisan_ac(pg_temp.k('a'), 'ayse.nokta', 'Ayşe Yönetici', null, 'yonetici', 'gecici123');
reset role;
insert into _k select 'ali_u', pg_temp.kullanici('ali.nokta');
insert into _k select 'ayse_u', pg_temp.kullanici('ayse.nokta');


create or replace function pg_temp.uye(p uuid) returns record language sql security definer as $$
  select nokta_lat, nokta_lng, nokta_onay from public.kooperatif_uyeleri where id = p $$;
create or replace function pg_temp.uye_j(p uuid) returns jsonb language sql security definer as $$
  select jsonb_build_object('lat', nokta_lat, 'lng', nokta_lng, 'onay', nokta_onay) from public.kooperatif_uyeleri where id = p $$;
grant execute on function pg_temp.uye_j(uuid) to authenticated;
create or replace function pg_temp.son_kayit() returns jsonb language sql security definer as $$
  select jsonb_build_object('uzak', uzak, 'mesafe_m', mesafe_m) from public.kooperatif_konum order by id desc limit 1 $$;
grant execute on function pg_temp.son_kayit() to authenticated;

-- mesai bugünü kapsar, toplayıcı onay verir
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe02');
select public.koop_mesai_kaydet(pg_temp.k('a'), array[pg_temp.bugun_gun()], '00:00', '23:59:59');
select pg_temp.olarak(pg_temp.k('ali_u'));
select public.koop_konum_onay(pg_temp.k('a'), true);

-- 1: üyenin ilk süt kaydı yeri toplama noktası olarak önerilir (onaysız); doğruluk kötüyse önerilmez; ara nokta önermez
do $$ declare a uuid := pg_temp.k('a'); begin
  perform public.koop_konum_ekle(a, 37.6, 34.1, 10, 'ara', pg_temp.k('u1'));
  if pg_temp.uye_j(pg_temp.k('u1'))->>'lat' is not null then raise exception 'T1 ara nokta öneri yaptı'; end if;
  perform public.koop_konum_ekle(a, 37.6, 34.1, 250, 'kayit', pg_temp.k('u1'));
  if pg_temp.uye_j(pg_temp.k('u1'))->>'lat' is not null then raise exception 'T1 kötü doğrulukla öneri yapıldı'; end if;
  perform public.koop_konum_ekle(a, 37.5001234567, 34.0001, 12, 'kayit', pg_temp.k('u1'));
  if pg_temp.uye_j(pg_temp.k('u1')) <> '{"lat": 37.500123, "lng": 34.0001, "onay": false}'::jsonb then raise exception 'T1 öneri: %', pg_temp.uye_j(pg_temp.k('u1')); end if;
  -- ikinci kayıt öneriyi değiştirmez; nokta onaysızken uzak işareti konmaz ama mesafe yazılır
  perform public.koop_konum_ekle(a, 37.52, 34.0001, 12, 'kayit', pg_temp.k('u1'));
  if (pg_temp.uye_j(pg_temp.k('u1'))->>'lat')::numeric <> 37.500123 then raise exception 'T1 öneri değişti'; end if;
  if (pg_temp.son_kayit()->>'uzak')::boolean or (pg_temp.son_kayit()->>'mesafe_m')::int not between 2180 and 2240 then raise exception 'T1 onaysız nokta: %', pg_temp.son_kayit(); end if;
  -- toplayıcı noktayı onaylayamaz
  begin perform public.koop_uye_nokta(a, pg_temp.k('u1'), 37.5, 34.0); raise exception 'T1 toplayıcı onayladı'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (1, 'Üyenin ilk süt kaydının yeri toplama noktası olarak önerilir (onaysız); ara nokta ve 100 m''den kötü doğruluk öneri yapmaz; toplayıcı onaylayamaz', 'geçti');
end $$;

-- 2: yönetici onaylayınca eski kayıtlar yeniden hesaplanır; sınırdan uzak kayıt işaretlenir, yakın kayıt işaretlenmez
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe02');
do $$ declare a uuid := pg_temp.k('a'); j jsonb; n jsonb; begin
  j := public.koop_konumlar(a, public._tr_bugun());
  if jsonb_array_length(j->'uyeler') <> 1 or (j->'uyeler'->0->>'onay')::boolean or j->'uyeler'->0->>'ad' <> '1 – Üye 1' then raise exception 'T2 öneri listesi: %', j->'uyeler'; end if;
  if (j->'mesai'->>'uzak_m')::int <> 1000 then raise exception 'T2 varsayılan sınır: %', j->'mesai'; end if;
  perform public.koop_uye_nokta(a, pg_temp.k('u1'), 37.500123, 34.0001);
  j := public.koop_konumlar(a, public._tr_bugun());
  if not (j->'uyeler'->0->>'onay')::boolean then raise exception 'T2 onaylanmadı'; end if;
  -- 4 nokta: ara, kayıt(kötü doğruluk, ~11 km uzak ama ±250), kayıt (öneri yeri), kayıt (2,2 km)
  n := j->'noktalar';
  if (n->3->>'uzak')::boolean is not true or (n->2->>'uzak')::boolean or (n->2->>'mesafe_m')::int <> 0 or (n->0->>'uzak')::boolean then raise exception 'T2 yeniden hesap: %', n; end if;
  if n->3->>'uye_id' <> pg_temp.k('u1')::text then raise exception 'T2 uye_id: %', n->3; end if;
  insert into _sonuc values (2, 'Yönetici öneriyi onaylayınca o üyenin eski süt kayıtları yeniden hesaplanır: 1 km''den uzak olan "uzak kayıt" olur, yakın olan olmaz', 'geçti');
end $$;

-- 3: yeni kayıtlar: konum doğruluğu payı düşülür; 900 m uzak değil, 1,3 km uzak
select pg_temp.olarak(pg_temp.k('ali_u'));
do $$ declare a uuid := pg_temp.k('a'); begin
  perform public.koop_konum_ekle(a, 37.508223, 34.0001, 10, 'kayit', pg_temp.k('u1'));   -- ~900 m
  if (pg_temp.son_kayit()->>'uzak')::boolean then raise exception 'T3 900 m uzak sayıldı: %', pg_temp.son_kayit(); end if;
  perform public.koop_konum_ekle(a, 37.511823, 34.0001, 10, 'kayit', pg_temp.k('u1'));   -- ~1300 m
  if not (pg_temp.son_kayit()->>'uzak')::boolean then raise exception 'T3 1,3 km uzak sayılmadı: %', pg_temp.son_kayit(); end if;
  perform public.koop_konum_ekle(a, 37.511823, 34.0001, 400, 'kayit', pg_temp.k('u1'));  -- 1300 m ama ±400 m
  if (pg_temp.son_kayit()->>'uzak')::boolean then raise exception 'T3 doğruluk payı düşülmedi'; end if;
  insert into _sonuc values (3, 'Yeni süt kaydı onaylı noktaya 1 km''den uzaksa işaretlenir; konum doğruluğu payı düşülür (yanlış alarm olmaz)', 'geçti');
end $$;

-- 4: sınır değiştirilince kayıtlar yeniden hesaplanır; sınır aralığı denetlenir; mesaisiz kooperatifte sınır kaydedilmez
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe02');
do $$ declare a uuid := pg_temp.k('a'); j jsonb; begin
  perform public.koop_uzak_sinir_kaydet(a, 2000);
  j := public.koop_konumlar(a, public._tr_bugun());
  if (j->'mesai'->>'uzak_m')::int <> 2000 then raise exception 'T4 sınır: %', j->'mesai'; end if;
  if (select count(*) from jsonb_array_elements(j->'noktalar') x where (x->>'uzak')::boolean) <> 2 then raise exception 'T4 2 km ile yeniden hesap: %', j->'noktalar'; end if;
  perform public.koop_uzak_sinir_kaydet(a, 500);
  if (select count(*) from jsonb_array_elements(public.koop_konumlar(a, public._tr_bugun())->'noktalar') x where (x->>'uzak')::boolean) <> 5 then raise exception 'T4 500 m ile yeniden hesap'; end if;
  begin perform public.koop_uzak_sinir_kaydet(a, 50); raise exception 'T4 50 m kabul edildi'; exception when raise_exception then null; end;
  perform public.koop_uzak_sinir_kaydet(a, 1000);
  insert into _sonuc values (4, 'Uzak kayıt sınırı değiştirilince kayıtlar yeniden hesaplanır; 100 m – 20 km dışı reddedilir', 'geçti');
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe03');
do $$ begin
  begin perform public.koop_uzak_sinir_kaydet(pg_temp.k('b'), 1000); raise exception 'T4 mesaisiz sınır'; exception when raise_exception then null; end;
  if exists (select 1 from public.kooperatif_mesai where kooperatif_id = pg_temp.k('b')) then raise exception 'T4 mesai satırı açıldı'; end if;
  begin perform public.koop_uye_nokta(pg_temp.k('a'), pg_temp.k('u1'), null, null); raise exception 'T4 başka kooperatif noktayı sildi'; exception when insufficient_privilege then null; end;
  begin perform public.koop_uzak_sinir_kaydet(pg_temp.k('a'), 1000); raise exception 'T4 başka kooperatif sınırı değiştirdi'; exception when insufficient_privilege then null; end;
end $$;

-- 5: nokta kaldırılınca uzak işaretleri kalkar ve sonraki kayıt yeniden önerir; yönetici noktayı elle de koyabilir; doğrudan güncelleme yalnız yöneticide
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe02');
do $$ declare a uuid := pg_temp.k('a'); begin
  perform public.koop_uye_nokta(a, pg_temp.k('u1'), null, null);
  if pg_temp.uye_j(pg_temp.k('u1')) <> '{"lat": null, "lng": null, "onay": false}'::jsonb then raise exception 'T5 kaldırılmadı'; end if;
  if exists (select 1 from public.kooperatif_konum where uzak or mesafe_m is not null) then raise exception 'T5 uzak işaretleri kalmadı'; end if;
  begin perform public.koop_uye_nokta(a, pg_temp.k('u1'), 37.5, null); raise exception 'T5 yarım konum'; exception when raise_exception then null; end;
  perform public.koop_uye_nokta(a, pg_temp.k('u2'), 37.61, 34.21);
  if pg_temp.uye_j(pg_temp.k('u2')) <> '{"lat": 37.61, "lng": 34.21, "onay": true}'::jsonb then raise exception 'T5 elle nokta: %', pg_temp.uye_j(pg_temp.k('u2')); end if;
end $$;
select pg_temp.olarak(pg_temp.k('ali_u'));
do $$ declare a uuid := pg_temp.k('a'); begin
  perform public.koop_konum_ekle(a, 37.53, 34.03, 9, 'kayit', pg_temp.k('u1'));
  if pg_temp.uye_j(pg_temp.k('u1')) <> '{"lat": 37.53, "lng": 34.03, "onay": false}'::jsonb then raise exception 'T5 yeniden öneri: %', pg_temp.uye_j(pg_temp.k('u1')); end if;
  update public.kooperatif_uyeleri set nokta_onay = true, nokta_lat = 1, nokta_lng = 1 where kooperatif_id = a;
  if (pg_temp.uye_j(pg_temp.k('u1'))->>'onay')::boolean then raise exception 'T5 toplayıcı doğrudan onayladı'; end if;
  insert into _sonuc values (5, 'Nokta kaldırılınca uzak işaretleri kalkar, sonraki süt kaydı yeniden önerir; yönetici noktayı elle koyabilir; toplayıcı üye satırını doğrudan değiştiremez', 'geçti');
end $$;

reset role;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
