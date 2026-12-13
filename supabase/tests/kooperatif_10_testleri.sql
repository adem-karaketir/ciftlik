-- Agrovia kooperatif mesai saatleri ve toplayıcı konumu (20270108000001_kooperatif_konum.sql) testleri.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000fd01', 'kurucu@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000fd02', 'mudur@koop-a.test', now()),
  ('00000000-0000-0000-0000-00000000fd03', 'mudur@koop-b.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000fd01');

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

select pg_temp.olarak('00000000-0000-0000-0000-00000000fd01');
insert into _k select 'a', public.platform_kooperatif_kaydet(null, 'A Kooperatifi', 'Konya', '', 'mudur@koop-a.test');
insert into _k select 'b', public.platform_kooperatif_kaydet(null, 'B Kooperatifi', 'Sivas', '', 'mudur@koop-b.test');
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd03');
do $$ begin perform public.kooperatif_bilgisi(); end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
do $$ begin perform public.kooperatif_bilgisi(); end $$;
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) select pg_temp.k('a'), g::text, 'Üye ' || g from generate_series(1, 2) g;
insert into _k select 'u' || uye_no, id from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('a');
insert into _k select 'ali', public.koop_calisan_ac(pg_temp.k('a'), 'ali.konum', 'Ali Toplayıcı', null, 'personel', 'gecici123');
insert into _k select 'ayse', public.koop_calisan_ac(pg_temp.k('a'), 'ayse.konum', 'Ayşe Yönetici', null, 'yonetici', 'gecici123');
reset role;
insert into _k select 'ali_u', pg_temp.kullanici('ali.konum');
insert into _k select 'ayse_u', pg_temp.kullanici('ayse.konum');

-- 1: mesai girilmeden konum alınmaz; yalnız yönetici mesai girer; kurallar uygulanır
select pg_temp.olarak(pg_temp.k('ali_u'));
do $$ declare j jsonb := public.koop_konum_ben(pg_temp.k('a')); begin
  if j->'mesai' <> 'null'::jsonb or (j->>'mesaide')::boolean or j->>'onay' is not null or not (j->>'toplayici')::boolean then raise exception 'T1 başlangıç durumu: %', j; end if;
  perform public.koop_konum_onay(pg_temp.k('a'), true);
  if public.koop_konum_ekle(pg_temp.k('a'), 37.5, 34.0, 12) <> 'mesai_disi' then raise exception 'T1 mesai yokken konum alındı'; end if;
  begin perform public.koop_mesai_kaydet(pg_temp.k('a'), '{1,2,3}', '06:00', '18:00'); raise exception 'T1 toplayıcı mesai girdi';
  exception when insufficient_privilege then null; end;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd03');
do $$ begin
  begin perform public.koop_mesai_kaydet(pg_temp.k('a'), '{1,2,3}', '06:00', '18:00'); raise exception 'T1 başka kooperatif mesai girdi';
  exception when insufficient_privilege then null; end;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
do $$ begin
  begin perform public.koop_mesai_kaydet(pg_temp.k('a'), '{1}', '18:00', '06:00'); raise exception 'T1 ters saat kabul edildi'; exception when raise_exception then null; end;
  begin perform public.koop_mesai_kaydet(pg_temp.k('a'), '{}', '06:00', '18:00'); raise exception 'T1 gün yok kabul edildi'; exception when raise_exception then null; end;
  begin perform public.koop_mesai_kaydet(pg_temp.k('a'), '{8}', '06:00', '18:00'); raise exception 'T1 geçersiz gün kabul edildi'; exception when check_violation then null; end;
  perform public.koop_mesai_kaydet(pg_temp.k('a'), '{6,1,2,2,3,4,5}', '06:00', '18:30');
  if not (public.koop_konumlar(pg_temp.k('a'), public._tr_bugun())->'mesai' @> '{"gunler": [1, 2, 3, 4, 5, 6], "bas": "06:00", "bit": "18:30"}'::jsonb) then
    raise exception 'T1 mesai kaydı: %', public.koop_konumlar(pg_temp.k('a'), public._tr_bugun())->'mesai'; end if;
  insert into _sonuc values (1, 'Mesai girilmeden konum alınmaz; mesaiyi yalnız o kooperatifin yöneticisi girer; ters saat, boş veya geçersiz gün reddedilir', 'geçti');
end $$;

-- 2: mesai saati hesabı (Türkiye saatiyle; bitiş saati dahil değil)
reset role;
do $$ declare a uuid := pg_temp.k('a'); begin
  -- 2026-12-14 Pazartesi
  if not public._koop_mesaide(a, '2026-12-14 06:00:00+03') then raise exception 'T2 başlangıç'; end if;
  if public._koop_mesaide(a, '2026-12-14 05:59:00+03') then raise exception 'T2 erken'; end if;
  if not public._koop_mesaide(a, '2026-12-14 18:29:00+03') or public._koop_mesaide(a, '2026-12-14 18:30:00+03') then raise exception 'T2 bitiş'; end if;
  if public._koop_mesaide(a, '2026-12-13 10:00:00+03') then raise exception 'T2 pazar mesai değil'; end if;
  if not public._koop_mesaide(a, '2026-12-14 04:00:00+00') then raise exception 'T2 saat dilimi (UTC 04:00 = TR 07:00)'; end if;
  if public._koop_mesaide(pg_temp.k('b'), '2026-12-14 10:00:00+03') then raise exception 'T2 mesaisi olmayan kooperatif'; end if;
  insert into _sonuc values (2, 'Mesai Türkiye saatiyle hesaplanır: seçili gün, başlangıç dahil, bitiş hariç; mesaisi girilmemiş kooperatifte hiç mesai yok', 'geçti');
end $$;

-- 3: mesai saatinde (bugünü kapsayan mesai) onaylı toplayıcının konumu kaydedilir; sıklık sınırı; süt kaydı anı
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
select public.koop_mesai_kaydet(pg_temp.k('a'), array[pg_temp.bugun_gun()], '00:00', '23:59:59');
select pg_temp.olarak(pg_temp.k('ali_u'));
do $$ declare a uuid := pg_temp.k('a'); begin
  if not (public.koop_konum_ben(a)->>'mesaide')::boolean then raise exception 'T3 mesaide değil'; end if;
  if public.koop_konum_ekle(a, 37.512345678, 34.04, 15) <> 'kaydedildi' then raise exception 'T3 kaydedilmedi'; end if;
  if public.koop_konum_ekle(a, 37.513, 34.041, 15) <> 'sik' then raise exception 'T3 sıklık sınırı yok'; end if;
  if public.koop_konum_ekle(a, 37.514, 34.042, 8, 'kayit', pg_temp.k('u2')) <> 'kaydedildi' then raise exception 'T3 süt kaydı anı kaydedilmedi'; end if;
  begin perform public.koop_konum_ekle(a, 91, 34, 5, 'kayit'); raise exception 'T3 geçersiz enlem'; exception when raise_exception then null; end;
  begin perform public.koop_konum_ekle(a, 37, 34, 5, 'baska'); raise exception 'T3 geçersiz tür'; exception when raise_exception then null; end;
  if pg_temp.nokta(pg_temp.k('ali')) <> 2 then raise exception 'T3 nokta sayısı %', pg_temp.nokta(pg_temp.k('ali')); end if;
  -- toplayıcı konumları okuyamaz
  if (select count(*) from public.kooperatif_konum) <> 0 then raise exception 'T3 toplayıcı konum tablosunu okudu'; end if;
  begin perform public.koop_konumlar(a, public._tr_bugun()); raise exception 'T3 toplayıcı haritayı aldı'; exception when insufficient_privilege then null; end;
  begin insert into public.kooperatif_konum (kooperatif_id, calisan_id, lat, lng) values (a, pg_temp.k('ali'), 1, 1); raise exception 'T3 doğrudan ekledi';
  exception when insufficient_privilege then null; end;
  insert into _sonuc values (3, 'Mesai saatinde onaylı toplayıcının konumu kaydedilir; ara nokta en sık dakikada bir; süt kaydı anı üyeyle kaydedilir; geçersiz konum reddedilir; toplayıcı konumları okuyamaz, tabloya doğrudan yazamaz', 'geçti');
end $$;

-- 4: onay geri alınınca konum alınmaz; yöneticinin kendi konumu alınmaz; başka kooperatifin çalışanı ekleyemez
do $$ declare a uuid := pg_temp.k('a'); begin
  perform public.koop_konum_onay(a, false);
  if public.koop_konum_ekle(a, 37.6, 34.1, 10, 'kayit') <> 'onay_yok' then raise exception 'T4 onaysız konum'; end if;
  if public.koop_konum_ben(a)->>'onay' is not null then raise exception 'T4 onay kalktı mı'; end if;
  perform public.koop_konum_onay(a, true);
end $$;
select pg_temp.olarak(pg_temp.k('ayse_u'));
do $$ begin
  perform public.koop_konum_onay(pg_temp.k('a'), true);
  if public.koop_konum_ekle(pg_temp.k('a'), 37.6, 34.1, 10, 'kayit') <> 'toplayici_degil' then raise exception 'T4 yönetici konumu alındı'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd03');
do $$ begin
  begin perform public.koop_konum_ekle(pg_temp.k('a'), 37.6, 34.1, 10, 'kayit'); raise exception 'T4 başka kooperatif ekledi'; exception when insufficient_privilege then null; end;
  begin perform public.koop_konumlar(pg_temp.k('a'), public._tr_bugun()); raise exception 'T4 başka kooperatif haritayı aldı'; exception when insufficient_privilege then null; end;
  if (select count(*) from public.kooperatif_konum) <> 0 then raise exception 'T4 başka kooperatif konumları okudu'; end if;
  insert into _sonuc values (4, 'Onay geri alınınca konum alınmaz; yöneticinin kendi konumu alınmaz; başka kooperatif konum ekleyemez ve göremez', 'geçti');
end $$;

-- 5: mesai dışında (bugün mesai günü değilken) konum reddedilir
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
select public.koop_mesai_kaydet(pg_temp.k('a'), array[(pg_temp.bugun_gun() % 7) + 1]::smallint[], '00:00', '23:59:59');
select pg_temp.olarak(pg_temp.k('ali_u'));
do $$ begin
  if public.koop_konum_ekle(pg_temp.k('a'), 37.6, 34.1, 10, 'kayit') <> 'mesai_disi' then raise exception 'T5 mesai dışı konum alındı'; end if;
  if (public.koop_konum_ben(pg_temp.k('a'))->>'mesaide')::boolean then raise exception 'T5 mesaide görünüyor'; end if;
  insert into _sonuc values (5, 'Mesai günü olmayan günde konum reddedilir', 'geçti');
end $$;

-- 6: yönetici günün konumlarını, toplayıcıların onay durumunu ve son konum zamanını görür; pasif çalışan da listede
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
do $$ declare j jsonb := public.koop_konumlar(pg_temp.k('a'), public._tr_bugun()); c jsonb; begin
  if jsonb_array_length(j->'noktalar') <> 2 then raise exception 'T6 nokta: %', j->'noktalar'; end if;
  if (j->'noktalar'->0->>'lat')::numeric <> 37.512346 then raise exception 'T6 yuvarlama: %', j->'noktalar'->0; end if;
  if j->'noktalar'->1->>'kaynak' <> 'kayit' or j->'noktalar'->1->>'uye' <> '2 – Üye 2' then raise exception 'T6 kayıt noktası: %', j->'noktalar'->1; end if;
  if jsonb_array_length(j->'calisanlar') <> 1 then raise exception 'T6 yalnız toplayıcılar listelenir: %', j->'calisanlar'; end if;
  c := j->'calisanlar'->0;
  if c->>'ad' <> 'Ali Toplayıcı' or c->>'onay' is null or c->>'son' is null then raise exception 'T6 çalışan: %', c; end if;
  if jsonb_array_length(public.koop_konumlar(pg_temp.k('a'), public._tr_bugun() - 1)->'noktalar') <> 0 then raise exception 'T6 dünün noktaları'; end if;
  if (select count(*) from public.kooperatif_konum) <> 2 then raise exception 'T6 yönetici tabloyu okuyamadı'; end if;
  insert into _sonuc values (6, 'Yönetici günün konumlarını (süt kaydı anında üye adıyla), toplayıcıların onay durumunu ve son konum zamanını görür', 'geçti');
end $$;

-- 7: 90 günden eski kayıtlar yeni kayıtta silinir; çalışan silinince konumları da silinir
reset role;
update public.kooperatif_konum set zaman = now() - interval '91 days' where kaynak = 'ara';
select public.koop_mesai_kaydet(pg_temp.k('a'), array[pg_temp.bugun_gun()], '00:00', '23:59:59') from (select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02')) x;
select pg_temp.olarak(pg_temp.k('ali_u'));
do $$ begin
  if public.koop_konum_ekle(pg_temp.k('a'), 37.7, 34.2, 10, 'kayit') <> 'kaydedildi' then raise exception 'T7 kaydedilmedi'; end if;
  if pg_temp.nokta(pg_temp.k('ali')) <> 2 then raise exception 'T7 eski kayıt silinmedi: %', pg_temp.nokta(pg_temp.k('ali')); end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
do $$ begin
  perform public.koop_calisan_sil(pg_temp.k('a'), pg_temp.k('ali'));
  if pg_temp.nokta(pg_temp.k('ali')) <> 0 then raise exception 'T7 silinen çalışanın konumları kaldı'; end if;
  insert into _sonuc values (7, '90 günden eski konumlar yeni kayıtta silinir; çalışan silinince konumları da silinir', 'geçti');
end $$;

reset role;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
