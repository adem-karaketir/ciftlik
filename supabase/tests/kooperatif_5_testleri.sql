-- Agrovia kooperatif–çiftlik entegrasyonu (20270103000001_kooperatif_tarih.sql) testleri:
-- Türkiye tarihi, çiftçi süt fiyatı girince kooperatif sütünün karneye yazılması.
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
insert into _k select 'u1', id from public.kooperatif_uyeleri where uye_no = '1';
insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg)
  select (select id from _k where ad = 'a'), (select id from _k where ad = 'u1'), public._tr_bugun() - g, 100 + g from generate_series(1, 3) g;
reset role;
create temp table _kod (uye text primary key, kod text);
grant all on _kod to authenticated;
insert into _kod select uye_no, davet_kodu from public.kooperatif_uyeleri;

-- 1: "bugün" Türkiye saatine göre
do $$ begin
  if public._tr_bugun() <> (now() at time zone 'Europe/Istanbul')::date then raise exception 'T1 Türkiye tarihi yanlış'; end if;
  insert into _sonuc values (1, '"Bugün" veritabanı saatine (UTC) göre değil Türkiye saatine göre alınır', 'geçti');
end $$;

-- 2: fiyatsız bağlanılır; çiftçi süt fiyatı girince günler karneye yazılır
select pg_temp.olarak('00000000-0000-0000-0000-00000000dd04');
do $$ begin
  perform public.kooperatif_baglan((select kod from _kod where uye = '1'));
  if (select n from pg_temp.teslim('d0000000-0000-0000-0000-000000000001')) <> 3 or pg_temp.cari_net('d0000000-0000-0000-0000-000000000001') <> 0 then raise exception 'T2 fiyatsız gün fiyatsız yazılmadı'; end if;
  insert into public.price_entries (farm_id, urun, fiyat, gecerlilik) values ('d0000000-0000-0000-0000-000000000001', 'sut', 18, public._tr_bugun() - 30);
  if (select n from pg_temp.teslim('d0000000-0000-0000-0000-000000000001')) <> 3 or (select otomatik from pg_temp.teslim('d0000000-0000-0000-0000-000000000001')) <> 3 then raise exception 'T2 fiyat girilince yazılmadı'; end if;
  if pg_temp.cari_net('d0000000-0000-0000-0000-000000000001') <> (101 + 102 + 103) * 18 then raise exception 'T2 cari yanlış: %', pg_temp.cari_net('d0000000-0000-0000-0000-000000000001'); end if;
  insert into _sonuc values (2, 'Çiftçi süt fiyatını girince fiyatsız kalan kooperatif günleri karneye kendiliğinden yazılır', 'geçti');
end $$;

-- 3: kooperatifin Türkiye "bugün"ü için girdiği süt hemen yazılır
select pg_temp.olarak('00000000-0000-0000-0000-00000000dd02');
do $$ begin
  perform public.koop_sut_kaydet((select id from _k where ad = 'a'), public._tr_bugun(), jsonb_build_array(jsonb_build_object('uye_id', (select id from _k where ad = 'u1'), 'kg', 200)));
  insert into _sonuc values (3, '(kontrol aşağıda)', 'geçti');
end $$;
reset role;
do $$ begin
  if (select kg from pg_temp.teslim('d0000000-0000-0000-0000-000000000001', public._tr_bugun())) <> 200 then raise exception 'T3 bugünün sütü yazılmadı'; end if;
  update _sonuc set test = 'Kooperatifin Türkiye tarihiyle bugün girdiği süt karneye hemen yazılır' where no = 3;
end $$;

-- 4: çiftçi fiyatı değiştirince kooperatif fiyatı olmayan günler yeni fiyatla yeniden yazılır, çift kayıt olmaz
select pg_temp.olarak('00000000-0000-0000-0000-00000000dd04');
do $$ begin
  update public.price_entries set fiyat = 19 where farm_id = 'd0000000-0000-0000-0000-000000000001';
  if (select n from pg_temp.teslim('d0000000-0000-0000-0000-000000000001')) <> 4 then raise exception 'T4 çift kayıt'; end if;
  if pg_temp.cari_net('d0000000-0000-0000-0000-000000000001') <> (101 + 102 + 103 + 200) * 19 then raise exception 'T4 cari yanlış: %', pg_temp.cari_net('d0000000-0000-0000-0000-000000000001'); end if;
  insert into _sonuc values (4, 'Çiftçi süt fiyatını değiştirince günler yeni fiyatla yeniden yazılır; çift kayıt olmaz', 'geçti');
end $$;

-- 5: ayrı süt bildirimi Türkiye tarihiyle yarına kadar kabul edilir
do $$ begin
  perform public.ciftci_ayri_sut_bildir('d0000000-0000-0000-0000-000000000001', public._tr_bugun() + 1, true);
  begin perform public.ciftci_ayri_sut_bildir('d0000000-0000-0000-0000-000000000001', public._tr_bugun() + 2, true); raise exception 'T5 iki gün sonrası kabul edildi';
  exception when invalid_parameter_value then null; end;
  insert into _sonuc values (5, 'Ayrı tutulan süt bildirimi Türkiye tarihiyle dün–yarın arası kabul edilir', 'geçti');
end $$;

reset role;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
