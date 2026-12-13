-- Agrovia süt toplama rotaları (20270110000001_kooperatif_rota.sql) testleri.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000fc01', 'kurucu@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000fc02', 'mudur@koop-a.test', now()),
  ('00000000-0000-0000-0000-00000000fc03', 'mudur@koop-b.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000fc01');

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

select pg_temp.olarak('00000000-0000-0000-0000-00000000fc01');
insert into _k select 'a', public.platform_kooperatif_kaydet(null, 'A Kooperatifi', 'Konya', '', 'mudur@koop-a.test');
insert into _k select 'b', public.platform_kooperatif_kaydet(null, 'B Kooperatifi', 'Sivas', '', 'mudur@koop-b.test');
select pg_temp.olarak('00000000-0000-0000-0000-00000000fc03');
do $$ begin perform public.kooperatif_bilgisi(); end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fc02');
do $$ begin perform public.kooperatif_bilgisi(); end $$;
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) select pg_temp.k('a'), g::text, 'Üye ' || g from generate_series(1, 5) g;
insert into _k select 'u' || uye_no, id from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('a');
insert into _k select 'ali', public.koop_calisan_ac(pg_temp.k('a'), 'ali.rota', 'Ali Toplayıcı', null, 'personel', 'gecici123');
insert into _k select 'ayse', public.koop_calisan_ac(pg_temp.k('a'), 'ayse.rota', 'Ayşe Yönetici', null, 'yonetici', 'gecici123');
insert into _k select 'veli', public.koop_calisan_ac(pg_temp.k('a'), 'veli.rota', 'Veli Toplayıcı', null, 'personel', 'gecici123');
reset role;
insert into _k select 'ali_u', pg_temp.kullanici('ali.rota');
insert into _k select 'ayse_u', pg_temp.kullanici('ayse.rota');
insert into _k select 'veli_u', pg_temp.kullanici('veli.rota');


create or replace function pg_temp.top(p uuid) returns uuid language sql security definer as $$ select toplayici_id from public.kooperatif_uyeleri where id = p $$;
grant execute on function pg_temp.top(uuid) to authenticated;
create or replace function pg_temp.durak(p uuid) returns text language sql security definer as $$
  select coalesce(string_agg(u.uye_no, ',' order by d.sira), '') from public.kooperatif_rota_durak d join public.kooperatif_uyeleri u on u.id = d.uye_id where d.rota_id = p $$;
grant execute on function pg_temp.durak(uuid) to authenticated;

-- 1: rotayı yalnız yönetici kurar; toplayıcı geçerli süt toplayıcı olmalı; seçili günlerde gün şart
select pg_temp.olarak('00000000-0000-0000-0000-00000000fc02');
do $$ declare a uuid := pg_temp.k('a'); begin
  insert into _k select 'r1', public.koop_rota_kaydet(a, null, ' Yeşilova sabah ', pg_temp.k('ali'), 'sabah', 'her_gun', null, null);
  insert into _k select 'r2', public.koop_rota_kaydet(a, null, 'Yayla', pg_temp.k('ali'), 'gun', 'iki_gunde', null, '2026-12-01');
  begin perform public.koop_rota_kaydet(a, null, 'X', pg_temp.k('ayse'), 'gun', 'her_gun', null, null); raise exception 'T1 yönetici toplayıcı oldu'; exception when no_data_found then null; end;
  begin perform public.koop_rota_kaydet(a, null, 'X', null, 'gun', 'gunler', '{}', null); raise exception 'T1 gün yok'; exception when raise_exception then null; end;
  begin perform public.koop_rota_kaydet(a, null, '  ', null, 'gun', 'her_gun', null, null); raise exception 'T1 ad yok'; exception when raise_exception then null; end;
  begin perform public.koop_rota_kaydet(a, null, 'X', null, 'gece', 'her_gun', null, null); raise exception 'T1 vakit'; exception when raise_exception then null; end;
  if (select ad from public.kooperatif_rota where id = pg_temp.k('r1')) <> 'Yeşilova sabah' then raise exception 'T1 ad kırpılmadı'; end if;
end $$;
select pg_temp.olarak(pg_temp.k('ali_u'));
do $$ begin
  begin perform public.koop_rota_kaydet(pg_temp.k('a'), null, 'Benim', pg_temp.k('ali'), 'gun', 'her_gun', null, null); raise exception 'T1 toplayıcı rota kurdu';
  exception when insufficient_privilege then null; end;
  insert into _sonuc values (1, 'Rotayı yalnız yönetici kurar; rotanın toplayıcısı aktif süt toplayıcı olmalı; ad, vakit ve seçili gün denetlenir', 'geçti');
end $$;

-- 2: durak sırası; üyeler rotanın toplayıcısına geçer; bir üye yalnız bir rotada (başka rotaya eklenince taşınır)
select pg_temp.olarak('00000000-0000-0000-0000-00000000fc02');
do $$ declare a uuid := pg_temp.k('a'); begin
  perform public.koop_rota_duraklar(a, pg_temp.k('r1'), array[pg_temp.k('u3'), pg_temp.k('u1'), pg_temp.k('u2'), pg_temp.k('u1')]);
  if pg_temp.durak(pg_temp.k('r1')) <> '3,1,2' then raise exception 'T2 sıra: %', pg_temp.durak(pg_temp.k('r1')); end if;
  if pg_temp.top(pg_temp.k('u1')) is distinct from pg_temp.k('ali') or pg_temp.top(pg_temp.k('u3')) is distinct from pg_temp.k('ali') then raise exception 'T2 toplayıcı atanmadı'; end if;
  perform public.koop_rota_duraklar(a, pg_temp.k('r2'), array[pg_temp.k('u2'), pg_temp.k('u4')]);
  if pg_temp.durak(pg_temp.k('r1')) <> '3,1' or pg_temp.durak(pg_temp.k('r2')) <> '2,4' then raise exception 'T2 taşıma: % / %', pg_temp.durak(pg_temp.k('r1')), pg_temp.durak(pg_temp.k('r2')); end if;
  -- listeden çıkan üyenin toplayıcısı kalır
  perform public.koop_rota_duraklar(a, pg_temp.k('r1'), array[pg_temp.k('u1'), pg_temp.k('u3')]);
  perform public.koop_rota_duraklar(a, pg_temp.k('r1'), array[pg_temp.k('u1')]);
  if pg_temp.durak(pg_temp.k('r1')) <> '1' or pg_temp.top(pg_temp.k('u3')) is distinct from pg_temp.k('ali') then raise exception 'T2 çıkarma'; end if;
  begin perform public.koop_rota_duraklar(a, pg_temp.k('r1'), array[gen_random_uuid()]); raise exception 'T2 yabancı üye'; exception when raise_exception then null; end;
  insert into _sonuc values (2, 'Duraklar verilen sırayla kaydedilir; üyeler rotanın toplayıcısına atanır; başka rotaya eklenen üye oradan taşınır (bir üye bir rota); rotadan çıkan üyenin toplayıcısı kalır', 'geçti');
end $$;

-- 3: rotanın toplayıcısı değişince üyeleri de geçer; toplayıcısız rota üyeleri atanmamış olur
do $$ declare a uuid := pg_temp.k('a'); begin
  perform public.koop_rota_kaydet(a, pg_temp.k('r2'), 'Yayla', pg_temp.k('veli'), 'gun', 'iki_gunde', null, null);
  if pg_temp.top(pg_temp.k('u2')) is distinct from pg_temp.k('veli') or pg_temp.top(pg_temp.k('u4')) is distinct from pg_temp.k('veli') then raise exception 'T3 üyeler geçmedi'; end if;
  if pg_temp.durak(pg_temp.k('r2')) <> '2,4' then raise exception 'T3 duraklar kayboldu'; end if;
  if pg_temp.top(pg_temp.k('u1')) is distinct from pg_temp.k('ali') then raise exception 'T3 başka rota etkilendi'; end if;
  perform public.koop_rota_kaydet(a, pg_temp.k('r2'), 'Yayla', null, 'gun', 'iki_gunde', null, null);
  if pg_temp.top(pg_temp.k('u2')) is not null or pg_temp.durak(pg_temp.k('r2')) <> '2,4' then raise exception 'T3 toplayıcısız'; end if;
  perform public.koop_rota_kaydet(a, pg_temp.k('r2'), 'Yayla', pg_temp.k('veli'), 'gun', 'iki_gunde', null, null);
  insert into _sonuc values (3, 'Rotanın toplayıcısı değişince üyeleri de yeni toplayıcıya geçer; toplayıcı kaldırılınca üyeler atanmamış olur, duraklar kalır', 'geçti');
end $$;

-- 4: Çalışanlar'dan başka toplayıcıya atanan üye rotasından çıkar; aynı toplayıcıya atama rotayı bozmaz
do $$ declare a uuid := pg_temp.k('a'); begin
  perform public.koop_uye_ata(a, pg_temp.k('ali'), array[pg_temp.k('u1'), pg_temp.k('u3'), pg_temp.k('u2')]);
  if pg_temp.durak(pg_temp.k('r2')) <> '4' then raise exception 'T4 başka toplayıcıya atanan rotada kaldı: %', pg_temp.durak(pg_temp.k('r2')); end if;
  if pg_temp.durak(pg_temp.k('r1')) <> '1' then raise exception 'T4 aynı toplayıcıdaki rota bozuldu: %', pg_temp.durak(pg_temp.k('r1')); end if;
  insert into _sonuc values (4, 'Çalışanlar sayfasından başka toplayıcıya atanan üye rotasından çıkar; aynı toplayıcıda kalan üyenin rotası değişmez', 'geçti');
end $$;

-- 5: toplayıcı yalnız kendi rotalarını görür ve sefer başlatır/bitirir; başkasının rotasını başlatamaz
select pg_temp.olarak(pg_temp.k('ali_u'));
do $$ declare a uuid := pg_temp.k('a'); j jsonb; begin
  j := public.koop_rotalar(a, public._tr_bugun());
  if jsonb_array_length(j->'rotalar') <> 1 or j->'rotalar'->0->>'ad' <> 'Yeşilova sabah' then raise exception 'T5 toplayıcının rotaları: %', j->'rotalar'; end if;
  if j->'rotalar'->0->'duraklar' <> jsonb_build_array(pg_temp.k('u1')) then raise exception 'T5 duraklar: %', j->'rotalar'->0->'duraklar'; end if;
  if (select count(*) from public.kooperatif_rota) <> 1 or (select count(*) from public.kooperatif_rota_durak) <> 1 then raise exception 'T5 tablo okuma'; end if;
  perform public.koop_sefer(a, pg_temp.k('r1'), true);
  j := public.koop_rotalar(a, public._tr_bugun());
  if jsonb_array_length(j->'seferler') <> 1 or j->'seferler'->0->>'bitis' is not null then raise exception 'T5 sefer: %', j->'seferler'; end if;
  perform public.koop_sefer(a, pg_temp.k('r1'), false);
  if public.koop_rotalar(a, public._tr_bugun())->'seferler'->0->>'bitis' is null then raise exception 'T5 bitmedi'; end if;
  perform public.koop_sefer(a, pg_temp.k('r1'), true);
  if public.koop_rotalar(a, public._tr_bugun())->'seferler'->0->>'bitis' is not null then raise exception 'T5 yeniden başlamadı'; end if;
  begin perform public.koop_sefer(a, pg_temp.k('r2'), true); raise exception 'T5 başkasının rotası'; exception when insufficient_privilege then null; end;
  begin perform public.koop_rota_duraklar(a, pg_temp.k('r1'), '{}'); raise exception 'T5 toplayıcı durak değiştirdi'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (5, 'Toplayıcı yalnız kendi rotalarını görür; "Toplamaya başla / Bitir" kaydedilir, yeniden başlatılabilir; başkasının rotasını başlatamaz, durak değiştiremez', 'geçti');
end $$;

-- 6: başka kooperatif göremez; yönetici bütün rotaları ve seferleri görür; rota silinince üyelerin toplayıcısı kalır; toplayıcı silinince rota kalır
select pg_temp.olarak('00000000-0000-0000-0000-00000000fc03');
do $$ begin
  begin perform public.koop_rotalar(pg_temp.k('a'), public._tr_bugun()); raise exception 'T6 başka kooperatif'; exception when insufficient_privilege then null; end;
  if (select count(*) from public.kooperatif_rota) <> 0 then raise exception 'T6 başka kooperatif tabloyu okudu'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fc02');
do $$ declare a uuid := pg_temp.k('a'); j jsonb; begin
  j := public.koop_rotalar(a, public._tr_bugun());
  if jsonb_array_length(j->'rotalar') <> 2 or jsonb_array_length(j->'seferler') <> 1 then raise exception 'T6 yönetici: %', j; end if;
  perform public.koop_rota_sil(a, pg_temp.k('r1'));
  if pg_temp.top(pg_temp.k('u1')) is distinct from pg_temp.k('ali') then raise exception 'T6 silinen rotanın üyesi atamasını kaybetti'; end if;
  perform public.koop_calisan_sil(a, pg_temp.k('veli'));
  if pg_temp.durak(pg_temp.k('r2')) <> '4' or (select calisan_id from public.kooperatif_rota where id = pg_temp.k('r2')) is not null then raise exception 'T6 toplayıcı silinince rota'; end if;
  insert into _sonuc values (6, 'Başka kooperatif rotaları göremez; yönetici bütün rotaları ve seferleri görür; rota silinince üyelerin toplayıcısı kalır; toplayıcı silinince rota ve durakları kalır', 'geçti');
end $$;

reset role;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
