-- Agrovia 88. veritabanı dosyası (20270228000001_mustahsil_dokumu.sql, Sürüm 5.22) testleri.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000e801', 'kurucu@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000e802', 'mudur@koop-p.test', now()),
  ('00000000-0000-0000-0000-00000000e803', 'mudur@koop-r.test', now()),
  ('00000000-0000-0000-0000-00000000e804', 'sutcu@koop-p.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000e801');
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
create temp table _t as select date_trunc('month', public._tr_bugun())::date bu, (date_trunc('month', public._tr_bugun()) - interval '1 month')::date once;
grant select on _t to authenticated;
select pg_temp.olarak('00000000-0000-0000-0000-00000000e801');
insert into _k select 'a', public.platform_kooperatif_kaydet(null, 'P Kooperatifi', 'Konya', '', 'mudur@koop-p.test');
insert into _k select 'b', public.platform_kooperatif_kaydet(null, 'R Kooperatifi', 'Konya', '', 'mudur@koop-r.test');
reset role;
insert into public.kooperatif_yetkilileri (kooperatif_id, eposta, user_id, rol, ad) values (pg_temp.k('a'), 'sutcu@koop-p.test', '00000000-0000-0000-0000-00000000e804', 'personel', 'Sütçü');
select pg_temp.olarak('00000000-0000-0000-0000-00000000e803');
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) values (pg_temp.k('b'), '9', 'R Üye');
insert into _k select 'ur', id from public.kooperatif_uyeleri where uye_no = '9';
select pg_temp.olarak('00000000-0000-0000-0000-00000000e802');
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) values (pg_temp.k('a'), '1', 'Üye 1'), (pg_temp.k('a'), '2', 'Üye 2');
insert into _k select 'u' || uye_no, id from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('a');

insert into public.kooperatif_mustahsil_oran (kooperatif_id, ay, stopaj, bagkur, borsa) select pg_temp.k('a'), once, 1, 2, 0.125 from _t;
insert into public.kooperatif_mustahsil_uye (kooperatif_id, uye_id, ay, bagkur_yok) select pg_temp.k('a'), pg_temp.k('u1'), once, true from _t;
update public.kooperatif_mustahsil_oran set stopaj = 1.5;
do $$ begin
  if (select stopaj || '/' || borsa from public.kooperatif_mustahsil_oran) <> '1.500/0.125' then raise exception 'T1'; end if;
  begin insert into public.kooperatif_mustahsil_oran (kooperatif_id, ay, stopaj) select pg_temp.k('a'), bu, 21 from _t; raise exception 'T1 yüksek oran'; exception when check_violation then null; end;
  begin insert into public.kooperatif_mustahsil_oran (kooperatif_id, ay, stopaj) select pg_temp.k('a'), bu, -1 from _t; raise exception 'T1 eksi oran'; exception when check_violation then null; end;
  begin insert into public.kooperatif_mustahsil_oran (kooperatif_id, ay) select pg_temp.k('a'), once + 1 from _t; raise exception 'T1 ayın ikisi'; exception when check_violation then null; end;
  begin insert into public.kooperatif_mustahsil_oran (kooperatif_id, ay) select pg_temp.k('a'), (bu + interval '1 month')::date from _t; raise exception 'T1 ileri ay'; exception when invalid_parameter_value then null; end;
  insert into _sonuc values (1, 'Yönetici oranı yazar ve değiştirir; %20 üstü, eksi, ay başı olmayan ve ileri ay reddedilir', 'geçti');
end $$;
do $$ begin
  begin insert into public.kooperatif_mustahsil_uye (kooperatif_id, uye_id, ay, bagkur_yok) select pg_temp.k('a'), pg_temp.k('ur'), once, true from _t;
    raise exception 'T2 başka kooperatifin üyesi'; exception when insufficient_privilege then null; end;
  begin insert into public.kooperatif_mustahsil_oran (kooperatif_id, ay, stopaj) select pg_temp.k('b'), once, 1 from _t;
    raise exception 'T2 başka kooperatif'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (2, 'Başka kooperatife veya onun üyesine yazılamaz', 'geçti');
end $$;
-- Kesinti: aynı ay ikinci kez yazılamaz; iptal edilince yeniden yazılabilir; başka ay ve başka açıklama serbest
do $$ declare s jsonb := jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u1'), 'tutar', 100)); g date := public._tr_bugun(); v uuid; n int;
begin
  perform public.koop_cari_ekle(pg_temp.k('a'), 'kesinti', g, 'Müstahsil kesintisi – Kasım 2026', s);
  begin perform public.koop_cari_ekle(pg_temp.k('a'), 'kesinti', g, 'Müstahsil kesintisi – Kasım 2026', s || jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u2'), 'tutar', 50)));
    raise exception 'T3 ikinci kez yazıldı'; exception when unique_violation then null; end;
  if exists (select 1 from public.kooperatif_cari where uye_id = pg_temp.k('u2')) then raise exception 'T3 listenin yarısı yazıldı'; end if;
  perform public.koop_cari_ekle(pg_temp.k('a'), 'kesinti', g, 'Müstahsil kesintisi – Aralık 2026', s);
  perform public.koop_cari_ekle(pg_temp.k('a'), 'kesinti', g, '2027 aidatı', s);
  perform public.koop_cari_ekle(pg_temp.k('a'), 'kesinti', g, '2027 aidatı', s);
  select id into v from public.kooperatif_cari where aciklama = 'Müstahsil kesintisi – Kasım 2026';
  perform public.koop_cari_iptal(v, 'oran yanlış');
  perform public.koop_cari_ekle(pg_temp.k('a'), 'kesinti', g, 'Müstahsil kesintisi – Kasım 2026', s);
  select count(*) into n from public.kooperatif_cari where not iptal and tutar = -100;
  if n <> 4 then raise exception 'T3 satır sayısı %', n; end if;
  insert into _sonuc values (3, 'Aynı ayın kesintisi üyeye iki kez yazılamaz (listenin tamamı geri alınır); iptalden sonra yazılır; öteki kesintiler etkilenmez', 'geçti');
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000e803');
do $$ begin
  if exists (select 1 from public.kooperatif_mustahsil_oran) or exists (select 1 from public.kooperatif_mustahsil_uye) then raise exception 'T4 başka kooperatif gördü'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000e804');
do $$ begin
  if exists (select 1 from public.kooperatif_mustahsil_oran) or exists (select 1 from public.kooperatif_mustahsil_uye) then raise exception 'T4 toplayıcı gördü'; end if;
  begin insert into public.kooperatif_mustahsil_oran (kooperatif_id, ay) select pg_temp.k('a'), bu from _t; raise exception 'T4 toplayıcı yazdı'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (4, 'Başka kooperatifin yöneticisi ve süt toplayıcı oranları göremez, yazamaz', 'geçti');
end $$;
reset role; set local role anon;
do $$ begin
  begin perform 1 from public.kooperatif_mustahsil_oran; raise exception 'T5 girişsiz okudu'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (5, 'Giriş yapmamış kişi tablolara erişemez', 'geçti');
end $$;
reset role;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
