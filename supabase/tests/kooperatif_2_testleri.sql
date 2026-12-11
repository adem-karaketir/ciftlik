-- Agrovia kooperatif 2. aşama (20261231000002_kooperatif_2.sql) güvenlik testleri.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000bb01', 'kurucu@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000bb02', 'mudur@koop-a.test', now()),
  ('00000000-0000-0000-0000-00000000bb03', 'mudur@koop-b.test', now()),
  ('00000000-0000-0000-0000-00000000bb04', 'sahip1@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000bb05', 'personel1@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000bb06', 'sahip2@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000bb07', 'sahip3@agrovia.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000bb01');
insert into public.farms (id, ad) values ('b0000000-0000-0000-0000-000000000001', 'Çiftlik 1'), ('b0000000-0000-0000-0000-000000000002', 'Çiftlik 2'), ('b0000000-0000-0000-0000-000000000003', 'Çiftlik 3');
insert into public.farm_members (farm_id, user_id, rol) values
  ('b0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000bb04', 'sahip'),
  ('b0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000bb05', 'personel'),
  ('b0000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000bb06', 'sahip'),
  ('b0000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-00000000bb07', 'sahip');

create or replace function pg_temp.olarak(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
grant execute on function pg_temp.olarak(uuid) to authenticated, anon;
create temp table _k (ad text primary key, id uuid);
grant all on _k to authenticated;

select pg_temp.olarak('00000000-0000-0000-0000-00000000bb01');
insert into _k select 'a', public.platform_kooperatif_kaydet(null, 'A Kooperatifi', 'Konya', '', 'mudur@koop-a.test');
insert into _k select 'b', public.platform_kooperatif_kaydet(null, 'B Kooperatifi', 'Sivas', '', 'mudur@koop-b.test');

-- müdür A: iki üye, süt ve fiyat girer
select pg_temp.olarak('00000000-0000-0000-0000-00000000bb02');
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) select id, '1', 'Bir Üye' from _k where ad = 'a';
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) select id, '2', 'İki Üye' from _k where ad = 'a';
insert into _k select 'u1', id from public.kooperatif_uyeleri where uye_no = '1';
insert into _k select 'u2', id from public.kooperatif_uyeleri where uye_no = '2';
insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg)
  select (select id from _k where ad = 'a'), (select id from _k where ad = 'u1'), current_date - g, 100 + g from generate_series(0, 4) g;
insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg) select (select id from _k where ad = 'a'), (select id from _k where ad = 'u2'), current_date, 55;
do $$ begin
  insert into public.kooperatif_fiyatlari (kooperatif_id, ay, fiyat) select id, date_trunc('month', current_date)::date, 18.5 from _k where ad = 'a';
  begin insert into public.kooperatif_fiyatlari (kooperatif_id, ay, fiyat) select id, date_trunc('month', current_date)::date, 1 from _k where ad = 'b'; raise exception 'T1 başka kooperatife fiyat yazdı';
  exception when insufficient_privilege then null; end;
  begin insert into public.kooperatif_fiyatlari (kooperatif_id, ay, fiyat) select id, current_date - (extract(day from current_date)::int) + 2, 5 from _k where ad = 'a'; raise exception 'T1 ay başı olmayan tarih kabul edildi';
  exception when check_violation then null; end;
  insert into _sonuc values (1, 'Müdür kendi kooperatifine aylık fiyat girer, başkasına giremez', 'geçti');
end $$;
-- B müdürü A'nın fiyatını görmez
select pg_temp.olarak('00000000-0000-0000-0000-00000000bb03');
do $$ begin
  if (select count(*) from public.kooperatif_fiyatlari) <> 0 then raise exception 'T2 başka kooperatifin fiyatını gördü'; end if;
  insert into _sonuc values (2, 'Başka kooperatifin fiyatı görünmez', 'geçti');
end $$;

reset role;
create temp table _kod (uye text primary key, kod text);
grant all on _kod to authenticated;
insert into _kod select uye_no, davet_kodu from public.kooperatif_uyeleri;

-- 3: personel bağlanamaz
select pg_temp.olarak('00000000-0000-0000-0000-00000000bb05');
do $$ begin
  begin perform public.kooperatif_baglan((select kod from _kod where uye = '1')); raise exception 'T3 personel bağladı';
  exception when insufficient_privilege then null; end;
  insert into _sonuc values (3, 'Personel davet koduyla bağlanamaz (yalnız çiftlik sahibi)', 'geçti');
end $$;

-- 4: sahip yanlış kodla bağlanamaz; doğru kodu küçük harf ve tiresiz yazsa da bağlanır
select pg_temp.olarak('00000000-0000-0000-0000-00000000bb04');
do $$ declare v jsonb; begin
  if public.kooperatif_baglan('AAA-AAA')->>'hata' is null then raise exception 'T4 yanlış kod kabul edildi'; end if;
  begin perform public.kooperatif_baglan('12'); raise exception 'T4 kısa kod kabul edildi';
  exception when invalid_parameter_value then null; end;
  v := public.kooperatif_baglan(lower(replace((select kod from _kod where uye = '1'), '-', ' ')));
  if v->>'kooperatif' <> 'A Kooperatifi' or v->>'uye_no' <> '1' then raise exception 'T4 dönüş yanlış: %', v; end if;
  insert into _sonuc values (4, 'Sahip doğru davet koduyla bağlanır, yanlış kod reddedilir', 'geçti');
end $$;

-- 4b: 1 saatte 10 yanlış denemeden sonra doğru kod da kabul edilmez (deneme sınırı)
select pg_temp.olarak('00000000-0000-0000-0000-00000000bb07');
do $$ begin
  for i in 1..10 loop perform public.kooperatif_baglan('XXX-XX' || i % 10); end loop;
  begin perform public.kooperatif_baglan((select kod from _kod where uye = '2')); raise exception 'T4b sınır çalışmadı';
  exception when program_limit_exceeded then null; end;
  insert into _sonuc values (41, 'Bir saatte 10 yanlış davet kodundan sonra deneme engellenir', 'geçti');
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000bb04');

-- 5: sahip kendi kooperatif sütünü ve fiyatı okur; yalnız kendi üyeliğininkini
do $$ begin
  if (select count(*) from public.ciftci_kooperatiflerim('b0000000-0000-0000-0000-000000000001')) <> 1 then raise exception 'T5 üyelik sayısı'; end if;
  if (select count(*) from public.ciftci_kooperatif_sut('b0000000-0000-0000-0000-000000000001', current_date - 30)) <> 5 then raise exception 'T5 yalnız kendi 5 kaydını görmeli'; end if;
  if (select fiyat from public.ciftci_kooperatif_sut('b0000000-0000-0000-0000-000000000001', current_date) limit 1) <> 18.5 then raise exception 'T5 fiyat'; end if;
  if (select count(*) from public.kooperatif_sut) <> 0 then raise exception 'T5 tabloyu doğrudan okudu'; end if;
  insert into _sonuc values (5, 'Çiftçi yalnız kendisi için girilen sütü ve fiyatı okur, tabloya doğrudan erişemez', 'geçti');
end $$;

-- 6: personel de okuyabilir (aynı çiftlik), başka çiftliğin sahibi okuyamaz
select pg_temp.olarak('00000000-0000-0000-0000-00000000bb05');
do $$ begin
  if (select count(*) from public.ciftci_kooperatif_sut('b0000000-0000-0000-0000-000000000001', current_date - 30)) <> 5 then raise exception 'T6 personel okuyamadı'; end if;
  insert into _sonuc values (6, 'Aynı çiftliğin personeli kooperatif sütünü görür', 'geçti');
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000bb06');
do $$ begin
  begin perform * from public.ciftci_kooperatif_sut('b0000000-0000-0000-0000-000000000001', current_date - 30); raise exception 'T7 başka çiftlik okudu';
  exception when insufficient_privilege then null; end;
  begin perform public.kooperatif_baglan((select kod from _kod where uye = '1')); raise exception 'T7 bağlı kodu ele geçirdi';
  exception when insufficient_privilege then null; end;
  perform public.kooperatif_ayril((select id from _k where ad = 'u1'));
  insert into _sonuc values (7, 'Başka çiftlik okuyamaz, bağlı kodu alamaz, bağı koparamaz', 'geçti');
end $$;
reset role;
do $$ begin
  if (select farm_id from public.kooperatif_uyeleri where uye_no = '1') is distinct from 'b0000000-0000-0000-0000-000000000001' then raise exception 'T7 bağ koptu'; end if;
end $$;

-- 8: kooperatif bağlı üyeyi görür (bagli); farm_id'yi değiştiremez
select pg_temp.olarak('00000000-0000-0000-0000-00000000bb02');
do $$ begin
  update public.kooperatif_uyeleri set farm_id = null where uye_no = '1';
  if (select farm_id from public.kooperatif_uyeleri where uye_no = '1') is null then raise exception 'T8 kooperatif bağı kopardı'; end if;
  insert into _sonuc values (8, 'Kooperatif bağı kendisi koparamaz', 'geçti');
end $$;

-- 9: sahip bağı kaldırır
select pg_temp.olarak('00000000-0000-0000-0000-00000000bb04');
do $$ begin
  perform public.kooperatif_ayril((select id from _k where ad = 'u1'));
  if (select count(*) from public.ciftci_kooperatiflerim('b0000000-0000-0000-0000-000000000001')) <> 0 then raise exception 'T9 bağ kalkmadı'; end if;
  insert into _sonuc values (9, 'Çiftlik sahibi kooperatif bağını kaldırır', 'geçti');
end $$;

reset role;
set local role anon;
do $$ begin
  begin perform public.kooperatif_baglan('AAA-AAA'); raise exception 'T10 anonim çağırdı'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (10, 'Giriş yapmamış kişi bağlanamaz', 'geçti');
end $$;
reset role;
select no, test, sonuc from _sonuc order by no;
rollback;
