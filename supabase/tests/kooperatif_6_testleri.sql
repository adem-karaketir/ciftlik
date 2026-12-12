-- Agrovia kooperatif–çiftlik entegrasyonu (20270104000001_kooperatif_yem.sql) testleri:
-- Kooperatif yem fiyat listesi: yetki, önceki fiyat, bağlı çiftliğin fiyat listesine yazılması, canlı yayın.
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
reset role;
create temp table _kod (uye text primary key, kod text);
grant all on _kod to authenticated;
insert into _kod select uye_no, davet_kodu from public.kooperatif_uyeleri;
select pg_temp.olarak('00000000-0000-0000-0000-00000000dd04');
select public.kooperatif_baglan((select kod from _kod where uye = '1'));
create or replace function pg_temp.fiyat(p_farm uuid, p_urun text) returns numeric language sql security definer as $$
  select fiyat from public.price_entries where farm_id = p_farm and urun::text = p_urun order by gecerlilik desc, created_at desc limit 1 $$;
grant execute on function pg_temp.fiyat(uuid, text) to authenticated;

-- 1: kooperatif yetkilisi yem ekler; bağlı çiftliğin fiyat listesine yazılır
select pg_temp.olarak('00000000-0000-0000-0000-00000000dd02');
do $$ begin
  insert into public.kooperatif_yem_fiyatlari (kooperatif_id, ad, urun, birim, torba_kg, fiyat) select id, 'Süt yemi 19 protein', 'sut_yemi', 'torba', 50, 780 from _k where ad = 'a';
  insert into public.kooperatif_yem_fiyatlari (kooperatif_id, ad, birim, fiyat) select id, 'Saman', 'balya', 250 from _k where ad = 'a';
  if (select count(*) from public.kooperatif_yem_fiyatlari) <> 2 then raise exception 'T1 eklenmedi'; end if;
  insert into _sonuc values (1, 'Kooperatif yetkilisi yem fiyatı ekler', 'geçti');
end $$;
reset role;
do $$ begin
  if pg_temp.fiyat('d0000000-0000-0000-0000-000000000001', 'sut_yemi') <> 780 then raise exception 'T2 çiftliğin fiyat listesine yazılmadı'; end if;
  if pg_temp.fiyat('d0000000-0000-0000-0000-000000000002', 'sut_yemi') is not null then raise exception 'T2 bağlı olmayan çiftliğe yazıldı'; end if;
  insert into _sonuc values (2, 'Süt yemi torba fiyatı yalnız bağlı çiftliğin fiyat listesine yazılır (kaynak: kooperatif)', 'geçti');
end $$;

-- 3: fiyat güncellenince önceki fiyat tutulur; aynı gün ikinci güncellemede çiftlikte tek kayıt
select pg_temp.olarak('00000000-0000-0000-0000-00000000dd02');
update public.kooperatif_yem_fiyatlari set fiyat = 800 where urun = 'sut_yemi';
update public.kooperatif_yem_fiyatlari set fiyat = 810 where urun = 'sut_yemi';
reset role;
do $$ begin
  if (select onceki_fiyat from public.kooperatif_yem_fiyatlari where urun = 'sut_yemi') <> 800 then raise exception 'T3 önceki fiyat yanlış'; end if;
  -- 37. dosyadan sonra e-posta yerine çalışanın adı yazılır (çiftçi e-postayı görmez)
  if coalesce((select guncelleyen from public.kooperatif_yem_fiyatlari where urun = 'sut_yemi'), '') not in ('mudur@koop-a.test', 'Kooperatif yöneticisi') then raise exception 'T3 güncelleyen yok'; end if;
  if pg_temp.fiyat('d0000000-0000-0000-0000-000000000001', 'sut_yemi') <> 810 then raise exception 'T3 çiftlik fiyatı güncellenmedi'; end if;
  if (select count(*) from public.price_entries where farm_id = 'd0000000-0000-0000-0000-000000000001' and kaynak = 'kooperatif_duyurusu') <> 1 then raise exception 'T3 çiftlikte çift kayıt'; end if;
  insert into _sonuc values (3, 'Fiyat güncellenince önceki fiyat ve güncelleyen tutulur; çiftlikte aynı gün tek kayıt olur', 'geçti');
end $$;

-- 4: bağlı çiftçi okur ama yazamaz; bağlı olmayan çiftçi ve başka kooperatif göremez
select pg_temp.olarak('00000000-0000-0000-0000-00000000dd05');
do $$ declare n int; begin
  if (select count(*) from public.kooperatif_yem_fiyatlari) <> 2 then raise exception 'T4 personel göremedi'; end if;
  update public.kooperatif_yem_fiyatlari set fiyat = 1; get diagnostics n = row_count; if n <> 0 then raise exception 'T4 çiftçi fiyat değiştirdi'; end if;
  begin insert into public.kooperatif_yem_fiyatlari (kooperatif_id, ad, fiyat) values ((select id from _k where ad = 'a'), 'Sahte', 1); raise exception 'T4 çiftçi ekledi';
  exception when insufficient_privilege then null; end;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000dd06');
do $$ begin if exists (select 1 from public.kooperatif_yem_fiyatlari) then raise exception 'T4 bağlı olmayan çiftçi gördü'; end if; end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000dd03');
do $$ declare n int; begin
  if exists (select 1 from public.kooperatif_yem_fiyatlari) then raise exception 'T4 başka kooperatif gördü'; end if;
  delete from public.kooperatif_yem_fiyatlari; get diagnostics n = row_count; if n <> 0 then raise exception 'T4 başka kooperatif sildi'; end if;
  insert into _sonuc values (4, 'Bağlı çiftçi (personel dahil) yem fiyatlarını görür ama değiştiremez; bağlı olmayan çiftçi ve başka kooperatif göremez', 'geçti');
end $$;

-- 5: yem türü işaretsiz veya torba olmayan kalem çiftliğin fiyat listesine yazılmaz; aynı yem türü iki kez eklenemez
select pg_temp.olarak('00000000-0000-0000-0000-00000000dd02');
do $$ begin
  update public.kooperatif_yem_fiyatlari set fiyat = 260 where ad = 'Saman';
  begin insert into public.kooperatif_yem_fiyatlari (kooperatif_id, ad, urun, fiyat) select id, 'Süt yemi 2', 'sut_yemi', 700 from _k where ad = 'a'; raise exception 'T5 aynı tür iki kez';
  exception when unique_violation then null; end;
  insert into _sonuc values (5, '(kontrol aşağıda)', 'geçti');
end $$;
reset role;
do $$ begin
  if (select count(*) from public.price_entries where farm_id = 'd0000000-0000-0000-0000-000000000001' and kaynak = 'kooperatif_duyurusu') <> 1 then raise exception 'T5 saman fiyat listesine yazıldı'; end if;
  update _sonuc set test = 'Yem türü işaretsiz kalem çiftliğin fiyat listesine yazılmaz; aynı yem türü bir kooperatifte tek olur' where no = 5;
end $$;

-- 6: canlı yayın (yayın varsa) tabloları içerir
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'kooperatif_yem_fiyatlari') then raise exception 'T6 yayında yok'; end if;
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'milk_deliveries') then raise exception 'T6 teslimat yayında yok'; end if;
  insert into _sonuc values (6, 'Yem fiyatları, kooperatif süt kayıtları ve çiftlik teslimatları canlı yayında', 'geçti');
end $$;

reset role;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
